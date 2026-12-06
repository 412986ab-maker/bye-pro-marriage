import {
  evaluateConversationDeletionRequest,
  evaluateConversationContentPurge,
  CONVERSATION_CONTENT_DELETE_HOURS,
} from "./conversation_deletion_policy.ts";

const now = new Date("2026-12-06T09:00:00.000Z");
const base = {
  actorId: "member-a", participantAccountIds: ["member-a", "member-b"],
  conversationId: "conversation-1", authUserVerified: true, policyAvailable: true, deletionRequestedAt: null,
};

Deno.test("participant deletion request immediately hides the conversation and sets a 24-hour deadline", () => {
  const result = evaluateConversationDeletionRequest(base, now);
  if (!result.allowed || !result.changed || !result.hideImmediately) throw new Error("Deletion request should hide the conversation immediately");
  const expected = new Date(now.getTime() + CONVERSATION_CONTENT_DELETE_HOURS * 3_600_000).toISOString();
  if (result.deleteDueAt !== expected) throw new Error("Active content deletion deadline is not 24 hours");
});
Deno.test("only an authenticated participant may request deletion; repeats preserve original deadline", () => {
  const outsider = evaluateConversationDeletionRequest({ ...base, actorId: "member-c" }, now);
  if (outsider.allowed || outsider.reason !== "NOT_A_PARTICIPANT") throw new Error("Outsider deletion was accepted");
  const anonymous = evaluateConversationDeletionRequest({ ...base, authUserVerified: false }, now);
  if (anonymous.allowed || anonymous.reason !== "AUTH_NOT_VERIFIED") throw new Error("Anonymous deletion was accepted");
  const repeated = evaluateConversationDeletionRequest({ ...base, deletionRequestedAt: "2026-12-05T09:00:00.000Z" }, now);
  if (!repeated.allowed || repeated.changed || repeated.deleteDueAt !== "2026-12-06T09:00:00.000Z") {
    throw new Error("Repeated request should not reset the original 24-hour deadline");
  }
});
const purgeBase = {
  conversationId: "conversation-1", deletionRequestedAt: "2026-12-06T09:00:00.000Z",
  now: new Date("2026-12-07T10:00:00.000Z"), holdStateAvailable: true,
};
Deno.test("message, attachment and derivative purge runs only after the 24-hour deadline", () => {
  const before = evaluateConversationContentPurge({
    ...purgeBase, dataClass: "messages", now: new Date("2026-12-07T08:59:59.000Z"), hold: null,
  });
  if (before.purge || before.reason !== "DELETE_DEADLINE_NOT_REACHED") throw new Error("Content was purged too early");
  for (const dataClass of ["messages", "attachments", "derived_media"] as const) {
    const due = evaluateConversationContentPurge({ ...purgeBase, dataClass, hold: null });
    if (!due.purge) throw new Error(`Due ${dataClass} content was not purgeable`);
  }
});
Deno.test("unknown hold state fails closed without allowing active-content purge", () => {
  const result = evaluateConversationContentPurge({
    ...purgeBase, dataClass: "messages", holdStateAvailable: false, hold: null,
  });
  if (result.purge || result.reason !== "HOLD_STATE_UNAVAILABLE") throw new Error("Missing hold state must prevent purge");
});
Deno.test("only an authorized hold for the exact conversation and data class can preserve active content", () => {
  const cases = [
    { active: true, authorized: false, conversationId: "conversation-1", dataClasses: ["messages"] as const },
    { active: true, authorized: true, conversationId: "conversation-2", dataClasses: ["messages"] as const },
    { active: true, authorized: true, conversationId: "conversation-1", dataClasses: ["attachments"] as const },
  ];
  for (const hold of cases.slice(0, 2)) {
    const result = evaluateConversationContentPurge({ ...purgeBase, dataClass: "messages", hold });
    if (result.purge || result.reason !== "HOLD_REVIEW_REQUIRED") throw new Error("Unauthorized/mismatched hold did not stop deletion");
  }
  const unrelated = evaluateConversationContentPurge({ ...purgeBase, dataClass: "messages", hold: cases[2] });
  if (!unrelated.purge) throw new Error("Attachment-only hold blocked message deletion");
  const exact = evaluateConversationContentPurge({
    ...purgeBase, dataClass: "messages",
    hold: { active: true, authorized: true, conversationId: "conversation-1", dataClasses: ["messages"] },
  });
  if (exact.purge || exact.reason !== "SCOPED_LEGAL_OR_SAFETY_HOLD") throw new Error("Exact hold did not preserve the held class");
});
Deno.test("safety evidence, audit records and backups follow separate retention schedules", () => {
  for (const dataClass of ["safety_evidence", "audit_records", "backups"] as const) {
    const result = evaluateConversationContentPurge({ ...purgeBase, dataClass, hold: null });
    if (result.purge || result.reason !== "SEPARATE_RETENTION_POLICY") throw new Error(`${dataClass} used the general 24-hour rule`);
  }
});
Deno.test("missing or malformed active hold records prevent content deletion", () => {
  const cases = [
    undefined,
    { active: true, authorized: true, conversationId: "conversation-1", dataClasses: undefined },
    { active: undefined, authorized: true, conversationId: "conversation-1", dataClasses: ["messages"] },
  ] as const;
  for (const hold of cases) {
    const result = evaluateConversationContentPurge({ ...purgeBase, dataClass: "messages", hold: hold as never });
    if (result.purge || result.reason !== "HOLD_REVIEW_REQUIRED") throw new Error("Malformed hold was accepted");
  }
  const missing = evaluateConversationContentPurge({ ...purgeBase, dataClass: "messages", hold: undefined });
  if (missing.purge || missing.reason !== "HOLD_REVIEW_REQUIRED") throw new Error("Missing hold lookup was accepted");
});
Deno.test("unknown conversation data classes are never purged as ordinary content", () => {
  const result = evaluateConversationContentPurge({ ...purgeBase, dataClass: "unknown_content" as never, hold: null });
  if (result.purge || result.reason !== "INVALID_DATA_CLASS") throw new Error("Unknown data class was eligible for purge");
});
Deno.test("invalid clocks, malformed participants and out-of-range timestamps fail closed", () => {
  const invalidNow = evaluateConversationDeletionRequest(base, new Date(Number.NaN));
  if (invalidNow.allowed || invalidNow.reason !== "CURRENT_TIME_INVALID") throw new Error("Invalid clock was not rejected");
  const malformed = evaluateConversationDeletionRequest({ ...base, participantAccountIds: ["member-a", "   "] }, now);
  if (malformed.allowed || malformed.reason !== "NOT_A_PARTICIPANT") throw new Error("Malformed participant IDs were accepted");
  const invalidDue = evaluateConversationDeletionRequest({
    ...base, deletionRequestedAt: "+275760-09-12T00:00:00.000Z",
  }, new Date("+275760-09-12T12:00:00.000Z"));
  if (invalidDue.allowed || invalidDue.reason !== "REQUEST_TIMESTAMP_INVALID") throw new Error("Out-of-range due date was accepted");
  const badPurgeClock = evaluateConversationContentPurge({
    ...purgeBase, dataClass: "messages", now: new Date(Number.NaN), hold: null,
  });
  if (badPurgeClock.purge || badPurgeClock.reason !== "CURRENT_TIME_INVALID") throw new Error("Invalid purge clock was accepted");
});
