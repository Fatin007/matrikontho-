/** Referral, cases and the assessment log: types and API calls (backend app/cases.py). */
import { api, apiBlob } from "./api";
import type { CaseInfo, Extraction } from "./screening";
import { SYMPTOM_LABELS } from "./symptoms";

// Demo list only; not linked to any real referral system (ui/constants.py FACILITIES).
export const FACILITIES = [
  "নিকটস্থ উপজেলা স্বাস্থ্য কমপ্লেক্স",
  "সাভার উপজেলা স্বাস্থ্য কমপ্লেক্স",
  "ধামরাই উপজেলা স্বাস্থ্য কমপ্লেক্স",
  "কেরানীগঞ্জ উপজেলা স্বাস্থ্য কমপ্লেক্স",
  "মা ও শিশু কল্যাণ কেন্দ্র (MCWC)",
  "জেলা সদর হাসপাতাল",
];

export type Hospital = {
  id: string;
  name: string;
  type: "medical_college" | "national" | "district" | "mcwc" | "uhc";
  area: string;
  lat: number;
  lng: number;
  address: string;
  ambulance_label: string;
  ambulance_phone: string;
  health_emergency_phone: string;
};

export type CaseRisk = "High Risk" | "Moderate Risk" | "Low Risk";

export type CareCase = {
  id: number;
  mother_name: string;
  mother_phone: string;
  pregnancy_week: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  location_source: "gps" | "map" | null;
  risk_level: CaseRisk;
  symptoms: string[];
  transcript: string;
  hospital_name: string;
  ambulance_phone: string;
  assigned_worker_name: string;
  routing_note: string;
  bp_systolic: number | null;
  bp_diastolic: number | null;
  bp_notes: string;
  sent_to_doctor: boolean;
  doctor_name: string;
  worker_action_note: string;
  created_at: string;
};

export type Assessment = {
  id: number;
  created_at: string;
  gestational_weeks: number | null;
  transcript: string;
  extraction_method: string | null;
  risk_level: string | null;
  reasons: string[];
  village: string | null;
  referral_facility: string | null;
  sms_sent: boolean;
};

export const CASE_BADGE: Record<CaseRisk, string> = {
  "High Risk": "🔴 উচ্চ ঝুঁকি",
  "Moderate Risk": "🟡 মাঝারি ঝুঁকি",
  "Low Risk": "🟢 নিম্ন ঝুঁকি",
};

/** Symptom keys as Bangla labels; free-text symptoms stay as they are. */
export const symptomText = (symptoms: string[]) =>
  symptoms.map((s) => SYMPTOM_LABELS[s as keyof typeof SYMPTOM_LABELS] ?? s).join(", ");

const post = (body: unknown) => ({ method: "POST", body: JSON.stringify(body) });
const patch = (body: unknown) => ({ method: "PATCH", body: JSON.stringify(body) });

export const getHospitals = () => api<Hospital[]>("/hospitals");

/** Bangla address for a map point, from OpenStreetMap through the API (backend app/geo.py). */
export const addressFor = (latitude: number, longitude: number) =>
  api<{ address: string }>("/geo/address", post({ latitude, longitude }));

export const referralSms = (extraction: Extraction, caseInfo: CaseInfo, facility: string | null) =>
  api<{ sms: string }>("/referral/sms", post({ extraction, case_info: caseInfo, facility }));

export const saveAssessment = (body: {
  extraction: Extraction;
  case_info: CaseInfo;
  transcript: string;
  facility: string | null;
  sms_sent: boolean;
}) => api<{ id: number }>("/assessments", post(body));

export const createCase = (body: {
  extraction: Extraction;
  case_info: CaseInfo;
  transcript: string;
  mother_name: string;
  mother_phone: string;
  pregnancy_week: string;
  location: string;
  hospital_id: string;
  latitude?: number;
  longitude?: number;
  location_source?: "gps" | "map";
}) => api<CareCase>("/cases", post(body));

export const myCases = () => api<CareCase[]>("/cases/mine");
export const workerCases = () => api<CareCase[]>("/cases");

export const recordBp = (id: number, body: { systolic: number; diastolic: number; notes: string; doctor_name: string }) =>
  api<CareCase>(`/cases/${id}/bp`, patch(body));

export const saveFollowUp = (id: number, note: string) => api<CareCase>(`/cases/${id}/follow-up`, patch({ note }));

export const listAssessments = () => api<Assessment[]>("/assessments");

export async function downloadAssessmentsCsv() {
  const url = URL.createObjectURL(await apiBlob("/assessments/export.csv"));
  const a = Object.assign(document.createElement("a"), { href: url, download: "matrikontho_cases.csv" });
  a.click();
  URL.revokeObjectURL(url);
}
