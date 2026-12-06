import { evaluateProfilePublication } from "./profile_publication_policy.ts";

const base = {
  action: "submit_revision" as const,
  actorId: "member-a",
  ownerAccountId: "member-a",
  actorRole: "owner" as const,
  actorAuthenticated: true,
  actorAssignedToReview: false,
  stepUpVerified: false,
  auditAvailable: true,
  policyAvailable: true,
  safetyHold: false,
  currentPublishedSnapshotId: "published-v1",
  pendingRevisionId: null,
  newRevisionId: "revision-v2",
  reviewedRevisionId: null,
};

Deno.test("submitting a new revision keeps the last published snapshot visible and the edit private", () => {
  const result = evaluateProfilePublication(base);
  if (!result.allowed) throw new Error(`Expected submit to be allowed: ${result.reason}`);
  if (result.visiblePublishedSnapshotId !== "published-v1" ||
      result.pendingRevisionId !== "revision-v2" || !result.pendingRevisionPrivate) {
    throw new Error("The published snapshot must stay visible while the new revision remains private");
  }
});

Deno.test("an unpublished profile remains hidden while its first revision is reviewed", () => {
  const result = evaluateProfilePublication({ ...base, currentPublishedSnapshotId: null });
  if (!result.allowed || result.visiblePublishedSnapshotId !== null || !result.pendingRevisionPrivate) {
    throw new Error("A draft profile must not become public before approval");
  }
});

Deno.test("only the assigned stepped-up reviewer can approve the exact pending revision", () => {
  const approval = {
    ...base, action: "approve_revision" as const, actorId: "reviewer-a",
    actorRole: "assigned_reviewer" as const, actorAssignedToReview: true,
    stepUpVerified: true, pendingRevisionId: "revision-v2", newRevisionId: null,
    reviewedRevisionId: "revision-v2",
  };
  const result = evaluateProfilePublication(approval);
  if (!result.allowed || result.visiblePublishedSnapshotId !== "revision-v2" || result.pendingRevisionId !== null) {
    throw new Error("Approved revision did not become the current published snapshot");
  }
  const cases = [
    [{ actorRole: "owner" }, "REVIEWER_NOT_AUTHORIZED"],
    [{ actorAssignedToReview: false }, "REVIEWER_NOT_AUTHORIZED"],
    [{ stepUpVerified: false }, "STEP_UP_REQUIRED"],
    [{ auditAvailable: false }, "AUDIT_UNAVAILABLE"],
    [{ reviewedRevisionId: "revision-v1" }, "REVIEWED_REVISION_MISMATCH"],
    [{ safetyHold: true }, "SAFETY_HOLD_ACTIVE"],
  ] as const;
  for (const [override, expected] of cases) {
    const denied = evaluateProfilePublication({ ...approval, ...override });
    if (denied.allowed || denied.reason !== expected) throw new Error(`Expected ${expected}: ${JSON.stringify(denied)}`);
  }
});

Deno.test("rejecting a revision keeps the last published snapshot visible", () => {
  const result = evaluateProfilePublication({
    ...base, action: "reject_revision", actorId: "reviewer-a",
    actorRole: "assigned_reviewer", actorAssignedToReview: true,
    stepUpVerified: true, pendingRevisionId: "revision-v2",
    newRevisionId: null, reviewedRevisionId: "revision-v2",
  });
  if (!result.allowed || result.visiblePublishedSnapshotId !== "published-v1" || result.pendingRevisionId !== null) {
    throw new Error("Rejected revision changed the prior published snapshot");
  }
});

Deno.test("unknown safety state and action fail closed", () => {
  for (const safetyHold of [null, undefined] as const) {
    const unknown = evaluateProfilePublication({ ...base, safetyHold });
    if (unknown.allowed || unknown.reason !== "SAFETY_STATE_UNAVAILABLE") {
      throw new Error("Unknown safety state was accepted");
    }
  }
  const invalidAction = evaluateProfilePublication({ ...base, action: "publish_now" as never });
  if (invalidAction.allowed || invalidAction.reason !== "INVALID_ACTION") {
    throw new Error("Unknown publication action was accepted");
  }
});

Deno.test("safety hold hides the published snapshot immediately", () => {
  const hidden = evaluateProfilePublication({
    ...base, action: "safety_hide", actorRole: "safety_reviewer",
    actorAssignedToReview: true, stepUpVerified: true, safetyHold: true,
    pendingRevisionId: "revision-v2", newRevisionId: null,
  });
  if (!hidden.allowed || hidden.visiblePublishedSnapshotId !== null || hidden.pendingRevisionId !== "revision-v2") {
    throw new Error("Safety hold must hide published content without publishing pending edits");
  }
});


Deno.test("a second revision cannot replace an edit already awaiting review", () => {
  const result = evaluateProfilePublication({
    ...base,
    pendingRevisionId: "revision-v2",
    newRevisionId: "revision-v3",
  });
  if (result.allowed || result.reason !== "PENDING_REVISION_EXISTS") {
    throw new Error("A pending profile revision was silently replaced");
  }
});
