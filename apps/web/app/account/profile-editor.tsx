"use client";

import { useState, useTransition, type FormEvent } from "react";

import { updateProfileAction, type ProfileUpdateInput } from "./actions";

type Profile = ProfileUpdateInput & {
  profile_status: string;
  updated_at: string;
};

const visibilityLabels: Record<ProfileUpdateInput["visibility"], string> = {
  private: "خاص — أنا فقط",
  members: "الأعضاء المؤهلون",
  approved_connections: "الأشخاص الذين أوافق عليهم",
};

export function ProfileEditor({ initialProfile }: { initialProfile: Profile }) {
  const [displayName, setDisplayName] = useState(initialProfile.display_name ?? "");
  const [countryCode, setCountryCode] = useState(initialProfile.country_code ?? "");
  const [cityName, setCityName] = useState(initialProfile.city_name ?? "");
  const [visibility, setVisibility] = useState<ProfileUpdateInput["visibility"]>(
    initialProfile.visibility as ProfileUpdateInput["visibility"],
  );
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setSaved(false);
    const payload: ProfileUpdateInput = {
      display_name: displayName.trim() || null,
      country_code: countryCode.trim().toUpperCase() || null,
      city_name: cityName.trim() || null,
      visibility,
    };
    startTransition(async () => {
      const result = await updateProfileAction(payload);
      setMessage(result.message);
      setSaved(result.ok);
      if (result.ok && result.profile) {
        setDisplayName(result.profile.display_name ?? "");
        setCountryCode(result.profile.country_code ?? "");
        setCityName(result.profile.city_name ?? "");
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
        <span className="profile-draft-state">مسودة خاصة</span>
      </div>
      <p className="profile-editor-intro">
        هذه البيانات قابلة للتعديل ومحفوظة في حسابك. لا يظهر ملفك في البحث حالياً،
        واختيار جمهور الظهور لا ينشر الملف ولا يتجاوز التحقق والمراجعة.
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
        <label htmlFor="profile-country-code">رمز الدولة</label>
        <input
          id="profile-country-code"
          value={countryCode}
          onChange={(event) => setCountryCode(event.target.value.toUpperCase())}
          maxLength={2}
          minLength={2}
          pattern="[A-Za-z]{2}"
          placeholder="LY"
          dir="ltr"
          autoComplete="country"
        />
        <label htmlFor="profile-city-name">المدينة</label>
        <input
          id="profile-city-name"
          value={cityName}
          onChange={(event) => setCityName(event.target.value)}
          maxLength={100}
          placeholder="اسم المدينة"
          autoComplete="address-level2"
        />
        <label htmlFor="profile-visibility">جمهور الظهور المفضّل</label>
        <select
          id="profile-visibility"
          value={visibility}
          onChange={(event) => setVisibility(event.target.value as ProfileUpdateInput["visibility"])}
        >
          {Object.entries(visibilityLabels).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <button className="primary-action profile-save-action" type="submit" disabled={isPending}>
          {isPending ? "جارٍ الحفظ..." : "حفظ التعديلات"}
        </button>
        <p className={`profile-save-message${saved ? " is-success" : ""}`} role="status" aria-live="polite">
          {message}
        </p>
      </form>
    </section>
  );
}
