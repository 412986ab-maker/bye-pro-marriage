import { evaluateConversationAccess } from "./conversation_access.ts";
const base = {
  actorAccountId: "member-a",
  participantAccountIds: ["member-a", "member-b"],
  participantAccountStates: [
    { accountId: "member-a", status: "active" },
    { accountId: "member-b", status: "active" },
  ],
  originatingRequestState: "accepted", conversationStatus: "active",
  action: "read" as const, blockActive: false,
  countryFeatureGate: "enabled" as const, policyAvailable: true,
};

Deno.test("both participants can read and send while every gate remains valid", () => {
  for (const action of ["read", "send"] as const) for (const actorAccountId of ["member-a", "member-b"]) {
    const result = evaluateConversationAccess({ ...base, action, actorAccountId });
    if (!result.allowed) throw new Error(`Expected ${actorAccountId} to ${action}: ${result.reason}`);
  }
});
Deno.test("unrelated members and malformed participant sets are denied", () => {
  const outsider = evaluateConversationAccess({ ...base, actorAccountId: "member-c" });
  if (outsider.allowed || outsider.reason !== "NOT_A_PARTICIPANT") throw new Error("Outsider was not denied");
  for (const participantAccountIds of [
    ["member-a"], ["member-a", "member-b", "member-c"], ["member-a", "member-a"],
    ["member-a", ""], ["member-a", " "],
  ]) {
    const result = evaluateConversationAccess({ ...base, participantAccountIds });
    if (result.allowed || result.reason !== "INVALID_PARTICIPANT_SET") throw new Error("Invalid participants were accepted");
  }
  const missingStates = evaluateConversationAccess({ ...base, participantAccountStates: undefined });
  if (missingStates.allowed || missingStates.reason !== "ACCOUNT_STATE_UNAVAILABLE") {
    throw new Error("Missing participant account states must deny access");
  }
});
Deno.test("both participants must remain active", () => {
  for (const status of ["restricted", "suspended", "closed", "unknown", null]) {
    const result = evaluateConversationAccess({
      ...base, participantAccountStates: [
        { accountId: "member-a", status: "active" }, { accountId: "member-b", status },
      ],
    });
    if (result.allowed || result.reason !== "ACCOUNT_NOT_ELIGIBLE") throw new Error("Non-active participant was accepted");
  }
});
Deno.test("conversation must come from an accepted request and remain active", () => {
  for (const originatingRequestState of ["pending", "declined", null, undefined]) {
    const result = evaluateConversationAccess({ ...base, originatingRequestState });
    if (result.allowed || result.reason !== "REQUEST_NOT_ACCEPTED") throw new Error("Conversation without accepted request was accepted");
  }
  const closed = evaluateConversationAccess({ ...base, conversationStatus: "closed" });
  if (closed.allowed || closed.reason !== "CONVERSATION_NOT_ACTIVE") throw new Error("Closed conversation was accepted");
});
Deno.test("blocks and missing block state deny access", () => {
  for (const [blockActive, expected] of [
    [true, "BLOCKED"], [null, "BLOCK_STATE_UNAVAILABLE"], [undefined, "BLOCK_STATE_UNAVAILABLE"],
  ] as const) {
    const result = evaluateConversationAccess({ ...base, blockActive });
    if (result.allowed || result.reason !== expected) throw new Error(`Expected ${expected}`);
  }
});
Deno.test("country and policy gates fail closed", () => {
  for (const countryFeatureGate of ["disabled", "unknown", null, undefined] as const) {
    const result = evaluateConversationAccess({ ...base, countryFeatureGate });
    if (result.allowed || result.reason !== "COUNTRY_FEATURE_DISABLED") throw new Error("Unavailable country feature gate was accepted");
  }
  const noPolicy = evaluateConversationAccess({ ...base, policyAvailable: false });
  if (noPolicy.allowed || noPolicy.reason !== "POLICY_UNAVAILABLE") throw new Error("Missing policy was accepted");
});
Deno.test("unknown conversation actions and malformed participant state fail closed", () => {
  const invalidAction = evaluateConversationAccess({ ...base, action: "delete" as never });
  if (invalidAction.allowed || invalidAction.reason !== "INVALID_ACTION") throw new Error("Unknown conversation action was accepted");
  for (const participantAccountStates of [
    [null, { accountId: "member-b", status: "active" }],
    [{ accountId: "member-a", status: "active" }, { accountId: "member-b", status: 7 }],
  ] as const) {
    const result = evaluateConversationAccess({ ...base, participantAccountStates: participantAccountStates as never });
    if (result.allowed || result.reason !== "ACCOUNT_STATE_UNAVAILABLE") throw new Error("Malformed account-state data was accepted");
  }
});
