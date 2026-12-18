"use client";

import { CheckCircle, Question, Siren, WarningCircle, type Icon } from "@phosphor-icons/react";
import type { CaseRisk } from "@/lib/cases";
import type { RiskLevel } from "@/lib/screening";

const ICON: Record<RiskLevel, Icon> = { HIGH: Siren, MODERATE: WarningCircle, LOW: CheckCircle, UNKNOWN: Question };

export function RiskIcon({ level, size = 28 }: { level: RiskLevel; size?: number }) {
  const RiskLevelIcon = ICON[level] ?? Question;
  return <RiskLevelIcon size={size} weight="fill" aria-hidden className="shrink-0" />;
}

const CASE: Record<CaseRisk, { level: RiskLevel; label: string; pill: string }> = {
  "High Risk": { level: "HIGH", label: "উচ্চ ঝুঁকি", pill: "bg-red-100 text-red-800" },
  "Moderate Risk": { level: "MODERATE", label: "মাঝারি ঝুঁকি", pill: "bg-amber-100 text-amber-900" },
  "Low Risk": { level: "LOW", label: "নিম্ন ঝুঁকি", pill: "bg-green-100 text-green-800" },
};

/** Coloured pill with icon and text, so risk is never shown by colour alone. */
export function CaseRiskBadge({ risk }: { risk: CaseRisk }) {
  const c = CASE[risk] ?? CASE["Moderate Risk"];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-semibold ${c.pill}`}>
      <RiskIcon level={c.level} size={16} />
      {c.label}
    </span>
  );
}
