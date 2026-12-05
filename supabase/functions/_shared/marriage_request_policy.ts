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
  blocked: boolean;
  cooldownActive: boolean;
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
        | "COOLDOWN_ACTIVE"
        | "PAIR_ALREADY_PENDING";
      existingDirection?: "outgoing" | "incoming";
    };

/** Approved product policy: no numeric request cap; each request expires after 30 days. */
export const MARRIAGE_REQUEST_TTL_DAYS = 30;
export const MARRIAGE_REQUEST_PAIR_COOLDOWN_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Pure policy decision. Callers must supply server-derived identities, eligibility,
 * block state, cooldown state and the current pair's request records.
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
  if (input.blocked) return { allowed: false, reason: "BLOCKED" };
  if (input.cooldownActive) return { allowed: false, reason: "COOLDOWN_ACTIVE" };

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

  const pairCooldownMs = MARRIAGE_REQUEST_PAIR_COOLDOWN_DAYS * DAY_MS;
  if (latestCooldownAt !== Number.NEGATIVE_INFINITY &&
      now.getTime() - latestCooldownAt < pairCooldownMs) {
    return { allowed: false, reason: "COOLDOWN_ACTIVE" };
  }

  return {
    allowed: true,
    expiresAt: new Date(now.getTime() + MARRIAGE_REQUEST_TTL_DAYS * DAY_MS).toISOString(),
    maximumActiveRequests: null,
  };
}
