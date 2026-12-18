"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Bell,
  ChartBar,
  CheckCircle,
  DownloadSimple,
  Drop,
  FloppyDisk,
  FunnelSimple,
  Heartbeat,
  MapPin,
  NavigationArrow,
  Phone,
  Stethoscope,
  Tray,
  Warning,
  type Icon,
} from "@phosphor-icons/react";
import { CaseRiskBadge } from "@/components/Risk";
import { errorText, ListSkeleton, NoticeBox, PrimaryButton, SecondaryButton, Skeleton, TextInput, inputClass, type Notice } from "@/components/ui";
import type { Profile } from "@/lib/api";
import {
  downloadAssessmentsCsv,
  listAssessments,
  recordBp,
  saveFollowUp,
  symptomText,
  workerCases,
  type Assessment,
  type CareCase,
  type CaseRisk,
} from "@/lib/cases";
import { RISK_STYLE, type RiskLevel } from "@/lib/screening";

const FILTERS: { value: CaseRisk | "all"; label: string }[] = [
  { value: "all", label: "সব কেস" },
  { value: "High Risk", label: "উচ্চ ঝুঁকি (High Risk)" },
  { value: "Moderate Risk", label: "মাঝারি ঝুঁকি (Moderate Risk)" },
  { value: "Low Risk", label: "নিম্ন ঝুঁকি (Low Risk)" },
];

export function WorkerDashboard({ profile }: { profile: Profile }) {
  const [cases, setCases] = useState<CareCase[] | null>(null);
  const [filter, setFilter] = useState<CaseRisk | "all">("all");
  const [error, setError] = useState("");

  useEffect(() => {
    workerCases().then(setCases).catch((e) => setError(errorText(e)));
  }, []);

  const replace = (updated: CareCase) => setCases((cs) => cs?.map((c) => (c.id === updated.id ? updated : c)) ?? null);
  const count = (risk: CaseRisk) => cases?.filter((c) => c.risk_level === risk).length ?? 0;
  const shown = cases?.filter((c) => filter === "all" || c.risk_level === filter) ?? [];

  return (
    <div className="space-y-5">
      <section className="mk-rise rounded-2xl border border-line bg-white p-5 shadow-sm">
        <p className="text-muted">
          স্বাস্থ্যকর্মী নিজে ঝুঁকি নির্ণয় করেন না; মায়েদের রেকর্ড পর্যালোচনা করেন, উচ্চ ঝুঁকির রোগী হাসপাতালে এলে প্রেশার (BP) মেপে
          রেকর্ডসহ ডাক্তারের কাছে পাঠান এবং মাঝারি ঝুঁকিতে ফোনে কল করে পরামর্শ/ফলো-আপ দেন।
        </p>
        <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <div className="inline-flex items-center gap-1 font-semibold text-green-700">
            <Bell size={16} weight="fill" aria-hidden /> নোটিফিকেশন: চালু (ON)
          </div>
          {profile.designation && <div>পদবি: {profile.designation}</div>}
          {profile.health_complex && <div>হাসপাতাল/স্বাস্থ্য কমপ্লেক্স: {profile.health_complex}</div>}
          {profile.assigned_area && <div>নির্ধারিত এলাকা: {profile.assigned_area}</div>}
        </dl>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric label="উচ্চ ঝুঁকি" value={count("High Risk")} tone="text-red-700" icon={Heartbeat} badge="bg-red-50 text-red-600" loading={cases === null} />
        <Metric label="মাঝারি ঝুঁকি" value={count("Moderate Risk")} tone="text-amber-700" icon={Warning} badge="bg-amber-50 text-amber-600" loading={cases === null} />
        <Metric label="নিম্ন ঝুঁকি" value={count("Low Risk")} tone="text-green-700" icon={CheckCircle} badge="bg-green-50 text-green-600" loading={cases === null} />
        <Metric
          label="ডাক্তারে পাঠানো"
          value={cases?.filter((c) => c.sent_to_doctor).length ?? 0}
          tone="text-plum"
          icon={Stethoscope}
          badge="bg-chip text-plum"
          loading={cases === null}
        />
      </div>

      <label className="block max-w-sm">
        <span className="mb-1 flex items-center gap-1.5 text-sm font-medium">
          <FunnelSimple size={18} weight="duotone" className="text-plum" aria-hidden />
          ঝুঁকি অনুযায়ী কেস ফিল্টার করুন
        </span>
        <select value={filter} onChange={(e) => setFilter(e.target.value as CaseRisk | "all")} className={inputClass}>
          {FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </label>

      {error && <NoticeBox notice={{ kind: "error", text: error }} />}
      {cases === null && !error && <ListSkeleton label="কেস লোড হচ্ছে…" />}
      {cases !== null && shown.length === 0 && (
        <p className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line bg-white p-8 text-center text-muted">
          <Tray size={44} weight="duotone" className="text-plum/70" aria-hidden />
          এই ক্যাটাগরিতে কোনো মায়ের রেকর্ড পাওয়া যায়নি।
        </p>
      )}
      <div className="space-y-3">
        {shown.map((c) => (
          <CaseCard key={c.id} c={c} onSaved={replace} />
        ))}
      </div>

      <details className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <summary className="flex items-center gap-2 text-lg font-semibold text-plum-dark">
          <ChartBar size={24} weight="duotone" aria-hidden />
          সামগ্রিক কেস সারসংক্ষেপ (Dashboard Analytics)
        </summary>
        <Analytics />
      </details>
    </div>
  );
}

function Metric({
  label,
  value,
  tone,
  icon: MetricIcon = Drop,
  badge = "bg-chip text-plum",
  loading = false,
}: {
  label: string;
  value: number;
  tone: string;
  icon?: Icon;
  badge?: string;
  loading?: boolean;
}) {
  return (
    <div className="mk-rise flex items-center gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm">
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${badge}`} aria-hidden>
        <MetricIcon size={24} weight="duotone" />
      </span>
      <div>
        <div className="text-sm text-muted">{label}</div>
        {loading ? <Skeleton className="mt-1 h-8 w-12" /> : <div className={`text-3xl font-bold ${tone}`}>{value}</div>}
      </div>
    </div>
  );
}

function CaseCard({ c, onSaved }: { c: CareCase; onSaved: (c: CareCase) => void }) {
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);
  const high = c.risk_level === "High Risk";

  async function submit(e: FormEvent<HTMLFormElement>, save: (f: Record<string, string>) => Promise<CareCase>, ok: string) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setNotice(null);
    try {
      onSaved(await save(f));
      setNotice({ kind: "ok", text: ok });
    } catch (err) {
      setNotice({ kind: "error", text: errorText(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <details
      open={high}
      className={`mk-rise rounded-2xl border bg-white p-5 shadow-sm transition hover:border-plum/40 ${high ? "border-red-200 border-l-4 border-l-red-500" : "border-line"}`}
    >
      <summary className="flex flex-wrap items-center gap-2 font-semibold">
        <span>
          Case #{c.id} — {c.mother_name}
        </span>
        <CaseRiskBadge risk={c.risk_level} />
      </summary>
      <div className="mt-3 space-y-2 text-sm">
        <p>
          <b>মোবাইল:</b>{" "}
          {c.mother_phone ? (
            <a className="inline-flex items-center gap-1 text-plum underline" href={`tel:${c.mother_phone}`}>
              <Phone size={14} weight="fill" aria-hidden />
              {c.mother_phone}
            </a>
          ) : (
            "নেই"
          )}{" "}
          | <b>সপ্তাহ:</b> {c.pregnancy_week || "নেই"} | <b>এলাকা:</b> {c.location || "নেই"}
        </p>
        {c.latitude != null && c.longitude != null && (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <b>মায়ের লোকেশন:</b>
            <a
              className="inline-flex min-h-9 items-center gap-1 font-semibold text-plum underline"
              href={`https://www.google.com/maps/search/?api=1&query=${c.latitude},${c.longitude}`}
              target="_blank"
              rel="noreferrer"
            >
              <MapPin size={16} weight="fill" aria-hidden />
              ম্যাপে দেখুন
            </a>
            <a
              className="inline-flex min-h-9 items-center gap-1 text-plum underline"
              href={`https://www.google.com/maps/dir/?api=1&destination=${c.latitude},${c.longitude}`}
              target="_blank"
              rel="noreferrer"
            >
              <NavigationArrow size={16} weight="fill" aria-hidden />
              পথ দেখুন
            </a>
            <span className="text-muted">({c.location_source === "gps" ? "ফোনের GPS থেকে" : "মা ম্যাপে বেছে নিয়েছেন"})</span>
          </p>
        )}
        <p>
          <b>হাসপাতাল:</b> {c.hospital_name} | <b>অ্যাম্বুলেন্স হেল্পলাইন:</b> {c.ambulance_phone || "999"}
        </p>
        {c.transcript && (
          <p>
            <b>ভয়েস/বর্ণনা:</b> {c.transcript}
          </p>
        )}
        {c.symptoms.length > 0 && (
          <p>
            <b>লক্ষণ:</b> {symptomText(c.symptoms)}
          </p>
        )}
        <p className="text-muted">
          {new Date(c.created_at).toLocaleString("bn-BD")} · {c.routing_note}
        </p>
      </div>

      <div className="mt-4">
        {high ? (
          <>
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-amber-900">
              উচ্চ ঝুঁকির রোগী হাসপাতালে এলে প্রেশার (BP) মেপে রেকর্ডসহ ডাক্তারের কাছে পাঠান।
            </p>
            <form
              className="mt-3 space-y-3"
              onSubmit={(e) =>
                submit(
                  e,
                  (f) =>
                    recordBp(c.id, {
                      systolic: Number(f.systolic),
                      diastolic: Number(f.diastolic),
                      notes: f.notes,
                      doctor_name: f.doctor_name,
                    }),
                  "মায়ের রেকর্ড ও প্রেশার তথ্য ডাক্তারের কাছে পাঠানো হয়েছে।",
                )
              }
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <TextInput label="Systolic BP (mmHg)" name="systolic" type="number" min={60} max={260} required defaultValue={c.bp_systolic ?? 120} />
                <TextInput label="Diastolic BP (mmHg)" name="diastolic" type="number" min={40} max={160} required defaultValue={c.bp_diastolic ?? 80} />
              </div>
              <TextInput label="প্রেশার / রোগীর অবস্থা নোট" name="notes" maxLength={500} defaultValue={c.bp_notes} />
              <TextInput
                label="যে ডাক্তারকে দেখানো হবে (ডাক্তারের নাম/বিভাগ)"
                name="doctor_name"
                maxLength={120}
                defaultValue={c.doctor_name || "দায়িত্বরত ডাক্তার"}
              />
              <PrimaryButton type="submit" loading={busy} icon={Stethoscope}>
                BP সেভ করে রেকর্ডসহ ডাক্তারের কাছে পাঠান
              </PrimaryButton>
            </form>
            {c.sent_to_doctor && (
              <p className="mt-2 flex items-center gap-1.5 rounded-xl bg-green-50 px-3 py-2 text-green-800">
                <CheckCircle size={18} weight="fill" aria-hidden />
                পাঠানো হয়েছে: BP {c.bp_systolic}/{c.bp_diastolic} mmHg — ডাক্তার: {c.doctor_name}
              </p>
            )}
          </>
        ) : c.risk_level === "Moderate Risk" ? (
          <>
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-amber-900">
              মাঝারি ঝুঁকি: মাকে কল করে পরামর্শ দিন (নম্বর: {c.mother_phone || "নেই"})।
            </p>
            <form
              className="mt-3 space-y-3"
              onSubmit={(e) => submit(e, (f) => saveFollowUp(c.id, f.note), "ফলো-আপ পরামর্শ সেভ হয়েছে।")}
            >
              <TextInput label="ফোনে পরামর্শ / ফলো-আপ নোট" name="note" maxLength={1000} defaultValue={c.worker_action_note} />
              <SecondaryButton type="submit" loading={busy} icon={FloppyDisk}>
                পরামর্শ / ফলো-আপ সেভ করুন
              </SecondaryButton>
            </form>
            {c.worker_action_note && <p className="mt-2 text-sm text-muted">সর্বশেষ ফলো-আপ নোট: {c.worker_action_note}</p>}
          </>
        ) : (
          <p className="text-sm text-muted">নিম্ন ঝুঁকি: প্রয়োজনে ফোনে সহায়তা বা লক্ষণ পর্যবেক্ষণের নির্দেশনা দিন।</p>
        )}
        <div className="mt-3">
          <NoticeBox notice={notice} />
        </div>
      </div>
    </details>
  );
}

const LEVELS: RiskLevel[] = ["HIGH", "MODERATE", "LOW", "UNKNOWN"];

/** The anonymised assessment log, with counts and CSV (ui/dashboard.py). */
function Analytics() {
  const [rows, setRows] = useState<Assessment[] | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  useEffect(() => {
    listAssessments().then(setRows).catch((e) => setNotice({ kind: "error", text: errorText(e) }));
  }, []);

  if (notice) return <div className="mt-3"><NoticeBox notice={notice} /></div>;
  if (!rows) return <div className="mt-3"><ListSkeleton rows={2} label="সারসংক্ষেপ লোড হচ্ছে…" /></div>;
  if (!rows.length)
    return (
      <p className="mt-3 text-muted">
        এখনো কোনো মূল্যায়ন সংরক্ষণ করা হয়নি। নতুন মূল্যায়ন সম্পন্ন করে এখানে রেকর্ড দেখতে পারবেন।
      </p>
    );

  return (
    <div className="mt-4 space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {LEVELS.map((l) => (
          <Metric key={l} label={RISK_STYLE[l].label} value={rows.filter((r) => r.risk_level === l).length} tone="text-ink" />
        ))}
      </div>
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-cream">
            <tr>
              {["ID", "সময়", "ঝুঁকি", "সপ্তাহ", "এলাকা", "বক্তব্য", "রেফার", "SMS"].map((h) => (
                <th key={h} className="px-3 py-2 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-line align-top">
                <td className="px-3 py-2">{r.id}</td>
                <td className="whitespace-nowrap px-3 py-2">{new Date(r.created_at).toLocaleString("bn-BD")}</td>
                <td className="px-3 py-2">{RISK_STYLE[(r.risk_level as RiskLevel) ?? "UNKNOWN"]?.label ?? r.risk_level}</td>
                <td className="px-3 py-2">{r.gestational_weeks ?? ""}</td>
                <td className="px-3 py-2">{r.village ?? ""}</td>
                <td className="max-w-xs px-3 py-2">{r.transcript}</td>
                <td className="px-3 py-2">{r.referral_facility ?? ""}</td>
                <td className="px-3 py-2">{r.sms_sent ? <CheckCircle size={18} weight="fill" className="text-green-600" aria-label="পাঠানো হয়েছে" /> : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SecondaryButton
        onClick={() => downloadAssessmentsCsv().catch((e) => setNotice({ kind: "error", text: errorText(e) }))}
        icon={DownloadSimple}
      >
        CSV ডাউনলোড করুন
      </SecondaryButton>
    </div>
  );
}
