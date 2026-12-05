# ACCOUNT SESSION, AUTHENTICATION & RECOVERY CONTRACT

Version: 0.1-draft  
Date: 2026-12-05  
Status: normative security design; no new authentication factor, recovery channel, session policy or privileged workflow approved  
Applies to: member accounts, platform owner, support/moderation roles, web and Android clients

## 1. Purpose and authority

Define consistent authentication, session lifecycle, account recovery and security-change rules for the independent web and Android clients sharing one backend identity.

Read with:
- `SECURITY_ARCHITECTURE.md`
- `../01-foundation/PLATFORM_OWNER_ACCOUNT_SPEC.md`
- `../01-foundation/OWNER_CONTROL_PLANE_SPEC.md`
- `../02-architecture/SHARED_BACKEND_API_CONTRACT.md`
- `../03-data/ABUSE_FRAUD_AND_PLATFORM_INTEGRITY_CONTRACT.md`
- `../03-data/DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md`
- `AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`
- `../01-foundation/DECISION_LOG.md`

This document is a design contract. It does not change Supabase Auth settings, enable MFA, add recovery factors, create sessions tables, send OTPs or add authentication endpoints.

## 2. Identity invariants

1. The authenticated provider subject (stable Auth UUID) is the account identity.
2. Email, phone, display name, membership code, device, IP address and client-provided role are not account identity or proof of ownership.
3. Changing an email or phone contact method must not create a new member identity or change the permanent membership code.
4. Membership codes are public-facing identifiers only; they are never passwords, recovery secrets or authentication factors.
5. Owner identity remains bound to the provisioned Auth UUID in the private owner registry; email control alone never grants owner status.
6. Every API request derives the subject from a provider-validated session and performs resource authorization server-side.
7. Unknown, expired, revoked, malformed or unvalidated session state fails closed.

## 3. Authentication assurance

The platform must distinguish:
- primary authentication;
- verified contact channel (email/phone), which is not automatically a second factor;
- multi-factor authentication (MFA);
- recent step-up authentication for a sensitive action;
- recovery proof and recovery completion.

Do not describe email confirmation as MFA. Do not accept client flags such as `mfa=true`, `is_owner=true`, `verified=true` or a locally stored assurance level.

Required assurance must be risk- and action-specific. At minimum, privileged owner operations require the provider-supported strong MFA assurance specified in the owner control-plane contract. High-impact member actions may require step-up after the final threat and usability review. The exact provider claim, SDK method and freshness check must be verified against the pinned Supabase Auth version before implementation.

## 4. Session lifecycle

The approved session design must cover:
- session creation after successful authentication;
- access-token refresh and rotation behavior;
- expiry and reauthentication;
- explicit logout on one client;
- global/session-wide revocation after compromise or recovery;
- account disablement, suspension and deletion;
- password/contact/factor changes;
- owner or staff privilege changes;
- lost/stolen device and shared-device use;
- account switch on a shared browser or Android device.

The backend must check current account status and required assurance on sensitive operations; a previously issued token must not preserve access after the account or permission is revoked where the provider supports revocation checks. The implementation must document any provider revocation propagation delay and compensate for it on critical routes.

Client storage must use platform-appropriate secure storage for refresh credentials, avoid logging tokens, and clear local account-specific caches on logout/account switch. Web cookie/CSRF behavior and Android secure-storage behavior must be reviewed independently while preserving one backend identity model.

Do not store access/refresh tokens in app preferences, analytics, crash reports, URLs, deep links, push payloads or support tickets.

## 5. Account recovery

Recovery must prove control of the account through approved provider-supported channels and must not become a weaker path than normal authentication.

The future workflow must:
- use only verified recovery channels and provider-supported secure recovery operations;
- avoid disclosing whether an email/phone/account exists to an unauthenticated requester;
- protect against OTP guessing, replay, interception and excessive attempts;
- bind recovery completion to the intended Auth UUID;
- invalidate or rotate affected credentials and sessions according to the approved provider behavior;
- notify the account through safe channels when security-relevant recovery changes occur;
- provide a safe path when the member has lost access to every registered channel, without a hidden support bypass;
- record security-sensitive recovery transitions through the audit contract;
- preserve the permanent membership code and account identity after successful recovery.

No support agent, moderator or platform owner may simply set a new password, replace an email, disable MFA or transfer an account based only on a membership code, display name, screenshot or social claim.

## 6. Contact method changes

Changing email or phone must be treated as a security-sensitive operation:
- require a current authenticated session and the approved step-up/reverification;
- verify the new contact method before it becomes active;
- define how the old contact is notified, subject to safety/privacy review;
- protect against account enumeration and contact takeover;
- keep account identity and membership code stable;
- revoke or refresh sessions when the approved threat model requires it;
- audit the change without logging verification codes or full secrets.

The exact confirmation sequence, old-channel notification exceptions and recovery fallback remain open decisions.

## 7. MFA and privileged roles

- Owner, support, moderation and other privileged roles must use individual accounts, not shared credentials.
- MFA requirements must be enforced server-side using provider-validated assurance.
- Role grants, revocations and sensitive permission changes require step-up and audit.
- Owner recovery and loss-of-factor handling must use the independently reviewed owner recovery procedure.
- A member role cannot be escalated by changing client metadata, profile fields or JWT content.
- Support and moderators do not inherit owner capabilities.
- Emergency access must follow the case-scoped break-glass rules in the audit contract.

Do not assume that MFA is currently enabled for every account. The implementation status must reflect actual provider configuration.

## 8. Abuse controls and privacy

Authentication endpoints and recovery flows require server-side abuse controls, generic responses, replay protection, and monitoring that minimizes personal data.

Do not:
- use membership codes as login secrets;
- expose account existence in recovery responses;
- log passwords, OTPs, reset tokens, cookies or authorization headers;
- require device fingerprinting as a default factor;
- treat IP/device/network similarity as proof of account ownership;
- block legitimate accessibility tools, VPN use or shared networks without evidence and review;
- send sensitive recovery details in lock-screen notifications.

Rate limits, cooldowns, anomaly thresholds and escalation behavior must be set by a tested threat model and provider capacity review; this contract invents no numeric values.

## 9. Audit, notification and data lifecycle

Security events must follow `AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`: server-derived actor, minimal metadata, protected read access and no secrets in event payloads.

Security notifications follow `NOTIFICATION_DELIVERY_AND_PREFERENCES_CONTRACT.md`. Payloads must be generic by default and deep links must authenticate and re-check current account state.

Session metadata, recovery events, contact changes and security alerts follow `DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md` with a country- and category-approved schedule. Do not retain device/session history indefinitely by default.

## 10. Required test matrix

Before implementation approval, test:
- invalid, expired, revoked and malformed tokens;
- subject always derives from provider validation, never request body;
- membership code/email/phone cannot authenticate or grant ownership;
- email change preserves Auth UUID and membership code;
- recovery does not disclose account existence;
- OTP/reset replay, guessing, race and abuse controls;
- recovery invalidates affected sessions according to documented provider behavior;
- account suspension/deletion and role revocation block sensitive actions;
- client-forged MFA/owner/verified claims are ignored;
- owner endpoints deny insufficient or stale MFA assurance;
- shared-device logout/account switch clears private local state;
- web cookie/CSRF and Android secure-storage boundaries;
- no secrets in logs, URLs, notifications, analytics or crash reports;
- security notifications and audit events are generated from authoritative server events;
- country-specific recovery and data-rights behavior.

## 11. Decisions required before implementation

1. Supported primary authentication methods and provider configuration.
2. MFA enrollment and recovery factors for members and privileged roles.
3. Exact provider assurance claims and step-up freshness validation.
4. Access/refresh token lifetime, rotation and revocation behavior.
5. Web cookie/CSRF and Android secure-storage implementation.
6. Account recovery sequences, verified channels and lost-factor process.
7. Contact change and old-channel notification rules.
8. Session management UI and member-visible device/session metadata.
9. Rate limits, cooldowns, anomaly thresholds and abuse response.
10. Security event catalogue, audit retention and notification policy.
11. Owner recovery, staff role changes and break-glass authority.
12. Country-specific identity, consumer protection and privacy obligations.

No token lifetime, numeric limit, provider capability or legal deadline is assumed.

## 12. Implementation boundary and completion rule

Current repository configuration uses Supabase Auth with email confirmation enabled and signup enabled in local configuration. The current `api-v1` validates a bearer token with Supabase Auth and derives the authenticated user from the validated result. This does not prove that production MFA, session inventory, global revocation UX, hardened recovery workflows or step-up enforcement are configured.

Until decisions are approved:
- do not change hosted Auth settings or redirect allowlists;
- do not add recovery or session-management endpoints/UI;
- do not collect new device/session telemetry;
- do not claim universal MFA or global logout behavior;
- do not add custom credential storage;
- do not weaken email confirmation or recovery controls;
- do not modify owner provisioning or transfer authority.

This contract is complete only when provider capabilities are verified, settings are reviewed, field/API/owner contracts align, recovery and revocation flows are implemented, and cross-client/session/abuse tests pass.



## 13. Selected authentication and recovery policy — D-056 (2026-12-06)

Auth UUID remains the immutable account identity. MFA is mandatory for the platform owner, moderators, reviewers and any privileged role; step-up is required for sensitive privileged actions and security-critical member changes where supported. Email confirmation is not MFA. Member authentication must use only factors and assurance levels demonstrably supported by the configured provider; no custom or weaker fallback is permitted. Recovery and contact-method changes must be at least as strong as the primary authentication, notify the previous verified channel where possible, and revoke or re-evaluate sessions after suspected compromise. Do not trust client-supplied assurance claims.

Exact access/refresh lifetimes, rotation, retry thresholds, recovery wait periods and provider assurance semantics remain unselected until Supabase behavior and cross-client tests are verified. No hosted Auth setting or redirect configuration is changed by this policy.
