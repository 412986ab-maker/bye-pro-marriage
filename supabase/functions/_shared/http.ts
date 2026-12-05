export type JsonRecord = Record<string, unknown>;

export function getRequestId(): string {
  return crypto.randomUUID();
}

export function getAllowedOrigins(rawValue: string | undefined): Set<string> {
  const configured =
    rawValue === undefined
      ? "http://localhost:3000,http://127.0.0.1:3000"
      : rawValue;

  const origins = new Set<string>();

  for (const entry of configured.split(",")) {
    const value = entry.trim();
    if (!value) continue;

    try {
      const parsed = new URL(value);
      if (parsed.origin === value && (parsed.protocol === "https:" || parsed.protocol === "http:")) {
        origins.add(parsed.origin);
      }
    } catch {
      // Invalid origins are ignored. A malformed entry never broadens access.
    }
  }

  return origins;
}

export function buildCorsHeaders(
  request: Request,
  allowedOrigins: ReadonlySet<string>,
  sdkHeaders: HeadersInit,
): Headers | null {
  const headers = new Headers(sdkHeaders);
  const requestOrigin = request.headers.get("Origin");

  // Do not keep the SDK's default wildcard. Browser access is exact-origin only.
  headers.delete("Access-Control-Allow-Origin");
  headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
  headers.set(
    "Access-Control-Allow-Headers",
    "authorization, x-client-info, apikey, content-type",
  );
  headers.set("Access-Control-Max-Age", "600");
  headers.set("Vary", "Origin");

  // Native clients generally do not send Origin; they still use bearer auth.
  if (requestOrigin === null) return headers;

  if (!allowedOrigins.has(requestOrigin)) return null;

  headers.set("Access-Control-Allow-Origin", requestOrigin);
  return headers;
}

export function buildCorsRejectionHeaders(): Headers {
  const headers = new Headers();
  // This is a best-effort function-level deny origin. The local Kong gateway
  // may overwrite it with its own permissive CORS header. Security does not rely
  // on this header: the handler returns 403 before authentication or data access,
  // while JWT validation and RLS protect every allowed request.
  headers.set("Access-Control-Allow-Origin", "https://cors-denied.invalid");
  headers.set("Vary", "Origin");
  return headers;
}

export function jsonResponse(
  body: JsonRecord,
  status: number,
  requestId: string,
  cors: Headers | null,
): Response {
  const headers = cors ? new Headers(cors) : new Headers();
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  headers.set("X-Request-Id", requestId);

  return new Response(JSON.stringify(body), { status, headers });
}

export function successResponse(
  data: JsonRecord,
  requestId: string,
  cors: Headers | null,
): Response {
  return jsonResponse(
    { data, meta: { request_id: requestId } },
    200,
    requestId,
    cors,
  );
}

export function errorResponse(
  status: number,
  code: string,
  message: string,
  requestId: string,
  cors: Headers | null,
): Response {
  return jsonResponse(
    {
      error: {
        code,
        message,
        request_id: requestId,
      },
    },
    status,
    requestId,
    cors,
  );
}

export function extractApiPath(pathname: string): string | null {
  const prefixes = ["/functions/v1/api-v1", "/api-v1"];
  const prefix = prefixes.find((candidate) =>
    pathname === candidate || pathname.startsWith(candidate + "/")
  );

  if (!prefix) return null;

  const suffix = pathname.slice(prefix.length);
  if (suffix !== "" && !suffix.startsWith("/")) return null;
  if (suffix.startsWith("//")) return null;

  for (const segment of suffix.split("/")) {
    let decoded: string;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      return null;
    }

    if (
      decoded === "." ||
      decoded === ".." ||
      decoded.includes("/") ||
      decoded.includes("\\")
    ) {
      return null;
    }
  }

  return suffix.replace(/\/+$/, "") || "/";
}
