import { canReadProfileField } from "./profile_field_visibility.ts";

const base = {
  field: "display_name",
  requesterAccountId: "member-b",
  ownerAccountId: "member-a",
  isApprovedShareableField: true,
  requesterIsVerifiedEligible: true,
  hasMutuallyAcceptedRequest: false,
};

Deno.test("profile owner can read their own fields", () => {
  for (const field of ["display_name", "email", "date_of_birth", "identity_document"]) {
    if (!canReadProfileField({ ...base, field, requesterAccountId: "member-a" })) {
      throw new Error(`Owner should be able to read their own ${field}`);
    }
  }
});

Deno.test("unapproved, missing, private and unknown field audiences remain private", () => {
  const cases = [
    { ...base, isApprovedShareableField: false, configuredAudience: "verified_eligible_members" as const },
    { ...base, isApprovedShareableField: true },
    { ...base, configuredAudience: null },
    { ...base, configuredAudience: "private" as const },
  ];
  for (const input of cases) if (canReadProfileField(input)) throw new Error("An unapproved/private field was exposed");
});

Deno.test("verified eligible members see only approved fields assigned that audience", () => {
  const allowed = canReadProfileField({ ...base, configuredAudience: "verified_eligible_members" });
  const notEligible = canReadProfileField({
    ...base, configuredAudience: "verified_eligible_members", requesterIsVerifiedEligible: false,
  });
  if (!allowed || notEligible) throw new Error("Verified-member audience was not enforced");
});

Deno.test("mutual-connection audience needs eligibility and mutual acceptance", () => {
  const connected = canReadProfileField({
    ...base, configuredAudience: "mutually_accepted_connection", hasMutuallyAcceptedRequest: true,
  });
  const notConnected = canReadProfileField({
    ...base, configuredAudience: "mutually_accepted_connection", hasMutuallyAcceptedRequest: false,
  });
  const notEligible = canReadProfileField({
    ...base, configuredAudience: "mutually_accepted_connection",
    requesterIsVerifiedEligible: false, hasMutuallyAcceptedRequest: true,
  });
  if (!connected || notConnected || notEligible) throw new Error("Mutual-connection audience was not enforced");
});

Deno.test("identity, contact, credential, report, moderation and risk fields are never member-shareable", () => {
  const protectedFields = [
    "email", "phone", "contact_details", "password_hash", "access_token", "date_of_birth",
    "identity_document", "raw_identity_document", "biometric_template", "verification_evidence",
    "reporter_id", "report_details", "moderation_notes", "risk_score", "auth_user_id", "session_data",
  ];
  for (const field of protectedFields) {
    const result = canReadProfileField({
      ...base, field, configuredAudience: "mutually_accepted_connection", hasMutuallyAcceptedRequest: true,
    });
    if (result) throw new Error(`Protected field ${field} was exposed`);
  }
});

Deno.test("malformed field names and missing identity values fail closed for non-owners", () => {
  for (const field of ["", "Email", "../email", "profile.email", " email "]) {
    const result = canReadProfileField({ ...base, field, configuredAudience: "verified_eligible_members" });
    if (result) throw new Error(`Malformed field name ${field} was accepted`);
  }
  const missingIdentity = canReadProfileField({
    ...base, requesterAccountId: "", configuredAudience: "verified_eligible_members",
  });
  if (missingIdentity) throw new Error("Missing identity was accepted");
});

Deno.test("missing and non-string field names fail closed without throwing", () => {
  for (const field of [null, undefined, 7, {}] as const) {
    const result = canReadProfileField({
      ...base, field: field as never, configuredAudience: "verified_eligible_members",
    });
    if (result) throw new Error("Malformed field name was exposed");
  }
  const whitespaceIdentity = canReadProfileField({
    ...base, requesterAccountId: " member-b ", configuredAudience: "verified_eligible_members",
  });
  if (whitespaceIdentity) throw new Error("Whitespace-padded account identity was accepted");
});
