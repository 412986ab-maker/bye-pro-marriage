import {
  createClient,
  type SupabaseClient,
} from "npm:@supabase/supabase-js@2.120.0";
import { corsHeaders as supabaseCorsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";

import { resolveAccountCapabilities } from "../_shared/account_capabilities.ts";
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
  country_code: string | null;
  city_name: string | null;
  profile_status: string;
  visibility: string;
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
    .select("display_name, country_code, city_name, profile_status, visibility, updated_at")
    .eq("account_id", accountId).maybeSingle();
  if (error) return { row: null, failed: true as const };
  return { row: data as ProfileRow | null, failed: false as const };
}

function profileDto(row: ProfileRow) {
  return {
    display_name: row.display_name,
    country_code: row.country_code,
    city_name: row.city_name,
    profile_status: row.profile_status,
    visibility: row.visibility,
    updated_at: row.updated_at,
  };
}

function validateProfilePayload(value: unknown): { data?: Record<string, unknown>; error?: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { error: "INVALID_PROFILE" };
  const input = value as Record<string, unknown>;
  const allowed = new Set(["display_name", "country_code", "city_name", "visibility"]);
  if (Object.keys(input).length === 0 || Object.keys(input).some((key) => !allowed.has(key))) {
    return { error: "INVALID_PROFILE_FIELDS" };
  }

  const output: Record<string, unknown> = {};
  if ("display_name" in input) {
    if (input.display_name !== null && typeof input.display_name !== "string") return { error: "INVALID_DISPLAY_NAME" };
    const name = typeof input.display_name === "string" ? input.display_name.trim() : null;
    if (name !== null && (name.length < 1 || name.length > 100)) return { error: "INVALID_DISPLAY_NAME" };
    output.display_name = name;
  }
  if ("country_code" in input) {
    if (input.country_code !== null && (typeof input.country_code !== "string" || !/^[A-Za-z]{2}$/.test(input.country_code.trim()))) {
      return { error: "INVALID_COUNTRY_CODE" };
    }
    output.country_code = typeof input.country_code === "string" ? input.country_code.trim().toUpperCase() : null;
  }
  if ("city_name" in input) {
    if (input.city_name !== null && typeof input.city_name !== "string") return { error: "INVALID_CITY_NAME" };
    const city = typeof input.city_name === "string" ? input.city_name.trim() : null;
    if (city !== null && (city.length < 1 || city.length > 100)) return { error: "INVALID_CITY_NAME" };
    output.city_name = city;
  }
  if ("visibility" in input) {
    if (!["private", "members", "approved_connections"].includes(String(input.visibility))) {
      return { error: "INVALID_VISIBILITY" };
    }
    output.visibility = input.visibility;
  }

  return { data: output };
}

Deno.serve(async (request: Request): Promise<Response> => {
  const requestId = getRequestId();
  const cors = buildCorsHeaders(request, allowedOrigins, supabaseCorsHeaders);
  if (cors === null) {
    return errorResponse(403, "ORIGIN_NOT_ALLOWED", "This origin is not allowed.", requestId, buildCorsRejectionHeaders());
  }
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

  const route = extractApiPath(new URL(request.url).pathname);
  if (route !== "/me" && route !== "/me/membership-code" && route !== "/me/profile") {
    return errorResponse(404, "NOT_FOUND", "The requested endpoint was not found.", requestId, cors);
  }
  const isProfileRoute = route === "/me/profile";
  const methodAllowed = isProfileRoute
    ? ["GET", "PUT"].includes(request.method)
    : request.method === "GET";

  if (!methodAllowed) {
    const response = errorResponse(405, "METHOD_NOT_ALLOWED", "This method is not supported for this endpoint.", requestId, cors);
    response.headers.set("Allow", isProfileRoute ? "GET, PUT, OPTIONS" : "GET, OPTIONS");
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
    if ("city_name" in validated.data && validated.data.city_name !== null) {
      let country: unknown;
      if ("country_code" in validated.data) {
        country = validated.data.country_code;
      } else {
        const existingProfile = await loadProfile(supabase, accountId);
        if (existingProfile.failed) return unavailable(requestId, cors);
        country = existingProfile.row?.country_code;
      }
      if (!country) {
        return errorResponse(400, "COUNTRY_REQUIRED", "Choose a country before adding a city.", requestId, cors);
      }
    }
    if ("country_code" in validated.data && validated.data.country_code === null && !("city_name" in validated.data)) {
      const existingProfile = await loadProfile(supabase, accountId);
      if (existingProfile.failed) return unavailable(requestId, cors);
      if (existingProfile.row?.city_name) {
        return errorResponse(400, "CITY_MUST_BE_CLEARED", "Clear the city before removing its country.", requestId, cors);
      }
    }

    const { data, error } = await supabase.from("user_profiles")
      .update(validated.data).eq("account_id", accountId)
      .select("display_name, country_code, city_name, profile_status, visibility, updated_at")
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
