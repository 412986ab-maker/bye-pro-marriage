# PROJECT DECISION ALIGNMENT — AUTHORITATIVE ADDENDUM

Status: binding product and engineering constraints  
Last aligned: 2026-12-08  
Repository: `412986ab-maker/bye-pro-marriage`

This document supplements the existing project plan, decision log, architecture, security, privacy and design documents. It does not silently replace earlier decisions. Where a conflict is found, stop the affected implementation and record the conflict for owner resolution.

## 1. Official project source

- This repository is the official source of truth for BYE PRO MARRIAGE / **ميثاق للزواج**.
- Continue the existing implementation and preserve its history. Do not create a replacement repository or rebuild existing foundations from scratch.
- The current implementation work is on `implementation/phase-1-foundation`; PR #1 is a draft and is not approved for merge or production.
- Keep new work isolated in focused branches and reviewable pull requests. Do not force-push, delete existing branches, merge PRs, deploy production, or change production data without explicit owner approval.
- Repository documentation, approved product decisions and this addendum govern implementation. Do not let a generated UI, agent assumption or provider default override them.

## 2. Geography, nationality and residence

- At registration, collect the user's **nationality** as a distinct user attribute.
- Nationality is not the platform's launch country, is not a registration restriction, and must not be used to deny a person access because of citizenship.
- The platform is intended to be open to users from all Arab countries; operational rollout may be staged, but must not be confused with nationality eligibility.
- Collect **country of residence** separately only where the product needs it for location, legal, safety, language, support or operational purposes. Residence is not nationality and may change independently.
- City belongs to the residence/location context, not to nationality.
- Any country readiness gate must be applied to the actual relevant service/residence context and a documented legal/operational requirement. It must never infer a user's residence or launch eligibility from nationality.
- Use controlled country and city catalogues when the approved schema is ready. Do not hard-code one launch country or make a free-text country field serve several meanings.
- Phase 2 migrations remain frozen until the field meanings, visibility, retention, country catalogue and legal gates are approved.

## 3. Membership and identity integrity

- Every member receives one unique, permanent membership code. It is an identifier for account lookup, support and reporting only; it is never a password, bearer token, OTP or authentication shortcut.
- A deleted account's membership code must never be reissued.
- Keep legal identity and age evidence separate from the discoverable marriage profile. Do not expose full date of birth, identity documents, contact information or verification evidence in public/member profile projections.
- The platform is for adults. The minimum is 18, or a higher applicable requirement where the reviewed country rule requires it. Fail closed when eligibility cannot be established.
- Verification levels must state exactly what was checked. Never claim identity verification from an unverified form field or profile photo.

## 4. Marriage interactions and community content

- Private conversations must not open until a valid marriage request has been accepted by both parties, with the state transition enforced on the server.
- Blocking, reporting, moderation and appeal protections must apply consistently across the website and Android application.
- Comments are an allowed product capability, but they must be monitored and governed by an explicit policy. Provide report, review, removal/restriction, abuse-rate controls and auditable moderator actions. Do not ship unmoderated public comments.
- No consequential suspension, verification rejection or permanent sanction may be based only on an automated guess. Human review, recorded reasons and an appropriate appeal path are required.

## 5. AI integration control plane — decision D-072

- Only the verified platform owner may configure, connect, monitor, pause or remove platform-level AI integrations, including providers such as Claude or Grok through MCP.
- Owner access to these controls requires MFA and step-up authentication for sensitive actions, immutable/auditable event records, and an emergency kill switch.
- The owner-only integration control plane is separate from member-facing AI features and ordinary moderator permissions.
- Owner authority to manage integrations does **not** grant blanket access to private member profiles, identity evidence, photographs or conversations.
- AI providers receive only the minimum data needed for a specifically authorized operation. No general or default access to private conversations or member data is permitted.
- AI may assist with triage or prioritization; it does not independently make consequential member sanctions or verification decisions.
- Record provider, model, purpose, permission scope, data categories, invocation outcome and operator/action context without copying unnecessary private content into audit logs.

## 6. Design and experience constraints

- Preserve the established Misaq identity and central design tokens: royal purple, gold and ivory palette documented in `docs/05-design/DESIGN_SYSTEM.md`.
- Arabic is the default language and must have correct RTL behavior. English is an additional language; language switching must preserve component meaning, navigation and functional behavior.
- Keep web and Android visually coherent while respecting platform conventions.
- Do not introduce emoji, smiley-face graphics or casual reaction faces as interface icons, brand assets or decoration.
- Keep colors, typography, spacing, radii, motion and reusable components centrally governed. Do not scatter one-off styling values or patch individual screens without updating the design system.
- Password fields start masked and provide a working show/hide control. Membership codes display in a safe, selectable LTR form with a working copy action and truthful success/failure feedback. These behaviors must be tested on both clients.
- Do not use sample people, generated faces or stock imagery in a way that could be mistaken for real, verified members.

## 7. Shared platform rules

- The website, Android app and administration console must use one authoritative backend contract and the same server-enforced domain rules.
- Never duplicate privacy, membership, eligibility, matching, consent or authorization rules in client-only code.
- Client interfaces must not read privileged tables directly or trust client-supplied account IDs, owner flags, verification states, moderation states or message authors.
- No secret/service-role credentials may be included in browser bundles, Android packages, source-controlled environment files or screenshots.
- Keep member-facing services, the owner control plane and moderator tools separate by permissions and audit boundaries.

## 8. Safe implementation sequence

1. Complete and independently review the existing Phase 1 identity/authentication foundation.
2. Reconcile this addendum with the country, profile, privacy, retention, owner and design documents.
3. Resolve Phase 2 data decisions before creating new schema or migrations.
4. Build verified profile, verification, discovery, marriage-request and conversation workflows against approved contracts.
5. Build reporting, moderation, comments and appeals with least-privilege roles and audit history.
6. Complete owner console, mandatory MFA/step-up, audit and emergency controls before enabling owner-only integration management.
7. Run security, privacy, accessibility, integration and end-to-end tests on the exact candidate commit before any launch decision.

## 9. Instructions for Manus and other implementation agents

- Inspect this repository and the current implementation branch before changing files.
- Continue the current codebase; do not create a standalone duplicate product.
- Work only in a dedicated branch for the assigned workstream. Preserve existing migrations and data.
- Do not introduce Phase 2 database migrations, public discovery, photo delivery, messaging, comments or privileged owner endpoints until their relevant approved specifications and security gates exist.
- Do not weaken RLS, CORS, authentication, rate limits, consent checks or owner protections to make a preview appear functional.
- Run the relevant tests and the complete repository quality gate. Report the exact commit SHA, test results, deployment/preview URL and remaining blockers.
- A successful build or preview is not production approval. Do not merge or deploy production without explicit owner authorization.
