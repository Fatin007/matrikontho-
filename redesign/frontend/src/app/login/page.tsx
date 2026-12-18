"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Brand } from "@/components/Brand";
import { Baby, FirstAidKit, ShieldCheck, SignIn, UserPlus } from "@phosphor-icons/react";
import { Field } from "@/components/Field";
import { NoticeBox, PrimaryButton } from "@/components/ui";
import { api, type Profile } from "@/lib/api";
import { loginEmail, usesPhone, type Role } from "@/lib/loginEmail";
import { supabase } from "@/lib/supabase";

const WRONG_LOGIN = "নম্বর/ইউজারনেম বা পাসওয়ার্ড ঠিক নয়।";
const TOO_MANY = "অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।";

type Mode = "login" | "register";

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<Role>("mother");
  const [mode, setMode] = useState<Mode>("login");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(loginId: string, password: string) {
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: loginEmail(role, loginId),
      password,
    });
    if (authError) throw new Error(authError.status === 429 ? TOO_MANY : WRONG_LOGIN);
    try {
      const me = await api<Profile>("/me");
      if (me.role !== role) throw new Error(WRONG_LOGIN);
    } catch (e) {
      await supabase.auth.signOut(); // e.g. a health worker still waiting for approval
      throw e;
    }
    router.replace("/home");
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setError("");
    setNotice("");

    if (mode === "register" && f.password !== f.confirm) {
      setError("দুটি পাসওয়ার্ড এক হয়নি।");
      return;
    }

    setBusy(true);
    try {
      if (mode === "login") {
        await signIn(f.login_id, f.password);
      } else if (role === "mother") {
        const { login_id } = await api<{ login_id: string }>("/auth/register/mother", {
          method: "POST",
          body: JSON.stringify({ full_name: f.full_name, phone: f.phone, password: f.password }),
        });
        await signIn(login_id, f.password);
      } else {
        const body = {
          full_name: f.full_name,
          username: f.username,
          designation: f.designation,
          health_complex: f.health_complex,
          assigned_area: f.assigned_area,
          phone: f.phone,
          password: f.password,
        };
        await api("/auth/register/health-worker", { method: "POST", body: JSON.stringify(body) });
        setMode("login");
        setNotice("অ্যাকাউন্ট তৈরি হয়েছে। অ্যাডমিন অনুমোদন দিলে এখান থেকে লগইন করুন।");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : WRONG_LOGIN);
    } finally {
      setBusy(false);
    }
  }

  const isMother = role === "mother";

  return (
    <main className="mx-auto w-full max-w-md px-4 py-10">
      <Brand tagline="Smart Maternal Healthcare & Emergency Response" />
      <div className="mk-rise mt-8 rounded-3xl border border-line bg-white/95 p-6 shadow-[0_12px_40px_-20px_rgba(91,26,66,0.35)]">
      <h1 className="text-xl font-semibold text-plum-dark">লগইন / রেজিস্ট্রেশন</h1>
      <p className="mt-1 text-sm text-muted">মা অথবা স্বাস্থ্যকর্মী হিসেবে লগইন বা নতুন অ্যাকাউন্ট খুলুন।</p>

      <div role="radiogroup" aria-label="ভূমিকা" className="mt-5 grid grid-cols-3 gap-2">
        {(
          [
            ["mother", "মা", Baby],
            ["health_worker", "স্বাস্থ্যকর্মী", FirstAidKit],
            ["admin", "অ্যাডমিন", ShieldCheck],
          ] as const
        ).map(([value, label, RoleIcon]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={role === value}
            onClick={() => {
              setRole(value);
              if (value === "admin") setMode("login"); // admin accounts are never self-registered
              setError("");
              setNotice("");
            }}
            className={`flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 text-sm font-semibold transition active:scale-[0.97] ${
              role === value
                ? "border-plum bg-plum text-white shadow-[0_8px_20px_-10px_rgba(155,58,107,0.9)]"
                : "border-line bg-white text-plum-dark hover:border-plum/60 hover:bg-cream"
            }`}
          >
            <RoleIcon size={28} weight={role === value ? "fill" : "duotone"} aria-hidden />
            {label}
          </button>
        ))}
      </div>

      <div role="tablist" hidden={role === "admin"} className="mt-6 flex gap-4 border-b border-line">
        {(
          [
            ["login", "লগইন"],
            ["register", "নতুন অ্যাকাউন্ট"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mode === value}
            onClick={() => {
              setMode(value);
              setError("");
            }}
            className={`-mb-px min-h-11 border-b-2 px-1 pb-2 font-semibold transition ${
              mode === value ? "border-plum text-plum" : "border-transparent text-muted"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* key: a fresh, empty form whenever role or mode changes */}
      <form key={`${role}-${mode}`} onSubmit={onSubmit} className="mt-5 space-y-4">
        {mode === "login" ? (
          <Field
            label={usesPhone(role) ? "মোবাইল নম্বর" : "ইউজারনেম"}
            name="login_id"
            placeholder={usesPhone(role) ? "01712345678" : "যেমন: nusrat_hw"}
            inputMode={usesPhone(role) ? "tel" : "text"}
            autoComplete="username"
            required
          />
        ) : (
          <>
            <Field label="পূর্ণ নাম" name="full_name" placeholder={isMother ? "যেমন: তানিয়া আক্তার" : "যেমন: নুসরাত জাহান"} required />
            {!isMother && (
              <>
                <Field label="ইউজারনেম" name="username" placeholder="যেমন: nusrat_hw" autoComplete="username" required />
                <Field label="পদবি" name="designation" placeholder="যেমন: সিনিয়র স্টাফ নার্স / FWV" />
                <Field label="হাসপাতাল / স্বাস্থ্য কমপ্লেক্স" name="health_complex" placeholder="যেমন: কুমিল্লা সদর হাসপাতাল" required />
                <Field label="নির্ধারিত এলাকা" name="assigned_area" placeholder="যেমন: সদর দক্ষিণ" />
              </>
            )}
            <Field label="মোবাইল নম্বর" name="phone" placeholder="01712345678" inputMode="tel" autoComplete={isMother ? "username" : "tel"} required />
          </>
        )}

        <Field
          label={mode === "register" ? "পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)" : "পাসওয়ার্ড"}
          name="password"
          type="password"
          autoComplete={mode === "register" ? "new-password" : "current-password"}
          required
        />
        {mode === "register" && (
          <Field label="পাসওয়ার্ড পুনরায় লিখুন" name="confirm" type="password" autoComplete="new-password" required />
        )}

        <NoticeBox notice={error ? { kind: "error", text: error } : null} />
        <NoticeBox notice={notice ? { kind: "ok", text: notice } : null} />

        <PrimaryButton type="submit" loading={busy} icon={mode === "login" ? SignIn : UserPlus}>
          {busy ? "অপেক্ষা করুন…" : mode === "login" ? "লগইন করুন" : "অ্যাকাউন্ট তৈরি করুন"}
        </PrimaryButton>
      </form>
      </div>
    </main>
  );
}
