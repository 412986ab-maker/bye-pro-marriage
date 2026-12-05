import {
  createClient,
  type SupabaseClient,
} from "npm:@supabase/supabase-js@2.120.0";
import { corsHeaders as supabaseCorsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";

import {
  buildCorsHeaders,
  buildCorsRejectionHeaders,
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

function getBearerToken(request: Request): string | null {
  const authorization = request.headers.get("Authorization");
  if (!authorization) return null;

  const match = authorization.match(/^Bearer\s+([^\s]+)$/i);
  return match?.[1] ?? null;
}

function createUserScopedClient(
  accessToken: string,
): UserScopedSupabase | null {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableKey =
    Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ??
    Deno.env.get("SUPABASE_ANON_KEY");

  if (!supabaseUrl || !publishableKey) return null;

  return createClient(supabaseUrl, publishableKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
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
      buildCorsRejectionHeaders(),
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

  const accessToken = getBearerToken(request);
  if (!accessToken) {
    return errorResponse(
      401,
      "UNAUTHENTICATED",
      "A valid signed-in session is required.",
      requestId,
      cors,
    );
  }

  const supabase = createUserScopedClient(accessToken);
  if (!supabase) {
    console.error("api-v1 Supabase environment is incomplete", {
      hasUrl: Boolean(Deno.env.get("SUPABASE_URL")),
      hasPublishableKey: Boolean(
        Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ??
          Deno.env.get("SUPABASE_ANON_KEY")
      ),
    });
    return errorResponse(
      503,
      "SERVICE_CONFIGURATION_ERROR",
      "The account service is temporarily unavailable.",
      requestId,
      cors,
    );
  }

  // Ask Supabase Auth to validate the supplied access token with the Auth service.
  // The same token remains attached to every Postgres request, so database RLS
  // scopes reads to this user. Never use email or client-provided account IDs.
  const { data: authData, error: authError } = await supabase.auth.getUser(
    accessToken,
  );

  if (authError || !authData.user) {
    const status = authError?.status ?? 401;
    console.error("api-v1 access token validation failed", {
      code: authError?.code ?? "NO_AUTH_USER",
      status,
    });

    if (status >= 500) return unavailable(requestId, cors);

    return errorResponse(
      401,
      "UNAUTHENTICATED",
      "A valid signed-in session is required.",
      requestId,
      cors,
    );
  }

  const accountId = authData.user.id;

  if (route === "/me/membership-code") {
    const membership = await loadMembershipCode(supabase, accountId);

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
    loadAccount(supabase, accountId),
    loadMembershipCode(supabase, accountId),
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
