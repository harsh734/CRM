"use client";

import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import { cn } from "@/lib/utils";

interface PasswordInputProps {
  id?: string;
  name: string;
  placeholder?: string;
  className?: string;
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
  disabled?: boolean;
  defaultValue?: string;
  ariaDescribedBy?: string;
}

export function PasswordInput({
  id,
  name,
  placeholder,
  className,
  autoComplete,
  required,
  minLength,
  disabled,
  defaultValue,
  ariaDescribedBy,
}: PasswordInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={inputId}
        name={name}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        disabled={disabled}
        defaultValue={defaultValue}
        placeholder={placeholder}
        aria-describedby={ariaDescribedBy}
        className={cn("field pr-12", className)}
      />

      <button
        type="button"
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        onClick={() => setVisible((current) => !current)}
        disabled={disabled}
        className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#6b7c98] transition hover:bg-[#f4f7fb] hover:text-[#102452] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
