import Link from "next/link";
import { AuthLayout } from "../_components/auth-layout";
import { MithaqBrand } from "../_components/mithaq-brand";
import { ForgotPasswordForm } from "../_components/forgot-password-form";
import { getSupabasePublicConfig } from "../../lib/supabase/config";

export default function ForgotPasswordPage() {
  const configured = Boolean(getSupabasePublicConfig());
  return (
    <AuthLayout>
      <MithaqBrand />
      {configured ? <ForgotPasswordForm /> : (
        <section className="auth-panel">
          <p className="eyebrow">إعداد الخادم</p>
          <h1>الاستعادة غير متاحة بعد.</h1>
          <p>اربط بيئة Supabase أولاً لتفعيل استعادة الحساب.</p>
          <Link href="/login" className="primary-action auth-submit">تسجيل الدخول</Link>
        </section>
      )}
    </AuthLayout>
  );
}
