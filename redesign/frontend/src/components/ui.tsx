"use client";

import type { ReactNode } from "react";
import { CheckCircle, Info, Warning, WarningCircle, type Icon } from "@phosphor-icons/react";

export type { Icon };

export const inputClass =
  "w-full min-h-11 rounded-xl border border-line bg-white px-3 py-2.5 text-base outline-none transition focus:border-plum focus:ring-4 focus:ring-blush/70";

export type Notice = { kind: "error" | "warn" | "ok" | "info"; text: string } | null;

const NOTICE_STYLE: Record<NonNullable<Notice>["kind"], { box: string; icon: Icon }> = {
  error: { box: "bg-red-50 text-red-800 border-red-200", icon: WarningCircle },
  warn: { box: "bg-amber-50 text-amber-900 border-amber-200", icon: Warning },
  ok: { box: "bg-green-50 text-green-800 border-green-200", icon: CheckCircle },
  info: { box: "bg-white text-ink border-line", icon: Info },
};

export function NoticeBox({ notice }: { notice: Notice }) {
  if (!notice) return null;
  const { box, icon: NoticeIcon } = NOTICE_STYLE[notice.kind];
  return (
    <p role={notice.kind === "error" ? "alert" : "status"} className={`mk-rise flex items-start gap-2.5 rounded-xl border px-4 py-3 ${box}`}>
      <NoticeIcon size={22} weight="duotone" className="mt-0.5 shrink-0" aria-hidden />
      <span>{notice.text}</span>
    </p>
  );
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Spinning ring for buttons and small waits. */
export function Spinner({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`animate-spin ${className}`} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21.5 12a9.5 9.5 0 0 0-9.5-9.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** The logo with a soft pulse and three bouncing dots, for page loads and long AI steps. */
export function Loader({ label = "লোড হচ্ছে…", className = "" }: { label?: string; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={`flex flex-col items-center justify-center gap-4 py-10 text-plum-dark ${className}`}>
      <div className="relative grid size-20 place-items-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-blush/70" aria-hidden />
        <span className="absolute inset-2 rounded-full bg-white shadow-md" aria-hidden />
        {/* eslint-disable-next-line @next/next/no-img-element -- small static SVG */}
        <img src="/logo.svg" alt="" width={36} height={38} className="relative" />
      </div>
      <div className="flex items-center gap-2 font-medium">
        <span>{label}</span>
        <span className="flex gap-1" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className="mk-dot size-1.5 rounded-full bg-plum" style={{ animationDelay: `${i * 0.16}s` }} />
          ))}
        </span>
      </div>
    </div>
  );
}

/** Grey placeholder block while a list loads. */
export function Skeleton({ className = "h-16" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-chip/80 ${className}`} aria-hidden />;
}

/** A few skeleton rows with a screen-reader label. */
export function ListSkeleton({ rows = 3, label = "লোড হচ্ছে…" }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} />
      ))}
    </div>
  );
}

/** Round tinted badge around an icon. */
export function IconBadge({ icon: BadgeIcon, className = "bg-chip text-plum" }: { icon: Icon; className?: string }) {
  return (
    <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${className}`} aria-hidden>
      <BadgeIcon size={22} weight="duotone" />
    </span>
  );
}

export function Card({ title, icon, children }: { title: string; icon?: Icon; children: ReactNode }) {
  return (
    <section className="mk-rise space-y-4 rounded-2xl border border-line bg-white/95 p-5 shadow-[0_1px_2px_rgba(91,26,66,0.04),0_8px_24px_-12px_rgba(91,26,66,0.18)]">
      <h2 className="flex items-center gap-3 text-lg font-semibold text-plum-dark">
        {icon && <IconBadge icon={icon} />}
        {title}
      </h2>
      {children}
    </section>
  );
}

type ButtonProps = {
  onClick?: () => void;
  disabled?: boolean;
  children: ReactNode;
  type?: "button" | "submit";
  icon?: Icon;
  /** Shows a spinner and blocks clicks while work runs. */
  loading?: boolean;
};

const BUTTON_BASE =
  "inline-flex w-full min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-semibold transition duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100";

function ButtonInner({ icon: ButtonIcon, loading, children }: Pick<ButtonProps, "icon" | "loading" | "children">) {
  return (
    <>
      {loading ? <Spinner /> : ButtonIcon && <ButtonIcon size={20} weight="duotone" aria-hidden />}
      <span>{children}</span>
    </>
  );
}

export function PrimaryButton({ type = "button", icon, loading, children, disabled, onClick }: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${BUTTON_BASE} bg-plum py-3 text-white shadow-[0_6px_16px_-8px_rgba(155,58,107,0.8)] hover:bg-plum-dark`}
    >
      <ButtonInner icon={icon} loading={loading}>
        {children}
      </ButtonInner>
    </button>
  );
}

export function SecondaryButton({ type = "button", icon, loading, children, disabled, onClick }: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${BUTTON_BASE} border border-line bg-white py-2.5 text-ink hover:border-plum hover:bg-cream hover:text-plum`}
    >
      <ButtonInner icon={icon} loading={loading}>
        {children}
      </ButtonInner>
    </button>
  );
}

export function TextInput({
  label,
  ...input
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <input className={inputClass} {...input} />
    </label>
  );
}
