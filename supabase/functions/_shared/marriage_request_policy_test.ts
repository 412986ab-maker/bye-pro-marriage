import {
  evaluateRequestCreation,
  evaluateRequestTransition,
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
  pairCooldownMs: 60_000,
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

Deno.test("request policy fails closed for unavailable policy, ineligible accounts, blocks and missing cooldown configuration", () => {
  const cases: Array<[Partial<RequestCreationInput>, string]> = [
    [{ policyAvailable: false }, "POLICY_UNAVAILABLE"],
    [{ senderEligible: false }, "ACCOUNT_INELIGIBLE"],
    [{ blocked: true }, "BLOCKED"],
    [{ pairCooldownMs: null }, "COOLDOWN_POLICY_UNAVAILABLE"],
    [{ pairCooldownMs: undefined }, "COOLDOWN_POLICY_UNAVAILABLE"],
    [{ pairCooldownMs: -1 }, "COOLDOWN_POLICY_UNAVAILABLE"],
    [{ pairCooldownMs: 0 }, "COOLDOWN_POLICY_UNAVAILABLE"],
    [{ pairCooldownMs: Number.NaN }, "COOLDOWN_POLICY_UNAVAILABLE"],
    [{ pairCooldownMs: Number.POSITIVE_INFINITY }, "COOLDOWN_POLICY_UNAVAILABLE"],
    [{ pairCooldownMs: 1.5 }, "COOLDOWN_POLICY_UNAVAILABLE"],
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
    existingRequests: [{ senderId: "member-a", recipientId: "member-b", state: "withdrawn" }],
  }, now);
  if (!result.allowed) throw new Error(`Terminal request incorrectly blocked creation: ${result.reason}`);
});


Deno.test("declined and expired requests use the server-configured pair cooldown in either direction", () => {
  for (const state of ["declined", "expired"] as const) {
    const result = evaluateRequestCreation({
      ...base,
      pairCooldownMs: 120_000,
      existingRequests: [{
        senderId: "member-b",
        recipientId: "member-a",
        state,
        terminalAt: "2026-12-06T00:00:00.000Z",
      }],
    }, now);
    if (!result.allowed && result.reason !== "COOLDOWN_ACTIVE") {
      throw new Error(`Expected configured pair cooldown for ${state}, received ${result.reason}`);
    }
    if (result.allowed) throw new Error(`Expected configured pair cooldown for ${state}`);
  }
});

Deno.test("pair cooldown expires at the boundary configured by the server", () => {
  const boundary = new Date("2026-12-06T00:02:00.000Z");
  const result = evaluateRequestCreation({
    ...base,
    pairCooldownMs: 120_000,
    existingRequests: [{
      senderId: "member-a",
      recipientId: "member-b",
      state: "declined",
      terminalAt: "2026-12-06T00:00:00.000Z",
    }],
  }, boundary);
  if (!result.allowed) throw new Error(`Expected configured cooldown to expire at its boundary, received ${result.reason}`);
});

Deno.test("zero pair cooldown is rejected because decline must not allow an immediate repeat", () => {
  const result = evaluateRequestCreation({
    ...base,
    pairCooldownMs: 0,
    existingRequests: [{
      senderId: "member-a",
      recipientId: "member-b",
      state: "declined",
      terminalAt: "2026-12-06T00:00:00.000Z",
    }],
  }, now);
  if (result.allowed || result.reason !== "COOLDOWN_POLICY_UNAVAILABLE") {
    throw new Error(`A zero cooldown must fail closed, received ${JSON.stringify(result)}`);
  }
});

Deno.test("withdrawal and block terminal states do not invent a pair cooldown", () => {
  for (const state of ["withdrawn", "blocked"] as const) {
    const result = evaluateRequestCreation({
      ...base,
      existingRequests: [{
        senderId: "member-a",
        recipientId: "member-b",
        state,
        terminalAt: "2026-12-05T00:00:00.000Z",
      }],
    }, now);
    if (!result.allowed) throw new Error(`Unexpected cooldown after ${state}: ${result.reason}`);
  }
});

Deno.test("missing or invalid terminal timestamp fails closed", () => {
  for (const terminalAt of [null, "not-a-date", "2026-12-07T00:00:00.000Z"]) {
    const result = evaluateRequestCreation({
      ...base,
      existingRequests: [{
        senderId: "member-a",
        recipientId: "member-b",
        state: "declined",
        terminalAt,
      }],
    }, now);
    if (result.allowed || result.reason !== "POLICY_UNAVAILABLE") {
      throw new Error(`Expected fail-closed policy result, received ${JSON.stringify(result)}`);
    }
  }
});


const pendingRequest = {
  senderId: "member-a",
  recipientId: "member-b",
  state: "pending" as const,
  expiresAt: "2027-01-05T00:00:00.000Z",
};

Deno.test("only the recipient can accept or decline a pending request", () => {
  for (const action of ["accept", "decline"] as const) {
    const allowed = evaluateRequestTransition({
      request: pendingRequest, action, actorId: "member-b",
      trustedWorkflow: false, blocked: false, policyAvailable: true,
    }, now);
    const expectedState = action === "accept" ? "accepted" : "declined";
    if (!allowed.allowed || allowed.nextState !== expectedState) {
      throw new Error(`Recipient should be allowed to ${action}`);
    }
    const denied = evaluateRequestTransition({
      request: pendingRequest, action, actorId: "member-a",
      trustedWorkflow: false, blocked: false, policyAvailable: true,
    }, now);
    if (denied.allowed || denied.reason !== "UNAUTHORIZED_ACTOR") {
      throw new Error(`Sender must not ${action} their own request`);
    }
  }
});

Deno.test("only the sender can withdraw a pending request", () => {
  const allowed = evaluateRequestTransition({
    request: pendingRequest, action: "withdraw", actorId: "member-a",
    trustedWorkflow: false, blocked: false, policyAvailable: true,
  }, now);
  if (!allowed.allowed || allowed.nextState !== "withdrawn") {
    throw new Error("Sender should be allowed to withdraw");
  }
  const denied = evaluateRequestTransition({
    request: pendingRequest, action: "withdraw", actorId: "member-b",
    trustedWorkflow: false, blocked: false, policyAvailable: true,
  }, now);
  if (denied.allowed || denied.reason !== "UNAUTHORIZED_ACTOR") {
    throw new Error("Recipient must not withdraw the sender's request");
  }
});

Deno.test("only trusted workflows can expire requests and only after the expiry time", () => {
  const untrusted = evaluateRequestTransition({
    request: pendingRequest, action: "expire", actorId: null,
    trustedWorkflow: false, blocked: false, policyAvailable: true,
  }, new Date("2027-01-06T00:00:00.000Z"));
  if (untrusted.allowed || untrusted.reason !== "TRUSTED_WORKFLOW_REQUIRED") {
    throw new Error("Client must not expire a request");
  }
  const early = evaluateRequestTransition({
    request: pendingRequest, action: "expire", actorId: null,
    trustedWorkflow: true, blocked: false, policyAvailable: true,
  }, now);
  if (early.allowed || early.reason !== "REQUEST_NOT_EXPIRED") {
    throw new Error("Trusted worker must not expire a request early");
  }
  const expired = evaluateRequestTransition({
    request: pendingRequest, action: "expire", actorId: null,
    trustedWorkflow: true, blocked: false, policyAvailable: true,
  }, new Date("2027-01-06T00:00:00.000Z"));
  if (!expired.allowed || expired.nextState !== "expired") {
    throw new Error("Trusted worker should expire a due request");
  }
});

Deno.test("block terminalization requires trusted workflow and an active block", () => {
  const client = evaluateRequestTransition({
    request: pendingRequest, action: "block", actorId: null,
    trustedWorkflow: false, blocked: true, policyAvailable: true,
  }, now);
  if (client.allowed || client.reason !== "TRUSTED_WORKFLOW_REQUIRED") {
    throw new Error("Client must not set a request to blocked");
  }
  const absentBlock = evaluateRequestTransition({
    request: pendingRequest, action: "block", actorId: null,
    trustedWorkflow: true, blocked: false, policyAvailable: true,
  }, now);
  if (absentBlock.allowed || absentBlock.reason !== "BLOCK_NOT_ACTIVE") {
    throw new Error("A block outcome requires a recorded active block");
  }
  const blocked = evaluateRequestTransition({
    request: pendingRequest, action: "block", actorId: null,
    trustedWorkflow: true, blocked: true, policyAvailable: true,
  }, now);
  if (!blocked.allowed || blocked.nextState !== "blocked") {
    throw new Error("Trusted block workflow should terminalize the pending request");
  }
});

Deno.test("current blocks and expired requests prevent acceptance", () => {
  const blocked = evaluateRequestTransition({
    request: pendingRequest, action: "accept", actorId: "member-b",
    trustedWorkflow: false, blocked: true, policyAvailable: true,
  }, now);
  if (blocked.allowed || blocked.reason !== "BLOCKED" || blocked.terminalState !== "blocked") {
    throw new Error("A current block must prevent acceptance");
  }
  const expired = evaluateRequestTransition({
    request: pendingRequest, action: "accept", actorId: "member-b",
    trustedWorkflow: false, blocked: false, policyAvailable: true,
  }, new Date("2027-01-06T00:00:00.000Z"));
  if (expired.allowed || expired.reason !== "REQUEST_EXPIRED" || expired.terminalState !== "expired") {
    throw new Error("An expired request must not be accepted");
  }
});

Deno.test("terminal requests cannot transition again", () => {
  const result = evaluateRequestTransition({
    request: { ...pendingRequest, state: "accepted" },
    action: "decline", actorId: "member-b",
    trustedWorkflow: false, blocked: false, policyAvailable: true,
  }, now);
  if (result.allowed || result.reason !== "REQUEST_NOT_PENDING") {
    throw new Error("A terminal request must remain immutable");
  }
});


Deno.test("request creation fails closed when block or cooldown state is missing", () => {
  const cases = [
    [{ blocked: null }, "BLOCK_STATE_UNAVAILABLE"],
    [{ blocked: undefined }, "BLOCK_STATE_UNAVAILABLE"],
    [{ pairCooldownMs: null }, "COOLDOWN_POLICY_UNAVAILABLE"],
    [{ pairCooldownMs: undefined }, "COOLDOWN_POLICY_UNAVAILABLE"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateRequestCreation({ ...base, ...override }, now);
    if (result.allowed || result.reason !== expected) {
      throw new Error(`Expected ${expected}: ${JSON.stringify(result)}`);
    }
  }
});

Deno.test("request transitions fail closed when block state is not explicitly known", () => {
  for (const blocked of [null, undefined] as const) {
    const result = evaluateRequestTransition({
      request: pendingRequest, action: "accept", actorId: "member-b",
      trustedWorkflow: false, blocked, policyAvailable: true,
    }, now);
    if (result.allowed || result.reason !== "BLOCK_STATE_UNAVAILABLE") {
      throw new Error("Missing block state must not allow a request transition");
    }
  }
});


Deno.test("request creation rejects invalid clocks, malformed identities and malformed existing records", () => {
  const invalidClock = evaluateRequestCreation(base, new Date(Number.NaN));
  if (invalidClock.allowed || invalidClock.reason !== "CURRENT_TIME_INVALID") {
    throw new Error("Invalid current time was accepted");
  }
  const badIds = [
    [{ senderId: " " }, "INVALID_MEMBER_ID"],
    [{ recipientId: " member-b " }, "INVALID_MEMBER_ID"],
    [{ senderId: 7 as never }, "INVALID_MEMBER_ID"],
  ] as const;
  for (const [override, expected] of badIds) {
    const result = evaluateRequestCreation({ ...base, ...override }, now);
    if (result.allowed || result.reason !== expected) throw new Error(`Expected ${expected}`);
  }
  const malformedRecords = evaluateRequestCreation({
    ...base, existingRequests: [null] as never,
  }, now);
  if (malformedRecords.allowed || malformedRecords.reason !== "POLICY_UNAVAILABLE") {
    throw new Error("Malformed existing request record was accepted");
  }
  const invalidEligibility = evaluateRequestCreation({
    ...base, senderEligible: "true" as never,
  }, now);
  if (invalidEligibility.allowed || invalidEligibility.reason !== "ACCOUNT_INELIGIBLE") {
    throw new Error("Non-boolean eligibility was accepted");
  }
});

Deno.test("request transition rejects invalid clocks, actions and request records", () => {
  const invalidClock = evaluateRequestTransition({
    request: pendingRequest, action: "accept", actorId: "member-b",
    trustedWorkflow: false, blocked: false, policyAvailable: true,
  }, new Date(Number.NaN));
  if (invalidClock.allowed || invalidClock.reason !== "CURRENT_TIME_INVALID") {
    throw new Error("Invalid transition clock was accepted");
  }
  const unknownAction = evaluateRequestTransition({
    request: pendingRequest, action: "delete" as never, actorId: "member-b",
    trustedWorkflow: false, blocked: false, policyAvailable: true,
  }, now);
  if (unknownAction.allowed || unknownAction.reason !== "INVALID_ACTION") {
    throw new Error("Unknown request transition was accepted");
  }
  const invalidRequest = evaluateRequestTransition({
    request: null as never, action: "accept", actorId: "member-b",
    trustedWorkflow: false, blocked: false, policyAvailable: true,
  }, now);
  if (invalidRequest.allowed || invalidRequest.reason !== "REQUEST_RECORD_UNAVAILABLE") {
    throw new Error("Malformed request record was accepted");
  }
  const invalidTrustedFlag = evaluateRequestTransition({
    request: pendingRequest, action: "expire", actorId: null,
    trustedWorkflow: "true" as never, blocked: false, policyAvailable: true,
  }, new Date("2027-01-06T00:00:00.000Z"));
  if (invalidTrustedFlag.allowed || invalidTrustedFlag.reason !== "TRUSTED_WORKFLOW_REQUIRED") {
    throw new Error("Non-boolean workflow trust flag was accepted");
  }
});
