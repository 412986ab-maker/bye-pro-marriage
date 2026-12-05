import { evaluateConversationAccess } from "./conversation_access.ts";

const base = {
  actorAccountId: "member-a", participantAccountIds: ["member-a", "member-b"],
  actorAccountStatus: "active", conversationStatus: "active",
  action: "read" as const, blockActive: false,
  countryFeatureGate: "enabled" as const, policyAvailable: true,
};

Deno.test("both participants can read and send while all gates remain valid", () => {
  for (const action of ["read", "send"] as const) for (const actorAccountId of ["member-a", "member-b"]) {
    const result = evaluateConversationAccess({ ...base, action, actorAccountId });
    if (!result.allowed) throw new Error(`Expected ${actorAccountId} to ${action}: ${result.reason}`);
  }
});

Deno.test("unrelated members and malformed participant sets are denied", () => {
  const outsider = evaluateConversationAccess({ ...base, actorAccountId: "member-c" });
  if (outsider.allowed || outsider.reason !== "NOT_A_PARTICIPANT") throw new Error("Outsider was not denied");
  for (const participantAccountIds of [
    ["member-a"], ["member-a", "member-b", "member-c"],
    ["member-a", "member-a"], ["member-a", ""],
  ]) {
    const result = evaluateConversationAccess({ ...base, participantAccountIds });
    if (result.allowed || result.reason !== "INVALID_PARTICIPANT_SET") throw new Error("Invalid participants were accepted");
  }
});

Deno.test("non-active and unknown account states cannot read or send", () => {
  for (const actorAccountStatus of ["restricted", "suspended", "closed", "unknown", null]) {
    const result = evaluateConversationAccess({ ...base, actorAccountStatus });
    if (result.allowed || result.reason !== "ACCOUNT_NOT_ELIGIBLE") throw new Error("Non-active account was accepted");
  }
});

Deno.test("blocks, inactive conversations and unavailable policy deny access", () => {
  const cases = [
    [{ blockActive: true }, "BLOCKED"],
    [{ blockActive: null }, "BLOCK_STATE_UNAVAILABLE"],
    [{ conversationStatus: "closed" }, "CONVERSATION_NOT_ACTIVE"],
    [{ conversationStatus: "restricted" }, "CONVERSATION_NOT_ACTIVE"],
    [{ countryFeatureGate: "disabled" }, "COUNTRY_FEATURE_DISABLED"],
    [{ countryFeatureGate: "unknown" }, "COUNTRY_FEATURE_DISABLED"],
    [{ countryFeatureGate: null }, "COUNTRY_FEATURE_DISABLED"],
    [{ policyAvailable: false }, "POLICY_UNAVAILABLE"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateConversationAccess({ ...base, ...override });
    if (result.allowed || result.reason !== expected) throw new Error(`Expected ${expected}: ${JSON.stringify(result)}`);
  }
});
