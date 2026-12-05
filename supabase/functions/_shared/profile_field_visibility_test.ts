import { canReadProfileField } from "./profile_field_visibility.ts";

const base = {
  field: "display_name",
  requesterAccountId: "member-b",
  ownerAccountId: "member-a",
  requesterIsVerifiedEligible: true,
  hasMutuallyAcceptedRequest: false,
};

Deno.test("profile owner can read their own fields", () => {
  for (const field of ["display_name", "email", "date_of_birth", "identity_document"]) {
    if (!canReadProfileField({
      ...base,
      field,
      requesterAccountId: "member-a",
    })) {
      throw new Error(`Owner should be able to read their own ${field}`);
    }
  }
});

Deno.test("missing, private and unknown audiences remain private", () => {
  for (const configuredAudience of [undefined, null, "private", "unknown"] as const) {
    const result = canReadProfileField({
      ...base,
      configuredAudience: configuredAudience as "private" | null | undefined,
    });
    if (result) throw new Error("A missing/private/unknown audience must not expose a field");
  }
});

Deno.test("verified eligible members see only fields explicitly assigned that audience", () => {
  const allowed = canReadProfileField({
    ...base,
    configuredAudience: "verified_eligible_members",
    requesterIsVerifiedEligible: true,
  });
  const denied = canReadProfileField({
    ...base,
    configuredAudience: "verified_eligible_members",
    requesterIsVerifiedEligible: false,
  });
  if (!allowed || denied) throw new Error("Verified-member audience was not enforced");
});

Deno.test("mutually accepted connection audience needs both eligibility and mutual acceptance", () => {
  const connected = canReadProfileField({
    ...base,
    configuredAudience: "mutually_accepted_connection",
    hasMutuallyAcceptedRequest: true,
  });
  const notConnected = canReadProfileField({
    ...base,
    configuredAudience: "mutually_accepted_connection",
    hasMutuallyAcceptedRequest: false,
  });
  const notEligible = canReadProfileField({
    ...base,
    configuredAudience: "mutually_accepted_connection",
    requesterIsVerifiedEligible: false,
    hasMutuallyAcceptedRequest: true,
  });
  if (!connected || notConnected || notEligible) {
    throw new Error("Mutual-connection audience must require both independent gates");
  }
});

Deno.test("identity, contact, security, reports, moderation and risk fields are never member-shareable", () => {
  const protectedFields = [
    "email",
    "phone",
    "contact_details",
    "password_hash",
    "access_token",
    "date_of_birth",
    "identity_document",
    "raw_identity_document",
    "biometric_template",
    "verification_evidence",
    "reporter_id",
    "report_details",
    "moderation_notes",
    "risk_score",
    "auth_user_id",
    "session_data",
  ];
  for (const field of protectedFields) {
    const result = canReadProfileField({
      ...base,
      field,
      configuredAudience: "mutually_accepted_connection",
      hasMutuallyAcceptedRequest: true,
    });
    if (result) throw new Error(`Protected field ${field} was exposed`);
  }
});

Deno.test("malformed field names fail closed for non-owners", () => {
  for (const field of ["", "Email", "../email", "profile.email", " email "]) {
    const result = canReadProfileField({
      ...base,
      field,
      configuredAudience: "verified_eligible_members",
    });
    if (result) throw new Error(`Malformed field name ${field} was accepted`);
  }
});
