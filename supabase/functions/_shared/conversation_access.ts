import { resolveAccountCapabilities } from "./account_capabilities.ts";

export type ConversationAccessAction = "read" | "send";
export type ConversationAccessInput = Readonly<{
  actorAccountId: string | null;
  participantAccountIds: readonly string[];
  actorAccountStatus: string | null | undefined;
  conversationStatus: string | null | undefined;
  action: ConversationAccessAction;
  blockActive: boolean | null;
  countryFeatureGate: "enabled" | "disabled" | "unknown" | null;
  policyAvailable: boolean;
}>;
export type ConversationAccessDecision =
  | { allowed: true }
  | { allowed: false; reason:
      | "POLICY_UNAVAILABLE" | "NOT_A_PARTICIPANT" | "INVALID_PARTICIPANT_SET"
      | "ACCOUNT_NOT_ELIGIBLE" | "CONVERSATION_NOT_ACTIVE" | "BLOCK_STATE_UNAVAILABLE"
      | "BLOCKED" | "COUNTRY_FEATURE_DISABLED" };

/**
 * Reusable conversation/message access decision. Callers must load all values
 * from trusted server-side records on every operation, never from request JSON.
 */
export function evaluateConversationAccess(input: ConversationAccessInput): ConversationAccessDecision {
  if (!input.policyAvailable) return { allowed: false, reason: "POLICY_UNAVAILABLE" };
  const participants = [...new Set(input.participantAccountIds)];
  if (participants.length !== 2 || participants.some((id) => !id) ||
      participants.length !== input.participantAccountIds.length) {
    return { allowed: false, reason: "INVALID_PARTICIPANT_SET" };
  }
  if (!input.actorAccountId || !participants.includes(input.actorAccountId)) {
    return { allowed: false, reason: "NOT_A_PARTICIPANT" };
  }
  const capabilities = resolveAccountCapabilities(input.actorAccountStatus);
  if (input.actorAccountStatus !== "active" || !capabilities.canReadConversations ||
      (input.action === "send" && !capabilities.canSendMessages)) {
    return { allowed: false, reason: "ACCOUNT_NOT_ELIGIBLE" };
  }
  if (input.conversationStatus !== "active") {
    return { allowed: false, reason: "CONVERSATION_NOT_ACTIVE" };
  }
  if (input.blockActive === null) return { allowed: false, reason: "BLOCK_STATE_UNAVAILABLE" };
  if (input.blockActive) return { allowed: false, reason: "BLOCKED" };
  if (input.countryFeatureGate !== "enabled") {
    return { allowed: false, reason: "COUNTRY_FEATURE_DISABLED" };
  }
  return { allowed: true };
}
