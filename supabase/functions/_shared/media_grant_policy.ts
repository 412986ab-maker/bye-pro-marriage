export const PROFILE_MEDIA_GRANT_TTL_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_DATE_MS = 8.64e15;

export type MediaGrantAction = "grant" | "revoke" | "read";
export type MediaGrantRecord = Readonly<{
  ownerId: string; recipientId: string; resourceId: string; grantedAt: string; expiresAt: string; revokedAt: string | null;
}>;
export type MediaGrantInput = Readonly<{
  action: MediaGrantAction; actorId: string | null; ownerId: string | null; recipientId: string | null; resourceId: string | null;
  ownerConsentConfirmed: boolean; ownerAccountActive: boolean; recipientAccountActive: boolean;
  recipientIsVerifiedEligible: boolean; hasMutuallyAcceptedRequest: boolean; blockActive: boolean | null | undefined;
  mediaApproved: boolean; policyAvailable: boolean; grant: MediaGrantRecord | null;
}>;
export type MediaGrantDecision =
  | { allowed: true; action: MediaGrantAction; expiresAt?: string; revokedAt?: string; downloadAllowed: false }
  | { allowed: false; reason:
      | "POLICY_UNAVAILABLE" | "INVALID_ACTION" | "INVALID_RESOURCE" | "OWNER_AUTHORIZATION_REQUIRED"
      | "OWNER_CONSENT_REQUIRED" | "ACCOUNT_NOT_ACTIVE" | "RECIPIENT_NOT_ELIGIBLE"
      | "MUTUAL_ACCEPTANCE_REQUIRED" | "BLOCK_STATE_UNAVAILABLE" | "BLOCKED"
      | "MEDIA_NOT_APPROVED" | "GRANT_NOT_FOUND" | "GRANT_SCOPE_MISMATCH"
      | "GRANT_REVOKED" | "GRANT_EXPIRED" | "GRANT_TIMESTAMP_INVALID"
      | "CURRENT_TIME_INVALID" | "RECIPIENT_AUTHORIZATION_REQUIRED" };

/** Explicit per-resource/per-recipient consent. No action in this policy enables downloads. */
export function evaluateMediaGrant(input: MediaGrantInput, now: Date): MediaGrantDecision {
  if (!["grant", "revoke", "read"].includes(input.action)) return { allowed: false, reason: "INVALID_ACTION" };
  if (input.policyAvailable !== true) return { allowed: false, reason: "POLICY_UNAVAILABLE" };
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) return { allowed: false, reason: "CURRENT_TIME_INVALID" };
  if (typeof input.ownerId !== "string" || !input.ownerId.trim() ||
      typeof input.recipientId !== "string" || !input.recipientId.trim() ||
      typeof input.resourceId !== "string" || !input.resourceId.trim() ||
      input.ownerId === input.recipientId) return { allowed: false, reason: "INVALID_RESOURCE" };

  if (input.action === "grant") {
    if (input.actorId !== input.ownerId) return { allowed: false, reason: "OWNER_AUTHORIZATION_REQUIRED" };
    if (input.ownerConsentConfirmed !== true) return { allowed: false, reason: "OWNER_CONSENT_REQUIRED" };
    if (input.ownerAccountActive !== true || input.recipientAccountActive !== true) return { allowed: false, reason: "ACCOUNT_NOT_ACTIVE" };
    if (input.recipientIsVerifiedEligible !== true) return { allowed: false, reason: "RECIPIENT_NOT_ELIGIBLE" };
    if (input.hasMutuallyAcceptedRequest !== true) return { allowed: false, reason: "MUTUAL_ACCEPTANCE_REQUIRED" };
    if (input.blockActive === true) return { allowed: false, reason: "BLOCKED" };
    if (input.blockActive !== false) return { allowed: false, reason: "BLOCK_STATE_UNAVAILABLE" };
    if (input.mediaApproved !== true) return { allowed: false, reason: "MEDIA_NOT_APPROVED" };
    const expiresAtMs = now.getTime() + PROFILE_MEDIA_GRANT_TTL_DAYS * DAY_MS;
    if (!Number.isFinite(expiresAtMs) || expiresAtMs > MAX_DATE_MS) {
      return { allowed: false, reason: "CURRENT_TIME_INVALID" };
    }
    const expiresAt = new Date(expiresAtMs).toISOString();
    return { allowed: true, action: "grant", expiresAt, downloadAllowed: false };
  }

  const grant = input.grant;
  if (!grant) return { allowed: false, reason: "GRANT_NOT_FOUND" };
  if (grant.ownerId !== input.ownerId || grant.recipientId !== input.recipientId || grant.resourceId !== input.resourceId) {
    return { allowed: false, reason: "GRANT_SCOPE_MISMATCH" };
  }
  if (input.action === "revoke") {
    if (input.actorId !== grant.ownerId) return { allowed: false, reason: "OWNER_AUTHORIZATION_REQUIRED" };
    if (grant.revokedAt !== null) {
      if (typeof grant.revokedAt !== "string" || !Number.isFinite(Date.parse(grant.revokedAt))) {
        return { allowed: false, reason: "GRANT_TIMESTAMP_INVALID" };
      }
      return { allowed: true, action: "revoke", revokedAt: grant.revokedAt, downloadAllowed: false };
    }
    return { allowed: true, action: "revoke", revokedAt: now.toISOString(), downloadAllowed: false };
  }

  if (input.actorId !== grant.recipientId) return { allowed: false, reason: "RECIPIENT_AUTHORIZATION_REQUIRED" };
  if (grant.revokedAt !== null) return { allowed: false, reason: "GRANT_REVOKED" };
  const grantedAt = Date.parse(grant.grantedAt);
  const expiresAt = Date.parse(grant.expiresAt);
  if (!Number.isFinite(grantedAt) || !Number.isFinite(expiresAt) || expiresAt <= grantedAt ||
      expiresAt - grantedAt > PROFILE_MEDIA_GRANT_TTL_DAYS * DAY_MS || grantedAt > now.getTime()) {
    return { allowed: false, reason: "GRANT_TIMESTAMP_INVALID" };
  }
  if (now.getTime() >= expiresAt) return { allowed: false, reason: "GRANT_EXPIRED" };
  if (input.ownerAccountActive !== true || input.recipientAccountActive !== true) return { allowed: false, reason: "ACCOUNT_NOT_ACTIVE" };
  if (input.recipientIsVerifiedEligible !== true) return { allowed: false, reason: "RECIPIENT_NOT_ELIGIBLE" };
  if (input.hasMutuallyAcceptedRequest !== true) return { allowed: false, reason: "MUTUAL_ACCEPTANCE_REQUIRED" };
  if (input.blockActive === true) return { allowed: false, reason: "BLOCKED" };
  if (input.blockActive !== false) return { allowed: false, reason: "BLOCK_STATE_UNAVAILABLE" };
  if (input.mediaApproved !== true) return { allowed: false, reason: "MEDIA_NOT_APPROVED" };
  return { allowed: true, action: "read", expiresAt: grant.expiresAt, downloadAllowed: false };
}
