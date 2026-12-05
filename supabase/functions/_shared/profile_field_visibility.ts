export type ProfileFieldAudience =
  | "private"
  | "verified_eligible_members"
  | "mutually_accepted_connection";

export type ProfileFieldAccessInput = Readonly<{
  field: string;
  requesterAccountId: string;
  ownerAccountId: string;
  /** Server-resolved field audience. Missing configuration is private. */
  configuredAudience?: ProfileFieldAudience | null;
  requesterIsVerifiedEligible: boolean;
  hasMutuallyAcceptedRequest: boolean;
}>;

const NEVER_SHARE_FIELDS = new Set([
  "auth_user_id",
  "account_id",
  "owner_registry",
  "email",
  "phone",
  "contact_details",
  "password",
  "password_hash",
  "access_token",
  "refresh_token",
  "date_of_birth",
  "full_date_of_birth",
  "identity_document",
  "raw_identity_document",
  "biometric_template",
  "verification_evidence",
  "provider_case_reference",
  "reporter_id",
  "report_details",
  "moderation_notes",
  "risk_score",
  "internal_risk_signals",
  "audit_metadata",
  "session_data",
]);

function normalizeFieldName(field: string): string | null {
  const value = field.trim().toLowerCase();
  if (!value || !/^[a-z][a-z0-9_]*$/.test(value)) return null;
  return value;
}

/**
 * Field-level profile read authorization.
 *
 * This function only decides visibility for a single field; it does not build a
 * profile DTO. Callers must use an explicit server-owned field/audience map and
 * serialize only approved fields. Missing, malformed or unknown settings deny
 * non-owner reads. The owner may always read their own field values.
 */
export function canReadProfileField(input: ProfileFieldAccessInput): boolean {
  if (
    !input.requesterAccountId ||
    !input.ownerAccountId ||
    input.requesterAccountId === input.ownerAccountId
  ) {
    return Boolean(
      input.requesterAccountId &&
      input.ownerAccountId &&
      input.requesterAccountId === input.ownerAccountId,
    );
  }

  const field = normalizeFieldName(input.field);
  if (!field || NEVER_SHARE_FIELDS.has(field)) return false;

  switch (input.configuredAudience) {
    case "verified_eligible_members":
      return input.requesterIsVerifiedEligible;
    case "mutually_accepted_connection":
      return input.requesterIsVerifiedEligible && input.hasMutuallyAcceptedRequest;
    case "private":
    default:
      return false;
  }
}
