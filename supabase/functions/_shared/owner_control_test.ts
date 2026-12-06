import { evaluateOwnerAccess } from "./owner_control.ts";

const ownerId = "10000000-0000-4000-8000-000000000001";

function expectDenied(
  name: string,
  input: Parameters<typeof evaluateOwnerAccess>[0],
  expected: string,
) {
  const result = evaluateOwnerAccess(input);
  if (result.allowed || result.reason !== expected) {
    throw new Error(`${name}: expected denial ${expected}, received ${JSON.stringify(result)}`);
  }
}

Deno.test("owner gate allows only verified registry owner with aal2 and active account", () => {
  const result = evaluateOwnerAccess({
    authUserVerified: true,
    claims: { sub: ownerId, aal: "aal2" },
    registryAccountId: ownerId,
    accountStatus: "active",
  });
  if (!result.allowed || result.accountId !== ownerId) {
    throw new Error("Verified owner with AAL2 should be allowed");
  }
});

Deno.test("owner gate denies unverified authentication", () => {
  expectDenied("unverified auth", {
    authUserVerified: false,
    claims: { sub: ownerId, aal: "aal2" },
    registryAccountId: ownerId,
    accountStatus: "active",
  }, "AUTH_NOT_VERIFIED");
});

Deno.test("owner gate denies missing claims", () => {
  expectDenied("missing claims", {
    authUserVerified: true,
    claims: null,
    registryAccountId: ownerId,
    accountStatus: "active",
  }, "CLAIMS_UNAVAILABLE");
});

Deno.test("owner gate denies non-owner even when aal2 is present", () => {
  expectDenied("non-owner", {
    authUserVerified: true,
    claims: { sub: "10000000-0000-4000-8000-000000000002", aal: "aal2" },
    registryAccountId: ownerId,
    accountStatus: "active",
  }, "SUBJECT_MISMATCH");
});

Deno.test("owner gate denies malformed subject UUID", () => {
  expectDenied("malformed subject", {
    authUserVerified: true,
    claims: { sub: "owner", aal: "aal2" },
    registryAccountId: "owner",
    accountStatus: "active",
  }, "SUBJECT_MISMATCH");
});

Deno.test("owner gate denies AAL1 and missing assurance", () => {
  for (const aal of ["aal1", undefined, null]) {
    expectDenied("insufficient assurance", {
      authUserVerified: true,
      claims: { sub: ownerId, aal },
      registryAccountId: ownerId,
      accountStatus: "active",
    }, "MFA_REQUIRED");
  }
});

Deno.test("owner gate denies unprovisioned owner registry", () => {
  expectDenied("no registry row", {
    authUserVerified: true,
    claims: { sub: ownerId, aal: "aal2" },
    registryAccountId: null,
    accountStatus: "active",
  }, "OWNER_NOT_PROVISIONED");
});

Deno.test("owner gate denies restricted, suspended, closed, and unknown account states", () => {
  for (const accountStatus of ["restricted", "suspended", "closed", null, "unknown"]) {
    expectDenied("inactive account", {
      authUserVerified: true,
      claims: { sub: ownerId, aal: "aal2" },
      registryAccountId: ownerId,
      accountStatus,
    }, "ACCOUNT_NOT_ACTIVE");
  }
});


Deno.test("owner gate rejects truthy non-boolean auth and malformed registry identifiers", () => {
  expectDenied("string auth flag", {
    authUserVerified: "true" as never,
    claims: { sub: ownerId, aal: "aal2" },
    registryAccountId: ownerId,
    accountStatus: "active",
  }, "AUTH_NOT_VERIFIED");

  for (const registryAccountId of [" owner ", "not-a-uuid"]) {
    expectDenied("malformed registry identity", {
      authUserVerified: true,
      claims: { sub: ownerId, aal: "aal2" },
      registryAccountId,
      accountStatus: "active",
    }, "SUBJECT_MISMATCH");
  }

  expectDenied("padded account state", {
    authUserVerified: true,
    claims: { sub: ownerId, aal: "aal2" },
    registryAccountId: ownerId,
    accountStatus: "active ",
  }, "ACCOUNT_NOT_ACTIVE");
});
