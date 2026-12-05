import {
  evaluateRequestCreation,
  MARRIAGE_REQUEST_TTL_DAYS,
  type RequestCreationInput,
} from "./marriage_request_policy.ts";

const now = new Date("2026-12-06T00:00:00.000Z");
const base: RequestCreationInput = {
  senderId: "member-a",
  recipientId: "member-b",
  policyAvailable: true,
  senderEligible: true,
  recipientEligible: true,
  blocked: false,
  cooldownActive: false,
  existingRequests: [],
};

Deno.test("request policy allows creation without a numeric active-request cap", () => {
  const result = evaluateRequestCreation(base, now);
  if (!result.allowed) throw new Error(`Expected allow, received ${result.reason}`);
  if (result.maximumActiveRequests !== null) throw new Error("A numeric request cap must not be imposed");
});

Deno.test("new request expires after the approved 30-day period", () => {
  const result = evaluateRequestCreation(base, now);
  if (!result.allowed) throw new Error("Expected request to be allowed");
  const expected = new Date(now.getTime() + MARRIAGE_REQUEST_TTL_DAYS * 86_400_000).toISOString();
  if (result.expiresAt !== expected) throw new Error(`Expected ${expected}, received ${result.expiresAt}`);
});

Deno.test("request policy surfaces an existing incoming pending request instead of duplicating it", () => {
  const result = evaluateRequestCreation({
    ...base,
    existingRequests: [{ senderId: "member-b", recipientId: "member-a", state: "pending" }],
  }, now);
  if (result.allowed || result.reason !== "PAIR_ALREADY_PENDING" || result.existingDirection !== "incoming") {
    throw new Error(`Expected incoming pending request, received ${JSON.stringify(result)}`);
  }
});

Deno.test("request policy blocks duplicate outgoing pending requests", () => {
  const result = evaluateRequestCreation({
    ...base,
    existingRequests: [{ senderId: "member-a", recipientId: "member-b", state: "pending" }],
  }, now);
  if (result.allowed || result.reason !== "PAIR_ALREADY_PENDING" || result.existingDirection !== "outgoing") {
    throw new Error(`Expected outgoing duplicate denial, received ${JSON.stringify(result)}`);
  }
});

Deno.test("request policy fails closed for unavailable policy, ineligible accounts, blocks and cooldown", () => {
  const cases: Array<[Partial<RequestCreationInput>, string]> = [
    [{ policyAvailable: false }, "POLICY_UNAVAILABLE"],
    [{ senderEligible: false }, "ACCOUNT_INELIGIBLE"],
    [{ blocked: true }, "BLOCKED"],
    [{ cooldownActive: true }, "COOLDOWN_ACTIVE"],
    [{ senderId: "member-a", recipientId: "member-a" }, "SELF_REQUEST"],
  ];
  for (const [override, expected] of cases) {
    const result = evaluateRequestCreation({ ...base, ...override }, now);
    if (result.allowed || result.reason !== expected) {
      throw new Error(`Expected ${expected}, received ${JSON.stringify(result)}`);
    }
  }
});

Deno.test("terminal requests do not block a new request", () => {
  const result = evaluateRequestCreation({
    ...base,
    existingRequests: [{ senderId: "member-a", recipientId: "member-b", state: "declined" }],
  }, now);
  if (!result.allowed) throw new Error(`Terminal request incorrectly blocked creation: ${result.reason}`);
});
