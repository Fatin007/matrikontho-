import type { ReactNode } from "react";

export const inputClass =
  "w-full rounded-lg border border-line bg-white px-3 py-2.5 outline-none focus:border-plum focus:ring-2 focus:ring-blush";

export type Notice = { kind: "error" | "warn" | "ok" | "info"; text: string } | null;

const NOTICE_STYLE = {
  error: "bg-red-50 text-red-800 border-red-200",
  warn: "bg-amber-50 text-amber-900 border-amber-200",
  ok: "bg-green-50 text-green-800 border-green-200",
  info: "bg-white text-ink border-line",
};

export function NoticeBox({ notice }: { notice: Notice }) {
  if (!notice) return null;
  return (
    <p role={notice.kind === "error" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 ${NOTICE_STYLE[notice.kind]}`}>
      {notice.text}
    </p>
  );
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

type ButtonProps = { onClick?: () => void; disabled?: boolean; children: ReactNode; type?: "button" | "submit" };

export function PrimaryButton({ type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      {...props}
      className="w-full rounded-xl bg-plum px-4 py-3 font-semibold text-white transition hover:bg-plum-dark disabled:opacity-50"
    />
  );
}

export function SecondaryButton({ type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      {...props}
      className="w-full rounded-xl border border-line bg-white px-4 py-2.5 font-semibold text-ink transition hover:border-plum hover:text-plum disabled:opacity-50"
    />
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
