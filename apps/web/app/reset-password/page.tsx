import Link from "next/link";
import { redirect } from "next/navigation";

import { createClient } from "../../lib/supabase/server";
import { getSupabasePublicConfig } from "../../lib/supabase/config";
import { ResetPasswordForm } from "../_components/reset-password-form";

export default async function ResetPasswordPage() {
  if (!getSupabasePublicConfig()) redirect("/login");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    return (
      <main className="auth-page site-shell">
        <section className="auth-panel">
          <p className="eyebrow">رابط الاستعادة</p>
          <h1>نحتاج إلى رابط صالح.</h1>
          <p>افتح رابط الاستعادة من بريدك في هذا المتصفح، أو اطلب رابطاً جديداً.</p>
          <Link href="/forgot-password" className="primary-action auth-submit">
            طلب رابط جديد
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="auth-page site-shell">
      <a className="brand auth-brand" href="/">
        <span className="brand-mark">MRG</span>
        <span className="brand-name">
          <strong>منصة الزواج</strong>
          <small>تأمين الحساب</small>
        </span>
      </a>
      <ResetPasswordForm />
    </main>
  );
}
