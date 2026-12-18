/** Symptom labels and the edits the mother makes to an extraction. Pure: no network. */

export const SYMPTOM_LABELS = {
  bleeding: "রক্তপাত",
  severe_headache: "তীব্র মাথাব্যথা",
  blurred_vision: "চোখে ঝাপসা দেখা",
  swelling_face_hands: "মুখ/হাত ফোলা",
  severe_abdominal_pain: "তীব্র পেটব্যথা",
  fever: "জ্বর",
  difficulty_breathing: "শ্বাসকষ্ট",
  convulsions: "খিঁচুনি",
  reduced_fetal_movement: "শিশুর নড়াচড়া কম",
  water_breaking: "পানি ভাঙা",
} as const;

export type SymptomKey = keyof typeof SYMPTOM_LABELS;
export const SYMPTOM_KEYS = Object.keys(SYMPTOM_LABELS) as SymptomKey[];

/** The extraction dict from modules/llm_extractor.py; the browser edits it and sends it back. */
export type Extraction = Partial<Record<SymptomKey, boolean | null>> & {
  transcript?: string;
  heard?: string;
  standard_bangla?: string;
  extraction_method?: string;
  keyword_overrides?: string[];
  other_symptoms?: string[];
  duration?: string | null;
  severity?: string | null;
  symptoms?: string[];
  user_confirmed?: boolean;
  follow_up_answers?: Record<string, string | boolean | null>;
  [extra: string]: unknown;
};

/** A chip was toggled: selected = present; deselecting a present symptom = denied (ui/state.py on_chips_change). */
export function applyChips(ext: Extraction, selected: Set<SymptomKey>): Extraction {
  const next: Extraction = { ...ext, user_confirmed: true };
  for (const key of SYMPTOM_KEYS) {
    if (selected.has(key)) next[key] = true;
    else if (ext[key] === true) next[key] = false;
  }
  return syncSymptomList(next);
}

/** A হ্যাঁ/না/জানি না answer (ui/state.py answer_follow_up). */
export function applyYesNo(ext: Extraction, key: string, value: boolean | null): Extraction {
  const next: Extraction = { ...ext, follow_up_answers: { ...ext.follow_up_answers, [key]: value } };
  if (key in SYMPTOM_LABELS && value !== null) {
    next[key as SymptomKey] = value;
    next.user_confirmed = true;
    return syncSymptomList(next);
  }
  return next;
}

function syncSymptomList(ext: Extraction): Extraction {
  const freeText = (ext.symptoms ?? []).filter((s) => !(s in SYMPTOM_LABELS));
  return { ...ext, symptoms: [...SYMPTOM_KEYS.filter((k) => ext[k] === true), ...freeText] };
}
