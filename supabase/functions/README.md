# Supabase Edge Functions

## API v1

The first versioned function is `api-v1`. It exposes these authenticated routes:

- `GET /functions/v1/api-v1/me`
- `GET /functions/v1/api-v1/me/membership-code`\n- `GET /functions/v1/api-v1/me/profile`\n- `PUT /functions/v1/api-v1/me/profile`

Both endpoints require a valid Supabase Auth user access token. The handler verifies the token with `supabase.auth.getUser(accessToken)`, then creates a per-request Supabase JS client that forwards that exact token to Postgres. Existing PostgreSQL RLS policies apply to every query.

The function does not create a service-role/admin client, does not accept caller-supplied account IDs, and does not expose the private owner registry or owner profile. It uses `SUPABASE_PUBLISHABLE_KEY` or `SUPABASE_ANON_KEY` only as the project API key; authorization comes from the caller's validated access token.

The profile route returns only the current member's own allowlisted fields. Updates reject unknown fields and cannot alter publication, verification, moderation or account state. Profile visibility is not publication permission; drafts remain excluded from discovery. Unsupported endpoints return `404` and unsupported methods return `405`. Search, marriage requests, messaging and owner-console routes remain unimplemented.

## Local development

1. Copy `supabase/functions/.env.example` to `supabase/functions/.env.local`.
2. Set `APP_ALLOWED_ORIGINS` to the exact website origins for the current environment.
3. Start the local Supabase stack.
4. Serve the function using the local environment file:

```bash
supabase start
supabase functions serve api-v1 --env-file supabase/functions/.env.local
```

The function is available at `http://127.0.0.1:54321/functions/v1/api-v1`.

A signed-in browser or native client must pass the user's actual Supabase Auth access token in the Authorization bearer header. An anonymous/publishable API key alone is not a user session.

## CORS and deployment

The function checks browser origins against the exact `APP_ALLOWED_ORIGINS` allowlist before authentication or database access. An origin not on the list receives `403 ORIGIN_NOT_ALLOWED` with no account data. Native clients without an Origin header still require a valid bearer token.

CORS is not an authorization boundary. The local Supabase Kong gateway may append its default `Access-Control-Allow-Origin: *` header to responses, including a function-level 403. This does not expose account data because the handler has already rejected the request. The integration test therefore asserts the 403 error envelope and absence of a data field; it does not assert the gateway's final CORS header. JWT validation and PostgreSQL RLS remain mandatory.

CI also runs `supabase/functions/api-v1/integration_test.sh` after the clean database reset and pgTAP suite. It creates a disposable, email-confirmed local Auth user, signs in through the public Auth flow, and exercises account and profile reads/updates, allowlist and validation failures, unsupported routes/methods and rejected CORS origins.

There is no hosted Supabase project connected yet. Before deploying, configure the production website origin in the Edge Function environment and verify the hosted Auth issuer, allowed redirects, JWT validation, rate limits and RLS policies. Committing the function source does not mean it is deployed.
