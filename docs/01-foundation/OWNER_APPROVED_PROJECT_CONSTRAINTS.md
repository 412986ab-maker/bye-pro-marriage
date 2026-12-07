# OWNER-APPROVED PROJECT CONSTRAINTS

Date: 2026-12-07  
Status: approved product-owner operating constraints  
Scope: planning and implementation of the Mithaq marriage platform

This document records the product-owner instructions confirmed on 2026-12-07. It is a project governance source and does not override country law, security controls, approved decision records, or technical release gates.

## 1. Owner decisions

| Area | Approved direction | Engineering consequence |
|---|---|---|
| Product and policy decisions | The owner approves the core product decisions and the previously recorded policy baseline. | Do not repeatedly ask the owner to re-approve settled decisions. Escalate only genuinely new product, legal, privacy, security, or cost decisions. |
| Hosting | No paid hosting. | Select and operate only a suitable free hosting tier for the initial release. Do not activate a paid hosting plan, paid add-on, paid database tier, paid domain, or paid infrastructure service without explicit owner approval. |
| Other paid services | No unapproved paid services. | Verification vendors, SMS/email providers, AI APIs, monitoring, storage, and other billable services require an explicit cost and necessity review before activation. |
| Country selection | Users select a country from the platform's controlled country catalogue. | Keep the catalogue centralized and synchronized across web and Android. The current Arab-country nationality catalogue is not a launch-country allowlist. |
| Launch timing | Launch after the required website and Android interfaces have been built. | Interface completion is a necessary launch milestone, not permission to launch unsafe or non-functional flows. Before public release, every exposed action must be backed by a working service and pass its acceptance/security tests; unavailable features must remain clearly unavailable rather than simulated. |

## 2. Country and identity rules

- Registration is open to users across all Arab countries; nationality does not restrict registration or discovery.
- The registration country selector records the user's self-declared nationality from the central catalogue.
- Nationality and residence are different concepts. Residence is not inferred from nationality, IP address, device locale, or network signals.
- A residence field is not to be collected unless a concrete product purpose and its privacy/retention rules are approved.
- The existing canonical catalogue and its source/version controls remain authoritative until a documented catalogue change is reviewed.

## 3. Cost and free-tier controls

- Free-tier limits must be measured and documented: capacity, storage, bandwidth, build/deployment minutes, quotas, backup behavior, and service availability.
- Do not describe a free tier as unlimited or production-guaranteed.
- Add budget/usage alerts where the provider offers them without charge.
- When a limit is reached, prefer graceful degradation, queueing, or temporarily disabling the affected optional feature over silently activating a paid plan.
- Stop and request owner approval before any action that can create a charge.
- A provider's free tier may change its terms. Recheck current terms and limits before release and periodically thereafter.

## 4. Release and change boundaries

The following actions remain prohibited without separate explicit owner approval:
- merging the implementation branch into `main`;
- publishing a public website or changing production deployment;
- changing the hosted Supabase Preview or Production schema/configuration;
- enabling a paid provider, plan, add-on, or usage-based feature;
- releasing or distributing a production Android APK.

Implementation may continue on the existing dedicated working branch. Database changes must continue to satisfy D-069, including hosted/local parity recheck, clean local replay, compatibility assessment, rollback rehearsal, and test evidence. Documentation approval does not waive those gates.

## 5. Definition of interface completion

The web and Android interface milestone is complete only when:
1. all agreed user journeys have a designed and implemented screen/state, including loading, empty, error, success, permission, and unavailable states where applicable;
2. the two clients use the same approved product rules, country catalogue, field meanings, and API contracts;
3. forms validate input and show server-confirmed outcomes; no mock success is presented as a real operation;
4. privacy, consent, block, report, and account-state controls are represented at the relevant points in the journey;
5. responsive behavior, RTL Arabic, accessibility basics, and the approved Mithaq design tokens are checked;
6. automated checks and the relevant end-to-end acceptance tests pass.

An interface that is merely drawn, a placeholder route, or a client-only simulation does not satisfy this milestone.

## 6. Reporting

Progress reports must distinguish:
- implemented and committed;
- tested and passed (with the exact run/commit);
- designed/documented only;
- blocked by owner decision, legal/provider evidence, or external credentials;
- not started.

Never claim that a feature, migration, deployment, or release is complete without verifiable evidence.
