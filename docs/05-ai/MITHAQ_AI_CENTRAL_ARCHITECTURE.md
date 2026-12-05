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
