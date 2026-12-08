"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

import { createClient } from "../../lib/supabase/client";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const notice = new URLSearchParams(window.location.search).get("notice");
    if (notice === "recovery-link-invalid") {
      setMessage("تعذّر التحقق من رابط الاستعادة؛ ربما انتهت صلاحيته أو استُخدم. أدخل بريدك لطلب رابط جديد.");
    }
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setPending(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`
        }
      );

      if (error) {
        setMessage("تعذر إرسال طلب الاستعادة حالياً. حاول مجدداً لاحقاً.");
        return;
      }

      // A neutral response avoids account/email enumeration.
      setMessage(
        "إذا كان البريد مؤهلاً للاستعادة، ستصلك رسالة تحتوي على رابط آمن. افتح الرابط من هذا المتصفح لإعادة تعيين كلمة المرور."
      );
    } catch {
      setMessage("تعذر الوصول إلى خدمة الحساب حالياً. حاول مجدداً لاحقاً.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="auth-panel">
      <div className="auth-panel-heading">
        <p className="eyebrow">استعادة الحساب</p>
        <h1>لنستعد الوصول بأمان.</h1>
        <p>
          أدخل بريد حسابك. سنرسل رابطاً مؤقتاً لإعادة تعيين كلمة المرور عند
          استيفاء شروط الاستعادة.
        </p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="recovery-email">البريد الإلكتروني</label>
        <input
          id="recovery-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          dir="ltr"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          maxLength={254}
          placeholder="name@example.com"
        />
        {message ? (
          <p className="auth-message" role="status" aria-live="polite">
            {message}
          </p>
        ) : null}
        <button className="primary-action auth-submit" type="submit" disabled={pending}>
          {pending ? "جارٍ إرسال الطلب..." : "إرسال رابط الاستعادة"}
        </button>
      </form>

      <p className="auth-switch">
        <Link href="/login">العودة إلى تسجيل الدخول</Link>
      </p>
      <p className="auth-footnote">
        لا تشارك رابط الاستعادة مع أي شخص. لن نطلب منك رمز العضوية أو كلمة المرور
        القديمة عبر البريد.
      </p>
    </section>
  );
}
