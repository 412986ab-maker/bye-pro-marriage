# Supabase Edge Functions

## API v1

The first versioned function is `api-v1`. It intentionally exposes only:

- `GET /functions/v1/api-v1/me`
- `GET /functions/v1/api-v1/me/membership-code`

Both endpoints require a valid Supabase Auth user access token. The handler verifies the token with `supabase.auth.getUser(accessToken)`, then creates a per-request Supabase JS client that forwards that exact token to Postgres. Existing PostgreSQL RLS policies apply to every query.

The function does not create a service-role/admin client, does not accept caller-supplied account IDs, and does not expose the private owner registry or owner profile. It uses `SUPABASE_PUBLISHABLE_KEY` or `SUPABASE_ANON_KEY` only as the project API key; authorization comes from the caller's validated access token.

Unsupported endpoints return `404`; unsupported methods return `405`. No registration, profile editing, search, marriage request, messaging or owner-console route is considered implemented yet.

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

Browser requests are allowed only from the exact origins in `APP_ALLOWED_ORIGINS`. An origin not on the allowlist is rejected. Native clients without an Origin header are still required to provide a valid bearer token. Do not use wildcard credentialed CORS.

CI also runs `supabase/functions/api-v1/integration_test.sh` after the clean database reset and pgTAP suite. It creates a disposable, email-confirmed local Auth user, signs in through the public Auth flow, and exercises the two member GET endpoints, unsupported routes/methods and rejected CORS origins.

There is no hosted Supabase project connected yet. Before deploying, configure the production website origin in the Edge Function environment and verify the hosted Auth issuer, allowed redirects, JWT validation, rate limits and RLS policies. Committing the function source does not mean it is deployed.
