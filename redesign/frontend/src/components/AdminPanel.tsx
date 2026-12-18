"use client";

import { useEffect, useState } from "react";
import { errorText, NoticeBox, type Notice } from "@/components/ui";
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
  is_demo: boolean;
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
      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold">🛡️ স্বাস্থ্যকর্মী অনুমোদন</h2>
        <p className="mt-1 text-muted">
          নতুন স্বাস্থ্যকর্মী নিবন্ধন করলে এখানে আসবে। পরিচয় যাচাই করে অনুমোদন দিন; অনুমোদন ছাড়া তিনি লগইন করতে পারবেন না।
        </p>
        {workers && (
          <p className="mt-2 font-semibold text-plum-dark">
            অনুমোদনের অপেক্ষায়: {waiting} জন · মোট: {workers.length} জন
          </p>
        )}
      </div>

      <NoticeBox notice={notice} />
      {!workers && !notice && <p className="text-muted">লোড হচ্ছে…</p>}
      {workers?.length === 0 && <p className="rounded-xl bg-white px-4 py-3 text-muted">এখনো কোনো স্বাস্থ্যকর্মী নিবন্ধন করেননি।</p>}

      <ul className="space-y-3">
        {workers?.map((w) => (
          <li key={w.id} className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5 shadow-sm sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1 space-y-1 text-sm">
              <div className="text-base font-semibold">
                {w.full_name} <span className="font-normal text-muted">@{w.login_id}</span>
              </div>
              <div>
                {[w.designation, w.health_complex, w.assigned_area].filter(Boolean).join(" · ") || "তথ্য দেওয়া হয়নি"}
              </div>
              <div className="text-muted">
                {w.phone && (
                  <a className="text-plum underline" href={`tel:${w.phone}`}>
                    {w.phone}
                  </a>
                )}{" "}
                · নিবন্ধন: {new Date(w.created_at).toLocaleDateString("bn-BD")}
              </div>
            </div>
            {w.is_demo ? (
              <span className="rounded-full bg-chip px-3 py-1.5 text-sm text-plum-dark">ডেমো অ্যাকাউন্ট (সবসময় চালু)</span>
            ) : w.approved ? (
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-green-50 px-3 py-1.5 text-sm font-semibold text-green-800">✓ অনুমোদিত</span>
                <button
                  type="button"
                  disabled={busyId === w.id}
                  onClick={() => setApproved(w, false)}
                  className="min-h-11 rounded-xl border border-line px-4 text-sm font-semibold text-red-700 hover:border-red-400 disabled:opacity-50"
                >
                  অনুমোদন বাতিল
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={busyId === w.id}
                onClick={() => setApproved(w, true)}
                className="min-h-11 rounded-xl bg-plum px-5 font-semibold text-white hover:bg-plum-dark disabled:opacity-50"
              >
                {busyId === w.id ? "অপেক্ষা করুন…" : "অনুমোদন দিন"}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
