export type ReportCategory =
  | "impersonation_identity"
  | "suspected_underage"
  | "financial_fraud"
  | "harassment_threats"
  | "prohibited_content_behavior"
  | "spam_automation_abuse"
  | "urgent_safety_concern";

const ALLOWED_REPORT_CATEGORIES = new Set<ReportCategory>([
  "impersonation_identity",
  "suspected_underage",
  "financial_fraud",
  "harassment_threats",
  "prohibited_content_behavior",
  "spam_automation_abuse",
  "urgent_safety_concern",
]);

export const MAX_REPORT_NARRATIVE_CHARACTERS = 1200;

export type ReportSubmissionInput = Readonly<{
  /** Must be set from the verified Auth subject, never request JSON. */
  reporterAccountId: string | null;
  targetAccountId: string | null;
  /** Server-resolved resource that the reporter is currently authorized to reference. */
  resourceId: string | null;
  resourceReferenceAuthorized: boolean;
  category: string;
  narrativeLength: number | null;
  hasAttachments: boolean | null | undefined;
  authUserVerified: boolean;
  policyAvailable: boolean;
  moderationCoverageReady: boolean;
  rateControlAvailable: boolean;
  rateAllowed: boolean;
  /** Dedicated priority lane; it must be independently configured and rate-controlled. */
  urgentRateControlAvailable: boolean | null | undefined;
  urgentRateAllowed: boolean | null | undefined;
}>;

export type ReportSubmissionDecision =
  | {
      allowed: true;
      receiptStatus: "received";
      automatedSanction: false;
      aiMayClassifyOrPrioritizeOnly: true;
      attachmentsAccepted: false;
    }
  | {
      allowed: false;
      reason:
        | "AUTH_NOT_VERIFIED"
        | "INVALID_REPORTER"
        | "INVALID_CATEGORY"
        | "RESOURCE_UNAVAILABLE"
        | "POLICY_UNAVAILABLE"
        | "MODERATION_COVERAGE_UNAVAILABLE"
        | "RATE_CONTROL_UNAVAILABLE"
        | "RATE_LIMITED"
        | "URGENT_RATE_CONTROL_UNAVAILABLE"
        | "URGENT_RATE_LIMITED"
        | "NARRATIVE_TOO_LONG"
        | "INVALID_NARRATIVE_LENGTH"
        | "ATTACHMENTS_NOT_SUPPORTED";
    };

/**
 * Report intake decision only. It does not prove misconduct, change account or
 * profile state, grant content access, accept attachments or authorize a sanction.
 * Target lookup and resource authorization must happen server-side with a generic
 * denial so hidden/nonexistent resources are not distinguishable to the reporter.
 */
export function evaluateReportSubmission(input: ReportSubmissionInput): ReportSubmissionDecision {
  if (input.authUserVerified !== true) return { allowed: false, reason: "AUTH_NOT_VERIFIED" };
  if (typeof input.reporterAccountId !== "string" || !input.reporterAccountId.trim() ||
      input.reporterAccountId !== input.reporterAccountId.trim() ||
      typeof input.targetAccountId !== "string" || !input.targetAccountId.trim() ||
      input.targetAccountId !== input.targetAccountId.trim() ||
      typeof input.resourceId !== "string" || !input.resourceId.trim() ||
      input.resourceId !== input.resourceId.trim() ||
      input.reporterAccountId === input.targetAccountId) {
    return { allowed: false, reason: "INVALID_REPORTER" };
  }
  if (typeof input.category !== "string" ||
      !ALLOWED_REPORT_CATEGORIES.has(input.category as ReportCategory)) {
    return { allowed: false, reason: "INVALID_CATEGORY" };
  }
  if (input.resourceReferenceAuthorized !== true) {
    return { allowed: false, reason: "RESOURCE_UNAVAILABLE" };
  }
  if (input.policyAvailable !== true) return { allowed: false, reason: "POLICY_UNAVAILABLE" };
  if (input.moderationCoverageReady !== true) {
    return { allowed: false, reason: "MODERATION_COVERAGE_UNAVAILABLE" };
  }
  if (input.rateControlAvailable !== true) {
    return { allowed: false, reason: "RATE_CONTROL_UNAVAILABLE" };
  }
  if (input.hasAttachments !== false) {
    return { allowed: false, reason: "ATTACHMENTS_NOT_SUPPORTED" };
  }
  if (input.narrativeLength !== null) {
    if (!Number.isSafeInteger(input.narrativeLength) || input.narrativeLength < 0) {
      return { allowed: false, reason: "INVALID_NARRATIVE_LENGTH" };
    }
    if (input.narrativeLength > MAX_REPORT_NARRATIVE_CHARACTERS) {
      return { allowed: false, reason: "NARRATIVE_TOO_LONG" };
    }
  }
  if (input.category === "urgent_safety_concern") {
    if (input.urgentRateControlAvailable !== true) {
      return { allowed: false, reason: "URGENT_RATE_CONTROL_UNAVAILABLE" };
    }
    if (input.urgentRateAllowed !== true) {
      return { allowed: false, reason: "URGENT_RATE_LIMITED" };
    }
  } else if (input.rateAllowed !== true) {
    return { allowed: false, reason: "RATE_LIMITED" };
  }

  return {
    allowed: true,
    receiptStatus: "received",
    automatedSanction: false,
    aiMayClassifyOrPrioritizeOnly: true,
    attachmentsAccepted: false,
  };
}
