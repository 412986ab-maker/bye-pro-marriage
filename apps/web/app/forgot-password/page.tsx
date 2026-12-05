import { ForgotPasswordForm } from "../_components/forgot-password-form";
import { getSupabasePublicConfig } from "../../lib/supabase/config";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const configured = Boolean(getSupabasePublicConfig());

  return (
    <main className="auth-page site-shell">
      <a className="brand auth-brand" href="/">
        <span className="brand-mark">MRG</span>
        <span className="brand-name">
          <strong>منصة الزواج</strong>
          <small>علاقة تبدأ بالوضوح</small>
        </span>
      </a>
      {configured ? (
        <ForgotPasswordForm />
      ) : (
        <section className="auth-panel">
          <p className="eyebrow">إعداد الخادم</p>
          <h1>الاستعادة غير متاحة بعد.</h1>
          <p>اربط بيئة Supabase أولاً لتفعيل استعادة الحساب.</p>
          <Link href="/login" className="primary-action auth-submit">تسجيل الدخول</Link>
        </section>
      )}
    </main>
  );
}
