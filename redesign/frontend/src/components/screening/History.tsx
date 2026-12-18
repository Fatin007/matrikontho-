"use client";

import { useEffect, useState } from "react";
import { errorText, NoticeBox } from "@/components/ui";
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
  if (!rows) return <p className="text-muted">লোড হচ্ছে…</p>;
  if (!rows.length)
    return (
      <p className="rounded-2xl border border-line bg-white p-6 text-muted">
        এখনো কোনো মূল্যায়ন নেই। &quot;নতুন মূল্যায়ন&quot; থেকে সমস্যার কথা বললে এখানে জমা থাকবে।
      </p>
    );

  return (
    <ol className="space-y-3">
      {rows.map((s) => {
        const style = RISK_STYLE[s.risk_level] ?? RISK_STYLE.UNKNOWN;
        return (
          <li key={s.id}>
            <details className="rounded-2xl border border-line bg-white p-5 shadow-sm">
              <summary className="cursor-pointer">
                <span className="font-semibold">
                  {style.icon} {style.label}
                </span>
                <span className="ml-2 text-sm text-muted">
                  {new Date(s.created_at).toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" })}
                </span>
                {s.transcript && <p className="mt-1 line-clamp-2 text-sm">“{s.transcript}”</p>}
              </summary>
              <div className="mt-3 space-y-2 text-sm">
                <p>
                  <b>🩺 লক্ষণ:</b> {s.symptoms.length ? symptomText(s.symptoms) : "কোনো সতর্কতামূলক লক্ষণ বাছা হয়নি"}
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
