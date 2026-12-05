# DATABASE ERD
الإصدار: 1.0-draft

هذا نموذج علاقات أولي للنقاش، وليس migration جاهزاً. يجب اعتماد أنواع الحقول والقيود وسياسات الحذف قبل التنفيذ.

```mermaid
erDiagram
  USER_ACCOUNT ||--|| USER_PROFILE : owns
  USER_ACCOUNT ||--o{ MEMBERSHIP_CODE : assigned
  USER_ACCOUNT ||--o{ PARTNER_PREFERENCE : defines
  USER_ACCOUNT ||--o{ PROFILE_PHOTO : uploads
  USER_ACCOUNT ||--o{ VERIFICATION_CASE : requests
  USER_ACCOUNT ||--o{ MARRIAGE_REQUEST : sends
  USER_ACCOUNT ||--o{ MARRIAGE_REQUEST : receives
  MARRIAGE_REQUEST ||--o{ REQUEST_EVENT : records
  MARRIAGE_REQUEST ||--o| CONVERSATION : may_create
  CONVERSATION ||--o{ CONVERSATION_MEMBER : contains
  USER_ACCOUNT ||--o{ CONVERSATION_MEMBER : joins
  CONVERSATION ||--o{ MESSAGE : contains
  USER_ACCOUNT ||--o{ MESSAGE : authors
  USER_ACCOUNT ||--o{ USER_BLOCK : blocks
  USER_ACCOUNT ||--o{ REPORT : submits
  REPORT ||--o| MODERATION_CASE : creates
  MODERATION_CASE ||--o{ MODERATION_ACTION : records
  MODERATION_CASE ||--o{ APPEAL : receives
  USER_ACCOUNT ||--o{ AUDIT_EVENT : subject
  USER_ACCOUNT ||--o{ CONSENT_RECORD : grants
  USER_ACCOUNT ||--o{ NOTIFICATION_EVENT : receives
```

## قواعد العلاقات
- معرفات الحسابات الداخلية UUID.
- كود العضوية مستقل وله قيد UNIQUE وسجل منع إعادة الاستخدام.
- لا تكرر بيانات الملف داخل طلب الزواج إلا إذا كان هناك snapshot له مبرر واضح وسياسة احتفاظ.
- الرسائل مرتبطة بمحادثة وبمرسل عضو فيها.
- يجب التحقق من membership في المحادثة عند القراءة والإرسال.
- لا ينشأ conversation إلا نتيجة قبول متبادل صحيح.
- سجل التدقيق append-oriented ومحمي من التعديل غير المصرح.
- أدلة التحقق لا تكون في profile أو storage عام.

## ما يجب حسمه قبل migrations
1. سياسة حذف الحساب والاحتفاظ بالبلاغات.
2. هل يسمح بأكثر من طلب نشط بين الشخصين؟
3. سياسة الطلبات المنتهية وإعادة الإرسال.
4. قواعد تعدد الصور ومنح الوصول.
5. نطاق البيانات التي تظهر في البحث.
6. سياسة حذف الرسائل وإنهاء المحادثات.
7. الفصل بين الهوية القانونية والاسم المعروض.
8. متطلبات إقامة البيانات حسب الدول المستهدفة.