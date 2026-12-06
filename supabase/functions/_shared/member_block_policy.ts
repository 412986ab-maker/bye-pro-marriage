export type BlockCommand = "block" | "unblock";
export type BlockPolicyInput = Readonly<{
  actorId: string | null;
  targetId: string | null;
  action: BlockCommand;
  authUserVerified: boolean;
  actorAccountStatus: string | null | undefined;
  actorHasOutgoingBlock: boolean | null;
  existingBlock: Readonly<{ blockerId: string; blockedId: string }> | null;
  policyAvailable: boolean;
}>;

export type BlockPolicyDecision =
  | { allowed: true; changed: boolean; actorHasOutgoingBlock: boolean; effects: Readonly<{
      denyDiscovery: boolean;
      denyNewRequests: boolean;
      denyConversationReadsAndSends: boolean;
      denyMediaReads: boolean;
      terminalizePendingRequests: boolean;
      permanentlyCloseExistingConversations: boolean;
      revokeExistingMediaGrants: boolean;
      restorePriorConsentOnUnblock: false;
    }> }
  | { allowed: false; reason:
      | "POLICY_UNAVAILABLE" | "INVALID_ACTION" | "AUTH_NOT_VERIFIED" | "INVALID_TARGET"
      | "ACCOUNT_STATE_UNAVAILABLE" | "ACCOUNT_CLOSED" | "BLOCK_STATE_UNAVAILABLE"
      | "NOT_BLOCK_OWNER" };

const BLOCK_EFFECTS = Object.freeze({
  denyDiscovery: true,
  denyNewRequests: true,
  denyConversationReadsAndSends: true,
  denyMediaReads: true,
  terminalizePendingRequests: true,
  permanentlyCloseExistingConversations: true,
  revokeExistingMediaGrants: true,
  restorePriorConsentOnUnblock: false as const,
});

/** Bilateral interaction block. Unblocking never restores previous relationship consent. */
export function evaluateBlockCommand(input: BlockPolicyInput): BlockPolicyDecision {
  if (input.action !== "block" && input.action !== "unblock") {
    return { allowed: false, reason: "INVALID_ACTION" };
  }
  if (input.policyAvailable !== true) return { allowed: false, reason: "POLICY_UNAVAILABLE" };
  if (input.authUserVerified !== true) return { allowed: false, reason: "AUTH_NOT_VERIFIED" };
  if (typeof input.actorId !== "string" || typeof input.targetId !== "string" ||
      !input.actorId.trim() || !input.targetId.trim() ||
      input.actorId !== input.actorId.trim() || input.targetId !== input.targetId.trim() ||
      input.actorId === input.targetId) {
    return { allowed: false, reason: "INVALID_TARGET" };
  }
  if (!input.actorAccountStatus) return { allowed: false, reason: "ACCOUNT_STATE_UNAVAILABLE" };
  if (input.actorAccountStatus === "closed" || !["active", "restricted", "suspended"].includes(input.actorAccountStatus)) {
    return { allowed: false, reason: "ACCOUNT_CLOSED" };
  }
  if (typeof input.actorHasOutgoingBlock !== "boolean") {
    return { allowed: false, reason: "BLOCK_STATE_UNAVAILABLE" };
  }

  if (input.action === "block") {
    return {
      allowed: true,
      changed: !input.actorHasOutgoingBlock,
      actorHasOutgoingBlock: true,
      effects: BLOCK_EFFECTS,
    };
  }

  if (!input.actorHasOutgoingBlock) {
    return {
      allowed: true,
      changed: false,
      actorHasOutgoingBlock: false,
      effects: BLOCK_EFFECTS,
    };
  }

  if (
    !input.existingBlock ||
    typeof input.existingBlock.blockerId !== "string" ||
    typeof input.existingBlock.blockedId !== "string" ||
    !input.existingBlock.blockerId.trim() ||
    !input.existingBlock.blockedId.trim() ||
    input.existingBlock.blockerId !== input.existingBlock.blockerId.trim() ||
    input.existingBlock.blockedId !== input.existingBlock.blockedId.trim() ||
    input.existingBlock.blockerId !== input.actorId ||
    input.existingBlock.blockedId !== input.targetId
  ) {
    return { allowed: false, reason: "NOT_BLOCK_OWNER" };
  }

  return {
    allowed: true,
    changed: true,
    actorHasOutgoingBlock: false,
    effects: BLOCK_EFFECTS,
  };
}
