import {
  createClient,
  type SupabaseClient,
} from "npm:@supabase/supabase-js@2.120.0";
import { corsHeaders as supabaseCorsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";

import {
  buildCorsHeaders,
  buildCorsRejectionHeaders,
  errorResponse,
  getAllowedOrigins,
  getRequestId,
  successResponse,
} from "../_shared/http.ts";
import { evaluateOwnerAccess } from "../_shared/owner_control.ts";

type Supabase = SupabaseClient<any, "public", "public", any, any>;
type AuditOutcome = "allowed" | "denied";
type AuditReason =
  | "ACCESS_GRANTED"
  | "AUTHENTICATION_REQUIRED"
  | "AUTHENTICATION_INVALID"
  | "AUTH_SERVICE_UNAVAILABLE"
  | "CLAIMS_UNAVAILABLE"
  | "TOKEN_SUBJECT_MISMATCH"
  | "OWNER_NOT_PROVISIONED"
  | "SUBJECT_MISMATCH"
  | "MFA_REQUIRED"
  | "ACCOUNT_NOT_ACTIVE"
  | "OWNER_REGISTRY_UNAVAILABLE"
  | "ACCOUNT_STATE_UNAVAILABLE"
  | "AUDIT_WRITE_FAILED";

const allowedOrigins = getAllowedOrigins(Deno.env.get("APP_ALLOWED_ORIGINS"));

function getBearerToken(request: Request): string | null {
  const authorization = request.headers.get("Authorization");
  if (!authorization) return null;
  const match = authorization.match(/^Bearer\s+([^\s]+)$/i);
  return match?.[1] ?? null;
}

function createAuthClient(accessToken: string): Supabase | null {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ??
    Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !key) return null;

  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

function createServiceClient(): Supabase | null {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return null;

  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
}

async function audit(
  service: Supabase,
  requestId: string,
  actorAccountId: string | null,
  outcome: AuditOutcome,
  reasonCode: AuditReason,
): Promise<boolean> {
  const { error } = await service.from("platform_owner_audit_events").insert({
    request_id: requestId,
    actor_account_id: actorAccountId,
    action: "owner_access_check",
    outcome,
    reason_code: reasonCode,
  });
  if (error) {
    console.error("owner-control audit persistence failed", {
      request_id: requestId,
      code: error.code ?? "AUDIT_WRITE_FAILED",
    });
    return false;
  }
  return true;
}

function denied(
  status: number,
  code: string,
  message: string,
  requestId: string,
  cors: Headers,
): Response {
  return errorResponse(status, code, message, requestId, cors);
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
  cors.set("Access-Control-Allow-Methods", "GET, OPTIONS");

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: cors });
  }

  const pathname = new URL(request.url).pathname;
  if (
    pathname !== "/functions/v1/owner-control/overview" &&
    pathname !== "/owner-control/overview"
  ) {
    return denied(404, "NOT_FOUND", "The requested endpoint was not found.", requestId, cors);
  }
  if (request.method !== "GET") {
    const response = denied(
      405,
      "METHOD_NOT_ALLOWED",
      "This method is not supported for this endpoint.",
      requestId,
      cors,
    );
    response.headers.set("Allow", "GET, OPTIONS");
    return response;
  }

  const service = createServiceClient();
  if (!service) {
    return denied(
      503,
      "SERVICE_CONFIGURATION_ERROR",
      "The owner service is temporarily unavailable.",
      requestId,
      cors,
    );
  }

  const accessToken = getBearerToken(request);
  if (!accessToken) {
    const recorded = await audit(
      service,
      requestId,
      null,
      "denied",
      "AUTHENTICATION_REQUIRED",
    );
    if (!recorded) {
      return denied(503, "AUDIT_UNAVAILABLE", "The owner service is temporarily unavailable.", requestId, cors);
    }
    return denied(401, "UNAUTHENTICATED", "A valid signed-in session is required.", requestId, cors);
  }

  const auth = createAuthClient(accessToken);
  if (!auth) {
    const recorded = await audit(
      service,
      requestId,
      null,
      "denied",
      "AUTH_SERVICE_UNAVAILABLE",
    );
    if (!recorded) {
      return denied(503, "AUDIT_UNAVAILABLE", "The owner service is temporarily unavailable.", requestId, cors);
    }
    return denied(503, "AUTH_SERVICE_UNAVAILABLE", "The owner service is temporarily unavailable.", requestId, cors);
  }

  const { data: userData, error: userError } = await auth.auth.getUser(accessToken);
  if (userError || !userData.user) {
    const reason: AuditReason = (userError?.status ?? 401) >= 500
      ? "AUTH_SERVICE_UNAVAILABLE"
      : "AUTHENTICATION_INVALID";
    const recorded = await audit(service, requestId, null, "denied", reason);
    if (!recorded) {
      return denied(503, "AUDIT_UNAVAILABLE", "The owner service is temporarily unavailable.", requestId, cors);
    }
    const status = reason === "AUTH_SERVICE_UNAVAILABLE" ? 503 : 401;
    return denied(status, reason, "A valid signed-in session is required.", requestId, cors);
  }

  const actorAccountId = userData.user.id;
  const { data: claimsData, error: claimsError } = await auth.auth.getClaims(accessToken);
  if (claimsError || !claimsData?.claims) {
    const recorded = await audit(
      service,
      requestId,
      actorAccountId,
      "denied",
      "CLAIMS_UNAVAILABLE",
    );
    if (!recorded) {
      return denied(503, "AUDIT_UNAVAILABLE", "The owner service is temporarily unavailable.", requestId, cors);
    }
    return denied(503, "CLAIMS_UNAVAILABLE", "The owner session could not be verified.", requestId, cors);
  }

  const claims = claimsData.claims as Record<string, unknown>;
  if (claims.sub !== actorAccountId) {
    const recorded = await audit(
      service,
      requestId,
      actorAccountId,
      "denied",
      "TOKEN_SUBJECT_MISMATCH",
    );
    if (!recorded) {
      return denied(503, "AUDIT_UNAVAILABLE", "The owner service is temporarily unavailable.", requestId, cors);
    }
    return denied(401, "UNAUTHENTICATED", "A valid signed-in session is required.", requestId, cors);
  }

  const { data: ownerRow, error: ownerError } = await service
    .from("platform_owner_registry")
    .select("account_id")
    .eq("owner_slot", true)
    .maybeSingle();

  if (ownerError) {
    const recorded = await audit(
      service,
      requestId,
      actorAccountId,
      "denied",
      "OWNER_REGISTRY_UNAVAILABLE",
    );
    if (!recorded) {
      return denied(503, "AUDIT_UNAVAILABLE", "The owner service is temporarily unavailable.", requestId, cors);
    }
    return denied(503, "OWNER_REGISTRY_UNAVAILABLE", "The owner service is temporarily unavailable.", requestId, cors);
  }

  const registryAccountId = (ownerRow?.account_id as string | undefined) ?? null;
  let accountStatus: string | null = null;

  if (registryAccountId && registryAccountId === actorAccountId) {
    const { data: accountRow, error: accountError } = await service
      .from("user_accounts")
      .select("account_status")
      .eq("id", actorAccountId)
      .maybeSingle();

    if (accountError) {
      const recorded = await audit(
        service,
        requestId,
        actorAccountId,
        "denied",
        "ACCOUNT_STATE_UNAVAILABLE",
      );
      if (!recorded) {
        return denied(503, "AUDIT_UNAVAILABLE", "The owner service is temporarily unavailable.", requestId, cors);
      }
      return denied(503, "ACCOUNT_STATE_UNAVAILABLE", "The owner service is temporarily unavailable.", requestId, cors);
    }

    accountStatus = (accountRow?.account_status as string | undefined) ?? null;
  }

  const decision = evaluateOwnerAccess({
    authUserVerified: true,
    claims: { sub: claims.sub, aal: claims.aal },
    registryAccountId,
    accountStatus,
  });

  if (!decision.allowed) {
    const reason = decision.reason as AuditReason;
    const recorded = await audit(service, requestId, actorAccountId, "denied", reason);
    if (!recorded) {
      return denied(503, "AUDIT_UNAVAILABLE", "The owner service is temporarily unavailable.", requestId, cors);
    }

    const code = decision.reason === "MFA_REQUIRED"
      ? "MFA_REQUIRED"
      : "OWNER_ACCESS_DENIED";
    const message = decision.reason === "MFA_REQUIRED"
      ? "Complete the required multi-factor authentication before continuing."
      : "This account is not authorized to access the owner control plane.";
    return denied(403, code, message, requestId, cors);
  }

  const recorded = await audit(
    service,
    requestId,
    actorAccountId,
    "allowed",
    "ACCESS_GRANTED",
  );
  if (!recorded) {
    return denied(503, "AUDIT_UNAVAILABLE", "The owner service is temporarily unavailable.", requestId, cors);
  }

  return successResponse({
    owner: {
      account_status: "active",
      assurance_level: "aal2",
    },
    control_plane: {
      access: "read_only_foundation",
      external_ai_integrations: "disconnected",
      internal_ai_runtime: "not_implemented",
    },
  }, requestId, cors);
});
