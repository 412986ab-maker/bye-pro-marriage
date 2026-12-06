import { resolveAccountCapabilities } from "./account_capabilities.ts";

export type ConversationAccessAction = "read" | "send";
export type ParticipantAccountState = Readonly<{ accountId: string; status: string | null | undefined }>;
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
      | "POLICY_UNAVAILABLE" | "INVALID_ACTION" | "NOT_A_PARTICIPANT" | "INVALID_PARTICIPANT_SET"
      | "ACCOUNT_STATE_UNAVAILABLE" | "ACCOUNT_NOT_ELIGIBLE" | "REQUEST_NOT_ACCEPTED"
      | "CONVERSATION_NOT_ACTIVE" | "BLOCK_STATE_UNAVAILABLE" | "BLOCKED" | "COUNTRY_FEATURE_DISABLED" };

/** Loads the complete immutable participant set and every trusted server-side access gate. */
export function evaluateConversationAccess(input: ConversationAccessInput): ConversationAccessDecision {
  if (input.action !== "read" && input.action !== "send") return { allowed: false, reason: "INVALID_ACTION" };
  if (input.policyAvailable !== true) return { allowed: false, reason: "POLICY_UNAVAILABLE" };
  if (!Array.isArray(input.participantAccountIds)) return { allowed: false, reason: "INVALID_PARTICIPANT_SET" };
  const rawParticipants = input.participantAccountIds;
  if (rawParticipants.some((id) => typeof id !== "string" || !id.trim() || id !== id.trim())) {
    return { allowed: false, reason: "INVALID_PARTICIPANT_SET" };
  }
  const participants = [...new Set(rawParticipants)];
  if (participants.length !== 2 || participants.length !== rawParticipants.length) {
    return { allowed: false, reason: "INVALID_PARTICIPANT_SET" };
  }
  if (typeof input.actorAccountId !== "string" || !input.actorAccountId.trim() ||
      input.actorAccountId !== input.actorAccountId.trim() || !participants.includes(input.actorAccountId)) {
    return { allowed: false, reason: "NOT_A_PARTICIPANT" };
  }
  if (!Array.isArray(input.participantAccountStates) || input.participantAccountStates.length !== 2 ||
      input.participantAccountStates.some((entry) =>
        !entry || typeof entry.accountId !== "string" || !entry.accountId.trim() ||
        entry.accountId !== entry.accountId.trim() ||
        (entry.status !== null && entry.status !== undefined && typeof entry.status !== "string")
      )) {
    return { allowed: false, reason: "ACCOUNT_STATE_UNAVAILABLE" };
  }
  const stateById = new Map<string, string | null | undefined>(
    input.participantAccountStates.map((entry): [string, string | null | undefined] => [entry.accountId, entry.status]),
  );
  if (stateById.size !== 2 || participants.some((id) => !stateById.has(id))) {
    return { allowed: false, reason: "ACCOUNT_STATE_UNAVAILABLE" };
  }
  for (const id of participants) {
    const status = stateById.get(id);
    if (status !== "active" || !resolveAccountCapabilities(status).canReadConversations) {
      return { allowed: false, reason: "ACCOUNT_NOT_ELIGIBLE" };
    }
  }
  if (input.originatingRequestState !== "accepted") return { allowed: false, reason: "REQUEST_NOT_ACCEPTED" };
  if (input.conversationStatus !== "active") return { allowed: false, reason: "CONVERSATION_NOT_ACTIVE" };
  if (input.blockActive !== false) {
    return { allowed: false, reason: input.blockActive === true ? "BLOCKED" : "BLOCK_STATE_UNAVAILABLE" };
  }
  if (input.countryFeatureGate !== "enabled") return { allowed: false, reason: "COUNTRY_FEATURE_DISABLED" };
  return { allowed: true };
}
