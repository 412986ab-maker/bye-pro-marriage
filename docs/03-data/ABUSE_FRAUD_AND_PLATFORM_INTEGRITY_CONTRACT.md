# ABUSE, FRAUD & PLATFORM INTEGRITY CONTRACT

Version: 0.1-draft  
Date: 2026-12-05  
Status: normative design contract; no risk scoring, automated enforcement, device fingerprinting or new data collection approved  
Applies to: registration, identity assurance, profiles, discovery, marriage requests, conversations, media, notifications, web and Android

## 1. Purpose and authority

Define a consistent, proportionate and privacy-preserving framework to prevent fake accounts, impersonation, scams, harassment, scraping, spam, coercion and coordinated abuse while protecting legitimate members from false positives.

Read with:
- `IDENTITY_AND_AGE_VERIFICATION_CONTRACT.md`
- `PROFILE_PUBLICATION_AND_DISCOVERY_CONTRACT.md`
- `SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md`
- `PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`
- `DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md`
- `NOTIFICATION_DELIVERY_AND_PREFERENCES_CONTRACT.md`
- `../04-security/SECURITY_ARCHITECTURE.md`
- `../04-security/AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`
- `../01-foundation/COUNTRY_LAUNCH_READINESS_GATE.md`
- `../01-foundation/DECISION_LOG.md`

This is a design contract only. It does not authorize new telemetry, device fingerprinting, third-party reputation feeds, automated penalties, account suspension, or country launch.

## 2. Threat model and protected interests

Threat classes include:
- fake, duplicate, synthetic or coordinated accounts;
- impersonation, stolen photographs, manipulated media and misrepresented identity;
- underage access, age misrepresentation and attempts to bypass verification;
- romance scams, financial solicitation, extortion, coercion and off-platform fraud;
- harassment, stalking, threats, unwanted contact and repeated boundary violations;
- spam, unsolicited bulk messaging, scripted account creation and automated engagement;
- scraping, enumeration, profiling and unauthorized collection of member data;
- malicious links, malware, account takeover and social engineering;
- collusion, ban evasion and abuse of reports or appeals;
- insider misuse, unauthorized moderator access and abuse of privileged tools.

Protect member safety, privacy, due process, identity evidence, account security, platform availability and the integrity of marriage-request decisions. A signal is not proof; a report is not a finding; a model score is not a verdict.

## 3. Risk signals and evidence boundaries

Potential signals may include:
- repeated verified identifiers or evidence of identity reuse, handled only by the approved verification workflow;
- inconsistent or suspicious account/profile changes;
- repeated unsolicited contact patterns or high-volume actions;
- recipient feedback and substantiated safety reports;
- known abuse patterns in messages or media, only where lawful, disclosed and explicitly approved;
- technical abuse indicators such as request velocity, endpoint failures or automated access patterns;
- confirmed account compromise or credential abuse;
- provider verification outcomes and their freshness/status, not raw documents.

Every signal must document source, reliability, freshness, known error modes, affected countries/features, lawful purpose, access restrictions and retention. Avoid collecting data merely because it might someday improve a model.

Do not use protected traits, religion, ethnicity, nationality, disability, gender, relationship status, language, location, income or other sensitive characteristics as proxies for trustworthiness or risk. Country policy may gate legal eligibility/features but must not become an unexplained risk score.

Do not infer fraud from a single device, shared household/network, travel, VPN, accessibility tool, low activity, refusal to share photos, or use of privacy controls. Shared networks and devices are common and are not identity proof.

## 4. Layered prevention controls

### 4.1 Account and identity assurance
- Enforce the approved country-specific age and identity decision before gated features.
- Treat provider output as evidence input, not the platform decision.
- Bind membership identity to the stable authenticated account, not email or client-supplied member code.
- Prevent duplicate membership-code issuance and unauthorized account linking.
- Provide secure recovery and session revocation; account recovery must not weaken identity checks.
- Do not create a second account automatically when a member changes email, device or phone.

### 4.2 Profile authenticity and media
- Require member attestation for profile information and clear correction/report pathways.
- Use media safety and impersonation review only under an approved, disclosed process.
- Do not claim reverse-image search, deepfake detection, liveness or forensic authenticity unless a vetted provider and test evidence exist.
- Do not expose private images to broad moderation or automated processing.
- Keep media owner-controlled and apply the private media access contract.

### 4.3 Contact and messaging abuse
- Apply server-side authorization and approved usage controls to requests, messages, invitations and attachments.
- Prevent repeated unsolicited actions and recipient-targeted harassment.
- Provide block/report affordances and safe exit paths.
- Keep limits configurable by risk and country policy; do not invent numerical thresholds in this contract.
- Do not silently suppress legitimate communication based only on an opaque model score.

### 4.4 Scraping and enumeration
- Return allowlisted, minimized discovery DTOs and cursor-bound results.
- Avoid exposing membership codes, Auth UUIDs, private fields, contact details, media object keys or internal risk state.
- Apply server-side request controls, pagination protections, anomaly monitoring and anti-enumeration responses.
- Do not rely on client-side hiding, robots directives or obscured buttons as access control.
- Do not reveal whether a hidden, suspended, blocked or nonexistent account exists through differentiated errors.

### 4.5 Account and session security
- Use platform authentication, secure recovery, session revocation and step-up checks for sensitive actions.
- Detect suspicious credential/session events without storing secrets in telemetry.
- Do not fingerprint devices by default. Any device-risk feature requires a separate privacy/security assessment, minimal collection, retention and country approval.
- Do not trust client timestamps, device identifiers, app integrity claims or locally computed risk values as authoritative evidence.

## 5. Risk assessment and decision model

Separate:
1. raw signal;
2. normalized evidence with source and confidence limitations;
3. triage priority;
4. policy evaluation;
5. human or explicitly approved automated decision;
6. member notice and appeal;
7. review outcome and audit.

Risk categories and severity definitions must be approved, explainable to reviewers and tied to concrete harms. No numeric score, threshold, weighting, model, vendor or automatic penalty is selected here.

AI may help classify queues, identify duplicate patterns or summarize evidence only after a lawful purpose, data minimization, security review and evaluation are approved. AI must not independently determine identity, age, fraud guilt, permanent suspension, financial misconduct or other consequential outcomes.

A model output must include uncertainty and provenance for reviewer use. Reviewers must be able to disregard it. Evaluate false positives/negatives across relevant languages, dialects, countries, accessibility needs and legitimate usage patterns.

## 6. Proportionate enforcement and due process

Possible actions, subject to approved policy:
- no action / close with rationale;
- member guidance or warning;
- request additional verification;
- temporary feature-specific restriction;
- temporary account restriction;
- removal or limitation of a specific profile/media item;
- confirmed account suspension or termination under approved authority;
- urgent safety escalation where a credible imminent threat process exists.

Each action must specify:
- evidence and policy basis;
- authorized decision-maker and separation of duties;
- scope, duration and review/expiry condition;
- member-facing reason at a safe level of detail;
- appeal path, reviewer independence and outcome;
- impact on requests, conversations, grants, messages and data rights;
- audit event and retention class.

No action may be based solely on report count, competitor/third-party accusation, unreviewed AI score, protected characteristic or unverified external claim. Avoid revealing reporter identity, detection logic or details that enable evasion.

Urgent restrictions may be necessary to protect members, but require a defined authority, minimum scope, prompt review and appeal path. No emergency response time or staffing promise is assumed.

## 7. Reports, blocks, appeals and anti-abuse

Use `SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md` for report intake, case workflow and bilateral block semantics. Reports are allegations, not findings.

Protect the reporting member from retaliation and report abuse:
- rate controls must not prevent a good-faith urgent safety report;
- malicious or knowingly fabricated reports require evidence and human review;
- repeated reports must not automatically increase punishment;
- report status notifications must not disclose confidential evidence or reporter identity;
- appeals must not be reviewed solely by the original decision-maker where independent review is required.

The precise effect of blocks on existing requests/conversations remains open under D-019. Do not invent that behavior here.

## 8. Human review operations

Before enabling moderation, define:
- reviewer roles, training, language coverage and country coverage;
- case assignment and conflict-of-interest controls;
- access to the minimum evidence for a specific case;
- escalation categories and specialist support;
- quality assurance and second review for high-impact decisions;
- reviewer wellbeing and exposure controls for disturbing content;
- case queue ownership, backlog monitoring and service continuity;
- member communications and appeal handling.

A platform owner role does not grant routine access to private messages, galleries, identity evidence or report content. Exceptional access must be case-scoped and audited under the audit/consent contract.

## 9. Privacy, data rights and retention

All signals, risk assessments, model outputs, reports, evidence, reviewer notes and enforcement records are personal or security-sensitive data. Each must have a documented purpose, source, sensitivity, country scope, access list, member-safe projection, correction/appeal treatment and retention/deletion schedule.

Apply `DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md`. Do not retain every signal indefinitely or copy raw message/photo/identity contents into generic risk logs. Legal holds must be narrow and approved.

No device fingerprint, biometric template, contact-book upload, social graph import, cross-site tracking, hidden location collection or third-party data broker feed is authorized by this contract.

## 10. Notifications and member transparency

Member notices follow `NOTIFICATION_DELIVERY_AND_PREFERENCES_CONTRACT.md` and must not disclose detection methods, reporter identity, private evidence or other members' information.

Provide understandable notices when an action materially affects account access or profile visibility, subject to safety and legal constraints. Explain the action category, affected feature, review/expiry status and appeal route without publishing evasion-sensitive rules.

Do not claim an account is verified, safe, authentic or fraud-free merely because automated checks passed.

## 11. Required test matrix

Before implementation approval, test:
- duplicate account and membership-code collision handling;
- email change does not change account identity;
- client cannot forge verification/risk/moderation status;
- shared IP/device/VPN/accessibility use does not alone cause a penalty;
- anti-enumeration across hidden, blocked, suspended and nonexistent accounts;
- scraping, cursor replay, bulk request and messaging abuse controls;
- recipient-specific block and current-state authorization;
- report spam does not auto-suspend a target or suppress urgent good-faith reports;
- AI/model failure or unavailable provider fails safely without arbitrary penalty;
- false-positive appeal and independent review paths;
- moderator least privilege, case scoping and audit-of-audit;
- no risk signals or private evidence leak into discovery DTOs, notifications or generic logs;
- country policy, localization and dialect evaluation;
- deletion, retention, legal hold and backup restore behavior;
- web/Android parity and race conditions around concurrent restrictions.

## 12. Decisions required before implementation

1. Abuse taxonomy, harm/severity definitions and evidence standards.
2. Registration and account-linking duplicate policy.
3. Verification provider and country-specific requirements.
4. Allowed technical telemetry and privacy-preserving anti-scraping controls.
5. Whether any device-risk signals are necessary and lawful.
6. Contact/request/message rate policies and exception paths.
7. Human moderation staffing, language coverage, training and escalation.
8. Restriction catalogue, authority, review/expiry and appeal timelines.
9. AI use cases, datasets, evaluation, bias testing and human oversight.
10. Notice/transparency rules and safe disclosure boundaries.
11. Retention/deletion and legal hold for each signal/evidence class.
12. Emergency response and credible imminent-harm procedure.
13. Country launch requirements and operational ownership.

No numeric thresholds, risk scores, provider, staffing level, response deadline, retention duration or legal interpretation is assumed.

## 13. Implementation boundary and completion rule

Repository inspection confirms that current `api-v1` supports authenticated `/me`, `/me/membership-code` and `/me/profile` operations only. The repository has design contracts for identity verification, publication/discovery and safety reports/blocks, but no operational verification, discovery, messaging, report intake, moderation, risk engine, anti-scraping service or enforcement API in this function.

Until the decisions above are approved:
- do not add risk-score fields, device fingerprinting, new telemetry or third-party reputation feeds;
- do not add automated suspension or hidden shadow restrictions;
- do not add migrations, endpoints, UI or background scoring jobs;
- do not collect message/photo/identity evidence for model training;
- do not claim the platform currently detects or prevents fraud;
- do not enable launch for a country without its policy and reviewer readiness.

This contract is complete only when policy, country rules, approved fields, API/ERD, human operations, notice/appeal processes and privacy/security controls align, and adversarial plus false-positive tests pass from a clean environment.


## 14. Account security and recovery dependency

Account takeover, credential abuse, recovery fraud and session compromise must follow `../04-security/ACCOUNT_SESSION_AND_RECOVERY_CONTRACT.md`. Email/phone control, membership code, IP or device similarity alone must not establish ownership. Recovery and session revocation require provider-validated identity and auditable server-side transitions.
