"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { createClient } from "../../lib/supabase/client";

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (password !== confirmation) {
      setMessage("كلمتا المرور غير متطابقتين.");
      return;
    }

    setPending(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        setMessage("تعذر تغيير كلمة المرور. قد يكون رابط الاستعادة منتهياً أو مستخدماً.");
        return;
      }

      await supabase.auth.signOut();
      router.replace("/login?notice=password-updated");
      router.refresh();
    } catch {
      setMessage("تعذر إتمام التغيير حالياً. اطلب رابط استعادة جديداً.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="auth-panel">
      <div className="auth-panel-heading">
        <p className="eyebrow">تأمين الحساب</p>
        <h1>اختر كلمة مرور جديدة.</h1>
        <p>استخدم كلمة مرور قوية لا تقل عن 12 حرفاً، ولا تعِد استخدام كلمة مرور حساب آخر.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="new-password">كلمة المرور الجديدة</label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          minLength={12}
          maxLength={128}
        />
        <label htmlFor="confirm-new-password">تأكيد كلمة المرور</label>
        <input
          id="confirm-new-password"
          type="password"
          autoComplete="new-password"
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          required
          minLength={12}
          maxLength={128}
        />
        {message ? (
          <p className="auth-message" role="status" aria-live="polite">
            {message}
          </p>
        ) : null}
        <button className="primary-action auth-submit" type="submit" disabled={pending}>
          {pending ? "جارٍ تحديث كلمة المرور..." : "حفظ كلمة المرور الجديدة"}
        </button>
      </form>

      <p className="auth-switch">
        <Link href="/login">العودة إلى تسجيل الدخول</Link>
      </p>
    </section>
  );
}
