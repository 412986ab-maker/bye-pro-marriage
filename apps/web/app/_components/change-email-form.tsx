"use client";

import { useRef, useState, type FormEvent } from "react";

import { createClient } from "../../lib/supabase/client";

type ChangeEmailFormProps = {
  currentEmail: string;
};

export function ChangeEmailForm({ currentEmail }: ChangeEmailFormProps) {
  const emailInputRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [reauthenticationCode, setReauthenticationCode] = useState("");
  const [reauthenticationSent, setReauthenticationSent] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function sendReauthenticationCode() {
    if (sendingCode || pending) return;

    const input = emailInputRef.current;
    if (!input?.reportValidity()) return;

    if (email.trim().toLowerCase() === currentEmail.trim().toLowerCase()) {
      setMessage("هذا هو بريدك الحالي بالفعل. أدخل عنواناً مختلفاً.");
      return;
    }

    setMessage("");
    setSendingCode(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.reauthenticate();
      if (error) {
        setMessage("تعذر إرسال رمز التحقق إلى بريدك الحالي. حاول مجدداً.");
        return;
      }

      setReauthenticationCode("");
      setReauthenticationSent(true);
      setMessage(
        "أرسلنا رمز تحقق إلى بريدك الحالي. أدخل الرمز لإثبات امتلاكك للحساب قبل تغيير العنوان."
      );
    } catch {
      setMessage("تعذر الوصول إلى خدمة التحقق حالياً. حاول لاحقاً.");
    } finally {
      setSendingCode(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!reauthenticationSent) {
      setMessage("أرسل رمز التحقق إلى بريدك الحالي أولاً.");
      return;
    }

    if (!reauthenticationCode.trim()) {
      setMessage("أدخل رمز التحقق الذي وصل إلى بريدك الحالي.");
      return;
    }

    setPending(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser(
        {
          email: email.trim(),
          nonce: reauthenticationCode.trim()
        },
        {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/account`
        }
      );

      if (error) {
        setMessage(
          "تعذر تأكيد تغيير البريد. قد يكون رمز التحقق منتهياً أو غير صحيح؛ اطلب رمزاً جديداً."
        );
        return;
      }

      setEmail("");
      setReauthenticationCode("");
      setReauthenticationSent(false);
      setMessage(
        "تم التحقق من حسابك وبدأ طلب تغيير البريد. اتبع رسائل التأكيد الواردة إلى العناوين المطلوبة لإتمام التغيير."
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
        ref={emailInputRef}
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

      {reauthenticationSent ? (
        <>
          <label htmlFor="email-change-reauthentication-code">
            رمز التحقق المرسل إلى بريدك الحالي
          </label>
          <input
            id="email-change-reauthentication-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            dir="ltr"
            value={reauthenticationCode}
            onChange={(event) => setReauthenticationCode(event.target.value)}
            maxLength={32}
            required
          />
          <button className="secondary-action" type="submit" disabled={pending}>
            {pending ? "جارٍ تأكيد تغيير البريد..." : "تأكيد تغيير البريد"}
          </button>
          <button
            className="secondary-action"
            type="button"
            onClick={sendReauthenticationCode}
            disabled={sendingCode || pending}
          >
            {sendingCode ? "جارٍ إعادة إرسال الرمز..." : "إعادة إرسال رمز التحقق"}
          </button>
        </>
      ) : (
        <button
          className="secondary-action"
          type="button"
          onClick={sendReauthenticationCode}
          disabled={sendingCode || pending}
        >
          {sendingCode ? "جارٍ إرسال رمز التحقق..." : "إرسال رمز التحقق إلى بريدي الحالي"}
        </button>
      )}

      {message ? <p className="auth-message" role="status" aria-live="polite">{message}</p> : null}
    </form>
  );
}
