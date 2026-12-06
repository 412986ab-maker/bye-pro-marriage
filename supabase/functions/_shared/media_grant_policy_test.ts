import { evaluateMediaGrant, PROFILE_MEDIA_GRANT_TTL_DAYS } from "./media_grant_policy.ts";
const now = new Date("2026-12-06T09:00:00.000Z");
const base = {
  action: "grant" as const, actorId: "member-a", ownerId: "member-a", recipientId: "member-b",
  resourceId: "photo-1", ownerConsentConfirmed: true, ownerAccountActive: true, recipientAccountActive: true,
  recipientIsVerifiedEligible: true, hasMutuallyAcceptedRequest: true, blockActive: false,
  mediaApproved: true, policyAvailable: true, grant: null,
};
const grant = {
  ownerId: "member-a", recipientId: "member-b", resourceId: "photo-1",
  grantedAt: "2026-12-06T09:00:00.000Z", expiresAt: "2026-12-13T09:00:00.000Z", revokedAt: null,
};
Deno.test("photo grant is explicit, per-resource, per-recipient and expires after seven days", () => {
  const result = evaluateMediaGrant(base, now);
  if (!result.allowed || result.action !== "grant" || result.downloadAllowed) throw new Error("Expected a no-download explicit grant");
  const expected = new Date(now.getTime() + PROFILE_MEDIA_GRANT_TTL_DAYS * 86_400_000).toISOString();
  if (result.expiresAt !== expected) throw new Error("Photo grant must expire after seven days");
});
Deno.test("grant creation requires owner consent, active accounts, verified recipient and mutual acceptance", () => {
  const cases = [
    [{ ownerConsentConfirmed: false }, "OWNER_CONSENT_REQUIRED"], [{ actorId: "member-b" }, "OWNER_AUTHORIZATION_REQUIRED"],
    [{ ownerAccountActive: false }, "ACCOUNT_NOT_ACTIVE"], [{ recipientAccountActive: false }, "ACCOUNT_NOT_ACTIVE"],
    [{ recipientIsVerifiedEligible: false }, "RECIPIENT_NOT_ELIGIBLE"], [{ hasMutuallyAcceptedRequest: false }, "MUTUAL_ACCEPTANCE_REQUIRED"],
    [{ blockActive: null }, "BLOCK_STATE_UNAVAILABLE"], [{ blockActive: undefined }, "BLOCK_STATE_UNAVAILABLE"],
    [{ blockActive: true }, "BLOCKED"], [{ mediaApproved: false }, "MEDIA_NOT_APPROVED"], [{ policyAvailable: false }, "POLICY_UNAVAILABLE"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateMediaGrant({ ...base, ...override }, now);
    if (result.allowed || result.reason !== expected) throw new Error(`Expected ${expected}: ${JSON.stringify(result)}`);
  }
});
Deno.test("only the exact recipient can read the exact still-valid resource grant", () => {
  const result = evaluateMediaGrant({ ...base, action: "read", actorId: "member-b", grant }, new Date("2026-12-10T09:00:00.000Z"));
  if (!result.allowed || result.action !== "read" || result.downloadAllowed) throw new Error("Exact recipient should be granted read-only access");
  const mismatched = evaluateMediaGrant({ ...base, action: "read", actorId: "member-b", resourceId: "photo-2", grant }, now);
  if (mismatched.allowed || mismatched.reason !== "GRANT_SCOPE_MISMATCH") throw new Error("A grant must not authorize another resource");
  const wrongRecipient = evaluateMediaGrant({ ...base, action: "read", actorId: "member-c", grant }, now);
  if (wrongRecipient.allowed || wrongRecipient.reason !== "RECIPIENT_AUTHORIZATION_REQUIRED") throw new Error("Grant leaked to another member");
});
Deno.test("revoked, expired, blocked or incomplete grants cannot be read", () => {
  const cases = [
    [{ grant: { ...grant, revokedAt: "2026-12-07T00:00:00.000Z" } }, "GRANT_REVOKED"], [{ blockActive: true }, "BLOCKED"],
    [{ blockActive: null }, "BLOCK_STATE_UNAVAILABLE"], [{ blockActive: undefined }, "BLOCK_STATE_UNAVAILABLE"],
    [{ hasMutuallyAcceptedRequest: false }, "MUTUAL_ACCEPTANCE_REQUIRED"], [{ recipientAccountActive: false }, "ACCOUNT_NOT_ACTIVE"],
    [{ recipientIsVerifiedEligible: false }, "RECIPIENT_NOT_ELIGIBLE"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateMediaGrant({ ...base, action: "read", actorId: "member-b", grant, ...override }, new Date("2026-12-10T09:00:00.000Z"));
    if (result.allowed || result.reason !== expected) throw new Error(`Expected ${expected}: ${JSON.stringify(result)}`);
  }
  const expired = evaluateMediaGrant({ ...base, action: "read", actorId: "member-b", grant }, new Date("2026-12-13T09:00:00.000Z"));
  if (expired.allowed || expired.reason !== "GRANT_EXPIRED") throw new Error("Expired grant remained readable");
});
Deno.test("only the owner can revoke; repeated revocation is safe", () => {
  const denied = evaluateMediaGrant({ ...base, action: "revoke", actorId: "member-b", grant }, now);
  if (denied.allowed || denied.reason !== "OWNER_AUTHORIZATION_REQUIRED") throw new Error("Recipient revoked the owner's grant");
  const revoked = evaluateMediaGrant({ ...base, action: "revoke", actorId: "member-a", grant }, now);
  if (!revoked.allowed || !revoked.revokedAt) throw new Error("Owner could not revoke the grant");
  const repeated = evaluateMediaGrant({ ...base, action: "revoke", actorId: "member-a", grant: { ...grant, revokedAt: revoked.revokedAt } }, now);
  if (!repeated.allowed || repeated.revokedAt !== revoked.revokedAt) throw new Error("Repeated revoke changed original revocation time");
});
Deno.test("unknown media action never falls through to the read grant path", () => {
  const result = evaluateMediaGrant({ ...base, action: "download" as never, actorId: "member-b", grant }, now);
  if (result.allowed || result.reason !== "INVALID_ACTION") throw new Error("Unknown media action was interpreted as a read grant");
});
Deno.test("grant expiry fails closed when adding seven days would exceed the supported date range", () => {
  const maximumDate = new Date(8.64e15);
  const result = evaluateMediaGrant(base, maximumDate);
  if (result.allowed || result.reason !== "CURRENT_TIME_INVALID") {
    throw new Error("Date overflow must be denied safely.");
  }
});

Deno.test("media grant denies malformed booleans, invalid clocks and blank resource identifiers", () => {
  const cases = [
    [{ ownerAccountActive: "true" as never }, "ACCOUNT_NOT_ACTIVE"],
    [{ recipientAccountActive: "true" as never }, "ACCOUNT_NOT_ACTIVE"],
    [{ recipientIsVerifiedEligible: "true" as never }, "RECIPIENT_NOT_ELIGIBLE"],
    [{ hasMutuallyAcceptedRequest: "true" as never }, "MUTUAL_ACCEPTANCE_REQUIRED"],
    [{ mediaApproved: "true" as never }, "MEDIA_NOT_APPROVED"],
    [{ resourceId: "   " }, "INVALID_RESOURCE"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateMediaGrant({ ...base, ...override }, now);
    if (result.allowed || result.reason !== expected) throw new Error(`Expected ${expected}: ${JSON.stringify(result)}`);
  }
  const invalidClock = evaluateMediaGrant(base, new Date(Number.NaN));
  if (invalidClock.allowed || invalidClock.reason !== "CURRENT_TIME_INVALID") throw new Error("Invalid grant clock was accepted");
});
