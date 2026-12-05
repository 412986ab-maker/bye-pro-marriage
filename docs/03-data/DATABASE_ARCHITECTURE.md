# DATABASE ARCHITECTURE
الإصدار: 1.0-draft

## المبادئ
- PostgreSQL كمصدر الحقيقة للبيانات.
- UUID داخلي للكيانات؛ كود العضوية معرف عام منفصل وغير سري.
- قيود فريدة وفحوص مرجعية وقيود انتقال الحالات في الخادم وقاعدة البيانات حيث يناسب.
- فصل بيانات الهوية والتحقق عن الملف العام.
- أقل قدر من البيانات، مع غرض ومدة احتفاظ لكل فئة.
- جميع التوقيتات تخزن UTC وتعرض وفق المنطقة الزمنية للمستخدم.
- لا تخزن المبالغ أو العملات في الإصدار الأول ما لم تظهر حاجة منتج حقيقية.

## المجالات والجداول المقترحة
### الحساب والعضوية
- auth identities (يديرها مزود المصادقة).
- user_accounts
- membership_codes

### الملف والتفضيلات
- user_profiles
- profile_attributes
- partner_preferences
- profile_visibility_settings
- profile_photos
- photo_access_grants

### التحقق والثقة
- verification_cases
- verification_evidence_metadata
- trust_events
- risk_reviews

### التفاعل
- marriage_requests
- marriage_request_events
- conversations
- conversation_members
- messages
- blocks

### السلامة والإدارة
- reports
- moderation_cases
- moderation_actions
- appeals
- admin_roles
- admin_permissions
- audit_logs

### الإقليم والإشعارات والموافقات
- countries
- regions
- cities
- notification_preferences
- notification_events
- consent_records
- data_subject_requests

## كود العضوية
- يولد على الخادم بمصدر عشوائية آمن.
- قيد UNIQUE على القيمة.
- لا يعاد استخدامه حتى بعد حذف الحساب؛ يحتفظ بسجل tombstone محدود البيانات للمنع.
- لا يستخدم كعامل مصادقة أو سر.
- يمنع تخمين الحسابات عبر تحديد معدل البحث وعدم كشف معلومات إضافية.

## الصور والوثائق
لا تخزن وثائق الهوية في جدول الملف أو مسار عام. خزّن metadata الضرورية فقط، وافصل مفاتيح الوصول. الوصول عبر صلاحية خادمية وروابط مؤقتة.

## الصلاحيات
يجب تصميم RLS واختبارها لكل جدول وسياسة، بما فيها القراءة والإنشاء والتعديل والحذف. لا تنشأ سياسة عامة تسمح لكل مستخدم مسجل بقراءة كل الملفات.

## الحذف والاحتفاظ
تعريف جداول وسياسات احتفاظ منفصلة للحساب والبلاغات وسجلات التدقيق والتحقق. لا تحتفظ بوثائق الهوية إلى أجل غير محدد. الاستثناءات القانونية يجب توثيقها.

## قبل إنشاء migrations
يجب اعتماد ERD، قاموس البيانات، حالات الكيانات، قواعد الوصول، وسياسات الحذف والاحتفاظ.