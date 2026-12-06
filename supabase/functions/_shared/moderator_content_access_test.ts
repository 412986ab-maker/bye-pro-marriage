import { evaluateModeratorContentAccess, MAX_MODERATOR_CONTENT_SESSION_MINUTES } from "./moderator_content_access.ts";

const now = new Date("2026-12-06T09:15:00.000Z");
const base = {
  actorId: "moderator-a", caseId: "case-1", resourceId: "message-4",
  purpose: "urgent_safety_review" as const,
  actorAuthenticated: true, actorIsAuthorizedModerator: true, actorAssignedToCase: true,
  stepUpVerified: true, auditAvailable: true, approversAuthorized: true,
  caseResourceIds: ["message-4"], approverIds: ["approver-a", "approver-b"],
  sessionGrantedAt: "2026-12-06T09:00:00.000Z",
  sessionExpiresAt: "2026-12-06T09:30:00.000Z", now,
};

Deno.test("exceptional content access requires exact scope, authorized independent approvers, step-up and audit", () => {
  const result = evaluateModeratorContentAccess(base);
  if (!result.allowed || !result.auditRequired || !result.expiresAt) throw new Error("Valid exceptional access should be allowed");
});

Deno.test("unauthorized, unassigned, no-step-up or unaudited access is denied", () => {
  const cases = [
    [{ actorAuthenticated: false }, "AUTH_NOT_VERIFIED"],
    [{ actorIsAuthorizedModerator: false }, "MODERATOR_NOT_AUTHORIZED"],
    [{ actorAssignedToCase: false }, "CASE_NOT_ASSIGNED"],
    [{ stepUpVerified: false }, "STEP_UP_REQUIRED"],
    [{ auditAvailable: false }, "AUDIT_UNAVAILABLE"],
    [{ approversAuthorized: false }, "APPROVERS_NOT_AUTHORIZED"],
    [{ caseResourceIds: ["message-5"] }, "INVALID_CASE_SCOPE"],
    [{ purpose: null }, "PURPOSE_REQUIRED"],
    [{ purpose: "general_browsing" as never }, "INVALID_PURPOSE"],
    [{ actorId: null }, "ACTOR_ID_REQUIRED"],
    [{ approverIds: ["approver-a"] }, "TWO_APPROVERS_REQUIRED"],
    [{ approverIds: ["approver-a", "approver-a"] }, "TWO_APPROVERS_REQUIRED"],
    [{ approverIds: ["moderator-a", "approver-b"] }, "ACTOR_CANNOT_APPROVE_SELF"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateModeratorContentAccess({ ...base, ...override });
    if (result.allowed || result.reason !== expected) throw new Error(`Expected ${expected}: ${JSON.stringify(result)}`);
  }
});

Deno.test("moderator access cannot outlive 30 minutes", () => {
  const longSession = evaluateModeratorContentAccess({ ...base, sessionExpiresAt: "2026-12-06T09:31:00.000Z" });
  if (longSession.allowed || longSession.reason !== "SESSION_TOO_LONG") throw new Error("Moderator session longer than 30 minutes was accepted");
  const tooEarly = evaluateModeratorContentAccess({ ...base, now: new Date("2026-12-06T08:59:59.000Z") });
  if (tooEarly.allowed || tooEarly.reason !== "SESSION_NOT_STARTED") throw new Error("Future session accepted");
  const expired = evaluateModeratorContentAccess({ ...base, now: new Date("2026-12-06T09:30:00.000Z") });
  if (expired.allowed || expired.reason !== "SESSION_EXPIRED") throw new Error("Expired session accepted");
});

Deno.test("missing and malformed case/session state fails closed", () => {
  const invalid = evaluateModeratorContentAccess({ ...base, sessionGrantedAt: "not-a-date" });
  if (invalid.allowed || invalid.reason !== "SESSION_TIMESTAMP_INVALID") throw new Error("Invalid session time accepted");
  const wrongResource = evaluateModeratorContentAccess({ ...base, resourceId: "another-message" });
  if (wrongResource.allowed || wrongResource.reason !== "INVALID_CASE_SCOPE") throw new Error("Out-of-case resource accepted");
  if (MAX_MODERATOR_CONTENT_SESSION_MINUTES !== 30) throw new Error("Approved 30-minute limit changed");
});


Deno.test("invalid current clock and malformed case/resource scopes fail closed", () => {
  const invalidClock = evaluateModeratorContentAccess({ ...base, now: new Date(Number.NaN) });
  if (invalidClock.allowed || invalidClock.reason !== "CURRENT_TIME_INVALID") {
    throw new Error("Invalid current clock was accepted for moderator access");
  }
  const malformedCase = evaluateModeratorContentAccess({ ...base, caseId: " case-1 " });
  if (malformedCase.allowed || malformedCase.reason !== "INVALID_CASE_SCOPE") {
    throw new Error("Whitespace-padded case ID was accepted");
  }
  const malformedResourceList = evaluateModeratorContentAccess({
    ...base, caseResourceIds: ["message-4", " message-5"],
  });
  if (malformedResourceList.allowed || malformedResourceList.reason !== "INVALID_CASE_SCOPE") {
    throw new Error("Malformed case resource list was accepted");
  }
  const malformedTimeType = evaluateModeratorContentAccess({
    ...base, sessionExpiresAt: 123 as never,
  });
  if (malformedTimeType.allowed || malformedTimeType.reason !== "SESSION_TIMESTAMP_INVALID") {
    throw new Error("Non-string session expiry was accepted");
  }
});
