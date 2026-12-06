export type ProfilePublicationAction =
  | "submit_revision"
  | "approve_revision"
  | "reject_revision"
  | "publish_revision"
  | "owner_hide"
  | "safety_hide"
  | "legal_hide";

export type ProfilePublicationInput = Readonly<{
  action: ProfilePublicationAction;
  actorId: string | null;
  ownerAccountId: string | null;
  actorRole: "owner" | "assigned_reviewer" | "safety_reviewer" | "legal_reviewer" | "unknown";
  actorAuthenticated: boolean;
  actorAssignedToReview: boolean;
  stepUpVerified: boolean;
  auditAvailable: boolean;
  /** Server-computed result of rechecking every publication gate for this exact revision; never trust client input. */
  publicationGateVerified: boolean | null | undefined;
  legalGateVerified: boolean;
  policyAvailable: boolean;
  safetyHold: boolean | null | undefined;
  /** The currently visible published snapshot; null after owner/safety/legal hide even if an archived snapshot is retained. */
  currentlyVisiblePublishedSnapshotId: string | null;
  pendingRevisionId: string | null;
  /** A reviewed revision that is approved but remains private until the owner publishes it. */
  approvedUnpublishedRevisionId: string | null;
  newRevisionId: string | null;
  reviewedRevisionId: string | null;
}>;

function isNullOrCleanSnapshotId(value: unknown): value is string | null {
  return value === null ||
    (typeof value === "string" && value.length > 0 && value.trim() === value);
}

export type ProfilePublicationDecision =
  | {
      allowed: true;
      visiblePublishedSnapshotId: string | null;
      pendingRevisionId: string | null;
      pendingRevisionPrivate: boolean;
      approvedUnpublishedRevisionId: string | null;
      approvedUnpublishedRevisionPrivate: boolean;
    }
  | {
      allowed: false;
      reason:
        | "POLICY_UNAVAILABLE" | "INVALID_ACTION" | "AUTH_NOT_VERIFIED"
        | "INVALID_PROFILE_OWNER" | "OWNER_AUTHORIZATION_REQUIRED" | "OWNER_HIDE_AUTHORIZATION_REQUIRED"
        | "REVIEWER_NOT_AUTHORIZED" | "STEP_UP_REQUIRED" | "AUDIT_UNAVAILABLE" | "LEGAL_AUTHORIZATION_REQUIRED"
        | "SAFETY_STATE_UNAVAILABLE" | "SAFETY_HOLD_ACTIVE" | "INVALID_REVISION"
        | "PENDING_REVISION_EXISTS" | "REVISION_AWAITING_PUBLICATION" | "NO_PENDING_REVISION"
        | "NO_APPROVED_UNPUBLISHED_REVISION" | "REVISION_ALREADY_PUBLISHED"
        | "PUBLICATION_GATE_NOT_VERIFIED" | "REVIEWED_REVISION_MISMATCH" | "SAFETY_AUTHORIZATION_REQUIRED";
    };

export function evaluateProfilePublication(input: ProfilePublicationInput): ProfilePublicationDecision {
  if (![
    "submit_revision", "approve_revision", "reject_revision", "publish_revision", "owner_hide", "safety_hide", "legal_hide",
  ].includes(input.action)) {
    return { allowed: false, reason: "INVALID_ACTION" };
  }
  if (input.policyAvailable !== true) return { allowed: false, reason: "POLICY_UNAVAILABLE" };
  if (input.actorAuthenticated !== true) return { allowed: false, reason: "AUTH_NOT_VERIFIED" };
  if (typeof input.actorId !== "string" || !input.actorId.trim() || input.actorId !== input.actorId.trim() ||
      typeof input.ownerAccountId !== "string" || !input.ownerAccountId.trim() ||
      input.ownerAccountId !== input.ownerAccountId.trim()) {
    return { allowed: false, reason: "INVALID_PROFILE_OWNER" };
  }
  if (!isNullOrCleanSnapshotId(input.currentlyVisiblePublishedSnapshotId) ||
      !isNullOrCleanSnapshotId(input.pendingRevisionId) ||
      !isNullOrCleanSnapshotId(input.approvedUnpublishedRevisionId)) {
    return { allowed: false, reason: "INVALID_REVISION" };
  }

  // Owner hiding is immediate and non-destructive; it does not depend on the hold lookup.
  if (input.action === "owner_hide") {
    if (input.actorRole !== "owner" || input.actorId !== input.ownerAccountId) {
      return { allowed: false, reason: "OWNER_HIDE_AUTHORIZATION_REQUIRED" };
    }
    if (input.stepUpVerified !== true) return { allowed: false, reason: "STEP_UP_REQUIRED" };
    if (input.auditAvailable !== true) return { allowed: false, reason: "AUDIT_UNAVAILABLE" };
    return {
      allowed: true,
      visiblePublishedSnapshotId: null,
      pendingRevisionId: input.pendingRevisionId,
      pendingRevisionPrivate: input.pendingRevisionId !== null,
      approvedUnpublishedRevisionId: input.approvedUnpublishedRevisionId,
      approvedUnpublishedRevisionPrivate: input.approvedUnpublishedRevisionId !== null,
    };
  }

  // Legal suppression is distinct from a safety hold and needs a verified,
  // case-scoped server-side authorization.
  if (input.action === "legal_hide") {
    if (input.actorRole !== "legal_reviewer" || input.actorAssignedToReview !== true ||
        input.legalGateVerified !== true) {
      return { allowed: false, reason: "LEGAL_AUTHORIZATION_REQUIRED" };
    }
    if (input.stepUpVerified !== true) return { allowed: false, reason: "STEP_UP_REQUIRED" };
    if (input.auditAvailable !== true) return { allowed: false, reason: "AUDIT_UNAVAILABLE" };
    return {
      allowed: true,
      visiblePublishedSnapshotId: null,
      pendingRevisionId: input.pendingRevisionId,
      pendingRevisionPrivate: input.pendingRevisionId !== null,
      approvedUnpublishedRevisionId: input.approvedUnpublishedRevisionId,
      approvedUnpublishedRevisionPrivate: input.approvedUnpublishedRevisionId !== null,
    };
  }

  if (input.safetyHold !== true && input.safetyHold !== false) {
    return { allowed: false, reason: "SAFETY_STATE_UNAVAILABLE" };
  }

  if (input.action === "submit_revision") {
    if (input.actorRole !== "owner" || input.actorId !== input.ownerAccountId) {
      return { allowed: false, reason: "OWNER_AUTHORIZATION_REQUIRED" };
    }
    if (input.auditAvailable !== true) return { allowed: false, reason: "AUDIT_UNAVAILABLE" };
    if (input.pendingRevisionId !== null) return { allowed: false, reason: "PENDING_REVISION_EXISTS" };
    if (input.approvedUnpublishedRevisionId !== null) {
      return { allowed: false, reason: "REVISION_AWAITING_PUBLICATION" };
    }
    if (!input.newRevisionId || !input.newRevisionId.trim()) return { allowed: false, reason: "INVALID_REVISION" };
    return {
      allowed: true,
      visiblePublishedSnapshotId: input.safetyHold ? null : input.currentlyVisiblePublishedSnapshotId,
      pendingRevisionId: input.newRevisionId,
      pendingRevisionPrivate: true,
      approvedUnpublishedRevisionId: null,
      approvedUnpublishedRevisionPrivate: false,
    };
  }

  if (input.action === "safety_hide") {
    if (input.actorRole !== "safety_reviewer" || input.actorAssignedToReview !== true) {
      return { allowed: false, reason: "SAFETY_AUTHORIZATION_REQUIRED" };
    }
    if (input.stepUpVerified !== true) return { allowed: false, reason: "STEP_UP_REQUIRED" };
    if (input.auditAvailable !== true) return { allowed: false, reason: "AUDIT_UNAVAILABLE" };
    if (input.safetyHold !== true) return { allowed: false, reason: "SAFETY_HOLD_ACTIVE" };
    return {
      allowed: true,
      visiblePublishedSnapshotId: null,
      pendingRevisionId: input.pendingRevisionId,
      pendingRevisionPrivate: input.pendingRevisionId !== null,
      approvedUnpublishedRevisionId: input.approvedUnpublishedRevisionId,
      approvedUnpublishedRevisionPrivate: input.approvedUnpublishedRevisionId !== null,
    };
  }

  if (input.action === "publish_revision") {
    if (input.actorRole !== "owner" || input.actorId !== input.ownerAccountId) {
      return { allowed: false, reason: "OWNER_AUTHORIZATION_REQUIRED" };
    }
    if (input.stepUpVerified !== true) return { allowed: false, reason: "STEP_UP_REQUIRED" };
    if (input.auditAvailable !== true) return { allowed: false, reason: "AUDIT_UNAVAILABLE" };
    if (input.safetyHold === true) return { allowed: false, reason: "SAFETY_HOLD_ACTIVE" };
    if (input.publicationGateVerified !== true) {
      return { allowed: false, reason: "PUBLICATION_GATE_NOT_VERIFIED" };
    }
    if (input.pendingRevisionId !== null) return { allowed: false, reason: "PENDING_REVISION_EXISTS" };
    const approvedRevisionId = input.approvedUnpublishedRevisionId;
    if (typeof approvedRevisionId !== "string" || !approvedRevisionId.trim()) {
      return { allowed: false, reason: "NO_APPROVED_UNPUBLISHED_REVISION" };
    }
    if (input.reviewedRevisionId !== approvedRevisionId) {
      return { allowed: false, reason: "REVIEWED_REVISION_MISMATCH" };
    }
    if (input.currentlyVisiblePublishedSnapshotId === approvedRevisionId) {
      return { allowed: false, reason: "REVISION_ALREADY_PUBLISHED" };
    }
    return {
      allowed: true,
      visiblePublishedSnapshotId: approvedRevisionId,
      pendingRevisionId: null,
      pendingRevisionPrivate: false,
      approvedUnpublishedRevisionId: null,
      approvedUnpublishedRevisionPrivate: false,
    };
  }

  if (input.actorRole !== "assigned_reviewer" || input.actorId === input.ownerAccountId ||
      input.actorAssignedToReview !== true) {
    return { allowed: false, reason: "REVIEWER_NOT_AUTHORIZED" };
  }
  if (input.stepUpVerified !== true) return { allowed: false, reason: "STEP_UP_REQUIRED" };
  if (input.auditAvailable !== true) return { allowed: false, reason: "AUDIT_UNAVAILABLE" };
  if (input.safetyHold === true) return { allowed: false, reason: "SAFETY_HOLD_ACTIVE" };
  if (!input.pendingRevisionId) return { allowed: false, reason: "NO_PENDING_REVISION" };
  if (input.approvedUnpublishedRevisionId !== null) {
    return { allowed: false, reason: "REVISION_AWAITING_PUBLICATION" };
  }
  if (!input.reviewedRevisionId || input.reviewedRevisionId !== input.pendingRevisionId) {
    return { allowed: false, reason: "REVIEWED_REVISION_MISMATCH" };
  }

  if (input.action === "approve_revision") {
    // Review approval only moves the exact revision to approved_unpublished.
    // It must not replace the currently published projection.
    return {
      allowed: true,
      visiblePublishedSnapshotId: input.safetyHold ? null : input.currentlyVisiblePublishedSnapshotId,
      pendingRevisionId: null,
      pendingRevisionPrivate: false,
      approvedUnpublishedRevisionId: input.pendingRevisionId,
      approvedUnpublishedRevisionPrivate: true,
    };
  }
  return {
    allowed: true,
    visiblePublishedSnapshotId: input.currentlyVisiblePublishedSnapshotId,
    pendingRevisionId: null,
    pendingRevisionPrivate: false,
    approvedUnpublishedRevisionId: null,
    approvedUnpublishedRevisionPrivate: false,
  };
}
