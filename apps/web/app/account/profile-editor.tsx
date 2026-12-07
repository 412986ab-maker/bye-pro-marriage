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
  const [displayName, setDisplayName] = useState(initialProfile.display_name ?? "");
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setSaved(false);
    const payload: ProfileUpdateInput = { display_name: displayName.trim() || null };
    startTransition(async () => {
      const result = await updateProfileAction(payload);
      setMessage(result.message);
      setSaved(result.ok);
      if (result.ok && result.profile) {
        setDisplayName(result.profile.display_name ?? "");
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
        الاسم المعروض خاص بك حالياً ولا يثبت الهوية أو ينشر الملف. جمهور كل حقل
        سيُدار بصورة مستقلة بعد اعتماد إعداداته.
      </p>
      <p className="profile-state-note" role="note">
        هذه الحالة يحددها الخادم. حتى حالة «منشور» لا تعني الظهور تلقائياً؛
        تظل أهلية العمر والهوية وسياسة الدولة والمراجعة وموافقتك على الظهور شروطاً مستقلة.
        إذا كانت الحالة غير معروفة، يبقى الملف خاصاً.
      </p>
      <form className="profile-editor-form" onSubmit={submit}>
        <label htmlFor="profile-display-name">الاسم المعروض</label>
        <input
          id="profile-display-name"
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          maxLength={100}
          placeholder="كيف تحب أن يظهر اسمك؟"
          autoComplete="nickname"
        />
        <button className="primary-action profile-save-action" type="submit" disabled={isPending}>
          {isPending ? "جارٍ الحفظ..." : "حفظ الاسم"}
        </button>
        <p className={`profile-save-message${saved ? " is-success" : ""}`} role="status" aria-live="polite">
          {message}
        </p>
      </form>
    </section>
  );
}
