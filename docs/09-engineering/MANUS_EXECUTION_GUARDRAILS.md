# MANUS EXECUTION GUARDRAILS

Status: binding implementation instructions  
Updated: 2026-12-09  
Official repository: `412986ab-maker/bye-pro-marriage`  
Current implementation base at preparation: `implementation/phase-2-field-governance`

This document is an execution brief for Manus and any coding agent. Read it together with `OWNER_APPROVED_PROJECT_CONSTRAINTS.md`, `DECISION_LOG.md`, `PROJECT_MASTER_PLAN.md`, the shared API contract, schema freeze, security review and design system. The more specific approved decision remains authoritative.

## 1. Correct source and branch

- Continue the existing repository and current implementation. Do not create a second or standalone Misaq project.
- The current development line is `implementation/phase-2-field-governance`, not only PR #1's older Phase 1 branch.
- At task start, fetch the latest commit from that branch and use it as the base. The verified branch head when the stage-one closeout began was `1c6b1ef28102258e569a40c69b72d643551f9e0d`; always fetch the live branch head before editing and use any later commit as the base.
- Before creating a branch, check for existing Manus branches/PRs and avoid duplicates. Use isolated, reviewable branches for web and Android work. Do not write both agents into the same working branch.
- Do not merge, squash, rebase over owner changes, force-push, delete branches, or change `main` without explicit owner approval.
- Every deliverable must be committed to the official repository and presented as a reviewable Draft PR. A generated preview outside GitHub is not a source-of-truth delivery.

## 2. Owner-approved cost controls

- No paid hosting.
- No paid add-ons, paid database tier, paid domain, usage-based infrastructure, paid verification provider, SMS provider, monitoring provider, AI API, or billable storage/service may be activated without explicit owner approval.
- Use only a suitable free tier for the initial development/preview and document its limits. Never describe it as unlimited or production-guaranteed.
- Do not add a credit card, upgrade a plan, enable a paid trial, or trigger billable usage.
- When a free-tier limit is reached, stop the affected optional feature or use a safe graceful-degradation path. Do not silently switch to a paid plan.
- D-071 directs a centrally governed Misaq AI architecture; it does not authorize external AI subscriptions or processing member data. D-072 reserves management of any AI integrations to the verified owner only.

## 3. Product and geographic rules

- The platform is open to users from all Arab countries; there is no single launch country or nationality-based registration restriction.
- Nationality is the self-declared nationality selected from the canonical catalogue. Residence is a separate concept and must not be inferred from nationality, IP, device locale, or network signals.
- Do not collect residence unless a concrete product purpose, visibility, correction, retention and legal basis are documented and approved.
- Country-specific law or provider coverage may gate a particular verification or feature. It must not be converted into a blanket nationality or registration block.
- Do not add new fields, tables or migrations while the Phase 2 schema freeze or D-069 migration gate applies. If an existing API cannot support an approved requirement, document the exact contract/schema decision needed rather than inventing local-only persistence.

## 4. Privacy, identity and safety

- Keep legal identity, age evidence, contact data, partner preferences and verification evidence separate from discoverable profile fields.
- No full birth date, identity document, contact detail, internal risk score, report, or private conversation is exposed through a profile or discovery projection.
- Member profiles remain private/draft until all approved server-side publication and eligibility gates exist. A UI visibility dropdown is not publication authority.
- The server, not the client, owns authorization, account capabilities, membership code allocation, verification status, publication, request state and conversation creation.
- Never weaken JWT verification, RLS, storage policies, session handling, CORS, block policy, rate limits, consent checks, or audit controls to make a demo work.
- No mock success, simulated verification, fake search results, fake moderation outcomes, or controls that appear functional without a real authorized API operation.
- Private conversations open only after valid mutual consent enforced atomically by the backend. A user block prevents new interactions and must be respected by every client and API.
- Comments may exist only with active moderation and reporting controls, abuse-rate protections, auditable decisions and an appeal process. Do not introduce unmoderated public comments.
- Automated AI signals may help prioritize review; they do not independently impose final sanctions, verify identity, or change privileges.

## 5. Owner control plane and AI integrations — D-072

- Only the verified platform owner may connect, disconnect, configure, monitor, pause or remove platform-level AI integrations, including Claude/Grok through MCP.
- Every privileged action requires MFA and step-up authentication as appropriate, purpose/scope checks, audit logging and emergency stop controls.
- Keep the owner control plane separate from member UI and ordinary moderation roles.
- Owner authority to manage AI integrations does not grant blanket access to member profiles, identity documents, images or private conversations.
- Any specifically approved external processing must be narrow, purpose-bound, field-minimized, time-limited and auditable. Do not send private conversations by default.
- Do not put provider credentials or service-role secrets in the browser, Android package, repository, logs or screenshots.

## 6. Design and accessibility

- Follow the established Misaq identity and central design tokens in `docs/05-design/DESIGN_SYSTEM.md`.
- Arabic is the default and uses correct RTL. English is additional; switching language must preserve functionality and avoid unintended layout mirroring.
- Do not introduce emoji, smiley faces, reaction faces or decorative emoji icons.
- Keep colors, typography, spacing, radii, motion, localization and reusable components centrally documented and implemented.
- Preserve the functional password visibility controls and membership-code copy behavior on both clients, with truthful success/failure states.
- Use real branded assets only where approved. Never depict stock/generated people as actual or verified members.

## 7. Required workflow and evidence

1. Read this brief and the current branch's project documents before code changes.
2. Inspect existing code and behavior. Reuse existing components and contracts; do not rewrite established systems.
3. Make a focused, testable change in a dedicated workstream branch.
4. Run formatter, static analysis, unit/widget tests, web type/build checks, local database replay/RLS/integration tests as relevant, and full repository Quality Gate.
5. Add tests for changed behavior. Record exact commands/results and exact final commit SHA.
6. Update implementation status and relevant specifications. Separate implemented, tested, previewed and production-ready status precisely.
7. Open a Draft PR with a concise scope, evidence, known limitations and preview/artifact links.
8. Do not merge to `main`, deploy production, migrate hosted databases, activate paid services, or release an APK without explicit owner approval.

A successful UI preview, a green partial job, or a previously green commit is not proof that the final commit passed.