"use client";

import { useEffect, useState, type FormEvent } from "react";

import { createClient } from "../../lib/supabase/client";

type NationalityOption = {
  code: string;
  name_ar: string;
  name_en: string;
};

export function NationalityEditor({ initialCode }: { initialCode: string | null }) {
  const [countries, setCountries] = useState<NationalityOption[]>([]);
  const [catalogueFailed, setCatalogueFailed] = useState(false);
  const [nationalityCode, setNationalityCode] = useState(initialCode ?? "");
  const [savedCode, setSavedCode] = useState(initialCode ?? "");
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/catalogues/arab_countries.json", { cache: "force-cache" })
      .then((response) => {
        if (!response.ok) throw new Error("Nationality catalogue unavailable");
        return response.json() as Promise<unknown>;
      })
      .then((value) => {
        if (!Array.isArray(value) || value.length !== 22) {
          throw new Error("Invalid nationality catalogue");
        }
        const items = value as NationalityOption[];
        const codes = new Set(items.map((item) => item?.code));
        if (codes.size !== 22 || items.some((item) =>
          !item ||
          typeof item.code !== "string" ||
          !/^[A-Z]{2}$/.test(item.code) ||
          typeof item.name_ar !== "string" ||
          !item.name_ar.trim() ||
          typeof item.name_en !== "string" ||
          !item.name_en.trim()
        )) {
          throw new Error("Invalid nationality catalogue");
        }
        if (!cancelled) setCountries(items);
      })
      .catch(() => {
        if (!cancelled) setCatalogueFailed(true);
      });
    return () => { cancelled = true; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setSaved(false);
    if (!countries.some((country) => country.code === nationalityCode)) {
      setMessage("اختر جنسيتك من القائمة المعتمدة.");
      return;
    }

    setPending(true);
    try {
      const supabase = createClient();
      const { data: currentData, error: currentError } = await supabase.auth.getUser();
      if (currentError || !currentData.user) {
        setMessage("انتهت جلسة الدخول. سجّل الدخول مجدداً.");
        return;
      }

      const existingMetadata = currentData.user.user_metadata ?? {};
      const { data, error } = await supabase.auth.updateUser({
        data: {
          ...existingMetadata,
          nationality_country_code: nationalityCode,
        },
      });
      if (error || data.user?.user_metadata?.nationality_country_code !== nationalityCode) {
        setMessage("تعذر تحديث الجنسية حالياً. حاول مجدداً.");
        return;
      }
      setSavedCode(nationalityCode);
      setMessage("تم تحديث بيان الجنسية في حسابك.");
      setSaved(true);
    } catch {
      setMessage("تعذر الاتصال بخدمة الحساب. حاول مجدداً.");
    } finally {
      setPending(false);
    }
  }

  const selectedValue = countries.some((country) => country.code === nationalityCode)
    ? nationalityCode
    : "";

  return (
    <section className="profile-editor nationality-editor">
      <div className="profile-editor-heading">
        <div>
          <p className="eyebrow">بيانات الحساب</p>
          <h2>الجنسية</h2>
        </div>
        <span className="profile-draft-state">بيان ذاتي</span>
      </div>
      <p className="profile-editor-intro">
        يمكنك تصحيح اختيارك في أي وقت. الجنسية ليست دولة الإقامة أو إثباتاً قانونياً
        للمواطنة، ولا تظهر في ملفك العام أو تحدد أهليتك للميزات.
      </p>
      <form className="profile-editor-form" onSubmit={submit}>
        <label htmlFor="account-nationality">بلد الجنسية</label>
        <select
          id="account-nationality"
          value={selectedValue}
          onChange={(event) => setNationalityCode(event.target.value)}
          disabled={pending || catalogueFailed || countries.length === 0}
          required
        >
          <option value="">اختر جنسيتك</option>
          {countries.map((country) => (
            <option key={country.code} value={country.code}>{country.name_ar}</option>
          ))}
        </select>
        {catalogueFailed ? (
          <p className="profile-save-message" role="alert">تعذر تحميل قائمة الدول. أعد تحميل الصفحة.</p>
        ) : null}
        <button
          className="primary-action profile-save-action"
          type="submit"
          disabled={pending || !selectedValue || selectedValue === savedCode}
        >
          {pending ? "جارٍ الحفظ..." : "حفظ الجنسية"}
        </button>
        <p className={`profile-save-message${saved ? " is-success" : ""}`} role="status" aria-live="polite">
          {message}
        </p>
      </form>
    </section>
  );
}
