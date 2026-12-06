export type RequestState = "pending" | "accepted" | "declined" | "withdrawn" | "expired" | "blocked";

export type ExistingPairRequest = Readonly<{
  senderId: string;
  recipientId: string;
  state: RequestState;
  /** Required for declined/expired records so the pair cooldown can be evaluated safely. */
  terminalAt?: string | null;
}>;

export type RequestCreationInput = Readonly<{
  senderId: string;
  recipientId: string;
  policyAvailable: boolean;
  senderEligible: boolean;
  recipientEligible: boolean;
  blocked: boolean | null | undefined;
  /** Server-owned duration from the central request policy; null/undefined is not configured. */
  pairCooldownMs: number | null | undefined;
  existingRequests: readonly ExistingPairRequest[];
}>;

export type RequestCreationDecision =
  | { allowed: true; expiresAt: string; maximumActiveRequests: null }
  | {
      allowed: false;
      reason:
        | "POLICY_UNAVAILABLE"
        | "SELF_REQUEST"
        | "ACCOUNT_INELIGIBLE"
        | "BLOCKED"
        | "BLOCK_STATE_UNAVAILABLE"
        | "COOLDOWN_POLICY_UNAVAILABLE"
        | "COOLDOWN_ACTIVE"
        | "PAIR_ALREADY_PENDING";
      existingDirection?: "outgoing" | "incoming";
    };

/** Approved product policy: no numeric request cap; each request expires after 30 days. */
export const MARRIAGE_REQUEST_TTL_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Pure policy decision. Callers must supply server-derived identities, eligibility,
 * block state, central server-owned cooldown duration and the current pair's request records.
 * This helper never reads client-supplied actor IDs or performs persistence.
 */
export function evaluateRequestCreation(
  input: RequestCreationInput,
  now: Date,
): RequestCreationDecision {
  if (!input.policyAvailable) return { allowed: false, reason: "POLICY_UNAVAILABLE" };
  if (!input.senderId || !input.recipientId || input.senderId === input.recipientId) {
    return { allowed: false, reason: "SELF_REQUEST" };
  }
  if (!input.senderEligible || !input.recipientEligible) {
    return { allowed: false, reason: "ACCOUNT_INELIGIBLE" };
  }
  if (input.blocked === true) return { allowed: false, reason: "BLOCKED" };
  if (input.blocked !== false) return { allowed: false, reason: "BLOCK_STATE_UNAVAILABLE" };
  if (input.pairCooldownMs === null || input.pairCooldownMs === undefined ||
      !Number.isSafeInteger(input.pairCooldownMs) || input.pairCooldownMs < 0) {
    return { allowed: false, reason: "COOLDOWN_POLICY_UNAVAILABLE" };
  }
  if (!Array.isArray(input.existingRequests)) return { allowed: false, reason: "POLICY_UNAVAILABLE" };

  const pending = input.existingRequests.find((request) =>
    request.state === "pending" &&
    ((request.senderId === input.senderId && request.recipientId === input.recipientId) ||
      (request.senderId === input.recipientId && request.recipientId === input.senderId))
  );

  if (pending) {
    return {
      allowed: false,
      reason: "PAIR_ALREADY_PENDING",
      existingDirection: pending.senderId === input.senderId ? "outgoing" : "incoming",
    };
  }

  const pairCooldownRecords = input.existingRequests.filter((request) =>
    (request.senderId === input.senderId && request.recipientId === input.recipientId) ||
    (request.senderId === input.recipientId && request.recipientId === input.senderId)
  ).filter((request) => request.state === "declined" || request.state === "expired");

  let latestCooldownAt = Number.NEGATIVE_INFINITY;
  for (const request of pairCooldownRecords) {
    if (!request.terminalAt) {
      return { allowed: false, reason: "POLICY_UNAVAILABLE" };
    }
    const terminalTime = Date.parse(request.terminalAt);
    if (!Number.isFinite(terminalTime) || terminalTime > now.getTime()) {
      return { allowed: false, reason: "POLICY_UNAVAILABLE" };
    }
    latestCooldownAt = Math.max(latestCooldownAt, terminalTime);
  }

  if (input.pairCooldownMs > 0 && latestCooldownAt !== Number.NEGATIVE_INFINITY &&
      now.getTime() - latestCooldownAt < input.pairCooldownMs) {
    return { allowed: false, reason: "COOLDOWN_ACTIVE" };
  }

  return {
    allowed: true,
    expiresAt: new Date(now.getTime() + MARRIAGE_REQUEST_TTL_DAYS * DAY_MS).toISOString(),
    maximumActiveRequests: null,
  };
}


export type RequestTransitionAction = "accept" | "decline" | "withdraw" | "expire" | "block";

export type RequestTransitionInput = Readonly<{
  request: Readonly<{
    senderId: string;
    recipientId: string;
    state: RequestState;
    expiresAt: string;
  }>;
  action: RequestTransitionAction;
  actorId: string | null;
  /** True only for a trusted server-side expiry/block workflow. */
  trustedWorkflow: boolean;
  blocked: boolean | null | undefined;
  policyAvailable: boolean;
}>;

export type RequestTransitionDecision =
  | { allowed: true; nextState: Exclude<RequestState, "pending"> }
  | {
      allowed: false;
      reason:
        | "POLICY_UNAVAILABLE"
        | "REQUEST_NOT_PENDING"
        | "UNAUTHORIZED_ACTOR"
        | "TRUSTED_WORKFLOW_REQUIRED"
        | "BLOCK_NOT_ACTIVE"
        | "BLOCK_STATE_UNAVAILABLE"
        | "BLOCKED"
        | "REQUEST_EXPIRED"
        | "REQUEST_NOT_EXPIRED";
      terminalState?: "blocked" | "expired";
    };

/**
 * Pure state-transition authorization. Persistence, row locking, idempotency,
 * conversation creation and server timestamps belong to one database transaction.
 */
export function evaluateRequestTransition(
  input: RequestTransitionInput,
  now: Date,
): RequestTransitionDecision {
  if (!input.policyAvailable) return { allowed: false, reason: "POLICY_UNAVAILABLE" };
  if (input.request.state !== "pending") {
    return { allowed: false, reason: "REQUEST_NOT_PENDING" };
  }

  if (input.action === "block") {
    if (!input.trustedWorkflow) {
      return { allowed: false, reason: "TRUSTED_WORKFLOW_REQUIRED" };
    }
    if (input.blocked !== true) {
      return { allowed: false, reason: input.blocked === false ? "BLOCK_NOT_ACTIVE" : "BLOCK_STATE_UNAVAILABLE" };
    }
    return { allowed: true, nextState: "blocked" };
  }

  if (input.blocked === true) {
    return { allowed: false, reason: "BLOCKED", terminalState: "blocked" };
  }
  if (input.blocked !== false) {
    return { allowed: false, reason: "BLOCK_STATE_UNAVAILABLE" };
  }

  const expiry = Date.parse(input.request.expiresAt);
  if (!Number.isFinite(expiry)) {
    return { allowed: false, reason: "POLICY_UNAVAILABLE" };
  }

  if (input.action === "expire") {
    if (!input.trustedWorkflow) {
      return { allowed: false, reason: "TRUSTED_WORKFLOW_REQUIRED" };
    }
    if (now.getTime() < expiry) {
      return { allowed: false, reason: "REQUEST_NOT_EXPIRED" };
    }
    return { allowed: true, nextState: "expired" };
  }

  if (now.getTime() >= expiry) {
    return { allowed: false, reason: "REQUEST_EXPIRED", terminalState: "expired" };
  }

  if (input.action === "accept" || input.action === "decline") {
    if (input.actorId !== input.request.recipientId) {
      return { allowed: false, reason: "UNAUTHORIZED_ACTOR" };
    }
    return { allowed: true, nextState: input.action === "accept" ? "accepted" : "declined" };
  }

  if (input.action === "withdraw") {
    if (input.actorId !== input.request.senderId) {
      return { allowed: false, reason: "UNAUTHORIZED_ACTOR" };
    }
    return { allowed: true, nextState: "withdrawn" };
  }

  return { allowed: false, reason: "POLICY_UNAVAILABLE" };
}
