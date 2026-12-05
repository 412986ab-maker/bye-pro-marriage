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

## Account-state authorization overlay — unresolved blocker

هذه المصفوفة تصف الأدوار والموارد فقط؛ ولا تعني أن صلاحيات صاحب الحساب تبقى متاحة في كل حالة حساب. يجب تطبيق تقاطع مستقل بين الدور وحالة الحساب والميزة والدولة وسياق المورد.

الحالات الفيزيائية الحالية في قاعدة البيانات هي:
- `active`
- `restricted`
- `suspended`
- `closed`

لا تُستنتج من هذه التسميات وحدها صلاحيات القراءة أو التعديل أو تسجيل الدخول أو الجلسات أو النشر أو الطلبات أو المحادثات أو الصور أو الإشعارات. كما لا يجوز افتراض أن `restricted` يعني منعاً كاملاً أو أن `suspended` يسمح بوظائف محددة.

**D-061 مفتوح ويمنع التنفيذ:** يلزم اعتماد مصفوفة حالة × قدرة × مسار API/عميل، مع تحديد أثر تغيير الحالة على الجلسات القائمة والتحديث وإبطال الرموز والبيانات المخزنة مؤقتاً والموارد التابعة. حتى إغلاقه، لا تُضف حظراً شاملاً أو استثناءات جزئية بالتخمين.

### Current implementation observation

وفق مراجعة المصدر `docs/09-engineering/PHASE2_SECURITY_SOURCE_REVIEW.md`:
- مسارات العضو الحالية تتحقق من Bearer token وتستخرج هوية الحساب من Auth UUID الموثق.
- لا يظهر حالياً فحص صريح لـ `user_accounts.account_status` قبل مسارات `/me` و`/me/membership-code` و`/me/profile`.
- سياسات RLS الحالية الموثقة تقيّد الصفوف بمالكها، لكنها لا تضيف شرط حالة الحساب.
- هذا وصف للفجوة الحالية، وليس موافقة على سلوك جديد أو دليلاً على وصول عابر بين الحسابات.

لا تُعدّل API أو RLS أو إعدادات Auth قبل اعتماد D-061 وتصميم بوابة تفويض مركزية واختبارات موجبة وسالبة لكل حالة.

## متطلبات الاختبار
اختبارات سلبية لكل صف: التأكد من أن الدور غير المصرح لا يستطيع الوصول عبر API أو SQL أو رابط ملف مباشر.

بالإضافة إلى ذلك، يجب اختبار تقاطع الدور مع كل حالة حساب فعلية على مستوى API وRLS/Storage والجلسات، بعد اعتماد D-061. لا تعتبر اختبارات الملكية وحدها دليلاً على تطبيق صلاحيات الحالة.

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
