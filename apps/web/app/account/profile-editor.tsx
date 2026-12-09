"use client";

import { useState, useTransition, type FormEvent } from "react";

import { updateProfileAction, type ProfileUpdateInput } from "./actions";

type Profile = ProfileUpdateInput & {
  profile_status: string;
  updated_at: string;
};

const profileStatusLabels: Record<string, string> = {
  draft: "مسودة خاصة",
  pending_review: "قيد المراجعة",
  published: "منشور — مع بقاء شروط الظهور واجبة",
  hidden: "مخفي عن الاكتشاف",
  suspended: "موقوف عن الظهور"
};

export function ProfileEditor({ initialProfile }: { initialProfile: Profile }) {
  const initialName = initialProfile.display_name ?? "";
  const [displayName, setDisplayName] = useState(initialName);
  const [savedName, setSavedName] = useState(initialName);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();
  const hasChanges = displayName.trim() !== savedName;

  function discardChanges() {
    setDisplayName(savedName);
    setMessage("");
    setSaved(false);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending || !hasChanges) return;

    setMessage("");
    setSaved(false);
    const payload: ProfileUpdateInput = {
      display_name: displayName.trim() || null
    };

    startTransition(async () => {
      const result = await updateProfileAction(payload);
      setMessage(result.message);
      setSaved(result.ok);

      if (result.ok && result.profile) {
        const confirmedName = result.profile.display_name ?? "";
        setDisplayName(confirmedName);
        setSavedName(confirmedName);
      }
    });
  }

  return (
    <section className="profile-editor">
      <div className="profile-editor-heading">
        <div>
          <p className="eyebrow">ملفك الشخصي</p>
          <h2>معلوماتك الأساسية</h2>
        </div>
        <span className="profile-draft-state">
          {profileStatusLabels[initialProfile.profile_status] ?? "حالة غير معروفة — خاص"}
        </span>
      </div>

      <p className="profile-editor-intro">
        يمكنك تعديل الاسم المعروض فقط في الوقت الحالي. لا يثبت الاسم الهوية
        ولا يؤدي حفظه إلى نشر الملف أو إظهاره للأعضاء.
      </p>

      <p className="profile-state-note" role="note">
        حالة الملف يحددها الخادم. حتى حالة «منشور» لا تعني الظهور تلقائياً؛
        تظل أهلية العمر والهوية وسياسة الدولة والمراجعة وموافقتك على الظهور شروطاً مستقلة.
        إذا كانت الحالة غير معروفة، يبقى الملف خاصاً.
      </p>

      <div className="profile-name-preview" aria-label="معاينة الاسم المعروض داخل حسابك">
        <div className="profile-name-preview-topline">
          <span>معاينة خاصة داخل حسابك</span>
          <span className="profile-name-preview-private">خاصة</span>
        </div>
        <strong dir="auto">{displayName.trim() || "اسمك المعروض سيظهر هنا"}</strong>
        <p>هذه معاينة لك وحدك، ولا تنشئ صفحة عامة أو إذناً بمشاركة بياناتك.</p>
      </div>

      <form className="profile-editor-form" onSubmit={submit}>
        <label htmlFor="profile-display-name">الاسم المعروض</label>
        <input
          id="profile-display-name"
          value={displayName}
          onChange={(event) => {
            setDisplayName(event.target.value);
            setMessage("");
            setSaved(false);
          }}
          maxLength={100}
          placeholder="كيف تحب أن يظهر اسمك؟"
          autoComplete="nickname"
          dir="auto"
          aria-describedby="profile-name-help profile-name-count"
        />
        <div className="profile-name-meta">
          <span id="profile-name-help">اختياري، وبحد أقصى 100 حرف.</span>
          <span id="profile-name-count" dir="ltr">{displayName.length}/100</span>
        </div>

        <div className="profile-editor-actions">
          <button
            className="primary-action profile-save-action"
            type="submit"
            disabled={isPending || !hasChanges}
          >
            {isPending ? "جارٍ الحفظ..." : "حفظ الاسم"}
          </button>
          <button
            className="profile-discard-action"
            type="button"
            onClick={discardChanges}
            disabled={isPending || !hasChanges}
          >
            إلغاء التعديلات
          </button>
        </div>

        <p className={`profile-save-message${saved ? " is-success" : ""}`} role="status" aria-live="polite">
          {message}
        </p>
      </form>
    </section>
  );
}
