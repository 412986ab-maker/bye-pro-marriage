"use client";

import { useState } from "react";

export function CopyMembershipCode({ code }: { code: string }) {
  const [status, setStatus] = useState("");

  async function copyCode() {
    if (!code) return;
    try {
      if (!navigator.clipboard?.writeText) {
        setStatus("النسخ غير متاح في هذا المتصفح أو الاتصال.");
        return;
      }
      await navigator.clipboard.writeText(code);
      setStatus("تم نسخ رمز العضوية.");
    } catch {
      setStatus("تعذر نسخ الرمز. حدده وانسخه يدوياً.");
    }
  }

  return (
    <div className="membership-code-value">
      <strong dir="ltr">{code || "—"}</strong>
      <button
        className="membership-copy-action"
        type="button"
        onClick={copyCode}
        disabled={!code}
        aria-label="نسخ رمز العضوية"
      >
        نسخ الرمز
      </button>
      <span className="membership-copy-status" role="status" aria-live="polite">
        {status}
      </span>
    </div>
  );
}
