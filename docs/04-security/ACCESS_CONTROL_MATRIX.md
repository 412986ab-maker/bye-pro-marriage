# ACCESS CONTROL MATRIX
الإصدار: 1.0-draft

## القاعدة
كل صلاحية تمنح على الخادم، ويطبق مبدأ أقل صلاحية. هذه المصفوفة مبدئية وتحتاج تحويلها إلى سياسات RLS واختبارات آلية.

| المورد/العملية | صاحب الحساب | عضو آخر | مشرف محتوى | موظف تحقق | دعم | مدير نظام |
|---|---|---|---|---|---|---|
| تعديل الملف الخاص | نعم | لا | لا | لا | لا | لا افتراضياً |
| عرض الملف المنشور | حسب إعداداته | الحقول المسموحة | حسب الحاجة | لا | لا | لا |
| عرض الصور الخاصة | وفق صلاحية ممنوحة | وفق منحة صريحة | لا افتراضياً | لا | لا | لا |
| إدارة طلب الزواج | طلباته فقط | طلباته فقط | لا | لا | لا | لا |
| الرسائل الخاصة | مشارك بالمحادثة | لا | لا افتراضياً | لا | لا | لا افتراضياً |
| مراجعة البلاغ | لا | لا | ضمن التكليف | لا | حسب الدور | إشراف صلاحيات |
| مراجعة أدلة الهوية | لا | لا | لا | ضمن التكليف | لا | لا افتراضياً |
| دعم الحساب | بيانات محدودة | لا | لا | لا | الحد الأدنى | لا افتراضياً |
| إدارة الأدوار | لا | لا | لا | لا | لا | وفق إجراء محمي |

## ضوابط استثنائية
- أي وصول استثنائي لبيانات حساسة يحتاج سبباً موثقاً وموافقة حسب مستوى الحساسية.
- لا يسمح لحساب واحد بمراجعة واعتماد طلبه الخاص.
- لا تستخدم صلاحية superuser في المهام اليومية.
- كل قراءة أو تصدير حساس يسجل في audit log.
- تراجع الأدوار دورياً وعند مغادرة الموظف.

## Account-state authorization overlay — policy selected, implementation evidence staged

D-061 policy is selected and recorded in the current decision baseline. The server derives capabilities from the trusted `user_accounts.account_status` row; no client-supplied state is authoritative.

| Account state | Own account/profile read | Profile update | Member discovery/interactions | Shared media |
|---|---|---|---|---|
| `active` | Yes | Display name only through the current profile API | Only when every feature gate passes | Only with a current exact grant and all access gates |
| `restricted` | Yes, for account/support continuity | No | No publication/discovery or new member interactions | No |
| `suspended` | Yes, for account/support/appeal continuity | No | No | No |
| `closed` | No member features | No | No | No |
| Unknown/missing state | Deny all | No | No | No |

The shared implementation is `supabase/functions/_shared/account_capabilities.ts`. The authenticated `api-v1` route loads status from the account row using the verified Auth UUID and applies the capability result before serving `/me`, `/me/membership-code` and `/me/profile`. Local authenticated integration tests cover active, restricted, suspended and closed cases.

### RLS and Storage rollout boundary

The branch-only candidate migration `20261206121000_restrict_profile_client_update_scope.sql` adds direct database enforcement:
- authenticated profile UPDATE is limited to `display_name` and requires an active account;
- profile and membership-code owner reads are hidden after closure, while the account-status row remains available for the API's closed-account response;
- all four owner-only profile-photo Storage operations require an active account.

The migration has passed clean local replay, pgTAP and a down/up rollback rehearsal in GitHub Actions run [47624948361](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47624948361), commit `ffd3f23d33abf22ae6e228fc0fefe194d50d38f8`. It has **not** been applied to hosted Preview or Production; hosted column grants and policies remain unchanged until explicit deployment authorization.

### Remaining account-state work

- Session revocation, token lifecycle and MFA/AAL2 enforcement are not implemented by this helper or migration.
- Discovery, requests, conversations and shared-media endpoints do not yet exist; their feature gates remain pure policy helpers until their own schema, persistence and endpoint tests are approved.
- Rights, appeal and support workflows are not yet implemented.
- Every future endpoint, RLS policy, Storage route and session action must reuse the central decision and have positive/negative tests.

## متطلبات الاختبار

اختبارات سلبية لكل دور وحالة: التأكد من أن الدور غير المصرح لا يستطيع الوصول عبر API أو SQL أو Storage أو رابط ملف مباشر. الملكية وحدها لا تثبت صلاحية الوصول؛ يجب اختبار تقاطع الحالة مع المورد والميزة والجلسة.

## Privacy and media authorization

The normative field/media model is `docs/03-data/PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`. Member-facing photo access requires an exact, current grant from the owner to the authenticated recipient for the requested media, plus all current country, account, profile, moderation and block gates. The owner may access their own media. No broad moderator/support/owner gallery access is implied.

Do not broaden Storage RLS to all authenticated users. Any server-side signer or media proxy must independently authorize every request and keep signing secrets server-side. Signed URLs remain usable until expiry; if immediate revocation is required, a proxy or equivalent per-read authorization is necessary.



## Account capability policy selected for D-061 (2026-12-06)

This is the target authorization policy, not evidence that current API/RLS already enforces it:

| Account state | Member capabilities |
|---|---|
| active | Access own account/profile and only those publication, discovery, verification, request, conversation and media capabilities for which all independent gates pass. |
| restricted | Retain safe account access and the specific capabilities not named in the restriction; disable publication/discovery and new requests/messaging whenever the restriction concerns safety, identity or integrity. Every restriction must name its scope, reason category, review owner and expiry/review condition. |
| suspended | Suppress discovery and deny new interactions and media grants; revoke sensitive sessions/capabilities. Preserve only authenticated safety, appeal, support and legally required rights flows. |
| closed | Deny all member features and new interactions; retain only the narrowly approved deletion/status/rights flows and legally required records. |

Every route, RLS policy, Storage read and session must evaluate this centralized server-owned capability decision. The current API and RLS observations remain unchanged; implement only after endpoint × capability × storage × session tests and migration compatibility are approved.
