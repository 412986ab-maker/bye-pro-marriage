# SECURITY ARCHITECTURE
الإصدار: 1.0-draft

## نموذج التهديد
الأصول الحساسة: بيانات الهوية والعمر، الصور، بيانات الاتصال، المحادثات، جلسات الدخول، بيانات البلاغات، صلاحيات الإدارة، وسجلات التحقق.

التهديدات: الاستيلاء على الحسابات، كشف البيانات، الوصول الأفقي بين المستخدمين، إساءة استخدام الموظفين، scraping، spam، رفع ملفات ضارة، تزوير الطلبات، والتحايل على حالات الموافقة.

## المصادقة والجلسات
- استخدام مزود مصادقة موثوق.
- حماية الجلسات وتجديد الرموز وإبطالها.
- تحديد معدل المحاولات وOTP.
- عدم تسجيل كلمات المرور أو الرموز أو أسرار الجلسات.
- دعم إجراءات استرداد حساب آمنة.

## التفويض
- مبدأ أقل صلاحية.
- التحقق في الخادم من ملكية المورد وسياق الطلب.
- RBAC للإدارة مع صلاحيات دقيقة.
- سياسات RLS واختبارات سلبية وإيجابية.
- لا تعتمد على إخفاء عناصر الواجهة.

## حماية البيانات
- TLS أثناء النقل وتشفير التخزين لدى المزود.
- إدارة الأسرار خارج GitHub والكود والعميل.
- فصل بيانات الهوية عن الملف العام.
- عدم تضمين البيانات الحساسة في سجلات التحليلات.
- روابط مؤقتة للصور الخاصة.
- فحص الملفات ونوعها وحجمها قبل التخزين والعرض.

## حماية API
- التحقق من المدخلات والمخرجات.
- حدود معدل واكتشاف إساءة الاستخدام.
- منع IDOR وmass assignment.
- حماية CSRF عند استخدام cookies.
- CORS محدود.
- رسائل أخطاء لا تكشف تفاصيل داخلية.
- idempotency للعمليات الحساسة.

## الإدارة والتدقيق
- لوحة المالك ليست لوحة عضو بصلاحيات مخفية؛ هي control plane منفصل وفق `docs/01-foundation/OWNER_CONTROL_PLANE_SPEC.md`.
- لا تنفذ أي عملية owner قبل تحقق JWT وAuth UUID registry وMFA/step-up، ولا قبل وجود سجل تدقيق append-only.
- لا ترسل service_role إلى العميل؛ الخدمات المميزة تبقى في backend وتطبق فحص المورد والغرض والحالة وبلد الإطلاق وRLS.
- وصول المالك للهوية والرسائل الخاصة ليس عاماً؛ أي وصول استثنائي يجب أن يكون case-scoped ومؤقتاً ومسبباً ومدققاً.
- MFA لحسابات الإدارة.
- فصل المهام الحساسة.
- تسجيل عمليات العرض والتعديل والتصدير والحذف.
- مراجعة دورية للصلاحيات.
- عدم استخدام حساب إداري مشترك.

## الاستجابة للحوادث
اكتشاف → احتواء → حفظ الأدلة → تقييم الأثر → إخطار حسب المتطلبات القانونية → معالجة → مراجعة ما بعد الحادث.

## متطلبات ما قبل الإطلاق
مراجعة threat model، اختبار اختراق مستقل مناسب للنطاق، فحص التبعيات، اختبار RLS، مراجعة إعدادات التخزين، اختبار النسخ والاستعادة، وخطة استجابة للحوادث.

## ملاحظة
هذه وثيقة تصميم وليست شهادة امتثال أو بديلاً عن مراجعة أمنية وقانونية متخصصة.


## Safety reports, blocks and moderation

The normative design is `docs/03-data/SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md`. Reports are allegations for review, not automatic findings. Reporter identity and case evidence are confidential; moderator access is assigned-case-only, least-privilege and audited. Blocks are enforced server-side across all relevant resource operations and suppress future discovery/new interactions in both directions. The effect on existing requests and conversations remains an explicit open decision (D-019).

No AI-only signal may independently impose a severe or consequential penalty. Owner status does not grant routine access to reports, identity evidence, private photos or messages. Do not collect report evidence or enable moderator operations until country-specific legal, staffing, retention, appeal, escalation and security controls are approved.


## Privacy fields and media capabilities

The normative contract is `docs/03-data/PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`. Private-by-default and field-level allowlists apply to every profile response. A marriage request is not consent to photos. Cross-member media access requires an exact server-authorized grant and a current check of account, profile, moderation, block and country policy.

Keep Storage private and owner-scoped. Never add broad authenticated read policies or public object URLs to enable sharing. A signed URL is a bearer capability until expiry; use a per-read authorization gateway if immediate revocation is required. Keep signing secrets server-only and exclude URLs/object secrets from logs.


## Data rights, deletion and backup integrity

Apply `docs/03-data/DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md`. Rights requests must be authenticated, server-authorized and audited. Exports are allowlisted and exclude credentials, secrets and unauthorized third-party data. Deletion must account for processors, media derivatives, caches, search indexes, backups and restore replay. Legal holds are narrowly scoped, reviewed and do not grant ordinary product access.


## Notification delivery and privacy

Apply `../03-data/NOTIFICATION_DELIVERY_AND_PREFERENCES_CONTRACT.md`. Push is a best-effort channel, not domain truth. Payloads are generic and contain no private message/profile/report/media content by default; deep links re-authenticate and re-check current authorization. Device tokens are sensitive credentials, not proof of consent or account identity.

## Audit and consent ledger

The normative design is `AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`. Sensitive actions require server-derived actors, minimized audit events, least-privilege audit reads and explicit consent versioning/withdrawal. Do not claim tamper-proof storage or broad audit coverage before implementation and integrity tests.


## Abuse prevention and platform integrity

Apply `../03-data/ABUSE_FRAUD_AND_PLATFORM_INTEGRITY_CONTRACT.md`. Keep anti-enumeration and abuse controls server-side, minimize telemetry, and separate signal, evidence, triage and policy decision. No device fingerprinting, third-party reputation feed, hidden shadow restriction or AI-only consequential penalty is authorized. Shared networks/devices, VPNs and accessibility tools are not proof of fraud.


## Account sessions and recovery

The normative design is `ACCOUNT_SESSION_AND_RECOVERY_CONTRACT.md`. The Auth UUID is the stable account identity; email, phone, membership code and client metadata do not grant ownership. Do not claim universal MFA, global session revocation or hardened recovery until provider configuration and end-to-end tests establish those behaviors.


## Account and profile lifecycle authorization

Apply `../03-data/ACCOUNT_AND_PROFILE_LIFECYCLE_CONTRACT.md`. State changes are server-side commands with actor/resource authorization, expected-state concurrency checks, policy version, idempotency and audit. Never expose generic client-writable status fields or infer authorization from a status label alone.


## Owner-exclusive AI integration administration

Per D-072, only the verified platform owner may administer AI monitoring integrations and their security scopes through the owner control plane. Provider connection changes, MCP tool grants/revocations, policy changes, credential rotation and emergency shutdown require server-side owner verification, MFA/step-up and audit. Moderators and support staff have no access to provider credentials or integration administration.

Owner-exclusive administration is not blanket content access. AI integrations receive only task-specific, allowlisted data after purpose and privacy authorization. Private messages, identity evidence, private photos and credentials are excluded from routine model context. Any exceptional case access must be case-scoped, time-limited, minimized and audited. External models cannot directly perform consequential enforcement, change roles, or mutate protected account/database state. Keep credentials server-side and provide immediate revocation independent of provider availability.

This is a design rule only; do not infer that owner MFA, an AI control panel, MCP integration or these enforcement controls are already implemented.
