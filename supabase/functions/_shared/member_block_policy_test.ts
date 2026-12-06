import { evaluateBlockCommand } from "./member_block_policy.ts";

const base = {
  actorId: "member-a", targetId: "member-b", action: "block" as const,
  authUserVerified: true, actorAccountStatus: "active",
  actorHasOutgoingBlock: false, existingBlock: null, policyAvailable: true,
};

Deno.test("blocking applies mutual interaction denial and does not restore prior consent", () => {
  const result = evaluateBlockCommand(base);
  if (!result.allowed || !result.changed || !result.actorHasOutgoingBlock) throw new Error("Block should be applied");
  if (
    !result.effects.denyDiscovery ||
    !result.effects.denyNewRequests ||
    !result.effects.denyConversationReadsAndSends ||
    !result.effects.denyMediaReads ||
    !result.effects.terminalizePendingRequests ||
    !result.effects.permanentlyCloseExistingConversations ||
    !result.effects.revokeExistingMediaGrants ||
    result.effects.restorePriorConsentOnUnblock !== false
  ) throw new Error("Block effects do not match the approved bilateral policy");
});

Deno.test("repeated block and repeated unblock are idempotent", () => {
  const blockAgain = evaluateBlockCommand({ ...base, actorHasOutgoingBlock: true });
  if (!blockAgain.allowed || blockAgain.changed || !blockAgain.actorHasOutgoingBlock) {
    throw new Error("Repeated block should be a no-op");
  }
  const unblockAgain = evaluateBlockCommand({ ...base, action: "unblock", actorHasOutgoingBlock: false });
  if (!unblockAgain.allowed || unblockAgain.changed || unblockAgain.actorHasOutgoingBlock) {
    throw new Error("Repeated unblock should be a no-op");
  }
});

Deno.test("only the original blocker can unblock the pair", () => {
  const denied = evaluateBlockCommand({
    ...base, action: "unblock", actorHasOutgoingBlock: true,
    existingBlock: { blockerId: "member-a", blockedId: "member-b" },
    actorId: "member-b",
    targetId: "member-a",
  });
  if (denied.allowed || denied.reason !== "NOT_BLOCK_OWNER") throw new Error("Blocked member must not remove the blocker’s action");
  const allowed = evaluateBlockCommand({
    ...base, action: "unblock", actorHasOutgoingBlock: true,
    existingBlock: { blockerId: "member-a", blockedId: "member-b" },
  });
  if (!allowed.allowed || !allowed.changed || allowed.actorHasOutgoingBlock) throw new Error("Block owner should be able to unblock");
});

Deno.test("self-block, unauthenticated, closed, unknown and missing block state fail closed", () => {
  const cases = [
    [{ targetId: "member-a" }, "INVALID_TARGET"],
    [{ authUserVerified: false }, "AUTH_NOT_VERIFIED"],
    [{ actorAccountStatus: "closed" }, "ACCOUNT_CLOSED"],
    [{ actorAccountStatus: "unknown" }, "ACCOUNT_CLOSED"],
    [{ actorAccountStatus: null }, "ACCOUNT_STATE_UNAVAILABLE"],
    [{ actorHasOutgoingBlock: null }, "BLOCK_STATE_UNAVAILABLE"],
    [{ policyAvailable: false }, "POLICY_UNAVAILABLE"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateBlockCommand({ ...base, ...override });
    if (result.allowed || result.reason !== expected) throw new Error(`Expected ${expected}: ${JSON.stringify(result)}`);
  }
});


Deno.test("block policy rejects blank, padded and non-string identities", () => {
  const cases = [
    [{ actorId: "" }, "INVALID_TARGET"],
    [{ actorId: " " }, "INVALID_TARGET"],
    [{ targetId: " member-b " }, "INVALID_TARGET"],
    [{ actorId: 7 as never }, "INVALID_TARGET"],
    [{ targetId: null }, "INVALID_TARGET"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateBlockCommand({ ...base, ...override });
    if (result.allowed || result.reason !== expected) {
      throw new Error("Malformed actor/target identity was accepted.");
    }
  }
});

Deno.test("unblock rejects malformed original block records", () => {
  const cases = [
    null,
    { blockerId: "", blockedId: "member-b" },
    { blockerId: "member-a ", blockedId: "member-b" },
    { blockerId: 7, blockedId: "member-b" },
  ] as const;
  for (const existingBlock of cases) {
    const result = evaluateBlockCommand({
      ...base,
      action: "unblock",
      actorHasOutgoingBlock: true,
      existingBlock: existingBlock as never,
    });
    if (result.allowed || result.reason !== "NOT_BLOCK_OWNER") {
      throw new Error("Malformed stored block record must not authorize unblock.");
    }
  }
});

Deno.test("unknown block actions are never interpreted as unblock", () => {
  const result = evaluateBlockCommand({
    ...base, action: "restore" as never, actorHasOutgoingBlock: true,
    existingBlock: { blockerId: "member-a", blockedId: "member-b" },
  });
  if (result.allowed || result.reason !== "INVALID_ACTION") {
    throw new Error("Unknown block action was interpreted as unblock");
  }
});
