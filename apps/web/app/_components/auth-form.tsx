"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { createClient } from "../../lib/supabase/client";

type AuthMode = "register" | "login";

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const isRegister = mode === "register";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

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

        // Keep a neutral response to avoid revealing whether an email exists.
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

        <label htmlFor="auth-password">كلمة المرور</label>
        <input
          id="auth-password"
          type="password"
          autoComplete={isRegister ? "new-password" : "current-password"}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="12 حرفاً على الأقل"
          required
          minLength={12}
          maxLength={128}
        />

        {isRegister ? (
          <>
            <label htmlFor="auth-password-confirmation">تأكيد كلمة المرور</label>
            <input
              id="auth-password-confirmation"
              type="password"
              autoComplete="new-password"
              value={passwordConfirmation}
              onChange={(event) => setPasswordConfirmation(event.target.value)}
              required
              minLength={12}
              maxLength={128}
            />
          </>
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
