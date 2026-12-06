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
  publicationGateVerified: false,
  legalGateVerified: false,
  policyAvailable: true,
  safetyHold: false,
  currentlyVisiblePublishedSnapshotId: "published-v1",
  pendingRevisionId: null,
  approvedUnpublishedRevisionId: null,
  newRevisionId: "revision-v2",
  reviewedRevisionId: null,
};

Deno.test("submitting a new revision keeps the last published snapshot visible and the edit private", () => {
  const result = evaluateProfilePublication(base);
  if (!result.allowed) throw new Error(`Expected submit to be allowed: ${result.reason}`);
  if (result.visiblePublishedSnapshotId !== "published-v1" || result.pendingRevisionId !== "revision-v2" || !result.pendingRevisionPrivate) {
    throw new Error("The published snapshot must stay visible while the new revision remains private");
  }
});
Deno.test("submitting a profile revision fails closed when audit is unavailable", () => {
  for (const auditAvailable of [false, null, undefined] as const) {
    const result = evaluateProfilePublication({
      ...base,
      auditAvailable,
    } as never);
    if (result.allowed || result.reason !== "AUDIT_UNAVAILABLE") {
      throw new Error("Profile revision submission must fail closed without audit.");
    }
  }
});

Deno.test("an unpublished profile remains hidden while its first revision is reviewed", () => {
  const result = evaluateProfilePublication({ ...base, currentlyVisiblePublishedSnapshotId: null });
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
  if (!result.allowed ||
      result.visiblePublishedSnapshotId !== "published-v1" ||
      result.pendingRevisionId !== null ||
      result.approvedUnpublishedRevisionId !== "revision-v2" ||
      !result.approvedUnpublishedRevisionPrivate) {
    throw new Error("Approval must create an approved-but-unpublished revision and preserve the prior publication");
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
Deno.test("publication policy fails closed when snapshot state is missing or malformed", () => {
  const cases = [
    [{ currentlyVisiblePublishedSnapshotId: undefined }, "INVALID_REVISION"],
    [{ currentlyVisiblePublishedSnapshotId: "" }, "INVALID_REVISION"],
    [{ currentlyVisiblePublishedSnapshotId: " published-v1 " }, "INVALID_REVISION"],
    [{ pendingRevisionId: undefined }, "INVALID_REVISION"],
    [{ pendingRevisionId: " " }, "INVALID_REVISION"],
    [{ approvedUnpublishedRevisionId: undefined }, "INVALID_REVISION"],
    [{ approvedUnpublishedRevisionId: " approved-v2 " }, "INVALID_REVISION"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateProfilePublication({ ...base, ...override } as never);
    if (result.allowed || result.reason !== expected) {
      throw new Error("Missing/malformed revision state must fail closed: " + JSON.stringify(result));
    }
  }
});

Deno.test("review approval preserves an owner-hidden profile; only explicit owner publication makes it visible again", () => {
  const ownerHidden = evaluateProfilePublication({
    ...base,
    action: "owner_hide",
    actorRole: "owner",
    stepUpVerified: true,
  });
  if (!ownerHidden.allowed || ownerHidden.visiblePublishedSnapshotId !== null) {
    throw new Error("Owner hide must immediately make the publication invisible");
  }

  // The server persists the hidden state and supplies null as the currently
  // visible publication when the reviewer later evaluates the pending revision.
  const approved = evaluateProfilePublication({
    ...base,
    action: "approve_revision",
    actorId: "reviewer-a",
    actorRole: "assigned_reviewer",
    actorAssignedToReview: true,
    stepUpVerified: true,
    currentlyVisiblePublishedSnapshotId: null,
    pendingRevisionId: "revision-v2",
    approvedUnpublishedRevisionId: null,
    reviewedRevisionId: "revision-v2",
    newRevisionId: null,
  });
  if (!approved.allowed ||
      approved.visiblePublishedSnapshotId !== null ||
      approved.approvedUnpublishedRevisionId !== "revision-v2" ||
      !approved.approvedUnpublishedRevisionPrivate) {
    throw new Error("Reviewer approval must not undo an owner's hide decision");
  }

  const published = evaluateProfilePublication({
    ...base,
    action: "publish_revision",
    actorRole: "owner",
    actorId: "member-a",
    stepUpVerified: true,
    publicationGateVerified: true,
    currentlyVisiblePublishedSnapshotId: null,
    pendingRevisionId: null,
    approvedUnpublishedRevisionId: "revision-v2",
    reviewedRevisionId: "revision-v2",
    newRevisionId: null,
  });
  if (!published.allowed || published.visiblePublishedSnapshotId !== "revision-v2") {
    throw new Error("Only the owner's explicit, gated publication may make the approved revision visible");
  }
});

Deno.test("review approval does not publish; only the owner can explicitly publish the approved revision", () => {
  const approved = evaluateProfilePublication({
    ...base,
    action: "approve_revision",
    actorId: "reviewer-a",
    actorRole: "assigned_reviewer",
    actorAssignedToReview: true,
    stepUpVerified: true,
    pendingRevisionId: "revision-v2",
    reviewedRevisionId: "revision-v2",
    newRevisionId: null,
  });
  if (!approved.allowed ||
      approved.visiblePublishedSnapshotId !== "published-v1" ||
      approved.approvedUnpublishedRevisionId !== "revision-v2" ||
      !approved.approvedUnpublishedRevisionPrivate) {
    throw new Error("Reviewer approval must not publish the pending revision");
  }

  const publishInput = {
    ...base,
    action: "publish_revision" as const,
    actorId: "member-a",
    actorRole: "owner" as const,
    actorAssignedToReview: false,
    stepUpVerified: true,
    auditAvailable: true,
    publicationGateVerified: true,
    pendingRevisionId: null,
    approvedUnpublishedRevisionId: "revision-v2",
    reviewedRevisionId: "revision-v2",
    newRevisionId: null,
  };
  const published = evaluateProfilePublication(publishInput);
  if (!published.allowed ||
      published.visiblePublishedSnapshotId !== "revision-v2" ||
      published.approvedUnpublishedRevisionId !== null ||
      published.pendingRevisionId !== null) {
    throw new Error("Owner publication should expose only the exact approved revision");
  }

  const cases = [
    [{ actorRole: "assigned_reviewer" }, "OWNER_AUTHORIZATION_REQUIRED"],
    [{ actorId: "member-b" }, "OWNER_AUTHORIZATION_REQUIRED"],
    [{ stepUpVerified: false }, "STEP_UP_REQUIRED"],
    [{ auditAvailable: false }, "AUDIT_UNAVAILABLE"],
    [{ publicationGateVerified: false }, "PUBLICATION_GATE_NOT_VERIFIED"],
    [{ publicationGateVerified: null }, "PUBLICATION_GATE_NOT_VERIFIED"],
    [{ publicationGateVerified: undefined }, "PUBLICATION_GATE_NOT_VERIFIED"],
    [{ safetyHold: true }, "SAFETY_HOLD_ACTIVE"],
    [{ approvedUnpublishedRevisionId: null }, "NO_APPROVED_UNPUBLISHED_REVISION"],
    [{ reviewedRevisionId: "revision-v1" }, "REVIEWED_REVISION_MISMATCH"],
    [{ pendingRevisionId: "revision-v3" }, "PENDING_REVISION_EXISTS"],
  ] as const;
  for (const [override, expected] of cases) {
    const denied = evaluateProfilePublication({ ...publishInput, ...override });
    if (denied.allowed || denied.reason !== expected) {
      throw new Error("Expected " + expected + " when publishing: " + JSON.stringify(denied));
    }
  }
});

Deno.test("a second edit cannot replace an approved-but-unpublished revision", () => {
  const result = evaluateProfilePublication({
    ...base,
    approvedUnpublishedRevisionId: "revision-v2",
    newRevisionId: "revision-v3",
  });
  if (result.allowed || result.reason !== "REVISION_AWAITING_PUBLICATION") {
    throw new Error("A reviewed but unpublished revision was silently replaced");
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
    if (unknown.allowed || unknown.reason !== "SAFETY_STATE_UNAVAILABLE") throw new Error("Unknown safety state was accepted");
  }
  const invalidAction = evaluateProfilePublication({ ...base, action: "publish_now" as never });
  if (invalidAction.allowed || invalidAction.reason !== "INVALID_ACTION") throw new Error("Unknown publication action was accepted");
});
Deno.test("safety hold hides the published snapshot immediately", () => {
  const hidden = evaluateProfilePublication({
    ...base, action: "safety_hide", actorRole: "safety_reviewer", actorAssignedToReview: true,
    stepUpVerified: true, safetyHold: true, pendingRevisionId: "revision-v2", newRevisionId: null,
  });
  if (!hidden.allowed || hidden.visiblePublishedSnapshotId !== null || hidden.pendingRevisionId !== "revision-v2") {
    throw new Error("Safety hold must hide published content without publishing pending edits");
  }
});
Deno.test("a second revision cannot replace an edit already awaiting review", () => {
  const result = evaluateProfilePublication({ ...base, pendingRevisionId: "revision-v2", newRevisionId: "revision-v3" });
  if (result.allowed || result.reason !== "PENDING_REVISION_EXISTS") {
    throw new Error("A pending profile revision was silently replaced");
  }
});
Deno.test("the owner can hide the published snapshot immediately without exposing the pending edit", () => {
  const result = evaluateProfilePublication({
    ...base,
    action: "owner_hide",
    actorRole: "owner",
    actorAssignedToReview: false,
    stepUpVerified: true,
    safetyHold: undefined,
    pendingRevisionId: "revision-v2",
    approvedUnpublishedRevisionId: "approved-v1",
  });
  if (!result.allowed || result.visiblePublishedSnapshotId !== null ||
      result.pendingRevisionId !== "revision-v2" || !result.pendingRevisionPrivate ||
      result.approvedUnpublishedRevisionId !== "approved-v1" ||
      !result.approvedUnpublishedRevisionPrivate) {
    throw new Error("Owner hide must suppress the live snapshot while preserving the private pending revision");
  }
  const unauthorized = evaluateProfilePublication({
    ...base, action: "owner_hide", actorId: "member-b", stepUpVerified: true,
  });
  if (unauthorized.allowed || unauthorized.reason !== "OWNER_HIDE_AUTHORIZATION_REQUIRED") {
    throw new Error("Another member hid the owner's profile");
  }
});
Deno.test("a legal hide requires an assigned reviewer, verified legal gate, step-up and audit", () => {
  const legal = {
    ...base,
    action: "legal_hide" as const,
    actorId: "legal-reviewer",
    actorRole: "legal_reviewer" as const,
    actorAssignedToReview: true,
    stepUpVerified: true,
    auditAvailable: true,
    legalGateVerified: true,
    safetyHold: undefined,
    pendingRevisionId: "revision-v2",
  };
  const result = evaluateProfilePublication(legal);
  if (!result.allowed || result.visiblePublishedSnapshotId !== null || result.pendingRevisionId !== "revision-v2") {
    throw new Error("Verified legal gate did not suppress the published profile");
  }
  const cases = [
    [{ actorAssignedToReview: false }, "LEGAL_AUTHORIZATION_REQUIRED"],
    [{ legalGateVerified: false }, "LEGAL_AUTHORIZATION_REQUIRED"],
    [{ stepUpVerified: false }, "STEP_UP_REQUIRED"],
    [{ auditAvailable: false }, "AUDIT_UNAVAILABLE"],
  ] as const;
  for (const [override, expected] of cases) {
    const denied = evaluateProfilePublication({ ...legal, ...override });
    if (denied.allowed || denied.reason !== expected) {
      throw new Error(`Expected ${expected}: ${JSON.stringify(denied)}`);
    }
  }
});
