# CI Run 243 Evidence

Date: 2026-12-06
Workflow: Repository Quality Gate
Run: [47581447289](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47581447289)
Commit: `3f116847fcf8cbecff74b71bf59cbec52953fd6`
Branch: `implementation/phase-2-field-governance`

## Result

All five jobs completed successfully:

- `repository-checks`: required-file checks, Phase 2 decision validator tests and matrix validation, migration naming/non-empty checks, and committed-secret guard.
- `api-checks`: Edge Function type-check, owner authorization gate tests, HTTP routing/CORS tests, and authenticated API integration-script syntax validation.
- `web-checks`: dependency installation, type-check, and production build.
- `android-checks`: Android platform shell generation, Flutter dependency resolution, analyze, and tests. No APK packaging or artifact upload.
- `database-tests`: local Supabase startup, clean migration replay, pgTAP identity/RLS tests, and authenticated Edge Function integration test.

## Scope and limitations

This run validates the exact commit above in GitHub Actions. It does not establish Production parity, modify hosted Supabase, close any open Phase 2 decision, or authorize member-data collection or feature activation. No APK, PR, merge, or deployment was performed.

The owner authorization helper is tested as a pure decision function only. It is not connected to an owner API, trusted registry lookup, MFA enrollment flow, audit persistence, or owner console.
