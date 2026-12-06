export const MAX_MODERATOR_CONTENT_SESSION_MINUTES = 30;

export type ModeratorPurpose =
  | "urgent_safety_review"
  | "identity_fraud_case"
  | "harassment_threat_case"
  | "legal_request_review";

const ALLOWED_PURPOSES = new Set<ModeratorPurpose>([
  "urgent_safety_review", "identity_fraud_case", "harassment_threat_case", "legal_request_review",
]);

export type ModeratorAccessInput = Readonly<{
  actorId: string | null;
  caseId: string | null;
  resourceId: string | null;
  purpose: ModeratorPurpose | null;
  actorAuthenticated: boolean;
  actorIsAuthorizedModerator: boolean;
  actorAssignedToCase: boolean;
  stepUpVerified: boolean;
  auditAvailable: boolean;
  approversAuthorized: boolean;
  caseResourceIds: readonly string[];
  approverIds: readonly string[];
  sessionGrantedAt: string;
  sessionExpiresAt: string;
  now: Date;
}>;

export type ModeratorAccessDecision =
  | { allowed: true; auditRequired: true; expiresAt: string }
  | { allowed: false; reason:
      | "AUTH_NOT_VERIFIED" | "MODERATOR_NOT_AUTHORIZED" | "CASE_NOT_ASSIGNED"
      | "STEP_UP_REQUIRED" | "AUDIT_UNAVAILABLE" | "APPROVERS_NOT_AUTHORIZED"
      | "INVALID_CASE_SCOPE" | "ACTOR_ID_REQUIRED" | "PURPOSE_REQUIRED" | "INVALID_PURPOSE"
      | "TWO_APPROVERS_REQUIRED" | "ACTOR_CANNOT_APPROVE_SELF"
      | "CURRENT_TIME_INVALID" | "SESSION_TIMESTAMP_INVALID" | "SESSION_EXPIRED"
      | "SESSION_TOO_LONG" | "SESSION_NOT_STARTED" };

export function evaluateModeratorContentAccess(input: ModeratorAccessInput): ModeratorAccessDecision {
  if (input.actorAuthenticated !== true) return { allowed: false, reason: "AUTH_NOT_VERIFIED" };
  if (input.actorIsAuthorizedModerator !== true) return { allowed: false, reason: "MODERATOR_NOT_AUTHORIZED" };
  if (input.actorAssignedToCase !== true) return { allowed: false, reason: "CASE_NOT_ASSIGNED" };
  if (input.stepUpVerified !== true) return { allowed: false, reason: "STEP_UP_REQUIRED" };
  if (input.auditAvailable !== true) return { allowed: false, reason: "AUDIT_UNAVAILABLE" };
  if (!(input.now instanceof Date) || !Number.isFinite(input.now.getTime())) {
    return { allowed: false, reason: "CURRENT_TIME_INVALID" };
  }
  if (typeof input.actorId !== "string" || input.actorId.trim().length === 0 ||
      input.actorId !== input.actorId.trim()) {
    return { allowed: false, reason: "ACTOR_ID_REQUIRED" };
  }
  if (typeof input.caseId !== "string" || !input.caseId.trim() || input.caseId !== input.caseId.trim() ||
      typeof input.resourceId !== "string" || !input.resourceId.trim() ||
      input.resourceId !== input.resourceId.trim() ||
      !Array.isArray(input.caseResourceIds) ||
      input.caseResourceIds.some((id) => typeof id !== "string" || !id.trim() || id !== id.trim()) ||
      !input.caseResourceIds.includes(input.resourceId)) {
    return { allowed: false, reason: "INVALID_CASE_SCOPE" };
  }
  if (input.purpose === null) return { allowed: false, reason: "PURPOSE_REQUIRED" };
  if (!ALLOWED_PURPOSES.has(input.purpose as ModeratorPurpose)) {
    return { allowed: false, reason: "INVALID_PURPOSE" };
  }
  if (!Array.isArray(input.approverIds)) return { allowed: false, reason: "TWO_APPROVERS_REQUIRED" };
  const approvers = input.approverIds.map((id) => typeof id === "string" ? id.trim() : "");
  if (approvers.some((id) => !id) || new Set(approvers).size < 2) {
    return { allowed: false, reason: "TWO_APPROVERS_REQUIRED" };
  }
  if (approvers.includes(input.actorId)) return { allowed: false, reason: "ACTOR_CANNOT_APPROVE_SELF" };
  if (input.approversAuthorized !== true) return { allowed: false, reason: "APPROVERS_NOT_AUTHORIZED" };

  if (typeof input.sessionGrantedAt !== "string" || !input.sessionGrantedAt.trim() ||
      typeof input.sessionExpiresAt !== "string" || !input.sessionExpiresAt.trim()) {
    return { allowed: false, reason: "SESSION_TIMESTAMP_INVALID" };
  }
  const grantedAt = Date.parse(input.sessionGrantedAt);
  const expiresAt = Date.parse(input.sessionExpiresAt);
  const maxDuration = MAX_MODERATOR_CONTENT_SESSION_MINUTES * 60 * 1000;
  if (!Number.isFinite(grantedAt) || !Number.isFinite(expiresAt) || expiresAt <= grantedAt) {
    return { allowed: false, reason: "SESSION_TIMESTAMP_INVALID" };
  }
  if (expiresAt - grantedAt > maxDuration) return { allowed: false, reason: "SESSION_TOO_LONG" };
  if (input.now.getTime() < grantedAt) return { allowed: false, reason: "SESSION_NOT_STARTED" };
  if (input.now.getTime() >= expiresAt) return { allowed: false, reason: "SESSION_EXPIRED" };
  return { allowed: true, auditRequired: true, expiresAt: input.sessionExpiresAt };
}
