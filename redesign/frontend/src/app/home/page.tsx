"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowClockwise, ClipboardText, ClockCounterClockwise, Info, Microphone, ShieldCheck, SignOut, UserCircle } from "@phosphor-icons/react";
import { AdminPanel } from "@/components/AdminPanel";
import { Brand } from "@/components/Brand";
import { Limitations } from "@/components/Limitations";
import { Loader, NoticeBox, SecondaryButton } from "@/components/ui";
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
      <div className="mx-auto mt-16 w-full max-w-md space-y-3 px-4">
        <NoticeBox notice={{ kind: "error", text: error }} />
        <SecondaryButton onClick={() => window.location.reload()} icon={ArrowClockwise}>
          আবার চেষ্টা করুন
        </SecondaryButton>
      </div>
    );
  }
  if (!profile) return <Loader className="min-h-[60vh]" />;

  const isWorker = profile.role === "health_worker";
  const isAdmin = profile.role === "admin";
  const tabs = isWorker || isAdmin ? (["main", "limits"] as const) : (["main", "history", "limits"] as const);
  const TAB = {
    main: isAdmin
      ? { label: "স্বাস্থ্যকর্মী অনুমোদন", icon: ShieldCheck }
      : isWorker
        ? { label: "স্বাস্থ্যকর্মী ড্যাশবোর্ড", icon: ClipboardText }
        : { label: "নতুন মূল্যায়ন ও সহায়তা", icon: Microphone },
    history: { label: "আমার ইতিহাস", icon: ClockCounterClockwise },
    limits: { label: "সীমাবদ্ধতা", icon: Info },
  };

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line/70 bg-cream/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Brand />
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 text-right sm:flex">
            <div>
              <div className="font-semibold">{profile.full_name}</div>
              <div className="text-sm text-muted">{isAdmin ? "অ্যাডমিন" : isWorker ? "স্বাস্থ্যকর্মী" : "মা"}</div>
            </div>
            <UserCircle size={36} weight="duotone" className="text-plum" aria-hidden />
          </div>
          <button
            type="button"
            onClick={logout}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-sm font-semibold text-plum-dark transition hover:border-plum hover:text-plum"
          >
            <SignOut size={18} weight="bold" aria-hidden />
            লগআউট
          </button>
        </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 pb-10">

      <div role="tablist" className="mt-5 flex gap-1 overflow-x-auto rounded-2xl border border-line bg-white/80 p-1 shadow-sm">
        {tabs.map((t) => {
          const { label, icon: TabIcon } = TAB[t];
          const on = tab === t;
          return (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setTab(t)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 font-semibold transition ${
                on ? "bg-plum text-white shadow" : "text-muted hover:bg-chip hover:text-plum-dark"
              }`}
            >
              <TabIcon size={20} weight={on ? "fill" : "duotone"} aria-hidden />
              {label}
            </button>
          );
        })}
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
    </>
  );
}
