"use client";

import { InputHTMLAttributes, useState, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/1_atoms";

interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  helperText?: ReactNode;
  error?: string;
  feedback?: ReactNode;
}

export function PasswordInput({
  label = "Password",
  helperText,
  error,
  feedback,
  className,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-1.5">
      <Input
        label={label}
        type={visible ? "text" : "password"}
        error={error}
        feedback={feedback}
        trailingAction={
          <button
            type="button"
            onClick={() => setVisible((current) => !current)}
            aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
            aria-pressed={visible}
            className="flex h-9 w-10 items-center justify-center rounded-lg text-on-surface-muted transition hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {visible ? (
              <EyeOff size={18} aria-hidden="true" />
            ) : (
              <Eye size={18} aria-hidden="true" />
            )}
          </button>
        }
        className={`password-input-native-controls-hidden pr-12 ${className ?? ""}`}
        {...props}
      />
      {helperText && <div className="px-1">{helperText}</div>}
    </div>
  );
}