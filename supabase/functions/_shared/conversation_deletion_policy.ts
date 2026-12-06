export const CONVERSATION_CONTENT_DELETE_HOURS = 24;
const HOUR_MS = 60 * 60 * 1000;

export type ConversationDeletionInput = Readonly<{
  actorId: string | null;
  participantAccountIds: readonly string[];
  conversationId: string | null;
  authUserVerified: boolean;
  policyAvailable: boolean;
  deletionRequestedAt: string | null;
}>;

export type ConversationDeletionDecision =
  | { allowed: true; changed: boolean; hideImmediately: true; deleteDueAt: string }
  | { allowed: false; reason: "POLICY_UNAVAILABLE" | "AUTH_NOT_VERIFIED" | "NOT_A_PARTICIPANT" | "INVALID_CONVERSATION" | "REQUEST_TIMESTAMP_INVALID" };

/** Authenticated participant deletion request; hides the thread immediately, with a 24-hour active-content deadline. */
export function evaluateConversationDeletionRequest(
  input: ConversationDeletionInput,
  now: Date,
): ConversationDeletionDecision {
  if (input.policyAvailable !== true) return { allowed: false, reason: "POLICY_UNAVAILABLE" };
  if (input.authUserVerified !== true) return { allowed: false, reason: "AUTH_NOT_VERIFIED" };
  if (!input.conversationId) return { allowed: false, reason: "INVALID_CONVERSATION" };
  const participants = [...new Set(input.participantAccountIds)];
  if (participants.length !== 2 || participants.some((id) => !id) ||
      !input.actorId || !participants.includes(input.actorId)) {
    return { allowed: false, reason: "NOT_A_PARTICIPANT" };
  }

  let requestedAt: number;
  let changed = true;
  if (input.deletionRequestedAt !== null) {
    requestedAt = Date.parse(input.deletionRequestedAt);
    changed = false;
    if (!Number.isFinite(requestedAt) || requestedAt > now.getTime()) {
      return { allowed: false, reason: "REQUEST_TIMESTAMP_INVALID" };
    }
  } else {
    requestedAt = now.getTime();
  }

  return {
    allowed: true,
    changed,
    hideImmediately: true,
    deleteDueAt: new Date(requestedAt + CONVERSATION_CONTENT_DELETE_HOURS * HOUR_MS).toISOString(),
  };
}

export type ConversationContentClass =
  | "messages"
  | "attachments"
  | "derived_media"
  | "safety_evidence"
  | "audit_records"
  | "backups";

export type ConversationPurgeInput = Readonly<{
  conversationId: string;
  dataClass: ConversationContentClass;
  deletionRequestedAt: string;
  now: Date;
  hold: Readonly<{
    active: boolean;
    authorized: boolean;
    conversationId: string;
    dataClasses: readonly ConversationContentClass[];
  }> | null;
}>;

export type ConversationPurgeDecision =
  | { purge: true; dueAt: string }
  | { purge: false; reason:
      | "SEPARATE_RETENTION_POLICY" | "DELETION_TIMESTAMP_INVALID"
      | "DELETE_DEADLINE_NOT_REACHED" | "SCOPED_LEGAL_OR_SAFETY_HOLD" };

/** Only active conversation content is in the 24-hour purge class; backups and evidence follow separate schedules. */
export function evaluateConversationContentPurge(input: ConversationPurgeInput): ConversationPurgeDecision {
  if (["safety_evidence", "audit_records", "backups"].includes(input.dataClass)) {
    return { purge: false, reason: "SEPARATE_RETENTION_POLICY" };
  }
  const requestedAt = Date.parse(input.deletionRequestedAt);
  if (!Number.isFinite(requestedAt) || requestedAt > input.now.getTime()) {
    return { purge: false, reason: "DELETION_TIMESTAMP_INVALID" };
  }
  const dueAtMs = requestedAt + CONVERSATION_CONTENT_DELETE_HOURS * HOUR_MS;
  const dueAt = new Date(dueAtMs).toISOString();
  if (input.now.getTime() < dueAtMs) return { purge: false, reason: "DELETE_DEADLINE_NOT_REACHED" };

  const hold = input.hold;
  if (
    hold?.active === true &&
    hold.authorized === true &&
    hold.conversationId === input.conversationId &&
    hold.dataClasses.includes(input.dataClass)
  ) {
    return { purge: false, reason: "SCOPED_LEGAL_OR_SAFETY_HOLD" };
  }
  return { purge: true, dueAt };
}
