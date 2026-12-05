"use client";

import { useState, type FormEvent } from "react";

import { createClient } from "../../lib/supabase/client";

export function ChangeEmailForm() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setPending(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser(
        { email: email.trim() },
        {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/account`
        }
      );

      if (error) {
        setMessage("تعذر بدء تغيير البريد. تحقق من العنوان وحاول مجدداً.");
        return;
      }

      setEmail("");
      setMessage(
        "أُرسل طلب تأكيد تغيير البريد. اتبع رسائل التأكيد الواردة إلى العناوين المطلوبة لإتمام التغيير."
      );
    } catch {
      setMessage("الخدمة غير متاحة حالياً. حاول مجدداً لاحقاً.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="change-email-form" onSubmit={handleSubmit}>
      <label htmlFor="new-account-email">البريد الجديد</label>
      <input
        id="new-account-email"
        type="email"
        inputMode="email"
        autoComplete="email"
        dir="ltr"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        maxLength={254}
        placeholder="new-address@example.com"
        required
      />
      <button className="secondary-action" type="submit" disabled={pending}>
        {pending ? "جارٍ إرسال طلب التأكيد..." : "طلب تغيير البريد"}
      </button>
      {message ? <p className="auth-message" role="status">{message}</p> : null}
    </form>
  );
}
