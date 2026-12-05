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

## متطلبات الاختبار
اختبارات سلبية لكل صف: التأكد من أن الدور غير المصرح لا يستطيع الوصول عبر API أو SQL أو رابط ملف مباشر.


## Privacy and media authorization

The normative field/media model is `docs/03-data/PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`. Member-facing photo access requires an exact, current grant from the owner to the authenticated recipient for the requested media, plus all current country, account, profile, moderation and block gates. The owner may access their own media. No broad moderator/support/owner gallery access is implied.

Do not broaden Storage RLS to all authenticated users. Any server-side signer or media proxy must independently authorize every request and keep signing secrets server-side. Signed URLs remain usable until expiry; if immediate revocation is required, a proxy or equivalent per-read authorization is necessary.
