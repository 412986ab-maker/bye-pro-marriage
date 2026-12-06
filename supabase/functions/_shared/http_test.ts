import {
  buildCorsHeaders,
  buildCorsRejectionHeaders,
  extractApiPath,
  getAllowedOrigins,
} from "./http.ts";

const sdkCorsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.test("extractApiPath maps only the versioned function prefix", () => {
  if (extractApiPath("/functions/v1/api-v1/me") !== "/me") {
    throw new Error("Expected /me route");
  }
  if (extractApiPath("/api-v1/me/membership-code") !== "/me/membership-code") {
    throw new Error("Expected membership-code route");
  }
  if (extractApiPath("/functions/v1/other/me") !== null) {
    throw new Error("Unknown function prefix must not match");
  }
  if (extractApiPath("/functions/v1/api-v1/../owner") !== null) {
    throw new Error("Path traversal must be rejected");
  }
  if (extractApiPath("/untrusted/api-v1/me") !== null) {
    throw new Error("Embedded route markers must not be accepted");
  }
  if (extractApiPath("/api-v1/%2e%2e/owner") !== null) {
    throw new Error("Encoded path traversal must be rejected");
  }
});

Deno.test("browser CORS allows only exact configured origins", () => {
  const allowed = getAllowedOrigins("https://marriage.example,https://www.marriage.example");
  const request = new Request("https://edge.example/functions/v1/api-v1/me", {
    headers: { Origin: "https://marriage.example" },
  });

  const headers = buildCorsHeaders(request, allowed, sdkCorsHeaders);
  if (headers?.get("Access-Control-Allow-Origin") !== "https://marriage.example") {
    throw new Error("Expected exact allowlisted origin");
  }
  if (headers?.get("Access-Control-Allow-Origin") === "*") {
    throw new Error("Wildcard origins must never be returned");
  }
});

Deno.test("CORS advertises only methods implemented by the account and block APIs", () => {
  const allowed = getAllowedOrigins("https://marriage.example");
  const request = new Request("https://edge.example/functions/v1/api-v1/me/profile", {
    headers: { Origin: "https://marriage.example" },
  });
  const headers = buildCorsHeaders(request, allowed, sdkCorsHeaders);
  if (headers?.get("Access-Control-Allow-Methods") !== "GET, POST, PUT, DELETE, OPTIONS") {
    throw new Error("Expected GET, POST, PUT, DELETE and preflight methods only");
  }
});

Deno.test("browser CORS rejects unconfigured origins", () => {
  const allowed = getAllowedOrigins("https://marriage.example");
  const request = new Request("https://edge.example/functions/v1/api-v1/me", {
    headers: { Origin: "https://attacker.example" },
  });

  if (buildCorsHeaders(request, allowed, sdkCorsHeaders) !== null) {
    throw new Error("Unconfigured origin must be rejected");
  }
});

Deno.test("CORS rejection uses a non-wildcard, non-real origin", () => {
  const headers = buildCorsRejectionHeaders();
  if (headers.get("Access-Control-Allow-Origin") !== "https://cors-denied.invalid") {
    throw new Error("Rejected origins must receive the fixed deny origin");
  }
  if (headers.get("Access-Control-Allow-Origin") === "*") {
    throw new Error("Rejected origins must never receive wildcard CORS");
  }
  if (headers.get("Vary") !== "Origin") {
    throw new Error("CORS denial must vary by request origin");
  }
});

Deno.test("native clients without Origin remain eligible for bearer authentication", () => {
  const allowed = getAllowedOrigins("https://marriage.example");
  const request = new Request("https://edge.example/functions/v1/api-v1/me");

  const headers = buildCorsHeaders(request, allowed, sdkCorsHeaders);
  if (headers === null) throw new Error("Origin-less client must not be blocked by CORS");
  if (headers.has("Access-Control-Allow-Origin")) {
    throw new Error("Do not emit a wildcard or synthetic origin");
  }
});
