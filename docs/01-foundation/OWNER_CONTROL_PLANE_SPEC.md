# PLATFORM OWNER CONTROL PLANE
Version: 0.1-draft
Status: architecture and acceptance contract; no owner console or privileged owner API is deployed

## 1. Purpose

The platform owner is the highest platform authority, but the owner experience must be a separate, auditable control plane—not a member account with hidden buttons and not a blanket bypass around security.

This specification defines the owner console shared by the web application and Android application, the official public owner page, privileged backend boundaries, audit events and rollout gates.

It complements:
- PLATFORM_OWNER_ACCOUNT_SPEC.md — owner identity, reserved code, official page and trusted provisioning;
- SHARED_BACKEND_API_CONTRACT.md — endpoint and DTO contracts;
- SECURITY_ARCHITECTURE.md — authentication, authorization, privacy and incident controls;
- COUNTRY_LAUNCH_READINESS_GATE.md — jurisdiction-specific country enablement;
- PROFILE_VISIBILITY_AND_LIFECYCLE_MATRIX.md — resource lifecycle and field-level visibility.

## 2. Identity and privilege invariant

1. The owner is identified only by the authenticated Supabase Auth UUID that matches the single private row in platform_owner_registry.
2. The initial email ab.alsaleh0@gmail.com is a one-time bootstrap verification value only. A subsequent email change must preserve the same Auth UUID, owner registry, MRG-PRO-0000, official owner page and audit history.
3. Neither email, JWT email claim, client-provided role, display name, profile field, device, IP address nor membership code grants owner authority.
4. Ordinary members, moderators and support staff never inherit the owner capability.
5. A client-side route guard is usability only. Every owner API operation repeats server-side identity, session, factor, permission, purpose and resource-state checks.
6. The owner role is not a right to bypass data privacy, country law, evidence requirements, moderation appeals or service safety rules.

## 3. Separate product surfaces

### 3.1 Member area

The ordinary member application remains limited to the member's own account and explicitly authorized member features. The owner console is never embedded in, or exposed by, an ordinary member navigation tree unless the server has issued an owner-scoped session result.

### 3.2 Private owner console

Proposed route: /owner on the web and a separately gated owner area in the Android application.

The console shell may display:
- platform service status and recent operational alerts;
- member and verification queue counts;
- reports and appeals requiring a human decision;
- country readiness status and feature availability;
- audit/security events relevant to the owner;
- outstanding launch gates and failed quality checks.

The initial implementation is read-only for operational summaries. Mutating actions are introduced one capability at a time after the audit service, permission checks and negative tests are in place.

### 3.3 Official public owner page

The official owner page is a distinct public identity stored through platform_owner_public_profile; it is not a matrimonial profile and is not automatically included in discovery, matching, recommendations or marriage requests.

The public endpoint returns an explicit allowlisted projection only:
- approved official display title;
- approved public biography;
- platform-owner role badge;
- the reserved owner membership code MRG-PRO-0000, if page visibility is enabled.

Never expose the owner login email, Auth UUID, private settings, security factor state, registry row, audit data, moderation access or internal platform configuration.

The badge denotes platform authority only. It does not imply personal identity verification, moral character, marital suitability or the truth of every public claim.

## 4. Authentication and session gates

Before any private owner console page or /owner/* API request is served, the server must:

1. Validate the Supabase access token with the Auth service.
2. Derive the user UUID from the validated token; ignore all client-supplied account IDs.
3. Resolve the current UUID against the private singleton owner registry using a trusted server-side database context.
4. Require the configured owner MFA assurance level (AAL2 or the then-current provider-supported equivalent) before production enablement.
5. Require recent step-up authentication for high-impact changes, including email/security changes, role changes, country activation, bulk restrictions, deletion and exceptional private-data access.
6. Re-check the required assurance and session state on every privileged mutation, not just when the console first loads.
7. Fail closed if the Auth provider, owner registry, factor assurance or permission resolver is unavailable or returns an unknown state.

The exact Supabase Auth MFA claims and SDK/server validation methods must be verified against the pinned provider version during implementation. Do not invent a JWT claim or accept a client-supplied boolean such as mfa=true.

### Recovery

- Owner recovery must use an independently verified recovery channel and step-up checks.
- Do not grant owner status because someone controls the original email address.
- Email change is not ownership transfer.
- Owner loss-of-factor recovery and ownership transfer require an audited, separately reviewed procedure; no hidden support override.
- Security-critical recovery should require more than one independent proof and, where appropriate, a second authorized reviewer.

## 5. Capability model

The owner has the highest platform-level capabilities, but every operation still belongs to a named capability and a permitted resource scope.

| Capability group | Example operations | Required controls |
|---|---|---|
| Platform overview | Read status, queues and quality signals | Owner UUID, MFA assurance, sanitized read DTO |
| Member administration | Search by approved identifier, view account state, restrict/unrestrict | Reason, scope, state validation, rate limit, audit event |
| Identity and age review | View assigned verification case and record decision | Case assignment, minimum evidence, human decision, policy version, appeal path |
| Reports and moderation | Review report, apply permitted action, resolve appeal | Evidence reference, reason, second review for severe actions, audit |
| Country readiness | Review evidence, pause features, approve a staged country gate | Legal/privacy reviewer sign-off, feature-level state, rollback path, audit |
| Catalogues | Propose or approve country/city and controlled values | Source reference, validation, localized values, versioning |
| Platform configuration | Read and change approved feature flags and policy versions | Step-up, bounded change, validation, before/after audit, rollback |
| Owner public page | Edit title, bio and visibility | Explicit public-field allowlist, preview, audit |
| Audit and security | Query owner-visible audit records and operational incidents | Read-only by default, filtering, no secrets or routine message bodies |
| Ownership transfer | Transfer authority under exceptional governance | Separate documented procedure, independent review, successor verification, atomic transaction |

This table is not an implementation permission to provide one broad admin=true switch. Each capability must have an explicit server-side policy and acceptance tests.

## 6. Owner API boundary

No route in the current member api-v1 function implicitly grants owner capabilities.

A future control plane should be exposed as a separately versioned owner API module or a clearly isolated owner router, with its own tests and rate controls. Initial route contracts:

| Route | Method | Purpose | Default mode |
|---|---|---|---|
| /owner/console | GET | Owner dashboard summary | Read-only |
| /owner/public-profile | GET | Owner page settings | Private owner projection |
| /owner/public-profile | PATCH | Update allowlisted public title, biography or visibility | Audited mutation |
| /owner/members | GET | Search/paginate approved member identifiers and statuses | Minimum necessary fields |
| /owner/members/{id}/restriction | POST | Apply or lift a defined account restriction | Reason, state checks, audit |
| /owner/verification-cases | GET | Assigned verification work queue | Case-scoped |
| /owner/verification-cases/{id}/decision | POST | Submit reviewed decision | Human review, policy version, audit |
| /owner/reports | GET | Report queue | Case-scoped evidence projection |
| /owner/reports/{id}/decision | POST | Resolve a report | Human reason, appeal information, audit |
| /owner/countries | GET | Country readiness and feature states | Read-only |
| /owner/countries/{code}/review | POST | Record a reviewer decision | Independent evidence and approval gates |
| /owner/audit-events | GET | Filtered audit history | Read-only |
| /owner/security/email-change | POST | Start Auth email change | Recent session and step-up |

Do not implement the full route list as placeholder endpoints returning success. Each endpoint is introduced only with a complete contract, server implementation, authorization matrix, rate/idempotency rules and negative tests.

## 7. Privileged backend isolation

- Browser and Android clients use publishable keys only.
- No service-role/secret key appears in source bundles, mobile builds, logs, repository files, analytics or client configuration.
- A future privileged owner backend may use a server-side secret only after validating the caller's real access token and the owner registry match.
- Use a narrowly scoped privileged service module, not a shared generic database client passed into every route.
- Keep service-role operations inside server/Edge Function execution; do not return raw registry or audit table rows.
- Database RLS remains enabled. The privileged backend performs explicit resource, purpose, country, block, state and consent checks even when using service role.
- Public owner page data and private owner-console data must use distinct response DTOs and separate authorization paths.
- A service_role capability is not itself proof that a browser user is the platform owner.

## 8. Auditing and accountability

Before the first mutating owner endpoint is enabled, an append-only audit-event service must exist.

Every privileged operation records:
- immutable event ID and server timestamp;
- authenticated actor UUID and resolved capability;
- action name and target resource type/identifier;
- purpose and mandatory human-readable reason for consequential changes;
- policy/version identifier;
- request/correlation ID and outcome;
- minimal before/after state needed for accountability, with sensitive values redacted or hashed.

Audit records must not contain passwords, access/refresh tokens, OTPs, service keys, raw identity documents or routine private message bodies.

Controls:
- no direct client insert/update/delete on audit tables;
- no ordinary moderator ability to erase or edit audit records;
- owner audit views are read-only and scoped;
- high-impact events are exportable for incident review;
- audit access itself is audited;
- retention and legal-hold behavior follows the country-specific retention gate.

## 9. Human review, safety and exceptional access

- AI may summarize a case or prioritize queues, but may not independently verify identity, approve age eligibility, permanently suspend an account or decide an appeal.
- Permanent suspension, deletion, exceptional private-data access and ownership transfer require defined evidence, a reason and review safeguards.
- The owner does not receive routine unrestricted access to private conversations or identity documents.
- Exceptional access to a sensitive case is time-bound, purpose-bound, case-scoped and separately audited.
- A member's right to appeal remains available even when the decision was issued by the owner.
- Country-specific restrictions must be honored by owner operations; the owner console cannot silently activate a country that failed its readiness gate.

## 10. UI and interaction requirements

The owner console is a distinct, professional control surface with its own navigation and visual hierarchy. It must not be a recolored member dashboard.

Proposed top-level sections:
1. Overview and operational health.
2. Members and account restrictions.
3. Identity and age verification queue.
4. Reports, moderation and appeals.
5. Country readiness and feature controls.
6. Catalogues and policy versions.
7. Owner public page.
8. Audit and security.
9. Owner account security and recovery.

UI requirements:
- Arabic-first RTL with English as a secondary locale.
- Clearly separate read-only status from actions that mutate platform data.
- Show reason, target, scope and irreversible impact before confirming a consequential action.
- Require explicit confirmation and step-up authentication for high-impact actions.
- Display an auditable result with a correlation/reference ID; never report success before the backend confirms it.
- No hidden bypass controls, fake permission prompts or client-only authority state.
- The public owner page must use public visual components only; private console data must never enter public page props or cache.

## 11. Acceptance tests

For every owner endpoint test at least:
- anonymous visitor;
- signed-in ordinary member;
- moderator without owner capability;
- owner with no MFA/insufficient assurance;
- owner with expired or stale session;
- owner with current required assurance;
- owner UUID mismatch after email change;
- disabled/deleted/locked owner account;
- unavailable owner registry;
- missing reason or unsupported state transition;
- duplicate/replayed mutation;
- unauthorized target or country feature;
- direct client attempt to access registry, private owner page settings or audit rows.

Tests must prove:
- changing owner email does not change UUID, owner status, special membership code or owner page;
- membership code alone cannot grant owner access;
- the public owner DTO contains no private owner fields;
- member APIs never expose owner-only fields or control-plane operations;
- no owner mutation succeeds if MFA/step-up or audit persistence is unavailable;
- each sensitive action creates exactly one attributable audit event, including failed attempts where policy requires recording.

## 12. Implementation order and release gates

1. Verify and provision the intended owner Auth UUID through the existing trusted runbook only after a real hosted Auth account is confirmed.
2. Configure hosted email, redirect allowlists, owner MFA and independent recovery; test with the actual owner account.
3. Build the append-only audit-event service and its RLS/privileged write boundary.
4. Implement an owner authentication/capability resolver and negative authorization suite.
5. Implement read-only owner console summary and public owner-page projection.
6. Add each mutating capability individually with reason, step-up, audit and rollback tests.
7. Build the dedicated web owner console and Android owner area on the same owner API.
8. Exercise incident, recovery, country pause and ownership transfer procedures before production.

No hosted owner provisioning, owner console or production activation is authorized by this design document. The owner control plane remains blocked until its security, audit and MFA gates pass.


## Audit and consent boundary

All privileged owner/control-plane actions must follow `../04-security/AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`. The owner control plane must not treat a platform-owner role as blanket access to audit content, member consent evidence, private photos, identity evidence or conversations. Each exceptional read/action requires a distinct capability, purpose, scope, approval where required and auditable outcome.


## Session and recovery dependency

Owner authentication, MFA assurance, step-up, session revocation and loss-of-factor recovery must conform to `../04-security/ACCOUNT_SESSION_AND_RECOVERY_CONTRACT.md`. Email control or a membership code never grants owner authority. No support bypass or owner transfer is allowed outside a separately reviewed and audited procedure.
