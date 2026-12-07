"use client";

import Image from "next/image";
import { useState } from "react";

type PasswordFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder?: string;
  minLength?: number;
  maxLength?: number;
};

export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
  minLength,
  maxLength
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="password-field">
      <label htmlFor={id}>{label}</label>
      <div className="password-input-wrap">
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          required
          minLength={minLength}
          maxLength={maxLength}
        />
        <button
          className="password-visibility-action"
          type="button"
          aria-label={visible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          <Image
            src={visible ? "/images/icons/password-eye-closed.png" : "/images/icons/password-eye-open.png"}
            alt=""
            width={24}
            height={24}
            draggable={false}
            unoptimized
          />
        </button>
      </div>
    </div>
  );
}
