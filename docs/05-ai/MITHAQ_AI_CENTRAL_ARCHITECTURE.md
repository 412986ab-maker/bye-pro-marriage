# Mithaq AI — Central Internal AI Architecture

**Status:** Product-owner direction approved; architecture definition only  
**Date:** 2026-12-06  
**Scope:** Internal AI capabilities hosted on Mithaq-controlled central infrastructure

## 1. Product decision

Mithaq AI is a centrally hosted, internally operated AI system. The platform must not require paid third-party AI API keys, per-request AI subscriptions, or sending member content to external AI inference providers.

“Free” here means no paid external AI API or subscription dependency. It does not mean zero operating cost: compute, memory, storage, bandwidth, monitoring, backups and staffing still require capacity and budget.

## 2. Central architecture

All authoritative AI inference and policy orchestration run on Mithaq-controlled server infrastructure. Web and Android clients call authenticated Mithaq backend capabilities; they do not connect directly to model runtimes.

Logical components:

1. **AI Gateway / Orchestrator** — one internal service boundary for model selection, task routing, timeouts, quotas, health checks and versioning.
2. **Safety analysis** — text classification and risk-signal extraction for comments, posts and submitted reports; image/video analysis only after a separately approved pipeline exists.
3. **Discovery and compatibility** — ranking suggestions using approved profile fields and declared preferences, with explainable reasons and privacy filters.
4. **Member assistant** — optional help and navigation assistance, isolated from privileged moderation actions.
5. **Policy and rules engine** — deterministic server-side rules remain authoritative for access, eligibility, rate limits and enforcement.
6. **Human review console integration** — AI may prioritize and summarize cases, but sensitive enforcement decisions remain with authorized human reviewers.
7. **Audit and observability** — record model/version, task category, outcome class, latency, resource usage and reviewer disposition with data minimization; never log secrets or raw private content by default.

## 3. Model strategy

Use locally hosted open-weight models and open-source inference/runtime components only after license, security, Arabic quality, resource and performance review. Model families mentioned during exploration (for example Qwen or Llama) are candidates, not approved dependencies.

The architecture must support replaceable models behind the internal gateway. No model vendor may become a required runtime dependency. Model artifacts must be pinned, integrity-checked, scanned, versioned and evaluated before promotion.

## 4. Resource-aware deployment and scaling

Adopt staged capacity rather than assuming a large GPU server from day one:

- **Stage A — Baseline:** deterministic moderation rules, queues, abuse throttles and human review; no dependency on model availability.
- **Stage B — Small-model pilot:** one modest text model, asynchronous jobs, strict concurrency and token limits, bounded queues, caching only for safe non-sensitive outputs, and measured CPU/RAM/GPU use.
- **Stage C — Scale-out:** separate inference workers from API/database workloads; queue-based horizontal workers, task priorities, autoscaling based on measured load, model quantization where quality remains acceptable, and optional dedicated accelerators when justified.
- **Stage D — Specialized tasks:** add image/video or additional language models only after privacy, safety, legal, licensing and capacity approval.

Keep inference isolated from Supabase/Postgres and the public API so a model crash or resource spike cannot take down account, privacy or safety-critical services. Apply per-task budgets, deadlines, backpressure, circuit breakers and graceful degradation.

## 5. Failure and fallback behavior

If the AI runtime is unavailable, overloaded, uncertain or returns malformed output:

- deterministic security controls continue operating;
- content is not automatically approved merely because AI is unavailable;
- high-risk or uncertain cases are queued for human review according to an approved policy;
- discovery may fall back to non-AI filtering/ranking or show fewer suggestions;
- no AI-only sensitive restriction or permanent account action is permitted;
- retries are bounded and idempotent.

## 6. Privacy and security boundaries

- Member data stays within Mithaq-controlled infrastructure for AI processing.
- No external inference API, external AI analytics or model-training upload.
- Send each task only the minimum approved fields; do not expose Auth UUID, membership code, contact details, verification evidence, private photos or message bodies unless a separately approved purpose and access contract explicitly requires it.
- Do not use private conversations for model training or routine moderation.
- Moderator access remains case-scoped and audited; the platform owner does not receive blanket access to private member content.
- Treat model output as an untrusted signal, never as authorization or evidence by itself.
- Protect model endpoints as internal services with service identity, network isolation, authentication, authorization and rate limits.

## 7. Governance and evaluation gates

Before production activation, define and approve:
- model and runtime licenses and artifact provenance;
- Arabic and dialect evaluation datasets with lawful sourcing and privacy safeguards;
- false-positive/false-negative targets and human-review thresholds;
- supported content types and languages;
- retention, audit, deletion and residency requirements;
- moderation staffing, escalation and appeal procedures;
- server sizing, peak concurrency, latency objectives, cost envelope and disaster recovery;
- security testing, prompt-injection resistance and model-output validation.

No guessed confidence threshold, penalty, retention period or legal rule is established by this document.

## 8. Current implementation status

This document records an architectural direction only. It does **not** mean Mithaq AI is deployed or active. No model, inference runtime, GPU/CPU capacity, worker, AI endpoint, telemetry, moderation automation or member-data processing has been installed or enabled by this decision. No database migration or new collection of personal data is authorized.

## 9. Related contracts

- `ABUSE_FRAUD_AND_PLATFORM_INTEGRITY_CONTRACT.md`
- `SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md`
- `AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`
- `PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`
- `ACCESS_CONTROL_MATRIX.md`


## 10. Owner-exclusive AI and security control plane — 2026-12-06

The product owner approved that all administrative control of AI monitoring integrations is exclusive to the verified platform owner account. This includes connecting/disconnecting external assistants such as Claude or Grok through MCP, enabling/disabling each integration, granting/revoking its approved tool scopes, setting task-routing policies, reviewing integration activity, and emergency suspension.

- These controls are exposed only through the owner control plane after server-side owner identity verification and MFA/step-up authentication.
- Moderators, support staff and ordinary administrators cannot connect providers, view provider credentials, change AI policies, expand scopes, or administer the AI control plane.
- Claude/Grok integrations are optional external assistants, not the primary monitoring runtime. Their availability, MCP connectivity, API billing, provider terms and data-processing location must be verified; MCP itself does not make inference free or autonomous.
- The owner may administer integrations, but owner status does not create blanket permission to read private member messages, credentials, identity evidence or private media. Any exceptional content access must be purpose-bound, case-scoped, time-limited, minimized and audited under the relevant privacy/safety contract.
- External model calls must use explicit allowlisted fields and task scopes. No bulk export or unrestricted database/storage access is permitted. Secrets remain server-side and are never exposed in dashboards or model context.
- Models may classify, summarize and recommend actions. Enforcement authority remains in deterministic platform policy and authorized human review; no external model may directly ban accounts, alter roles, change database records or grant itself broader access.
- The owner control plane itself must be protected against account takeover, with strong MFA/step-up, session controls, audit of every privileged change, and emergency integration revocation.

This is an approved governance and architecture decision, not an implemented permission system or active Claude/Grok connection. No provider has been connected and no member data has been shared by this documentation change.


## 11. Owner control-plane specification

The owner-exclusive administrative surface is specified in `MITHAQ_AI_OWNER_CONTROL_PLANE.md`. It defines owner-only provider/MCP administration, internal-first routing, default-disconnected external providers, task-scoped data allowlists, billing/terms verification, secret handling, emergency revocation, audit requirements and acceptance tests. The specification is design-only; no owner console or provider connection is active.
