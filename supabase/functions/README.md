# Supabase Edge Functions

## API v1

The deployed Preview version of `api-v1` is version 2 and keeps `verify_jwt=true`. It exposes these authenticated routes:

- `GET /functions/v1/api-v1/me`
- `GET /functions/v1/api-v1/me/membership-code`
- `GET /functions/v1/api-v1/me/profile`
- `PUT /functions/v1/api-v1/me/profile`
- `GET /functions/v1/api-v1/me/blocks`
- `POST /functions/v1/api-v1/me/blocks`
- `DELETE /functions/v1/api-v1/me/blocks/{membership_code}`

The handler verifies the bearer token with `supabase.auth.getUser(accessToken)`, then creates a per-request Supabase JS client that forwards that exact token to Postgres. Existing PostgreSQL RLS policies apply to every query.

The function does not create a service-role/admin client, does not accept caller-supplied account IDs for self-scoped account/profile operations, and does not expose the private owner registry or owner profile. It uses `SUPABASE_PUBLISHABLE_KEY` or `SUPABASE_ANON_KEY` only as the project API key; authorization comes from the caller's validated access token.

The profile route returns only the current member's own allowlisted fields. Updates reject unknown fields and cannot alter publication, verification, moderation or account state. Block operations use guarded RPCs: the raw `member_blocks` table is not directly granted to client roles, and list responses expose only the target's membership code and block time, not account UUIDs. Unsupported endpoints return `404` and unsupported methods return `405`.

The API does not implement discovery, marriage requests, messaging, cross-member photo delivery or owner-console routes. Presence of account/profile/block routes does not mean those broader marriage workflows are implemented.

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

CORS is not an authorization boundary. JWT validation and PostgreSQL RLS remain mandatory.

The `api-v1` function is deployed to the dedicated Supabase Preview project only. Its production deployment is not authorized or implied. Authenticated Preview integration still requires a dedicated test identity/session; do not use real member accounts for test operations.
