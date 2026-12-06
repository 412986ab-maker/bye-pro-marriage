import { evaluateBlockCommand } from "./member_block_policy.ts";

const base = {
  actorId: "member-a", targetId: "member-b", action: "block" as const,
  authUserVerified: true, actorAccountStatus: "active",
  pairIsBlocked: false, existingBlock: null, policyAvailable: true,
};

Deno.test("blocking applies mutual interaction denial and does not restore prior consent", () => {
  const result = evaluateBlockCommand(base);
  if (!result.allowed || !result.changed || !result.pairIsBlocked) throw new Error("Block should be applied");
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
  const blockAgain = evaluateBlockCommand({ ...base, pairIsBlocked: true });
  if (!blockAgain.allowed || blockAgain.changed || !blockAgain.pairIsBlocked) {
    throw new Error("Repeated block should be a no-op");
  }
  const unblockAgain = evaluateBlockCommand({ ...base, action: "unblock", pairIsBlocked: false });
  if (!unblockAgain.allowed || unblockAgain.changed || unblockAgain.pairIsBlocked) {
    throw new Error("Repeated unblock should be a no-op");
  }
});

Deno.test("only the original blocker can unblock the pair", () => {
  const denied = evaluateBlockCommand({
    ...base, action: "unblock", pairIsBlocked: true,
    existingBlock: { blockerId: "member-a", blockedId: "member-b" },
    actorId: "member-b",
    targetId: "member-a",
  });
  if (denied.allowed || denied.reason !== "NOT_BLOCK_OWNER") throw new Error("Blocked member must not remove the blocker’s action");
  const allowed = evaluateBlockCommand({
    ...base, action: "unblock", pairIsBlocked: true,
    existingBlock: { blockerId: "member-a", blockedId: "member-b" },
  });
  if (!allowed.allowed || !allowed.changed || allowed.pairIsBlocked) throw new Error("Block owner should be able to unblock");
});

Deno.test("self-block, unauthenticated, closed, unknown and missing block state fail closed", () => {
  const cases = [
    [{ targetId: "member-a" }, "INVALID_TARGET"],
    [{ authUserVerified: false }, "AUTH_NOT_VERIFIED"],
    [{ actorAccountStatus: "closed" }, "ACCOUNT_CLOSED"],
    [{ actorAccountStatus: "unknown" }, "ACCOUNT_CLOSED"],
    [{ actorAccountStatus: null }, "ACCOUNT_STATE_UNAVAILABLE"],
    [{ pairIsBlocked: null }, "BLOCK_STATE_UNAVAILABLE"],
    [{ policyAvailable: false }, "POLICY_UNAVAILABLE"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateBlockCommand({ ...base, ...override });
    if (result.allowed || result.reason !== expected) throw new Error(`Expected ${expected}: ${JSON.stringify(result)}`);
  }
});


Deno.test("unknown block actions are never interpreted as unblock", () => {
  const result = evaluateBlockCommand({
    ...base, action: "restore" as never, pairIsBlocked: true,
    existingBlock: { blockerId: "member-a", blockedId: "member-b" },
  });
  if (result.allowed || result.reason !== "INVALID_ACTION") {
    throw new Error("Unknown block action was interpreted as unblock");
  }
});
