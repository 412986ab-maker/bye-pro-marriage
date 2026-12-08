export const dynamic = "force-dynamic";

import Link from "next/link";

import { AuthForm } from "../_components/auth-form";
import { getSupabasePublicConfig } from "../../lib/supabase/config";

export default function LoginPage() {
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
        <AuthForm mode="login" />
      ) : (
        <section className="auth-panel">
          <p className="eyebrow">إعداد الخادم</p>
          <h1>تسجيل الدخول غير متاح بعد.</h1>
          <p>
            لم يتم ربط مشروع Supabase بهذه البيئة. لا يمكن تسجيل الدخول إلى
            الحسابات قبل إعداد خادم المصادقة.
          </p>
          <Link href="/" className="primary-action auth-submit">
            العودة إلى الرئيسية
          </Link>
        </section>
      )}
    </main>
  );
}
