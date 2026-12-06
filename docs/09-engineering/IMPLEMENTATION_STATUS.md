# IMPLEMENTATION STATUS

آخر تحديث: 2026-12-06

## الحالة الحالية للفرع — 2026-12-06

المرحلة الأولى باقية أساس المنتج، وأعمال المرحلة الثانية انتقلت من التوثيق إلى تنفيذ ضوابط أمان محددة على فرع `implementation/phase-2-field-governance`.

**آخر تحقق كامل مؤكد:** GitHub Actions run [47628825291](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47628825291) على commit `c2200b0a59601728d77aa04fceeb8b5cd7803121` نجح في الوظائف الخمس: repository, API/Deno, web, Android/Flutter, database. شمل اختبارات سياسات المالك والإشعارات والطلبات والبلاغات والمشرفين والمحادثات والوسائط وحذف الحساب، وبناء الويب وتحليل/اختبار Flutter، وإعادة تطبيق migrations من قاعدة Supabase محلية نظيفة، واختبارات pgTAP/RLS، وتجربة migration down/up، واختبار API مصادق، ثم إيقاف Supabase المحلي.

**التنفيذ الموجود على الفرع:**
- بوابة قدرات الحساب `account_capabilities.ts` موصولة بمسارات الحساب والملف؛ الحالات active/restricted/suspended/closed/unknown لها نتائج محددة، مع اختبار API وRLS للقراءة الذاتية المسموحة والمنع المباشر.
- API الملف الشخصي والويب وAndroid موحّدة على الاسم المعروض فقط، مع رفض الحقول الجغرافية الحرة ومفتاح الظهور العام القديم.
- التسجيل على الويب وAndroid يجمع الجنسية بتصريح ذاتي من كتالوج مركزي لـ22 دولة عربية؛ لا تُستنتج الإقامة.
- migration مرشحة لتقييد الكتابة المباشرة على الملف، وإخفاء الملف وكود العضوية بعد الإغلاق، وتقييد Storage بالحساب النشط. اجتازت clean replay وpgTAP/RLS وdown/up rollback محلياً؛ لكنها ما زالت على الفرع ولم تطبق على Supabase المستضاف.
- أضيفت بوابات سياسات خادمية واختبارات مستقلة لطلبات الزواج، الانتقال بين حالاتها، أهلية العضو، الوصول إلى المحادثة، الحظر الثنائي، حذف سجل المحادثة، منح الصور، وصول المشرف الاستثنائي، البلاغات، نشر/إخفاء الملف، إغلاق الحساب وحذف بياناته، الإشعارات، ومالك المنصة.
- عولجت الحواف غير الموثوقة: مدة تهدئة الطلبات إعداد مركزي بلا قيمة افتراضية مخمّنة؛ البلاغ العاجل له مسار أولوية محدود؛ الحجز القانوني لا يعطل الإخفاء الفوري للحساب؛ صاحب الملف يستطيع إخفاء النسخة المنشورة، والإخفاء القانوني يتطلب مراجعاً مكلّفاً وبوابة قانونية موثقة؛ والقيم والتواريخ والهويات المجهولة تُرفض افتراضياً.

**ما لم يكتمل بعد:** بوابات السياسات المذكورة لا تعني وجود جداول أو خدمات مجال فعلية؛ لا تزال جداول/عمليات الطلبات والمحادثات والرسائل والبلاغات ومنح الصور والمراجعة البشرية وسجل التدقيق وoutbox الإشعارات وعمال الحذف غير منفذة. لم تُوصل هذه السياسات بعد بمسارات عضو لهذه المجالات. لا يوجد مزود هوية/إشعارات مفعّل، ولا إبطال جلسات عالمي أو MFA/step-up متكامل للمالك والمشرفين. تبقى مراجعة الدولة/القانون/المزود/التشغيل وقاعدة الحقول وD-069 بوابات إلزامية قبل جمع البيانات أو تفعيل أي ميزة.

## المرحلة الحالية
Phase 1 هي الأساس الموجود للإطلاق التقني، وقد بدأ تنفيذ ضوابط أمان Phase 2 على فرع التطوير. اختيار سياسات المنتج للقرارات السبعة عشر معتمد؛ لكن معظم نطاقات Phase 2 ما زالت في مستوى policy helpers/tests ولا توجد حتى الآن عمليات DB-backed لطلبات الزواج أو المحادثات أو التحقق أو الاكتشاف.

## ما أضيف إلى المستودع
- إعداد Supabase CLI المحلي وملف بيئة نموذجي آمن.
- موقع Next.js عربي متجاوب بنظام تصميم CSS مركزي، مع صفحات تسجيل ودخول بالبريد، callback لتأكيد البريد، وجلسة SSR محفوظة في cookies.
- صفحة `/account` تتحقق من JWT claims على الخادم ثم تعرض حالة الحساب ورمز العضوية من `GET /me` فقط؛ لا تستعلم عن جداول الحساب من المتصفح.
- صفحة الحساب تتضمن طلب تغيير البريد باستخدام Supabase Auth مع تأكيد البريد الجديد؛ لا يتغير UUID أو رمز العضوية أو صلاحيات المالك عند تغيير عنوان البريد.
- أضيفت صفحات استعادة كلمة المرور وتعيين كلمة مرور جديدة، مع رد محايد لا يكشف وجود البريد، وجلسة استعادة مثبتة قبل السماح بتغيير كلمة المرور.
- تطبيق Flutter Android مع Riverpod 3.5 وMaterial 3 عبر `material_ui` وثيم مركزي؛ أضيف Supabase Flutter لتسجيل/دخول البريد، بوابة جلسة، وشاشة حساب تقرأ `/me` عبر JWT، واختبار لنموذج رمز العضوية.
- جداول الحساب والعضوية والملف الأولي عبر migrations منفصلة.
- إنشاء حساب التطبيق والملف وكود العضوية تلقائياً بعد تسجيل مستخدم Auth.
- كود عضوية عشوائي فريد بصيغة `MRG-NNNN-NNNN`، مع قيد UNIQUE وإعادة محاولة عند التصادم.
- حصر محاولات توليد وتخصيص كود العضوية بعشر محاولات في كل مرحلة، ثم الفشل الآمن والتراجع الكامل لعملية التسجيل.
- حجز كود العضوية نهائياً عند حذف الحساب، دون إعادة استخدامه أو إبقاء ارتباطه بالحساب المحذوف.
- قيود DB تتحقق من الصيغة الرقمية `MRG-NNNN-NNNN` لبقية المستخدمين، والاستثناء الوحيد `MRG-PRO-0000` للمالك، واتساق حالة الرمز المحجوز.
- قيود انتقالية لطول اسم المدينة واشتراط وجود الدولة عند إدخال المدينة.
- RLS مفعّل وسياسات ذاتية فقط؛ لا توجد سياسة اكتشاف عامة.
- منح قاعدة البيانات للعميل محدودة، وتحديث الملف محصور بأعمدة محددة.
- عقد API موحد مقترح للويب وAndroid، وقاموس بيانات وERD ومواصفة خصوصية واحتفاظ.
- وثيقة بوابة تجميد مخطط المرحلة الثانية: `docs/03-data/PHASE2_SCHEMA_FREEZE.md`.
- أساس هوية مالك المنصة: سجل مالك أحادي خاص مرتبط بمعرف Auth UUID، وصفحة رسمية منفصلة، وكود محجوز مميز `MRG-PRO-0000`.
- مواصفة إدارة المالك والبريد: `docs/01-foundation/PLATFORM_OWNER_ACCOUNT_SPEC.md`.
- لا تمنح صلاحية المالك اعتماداً على البريد؛ البريد الأولي يستخدم فقط للتحقق خلال التهيئة مرة واحدة.
- Edge Function موحدة محلية باسم `api-v1` تنفذ `GET /me` و`GET /me/membership-code` فقط.
- الدالتان تتحققان من access token بواسطة `auth.getUser` ثم تستخدمان الرمز نفسه في عميل قاعدة بيانات خاص بالطلب وتحت RLS؛ لا تنشئان service-role client ولا تقبلان account ID من العميل.
- سياسة CORS تسمح بأصول محددة فقط من `APP_ALLOWED_ORIGINS`، وتقبل Android من دون Origin بشرط bearer token.
- مواصفة OpenAPI أولية لأربعة مسارات منفذة محلياً؛ بقية المسارات لا تزال مقترحات غير منشورة.
- اختبار تكامل CI ينشئ مستخدماً محلياً مؤكداً، يسجل الدخول، ثم يتحقق من استجابات `/me` ورمز العضوية والرفض الآمن للطرق والمسارات غير المدعومة وأصول CORS غير المسموحة.

## نتائج التحقق المؤكدة

### تشغيل سابق — قبل إضافة أساس المالك
- Workflow: [47525578265](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47525578265)
- Commit: `d3cafd3e115508a712b5ab53fc7c3a193d066da6`
- `repository-checks`: PASS.
- `database-tests`: PASS.
- تطبيق migrations الخمس على قاعدة محلية نظيفة: PASS.
- نتيجة pgTAP: `All tests successful`, `Files=1, Tests=35`, `Result: PASS`.

### النسخة الحالية بعد إضافة مالك المنصة
- migration السادسة أضافت سجل المالك وصفحته الرسمية وحجزت الرمز الأولي؛ migration السابعة حوّل رمز المالك إلى `MRG-PRO-0000` وفرض الرموز الرقمية لبقية المستخدمين.
- الاختبارات توسعت إلى 51 assertion، وتتضمن التهيئة التجريبية للمالك، وربط الرمز الخاص، وتغيير البريد مع بقاء UUID والصلاحية.
- نتيجة CI للنسخة الحالية على commit `6b1cc39646bbc3147ca78e358ddf2dc9008170b6` خضراء: 5 وظائف ناجحة، بما فيها 51 assertion واختبار API تكاملي وبناء الويب وAPK Debug.

## تغطية الاختبارات الحالية المخطط لها (55)
- إنشاء الحساب والملف وكود العضوية بعد Auth signup.
- تنسيق كود العضوية وعدم تكراره وعزل بيانات الأعضاء عبر RLS.
- حصر تحديث الملف في المالك والأعمدة المسموحة.
- منع العميل من تعديل حالات الحساب أو تدوير/حذف كود العضوية.
- حجز كود العضوية عند حذف الحساب ومنع إعادة استخدامه.
- اختبار تصادم حتمي وإعادة المحاولة.
- اختبار فشل التسجيل وتراجع السجلات الجزئية.
- اختبار استنفاد محاولات تخصيص الكود والتراجع الكامل.
- التحقق من أن رموز الأعضاء رقمية فقط، وقبول استثناء المالك `MRG-PRO-0000` فقط، ورفض الرموز الأبجدية العادية، واتساق دورة حياة الرمز وحقول المدينة.
- حجز كود المالك الخاص ومنع كشف سجل المالك وصفحته مباشرة للعملاء.
- ربط سجل المالك بـAuth UUID، وتخصيص الصفحة الرسمية والكود المميز.
- إثبات أن تغيير البريد على الحساب نفسه لا يغيّر صلاحية المالك أو كوده.
- منع تسجيل مالك ثانٍ بفضل قيد singleton.

## حدود التنفيذ الحالية
- Edge Function `api-v1` منشورة في مشروع Supabase Preview بحالة ACTIVE و`verify_jwt=true`. لا توجد بيئة Supabase Production أو نطاق إنتاجي مرتبط.
- مسارات Edge Function المنفذة محلياً: GET /me وGET /me/membership-code وGET/PUT /me/profile. تحديث الملف يقتصر على الحقول المسموحة للمالك ولا يتيح النشر أو البحث. التسجيل يتم مباشرة عبر Supabase Auth؛ البحث وطلبات الزواج والمحادثة ولوحة المالك لم تنفذ بعد.
- تمت تهيئة حساب المالك في Supabase Preview بعد التحقق من حساب Auth المؤكد وربط UUID بسجل المالك؛ الرمز النشط هو `MRG-PRO-0000`، والرمز العادي السابق `MRG-5818-0853` أصبح محجوزاً بلا ارتباط. هذا لا ينشئ وحده واجهة المالك أو صلاحيات API إدارية.
- لا يوجد UI فعلي لصفحة المالك أو لوحة الإدارة.
- واجهة طلب تغيير البريد موجودة، لكن إعدادات Auth المستضافة واختبار البريد end-to-end وMFA/AAL2 الإلزامي للمالك لم تكتمل.
- صفحة المالك منفصلة عن الاكتشاف والملفات الزوجية؛ لم نمنحها ظهوراً عاماً مباشراً أو صلاحيات عميل.
- صلاحية الخدمة في قراءة سجل المالك محدودة إلى backend موثوق؛ لا تمنح مفاتيح service role إلى التطبيق أو المتصفح.

## مراجعة الأمان الأولية
- دوال SECURITY DEFINER تستخدم `search_path` فارغاً ومراجع مؤهلة بالمخطط.
- صلاحيات تنفيذ الدوال المساعدة مسحوبة من PUBLIC وanon وauthenticated.
- سجل المالك وصفحته محميان بـRLS ولا توجد منح مباشرة لـanon أو authenticated.
- حذف حساب المالك العادي مرفوض بعلاقة `ON DELETE RESTRICT` في سجل المالك؛ تغيير البريد لا يغيّر UUID.
- راجع `docs/09-engineering/PHASE1_SECURITY_REVIEW.md` و`docs/01-foundation/PLATFORM_OWNER_ACCOUNT_SPEC.md`.
- هذه مراجعة هندسية أولية وليست شهادة أمان أو موافقة للإنتاج.

## حوكمة حقول المرحلة الثانية — تصميم فقط
- أضيف `docs/03-data/PHASE2_FIELD_DICTIONARY.md` كمرجع مركزي لكل حقل مقترح: الغرض، النوع، الحساسية، الجمهور، الكاتب المسموح، DTO، الاحتفاظ والحذف، بوابة الدولة والاختبارات.
- رُبط قاموس الحقول ببوابة تجميد مخطط المرحلة الثانية؛ لا ينشئ جداول أو يجمع بيانات ولا يجيز migrations.
- بقيت قرارات عرض الاسم، حقول الملف المطلوبة، قواعد العمر لكل دولة، مصدر المدن، مشاركة الصور والاحتفاظ القانوني غير محسومة؛ لذلك لا تُفعّل هذه المجالات ولا تُخمن لها قيم.
- هذا العمل على فرع تصميم مستقل ولا يطلق APK أو نشر موقع.
- عُدّل `quality-gate.yml` ليشغّل Flutter analyze/tests دون خطوة تغليف APK أو رفع artifact في فحوص PR المعتادة؛ تغليف APK أصبح عملاً منفصلاً لا ينفذ إلا بطلب صريح.

## المرحلة التالية
1. اجتياز CI على آخر commit لجميع الوظائف، بما فيها Deno check واختبارات HTTP/CORS واختبار API تكاملي مع Auth/RLS و51 اختبار قاعدة بيانات وبناء APK.
2. توسيع اختبارات التكامل لتغطية عزل الملف بين مستخدمين مختلفين وإثبات رفض أي محاولة لتعديل ملف غير مملوك.
3. اختبار تسجيل البريد وتأكيده على بيئة Supabase فعلية/محلية، ثم إضافة استعادة الحساب وتغيير البريد بصورة آمنة.
4. تثبيت ERD النهائي وقاموس الحقول ومصفوفة الرؤية والاحتفاظ.
5. اعتماد المرجع الجغرافي الموحد للدول والمدن وربطه بالملف.
6. اعتماد قواعد الاسم الحقيقي والهوية وأهلية العمر حسب كل دولة إطلاق.
7. بناء التسجيل والملف الزوجي والتحقق الخاص بالهوية وفق بوابة تجميد المخطط.
8. تنفيذ owner console وowner page وMFA وتغيير البريد وسجل التدقيق.
9. إضافة البحث وطلبات الزواج والموافقة المتبادلة ثم المحادثات، مع اختبارات RLS وAPI.
10. ربط الويب وAndroid بالخادم المشترك، ثم تجهيز staging والاختبار الأمني والقانوني.

## ما لم يتم بعد
- لا يوجد Backend إنتاجي. توجد بيئة Supabase Preview منفصلة للاختبار، ولا يجوز اعتبارها قاعدة إنتاج.
- صفحات تسجيل ودخول الويب موجودة في المصدر، لكنها تحتاج إعداد متغيرات Supabase المحلية/المستضافة وتأكيد البريد قبل الاستخدام.
- تطبيق Flutter يتضمن تسجيل/دخول البريد وشاشة حساب أولية؛ إنشاء Android runner يتم في بيئة التطوير وCI. لا توجد بعد ملفات زوجية أو طلبات زواج أو محادثات.
- لا يوجد مزود تحقق هوية أو OTP معتمد.
- لا توجد ميزات اكتشاف أو صور أو طلبات زواج أو محادثات أو رسائل منفذة.
- لا توجد موافقة على دمج PR في main.
- تدفقات التسجيل والدخول موجودة في الويب وAndroid. موقع الويب منشور على Vercel Preview، وSupabase Preview متصل؛ لكن لم يكتمل بعد ضبط `APP_ALLOWED_ORIGINS` وAuth redirect allowlist واختبار البريد end-to-end.

## بوابة الجودة
لا نعلن نجاح اختبار لم يتم تشغيله على آخر commit، ولا نعتبر كتابة migration دليلاً على سلامتها. لا يتم الدمج أو الإطلاق قبل اكتمال الاختبارات والمراجعة الأمنية واعتماد القرارات التي تؤثر على الخصوصية والقوانين المحلية.


## Android Gradle build bootstrap
- سبب فشل APK السابق أن Gradle Kotlin DSL plugin داخل Flutter included build لم يكن يجد اعتماد Kotlin عبر Plugin Portal وحده.
- أضيفت أداة `apps/mobile/tool/run_flutter_android.py` لتثبيت إصدارات قالب Flutter 3.50.1 الرسمية (AGP 9.3.1 / Gradle 9.5.0 / Kotlin 2.4.20)، وإتاحة Maven Central لإضافات المشروع المضمّن أثناء البناء فقط.
- الأداة تعيد ملف إعداد Flutter SDK إلى محتواه السابق بعد اكتمال البناء أو فشله؛ لا تترك تعديلاً دائماً في تثبيت Flutter.
- لا تعتبر APK ناجحاً إلا بعد ظهور نجاح خطوة البناء ورفع artifact في CI.

## Android password recovery
- أضيف وضع استعادة كلمة المرور عبر Supabase Auth برد محايد لا يكشف وجود البريد.
- رابط الاستعادة يعود إلى Android عبر `com.byepro.marriage://auth-callback/`، ويعرض `AuthGate` شاشة تغيير كلمة المرور عند حدث `passwordRecovery`.
- تعيين كلمة المرور يتطلب طول 12 حرفاً على الأقل وتأكيدها؛ بعد نجاح العملية تُنهى جلسة الاستعادة.
- يوجد اختبار واجهة يتحقق من عرض وضع الاستعادة دون تنفيذ اتصال شبكي.

## Phase 2 profile data governance
- أضيفت مصفوفة مركزية لظهور الحقول ودورة حياة الملف والهوية والصور والطلبات والمحادثات: `docs/03-data/PROFILE_VISIBILITY_AND_LIFECYCLE_MATRIX.md`.
- المصفوفة مرجع تصميم واختبار، ولا ترفع حظر تجميد مخطط المرحلة الثانية ولا تسمح بمigration قبل اعتماد القرارات القانونية والخصوصية.

- القرار D-016 يفرض حالة `not_assessed` لكل دولة حتى اكتمال بوابة الجاهزية الخاصة بها؛ لا تسجيل أو نشر ملفات قبل اعتماد مستقل موثق.


## CORS gateway clarification
- اختبار التكامل أثبت أن بوابة Kong المحلية تضيف `Access-Control-Allow-Origin: *` حتى عندما يعيد Edge Function رفض المصدر.
- عدّلنا التكامل ليتحقق من `403 ORIGIN_NOT_ALLOWED` ومن عدم وجود أي DTO بيانات في الرد بدلاً من افتراض أن الدالة تتحكم بترويسة البوابة.
- CORS طبقة دفاع إضافية فقط؛ التحقق من JWT وRLS والتحقق من ملكية المورد والموافقة تبقى حدود الوصول الفعلية.

## Android email change
- أضيف إلى مساحة الحساب تدفق تغيير بريد من خطوتين: إعادة مصادقة برمز إلى البريد الحالي، ثم `updateUser` مع nonce ورابط العودة الآمن للتطبيق.
- أضيفت اختبارات تحقق للبريد والـnonce.
- لا يتغير الحساب أو رمز العضوية؛ يبقى البريد الجديد غير معتمد حتى إكمال رسائل التأكيد التي يفرضها إعداد Supabase.
- تبقى مصادقة المالك متعددة العوامل والتحقق المعزز للجلسة شرطاً مستقلاً قبل الإنتاج، ولا تعني هذه الواجهة أنها أصبحت مفعّلة.

## Owner control plane design
- أضيفت مواصفة مستقلة للوحة المالك وواجهات التحكم: `docs/01-foundation/OWNER_CONTROL_PLANE_SPEC.md`.
- تفصل لوحة المالك عن تجربة العضو والصفحة العامة، وتحدد UUID ثابتاً للهوية، MFA/step-up، تدقيقاً append-only، وواجهات API مستقبلية محددة الصلاحيات.
- لا owner API أو console أو audit service منشور حالياً؛ التنفيذ يبقى محظوراً قبل بوابات الأمن والتدقيق وMFA.

## Web email change reauthentication
- وحّدت نموذج تغيير البريد في Next.js مع Android: إرسال nonce من Supabase Auth إلى البريد الحالي، ثم تحديث البريد باستخدام nonce ورابط رجوع محلي آمن.
- يبقى تأكيد عنوان البريد الجديد مطلوباً حسب إعداد Auth؛ لا يتغير Auth UUID أو رمز العضوية.


## تحسينات المصادقة والعضوية — قيد التحقق
- أضيفت حقول إظهار/إخفاء كلمة المرور إلى تدفقات التسجيل وتسجيل الدخول وإعادة التعيين على الويب، عبر مكون مشترك.
- أضيف مكون Flutter مشترك لحقول كلمة المرور، واستُخدم في التسجيل وتسجيل الدخول وإعادة التعيين.
- أضيف زر نسخ رمز العضوية في صفحة الحساب على الويب وAndroid، مع رسائل نجاح/فشل لا تدّعي نجاح النسخ عند تعذره.
- أضيف اختبار Flutter لتبديل إظهار كلمة المرور مع التأكد من بقاء القيمة كما هي.
- أضيفت الملفات الجديدة إلى فحوص وجود الملفات في بوابة CI، ووُثقت المتطلبات في نظام التصميم واستراتيجية الاختبار.
- حالة التحقق: ينتظر فرع التطوير نتيجة بوابة الجودة الكاملة؛ لا تعتبر هذه التحسينات معتمدة قبل نجاحها ومراجعة ناتج البناء.

## هوية ميثاق للزواج — اعتماد الاتجاه البصري
- الاسم الظاهر في الموقع والتطبيق وبيانات المتصفح: **ميثاق للزواج**، والاسم المختصر على شاشة التطبيق: **ميثاق**.
- تم تحديث متغيرات الألوان المركزية في الويب وFlutter إلى البنفسجي الملكي والذهبي والعاجي وفق `docs/05-design/DESIGN_SYSTEM.md`.
- أضيفت آية سورة الروم (21) في مساحة مستقلة على الصفحة الرئيسية للويب وشاشة الترحيب في Android؛ لا تظهر داخل الشعار أو نماذج المصادقة.
- تم تصحيح اختبار إظهار/إخفاء كلمة المرور ليقرأ حالة `EditableText.obscureText` بدلاً من محاولة قراءة خاصية غير موجودة على `TextFormField`.
- هذا التغيير يثبت اتجاه الهوية داخل الواجهات الحالية فقط؛ ملفات الشعار والأيقونة الرسمية PNG/WebP، splash، favicon/PWA، ومصفوفة أصول Android لم تُنتج أو تُدمج بعد.
- يجب مراجعة النص القرآني حرفياً من مصحف موثوق قبل الإطلاق. الصورة التصورية المولدة ليست مصدراً للنص ولا أصلاً إنتاجياً.
- آخر CI قبل هذه التعديلات: run `47557923528`، وفشل Android Analyze بسبب الاختبار المذكور أعلاه؛ web/API/database نجحت.
- CI الذي يغطي تعديلات الهوية وتصحيح الاختبار: run `47559025805`، حالته عند التوثيق: pending. لا يُعلن نجاحه قبل اكتمال جميع الوظائف.


 
## تنفيذ محرر الملف الشخصي الخاص — المرحلة التالية
- أضيفت مسارات `GET /me/profile` و`PUT /me/profile` إلى Edge Function `api-v1` باستخدام JWT الموثق وعميل Supabase محصور بصاحب الجلسة وRLS.
- يسمح التحديث فقط بالاسم المعروض ورمز الدولة والمدينة وجمهور الظهور. تُرفض الحقول الإدارية أو حقول النشر والتحقق والمراجعة.
- بقيت حالة الملف `draft`؛ اختيار `members` أو `approved_connections` لا ينشر الملف ولا يتيح البحث.
- أضيف محرر الملف إلى صفحة الحساب في Next.js وإلى حساب Android، مع حفظ فعلي عبر API مشترك ورسائل حالة.
- أضيفت اختبارات تكامل API للتحقق من القراءة والحفظ وإعادة القراءة ورفض الحقول الإضافية ورفض مدينة دون دولة، واختبارات نموذج DTO في Flutter.
- لم تُضف جداول أو حقول جديدة، احتراماً لبوابة تجميد مخطط المرحلة الثانية. لا توجد بعد قوائم جغرافية معتمدة أو بحث أو نشر أو تحقق هوية.
- CORS يسمح بـGET وPUT وOPTIONS فقط؛ بقية الطرق تبقى غير مدعومة.
- الحالة: الكود أضيف إلى فرع التطوير وينتظر تشغيل بوابة CI على آخر commit؛ لا نعلن اجتياز الاختبارات قبل ظهور النتيجة.
## عقد طلبات الزواج والمحادثات — تصميم أمني فقط

- أضيف المرجع المركزي `docs/03-data/MARRIAGE_REQUEST_AND_CONVERSATION_CONTRACT.md` لحالات طلب الزواج وصلاحيات المرسل/المستلم، والقبول الذري، وإنشاء المحادثة من الخادم فقط، وعضوية المشاركين الثابتة، والحظر والتقييد والتعليق، ومنع كشف الحسابات المخفية، وسجل التدقيق وحدود وصول المشرفين.
- يحدد العقد اختبارات إيجابية وسلبية واختبارات سباقات وإعادة إرسال، ويمنع إنشاء المحادثة مباشرة من العميل أو تزوير هوية المرسل.
- لا توجد حتى الآن جداول أو migrations أو endpoints أو واجهات طلبات/محادثات/رسائل منفذة. جميع المسارات المذكورة مقترحات تصميمية غير متاحة.
- مدد انتهاء الطلبات والاحتفاظ، حدود الطلبات، التكرار، فترات التهدئة، أثر الحظر على المحادثات، وسياسة الحذف والوصول الاستثنائي للمشرفين قرارات مفتوحة؛ لم يتم اختراع قيم لها.
- رُبط العقد بقاموس الحقول وبوابة تجميد المخطط وعقد API وبفحص وجود الملفات في CI.
- هذا التغيير توثيق وحوكمة فقط على فرع `implementation/phase-2-field-governance`. لم يتم بناء APK، ولم يتم فتح PR أو الدمج، ولم تُشغّل CI على هذا الفرع؛ لذلك لا توجد نتيجة اختبارات معتمدة لهذا التغيير.
- سُجلت حوكمة العقد والقرارات غير المحسومة في `docs/01-foundation/DECISION_LOG.md` تحت D-017 إلى D-022؛ القرارات المفتوحة تمنع التنفيذ أو جمع البيانات حتى اعتمادها.


## Phase 2 implementation readiness — source audit
- أضيف سجل فجوات التنفيذ `docs/09-engineering/PHASE2_IMPLEMENTATION_READINESS_GAP_REGISTER.md` بعد مراجعة OpenAPI وكود Edge Function واختبارات التكامل وRLS ووثائق تجميد المخطط.
- الكود الحالي يثبت فقط مسارات الحساب والعضوية والملف الخاص؛ لا توجد حالياً مسارات اكتشاف أو نشر ملفات أو طلبات زواج أو محادثات أو رسائل أو تدفقات حظر/بلاغات منفذة.
- سجل الفجوات يميز بين الموجود في المصدر والتصميم المقترح والقرارات التي تمنع التنفيذ، ويضع تسلسلاً إلزامياً من إغلاق القرارات إلى اعتماد المخطط ثم API/RLS والاختبارات قبل واجهات الويب وAndroid.
- كشف التدقيق أيضاً أن `city_name` ما زال حقلاً نصياً حراً في التنفيذ الحالي، بينما التصميم المستهدف يتطلب مرجع مدينة مضبوطاً؛ لا تتم ترقية هذا الحقل أو ترحيله قبل اعتماد مصدر جغرافي وخطة مطابقة تحفظ القيم غير المطابقة للمراجعة.
- هذا فحص ساكن للمصدر والوثائق فقط، وليس اختبار اختراق أو تحققاً من البيئة المستضافة أو تشغيل CI.
- لم تُضف migrations أو endpoints أو واجهات Phase 2، ولم يُبن APK، ولم يُفتح PR أو يحدث دمج.

## Profile publication and member discovery — design only

- أضيف العقد المركزي `docs/03-data/PROFILE_PUBLICATION_AND_DISCOVERY_CONTRACT.md` ليربط دورة حياة الملف من المسودة والمراجعة إلى النشر والإخفاء والتعليق والحذف، ويحدد بوابات الدولة والأهلية وموافقة صاحب الملف قبل ظهوره.
- يحدد العقد ضوابط البحث: جلسة مؤهلة، نتائج من الملفات المنشورة فقط، استبعاد الحظر والحسابات غير المؤهلة، DTO محدود، صفحات cursor، ومنع كشف وجود الحسابات المخفية أو المعلقة.
- يفرض العقد فصل بطاقة الاكتشاف عن تفاصيل الملف، ويحظر تسريب UUID أو كود العضوية أو وسائل الاتصال أو بيانات الهوية أو التفضيلات الخاصة أو إشارات المخاطر الداخلية.
- قرارات الحقول المطلوبة، الاسم المعروض، إعادة المراجعة بعد التعديل، مصادر المدن، فلاتر وترتيب البحث، حدود الصفحات ومعدلات الطلب، سجلات المشاهدة والاحتفاظ بها ما زالت مفتوحة.
- لا توجد حتى الآن واجهات أو endpoints أو جداول للنشر والبحث؛ العقد تصميم فقط ولا يسمح بجمع بيانات جديدة.
- رُبط العقد بقاموس الحقول ومصفوفة الخصوصية وبوابة تجميد المخطط، ويُضاف فحص وجوده إلى بوابة الجودة.


## عقد التحقق من الهوية وأهلية العمر — تصميم فقط

- أضيف `docs/03-data/IDENTITY_AND_AGE_VERIFICATION_CONTRACT.md` كمرجع موحد يفصل أهلية العمر عن توثيق الهوية والتحقق من الحيوية ونتيجة المزود وقرار المنصة والمراجعة البشرية.
- يشترط العقد سياسة معتمدة لكل دولة وميزة ومصدر قانوني موثق؛ الحد الأدنى للمنصة 18، ويُطبّق الحد الأعلى إذا أوجبته القاعدة المعتمدة. لا تُخمن أعمار الدول ولا يُسمح بالرجوع إلى قاعدة عامة عند غياب السياسة.
- الأصل تقليل البيانات وعدم جمع مستندات الهوية أو تاريخ الميلاد الكامل أو القوالب الحيوية أو حمولة المزود الخام. لا تُمنح صلاحية الاطلاع إلا لمراجع معيّن ضمن قضية محددة عند الضرورة.
- رُبط العقد بقاموس الحقول ومصفوفة الخصوصية وعقد النشر والاكتشاف وتجميد المخطط وبوابة جاهزية الدول وسجل القرارات وسجل فجوات التنفيذ.
- فحص كود API وOpenAPI أكد عدم وجود مسار أو مزود أو خدمة قرار للتحقق حالياً؛ لا migrations أو endpoints أو واجهات أو جمع بيانات أضيفت في هذه الخطوة.
- هذه إضافة توثيقية فقط، وليست مراجعة قانونية أو اعتماد دولة/مزود أو دليلاً على اجتياز CI.

## عقد البلاغات والحظر والمراجعة — تصميم فقط

- أضيف `docs/03-data/SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md` كمرجع تصميمي للبلاغات والحظر وسير القضايا والقيود والاعتراضات.
- تم ربطه بعقود البيانات والخصوصية والنشر والتحقق والطلبات والمحادثات، وبوابة الدول ومعمارية الأمن وعقد API وسجل الفجوات والقرارات.
- أضيفت القرارات D-026 إلى D-029، مع إبقاء السياسات القانونية والتشغيلية والاحتفاظ والمهل مفتوحة.
- فحص المصدر الحالي لا يثبت وجود تنفيذ لبلاغات أو حظر أو إدارة قضايا أو أدلة أو اعتراضات؛ لم تتم إضافة أي تنفيذ لهذه الوظائف.
- لم تُضف migrations أو endpoints أو واجهات أو ملفات أدلة، ولم يُشغّل CI أو APK لهذا التعديل.


## عقد الخصوصية ومنح الوصول للصور — تصميم فقط

- أضيف `docs/03-data/PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md` لتوحيد خصوصية الحقول ومشاركة الصور والمنح الصريحة والسحب وتسليم الوسائط بأمان.
- القاعدة الأساسية: نشر الملف لا يكشف كل حقوله أو صوره، وقبول طلب الزواج لا يمنح صلاحية مشاهدة الصور.
- المنحة يجب أن تكون صريحة ومحددة للعضو المستلم والصور المختارة، وتخضع لإعادة التحقق من الحظر وحالة الحساب والملف ومراجعة الصورة وسياسة الدولة.
- وثّق العقد قيد الروابط الموقعة: الرابط الصالح يبقى قدرة وصول حتى انتهاء صلاحيته؛ إذا كان الإلغاء الفوري مطلوباً يلزم وسيط يتحقق من الصلاحية عند كل قراءة.
- فحص المصدر يؤكد وجود مخزن صور خاص بسياسات مالك فقط، ولا يوجد حالياً مسار مشاركة أو موافقة أو توقيع روابط أو وسيط وسائط في API.
- رُبط العقد بقاموس الحقول ومصفوفة الرؤية والنشر والطلبات والسلامة ومواصفة الخصوصية وERD وتجميد المخطط ومصفوفة الصلاحيات وبوابة الدول ومعمارية الأمن وعقد API وسجل الفجوات.
- لم تُضف migrations أو Storage policies أو endpoints أو واجهات أو جمع موافقات. لم يُشغّل CI أو APK لهذا التعديل.


## عقد حقوق البيانات والاحتفاظ والتصدير والحذف — تصميم فقط

- أضيف `docs/03-data/DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md` لتوحيد طلبات الوصول والتصحيح والتصدير والحذف والاحتفاظ والاستثناءات القانونية والنسخ الاحتياطية.
- كل فئة بيانات تحتاج جدول احتفاظ معتمداً حسب الدولة، وسبباً وحدث بدء ووسيلة حذف ونسخاً لدى المعالجين وسلوك استعادة النسخ الاحتياطية.
- لا توجد مدد احتفاظ أو مهل قانونية مفترضة في العقد؛ غياب القرار يمنع جمع البيانات أو تشغيل الميزة.
- رُبط العقد بحوكمة البيانات وقاموس الحقول وتجميد المخطط وبوابة الدول وعقود الهوية والسلامة والوسائط والطلبات والمحادثات والأمن وAPI وسجل الفجوات.
- لم تُضف مسارات حقوق بيانات أو وظائف حذف أو migrations أو jobs؛ لم يُشغّل CI أو APK.


## عقود الإشعارات وسجل التدقيق والموافقات — تصميم فقط

- أضيف `docs/03-data/NOTIFICATION_DELIVERY_AND_PREFERENCES_CONTRACT.md` لتوحيد أحداث الإشعارات وتفضيلاتها وقنوات الويب وAndroid وحماية محتوى شاشة القفل.
- أضيف `docs/04-security/AUDIT_AND_CONSENT_LEDGER_CONTRACT.md` لتوحيد سجل الإجراءات الحساسة وسجل الموافقات وإصدارات الإشعارات وسحب الموافقة.
- الإشعارات لا تغيّر حالة طلب الزواج؛ الروابط العميقة تعيد التحقق من الحساب والعلاقة والحظر والصلاحية.
- الإشعار الافتراضي لا يكشف نص الرسائل أو الصور أو هوية المبلّغ أو بيانات الملف الخاص.
- لا يُعد سجل الموافقة وحده تفويضاً؛ كل عملية وصول تعيد فحص الصلاحيات الحالية.
- فحص API الحالي يؤكد عدم وجود inbox أو تفضيلات أو تسجيل أجهزة أو outbox أو مزود push أو سجل موافقات/تدقيق مستقل.
- لم تُضف migrations أو endpoints أو SDKs أو صلاحيات إشعارات أو جمع موافقات. لم يُشغّل CI أو APK.


## عقد مكافحة الإساءة والاحتيال ونزاهة المنصة — تصميم فقط

- أضيف `docs/03-data/ABUSE_FRAUD_AND_PLATFORM_INTEGRITY_CONTRACT.md` لتوحيد مخاطر الحسابات الوهمية والانتحال والاحتيال والتحرش والرسائل المزعجة وجمع البيانات آلياً.
- فصل العقد بين الإشارة والدليل والفرز والقرار البشري والإجراء والاعتراض.
- منع اعتبار عدد البلاغات أو عنوان IP أو الجهاز المشترك أو VPN أو نتيجة نموذج ذكاء اصطناعي دليلاً كافياً للعقوبة.
- لا توجد درجات خطورة أو حدود رقمية أو مزودون أو مدد احتفاظ مفترضة.
- فحص API الحالي يؤكد عدم وجود محرك مخاطر أو اكتشاف أو رسائل أو بلاغات أو تنفيذ عقوبات في `api-v1`.
- لم تُضف telemetry أو device fingerprinting أو migrations أو endpoints أو واجهات أو مهام تقييم آلية. لم يُشغّل CI أو APK.


## عقد الجلسات والمصادقة واسترداد الحساب — تصميم فقط

- أضيف `docs/04-security/ACCOUNT_SESSION_AND_RECOVERY_CONTRACT.md` لتوحيد هوية الحساب والجلسات وتجديدها وإبطالها واسترداد الحساب وتغيير البريد/الهاتف وMFA.
- الهوية الأساسية هي Auth UUID؛ البريد والهاتف وكود العضوية والجهاز لا تمنح ملكية الحساب.
- لا يجوز اعتبار تأكيد البريد مصادقة متعددة العوامل، ولا قبول ادعاءات MFA من العميل.
- فحص المصدر يؤكد أن API يتحقق من bearer token عبر Supabase Auth ويستخرج المستخدم من النتيجة الموثوقة؛ لكنه لا يثبت تفعيل MFA العام أو واجهة إدارة الجلسات أو سير استرداد محكم.
- لم تتغير إعدادات Auth المستضافة، ولم تُضف endpoints أو واجهات أو جمع بيانات أجهزة أو جلسات. لم يُشغّل CI أو APK.


## عقد دورة حياة الحساب والملف الشخصي — تصميم فقط

- أضيف `docs/03-data/ACCOUNT_AND_PROFILE_LIFECYCLE_CONTRACT.md` لتوحيد الحالات والفصل بين الحساب والملف والتحقق والوسائط وطلبات الزواج والمحادثات.
- جرى توحيد المصطلحات المفاهيمية: `needs_changes` تقابل `changes_requested`، و`approved_unpublished` ليست `published`.
- أضيفت انتقالات مسموحة ومصفوفة آثار تستلزم إعادة فحص الصلاحيات دون افتراض إغلاق المحادثات أو حذف الرسائل.
- بقيت آثار الحظر والتعليق على المحادثات والطلبات القائمة مفتوحة وفق D-019.
- لا migrations أو endpoints أو jobs أو واجهات جديدة؛ لم يُشغّل CI أو APK.


### توثيق مطابقة دورة الحياة مع المخطط الحالي

- راجعت migration التأسيسية وواجهات الحساب الفعلية في الويب وFlutter وEdge Function.
- الحالات الفعلية في قاعدة البيانات حالياً: account `active/restricted/suspended/closed` وprofile `draft/pending_review/published/hidden/suspended`.
- لا توجد حالياً حالات `changes_requested` أو `approved_unpublished` أو `deletion_pending` في المخطط الفعلي؛ هي حالات مفاهيمية مقترحة فقط.
- API الفعلي يقتصر على قراءة الحساب وكود العضوية والملف وتعديل حقول الملف الأساسية. لا توجد خدمة مراجعة أو نشر أو حذف أو تنسيق انتقالات دورة الحياة.
- أضيف هذا الحد الفاصل صراحة إلى عقد دورة الحياة حتى لا تُفهم الوثائق على أنها ميزات موجودة.

## مطابقة المخطط الفيزيائي والمفاهيمي — 2026-12-05

- أضيف `docs/03-data/PHASE2_SCHEMA_RECONCILIATION.md` بعد مراجعة ملفات SQL الثمانية الموجودة على فرع المرحلة الثانية.
- الجرد المشتق من المستودع يضم خمس جداول علائقية: `user_accounts`, `membership_codes`, `user_profiles`, `platform_owner_registry`, `platform_owner_public_profile`، إضافة إلى bucket خاص `profile-photos` بسياسات owner-only.
- لا يوجد جدول علائقي لبيانات الصور أو منح مشاركة الصور؛ وجود bucket خاص لا يعني أن مشاركة الصور بين الأعضاء منفذة.
- المخطط المستهدف ما زال مفاهيمياً: لا توجد جداول كتالوج الدول/المدن أو تفاصيل الملف أو التفضيلات أو التحقق أو طلبات الزواج أو المحادثات أو الرسائل أو البلاغات.
- `city_name` ما زال نصاً حراً، و`visibility` قيمة عامة واحدة للملف؛ لا يوجد `city_id` أو visibility لكل حقل.
- فُحص catalog مشروع Supabase Preview للقراءة فقط بتاريخ 2026-12-05؛ الجداول الخمسة وRLS والسياسات ومخزن الصور وسجل migrations تطابق ملفات SQL الثمانية في الفرع. لم تُفحص Production، ولم يُسجّل بعد replay محلي نظيف.
- لم تُنشأ migrations أو endpoints أو واجهات، ولم تُغيّر سياسات Storage أو RLS، ولم يُشغّل CI أو APK.

## تغطية اختبارات مخزن الصور الخاص — 2026-12-05

- أضيفت 4 assertions إلى `supabase/tests/identity_and_rls.test.sql`، وأصبح عددها المخطط 55 بدلاً من 51.
- تغطي الاختبارات خصوصية bucket `profile-photos` وحد الحجم وأنواع MIME، وعدد سياسات المالك الأربع، وربط كل سياسة بـ`auth.uid()` ومسار المالك والـbucket، وعدم وجود سياسة للـanon.
- تمت مطابقة تعبيرات هذه assertions باستعلام قراءة فقط على Supabase Preview وكانت النتائج: bucket match = 1، owner policies = 4، جميعها owner-scoped = true، وسياسات anon = 0.
- لم يتم تشغيل pgTAP أو `supabase db reset` محلياً في هذه الجولة؛ الاختبارات مضافة لكنها غير مثبتة بالتنفيذ بعد.
- تم توسيع push trigger في quality gate ليشمل `implementation/**` مستقبلاً. لم يظهر Workflow run للفرع الحالي؛ لا نعلن نجاح CI.
- لا APK build أو artifact في workflow.



## تحقق CI الحالي على فرع حوكمة المرحلة الثانية — 2026-12-05

- Workflow run: [47568525488](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47568525488)
- Commit: `0a8669207d51a70a6914a6c82db5c1dc69e4a51e`
- النتيجة: جميع الوظائف الخمس نجحت: Repository Checks، API Checks، Web Checks، Android Checks، Database Tests.
- Android: اكتمل Flutter analyze وFlutter tests بنجاح؛ لم يُنفذ APK packaging ولم يُرفع APK artifact.
- Database: نجح تشغيل Supabase المحلي، وإعادة تطبيق سلسلة migrations كاملة على قاعدة نظيفة، وتشغيل pgTAP identity/RLS (55 assertions)، واختبار Edge Function التكاملي المصادق.
- هذا إثبات CI محلي على commit المذكور، وليس اختبار Production ولا تحققاً جديداً من مخطط Supabase المستضاف. لم تُطبق أي migration على Supabase Preview.
- لم يتم فتح PR أو الدمج أو النشر.


## مصفوفة إغلاق قرارات المرحلة الثانية

- أضيفت `docs/09-engineering/PHASE2_DECISION_CLOSURE_MATRIX.md` لتجميع القرارات المفتوحة حسب نطاقها واعتمادها والأدلة المطلوبة وما تمنع تنفيذه.
- المصفوفة لا تعتمد قرارات منتج أو قانون أو خصوصية بالنيابة عن أصحابها، ولا تمنح إذناً بجداول أو endpoints أو واجهات أو جمع بيانات.
- رُبطت القرارات العابرة للنطاقات، وبالأخص D-019 للحظر والمحادثات القائمة، وD-020/D-039 للاحتفاظ، وD-061/D-064 لدورة الحياة، وD-067/D-069 للجغرافيا والمخطط.

## Latest CI verification — 2026-12-05

- Workflow run: [47569211703](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47569211703)
- Commit: `bb5d818ba9cda2822c1529b307d937742e8dff42`
- All five jobs completed successfully: repository-checks, api-checks, web-checks, android-checks and database-tests.
- Web: dependency installation, type-check and production build completed successfully.
- Android: Flutter setup, dependency resolution, analyze and tests completed successfully. No APK packaging or artifact upload occurred.
- Database: local Supabase stack startup, clean migration replay, pgTAP identity/RLS tests and authenticated Edge Function integration test all completed successfully.
- This verifies the recorded commit in CI only. It does not verify Production parity, change hosted Supabase, close Phase 2 product/legal decisions, or authorize deployment, PR or merge.


## Latest CI verification — 2026-12-05 (commit 3ce97a3)

- Workflow run: [47569961527](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47569961527), run number 177.
- Commit: `3ce97a39c858c9e875ba9be1d268fe6f7ccf64b9` (`ci: require phase 2 decision closure matrix`).
- All five jobs passed: repository-checks, api-checks, web-checks, android-checks and database-tests.
- Repository checks verified the required foundation files, including `PHASE2_DECISION_CLOSURE_MATRIX.md`.
- API type-check/routing/CORS checks passed; web dependency installation, type-check and production build passed; Flutter dependency resolution, analyze and tests passed.
- Database checks passed: local Supabase startup, clean migration replay, pgTAP identity/RLS suite and authenticated Edge Function integration test.
- No APK was packaged or uploaded. This is local CI evidence only; it does not prove hosted Production parity, close Phase 2 decisions, or authorize hosted changes, PR, merge or deployment.

## Phase 2 decision governance update — 2026-12-05

- Added automated decision-log / closure-matrix consistency validation at `scripts/validate_phase2_decision_matrix.py`; repository quality gate run 47572125711 passed all five jobs on commit `fac47048a44068bff4898d2bf793433559723db0`.
- Added open decision D-070 to require an explicit product-owner choice of the first launch country and bounded initial cohort/feature scope. This is a prerequisite to country-specific assessment, not country approval.
- The decision inventory now contains 18 open decisions. No launch country is presumed ready.
- This work remains governance-only. No Phase 2 member-facing feature, migration, API route, UI, SDK, device-token collection, telemetry or new personal-data collection was implemented. No APK, PR, merge or deployment occurred.


## Phase 2 cross-contract consistency review — 2026-12-05

- أضيفت مراجعة قراءة فقط في `docs/09-engineering/PHASE2_CROSS_CONTRACT_CONSISTENCY_REVIEW.md` لمقارنة قاموس الحقول ومصفوفة الرؤية وعقود الطلبات والحظر والصور والاحتفاظ ودورة الحياة والتدقيق.
- صححت تصنيف D-067 في مصفوفة الإغلاق: القرار يخص كتالوج المدن وترحيل `city_name` إلى `city_id` فقط، وليس مشاركة الصور. بقي D-067 ضمن مجموعة الجغرافيا والمخطط، وبقي D-021 وD-034 ضمن مجموعة الصور والحقول الخاصة.
- أكدت المراجعة أن D-019 يظل حاجزاً مشتركاً لأثر الحظر على الطلبات والمحادثات والرسائل والمنح والإشعارات والروابط المؤقتة، وأن D-020/D-039 يمنعان جمع البيانات قبل جدول احتفاظ حسب الدولة والفئة.
- أكدت الفرق بين عمود `user_profiles.visibility` الفيزيائي الحالي وبين الرؤية المستقبلية لكل حقل، وكذلك الفرق بين حالات دورة الحياة المفاهيمية والحالات الموجودة فعلياً في قاعدة البيانات.
- لم تُغلق أي قرارات، ولم تُنشأ migrations أو endpoints أو UI أو SDK أو telemetry أو جمع بيانات، ولم تتغير Supabase المستضافة أو سياسات Storage. لم يُبن APK ولم يُفتح PR أو يحدث دمج أو نشر.
- commits التوثيق: `4bb4eca9c434d703348dffd157e08e39f75604a0` (المراجعة)، ثم `abbc71a7f575f0321fe92da9b30eb7fbeadc6670` (تصحيح المصفوفة).
- لم يُشغّل CI على هذين التحديثين بعد؛ لا يُفترض اجتيازهما للاختبارات.


## Phase 2 security source review — 2026-12-05

- أضيفت `docs/09-engineering/PHASE2_SECURITY_SOURCE_REVIEW.md` بعد مراجعة API وRLS وStorage وعقد المالك والجلسات واختبارات HTTP وقاعدة البيانات.
- تأكدت حدود إيجابية: اشتقاق actor UUID من Supabase Auth، عميل API مربوط بالـbearer token دون service-role، سياسات owner-scoped، منع تعديل حالات الحساب والملف من العميل، سجل المالك الخاص، مخزن صور خاص وسياسات CORS محددة.
- سجلت SEC-F-001: المسارات الذاتية الحالية لا تفحص `account_status` قبل القراءة أو تعديل الملف، وسياسات RLS لا تضيف شرط حالة الحساب. قد تبقى عمليات الخدمة الذاتية متاحة لحساب restricted/suspended ما دامت الجلسة صالحة.
- لم يُعامل ذلك كسياسة منع شاملة؛ معنى restricted/suspended/closed على مستوى القدرات لم يعتمد بعد وفق D-061. المطلوب اعتماد مصفوفة حالة/قدرة ثم إضافة بوابة تفويض واختبارات API وRLS والجلسات لكل حالة. D-062 يخص سلوك النسخة المنشورة أثناء مراجعة تعديل جديد، وهو قرار منفصل.
- لا تغييرات API أو RLS أو migrations أو UI أو إعدادات مستضافة؛ لا بيانات أعضاء قُرئت. لا APK أو PR أو merge أو deployment.
- CI run 197 (`47573851664`) على commit السابق `3eb3bab633c5651252162d1f3d07ae52496cfb85` اكتمل بنجاح في الوظائف الخمس. هذا لا يغطي مستند مراجعة الأمن الجديد أو تحديث الحالة الحالي.


## Product scope clarification — 2026-12-06

- The product owner confirmed that Mithaq is open to users from all Arab countries from the beginning; there is no single launch country and no blanket country-based signup gate.
- Users select their **nationality** during registration. **Country of residence** is a separate concept and should be collected only if a product flow needs it; it must not be inferred from nationality.
- D-070 is resolved and removed from the blocking matrix. D-016 is clarified so that local legal/privacy/age/identity requirements are assessed for the relevant feature or data flow, not used as an automatic global registration lock.
- The open decision inventory is now 17 items. This is a product-scope decision only; no country laws, age thresholds, verification providers or retention periods have been invented or approved.
- No database migration, API route, UI, new personal-data collection, APK, PR, merge or deployment was performed in this documentation update. CI for the resulting commits must be checked separately.


## Mithaq AI central architecture direction — 2026-12-06

- The product owner approved a centrally hosted, internally operated Mithaq AI direction with no paid third-party AI API keys or AI subscriptions.
- Architecture is documented in `docs/05-ai/MITHAQ_AI_CENTRAL_ARCHITECTURE.md`; decision D-071 is recorded in `docs/01-foundation/DECISION_LOG.md`.
- The design requires resource-aware staged rollout, isolation from API/database workloads, bounded asynchronous queues, graceful degradation, and deterministic safety controls that remain active if AI is unavailable.
- AI outputs are advisory signals. Sensitive enforcement decisions require authorized human review. No blanket moderator access to private content is granted.
- This is documentation and architectural direction only. No model/runtime, inference server, worker, AI endpoint, GPU capacity, telemetry, automated moderation, database migration or member-data processing was installed or enabled. Model licenses, Arabic evaluation, capacity, privacy and operational gates remain to be assessed before activation.
- “No paid AI API” does not mean zero hosting cost; compute, storage, bandwidth, monitoring and staffing still require capacity planning.


## Owner-exclusive AI monitoring administration — 2026-12-06

- The product owner approved D-072: administration of Mithaq AI monitoring integrations is exclusive to the verified platform owner. This includes Claude/Grok MCP connection lifecycle, tool scopes, policies, credential administration and emergency revocation.
- The architecture and security rules are documented in `docs/05-ai/MITHAQ_AI_CENTRAL_ARCHITECTURE.md` and `docs/04-security/SECURITY_ARCHITECTURE.md`.
- Owner actions require server-side identity verification, MFA/step-up and audit. Moderators/support cannot administer integrations or access their credentials.
- This does not grant blanket access to private member content. Any exceptional content processing must be purpose-bound, case-scoped, minimized, time-limited and audited. External models cannot directly impose final bans or mutate protected data/roles.
- Documentation only: no AI control panel, owner authorization implementation, MCP provider connection, credentials, model runtime, external data transfer, migrations, API endpoints or UI were created or enabled. No CI result is implied for these commits.


## Mithaq AI owner control-plane specification — 2026-12-06

- Added `docs/05-ai/MITHAQ_AI_OWNER_CONTROL_PLANE.md` as the detailed design for the owner-exclusive AI administration surface under D-072.
- Specified internal-first task routing, external integrations disconnected by default, provider billing/terms verification, exact MCP tool scopes, task-specific data allowlists, server-side secret handling, owner MFA/step-up, audit, and emergency revocation.
- Explicitly blocked paid provider use absent a separate owner decision; MCP does not make inference free. Claude/Grok are optional and cannot receive unrestricted database, Storage, Auth, or member-content access.
- Added design acceptance criteria for owner authorization, provider isolation, default-deny privacy, kill-switch behavior, and deterministic safety during AI outages.
- Documentation only. No UI, API, MCP server, provider connection, credentials, model runtime, data pipeline, migration, or member-data processing was created or enabled. CI must be checked for the resulting commits.


## Owner authorization foundation — first code increment — 2026-12-06

Implemented:
- Added `supabase/functions/_shared/owner_control.ts`, a pure fail-closed owner authorization decision helper.
- Added `supabase/functions/_shared/owner_control_test.ts` with positive and negative cases for verified Auth, registry UUID equality, malformed/non-owner subjects, AAL2, and account-state denial.
- Recorded implementation boundary and required trusted caller responsibilities in `docs/05-ai/MITHAQ_AI_OWNER_CONTROL_PLANE.md`.

Not implemented or activated:
- The helper is not wired to an endpoint and does not grant access by itself.
- No JWT verification, owner registry lookup, MFA enrollment/step-up integration, audit persistence, owner API, UI, MCP connection, provider credentials, or model runtime was added.
- No hosted Supabase configuration or database was changed.
- GitHub Actions did not return a workflow run for commit `990a7f586738621c39694afb865f4a7f877aa980`; tests are not claimed as executed or passed.

Next safe implementation gate: design and test the audited owner backend boundary, including exact Supabase AAL2 verification behavior and trusted registry lookup, before exposing even read-only owner console data.


## Owner backend implementation boundary — 2026-12-06

- Refined `evaluateOwnerAccess` so a missing owner-registry row returns the distinct `OWNER_NOT_PROVISIONED` denial rather than being conflated with a UUID mismatch; updated the Deno test accordingly.
- Added the owner authorization test to the existing API CI job so the pure gate is checked by the repository workflow.
- A read-only owner Edge Function was not registered. The audit contract explicitly prohibits audit-store migrations/endpoints until the action catalogue, integrity model, read permissions, retention and related decisions are approved. The owner-control-plane contract also requires access attempts to be durably audited and to fail closed if audit persistence is unavailable.
- Therefore the current implementation remains a pure authorization helper plus tests. There is no owner API, owner console, audit table, privileged data access, or hosted configuration change. This avoids introducing an endpoint that cannot satisfy the approved audit requirement.
- Next prerequisite: close the owner-access audit decisions in the audit contract and decision log; then implement the audit store and owner endpoint together with integration tests.
- CI has not yet been confirmed for the latest commits; no test pass is claimed.


## CI verification — owner authorization foundation — 2026-12-06

- Latest verified workflow run: [47581447289](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47581447289), run 243.
- Commit: `3f116847fcf8cbecff74b71bf59cbec52953fd6`.
- All five jobs passed: repository-checks, api-checks, web-checks, android-checks, database-tests.
- API checks explicitly ran the Deno owner authorization gate tests. The helper remains a pure decision function; no owner endpoint, registry query, MFA enrollment/step-up integration, audit persistence or console is implemented.
- Android checks ran Flutter analyze/tests and platform shell generation; no APK was packaged. Database tests used the local Supabase stack and clean migration replay; hosted Supabase was not changed.
- Evidence: `docs/09-engineering/CI_RUN_243_EVIDENCE.md`.
- This CI result does not close Phase 2 decisions or authorize blocked features. The decision closure matrix remains authoritative for open blockers.



## Phase 2 owner-selected decision policies — 2026-12-06

The product owner delegated selection of appropriate defaults for the 17 Phase 2 decision topics. The canonical product policies are now recorded in docs/01-foundation/DECISION_LOG.md, summarized in docs/09-engineering/PHASE2_DECISION_CLOSURE_MATRIX.md, and reconciled into the affected request/conversation, privacy/media, retention, safety, identity, authentication, access-control, profile-lifecycle and audit contracts.

- Product-policy defaults selected for D-018, D-019, D-020, D-021, D-022, D-025, D-029, D-034, D-039, D-045, D-051, D-056, D-061, D-062, D-064, D-067 and D-069.
- D-020 now means an authenticated participant request to delete a conversation: hide it immediately from both participants and remove active message/history/attachment content within 24 hours. Audit, report, safety/legal evidence and backups are separate categories.
- Product-policy selection is not runtime implementation. Country-specific legal evidence, providers, staffing, retention schedules, backup/restore behavior, field-by-field mapping, capability tests and fresh schema parity/rollback evidence remain blockers.
- No migrations, endpoints, UI, SDKs, telemetry, provider connections, deletion jobs, device-token collection, member-data collection or hosted Supabase changes were made. No APK was packaged, PR opened, merge performed or deployment made.
- Documentation commits in this reconciliation have not been validated by a new CI run. Earlier CI run 243 remains evidence only for its recorded code commit, not these later documentation commits.


## Phase 2 — بدء التنفيذ بعد اعتماد مالك المنتج (2026-12-06)

- اعتمد مالك المنتج السياسات الأساسية للقرارات D-018, D-019, D-020, D-021, D-022, D-025, D-029, D-034, D-039, D-045, D-051, D-056, D-061, D-062, D-064, D-067 وD-069.
- أضيفت وحدة سياسة خادمية نقية `supabase/functions/_shared/marriage_request_policy.ts`: لا تفرض سقفاً عددياً، تمنع وجود طلب معلّق مكرر بين الطرفين بأي اتجاه، وتحدد انتهاء الطلب بعد 30 يوماً، وتغلق عند غياب السياسة أو الأهلية أو وجود حظر/تهدئة.
- أضيفت اختبارات Deno للوحدة وربطت في Quality Gate. هذه وحدة سياسة فقط؛ لم تُوصل بمسار API أو قاعدة البيانات، ولا تنشئ طلبات فعلية.
- لم تتغير قاعدة البيانات المستضافة، ولم تُنشأ migrations أو endpoints أو واجهات Phase 2، ولم تُجمع بيانات أعضاء.
- حالة الاختبارات: يُنتظر التحقق من CI على commit التنفيذ؛ لا يُعلن نجاح قبل ظهور نتيجة GitHub Actions.
- تبقى بوابات القانون، مزود التحقق/الإشعارات، فريق الإشراف، الاحتفاظ والنسخ الاحتياطية، كتالوج المدن وتطابق المخطط قبل التفعيل.

## Phase 2 implementation increment — 2026-12-06

The following source-level components are now implemented on the Phase 2 development branch; this does not mark Phase 2 complete:

- Central account capability map for active, restricted, suspended, closed and unknown states, wired into the authenticated account/profile API; restricted/suspended retain only self-read and cannot update their profile, while closed/unknown fail closed.
- Local authenticated API integration checks now exercise those account states using ordinary member tokens and local-only service-role fixture updates.
- Field-level profile visibility decision helper: fields default to private, explicitly configured audiences require verified/eligible status or mutual request acceptance, and identity/contact/credential/report/moderation/risk fields are never shareable to other members.
- Marriage-request policy enforces 30-day request expiry and requires a centrally supplied pair-cooldown duration after decline/expiry, with no hard-coded default; no pair cooldown applies on withdrawal. It also validates authorized recipient/sender/trusted-worker transitions. It remains a pure helper; no DB persistence or request endpoint exists.
- Added fail-closed marriage eligibility and conversation access helpers covering Auth, active account, published profile, identity/age result, country feature gate, safety hold, immutable two-member participation and current block state.
- Deno tests for these helpers are registered in the repository quality workflow. The latest run result must still be verified before claiming they pass.

Still absent are Phase 2 persistence, RLS for the new domains, transactional request/conversation operations, discovery, identity provider/manual review, report/block case workflows, messaging, media grants, notifications, audit/consent persistence and deletion workers. The pure eligibility, visibility and conversation helpers are not yet attached to member-facing routes. A narrow profile/RLS/Storage hardening migration candidate is present on this branch and has passed local clean replay, pgTAP and rollback/reapply CI. No new domain migrations for requests, conversations, reports, identity verification or discovery have been added; D-069 and the relevant country/retention/provider gates remain mandatory. No hosted database, production deploy, PR, merge or APK was changed.


## Phase 2 authorization hardening — 2026-12-06

- Tightened field-level privacy so non-owner access requires the field to be explicitly present in a server-owned approved-shareable-field catalogue; a caller-provided audience alone cannot expose an arbitrary field.
- Tightened marriage eligibility so missing/undefined safety state is denied, as are missing Auth, profile, identity, age, country or policy approvals.
- Tightened conversation access to require exactly two distinct participants, current active status for both participants, an accepted originating request, an active conversation, an explicitly clear bilateral block check and an enabled country feature gate. Missing account/block/policy data denies access.
- Added the new Deno tests to the repository quality gate. These remain reusable authorization helpers and do not yet constitute DB-backed request, chat or discovery functionality.


## Phase 2 additional safety policies — 2026-12-06

- Added a bilateral block decision helper with immediate mutual interaction denial effects, idempotent block/unblock handling and no automatic restoration of prior consent.
- Added explicit per-photo/per-recipient media grant policy with owner confirmation, mutual acceptance, verified recipient, seven-day expiry, revocation and read-only access by default.
- Added exceptional moderator content access decision gate requiring verified moderator role, assigned case, exact resource scope, step-up authentication, two distinct approvers, available audit logging and a maximum 30-minute session.
- Added conversation deletion policy: authenticated participant request, immediate hide, stable 24-hour deadline for active messages/attachments/derived media, and separately governed treatment for safety evidence, audit records and backups. Holds must be authorized and scoped to the exact conversation/data class.
- Added Deno tests for each policy and registered them in the repository Quality Gate. These are pure decision helpers; the DB persistence, audit writer, workers, media signing and member-facing endpoints are not yet implemented.


## Private profile API/editor alignment — 2026-12-06

- Restricted the owner-profile API to the display name and a minimal own-profile DTO. The legacy free-form country/city inputs and single global visibility switch are no longer accepted or returned.
- Updated the OpenAPI contract, web editor, Android editor and authenticated API integration test together.
- The physical legacy columns remain untouched for loss-aware future migration; no data was rewritten. Read-only Preview aggregate inspection showed one profile row, private visibility, and no country/city values.
- The profile remains a private draft. No discovery or publication behavior was enabled.


## Registration nationality selection — 2026-12-06

- Added the Arab nationality selector to web and Android registration. It stores the user's explicit country choice in Auth user metadata as `nationality_country_code`.
- A canonical 22-entry ISO alpha-2 catalogue is maintained at `shared/catalogues/arab_countries.json`; the web public asset and Flutter asset are synchronized copies validated in CI and by a Flutter catalogue test.
- The value is self-declared only. It is not proof of citizenship, residence, identity/age eligibility, authorization, or a country signup restriction. Residence remains separate and is not inferred.


## Additional lifecycle and notification policy gates — 2026-12-06

- Added a privacy-safe notification policy: in-app delivery is primary, push requires user opt-in plus an approved/available provider and registered device, and push payloads contain only a generic notification pointer/category/time.
- Added an account-closure decision helper: owner authentication and step-up are required; discovery, requests, conversations and media are disabled immediately; deletion is queued idempotently and Auth deletion is never the first step.
- Added trusted deletion-stage gating with explicit closure confirmation, worker authorization, dependency completion and scoped legal-hold checks.
- Added Deno tests and registered both helpers in CI. These policies do not activate notification providers, collect device tokens or run deletion jobs.


## Report and profile publication policy gates — 2026-12-06

- Added a bounded report-intake decision helper with the approved category set, server-resolved resource authorization, moderation coverage/rate-control gates, narrative bounds, no attachment acceptance, and explicit proof that a report never imposes an automated sanction. AI classification/priority is advisory only.
- Added revision-based profile publication policy for D-062: owner submissions remain private while the last approved snapshot stays visible; only an assigned, stepped-up, audited reviewer can approve/reject the exact pending revision; a safety hold hides the published snapshot immediately.
- Added Deno tests and registered both policy suites in CI. These helpers do not create report/publication tables, queues or endpoints, and do not activate moderation operations or discovery.


## CI verification — profile, registration, report and publication policies — 2026-12-06

- GitHub Actions run [47622616841](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47622616841) completed successfully on commit `e1a78a6b2b2eb23a62e319368e9ae84646ba608d` across all five jobs: repository, API/Deno, web build, Android/Flutter and database tests.
- API/Deno validated the report intake and profile publication snapshot policy tests alongside account, request, block, photo, moderator, deletion and notification policy tests.
- Android ran Flutter analyze and tests including the 22-country nationality catalogue asset; web type-check and build passed.
- Database job started the local Supabase stack, replayed all existing migrations from a clean database, passed pgTAP identity/RLS tests and the authenticated API integration test, then stopped the stack successfully.
- No migration, hosted schema change, PR, merge, production deployment or APK packaging was performed.


## Direct database profile-write boundary — 2026-12-06

- Read-only Supabase Preview inspection confirmed the legacy authenticated column grants still allowed direct owner updates to `country_code`, `city_name` and `visibility`, bypassing the narrowed profile API.
- Added a narrowly scoped migration candidate that revokes those three update grants and changes the owner UPDATE policy to require `user_accounts.account_status = 'active'`. The legacy columns and owner SELECT behavior remain intact.
- Expanded pgTAP coverage for the display-name-only update grant and for restricted/suspended/closed account write denial through direct SQL/RLS.
- Added a reversible down migration and a CI rollback/reapply rehearsal against the disposable local Supabase database. The hosted Preview project remains untouched.
- Migration rollout is not complete until the new CI run and rollback rehearsal pass; no hosted migration has been applied.


## Request cooldown configuration correction — 2026-12-06

- Removed the unapproved fixed 30-day pair cooldown. D-018 fixes the request expiry at 30 days but leaves post-decline/expiry cooldown duration configurable through a server-owned policy.
- Request creation requires a positive safe-integer `pairCooldownMs` supplied by the central server policy. Missing, zero or invalid configuration fails closed so decline/expiry cannot be followed by an immediate repeat.
- Added tests for custom durations, exact expiry boundary, explicit zero and missing/invalid configuration.
- Hardened photo grant checks so both `null` and `undefined` block state deny access rather than being treated as unblocked.


## Policy consistency review — 2026-12-06

- Removed the incorrect fixed 30-day request-pair cooldown. The 30-day request expiry remains fixed as approved; the post-decline/expiry cooldown is a positive server-owned duration parameter with no guessed default. Missing, zero, malformed or negative configuration fails closed.
- Hardened photo grant read/create paths so an unknown or missing block-state value cannot be interpreted as an unblocked pair.


## Account-state enforcement at direct RLS and Storage boundaries — 2026-12-06

- Extended the branch-only profile write-scope migration with caller-scoped, no-argument SECURITY DEFINER capability checks derived from `auth.uid()`.
- Closed accounts retain owner-read access only to their account-status row so the authenticated API can return the existing `ACCOUNT_ACCESS_DISABLED` response; the owner profile and membership code are hidden from direct PostgREST reads after closure.
- All four private profile-photo Storage operations now require an active account, preventing restricted/suspended/closed accounts from bypassing the API through direct Storage calls.
- Expanded pgTAP with direct RLS tests for closed-profile/code reads and helper results; Storage policy tests now assert the active-state gate.
- Expanded the down/up rehearsal to verify the new helpers, read policies and Storage policies are fully removed/restored on rollback.
- The hosted Preview database and Storage policies remain unchanged; this is still a local migration candidate awaiting clean CI replay and rollback evidence.


## Verified CI — profile RLS, Storage and direct account-state enforcement — 2026-12-06

- GitHub Actions run [47624948361](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47624948361) passed all five jobs on commit `ffd3f23d33abf22ae6e228fc0fefe194d50d38f8`.
- Repository, API/Deno, web and Android/Flutter checks passed.
- Database replay applied the branch's nine migrations from an empty local database; pgTAP passed 67 assertions including direct authenticated UPDATE denial and closed-account profile/membership reads; the candidate migration rollback/reapply rehearsal passed; authenticated API integration passed; local Supabase stopped successfully.
- This evidence applies to the named commit only. Any later commit requires its own CI result. Hosted Supabase Preview remains unchanged.
- Phase 2 is not complete: the DB-backed request, chat, report, media-grant, audit, notification-outbox and deletion-worker domains remain unimplemented.


## Urgent-report rate lane and closure/legal-hold separation — 2026-12-06

- Replaced the unrestricted urgent-report rate bypass with a separately configured priority rate lane. Ordinary report limits do not block the urgent lane, but the urgent lane itself must be available and explicitly allow the submission; missing, unknown or exhausted priority state fails closed.
- Ensured a scoped legal hold cannot block the first, non-destructive account-closure stage. Account hiding and interaction shutdown proceed immediately; holds apply only to the relevant destructive data stage.
- Added fail-closed input validation for an invalid closure clock and tests for the new urgent and legal-hold boundaries.
- Updated the owning safety and account-lifecycle contracts. No report endpoint, rate-limit store, deletion worker, schema change or hosted configuration has been activated.


## Verified CI — consolidated security policy hardening — 2026-12-06

- GitHub Actions run [47628825291](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47628825291) passed all five jobs on commit `c2200b0a59601728d77aa04fceeb8b5cd7803121`.
- The API/Deno job validated strict owner authorization, account capabilities, field visibility, eligibility, conversation authorization and deletion, bilateral blocking, photo grants, exceptional moderator access, notification privacy, account closure/deletion, report intake, profile publication/hide and marriage-request policy.
- Web type-check/build, Android Flutter analyze/tests and repository contract validators passed.
- Database verification started local Supabase, replayed all branch migrations from a clean database, passed pgTAP/RLS, migration rollback/reapply and authenticated API integration, then stopped local Supabase.
- Evidence applies to the exact commit above. The candidate RLS/Storage migration and all source changes remain branch-only. Hosted Supabase Preview/Production, Vercel production, APK artifacts, PR and merge were not changed.
- Phase 2 remains incomplete: policy helpers are not a substitute for transactional persistence, RLS/domain tables, member endpoints, UI, staffed moderation, identity provider, audit writer, notification outbox or deletion workers.


## Preview security-advisor remediation — 2026-12-06

- Applied `20261206153503_account_capability_helpers_private_schema` to the dedicated `bye-pro-marriage-preview` project after the profile-boundary migration.
- Post-migration read-only checks passed: both helper functions exist only in `app_private`; both are `SECURITY INVOKER`; authenticated has the schema/function privileges required by RLS; anon has neither; no public RPC helper remains; all seven profile, membership-code and Storage policies use the private helpers.
- Supabase security/performance/health advisors now report only one warning: Auth leaked-password protection is disabled. The two prior exposed SECURITY DEFINER warnings are gone.
- The repository migration and rollback filenames are aligned with Preview's exact migration version. The quality gate now checks both migrations and rehearses rollback/reapply of both; the latest CI result must still be verified before declaring the repository chain green.
- No production database or Auth settings were changed.


## Member block storage/API implementation increment — 2026-12-06

- Added `public.member_blocks` as an active-state-only unilateral edge table with a pair primary key, no-self constraint, server-generated timestamp and RLS.
- Removed direct table privileges for `anon`, `authenticated` and `public`. Raw blocker/target account UUIDs remain inside the database and are not exposed through PostgREST table reads.
- Added private `app_private` SECURITY DEFINER functions for own-block listing, creation and removal, with narrow public SECURITY INVOKER RPC wrappers. The list returns only the target's public membership code and server timestamp; create/remove return only booleans.
- Added authenticated `GET /me/blocks`, `POST /me/blocks` and `DELETE /me/blocks/{target_membership_code}` routes to api-v1. A member can list/remove only their own outgoing block; a member cannot inspect or remove another member's outgoing block.
- Restricted/suspended members retain block/unblock as a self-protection action. Closed/unknown accounts are denied; unverified email is denied for mutations; self-block and malformed targets are rejected; unknown targets receive a generic result.
- The web and Android account screens currently support viewing the member's own outgoing list and unblocking. The add-block UI is intentionally held until a protected discovery/profile-selection flow supplies a trusted target; a free-form membership-code lookup would introduce enumeration risk before adaptive rate controls exist.
- Added pgTAP coverage for raw table privilege denial, RPC privilege boundaries, pair isolation, one-sided removal, idempotency, self-block and closed-account checks. The migration rehearsal tests down/up and full rollback order.
- The bilateral block predicate is implemented in the private schema, but discovery, request, conversation and media endpoints do not yet consume it. Each such route must query both directions before granting access; the presence of the block row alone does not yet claim those features are implemented.
- The RPC migration `20261206190000_secure_member_block_rpc_access.sql` and the block table/policy migrations remain branch-only; none has been applied to Preview or Production.


## Central block-safety capability clarification — 2026-12-06

- Added an explicit `canManageOwnBlocks` capability to the central account capability map.
- Active, restricted and suspended accounts can manage only their own outgoing block list as a narrowly scoped self-protection action. This does not grant any other member interaction, profile write, discovery, request, conversation, message or media access.
- Closed and unknown account states deny block management.
- The API checks this capability explicitly rather than relying only on the general self-read capability.
- The original block test fixture now restores the cryptographic membership-code generator after its forced-collision test. The latest expanded suite contains 115 pgTAP assertions, all passing on the verified branch commit `04662cfca90fd20da10cfdabd0994f9d5a4bf927`.


## Verified guarded member-block boundary — 2026-12-06

- GitHub Actions run [47675148619](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47675148619) passed all five jobs on commit `04662cfca90fd20da10cfdabd0994f9d5a4bf927`.
- The clean local database replay includes `20261206190000_secure_member_block_rpc_access.sql`; all 115 pgTAP/RLS assertions passed.
- The migration rollback/reapply rehearsal and shell syntax check passed, followed by authenticated API integration for create/idempotency/list/reverse block/own unblock and privacy isolation.
- API/Deno, web build, Android Flutter analyze/tests and repository checks also passed on the same commit.
- Authenticated/anonymous clients have no direct privileges on `public.member_blocks`; public wrapper RPCs are SECURITY INVOKER and only return public membership codes/timestamps or mutation booleans. Raw UUID access is contained in private server-side routines.
- This is branch-only evidence. The new migration has not been applied to Supabase Preview or Production; no production deployment, APK, PR or merge occurred.
- Phase 2 remains incomplete. The block predicate must still be integrated into discovery, request, conversation and media authorization; other DB-backed domains, user-facing create-block flow, report/moderation, verification, notifications and deletion remain pending.


## Date-range and request-cooldown boundary hardening — 2026-12-06

- Photo-grant creation now checks that adding the approved seven-day duration remains within the supported JavaScript date range. Overflow returns a fail-closed `CURRENT_TIME_INVALID` decision instead of throwing while serializing the timestamp.
- Added a regression test using the maximum valid JavaScript date.
- Reconciled request-cooldown status wording with the current helper: `pairCooldownMs` must be a positive server-owned safe integer; zero/missing/malformed values fail closed. Request expiry remains 30 days; no fixed post-decline/expiry duration is invented.
- No persistence, endpoint, provider, hosted configuration or member data collection was added.


## Profile approval versus owner publication — 2026-12-06

- Hardened the pure profile-publication policy so reviewer approval transitions an exact pending revision only to `approved_unpublished`; the existing published snapshot remains visible and the newly approved revision remains private.
- Added a separate `publish_revision` action restricted to the account owner, requiring step-up, audit availability, the exact approved-unpublished revision and a server-computed positive result for all current publication gates. Missing/false gate state fails closed.
- Publishing consumes the approved-unpublished reference and makes only that exact revision visible. A reviewer cannot publish, approval alone cannot publish, and a new revision cannot overwrite one awaiting owner publication.
- The helper remains a pure policy primitive. No snapshot table, review queue, publish endpoint, discovery route or profile-version data collection was added because the field dictionary and retention/jurisdiction gates are still outstanding.
- The same commit records a fresh read-only Supabase Preview catalog/migration/RLS/Storage baseline. The three member-block migrations remain branch-only; no hosted migration or configuration was changed.


## Nationality metadata boundary — 2026-12-06

- Web and Android registration both select a self-declared nationality from the shared 22-country Arab catalogue and send `nationality_country_code` as Supabase Auth user metadata.
- The Auth signup trigger creates `user_accounts`, a private `user_profiles` row and the membership code; it does not copy nationality into `user_profiles.country_code`. The two concepts remain separate, and registration does not collect residence.
- The value is not proof of citizenship, residence, age/identity eligibility or a country authorization signal. A dedicated correction UI and any additional use/retention beyond the Auth-account lifetime remain gated.
- Added pgTAP and authenticated local integration assertions for the Auth-metadata/profile-column separation. This does not add a database column or change hosted data.


## Self-service nationality correction UI — 2026-12-06

- Added a private account-area editor for self-declared nationality metadata on web and Android, using the same 22-country catalogue as registration.
- The correction writes only the authenticated member's Supabase Auth user metadata and preserves other metadata keys. It does not write `user_profiles.country_code`, residence or any public/member DTO.
- The UI explains that nationality is self-declared, is not proof of legal citizenship, is not residence and does not determine feature eligibility. An unavailable/malformed catalogue fails closed.
- The local Auth integration test now exercises a normal signed-in user's metadata correction and confirms the profile country column remains separate. No migration or hosted change is involved.


## Verified self-service nationality correction and final integration — 2026-12-06

- Commit `c5631ae72a2e24a38b91db838e996939b9844251` passed all five GitHub Actions jobs in run [47686845553](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47686845553).
- Verified web and Android account-area nationality correction using the shared 22-country catalogue; Auth metadata is updated only by the authenticated member, all existing metadata keys are preserved, and profile `country_code` remains untouched.
- The authenticated API integration test logs the local member in before updating Auth metadata, then verifies the new value and checks the profile country column remains null.
- Clean local replay, all 117 pgTAP/RLS assertions, migration rollback/reapply, rollback shell syntax, authenticated API integration, web type-check/build, Flutter analyze/tests and repository checks all passed.
- No hosted Supabase migration/config change, PR, merge, production deployment or APK packaging occurred.


## Verified nationality correction, catalogue validation and block-input hardening — 2026-12-06

- Commit `a94621dcf8861eb5c89a382ac07ccc95f40dbd43` passed all five GitHub Actions jobs in run [47687986906](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47687986906).
- Web registration and the account-area nationality correction editor now both reject malformed catalogue data before rendering or saving: exactly 22 unique ISO alpha-2 codes, with non-empty Arabic and English names.
- The mobile account-area editor uses the same bundled 22-country catalogue and the same strict metadata boundary. Nationality remains Auth-only self-declaration; it does not populate profile country/residence or authorize any feature.
- The bilateral block command helper now rejects blank, padded and non-string member identifiers at runtime and refuses malformed stored block edges during unblock. New Deno tests cover these cases.
- CI passed API/Deno, web type-check/build, Flutter analyze/tests, repository contract checks, clean local migration replay, all 117 pgTAP/RLS assertions, migration rollback/reapply, rollback shell syntax and authenticated API integration.
- The branch-only block migrations remain unapplied to hosted Supabase Preview/Production. No PR, merge, production deployment or APK release occurred.
