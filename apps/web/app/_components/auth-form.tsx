"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { createClient } from "../../lib/supabase/client";
import { PasswordField } from "./password-field";

type AuthMode = "register" | "login";
type NationalityOption = { code: string; name_ar: string; name_en: string };

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [nationalityCode, setNationalityCode] = useState("");
  const [nationalityCountries, setNationalityCountries] = useState<NationalityOption[]>([]);
  const [nationalityCatalogueFailed, setNationalityCatalogueFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const isRegister = mode === "register";

  useEffect(() => {
    const notice = new URLSearchParams(window.location.search).get("notice");
    if (notice === "password-updated") {
      setMessage("تم تحديث كلمة المرور بنجاح. يمكنك تسجيل الدخول بكلمة المرور الجديدة.");
      return;
    }

    if (notice === "confirmation-failed") {
      setMessage(
        "تعذر التحقق من رابط البريد. قد يكون منتهياً أو مستخدماً؛ تحقق من الرابط أو اطلب رابطاً جديداً."
      );
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/catalogues/arab_countries.json", { cache: "force-cache" })
      .then((response) => {
        if (!response.ok) throw new Error("Nationality catalogue unavailable");
        return response.json() as Promise<NationalityOption[]>;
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
        if (cancelled) return;
        setNationalityCountries(items);
      })
      .catch(() => {
        if (!cancelled) setNationalityCatalogueFailed(true);
      });
    return () => { cancelled = true; };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (isRegister && !nationalityCountries.some((country) => country.code === nationalityCode)) {
      setMessage("اختر جنسيتك من القائمة لإكمال التسجيل.");
      return;
    }
    if (isRegister && password !== passwordConfirmation) {
      setMessage("كلمتا المرور غير متطابقتين.");
      return;
    }

    setPending(true);
    try {
      const supabase = createClient();

      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { nationality_country_code: nationalityCode },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/account`
          }
        });

        if (error) {
          setMessage("تعذر إتمام طلب التسجيل. تحقق من البيانات وحاول مجدداً.");
          return;
        }

        if (data.session) {
          router.replace("/account");
          router.refresh();
          return;
        }

        setMessage(
          "إذا كان العنوان صالحاً للتسجيل، ستصلك رسالة تأكيد. افتح الرابط ثم سجّل الدخول."
        );
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });

      if (error) {
        setMessage("تعذر تسجيل الدخول. تحقق من البيانات أو أكمل تأكيد البريد.");
        return;
      }

      router.replace("/account");
      router.refresh();
    } catch {
      setMessage("الخدمة غير متاحة حالياً. تحقق من إعدادات الخادم وحاول لاحقاً.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="auth-panel">
      <div className="auth-panel-heading">
        <p className="eyebrow">{isRegister ? "إنشاء حساب" : "العودة إلى حسابك"}</p>
        <h1>{isRegister ? "بداية واضحة وآمنة." : "مرحباً بعودتك."}</h1>
        <p>
          {isRegister
            ? "أنشئ حسابك باستخدام بريد إلكتروني مؤكد. لن يُنشر ملف الزواج قبل استكمال متطلبات الهوية والأهلية."
            : "سجّل الدخول للوصول إلى حسابك ورمز عضويتك."}
        </p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="auth-email">البريد الإلكتروني</label>
        <input
          id="auth-email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="name@example.com"
          required
          maxLength={254}
        />

        {isRegister ? (
          <>
            <label htmlFor="auth-nationality">الجنسية</label>
            <select
              id="auth-nationality"
              className="auth-country-select"
              value={nationalityCode}
              onChange={(event) => setNationalityCode(event.target.value)}
              required
              disabled={nationalityCatalogueFailed || nationalityCountries.length === 0}
            >
              <option value="">اختر جنسيتك</option>
              {nationalityCountries.map((country) => (
                <option key={country.code} value={country.code}>{country.name_ar}</option>
              ))}
            </select>
            <p className="auth-catalogue-note">
              الجنسية بيان تختاره بنفسك، وهي منفصلة عن دولة الإقامة.
            </p>
            {nationalityCatalogueFailed ? (
              <p className="auth-message" role="alert">تعذر تحميل قائمة الجنسيات. أعد تحميل الصفحة.</p>
            ) : null}
          </>
        ) : null}

        <PasswordField
          id="auth-password"
          label="كلمة المرور"
          value={password}
          onChange={setPassword}
          autoComplete={isRegister ? "new-password" : "current-password"}
          placeholder="12 حرفاً على الأقل"
          minLength={12}
          maxLength={128}
        />

        {isRegister ? (
          <PasswordField
            id="auth-password-confirmation"
            label="تأكيد كلمة المرور"
            value={passwordConfirmation}
            onChange={setPasswordConfirmation}
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
          />
        ) : null}

        {message ? (
          <p className="auth-message" role="status" aria-live="polite">
            {message}
          </p>
        ) : null}

        <button className="primary-action auth-submit" type="submit" disabled={pending}>
          {pending
            ? "جارٍ المعالجة..."
            : isRegister
              ? "إنشاء الحساب"
              : "تسجيل الدخول"}
        </button>
      </form>

      <p className="auth-switch">
        {isRegister ? "لديك حساب بالفعل؟" : "ليس لديك حساب؟"}{" "}
        <Link href={isRegister ? "/login" : "/register"}>
          {isRegister ? "تسجيل الدخول" : "إنشاء حساب"}
        </Link>
      </p>
      {!isRegister ? (
        <p className="auth-switch">
          <Link href="/forgot-password">نسيت كلمة المرور؟</Link>
        </p>
      ) : null}

      <p className="auth-footnote">
        رمز العضوية للتعريف بالحساب فقط، وليس كلمة مرور أو وسيلة دخول. التحقق من
        الهوية والأهلية العمرية مطلوب قبل نشر الملف أو استخدام ميزات المنصة.
      </p>
    </section>
  );
}
