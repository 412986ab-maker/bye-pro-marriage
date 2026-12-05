import { resolveAccountCapabilities } from "./account_capabilities.ts";

export type ConversationAccessAction = "read" | "send";
export type ParticipantAccountState = Readonly<{
  accountId: string;
  status: string | null | undefined;
}>;

export type ConversationAccessInput = Readonly<{
  actorAccountId: string | null;
  participantAccountIds: readonly string[] | null | undefined;
  participantAccountStates: readonly ParticipantAccountState[] | null | undefined;
  originatingRequestState: string | null | undefined;
  conversationStatus: string | null | undefined;
  action: ConversationAccessAction;
  blockActive: boolean | null | undefined;
  countryFeatureGate: "enabled" | "disabled" | "unknown" | null | undefined;
  policyAvailable: boolean;
}>;

export type ConversationAccessDecision =
  | { allowed: true }
  | { allowed: false; reason:
      | "POLICY_UNAVAILABLE" | "NOT_A_PARTICIPANT" | "INVALID_PARTICIPANT_SET"
      | "ACCOUNT_STATE_UNAVAILABLE" | "ACCOUNT_NOT_ELIGIBLE" | "REQUEST_NOT_ACCEPTED"
      | "CONVERSATION_NOT_ACTIVE" | "BLOCK_STATE_UNAVAILABLE" | "BLOCKED"
      | "COUNTRY_FEATURE_DISABLED" };

/**
 * Every conversation read/message send must load the complete immutable participant
 * set and both account states, accepted origin request, current block and country
 * feature state from trusted server-side records.
 */
export function evaluateConversationAccess(input: ConversationAccessInput): ConversationAccessDecision {
  if (input.policyAvailable !== true) return { allowed: false, reason: "POLICY_UNAVAILABLE" };
  if (!Array.isArray(input.participantAccountIds)) {
    return { allowed: false, reason: "INVALID_PARTICIPANT_SET" };
  }
  const participants = [...new Set(input.participantAccountIds)];
  if (participants.length !== 2 || participants.some((id) => !id) ||
      participants.length !== input.participantAccountIds.length) {
    return { allowed: false, reason: "INVALID_PARTICIPANT_SET" };
  }
  if (!input.actorAccountId || !participants.includes(input.actorAccountId)) {
    return { allowed: false, reason: "NOT_A_PARTICIPANT" };
  }
  if (!Array.isArray(input.participantAccountStates)) {
    return { allowed: false, reason: "ACCOUNT_STATE_UNAVAILABLE" };
  }
  if (input.participantAccountStates.length !== 2) {
    return { allowed: false, reason: "ACCOUNT_STATE_UNAVAILABLE" };
  }
  const stateById = new Map<string, string | null | undefined>(
    input.participantAccountStates.map((entry): [string, string | null | undefined] => [
      entry.accountId,
      entry.status,
    ]),
  );
  if (stateById.size !== 2 || participants.some((id) => !stateById.has(id))) {
    return { allowed: false, reason: "ACCOUNT_STATE_UNAVAILABLE" };
  }
  for (const id of participants) {
    const status = stateById.get(id);
    const capabilities = resolveAccountCapabilities(status);
    if (status !== "active" || !capabilities.canReadConversations) {
      return { allowed: false, reason: "ACCOUNT_NOT_ELIGIBLE" };
    }
  }
  if (input.originatingRequestState !== "accepted") {
    return { allowed: false, reason: "REQUEST_NOT_ACCEPTED" };
  }
  if (input.conversationStatus !== "active") {
    return { allowed: false, reason: "CONVERSATION_NOT_ACTIVE" };
  }
  if (input.blockActive !== false) {
    return { allowed: false, reason: input.blockActive === true ? "BLOCKED" : "BLOCK_STATE_UNAVAILABLE" };
  }
  if (input.countryFeatureGate !== "enabled") {
    return { allowed: false, reason: "COUNTRY_FEATURE_DISABLED" };
  }
  return { allowed: true };
}
