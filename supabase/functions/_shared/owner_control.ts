export type VerifiedOwnerClaims = Readonly<{
  sub?: unknown;
  aal?: unknown;
}>;

export type OwnerAccessInput = Readonly<{
  /** Must be true only after Supabase Auth has validated the bearer token server-side. */
  authUserVerified: boolean;
  /** Claims must come from Supabase getClaims(token), never request JSON or headers. */
  claims: VerifiedOwnerClaims | null;
  /** UUID read from the private platform_owner_registry using trusted server context. */
  registryAccountId: string | null;
  /** Current account state read server-side. */
  accountStatus: string | null;
}>;

export type OwnerAccessDecision =
  | { allowed: true; accountId: string }
  | {
      allowed: false;
      reason:
        | "AUTH_NOT_VERIFIED"
        | "CLAIMS_UNAVAILABLE"
        | "SUBJECT_MISMATCH"
        | "MFA_REQUIRED"
        | "OWNER_NOT_PROVISIONED"
        | "ACCOUNT_NOT_ACTIVE";
    };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Pure fail-closed owner gate.
 *
 * This function does not verify JWT signatures, query the owner registry, or
 * establish MFA. Its caller must obtain verified claims and registry/account
 * values from trusted server-side Supabase operations before invoking it.
 */
export function evaluateOwnerAccess(
  input: OwnerAccessInput,
): OwnerAccessDecision {
  if (input.authUserVerified !== true) {
    return { allowed: false, reason: "AUTH_NOT_VERIFIED" };
  }

  if (!input.claims || typeof input.claims !== "object" || typeof input.claims.sub !== "string") {
    return { allowed: false, reason: "CLAIMS_UNAVAILABLE" };
  }

  const subject = input.claims.sub;
  if (typeof input.registryAccountId !== "string" || !input.registryAccountId.trim()) {
    return { allowed: false, reason: "OWNER_NOT_PROVISIONED" };
  }

  if (!UUID_PATTERN.test(subject) || !UUID_PATTERN.test(input.registryAccountId) ||
      subject !== input.registryAccountId) {
    return { allowed: false, reason: "SUBJECT_MISMATCH" };
  }

  if (input.claims.aal !== "aal2") {
    return { allowed: false, reason: "MFA_REQUIRED" };
  }

  if (input.accountStatus !== "active") {
    return { allowed: false, reason: "ACCOUNT_NOT_ACTIVE" };
  }

  return { allowed: true, accountId: subject };
}
