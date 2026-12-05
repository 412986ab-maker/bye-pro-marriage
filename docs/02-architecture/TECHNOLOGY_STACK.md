# TECHNOLOGY STACK
الإصدار: 1.1-draft

## اختيارات الإصدار الأول
| المجال | الاختيار | النسخة المرجعية الحالية | سبب الاختيار / شرط |
|---|---|---:|---|
| Web | Next.js + TypeScript | Next.js 16.5.0 | صفحات عامة وSEO وتجربة متجاوبة |
| UI Runtime | React | 19.3.1 | أساس واجهة Next.js |
| Android | Flutter + Dart | Flutter 3.50.1 / Dart 3.14 | قاعدة تطبيق موحدة وتجربة Android |
| State | Riverpod | 3.5.0 | إدارة حالة واضحة في Flutter |
| Database | PostgreSQL | Supabase Postgres 15 local baseline | معاملات وعلاقات وقيود قوية |
| Backend platform | Supabase كبداية | CLI 2.67.1 في CI حالياً | Auth وPostgres وStorage وRealtime |
| Web Auth | Supabase Auth + `@supabase/ssr` | `@supabase/ssr` 0.12.7 / `supabase-js` 2.122.1 | جلسات SSR عبر cookies؛ المفتاح العام فقط |
| Android Auth | Supabase Flutter | `supabase_flutter` 2.18.3 | جلسة Auth مشتركة وemail/password؛ لا مفاتيح إدارية في التطبيق |
| Storage | Private object storage | غير مهيأ | الصور والوثائق ليست عامة |
| Notifications | Firebase Cloud Messaging | مؤجل | إشعارات Android والويب عند الحاجة |
| Monitoring | Sentry أو بديل معتمد | غير معتمد بعد | تتبع الأعطال مع تقليل البيانات الحساسة |
| CI | GitHub Actions | مفعّل | فحوص واختبارات وبناء آلي |

تُثبت نسخ الأدوات عند إعداد كل workspace، وتراجع قبل تحديثها. لا تستخدم قناة beta أو canary في إصدارات الإنتاج.

## شروط اعتماد Supabase
- تصميم Row Level Security لكل جدول مكشوف.
- عدم الاعتماد على إخفاء الواجهة كحماية.
- استخدام مفاتيح server-side السرية في الخادم فقط.
- سياسات تخزين خاصة وروابط موقعة قصيرة العمر.
- نسخ احتياطي واختبار استعادة.
- مراجعة مناطق الاستضافة ومكان معالجة البيانات.
- اختبار حمل وتكلفة قبل التوسع.

## قواعد Flutter
- فصل presentation/application/domain/data.
- Riverpod لإدارة الحالة والاعتمادات.
- go_router للتنقل عند بدء التطبيق.
- Material 3 مع نظام تصميم خاص.
- دعم العربية والإنجليزية.
- Supabase Flutter للمصادقة؛ استدعاء Edge Function المشتركة بBearer token بدلاً من القراءة المباشرة لجداول الحساب.
- لا تضف حزماً دون تقييم الصيانة والأمان والحجم.

## قواعد Web
- TypeScript بوضع صارم.
- فصل صفحات العرض عن منطق الأعمال.
- التحقق من المدخلات على الخادم.
- استخدام `@supabase/ssr` لجلسات cookies؛ لا تخزن جلسة الويب في localStorage.
- حماية الجلسات وCSRF/XSS وفق نمط المصادقة.
- لا تكشف بيانات خاصة في HTML أو metadata أو نتائج البحث.

## ما يؤجل
Redis، محرك بحث مستقل، Kubernetes، WebRTC، نماذج AI محلية، بنية microservices متعددة، وأي مكونات عالية التعقيد لا تثبت الحاجة إليها.

## القرار
هذه النسخ هي أساس التنفيذ الأولي فقط، ولا تعني نشر التطبيقات أو إنشاء خدمات خارجية. لا يعتبر أي مزود أو خدمة قد تم إنشاؤها أو ربطها بعد.
