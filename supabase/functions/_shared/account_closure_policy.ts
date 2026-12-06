export type AccountClosureInput = Readonly<{
  actorAccountId: string | null;
  targetAccountId: string | null;
  authUserVerified: boolean;
  stepUpVerified: boolean;
  accountStatus: string | null | undefined;
  existingClosureRequestedAt: string | null;
  now: Date;
}>;

export type AccountClosureDecision =
  | { allowed: true; changed: boolean; requestedAt: string; effects: Readonly<{
      disableDiscovery: true;
      disableMarriageRequests: true;
      disableConversationReadsAndSends: true;
      disableMediaReadsAndNewGrants: true;
      hideProfileImmediately: true;
      queueIdempotentDeletion: true;
      deleteAuthUserImmediately: false;
      preserveMembershipCodeTombstone: true;
    }> }
  | { allowed: false; reason:
      | "AUTH_NOT_VERIFIED" | "STEP_UP_REQUIRED" | "INVALID_ACCOUNT" | "CURRENT_TIME_INVALID"
      | "NOT_ACCOUNT_OWNER" | "ACCOUNT_STATE_UNAVAILABLE" | "INVALID_EXISTING_REQUEST_TIME"
      | "CLOSED_ACCOUNT_REQUEST_MISSING" };

/** Immediate closure effects are separate from delayed data deletion. */
export function evaluateAccountClosureRequest(input: AccountClosureInput): AccountClosureDecision {
  if (input.authUserVerified !== true) return { allowed: false, reason: "AUTH_NOT_VERIFIED" };
  if (input.stepUpVerified !== true) return { allowed: false, reason: "STEP_UP_REQUIRED" };
  if (!input.actorAccountId || !input.targetAccountId) return { allowed: false, reason: "INVALID_ACCOUNT" };
  if (input.actorAccountId !== input.targetAccountId) return { allowed: false, reason: "NOT_ACCOUNT_OWNER" };
  if (!Number.isFinite(input.now.getTime())) return { allowed: false, reason: "CURRENT_TIME_INVALID" };
  if (!input.accountStatus || !["active", "restricted", "suspended", "closed"].includes(input.accountStatus)) {
    return { allowed: false, reason: "ACCOUNT_STATE_UNAVAILABLE" };
  }
  if (input.accountStatus === "closed" && input.existingClosureRequestedAt === null) {
    return { allowed: false, reason: "CLOSED_ACCOUNT_REQUEST_MISSING" };
  }

  let requestedAt = input.now.getTime();
  let changed = true;
  if (input.existingClosureRequestedAt !== null) {
    requestedAt = Date.parse(input.existingClosureRequestedAt);
    changed = false;
    if (!Number.isFinite(requestedAt) || requestedAt > input.now.getTime()) {
      return { allowed: false, reason: "INVALID_EXISTING_REQUEST_TIME" };
    }
  }

  return {
    allowed: true,
    changed,
    requestedAt: new Date(requestedAt).toISOString(),
    effects: {
      disableDiscovery: true,
      disableMarriageRequests: true,
      disableConversationReadsAndSends: true,
      disableMediaReadsAndNewGrants: true,
      hideProfileImmediately: true,
      queueIdempotentDeletion: true,
      deleteAuthUserImmediately: false,
      preserveMembershipCodeTombstone: true,
    },
  };
}

export type AccountDeletionStage =
  | "hide_and_restrict"
  | "delete_active_profile_content"
  | "delete_media"
  | "remove_account_records"
  | "delete_auth_user";

export type AccountDeletionStageInput = Readonly<{
  stage: AccountDeletionStage;
  accountClosureConfirmed: boolean;
  workerAuthorized: boolean;
  policyAvailable: boolean;
  /** Completed stages reported by the trusted deletion worker, not the member client. */
  completedStages: readonly AccountDeletionStage[] | null | undefined;
  dependenciesComplete: boolean;
  activeLegalHold: boolean | null | undefined;
  legalHoldCoversStage: boolean | null | undefined;
}>;

export type AccountDeletionStageDecision =
  | { allowed: true; idempotent: true; authDeletionLast: true }
  | { allowed: false; reason:
      | "POLICY_UNAVAILABLE" | "INVALID_STAGE" | "CLOSURE_NOT_CONFIRMED" | "WORKER_NOT_AUTHORIZED"
      | "DEPENDENCIES_INCOMPLETE" | "STAGE_STATE_UNAVAILABLE"
      | "STAGE_ORDER_INVALID" | "STAGE_DEPENDENCIES_INCOMPLETE"
      | "HOLD_STATE_UNAVAILABLE" | "LEGAL_HOLD_ACTIVE" | "HOLD_SCOPE_UNAVAILABLE" };

/** Deletion is a trusted, idempotent job; Auth deletion can only be the final stage. */
export function evaluateAccountDeletionStage(input: AccountDeletionStageInput): AccountDeletionStageDecision {
  if (![
    "hide_and_restrict",
    "delete_active_profile_content",
    "delete_media",
    "remove_account_records",
    "delete_auth_user",
  ].includes(input.stage)) {
    return { allowed: false, reason: "INVALID_STAGE" };
  }
  if (input.policyAvailable !== true) return { allowed: false, reason: "POLICY_UNAVAILABLE" };
  if (input.accountClosureConfirmed !== true) return { allowed: false, reason: "CLOSURE_NOT_CONFIRMED" };
  if (input.workerAuthorized !== true) return { allowed: false, reason: "WORKER_NOT_AUTHORIZED" };
  const completedStages = input.completedStages;
  if (!Array.isArray(completedStages)) {
    return { allowed: false, reason: "STAGE_STATE_UNAVAILABLE" };
  }
  const orderedStages: readonly AccountDeletionStage[] = [
    "hide_and_restrict",
    "delete_active_profile_content",
    "delete_media",
    "remove_account_records",
    "delete_auth_user",
  ];
  if (completedStages.some((completed) => !orderedStages.includes(completed))) {
    return { allowed: false, reason: "STAGE_STATE_UNAVAILABLE" };
  }
  const currentIndex = orderedStages.indexOf(input.stage);
  // Completed stages must be an exact prefix of the canonical sequence.
  // The current stage may already be the final item to support an idempotent retry,
  // but no later stage may be recorded as complete before this stage.
  const isOrderedPrefix = completedStages.every((completed, index) => completed === orderedStages[index]);
  if (!isOrderedPrefix || completedStages.length > currentIndex + 1 ||
      (completedStages.length === currentIndex + 1 && completedStages[currentIndex] !== input.stage)) {
    return { allowed: false, reason: "STAGE_ORDER_INVALID" };
  }
  if (completedStages.length < currentIndex) {
    return { allowed: false, reason: "STAGE_DEPENDENCIES_INCOMPLETE" };
  }
  // The first stage only disables access and hides the member immediately.
  // Legal holds constrain data destruction, never the access-shutdown action.
  if (input.stage !== "hide_and_restrict") {
    if (input.activeLegalHold !== true && input.activeLegalHold !== false) {
      return { allowed: false, reason: "HOLD_STATE_UNAVAILABLE" };
    }
    if (input.activeLegalHold === true) {
      if (input.legalHoldCoversStage === true) {
        return { allowed: false, reason: "LEGAL_HOLD_ACTIVE" };
      }
      if (input.legalHoldCoversStage !== false) {
        return { allowed: false, reason: "HOLD_SCOPE_UNAVAILABLE" };
      }
    }
  }
  if (input.stage === "delete_auth_user" && input.dependenciesComplete !== true) {
    return { allowed: false, reason: "DEPENDENCIES_INCOMPLETE" };
  }
  return { allowed: true, idempotent: true, authDeletionLast: true };
}
