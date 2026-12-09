# PROJECT MASTER PLAN
الإصدار: 1.1 | الحالة: خطة التنفيذ المعتمدة

## 1. الرؤية
إنشاء منصة عربية موثوقة للزواج الجاد، تمكّن البالغين المؤهلين من إنشاء ملفات واضحة، اكتشاف مرشحين مناسبين، وتبادل طلبات الزواج، ثم التواصل الخاص بعد موافقة الطرفين.

## 2. المنتجات
- موقع ويب متجاوب، مع صفحات عامة مناسبة لمحركات البحث.
- تطبيق Android مبني بـ Flutter.
- لوحة إدارة داخلية، مع حساب مالك/مدير منصة وحيد وصفحة رسمية مستقلة ولوحة تحكم خاصة بالمالك.
- Backend API موحد وقاعدة بيانات مركزية.

## 3. الجمهور والنطاق الجغرافي
المنصة مهيأة للدول العربية. يجب دعم اختلاف الدول والمدن والعملات والمناطق الزمنية واللغات والأنظمة المحلية. الإطلاق التشغيلي قد يكون تدريجياً بحسب جاهزية التحقق والدعم والامتثال المحلي.

## 4. المبادئ الحاكمة
- الجدية والكرامة والاحترام.
- الهوية والصدق مع حماية الخصوصية.
- أقل قدر لازم من جمع البيانات.
- الخصوصية الآمنة افتراضياً.
- الموافقة المتبادلة قبل التواصل الخاص.
- عدم بيع التوثيق أو الثقة.
- الشفافية في أسباب القرارات وحق الاعتراض.
- تصميم مركزي موثق، دون ترقيعات موضعية.

## 5. نطاق الإصدار الأول
### ضمن النطاق
التسجيل، التحقق من وسيلة الاتصال، التحقق من العمر والأهلية، ملف الزواج، تفضيلات الشريك، صلاحيات الصور، البحث، الاقتراحات الأولية، طلبات الزواج، الموافقة المتبادلة، المحادثات، الحظر والبلاغات، الإشعارات، لوحة الإدارة، سجل التدقيق، أدوات الخصوصية.

### خارج النطاق حالياً
- الدفع والاشتراكات وأي تكامل مع شركات الاتصالات أو المحافظ.
- مزادات أو هدايا أو عملات افتراضية.
- محادثة مفتوحة قبل قبول طلب الزواج.
- قرار آلي نهائي في الحظر أو التوثيق.
- ميزات المواعدة الترفيهية.
- إطلاق شامل في كل دولة قبل مراجعة المتطلبات المحلية.

## 6. رحلة المستخدم
زيارة ← تسجيل ← تأكيد وسيلة الاتصال ← إثبات الأهلية العمرية ← إنشاء الملف ← ضبط الخصوصية ← مراجعة ونشر ← اكتشاف وبحث ← إرسال/استلام طلب ← موافقة متبادلة ← محادثة خاصة ← إدارة مراحل التواصل ← إغلاق الطلب اختيارياً.

## 7. أنظمة المنتج
Membership، Authentication، Platform Owner، Owner Console، Profile، Preferences، Verification، Trust & Integrity، Search، Matchmaking، Marriage Requests، Communication، Privacy، Moderation، Regional، Notifications، Admin، Audit، Data Governance.

## 8. البنية التقنية المبدئية
- Web: Next.js + TypeScript.
- Android: Flutter + Dart + Riverpod.
- Data: PostgreSQL.
- Backend platform: Supabase كبداية مشروطة بمراجعة RLS والأمان والملاءمة التشغيلية.
- Storage: مخازن خاصة وروابط موقعة قصيرة العمر.
- Notifications: Firebase Cloud Messaging.
- Source control/CI: GitHub وGitHub Actions.

يجب تثبيت تفاصيل المعمارية وعقود API قبل إنشاء التطبيقات الفعلية.

## 9. معايير نجاح الإصدار الأول
- لا وصول غير مصرح به للملفات أو الصور.
- لا محادثة قبل الموافقة المتبادلة.
- كود عضوية فريد وغير قابل لإعادة الاستخدام.
- صلاحيات الإدارة والمالك مطبقة ومختبرة، والمالك مربوط بمعرف حساب ثابت لا بالبريد الإلكتروني.
- للمالك كود عضوية رسمي مميز وصفحة مستقلة، وتغيير بريده لا يغيّر صلاحياته أو هويته أو كوده.
- البلاغات والقرارات قابلة للتدقيق والاعتراض.
- اختبارات أمن وخصوصية وأداء ناجحة.
- الموقع والتطبيق يستخدمان قواعد العمل نفسها.
- نسخ احتياطي واختبار استعادة موثق.

## 10. مراحل التنفيذ المعتمدة

يُدار التنفيذ في ثماني مراحل رئيسية فقط. لا تُنشأ مراحل موازية للويب وAndroid؛ كل مرحلة تُنفذ على المنصتين وفق العقد نفسه.

1. **تثبيت الأساس التقني** — المستودع، الهوية، المصادقة، العضوية، الخادم الأساسي، قواعد البيانات والاختبارات.
2. **اعتماد الملف الزوجي** — الحقول النهائية، الاختيارية، التفضيلات، الخصوصية والجمهور لكل حقل.
3. **بناء الملف والتحقق والنشر** — إنشاء الملف وتعديله، التحقق من الهوية والعمر، المراجعة ودورة النشر.
4. **اكتشاف الأعضاء والبحث** — استعراض الأعضاء المؤهلين، التصفية، صفحات التفاصيل والتوافق.
5. **طلبات الزواج** — الإرسال والاستقبال والقبول والرفض والسحب والانتهاء ومنع التكرار.
6. **المحادثات والصور** — المحادثات بعد القبول المتبادل، الرسائل، المرفقات ومنح الصور وسحبها.
7. **الأمان والإدارة والذكاء الاصطناعي** — الحظر والبلاغات والإشراف والاستئناف والإشعارات ولوحات الإدارة والمالك وMithaq AI.
8. **الاختبار والإطلاق** — اختبار شامل، مراجعة أمنية، النسخ والاستعادة، إعداد الإنتاج والإطلاق التدريجي.

### 10.1 قاعدة إغلاق المراحل
تُغلق المرحلة عندما تُسلّم نتيجتها على الويب وAndroid، وتكون الخدمات المرتبطة بها متصلة فعلياً بالخادم، وتنجح اختبارات القبول والأمان، ويُحدّث سجل التنفيذ. وجود وثيقة أو تصميم أو اختبار لوظيفة مساعدة لا يُعد بديلاً عن تنفيذ الوظيفة أمام المستخدم.

### 10.2 حالة المرحلة الأولى — تثبيت الأساس التقني
- أساس المستودع والواجهات والمصادقة والعضوية وخط الجودة موجود على فرع التطوير.
- GitHub Actions run 490 اجتاز الوظائف الخمس على الالتزام `961a0828bec254088df5698bb36e971f26331df1`، بما فيها clean migration replay وpgTAP/RLS وتجربة rollback/reapply واختبار API المحلي المصادق.
- Supabase Preview متزامنة بنيوياً مع سلسلة المستودع: 13 migration مطبّقة وستة جداول عامة.
- Edge Function `api-v1` منشورة على Preview بالإصدار 2 مع `verify_jwt=true`، وتتضمن مسارات الحساب والملف والحظر.
- تمت مواءمة أرقام ملفات migrations الثلاثة مع الإصدارات الفعلية التي سجلتها Preview: `20261209172944` و`20261209173021` و`20261209173024`.
- RLS مفعّل على جدول الحظر؛ لا توجد منح مباشرة للجدول أو RPCs إلى `anon`، وتنجح اختبارات الإغلاق الآمن دون هوية مستخدم.
- ما زال إغلاق المرحلة مشروطاً باختبار API مصادق حي باستخدام حساب Preview تجريبي مخصص، وتجربة استعادة فعلية قابلة للتحقق. تحذير حماية كلمات المرور المسرّبة باقٍ لأن المؤسسة على خطة Free، والميزة تتطلب Pro أو أعلى.
- لم يحدث أي تغيير على Production أو دمج إلى `main`. الأدلة التفصيلية في `docs/09-engineering/STAGE_1_FOUNDATION_CLOSURE_REPORT.md`.

## Owner control plane
- لوحة المالك ومساحته الرسمية نظام منفصل عن تجربة العضو، ويُبنى وفق مواصفة `docs/01-foundation/OWNER_CONTROL_PLANE_SPEC.md`.
- صلاحية المالك مرتبطة بمعرّف Auth UUID الثابت فقط؛ لا البريد ولا رمز العضوية يمنحان صلاحية.
- لا تُفعّل عمليات الإدارة المتغيرة قبل MFA/step-up وسجل تدقيق append-only واختبارات منع الوصول الأفقي.
- المواصفة تصميم فقط؛ لوحة المالك وواجهات API الخاصة بها غير منشورة حتى الآن.

## 11. إدارة التغيير
كل تغيير جوهري يوثق في DECISION_LOG.md مع السبب والتأثير والبدائل. لا تعدل قاعدة أساسية دون تحديث الوثائق والاختبارات المرتبطة بها.

## 12. المخاطر المفتوحة
- اختلاف قوانين الخصوصية والتحقق بين الدول.
- توافر مزودي تحقق هوية موثوقين في كل دولة.
- حماية الصور والبيانات الحساسة.
- إساءة استخدام المنصة والاحتيال العاطفي أو المالي.
- تكلفة التخزين والإشعارات والدعم عند التوسع.
- متطلبات الاستضافة ومكان معالجة البيانات.

## 13. حالة الوثيقة
هذه وثيقة تأسيسية. التفاصيل القانونية والتشغيلية لكل دولة تحتاج مراجعة مختصة قبل إتاحة الخدمة فيها.

## Country and feature readiness
- Basic account registration is open to users from all Arab countries from the beginning; there is no single launch country or blanket nationality/country signup ban (D-070).
- Nationality is self-selected at registration. Residence is a separate optional field and must never be inferred from nationality, IP or device locale.
- Each country starts with its feature-readiness state as `not_assessed`. Unassessed countries may create basic private accounts/drafts, while publication, discovery, requests, messaging, identity processing and other affected features remain disabled until their own evidence gates pass.
- A registration restriction is permitted only when a documented country-specific rule explicitly applies to registration.
- The mandatory procedure is documented in `docs/01-foundation/COUNTRY_LAUNCH_READINESS_GATE.md`.

## Privacy and media access governance
- Field-level visibility is private by default and controlled independently of profile publication.
- Photo sharing requires a separate explicit grant to a specific member and selected media; accepting a marriage request does not grant photo access.
- The current private owner-only Storage baseline must remain until a reviewed server-side media delivery design and its revocation tests are approved.
- Normative design: `docs/03-data/PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`.


## Notifications, consent and audit governance

- All notification semantics and preferences are shared through the backend across web and Android; push is not domain truth and lock-screen payloads are generic by default.
- Consent is purpose- and scope-specific, versioned and withdrawable; it does not replace current authorization checks.
- Sensitive actions require server-derived, minimized audit events and least-privilege audit access.
- Normative references: `docs/03-data/NOTIFICATION_DELIVERY_AND_PREFERENCES_CONTRACT.md` and `docs/04-security/AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`.
- No provider SDK, token collection, consent capture or audit store is enabled by these design documents.


## Owner-approved execution constraints — 2026-12-07

The current execution must follow the owner-approved constraints in docs/01-foundation/OWNER_APPROVED_PROJECT_CONSTRAINTS.md:
- No paid hosting or paid third-party service may be activated without explicit owner approval.
- The central country catalogue is used for self-declared nationality; it is not a country launch allowlist. Residence remains separate and is never inferred.
- Build the required web and Android interfaces before launch consideration. Public release still requires real backend behavior, privacy/security controls and passing acceptance tests; mock-only flows do not count as complete.
- Do not merge to main, deploy, alter hosted Supabase, enable billable services, or distribute a production APK without separate owner approval.
- Report implementation, test evidence, documentation-only work and blockers as separate statuses.
