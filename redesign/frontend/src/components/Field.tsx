"use client";

import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeSlash } from "@phosphor-icons/react";
import { inputClass } from "@/components/ui";

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string };

/** Labelled input. Password inputs get an eye button that shows what was typed. */
export function Field({ label, id, type, ...input }: Props) {
  const inputId = id ?? input.name;
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";
  return (
    <div>
      <label htmlFor={inputId} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          type={isPassword && visible ? "text" : type}
          className={`${inputClass} ${isPassword ? "pr-12" : ""}`}
          {...input}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
            aria-pressed={visible}
            aria-controls={inputId}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-muted transition hover:text-plum"
          >
            {visible ? <EyeSlash size={22} weight="duotone" aria-hidden /> : <Eye size={22} weight="duotone" aria-hidden />}
          </button>
        )}
      </div>
    </div>
  );
}
