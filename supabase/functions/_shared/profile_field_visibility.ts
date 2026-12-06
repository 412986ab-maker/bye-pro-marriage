export type ProfileFieldAudience =
  | "private"
  | "verified_eligible_members"
  | "mutually_accepted_connection";

export type ProfileFieldAccessInput = Readonly<{
  field: string | null | undefined;
  requesterAccountId: string | null | undefined;
  ownerAccountId: string | null | undefined;
  /** True only when this exact field appears in the approved server-owned shareable-field catalogue. */
  isApprovedShareableField: boolean;
  configuredAudience?: ProfileFieldAudience | null;
  requesterIsVerifiedEligible: boolean;
  hasMutuallyAcceptedRequest: boolean;
}>;

const NEVER_SHARE_FIELDS = new Set([
  "auth_user_id", "account_id", "owner_registry", "email", "phone", "contact_details",
  "password", "password_hash", "access_token", "refresh_token", "date_of_birth",
  "full_date_of_birth", "identity_document", "raw_identity_document", "biometric_template",
  "verification_evidence", "provider_case_reference", "reporter_id", "report_details",
  "moderation_notes", "risk_score", "internal_risk_signals", "audit_metadata", "session_data",
]);

function normalizeFieldName(field: unknown): string | null {
  if (typeof field !== "string") return null;
  const value = field.trim().toLowerCase();
  if (!value || !/^[a-z][a-z0-9_]*$/.test(value)) return null;
  return value;
}

/**
 * Field-level profile read authorization. Callers must serialize only fields
 * explicitly present in the approved server catalogue. Missing configuration,
 * malformed names and unapproved fields deny all non-owner reads.
 */
export function canReadProfileField(input: ProfileFieldAccessInput): boolean {
  if (typeof input.requesterAccountId !== "string" || !input.requesterAccountId.trim() ||
      input.requesterAccountId !== input.requesterAccountId.trim() ||
      typeof input.ownerAccountId !== "string" || !input.ownerAccountId.trim() ||
      input.ownerAccountId !== input.ownerAccountId.trim()) return false;
  if (input.requesterAccountId === input.ownerAccountId) return true;

  const field = normalizeFieldName(input.field);
  if (!field || !input.isApprovedShareableField || NEVER_SHARE_FIELDS.has(field)) return false;

  switch (input.configuredAudience) {
    case "verified_eligible_members":
      return input.requesterIsVerifiedEligible === true;
    case "mutually_accepted_connection":
      return input.requesterIsVerifiedEligible === true && input.hasMutuallyAcceptedRequest === true;
    case "private":
    default:
      return false;
  }
}
