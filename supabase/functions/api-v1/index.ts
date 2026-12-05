import { createSupabaseContext } from "npm:@supabase/server@1.10.0";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";
import { corsHeaders as supabaseCorsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";

import {
  buildCorsHeaders,
  errorResponse,
  extractApiPath,
  getAllowedOrigins,
  getRequestId,
  successResponse,
} from "../_shared/http.ts";

type UserScopedSupabase = SupabaseClient<
  any,
  "public",
  "public",
  any,
  any
>;

type AccountRow = {
  account_status: string;
  created_at: string;
};

type MembershipCodeRow = {
  code: string;
};

const allowedOrigins = getAllowedOrigins(Deno.env.get("APP_ALLOWED_ORIGINS"));

function unavailable(requestId: string, cors: Headers | null): Response {
  return errorResponse(
    503,
    "ACCOUNT_DATA_UNAVAILABLE",
    "The account data is temporarily unavailable.",
    requestId,
    cors,
  );
}

async function loadAccount(supabase: UserScopedSupabase, accountId: string) {
  const { data, error } = await supabase
    .from("user_accounts")
    .select("account_status, created_at")
    .eq("id", accountId)
    .maybeSingle();

  if (error) return { row: null, failed: true as const };
  return { row: data as AccountRow | null, failed: false as const };
}

async function loadMembershipCode(
  supabase: UserScopedSupabase,
  accountId: string,
) {
  const { data, error } = await supabase
    .from("membership_codes")
    .select("code")
    .eq("account_id", accountId)
    .eq("code_status", "active")
    .maybeSingle();

  if (error) return { row: null, failed: true as const };
  return { row: data as MembershipCodeRow | null, failed: false as const };
}

Deno.serve(async (request: Request): Promise<Response> => {
  const requestId = getRequestId();
  const cors = buildCorsHeaders(request, allowedOrigins, supabaseCorsHeaders);

  if (cors === null) {
    return errorResponse(
      403,
      "ORIGIN_NOT_ALLOWED",
      "This origin is not allowed.",
      requestId,
      null,
    );
  }

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: cors,
    });
  }

  if (request.method !== "GET") {
    const response = errorResponse(
      405,
      "METHOD_NOT_ALLOWED",
      "This method is not supported for this endpoint.",
      requestId,
      cors,
    );
    response.headers.set("Allow", "GET, OPTIONS");
    return response;
  }

  const route = extractApiPath(new URL(request.url).pathname);
  if (route !== "/me" && route !== "/me/membership-code") {
    return errorResponse(
      404,
      "NOT_FOUND",
      "The requested endpoint was not found.",
      requestId,
      cors,
    );
  }

  const { data: context, error: authError } = await createSupabaseContext(
    request,
    { auth: "user" },
  );

  if (authError || !context) {
    console.error("api-v1 auth context rejected", {
      code: authError?.code ?? "NO_CONTEXT",
      message: authError?.message ?? "Authenticated context was not created.",
      status: authError?.status ?? 401,
    });
    return errorResponse(
      401,
      "UNAUTHENTICATED",
      "A valid signed-in session is required.",
      requestId,
      cors,
    );
  }

  // The Auth JWT subject is the authoritative, immutable account UUID.
  // Never derive authorization from an email, display name, user metadata or membership code.
  const accountId = typeof context.jwtClaims?.sub === "string"
    ? context.jwtClaims.sub
    : null;

  if (!accountId) {
    console.error("api-v1 JWT subject missing", {
      claimKeys: Object.keys(context.jwtClaims ?? {}),
    });
    return errorResponse(
      401,
      "UNAUTHENTICATED",
      "A valid signed-in session is required.",
      requestId,
      cors,
    );
  }

  if (route === "/me/membership-code") {
    const membership = await loadMembershipCode(context.supabase, accountId);

    if (membership.failed) return unavailable(requestId, cors);
    if (!membership.row) {
      return errorResponse(
        404,
        "ACCOUNT_NOT_FOUND",
        "The account could not be found.",
        requestId,
        cors,
      );
    }

    return successResponse(
      { membership_code: membership.row.code },
      requestId,
      cors,
    );
  }

  const [account, membership] = await Promise.all([
    loadAccount(context.supabase, accountId),
    loadMembershipCode(context.supabase, accountId),
  ]);

  if (account.failed || membership.failed) return unavailable(requestId, cors);
  if (!account.row) {
    return errorResponse(
      404,
      "ACCOUNT_NOT_FOUND",
      "The account could not be found.",
      requestId,
      cors,
    );
  }
  if (!membership.row) return unavailable(requestId, cors);

  return successResponse(
    {
      account: {
        status: account.row.account_status,
        created_at: account.row.created_at,
      },
      membership_code: membership.row.code,
    },
    requestId,
    cors,
  );
});
