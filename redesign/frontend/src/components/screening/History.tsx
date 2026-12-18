"use client";

import { useEffect, useState } from "react";
import { ClockCounterClockwise } from "@phosphor-icons/react";
import { RiskIcon } from "@/components/Risk";
import { errorText, ListSkeleton, NoticeBox } from "@/components/ui";
import { symptomText } from "@/lib/cases";
import { RISK_STYLE, screeningHistory, type Screening } from "@/lib/screening";

/** The mother's own past screenings, newest first. Loaded each time the tab opens. */
export function History() {
  const [rows, setRows] = useState<Screening[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    screeningHistory()
      .then(setRows)
      .catch((e) => setError(errorText(e)));
  }, []);

  if (error) return <NoticeBox notice={{ kind: "error", text: error }} />;
  if (!rows) return <ListSkeleton label="ইতিহাস লোড হচ্ছে…" />;
  if (!rows.length)
    return (
      <p className="mk-rise flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line bg-white p-8 text-center text-muted">
        <ClockCounterClockwise size={44} weight="duotone" className="text-plum/70" aria-hidden />
        এখনো কোনো মূল্যায়ন নেই। &quot;নতুন মূল্যায়ন&quot; থেকে সমস্যার কথা বললে এখানে জমা থাকবে।
      </p>
    );

  return (
    <ol className="space-y-3">
      {rows.map((s) => {
        const style = RISK_STYLE[s.risk_level] ?? RISK_STYLE.UNKNOWN;
        return (
          <li key={s.id}>
            <details className="mk-rise rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:border-plum/40">
              <summary>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold ${style.card}`}>
                  <RiskIcon level={s.risk_level} size={18} />
                  {style.label}
                </span>
                <span className="ml-2 text-sm text-muted">
                  {new Date(s.created_at).toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" })}
                </span>
                {s.transcript && <p className="mt-1 line-clamp-2 text-sm">“{s.transcript}”</p>}
              </summary>
              <div className="mt-3 space-y-2 text-sm">
                <p>
                  <b>লক্ষণ:</b> {s.symptoms.length ? symptomText(s.symptoms) : "কোনো সতর্কতামূলক লক্ষণ বাছা হয়নি"}
                </p>
                {(s.gestational_weeks || s.village) && (
                  <p className="text-muted">
                    {s.gestational_weeks ? `গর্ভাবস্থার ${s.gestational_weeks} সপ্তাহ` : ""}
                    {s.gestational_weeks && s.village ? " · " : ""}
                    {s.village}
                  </p>
                )}
                {!!s.reasons.length && (
                  <div>
                    <b>কেন?</b>
                    <ul className="mt-1 list-disc pl-5">
                      {s.reasons.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {s.recommendation && (
                  <p>
                    <b>করণীয়:</b> {s.recommendation}
                  </p>
                )}
                {!!s.advice.length && (
                  <div>
                    <b>স্বাস্থ্য পরামর্শ</b>
                    <ul className="mt-1 list-disc pl-5">
                      {s.advice.map((a) => (
                        <li key={a}>{a}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </details>
          </li>
        );
      })}
    </ol>
  );
}
