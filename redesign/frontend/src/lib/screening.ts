/** Screening types, labels and API calls. Labels match the Streamlit app (ui/constants.py). */
import { api } from "./api";
import type { Extraction } from "./symptoms";

export * from "./symptoms";

export type RiskLevel = "HIGH" | "MODERATE" | "LOW" | "UNKNOWN";

export const RISK_STYLE: Record<RiskLevel, { icon: string; label: string; action: string; card: string }> = {
  HIGH: { icon: "🔴", label: "উচ্চ ঝুঁকি", action: "এখনই হাসপাতালে যান", card: "border-red-300 bg-red-50 text-red-900" },
  MODERATE: {
    icon: "🟠",
    label: "মাঝারি ঝুঁকি",
    action: "আজই স্বাস্থ্যকর্মীর সঙ্গে যোগাযোগ করুন",
    card: "border-orange-300 bg-orange-50 text-orange-900",
  },
  LOW: {
    icon: "🟢",
    label: "প্রাথমিকভাবে কম ঝুঁকি",
    action: "নিয়মিত চেকআপ চালিয়ে যান",
    card: "border-green-300 bg-green-50 text-green-900",
  },
  UNKNOWN: {
    icon: "⚪",
    label: "তথ্য অপর্যাপ্ত",
    action: "স্বাস্থ্যকর্মীর মাধ্যমে যাচাই করুন",
    card: "border-gray-300 bg-gray-50 text-gray-800",
  },
};

export const DISCLAIMER = "এই ফলাফলটি পরামর্শমূলক। অনুগ্রহ করে একজন স্বাস্থ্যসেবা পেশাদারের সঙ্গে পরামর্শ করুন।";

export type FollowUp = { key: string; question: string; yes_no: boolean } | null;

export type CaseInfo = { gestational_weeks: number | null; village: string };

export type RiskResult = {
  risk_level: RiskLevel;
  reasons?: string[];
  recommendation?: string;
  assessment_reliable?: boolean;
};

const json = (body: unknown) => ({ method: "POST", body: JSON.stringify(body) });

function audioFile(audio: Blob): File {
  const ext = audio.type.includes("mp4") || audio.type.includes("aac") ? "m4a" : audio.type.includes("ogg") ? "ogg" : "webm";
  return audio instanceof File ? audio : new File([audio], `recording.${ext}`, { type: audio.type });
}

export function transcribe(audio: Blob) {
  const form = new FormData();
  form.append("audio", audioFile(audio));
  return api<{ text: string; engine: string | null; failed: boolean }>("/screening/transcribe", { method: "POST", body: form });
}

export function extract(transcript: string, caseInfo: CaseInfo, audio: Blob | null) {
  const form = new FormData();
  form.append("transcript", transcript);
  form.append("case_info", JSON.stringify(caseInfo));
  if (audio) form.append("audio", audioFile(audio));
  return api<{ extraction: Extraction; transcript: string; follow_up: FollowUp }>("/screening/extract", {
    method: "POST",
    body: form,
  });
}

export function nextFollowUp(extraction: Extraction, askedKeys: string[], caseInfo: CaseInfo) {
  return api<{ follow_up: FollowUp }>("/screening/follow-up", json({ extraction, asked_keys: askedKeys, case_info: caseInfo }));
}

export function answerFollowUp(body: {
  extraction: Extraction;
  transcript: string;
  key: string;
  question: string;
  answer: string;
  asked_keys: string[];
  case_info: CaseInfo;
}) {
  return api<{ extraction: Extraction; transcript: string; asked_keys: string[]; follow_up: FollowUp }>(
    "/screening/answer",
    json(body),
  );
}

/** Also saves the mother's history; pass the id from the first call to update that row instead of adding one. */
export function assessRisk(extraction: Extraction, caseInfo: CaseInfo, transcript: string, screeningId: number | null) {
  return api<{ result: RiskResult; advice: string[]; screening_id: number | null }>(
    "/screening/assess",
    json({ extraction, case_info: caseInfo, transcript, screening_id: screeningId }),
  );
}

export type Screening = {
  id: number;
  created_at: string;
  transcript: string;
  symptoms: string[];
  risk_level: RiskLevel;
  reasons: string[];
  recommendation: string;
  advice: string[];
  gestational_weeks: number | null;
  village: string;
};

export const screeningHistory = () => api<Screening[]>("/screening/history");
