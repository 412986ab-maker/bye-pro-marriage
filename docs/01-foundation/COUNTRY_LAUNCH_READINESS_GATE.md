# COUNTRY LAUNCH READINESS GATE
Version: 0.1-draft
Status: mandatory feature-level operational/legal gate; basic registration is open across all Arab countries

## 1. Purpose

The platform is designed for Arabic-speaking members across multiple countries, but it must not assume that one legal, identity, privacy or safety policy applies everywhere.

This gate gives each country a separately reviewed feature-readiness record. By the product owner's D-070 decision, basic account registration is open across all Arab countries from the initial release; there is no single launch country or blanket country-based signup restriction. Nationality is selected at registration; residence, if collected, is a separate field. Country-specific evidence gates public profile publication, discovery, marriage requests, messaging, identity-data processing and other affected features. A basic account may remain private/draft until the relevant feature gates pass. A registration restriction is allowed only when a documented country-specific rule explicitly requires that narrow restriction.

This document is an operational control, not legal advice and not a statement that any country's laws have already been assessed.

## 2. Country lifecycle

Each country record follows one controlled lifecycle:

`not_assessed → assessment_in_progress → ready_for_staging → approved_for_limited_launch → active`

Additional feature states:
- `paused`: temporarily disable profile publication or selected member-facing features while an issue is reviewed; basic registration remains open unless a documented local rule specifically requires otherwise.
- `rejected`: a specific feature is not offered under the current product/legal model; this is not a blanket country signup ban.
- `retired`: a previously enabled feature has been removed pending reassessment.

Only an authorized country-configuration workflow can change these states. A client cannot choose or override a country readiness state.

### State meanings

| Feature-readiness state | Basic account registration | Profile publication | Discovery, requests and conversations |
|---|---|---|---|
| not_assessed | Open; new profiles remain private/draft | Blocked | Blocked |
| assessment_in_progress | Open; new profiles remain private/draft | Blocked | Blocked |
| ready_for_staging | Open; feature tests use controlled test accounts | Staging only | Staging only |
| approved_for_limited_launch | Open; approved feature cohort only | Eligible reviewed members in the approved cohort | Limited to approved features/cohort |
| active | Open | Enabled only for individually approved features | Enabled only for individually approved features |
| paused | Open unless a specific registration rule requires a pause | Hidden/restricted as required | New interactions paused as configured |
| rejected | Open unless a separate legal assessment prohibits account creation | Disabled for the rejected feature | Disabled for the rejected feature |
| retired | Open; existing accounts may remain private | Disabled pending reassessment | Disabled pending reassessment |

The country state is a feature-readiness control, not a nationality/residence filter. No profile or interaction feature is enabled on a “best guess” basis.

## 3. Mandatory readiness evidence

Each gate below must have an owner, reviewer, evidence reference, policy version, decision date and next review date. Evidence itself may be confidential; the country readiness record stores a reference and decision, not unrestricted copies of legal or identity documents.

### 3.1 Legal operating scope

- Document the service model and the exact features enabled in the country.
- Obtain a country-specific legal review of online matchmaking/marriage-related services, advertising, consumer obligations, terms, consent and complaint handling.
- Identify any licensing, registration, local representative or regulator-notification requirement that applies to the actual service model.
- Define prohibited activity, notice requirements and the local process for lawful requests.
- Record explicit feature-level restrictions; do not rely on a generic “country enabled” boolean.

### 3.2 Age and identity eligibility

- Record the legal and product age threshold approved for the country and its authoritative legal source/version.
- Platform minimum is 18. If an applicable launch-country rule or approved platform rule requires a higher threshold, use the higher threshold.
- Record how age eligibility is checked, which evidence is accepted, what result is retained, the validity period, correction route and appeal route.
- Verify identity using a method actually available and suitable for the country. Do not claim coverage before provider testing and security review.
- Store the minimum result needed for eligibility. Do not expose date of birth, identity document contents or provider evidence in discovery.
- Define what happens when identity data is inconclusive, expired, inconsistent or suspected to be fraudulent.

**Fail-closed rule:** if the applicable age threshold, accepted verification method or review process is unknown, the user may create only a basic private account/draft; any registration step that itself requires the missing check, and all public profile publication and member-to-member interactions, remain blocked until the rule is verified.

### 3.3 Privacy and personal-data governance

- Identify the data controller/operator roles and any processors used for Auth, hosting, analytics, email, identity verification, media scanning and support.
- Map data categories, purposes, lawful basis/consent requirements, data subjects' rights and contact channel.
- Assess data residency, cross-border transfer, subcontractors and onward-transfer restrictions.
- Set retention and deletion periods separately for identity cases, photos, reports, messages, audit/security records, backups and support tickets.
- Define export, correction, deletion, objection and consent-withdrawal workflows.
- Review incident/breach notification duties, required records and responsible contacts.
- Verify that the country-specific privacy notice and terms are available in understandable Arabic and any required additional language.

### 3.4 Safety, moderation and support

- Provide report and block paths, accessible help text and a tested response process.
- Define escalation for threats, coercion, blackmail, impersonation, underage concerns and imminent safety risks.
- Record whether local emergency or support contacts are needed; do not invent emergency numbers or promise a response capability that does not exist.
- Define human-review coverage, moderator training, evidence handling and confidentiality.
- Make consequential moderation decisions reviewable and appealable.
- Keep AI signals as triage only; legal eligibility, identity approval, suspension and other consequential outcomes require the appropriate trusted workflow and human review.

### 3.5 Identity, messaging and media operations

- Verify that email delivery, account recovery and deep-link redirects function in the target country and device conditions.
- Verify any phone/SMS provider's coverage, deliverability, sender registration and privacy terms before enabling phone-based flows.
- Test private image upload, quarantine, malware/content scanning, approval, short-lived access, revocation and deletion.
- Confirm that photo permissions are explicit, scoped and revocable.
- Ensure conversations are unavailable until the platform's mutual-acceptance rule is satisfied.
- Validate abuse rate limits and support procedures with the real provider environment.

### 3.6 Local catalogues and product wording

- Validate the country's ISO code and Arabic/English display labels.
- Validate supported cities from a documented, maintainable source; city availability must not expose precise location.
- Review country-specific labels and marriage-related terminology with native-language reviewers.
- Avoid inferring religion, ethnicity, legal status, income or other sensitive traits from country/city.
- Any culturally specific optional field must have a stated purpose, controlled visibility and a policy review.

## 4. Required approval record

A country cannot proceed to `ready_for_staging` until every mandatory item has:
- status `pass`, `not_applicable_with_reason` or `blocked`;
- named accountable owner and independent reviewer;
- evidence reference and policy version;
- date reviewed and next review date;
- documented mitigations and residual risks.

`not_applicable` must include a reason and reviewer; it is not an unchecked shortcut.

A country can proceed to `approved_for_limited_launch` only after:
1. All legal, age, privacy, security and operational critical gates pass.
2. The relevant country-specific terms, privacy notice and consent screens are published.
3. A production-like staging test verifies signup, confirmation, account recovery, age/identity gating, privacy controls, report/block, deletion and support.
4. RLS/API authorization tests include members in that country and cross-country negative cases.
5. Rollback and pause controls have been exercised.
6. An authorized independent reviewer records the limited-launch decision.

Full `active` status additionally requires limited-launch monitoring and documented sign-off.

## 5. Feature-level country controls

Country readiness is not a universal permission to enable every feature. Each feature needs its own allow/deny configuration:

| Feature | Country gate |
|---|---|
| Registration | legal operating scope, minimum age, privacy notice and available Auth channels |
| Profile publication | verified eligibility, approved fields, local policy and moderation capacity |
| Discovery | published eligible profiles, approved field projection and rate limits |
| Photo sharing | approved private storage, consent, scanning, grants and revocation |
| Marriage requests | approved request rules, age/identity gates, abuse prevention and support |
| Messaging | valid mutual acceptance, participant isolation, block and safety controls |
| Verification | confirmed provider coverage, transfer assessment and evidence retention |
| Account export/deletion | local rights and retention/legal-hold process |
| Analytics/notifications | purpose, consent/notice, vendor and transfer assessment |

If a country is paused, feature configuration defaults to the safer state. Existing accounts and records follow the country's documented continuity, notice, deletion and legal-hold rules; do not silently migrate users into another country's policy.

## 6. Enforcement architecture

- Country catalogues and launch status are server-owned.
- The server resolves a member's relevant country from verified account/profile data according to an approved rule; it does not trust arbitrary client flags.
- Each endpoint that creates, publishes, discovers, uploads, grants, requests or messages evaluates the required country and feature gates server-side.
- API responses must not expose internal readiness notes, legal analysis or provider secrets.
- RLS remains the data access boundary; country gating does not replace ownership, consent, block, resource state or audience checks.
- Administrative changes require an authorized owner/admin identity, a reason, policy version, timestamp and audit event.
- If the country policy service is unavailable or the country state is unknown, sensitive operations fail closed.

## 7. Reassessment triggers

A country must return to `assessment_in_progress` or `paused` when:
- relevant law, regulator guidance or court interpretation changes;
- identity, hosting, email/SMS, analytics or storage provider changes;
- a material privacy/security incident occurs;
- verification coverage or support capacity is lost;
- the platform changes the data fields, publication flow, media grants or messaging scope;
- an audit finds that an approval was incomplete or its evidence expired.

Review intervals must be set by the responsible legal/privacy reviewers, not invented as a universal legal period.

## 8. Initial rollout rule

- All countries start as `not_assessed`.
- No Arabic-speaking country is presumed approved.
- Staging may use synthetic accounts and non-production test data only.
- The first live country must complete the full readiness record before registration or profile publication is enabled.
- Country expansion is one reviewed country at a time; it is not activated by adding a row to the country catalogue.

## 9. Open decisions before database freeze

1. Who provides and maintains the country-specific legal review and authoritative age-rule source.
2. Which identity provider(s) can lawfully and operationally serve each launch country.
3. Data-hosting region, processor contracts and transfer mechanism for each country.
4. Retention periods and legal-hold rules by data category and jurisdiction.
5. Support coverage, escalation model and required local contacts by country.
6. Which features, if any, will be disabled in a country even after registration opens.

Until these are decided and evidenced, the country remains unavailable for live member registration and profile publication.


## 10. Identity and age verification contract

Country-specific verification implementation must follow `docs/03-data/IDENTITY_AND_AGE_VERIFICATION_CONTRACT.md`. The contract distinguishes the legal/product age threshold, identity assurance, optional policy-driven liveness, provider assessment, platform decision and human review.

For each country and feature, the readiness record must include an authoritative legal source and reviewed interpretation, the approved threshold, provider coverage and evidence classes, required assurance, validity/reverification, appeals, retention/deletion, residency/transfer and operational review capacity. The platform minimum is 18; any higher applicable approved threshold controls. If the rule or its source is unknown, the country/feature remains blocked. No global fallback or assumed Arab-country threshold is permitted.

Provider outage, missing/stale policy, inconclusive evidence or country mismatch must fail closed for sensitive operations. This addition does not assess or approve any country.


## 11. Safety reporting and moderation readiness

Every country must assess the report categories, prohibited-conduct definitions, legally required notices/escalations, moderator language and staffing coverage, evidence handling, retention/deletion/legal-hold, appeal rights/timelines and any imminent-risk operating procedure described in `docs/03-data/SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md`.

Do not enable reports that imply a staffed response capability the platform does not have. Do not publish emergency contact details or promise emergency intervention without verified country-specific evidence. Unknown legal duties, absent review capacity or unapproved evidence handling keep the affected feature blocked. This section does not approve any country or operating SLA.


## 12. Privacy and media-sharing readiness

Before enabling profile-field visibility or photo sharing in a country, assess the requirements in `docs/03-data/PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`: lawful basis/consent notice, field-level audiences, recipient-specific grants, withdrawal, media delivery and revocation guarantees, download/copy disclosures, image moderation, storage/processing residency, cross-border transfer, retention/deletion and legal hold.

No country is approved for photo sharing by this section. Unknown consent, storage, residency or deletion requirements keep the relevant media feature disabled.


## 13. Data rights and retention readiness

Each country readiness record must assess the applicable rights, notices, response timelines, retention/deletion rules, legal holds, data export, processor/subprocessor deletion, backup expiry, residency and cross-border transfer under `docs/03-data/DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md`. Unknown rules or unresolved operational ownership keep the affected data collection/feature blocked.


## 14. Notifications, consent and audit readiness

Before enabling push, email or consent-dependent features in a country, review notification categories, privacy-safe lock-screen content, optional versus mandatory notices, localization, withdrawal, provider/subprocessor processing and retention under `docs/03-data/NOTIFICATION_DELIVERY_AND_PREFERENCES_CONTRACT.md` and `docs/04-security/AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`. Confirm audit access/oversight, notice versioning and country-specific retention. Unknown provider, consent or audit obligations keep the feature disabled.


## 15. Abuse prevention and moderation readiness

Before enabling member discovery, requests, messaging or media in a country, approve the abuse taxonomy, country-specific identity/fraud rules, human review language coverage, escalation and appeal operations, privacy-safe telemetry, notice rules and retention under `docs/03-data/ABUSE_FRAUD_AND_PLATFORM_INTEGRITY_CONTRACT.md`. Unknown operational ownership or absent review capacity keeps the affected feature disabled.
