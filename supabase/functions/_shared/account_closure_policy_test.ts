import {
  evaluateAccountClosureRequest,
  evaluateAccountDeletionStage,
  type AccountDeletionStageInput,
} from "./account_closure_policy.ts";

const now = new Date("2026-12-06T09:00:00.000Z");
const base = {
  actorAccountId: "member-a",
  targetAccountId: "member-a",
  authUserVerified: true,
  stepUpVerified: true,
  accountStatus: "active",
  existingClosureRequestedAt: null,
  now,
};

Deno.test("authenticated owner closure request immediately disables all member interactions", () => {
  const result = evaluateAccountClosureRequest(base);
  if (!result.allowed || !result.changed) throw new Error("Expected a new account closure request");
  const effects = result.effects;
  if (
    !effects.disableDiscovery ||
    !effects.disableMarriageRequests ||
    !effects.disableConversationReadsAndSends ||
    !effects.disableMediaReadsAndNewGrants ||
    !effects.hideProfileImmediately ||
    !effects.queueIdempotentDeletion ||
    effects.deleteAuthUserImmediately ||
    !effects.preserveMembershipCodeTombstone
  ) throw new Error("Closure effects do not match the approved lifecycle");
});

Deno.test("closure requires owner identity, verified auth and step-up", () => {
  const cases = [
    [{ authUserVerified: false }, "AUTH_NOT_VERIFIED"],
    [{ stepUpVerified: false }, "STEP_UP_REQUIRED"],
    [{ actorAccountId: "member-b" }, "NOT_ACCOUNT_OWNER"],
    [{ accountStatus: null }, "ACCOUNT_STATE_UNAVAILABLE"],
    [{ now: new Date(Number.NaN) }, "CURRENT_TIME_INVALID"],
    [{ accountStatus: "closed" }, "CLOSED_ACCOUNT_REQUEST_MISSING"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateAccountClosureRequest({ ...base, ...override });
    if (result.allowed || result.reason !== expected) throw new Error(`Expected ${expected}`);
  }
});

Deno.test("repeated closure requests preserve the original timestamp", () => {
  const first = evaluateAccountClosureRequest(base);
  if (!first.allowed) throw new Error("Initial closure request denied");
  const second = evaluateAccountClosureRequest({
    ...base, accountStatus: "closed",
    existingClosureRequestedAt: first.requestedAt,
    now: new Date("2026-12-07T09:00:00.000Z"),
  });
  if (!second.allowed || second.changed || second.requestedAt !== first.requestedAt) {
    throw new Error("Repeated closure reset the original request time");
  }
});

Deno.test("deletion stages require trusted worker, confirmed closure and available legal-hold state", () => {
  const valid: AccountDeletionStageInput = {
    stage: "delete_active_profile_content",
    accountClosureConfirmed: true, workerAuthorized: true, policyAvailable: true,
    completedStages: ["hide_and_restrict"], dependenciesComplete: true,
    activeLegalHold: false, legalHoldCoversStage: false,
  };
  const allowed = evaluateAccountDeletionStage(valid);
  if (!allowed.allowed || !allowed.idempotent || !allowed.authDeletionLast) {
    throw new Error("Valid deletion worker stage should be allowed idempotently");
  }
  const cases: Array<[Partial<AccountDeletionStageInput>, string]> = [
    [{ workerAuthorized: false }, "WORKER_NOT_AUTHORIZED"],
    [{ accountClosureConfirmed: false }, "CLOSURE_NOT_CONFIRMED"],
    [{ policyAvailable: false }, "POLICY_UNAVAILABLE"],
    [{ stage: "unknown" as never }, "INVALID_STAGE"],
    [{ activeLegalHold: null }, "HOLD_STATE_UNAVAILABLE"],
    [{ activeLegalHold: undefined }, "HOLD_STATE_UNAVAILABLE"],
    [{ activeLegalHold: true, legalHoldCoversStage: true }, "LEGAL_HOLD_ACTIVE"],
    [{ activeLegalHold: true, legalHoldCoversStage: undefined }, "HOLD_SCOPE_UNAVAILABLE"],
    [{ completedStages: undefined }, "STAGE_STATE_UNAVAILABLE"],
    [{ completedStages: [] }, "STAGE_DEPENDENCIES_INCOMPLETE"],
    [{ completedStages: ["unknown"] as never }, "STAGE_STATE_UNAVAILABLE"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateAccountDeletionStage({ ...valid, ...override });
    if (result.allowed || result.reason !== expected) throw new Error(`Expected ${expected}`);
  }
});

Deno.test("Auth user deletion is the last stage after every dependency completes", () => {
  const incomplete = evaluateAccountDeletionStage({
    stage: "delete_auth_user",
    accountClosureConfirmed: true, workerAuthorized: true, policyAvailable: true,
    completedStages: [
      "hide_and_restrict", "delete_active_profile_content", "delete_media", "remove_account_records",
    ],
    dependenciesComplete: false, activeLegalHold: false, legalHoldCoversStage: false,
  });
  if (incomplete.allowed || incomplete.reason !== "DEPENDENCIES_INCOMPLETE") {
    throw new Error("Auth user must not be deleted before dependent data is handled");
  }
});


Deno.test("each deletion stage requires its exact ordered prefix of completed stages", () => {
  const common = {
    accountClosureConfirmed: true,
    workerAuthorized: true,
    policyAvailable: true,
    dependenciesComplete: true,
    activeLegalHold: false,
    legalHoldCoversStage: false,
  };
  const cases: readonly AccountDeletionStageInput[] = [
    { stage: "hide_and_restrict", completedStages: [], ...common },
    { stage: "delete_active_profile_content", completedStages: ["hide_and_restrict"], ...common },
    { stage: "delete_media", completedStages: ["hide_and_restrict", "delete_active_profile_content"], ...common },
    { stage: "remove_account_records", completedStages: ["hide_and_restrict", "delete_active_profile_content", "delete_media"], ...common },
    { stage: "delete_auth_user", completedStages: ["hide_and_restrict", "delete_active_profile_content", "delete_media", "remove_account_records"], ...common },
  ];
  for (const item of cases) {
    const result = evaluateAccountDeletionStage(item);
    if (!result.allowed) throw new Error(`Valid ordered stage was rejected: ${item.stage} / ${result.reason}`);
  }

  const missingDependency = evaluateAccountDeletionStage({
    ...common, stage: "delete_media", completedStages: ["hide_and_restrict"],
  });
  if (missingDependency.allowed || missingDependency.reason !== "STAGE_DEPENDENCIES_INCOMPLETE") {
    throw new Error("A deletion stage ran before all required prior stages");
  }

  const outOfOrder = evaluateAccountDeletionStage({
    ...common, stage: "delete_media",
    completedStages: ["hide_and_restrict", "delete_media"] as never,
  });
  if (outOfOrder.allowed || outOfOrder.reason !== "STAGE_ORDER_INVALID") {
    throw new Error("Out-of-order stage completion was accepted");
  }

  const duplicate = evaluateAccountDeletionStage({
    ...common, stage: "delete_media",
    completedStages: ["hide_and_restrict", "delete_active_profile_content", "delete_active_profile_content"] as never,
  });
  if (duplicate.allowed || duplicate.reason !== "STAGE_ORDER_INVALID") {
    throw new Error("Duplicate completed stage was accepted");
  }

  const futureStage = evaluateAccountDeletionStage({
    ...common, stage: "delete_media",
    completedStages: ["hide_and_restrict", "delete_active_profile_content", "delete_media", "remove_account_records"],
  });
  if (futureStage.allowed || futureStage.reason !== "STAGE_ORDER_INVALID") {
    throw new Error("A completed downstream stage was accepted as an active retry");
  }

  const idempotentRetry = evaluateAccountDeletionStage({
    ...common, stage: "delete_media",
    completedStages: ["hide_and_restrict", "delete_active_profile_content", "delete_media"],
  });
  if (!idempotentRetry.allowed || !idempotentRetry.idempotent) {
    throw new Error("Retry of the latest completed stage should remain idempotent");
  }
});


Deno.test("a legal hold never delays immediate account hiding and interaction shutdown", () => {
  const result = evaluateAccountDeletionStage({
    stage: "hide_and_restrict",
    accountClosureConfirmed: true,
    workerAuthorized: true,
    policyAvailable: true,
    completedStages: [],
    dependenciesComplete: false,
    activeLegalHold: true,
    legalHoldCoversStage: true,
  });
  if (!result.allowed) {
    throw new Error(`Immediate closure must proceed while held data is preserved: ${result.reason}`);
  }

  const unknownHold = evaluateAccountDeletionStage({
    stage: "hide_and_restrict",
    accountClosureConfirmed: true,
    workerAuthorized: true,
    policyAvailable: true,
    completedStages: [],
    dependenciesComplete: false,
    activeLegalHold: null,
    legalHoldCoversStage: undefined,
  });
  if (!unknownHold.allowed) throw new Error("Unknown hold state cannot prevent non-destructive access shutdown");
});
