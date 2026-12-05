# Marriage Web

Arabic-first Next.js website with cookie-backed Supabase Auth.

## Stack

- Next.js 16.5.0
- React 19.3.1
- TypeScript
- `@supabase/ssr` 0.12.7
- `@supabase/supabase-js` 2.120.0
- Centralized CSS design tokens in `app/globals.css`

## Local setup

Create a local `.env.local` from the root `.env.example` and set the local Supabase URL and publishable key.

```bash
cd apps/web
npm install
npm run dev
```

Routes:
- `/register` — email/password registration with confirmation email.
- `/login` — email/password sign-in.
- `/account` — cookie-authenticated account page; obtains the current account only from the shared Edge Function and supports a two-step email change: reauthentication OTP to the current email, then the new address with nonce and a safe callback.
- `/forgot-password` — sends a neutral password-recovery response and a time-limited reset link.
- `/reset-password` — requires a verified recovery session before accepting a new password.

The auth callback is `/auth/callback`. For local use, add this redirect to the local Supabase Auth redirect allowlist.

## Security boundary

- Browser and server clients use the publishable key only.
- Supabase sessions use secure SSR cookies managed by `proxy.ts`.
- Protected account rendering validates JWT claims before fetching the current account.
- The account page calls `api-v1/me` with the user's bearer token; it does not query user tables directly.
- No service-role/secret key is allowed in browser or mobile configuration.
- Discovery, profile editing, marriage requests, messaging and owner console are not implemented yet.
- A hosted Supabase preview project is connected: `https://ldvbrdispbcsgfccglmg.supabase.co`. The `api-v1` Edge Function is deployed with JWT verification enabled, and the `profile-photos` bucket is private. The preview project is not production. `APP_ALLOWED_ORIGINS` and the hosted Auth site/redirect allowlist still need the final Preview origin configured before end-to-end email flows can be considered verified.


## Hosted preview and database migration alignment

- The Supabase preview project's applied migration versions are mirrored by the filenames under `supabase/migrations/`; keep these version prefixes synchronized before running `supabase db push`.
- The hosted preview uses `https://ldvbrdispbcsgfccglmg.supabase.co`; do not use it as production.
- The deployed Vercel Preview is protected by team SSO. `APP_ALLOWED_ORIGINS` and the Supabase Auth site/redirect allowlist still need configuration for the final Preview origin before end-to-end email flows are verified.
