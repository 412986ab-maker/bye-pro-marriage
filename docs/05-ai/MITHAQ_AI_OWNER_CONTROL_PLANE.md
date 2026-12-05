# Mithaq AI Owner Control Plane

Status: Approved governance/design specification; authorization helper implemented; owner endpoint not activated
Date: 2026-12-06
Decision references: D-071, D-072

## 1. Purpose

Define the owner-exclusive administrative surface for Mithaq AI and optional external AI integrations. The internal, self-hosted Mithaq AI Core remains the default and primary system. External assistants such as Claude or Grok are optional integrations and must never be required for baseline safety.

This document does not authorize deployment, external data transfer, member-data processing, provider credentials, or production activation.

## 2. Authority and access

Only the verified platform-owner Auth UUID registered through the trusted owner provisioning process may administer this control plane.

Required controls for every privileged session:
- server-side owner identity and owner-registry verification;
- MFA and fresh step-up assurance for sensitive actions;
- active-session and account-state checks;
- server-side capability checks on every request (never trust client role flags);
- attributable audit events for successful and denied privileged actions;
- fail closed if owner verification, required assurance, or audit persistence is unavailable.

Moderators, support agents, and ordinary administrators:
- cannot open the AI administration surface;
- cannot connect/disconnect providers or MCP servers;
- cannot view, copy, export, or rotate provider credentials;
- cannot alter model routing, policies, tool scopes, data allowlists, or emergency controls;
- may only receive separately assigned moderation cases and approved case-scoped tools through the moderation system.

The owner-only control plane is not a blanket content-access privilege. Owner administration and member-content authorization are separate capabilities.

## 3. Owner console sections

### 3.1 Overview
Show internal AI service health, model/runtime availability, queue depth, worker health, resource pressure, last successful evaluation, degraded-mode status, and recent administrative events. Health views must not expose member content or secrets.

### 3.2 Internal Mithaq AI
Manage approved local model versions, runtime status, worker pools, task classes, rollout stages, resource budgets, and rollback. Model artifacts must have verified provenance and compatible licenses. Model installation and activation require a reviewed release record.

### 3.3 External integrations
Show each provider as disconnected by default. For every optional integration show:
- provider and connection type (including MCP server identity);
- verified capabilities and exact tool scopes;
- data categories allowed and explicitly denied;
- task routing rules and maximum payload boundaries;
- provider terms, data location, retention, and billing status verified at setup time;
- last connection check and last administrative change;
- immediate disable/revoke control.

MCP is a tool-connection protocol, not an inference entitlement or free API. Do not label Claude/Grok as free unless the exact provider plan and permitted usage have been verified. No paid key or subscription may be created or used under the project's no-paid-AI requirement without a separate explicit product-owner decision. If a provider requires paid API access, keep it disconnected.

### 3.4 Policies and task routing
Configure which internal model or deterministic rule handles each approved task: text moderation triage, image screening, spam/abuse signals, support assistance, and compatibility recommendations. External routing is opt-in per task and per data class. Default route is internal-only.

### 3.5 Data access and privacy
Maintain explicit allowlists by purpose and task. Default-deny:
- private message bodies and attachments;
- raw identity documents and verification evidence;
- passwords, access/refresh tokens, API keys and secrets;
- private photos and media not explicitly granted for the exact case;
- contact details, precise location, Auth UUID and membership code.

Any exceptional case-scoped access must have a case ID, authorized purpose, minimal fields, time limit, human authorization where required, and an audit record. No bulk export, unrestricted database query, unrestricted Storage access, or model-training upload.

### 3.6 Activity and audit
Show who changed a provider, scope, policy, routing rule, or model release; when; why; previous and new configuration references; result; and correlation ID. Never show secret values. Audit records are not editable through this console.

### 3.7 Emergency controls
Provide owner-only kill switches to disable all external integrations, disable a specific MCP server, revoke its credentials, pause AI task dispatch, or roll back an internal model release. Deterministic safety controls and manual moderation workflows must remain available when AI is paused.

## 4. External model operating boundary

External models may, only when connected and explicitly authorized:
- classify or summarize an assigned moderation item;
- identify possible policy categories and explain uncertainty;
- recommend a human-review priority;
- assist with non-sensitive operational analysis using sanitized data.

They must not:
- receive unrestricted database, Storage, Auth, or administrative tools;
- autonomously ban, suspend, or restrict a member;
- change account roles, owner registry, consent, retention, or security policy;
- modify or delete source evidence, reports, audit records, or member content;
- expand their own scopes or call tools outside the approved task;
- access private conversations as routine monitoring.

Model output is untrusted advice, not proof, authorization, or a final enforcement decision. Tool execution is mediated by a server-side policy gateway, never directly by model-generated arbitrary commands.

## 5. Connection lifecycle

1. Owner opens the control plane with a verified, step-up-authenticated session.
2. System displays provider requirements, terms, data-processing location, retention, capabilities, and billing status.
3. Owner selects a provider only if it complies with the project's approved no-paid-AI policy.
4. Owner reviews exact MCP server identity, tools, scopes, data allowlists, and task routing.
5. A server-side validation checks every requested capability against the approved integration policy.
6. Credentials are stored in a server-side secret manager; they are never returned to the browser, logs, model context, or ordinary staff.
7. Connection is tested with synthetic/non-member data before any production task is enabled.
8. Production routing requires a separate explicit enable action and a recorded change reason.
9. Disable/revoke must take effect server-side and invalidate active credentials/sessions where supported.
10. Periodic access review and incident-driven revocation are required.

## 6. Security and resilience

- Keep AI inference workloads isolated from the public API and primary database.
- Use bounded queues, concurrency limits, timeouts, retries with caps, dead-letter handling, and backpressure.
- Do not block member-facing critical flows on an external model response.
- If AI or MCP is unavailable, deterministic safety rules and human escalation continue.
- Treat all member content and model/tool responses as untrusted input; defend against prompt injection and malicious embedded instructions.
- Validate structured outputs against strict schemas and policy allowlists.
- Apply least privilege, network restrictions, service identities, secret rotation, and emergency revocation.
- Do not expose service-role credentials or unrestricted database tools to any model.

## 7. Required audit events

At minimum record:
- owner control-plane authentication and denied access;
- provider connect/disconnect and credential rotation;
- MCP server identity and tool-scope changes;
- data allowlist and task-routing changes;
- model/runtime release, activation, rollback, and pause;
- emergency kill-switch activation;
- exceptional case-scoped data access and its purpose;
- failed policy checks and denied tool calls.

Audit payloads must be minimized and must not contain secret values, raw private content, tokens, or full identity evidence.

## 8. Acceptance criteria before implementation

- Owner UUID verification is independent of email and membership code.
- MFA/step-up is enforced server-side and tested.
- Every owner endpoint denies anonymous users, ordinary members, moderators, support, and stale/insufficient-assurance owner sessions.
- No client can self-assign owner or AI-admin capability.
- Provider credentials are never readable after write and never returned to clients.
- Every MCP tool call is authorized by a server-side allowlist and task context.
- Default configuration has all external providers disconnected and internal-only routing.
- Paid provider plans cannot be enabled without a separate explicit owner decision.
- Tests prove private message, identity, photo, credential, and bulk-export access is denied by default.
- Kill switch revokes external dispatch independently of provider availability.
- AI outage tests prove deterministic safety and human review remain operational.
- Audit integrity and recovery tests pass.

## 9. Current implementation status

Design only. No owner console UI, owner API, MCP server, provider connection, secret storage, model runtime, worker, data pipeline, or enforcement endpoint has been implemented by this specification. Do not represent the control plane as active until the acceptance criteria and relevant security decisions are implemented and verified.

## 10. Related specifications

- `MITHAQ_AI_CENTRAL_ARCHITECTURE.md`
- `../01-foundation/OWNER_CONTROL_PLANE_SPEC.md`
- `../01-foundation/DECISION_LOG.md`
- `../04-security/SECURITY_ARCHITECTURE.md`
- `../04-security/AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`
- `../03-data/SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md`
- `../03-data/PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`


## 11. First implementation increment — owner gate foundation

Added a pure, fail-closed authorization decision module at `supabase/functions/_shared/owner_control.ts` with focused Deno tests in `owner_control_test.ts`. It allows access only when the caller has already been verified by Supabase Auth, the verified JWT subject exactly matches the trusted owner-registry UUID, the verified assurance claim is `aal2`, and the server-read account state is `active`. Missing owner provisioning is distinguished from a mismatched owner UUID.

Important boundary: the helper does not itself verify JWT signatures, fetch the owner registry, establish MFA, write audit events, or expose an API. Callers must obtain all inputs through trusted server-side operations. It is not wired to a route and grants no access by itself. The owner control plane remains unavailable until the audited backend service, owner provisioning, MFA enrollment/verification, and negative integration tests are implemented.


## 12. Backend endpoint gate

A read-only owner endpoint was considered but deliberately not registered or deployed. The audit contract at `docs/04-security/AUDIT_AND_CONSENT_LEDGER_CONTRACT.md` explicitly blocks audit-store migrations/endpoints until the action catalogue, integrity model, read roles, retention and related decisions are approved. Because owner access must fail closed when required audit persistence is unavailable, adding an endpoint before those decisions would either create a broken route or weaken the approved security contract.

The next backend increment is therefore gated on approval of the owner-access audit event catalogue and storage/read boundary. Until then, the shared pure authorization helper and its tests are the only code-level owner-control increment; no owner route is configured.
