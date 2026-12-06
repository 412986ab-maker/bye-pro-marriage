export const CONVERSATION_CONTENT_DELETE_HOURS = 24;
const HOUR_MS = 60 * 60 * 1000;

export type ConversationDeletionInput = Readonly<{
  actorId: string | null;
  participantAccountIds: readonly string[] | null | undefined;
  conversationId: string | null;
  authUserVerified: boolean;
  policyAvailable: boolean;
  deletionRequestedAt: string | null;
}>;

export type ConversationDeletionDecision =
  | { allowed: true; changed: boolean; hideImmediately: true; deleteDueAt: string }
  | { allowed: false; reason: "POLICY_UNAVAILABLE" | "AUTH_NOT_VERIFIED" | "NOT_A_PARTICIPANT" | "INVALID_CONVERSATION" | "REQUEST_TIMESTAMP_INVALID" };

export function evaluateConversationDeletionRequest(
  input: ConversationDeletionInput,
  now: Date,
): ConversationDeletionDecision {
  if (input.policyAvailable !== true) return { allowed: false, reason: "POLICY_UNAVAILABLE" };
  if (input.authUserVerified !== true) return { allowed: false, reason: "AUTH_NOT_VERIFIED" };
  if (!input.conversationId) return { allowed: false, reason: "INVALID_CONVERSATION" };
  if (!Array.isArray(input.participantAccountIds)) {
    return { allowed: false, reason: "NOT_A_PARTICIPANT" };
  }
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
  holdStateAvailable: boolean | null | undefined;
  hold: Readonly<{
    active: boolean;
    authorized: boolean;
    conversationId: string;
    dataClasses: readonly ConversationContentClass[];
  }> | null | undefined;
}>;

export type ConversationPurgeDecision =
  | { purge: true; dueAt: string }
  | { purge: false; reason:
      | "INVALID_DATA_CLASS" | "SEPARATE_RETENTION_POLICY" | "DELETION_TIMESTAMP_INVALID"
      | "DELETE_DEADLINE_NOT_REACHED" | "SCOPED_LEGAL_OR_SAFETY_HOLD"
      | "HOLD_STATE_UNAVAILABLE" | "HOLD_REVIEW_REQUIRED" };

/** Active content is purged only after 24 hours and only after hold lookup succeeds. */
export function evaluateConversationContentPurge(input: ConversationPurgeInput): ConversationPurgeDecision {
  if (![
    "messages", "attachments", "derived_media", "safety_evidence", "audit_records", "backups",
  ].includes(input.dataClass)) {
    return { purge: false, reason: "INVALID_DATA_CLASS" };
  }
  if (["safety_evidence", "audit_records", "backups"].includes(input.dataClass)) {
    return { purge: false, reason: "SEPARATE_RETENTION_POLICY" };
  }
  if (input.holdStateAvailable !== true) {
    return { purge: false, reason: "HOLD_STATE_UNAVAILABLE" };
  }
  const requestedAt = Date.parse(input.deletionRequestedAt);
  if (!Number.isFinite(requestedAt) || requestedAt > input.now.getTime()) {
    return { purge: false, reason: "DELETION_TIMESTAMP_INVALID" };
  }
  const dueAtMs = requestedAt + CONVERSATION_CONTENT_DELETE_HOURS * HOUR_MS;
  const dueAt = new Date(dueAtMs).toISOString();
  if (input.now.getTime() < dueAtMs) return { purge: false, reason: "DELETE_DEADLINE_NOT_REACHED" };

  const hold = input.hold;
  if (hold === null) return { purge: true, dueAt };
  if (hold === undefined || typeof hold.active !== "boolean") {
    return { purge: false, reason: "HOLD_REVIEW_REQUIRED" };
  }
  if (hold.active === false) return { purge: true, dueAt };

  if (
    hold.authorized !== true ||
    hold.conversationId !== input.conversationId ||
    !Array.isArray(hold.dataClasses) ||
    hold.dataClasses.some((value) =>
      !["messages", "attachments", "derived_media", "safety_evidence", "audit_records", "backups"].includes(value)
    )
  ) {
    return { purge: false, reason: "HOLD_REVIEW_REQUIRED" };
  }
  if (hold.dataClasses.includes(input.dataClass)) {
    return { purge: false, reason: "SCOPED_LEGAL_OR_SAFETY_HOLD" };
  }
  return { purge: true, dueAt };
}
