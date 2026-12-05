import { evaluateMarriageEligibility } from "./member_eligibility.ts";

const base = {
  authUserVerified: true, accountStatus: "active", profileStatus: "published",
  identityVerificationStatus: "verified", ageEligibilityStatus: "eligible",
  countryFeatureGate: "enabled" as const, safetyHold: false, policyAvailable: true,
};

Deno.test("eligible member passes only when every server-side gate is satisfied", () => {
  const result = evaluateMarriageEligibility(base);
  if (!result.eligible) throw new Error(`Expected eligible member, received ${result.reason}`);
});

Deno.test("unavailable policy, unauthenticated and non-active accounts fail closed", () => {
  const cases = [
    [{ policyAvailable: false }, "POLICY_UNAVAILABLE"],
    [{ authUserVerified: false }, "AUTH_NOT_VERIFIED"],
    [{ accountStatus: "restricted" }, "ACCOUNT_NOT_ACTIVE"],
    [{ accountStatus: "suspended" }, "ACCOUNT_NOT_ACTIVE"],
    [{ accountStatus: "closed" }, "ACCOUNT_NOT_ACTIVE"],
    [{ accountStatus: "unexpected" }, "ACCOUNT_NOT_ACTIVE"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateMarriageEligibility({ ...base, ...override });
    if (result.eligible || result.reason !== expected) throw new Error(`Expected ${expected}: ${JSON.stringify(result)}`);
  }
});

Deno.test("profile publication, identity and age gates are independently enforced", () => {
  const cases = [
    [{ profileStatus: "draft" }, "PROFILE_NOT_PUBLISHED"],
    [{ profileStatus: "pending_review" }, "PROFILE_NOT_PUBLISHED"],
    [{ identityVerificationStatus: "pending" }, "IDENTITY_NOT_VERIFIED"],
    [{ identityVerificationStatus: null }, "IDENTITY_NOT_VERIFIED"],
    [{ ageEligibilityStatus: "unknown" }, "AGE_NOT_ELIGIBLE"],
    [{ ageEligibilityStatus: "ineligible" }, "AGE_NOT_ELIGIBLE"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateMarriageEligibility({ ...base, ...override });
    if (result.eligible || result.reason !== expected) throw new Error(`Expected ${expected}: ${JSON.stringify(result)}`);
  }
});

Deno.test("country and safety gates fail closed when disabled or unavailable", () => {
  const cases = [
    [{ countryFeatureGate: "disabled" }, "COUNTRY_FEATURE_DISABLED"],
    [{ countryFeatureGate: "unknown" }, "COUNTRY_FEATURE_DISABLED"],
    [{ countryFeatureGate: null }, "COUNTRY_FEATURE_DISABLED"],
    [{ countryFeatureGate: undefined }, "COUNTRY_FEATURE_DISABLED"],
    [{ safetyHold: true }, "SAFETY_HOLD"],
    [{ safetyHold: null }, "SAFETY_STATE_UNAVAILABLE"],
    [{ safetyHold: undefined }, "SAFETY_STATE_UNAVAILABLE"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateMarriageEligibility({ ...base, ...override });
    if (result.eligible || result.reason !== expected) throw new Error(`Expected ${expected}: ${JSON.stringify(result)}`);
  }
});
