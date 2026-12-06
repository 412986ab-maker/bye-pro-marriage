import {
  createClient,
  type SupabaseClient,
} from "npm:@supabase/supabase-js@2.120.0";
import { corsHeaders as supabaseCorsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";

import { resolveAccountCapabilities } from "../_shared/account_capabilities.ts";
import { evaluateBlockCommand } from "../_shared/member_block_policy.ts";
import {
  buildCorsHeaders,
  buildCorsRejectionHeaders,
  errorResponse,
  extractApiPath,
  getAllowedOrigins,
  getRequestId,
  successResponse,
} from "../_shared/http.ts";

type UserScopedSupabase = SupabaseClient<any, "public", "public", any, any>;
type AccountRow = { account_status: string; created_at: string };
type MembershipCodeRow = { code: string };
type ProfileRow = {
  display_name: string | null;
  profile_status: string;
  updated_at: string;
};
const allowedOrigins = getAllowedOrigins(Deno.env.get("APP_ALLOWED_ORIGINS"));

function unavailable(requestId: string, cors: Headers | null): Response {
  return errorResponse(503, "ACCOUNT_DATA_UNAVAILABLE", "The account data is temporarily unavailable.", requestId, cors);
}

function getBearerToken(request: Request): string | null {
  const authorization = request.headers.get("Authorization");
  if (!authorization) return null;
  const match = authorization.match(/^Bearer\s+([^\s]+)$/i);
  return match?.[1] ?? null;
}

function createUserScopedClient(accessToken: string): UserScopedSupabase | null {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableKey = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !publishableKey) return null;

  return createClient(supabaseUrl, publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

async function loadAccount(supabase: UserScopedSupabase, accountId: string) {
  const { data, error } = await supabase.from("user_accounts")
    .select("account_status, created_at").eq("id", accountId).maybeSingle();
  if (error) return { row: null, failed: true as const };
  return { row: data as AccountRow | null, failed: false as const };
}

async function loadMembershipCode(supabase: UserScopedSupabase, accountId: string) {
  const { data, error } = await supabase.from("membership_codes")
    .select("code").eq("account_id", accountId).eq("code_status", "active").maybeSingle();
  if (error) return { row: null, failed: true as const };
  return { row: data as MembershipCodeRow | null, failed: false as const };
}

async function loadProfile(supabase: UserScopedSupabase, accountId: string) {
  const { data, error } = await supabase.from("user_profiles")
    .select("display_name, profile_status, updated_at")
    .eq("account_id", accountId).maybeSingle();
  if (error) return { row: null, failed: true as const };
  return { row: data as ProfileRow | null, failed: false as const };
}

function profileDto(row: ProfileRow) {
  return {
    display_name: row.display_name,
    profile_status: row.profile_status,
    updated_at: row.updated_at,
  };
}

function validateProfilePayload(value: unknown): { data?: Record<string, unknown>; error?: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { error: "INVALID_PROFILE" };
  const input = value as Record<string, unknown>;
  const allowed = new Set(["display_name"]);
  if (Object.keys(input).length === 0 || Object.keys(input).some((key) => !allowed.has(key))) {
    return { error: "INVALID_PROFILE_FIELDS" };
  }
  if (input.display_name !== null && typeof input.display_name !== "string") {
    return { error: "INVALID_DISPLAY_NAME" };
  }
  const name = typeof input.display_name === "string" ? input.display_name.trim() : null;
  if (name !== null && (name.length < 1 || name.length > 100)) {
    return { error: "INVALID_DISPLAY_NAME" };
  }
  return { data: { display_name: name } };
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MEMBER_CODE_PATTERN = /^MRG-(?:[0-9]{4}-[0-9]{4}|PRO-0000)$/;

function validateBlockMembershipCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  return MEMBER_CODE_PATTERN.test(code) ? code : null;
}

function validateBlockTarget(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const target = value.trim().toLowerCase();
  return UUID_PATTERN.test(target) ? target : null;
}

function validateBlockPayload(value: unknown): { targetAccountId?: string; error?: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { error: "INVALID_BLOCK" };
  const input = value as Record<string, unknown>;
  if (Object.keys(input).length !== 1 || !Object.prototype.hasOwnProperty.call(input, "target_account_id")) {
    return { error: "INVALID_BLOCK_FIELDS" };
  }
  const targetAccountId = validateBlockTarget(input.target_account_id);
  if (!targetAccountId) return { error: "INVALID_TARGET_ACCOUNT" };
  return { targetAccountId };
}

type BlockListRow = { target_membership_code: string; blocked_at: string };

async function loadOwnBlocks(supabase: UserScopedSupabase) {
  const { data, error } = await supabase.rpc("member_blocks_list");
  if (error || !Array.isArray(data)) return { rows: null, failed: true as const };
  const rows = data.filter((entry): entry is BlockListRow =>
    typeof entry === "object" &&
    entry !== null &&
    typeof entry.target_membership_code === "string" &&
    typeof entry.blocked_at === "string"
  );
  if (rows.length !== data.length) return { rows: null, failed: true as const };
  return { rows, failed: false as const };
}

function blockPolicyError(reason: string, requestId: string, cors: Headers): Response {
  if (reason === "AUTH_NOT_VERIFIED") {
    return errorResponse(403, "EMAIL_VERIFICATION_REQUIRED", "Verify your account email before managing blocks.", requestId, cors);
  }
  if (reason === "ACCOUNT_CLOSED" || reason === "INVALID_TARGET") {
    return errorResponse(403, "BLOCK_NOT_ALLOWED", "This block operation is not allowed.", requestId, cors);
  }
  return errorResponse(503, "BLOCK_POLICY_UNAVAILABLE", "The block service is temporarily unavailable.", requestId, cors);
}

Deno.serve(async (request: Request): Promise<Response> => {
  const requestId = getRequestId();
  const cors = buildCorsHeaders(request, allowedOrigins, supabaseCorsHeaders);
  if (cors === null) {
    return errorResponse(403, "ORIGIN_NOT_ALLOWED", "This origin is not allowed.", requestId, buildCorsRejectionHeaders());
  }
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

  const route = extractApiPath(new URL(request.url).pathname);
  const isProfileRoute = route === "/me/profile";
  const isBlocksListRoute = route === "/me/blocks";
  const isBlockMemberRoute = typeof route === "string" &&
    route.startsWith("/me/blocks/") &&
    route.split("/").length === 4;
  const isBlocksRoute = isBlocksListRoute || isBlockMemberRoute;

  if (
    route !== "/me" &&
    route !== "/me/membership-code" &&
    route !== "/me/profile" &&
    !isBlocksRoute
  ) {
    return errorResponse(404, "NOT_FOUND", "The requested endpoint was not found.", requestId, cors);
  }

  const methodAllowed = isProfileRoute
    ? ["GET", "PUT"].includes(request.method)
    : isBlocksListRoute
    ? ["GET", "POST"].includes(request.method)
    : isBlockMemberRoute
    ? request.method === "DELETE"
    : request.method === "GET";

  if (!methodAllowed) {
    const response = errorResponse(405, "METHOD_NOT_ALLOWED", "This method is not supported for this endpoint.", requestId, cors);
    const allowed = isProfileRoute
      ? "GET, PUT, OPTIONS"
      : isBlocksListRoute
      ? "GET, POST, OPTIONS"
      : isBlockMemberRoute
      ? "DELETE, OPTIONS"
      : "GET, OPTIONS";
    response.headers.set("Allow", allowed);
    return response;
  }

  const accessToken = getBearerToken(request);
  if (!accessToken) {
    return errorResponse(401, "UNAUTHENTICATED", "A valid signed-in session is required.", requestId, cors);
  }

  const supabase = createUserScopedClient(accessToken);
  if (!supabase) {
    console.error("api-v1 Supabase environment is incomplete", {
      hasUrl: Boolean(Deno.env.get("SUPABASE_URL")),
      hasPublishableKey: Boolean(Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY")),
    });
    return errorResponse(503, "SERVICE_CONFIGURATION_ERROR", "The account service is temporarily unavailable.", requestId, cors);
  }

  const { data: authData, error: authError } = await supabase.auth.getUser(accessToken);
  if (authError || !authData.user) {
    const status = authError?.status ?? 401;
    console.error("api-v1 access token validation failed", { code: authError?.code ?? "NO_AUTH_USER", status });
    if (status >= 500) return unavailable(requestId, cors);
    return errorResponse(401, "UNAUTHENTICATED", "A valid signed-in session is required.", requestId, cors);
  }

  const accountId = authData.user.id;

  const account = await loadAccount(supabase, accountId);
  if (account.failed) return unavailable(requestId, cors);
  if (!account.row) {
    return errorResponse(404, "ACCOUNT_NOT_FOUND", "The account could not be found.", requestId, cors);
  }
  const capabilities = resolveAccountCapabilities(account.row.account_status);
  if (!capabilities.canReadOwnAccount) {
    return errorResponse(403, "ACCOUNT_ACCESS_DISABLED", "This account cannot access member features.", requestId, cors);
  }
  if (isBlocksRoute && !capabilities.canManageOwnBlocks) {
    return errorResponse(403, "BLOCK_MANAGEMENT_NOT_ALLOWED", "This account cannot manage block settings.", requestId, cors);
  }

  if (isBlocksRoute) {
    if (isBlocksListRoute && request.method === "GET") {
      const blocks = await loadOwnBlocks(supabase);
      if (blocks.failed) {
        return errorResponse(503, "BLOCK_DATA_UNAVAILABLE", "The block list is temporarily unavailable.", requestId, cors);
      }
      return successResponse({ blocks: blocks.rows ?? [] }, requestId, cors);
    }

    let targetAccountId: string | null = null;
    let targetMembershipCode: string | null = null;
    if (request.method === "POST") {
      let payload: unknown;
      try {
        payload = await request.json();
      } catch {
        return errorResponse(400, "INVALID_JSON", "A valid JSON body is required.", requestId, cors);
      }
      const validated = validateBlockPayload(payload);
      if (!validated.targetAccountId) {
        return errorResponse(400, validated.error ?? "INVALID_BLOCK", "A valid target account is required.", requestId, cors);
      }
      targetAccountId = validated.targetAccountId;
      if (targetAccountId === accountId.toLowerCase()) {
        return errorResponse(400, "INVALID_TARGET_ACCOUNT", "You cannot block your own account.", requestId, cors);
      }
    } else {
      const targetSegment = route!.slice("/me/blocks/".length);
      targetMembershipCode = validateBlockMembershipCode(targetSegment);
      if (!targetMembershipCode) {
        return errorResponse(400, "INVALID_TARGET_MEMBERSHIP_CODE", "A valid member code is required.", requestId, cors);
      }
    }

    const action = request.method === "POST" ? "block" : "unblock";
    const decision = evaluateBlockCommand({
      actorId: accountId,
      targetId: targetAccountId ?? targetMembershipCode,
      action,
      authUserVerified: Boolean(authData.user.email_confirmed_at),
      actorAccountStatus: account.row.account_status,
      actorHasOutgoingBlock: action === "block" ? false : true,
      existingBlock: action === "unblock"
        ? { blockerId: accountId, blockedId: targetMembershipCode! }
        : null,
      policyAvailable: true,
    });
    if (!decision.allowed) return blockPolicyError(decision.reason, requestId, cors);

    if (action === "block") {
      const { data, error } = await supabase.rpc("member_block_create", {
        p_target_account_id: targetAccountId,
      });
      if (error) {
        console.error("api-v1 block RPC failed", { code: error.code ?? "BLOCK_CREATE_FAILED" });
        return errorResponse(503, "BLOCK_DATA_UNAVAILABLE", "The block service is temporarily unavailable.", requestId, cors);
      }
      if (
        !data || typeof data !== "object" ||
        typeof data.blocked_by_you !== "boolean" ||
        typeof data.changed !== "boolean"
      ) {
        return errorResponse(503, "BLOCK_DATA_UNAVAILABLE", "The block service is temporarily unavailable.", requestId, cors);
      }
      if (!data.blocked_by_you) {
        return errorResponse(404, "MEMBER_NOT_AVAILABLE", "This member is not available.", requestId, cors);
      }
      return successResponse({ blocked_by_you: data.blocked_by_you, changed: data.changed }, requestId, cors);
    }

    const { data: changed, error } = await supabase.rpc("member_block_remove", {
      p_target_membership_code: targetMembershipCode,
    });
    if (error || typeof changed !== "boolean") {
      console.error("api-v1 block removal RPC failed", { code: error?.code ?? "BLOCK_REMOVE_FAILED" });
      return errorResponse(503, "BLOCK_DATA_UNAVAILABLE", "The block service is temporarily unavailable.", requestId, cors);
    }
    return successResponse({ blocked_by_you: false, changed }, requestId, cors);
  }

  if (route === "/me/profile") {
    if (request.method === "GET") {
      if (!capabilities.canReadOwnProfile) {
        return errorResponse(403, "PROFILE_ACCESS_DISABLED", "This profile is not available to this account.", requestId, cors);
      }
      const profile = await loadProfile(supabase, accountId);
      if (profile.failed) return unavailable(requestId, cors);
      if (!profile.row) return errorResponse(404, "PROFILE_NOT_FOUND", "The profile could not be found.", requestId, cors);
      return successResponse({ profile: profileDto(profile.row) }, requestId, cors);
    }

    if (!capabilities.canUpdateOwnProfile) {
      return errorResponse(403, "PROFILE_UPDATE_NOT_ALLOWED", "This account cannot update its profile right now.", requestId, cors);
    }

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return errorResponse(400, "INVALID_JSON", "A valid JSON body is required.", requestId, cors);
    }
    const validated = validateProfilePayload(payload);
    if (!validated.data) {
      return errorResponse(400, validated.error ?? "INVALID_PROFILE", "One or more profile fields are invalid.", requestId, cors);
    }
    const { data, error } = await supabase.from("user_profiles")
      .update(validated.data).eq("account_id", accountId)
      .select("display_name, profile_status, updated_at")
      .maybeSingle();
    if (error) {
      console.error("api-v1 profile update failed", { code: error.code ?? "PROFILE_UPDATE_FAILED" });
      return errorResponse(400, "PROFILE_UPDATE_REJECTED", "The profile changes could not be saved.", requestId, cors);
    }
    if (!data) return errorResponse(404, "PROFILE_NOT_FOUND", "The profile could not be found.", requestId, cors);
    return successResponse({ profile: profileDto(data as ProfileRow) }, requestId, cors);
  }

  if (route === "/me/membership-code") {
    const membership = await loadMembershipCode(supabase, accountId);
    if (membership.failed) return unavailable(requestId, cors);
    if (!membership.row) return errorResponse(404, "ACCOUNT_NOT_FOUND", "The account could not be found.", requestId, cors);
    return successResponse({ membership_code: membership.row.code }, requestId, cors);
  }

  const membership = await loadMembershipCode(supabase, accountId);
  if (membership.failed) return unavailable(requestId, cors);
  if (!membership.row) return unavailable(requestId, cors);

  return successResponse({
    account: { status: account.row.account_status, created_at: account.row.created_at },
    membership_code: membership.row.code,
  }, requestId, cors);
});
