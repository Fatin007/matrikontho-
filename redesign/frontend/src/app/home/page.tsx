"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AdminPanel } from "@/components/AdminPanel";
import { Brand } from "@/components/Brand";
import { Limitations } from "@/components/Limitations";
import { History } from "@/components/screening/History";
import { Screening } from "@/components/screening/Screening";
import { WorkerDashboard } from "@/components/WorkerDashboard";
import { api, ApiError, type Profile } from "@/lib/api";
import { supabase } from "@/lib/supabase";

export default function HomePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"main" | "history" | "limits">("main");

  useEffect(() => {
    api<Profile>("/me")
      .then(setProfile)
      .catch(async (e) => {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          await supabase.auth.signOut();
          router.replace("/login");
        } else {
          setError(e instanceof Error ? e.message : String(e));
        }
      });
  }, [router]);

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (error) {
    return (
      <p role="alert" className="m-6 rounded-lg bg-red-50 px-3 py-2 text-red-800">
        {error}
      </p>
    );
  }
  if (!profile) return <p className="m-6 text-muted">লোড হচ্ছে…</p>;

  const isWorker = profile.role === "health_worker";
  const isAdmin = profile.role === "admin";

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6">
      <header className="flex items-center justify-between gap-4">
        <Brand />
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="font-semibold">{profile.full_name}</div>
            <div className="text-sm text-muted">{isAdmin ? "ভূমিকা: অ্যাডমিন" : isWorker ? "ভূমিকা: স্বাস্থ্যকর্মী" : "ভূমিকা: মা"}</div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold text-plum-dark"
          >
            লগআউট
          </button>
        </div>
      </header>

      <div role="tablist" className="mt-6 flex gap-2 overflow-x-auto whitespace-nowrap border-b border-line">
        {(isWorker || isAdmin ? (["main", "limits"] as const) : (["main", "history", "limits"] as const)).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-3 py-2 font-semibold ${
              tab === t ? "border-plum text-plum" : "border-transparent text-muted"
            }`}
          >
            {t === "limits" ? "ℹ️ সীমাবদ্ধতা" : t === "history" ? "📜 আমার ইতিহাস" : isAdmin ? "🛡️ স্বাস্থ্যকর্মী অনুমোদন" : isWorker ? "📋 স্বাস্থ্যকর্মী ড্যাশবোর্ড" : "🎙️ নতুন মূল্যায়ন ও সহায়তা"}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "history" ? (
          <History />
        ) : tab === "limits" ? (
          <Limitations />
        ) : isAdmin ? (
          <AdminPanel />
        ) : isWorker ? (
          <WorkerDashboard profile={profile} />
        ) : null}
        {/* Kept mounted (hidden) so switching tabs does not lose a screening in progress. */}
        {profile.role === "mother" && (
          <div hidden={tab !== "main"}>
            <Screening profile={profile} />
          </div>
        )}
      </div>
    </main>
  );
}
