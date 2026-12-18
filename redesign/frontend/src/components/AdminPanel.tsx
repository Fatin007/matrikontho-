"use client";

import { useEffect, useState } from "react";
import { CheckCircle, Phone, ShieldCheck, UserCheck, UserMinus, Users } from "@phosphor-icons/react";
import { errorText, IconBadge, ListSkeleton, NoticeBox, Spinner, type Notice } from "@/components/ui";
import { api } from "@/lib/api";

type Worker = {
  id: string;
  login_id: string;
  full_name: string;
  phone: string;
  designation: string;
  health_complex: string;
  assigned_area: string;
  approved: boolean;
  created_at: string;
};

/** Admin: approve new health workers, or block an approved one (backend app/admin.py). */
export function AdminPanel() {
  const [workers, setWorkers] = useState<Worker[] | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    api<Worker[]>("/admin/health-workers")
      .then(setWorkers)
      .catch((e) => setNotice({ kind: "error", text: errorText(e) }));
  }, []);

  async function setApproved(w: Worker, approved: boolean) {
    setBusyId(w.id);
    setNotice(null);
    try {
      await api(`/admin/health-workers/${w.id}`, { method: "PATCH", body: JSON.stringify({ approved }) });
      setWorkers((ws) => ws?.map((x) => (x.id === w.id ? { ...x, approved } : x)) ?? null);
      setNotice({
        kind: "ok",
        text: approved ? `${w.full_name} এখন লগইন করতে পারবেন।` : `${w.full_name}-এর অনুমোদন বাতিল করা হয়েছে।`,
      });
    } catch (e) {
      setNotice({ kind: "error", text: errorText(e) });
    } finally {
      setBusyId("");
    }
  }

  const waiting = workers?.filter((w) => !w.approved).length ?? 0;

  return (
    <section className="space-y-4">
      <div className="mk-rise rounded-2xl border border-line bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-3 text-lg font-semibold text-plum-dark">
          <IconBadge icon={ShieldCheck} />
          স্বাস্থ্যকর্মী অনুমোদন
        </h2>
        <p className="mt-1 text-muted">
          নতুন স্বাস্থ্যকর্মী নিবন্ধন করলে এখানে আসবে। পরিচয় যাচাই করে অনুমোদন দিন; অনুমোদন ছাড়া তিনি লগইন করতে পারবেন না।
        </p>
        {workers && (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-amber-50 px-4 py-3 text-amber-900">
              <div className="text-2xl font-bold">{waiting}</div>
              <div className="text-sm">অনুমোদনের অপেক্ষায়</div>
            </div>
            <div className="rounded-xl bg-chip px-4 py-3 text-plum-dark">
              <div className="text-2xl font-bold">{workers.length}</div>
              <div className="text-sm">মোট স্বাস্থ্যকর্মী</div>
            </div>
          </div>
        )}
      </div>

      <NoticeBox notice={notice} />
      {!workers && !notice && <ListSkeleton label="স্বাস্থ্যকর্মীর তালিকা লোড হচ্ছে…" />}
      {workers?.length === 0 && (
        <p className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line bg-white p-8 text-center text-muted">
          <Users size={44} weight="duotone" className="text-plum/70" aria-hidden />
          এখনো কোনো স্বাস্থ্যকর্মী নিবন্ধন করেননি।
        </p>
      )}

      <ul className="space-y-3">
        {workers?.map((w) => (
          <li key={w.id} className="mk-rise flex flex-col gap-3 rounded-2xl border border-line bg-white p-5 shadow-sm sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1 space-y-1 text-sm">
              <div className="text-base font-semibold">
                {w.full_name} <span className="font-normal text-muted">@{w.login_id}</span>
              </div>
              <div>
                {[w.designation, w.health_complex, w.assigned_area].filter(Boolean).join(" · ") || "তথ্য দেওয়া হয়নি"}
              </div>
              <div className="text-muted">
                {w.phone && (
                  <a className="inline-flex items-center gap-1 text-plum underline" href={`tel:${w.phone}`}>
                    <Phone size={14} weight="fill" aria-hidden />
                    {w.phone}
                  </a>
                )}{" "}
                · নিবন্ধন: {new Date(w.created_at).toLocaleDateString("bn-BD")}
              </div>
            </div>
            {w.approved ? (
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1.5 text-sm font-semibold text-green-800">
                  <CheckCircle size={16} weight="fill" aria-hidden />
                  অনুমোদিত
                </span>
                <button
                  type="button"
                  disabled={busyId === w.id}
                  onClick={() => setApproved(w, false)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line px-4 text-sm font-semibold text-red-700 transition hover:border-red-400 hover:bg-red-50 active:scale-[0.98] disabled:opacity-50"
                >
                  {busyId === w.id ? <Spinner className="size-4" /> : <UserMinus size={18} weight="duotone" aria-hidden />}
                  অনুমোদন বাতিল
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={busyId === w.id}
                onClick={() => setApproved(w, true)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-plum px-5 font-semibold text-white shadow-sm transition hover:bg-plum-dark active:scale-[0.98] disabled:opacity-50"
              >
                {busyId === w.id ? <Spinner className="size-4" /> : <UserCheck size={20} weight="duotone" aria-hidden />}
                {busyId === w.id ? "অপেক্ষা করুন…" : "অনুমোদন দিন"}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
