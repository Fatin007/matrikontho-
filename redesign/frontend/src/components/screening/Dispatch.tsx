"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Card, errorText, NoticeBox, PrimaryButton, SecondaryButton, TextInput, inputClass, type Notice } from "@/components/ui";
import type { Profile } from "@/lib/api";
import {
  CASE_BADGE,
  createCase,
  FACILITIES,
  getHospitals,
  myCases,
  referralSms,
  saveAssessment,
  type CareCase,
  type Hospital,
} from "@/lib/cases";
import type { CaseInfo, Extraction, RiskResult } from "@/lib/screening";

type Props = { profile: Profile; info: CaseInfo; ext: Extraction; result: RiskResult; transcript: string };

/** After the result: nearest hospital, ambulance, referral SMS, and sending the record to a health worker. */
export function Dispatch({ profile, info, ext, result, transcript }: Props) {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [hospitalId, setHospitalId] = useState("");
  const [records, setRecords] = useState<CareCase[]>([]);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getHospitals()
      .then((h) => {
        setHospitals(h);
        setHospitalId(h[0]?.id ?? "");
      })
      .catch((e) => setNotice({ kind: "error", text: errorText(e) }));
    myCases().then(setRecords).catch(() => {});
  }, []);

  const hosp = hospitals.find((h) => h.id === hospitalId);
  const level = result.risk_level;

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setNotice(null);
    try {
      const saved = await createCase({
        extraction: ext,
        case_info: info,
        transcript,
        mother_name: f.mother_name,
        mother_phone: f.mother_phone,
        pregnancy_week: f.pregnancy_week,
        location: f.location,
        hospital_id: hospitalId,
      });
      setNotice({ kind: "ok", text: `রেকর্ড সংরক্ষিত হয়েছে (Case #${saved.id})। ${saved.routing_note}` });
      setRecords(await myCases());
    } catch (err) {
      setNotice({ kind: "error", text: errorText(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="নিকটস্থ স্বাস্থ্য কমপ্লেক্স, অ্যাম্বুলেন্স ও রেকর্ড পাঠানো">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">নিকটস্থ স্বাস্থ্য কমপ্লেক্স / হাসপাতাল নির্বাচন করুন</span>
        <select value={hospitalId} onChange={(e) => setHospitalId(e.target.value)} className={inputClass}>
          {hospitals.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name} ({h.area})
            </option>
          ))}
        </select>
      </label>

      {level === "HIGH" ? (
        <div role="alert" className="space-y-2 rounded-xl border-2 border-red-300 bg-red-50 p-4 text-red-900">
          <p className="font-semibold">জরুরি সতর্কতা: উচ্চ ঝুঁকি শনাক্ত হয়েছে। দেরি না করে নিকটস্থ স্বাস্থ্য কমপ্লেক্স/হাসপাতালে যান।</p>
          {hosp && (
            <>
              <p>
                <b>নির্বাচিত কেন্দ্র:</b> {hosp.name} — {hosp.address}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <a href={`tel:${hosp.ambulance_phone}`} className="rounded-xl bg-red-600 px-4 py-3 text-center font-bold text-white">
                  📞 অ্যাম্বুলেন্স {hosp.ambulance_phone}
                </a>
                <a href={`tel:${hosp.health_emergency_phone}`} className="rounded-xl border-2 border-red-600 bg-white px-4 py-3 text-center font-bold text-red-700">
                  📞 স্বাস্থ্য বাতায়ন {hosp.health_emergency_phone}
                </a>
              </div>
              <p className="text-sm">{hosp.ambulance_label}</p>
            </>
          )}
        </div>
      ) : level === "LOW" ? (
        <p className="rounded-xl bg-green-50 px-4 py-3 text-green-800">
          নিম্ন ঝুঁকি: সাধারণ যত্ন ও লক্ষণ পর্যবেক্ষণ করুন; সমস্যা বাড়লে রেকর্ড পাঠান।
        </p>
      ) : (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-amber-900">
          {level === "MODERATE" ? "মাঝারি ঝুঁকি" : "তথ্য অপর্যাপ্ত"}: স্বাস্থ্যকর্মী আপনাকে কল করে পরামর্শ দেবেন। রেকর্ড পাঠিয়ে দিন।
        </p>
      )}

      <details className="rounded-xl border border-line p-4">
        <summary className="cursor-pointer font-semibold">রেফারেল / পরামর্শ বিস্তারিত</summary>
        <Referral info={info} ext={ext} transcript={transcript} needsReferral={level !== "LOW"} />
      </details>

      <form onSubmit={send} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <TextInput label="মায়ের নাম" name="mother_name" defaultValue={profile.full_name} maxLength={120} />
          <TextInput label="মোবাইল নম্বর" name="mother_phone" defaultValue={profile.phone} inputMode="tel" maxLength={20} />
          <TextInput label="গর্ভাবস্থার সপ্তাহ" name="pregnancy_week" defaultValue={info.gestational_weeks ?? ""} maxLength={10} />
          <TextInput
            key={hosp?.id}
            label="বর্তমান এলাকা / লোকেশন"
            name="location"
            defaultValue={info.village || hosp?.area || ""}
            maxLength={120}
          />
        </div>
        <PrimaryButton type="submit" disabled={busy || !hospitalId}>
          {busy ? "পাঠানো হচ্ছে…" : "রেকর্ড সেভ করে স্বাস্থ্যকর্মীর কাছে পাঠান"}
        </PrimaryButton>
      </form>
      <NoticeBox notice={notice} />

      {records.length > 0 && (
        <div>
          <h3 className="font-semibold">আমার সংরক্ষিত রেকর্ড ও অবস্থা</h3>
          <ul className="mt-2 space-y-2">
            {records.slice(0, 5).map((r) => (
              <li key={r.id} className="rounded-lg bg-cream px-3 py-2 text-sm">
                <b>Case #{r.id}</b> · {CASE_BADGE[r.risk_level]} · কেন্দ্র: {r.hospital_name} · অ্যাম্বুলেন্স:{" "}
                <a className="underline" href={`tel:${r.ambulance_phone || "999"}`}>
                  {r.ambulance_phone || "999"}
                </a>{" "}
                · BP: {r.bp_systolic && r.bp_diastolic ? `${r.bp_systolic}/${r.bp_diastolic} mmHg` : "এখনও মাপা হয়নি"} · অবস্থা:{" "}
                {r.sent_to_doctor ? `ডাক্তারের কাছে পাঠানো হয়েছে (${r.doctor_name})` : "অপেক্ষমাণ"}
                {r.worker_action_note && <div className="mt-1 text-muted">স্বাস্থ্যকর্মীর নোট: {r.worker_action_note}</div>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

/** Referral facility, simulated SMS and the anonymised record (ui/referral.py). */
function Referral({
  info,
  ext,
  transcript,
  needsReferral,
}: {
  info: CaseInfo;
  ext: Extraction;
  transcript: string;
  needsReferral: boolean;
}) {
  const [facility, setFacility] = useState(FACILITIES[0]);
  const [sms, setSms] = useState("");
  const [sentAt, setSentAt] = useState("");
  const [savedId, setSavedId] = useState<number | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const chosen = needsReferral ? facility : null;

  useEffect(() => {
    let live = true;
    referralSms(ext, info, chosen)
      .then((r) => live && setSms(r.sms))
      .catch((e) => live && setNotice({ kind: "error", text: errorText(e) }));
    return () => {
      live = false;
    };
  }, [ext, info, chosen]);

  async function save() {
    try {
      const r = await saveAssessment({ extraction: ext, case_info: info, transcript, facility: chosen, sms_sent: !!sentAt });
      setSavedId(r.id);
    } catch (e) {
      setNotice({ kind: "error", text: errorText(e) });
    }
  }

  return (
    <div className="mt-3 space-y-3">
      {needsReferral && (
        <>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">কোথায় রেফার করবেন?</span>
            <select
              value={facility}
              onChange={(e) => {
                setFacility(e.target.value);
                setSentAt("");
              }}
              className={inputClass}
            >
              {FACILITIES.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
          <div>
            <div className="text-sm font-semibold">📱 SMS প্রিভিউ</div>
            <pre className="mt-1 whitespace-pre-wrap rounded-lg bg-cream p-3 font-sans text-sm">{sms || "…"}</pre>
          </div>
          {sentAt ? (
            <p className="text-sm text-green-800">
              ✅ SMS পাঠানো হয়েছে (সিমুলেটেড) → {facility} · {sentAt}
              <br />
              <span className="text-muted">ডেমো: কোনো আসল SMS পাঠানো হয়নি।</span>
            </p>
          ) : (
            <SecondaryButton
              onClick={() => setSentAt(new Date().toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit" }))}
              disabled={!sms}
            >
              📤 SMS পাঠান (সিমুলেটেড)
            </SecondaryButton>
          )}
        </>
      )}
      {savedId ? (
        <p className="text-sm text-green-800">এই মূল্যায়নের রেকর্ড সংরক্ষণ করা হয়েছে। ID: {savedId}</p>
      ) : (
        <SecondaryButton onClick={save}>অ্যানোনিমাইজড রেকর্ড সংরক্ষণ করুন</SecondaryButton>
      )}
      <NoticeBox notice={notice} />
    </div>
  );
}
