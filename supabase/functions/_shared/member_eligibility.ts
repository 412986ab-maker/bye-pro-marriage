import { resolveAccountCapabilities } from "./account_capabilities.ts";

export type MarriageEligibilityInput = Readonly<{
  authUserVerified: boolean;
  accountStatus: string | null | undefined;
  profileStatus: string | null | undefined;
  identityVerificationStatus: string | null | undefined;
  ageEligibilityStatus: string | null | undefined;
  countryFeatureGate: "enabled" | "disabled" | "unknown" | null | undefined;
  safetyHold: boolean | null | undefined;
  policyAvailable: boolean;
}>;

export type MarriageEligibilityDecision =
  | { eligible: true }
  | { eligible: false; reason:
      | "POLICY_UNAVAILABLE" | "AUTH_NOT_VERIFIED" | "ACCOUNT_NOT_ACTIVE"
      | "PROFILE_NOT_PUBLISHED" | "IDENTITY_NOT_VERIFIED" | "AGE_NOT_ELIGIBLE"
      | "COUNTRY_FEATURE_DISABLED" | "SAFETY_HOLD" | "SAFETY_STATE_UNAVAILABLE" };

/** All inputs must come from trusted server/provider records; missing gates deny eligibility. */
export function evaluateMarriageEligibility(input: MarriageEligibilityInput): MarriageEligibilityDecision {
  if (input.policyAvailable !== true) return { eligible: false, reason: "POLICY_UNAVAILABLE" };
  if (input.authUserVerified !== true) return { eligible: false, reason: "AUTH_NOT_VERIFIED" };
  const capabilities = resolveAccountCapabilities(input.accountStatus);
  if (capabilities.status !== "active") return { eligible: false, reason: "ACCOUNT_NOT_ACTIVE" };
  if (input.profileStatus !== "published") return { eligible: false, reason: "PROFILE_NOT_PUBLISHED" };
  if (input.identityVerificationStatus !== "verified") return { eligible: false, reason: "IDENTITY_NOT_VERIFIED" };
  if (input.ageEligibilityStatus !== "eligible") return { eligible: false, reason: "AGE_NOT_ELIGIBLE" };
  if (input.countryFeatureGate !== "enabled") return { eligible: false, reason: "COUNTRY_FEATURE_DISABLED" };
  if (input.safetyHold !== false) {
    return { eligible: false, reason: input.safetyHold === true ? "SAFETY_HOLD" : "SAFETY_STATE_UNAVAILABLE" };
  }
  return { eligible: true };
}
