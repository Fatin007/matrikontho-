"use client";

/* eslint-disable @next/next/no-img-element -- small static SVG */
import { useRef, useState } from "react";
import {
  ArrowCounterClockwise,
  ChartLineUp,
  ChatCircleDots,
  Check,
  CheckCircle,
  ClipboardText,
  Microphone,
  PaperPlaneTilt,
  PencilSimple,
  ShieldCheck,
  SkipForward,
  Stethoscope,
  Stop,
  UploadSimple,
  UserSound,
  Wrench,
} from "@phosphor-icons/react";
import { RiskIcon } from "@/components/Risk";
import { Card, inputClass, NoticeBox, PrimaryButton, SecondaryButton, Spinner, type Notice } from "@/components/ui";
import type { Profile } from "@/lib/api";
import {
  answerFollowUp,
  applyChips,
  applyYesNo,
  assessRisk,
  DISCLAIMER,
  extract,
  nextFollowUp,
  RISK_STYLE,
  SYMPTOM_KEYS,
  SYMPTOM_LABELS,
  transcribe,
  type CaseInfo,
  type Extraction,
  type FollowUp,
  type RiskResult,
  type SymptomKey,
} from "@/lib/screening";
import { Dispatch } from "./Dispatch";
import { LocationField } from "./LocationField";
import type { PickedPoint } from "@/lib/geo";
import { checkRecording, useRecorder, type Recording } from "@/lib/useRecorder";

const STEPS = ["বলুন", "নিশ্চিত করুন", "ফলাফল"];
const WAVE = [0.5, 0.8, 0.65, 1, 0.75, 0.9, 0.7, 1, 0.6, 0.85, 0.5];

export function Screening({ profile }: { profile: Profile }) {
  const mic = useRecorder();
  const answerMic = useRecorder();
  const fileInput = useRef<HTMLInputElement>(null);

  const [info, setInfo] = useState<CaseInfo>({ gestational_weeks: null, village: "" });
  const [point, setPoint] = useState<PickedPoint | null>(null);
  const [transcript, setTranscript] = useState(""); // the editable text box
  const [asr, setAsr] = useState<{ audio: Blob; text: string; engine: string | null } | null>(null); // last recording and its text
  const [caseText, setCaseText] = useState(""); // text the follow-up answers are added to
  const [ext, setExt] = useState<Extraction | null>(null);
  const [asked, setAsked] = useState<string[]>([]);
  const [followUp, setFollowUp] = useState<FollowUp>(null);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<{ result: RiskResult; advice: string[] } | null>(null);
  const [busy, setBusy] = useState("");
  const [screeningId, setScreeningId] = useState<number | null>(null); // this screening's history row
  const [notice, setNotice] = useState<Notice>(null);

  const step = result ? 3 : ext ? 2 : 1;

  async function run(label: string, work: () => Promise<void>) {
    setBusy(label);
    setNotice(null);
    try {
      await work();
    } catch (e) {
      setNotice({ kind: "error", text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy("");
    }
  }

  function resetAnalysis() {
    setExt(null);
    setAsked([]);
    setFollowUp(null);
    setAnswer("");
    setResult(null);
    setScreeningId(null); // a new transcript is a new screening
  }

  function startOver() {
    resetAnalysis();
    setTranscript("");
    setAsr(null);
    setCaseText("");
    setNotice(null);
  }

  // --- step 1: voice / upload / text -------------------------------------

  async function handleAudio(audio: Blob, warning = "") {
    await run("বাংলা কথা শনাক্ত করা হচ্ছে…", async () => {
      const r = await transcribe(audio);
      resetAnalysis();
      setAsr({ audio, text: r.text, engine: r.engine });
      setTranscript(r.text);
      setNotice(
        r.text
          ? warning
            ? { kind: "warn", text: warning }
            : { kind: "ok", text: "ট্রান্সক্রিপশন তৈরি হয়েছে। নিচে লেখাটি যাচাই করুন।" }
          : {
              kind: "warn",
              text:
                "কথা থেকে পরিষ্কার লেখা তৈরি হয়নি (আঞ্চলিক ভাষায় এটা হতে পারে)। তবুও 'লেখা বিশ্লেষণ করুন' চাপুন, " +
                "AI সরাসরি রেকর্ডিং শুনে বোঝার চেষ্টা করবে। অথবা সমস্যাটা নিজে লিখুন।",
            },
      );
    });
  }

  async function toggleMic() {
    if (!mic.recording) return mic.start();
    const rec = await mic.stop();
    if (!rec) return;
    const [level, message] = checkRecording(rec);
    if (level === "block") return setNotice({ kind: "error", text: message });
    await handleAudio(rec.blob, level === "warn" ? message : "");
  }

  function analyze() {
    const text = transcript.trim();
    // Send the recording too when the text is empty or still exactly what speech-to-text made of it.
    const audio = asr && (!text || text === asr.text.trim()) ? asr.audio : null;
    if (!text && !audio) return setNotice({ kind: "error", text: "আগে কথা বলুন অথবা সমস্যাটি লিখুন।" });
    void run("লক্ষণগুলো বিশ্লেষণ করা হচ্ছে…", async () => {
      const r = await extract(text, info, audio);
      resetAnalysis();
      setExt(r.extraction);
      setCaseText(r.transcript);
      setFollowUp(r.follow_up);
    });
  }

  function changeInfo(next: CaseInfo) {
    setInfo(next);
    if (result) {
      setResult(null);
      setNotice({ kind: "info", text: "রোগীর তথ্য পরিবর্তিত হয়েছে। নিচে আবার 'ঝুঁকি মূল্যায়ন করুন' চাপুন।" });
    }
  }

  // --- step 2: confirm ----------------------------------------------------

  async function updateExtraction(next: Extraction, nextAsked: string[]) {
    setExt(next);
    setAsked(nextAsked);
    setResult(null);
    try {
      setFollowUp((await nextFollowUp(next, nextAsked, info)).follow_up);
    } catch (e) {
      setNotice({ kind: "error", text: e instanceof Error ? e.message : String(e) });
    }
  }

  function toggleChip(key: SymptomKey) {
    if (!ext) return;
    const selected = new Set(SYMPTOM_KEYS.filter((k) => ext[k] === true));
    if (selected.has(key)) selected.delete(key);
    else selected.add(key);
    void updateExtraction(applyChips(ext, selected), asked);
  }

  function answerYesNo(value: boolean | null) {
    if (!ext || !followUp) return;
    void updateExtraction(applyYesNo(ext, followUp.key, value), [...asked, followUp.key]);
  }

  async function toggleAnswerMic() {
    if (!answerMic.recording) return answerMic.start();
    const rec: Recording | null = await answerMic.stop();
    if (!rec) return;
    if (checkRecording(rec)[0] === "block") return setNotice({ kind: "error", text: checkRecording(rec)[1] });
    await run("উত্তর শোনা হচ্ছে…", async () => {
      const r = await transcribe(rec.blob);
      if (!r.text) throw new Error("উত্তরটি বোঝা যায়নি। আবার বলুন অথবা লিখুন।");
      setAnswer((old) => `${old} ${r.text}`.trim());
    });
  }

  function sendAnswer() {
    if (!ext || !followUp) return;
    if (!answer.trim()) return setNotice({ kind: "warn", text: "উত্তর লিখুন, অথবা 'এড়িয়ে যান' চাপুন।" });
    void run("উত্তর বিশ্লেষণ করা হচ্ছে…", async () => {
      const r = await answerFollowUp({
        extraction: ext,
        transcript: caseText,
        key: followUp.key,
        question: followUp.question,
        answer: answer.trim(),
        asked_keys: asked,
        case_info: info,
      });
      setExt(r.extraction);
      setCaseText(r.transcript);
      setTranscript(r.transcript);
      setAsked(r.asked_keys);
      setFollowUp(r.follow_up);
      setAnswer("");
      setResult(null);
    });
  }

  function runAssessment() {
    if (!ext) return;
    void run("প্রাথমিক ঝুঁকি মূল্যায়ন করা হচ্ছে…", async () => {
      const r = await assessRisk(ext, info, caseText, screeningId);
      setResult(r);
      setScreeningId(r.screening_id ?? screeningId);
    });
  }

  // --- render -------------------------------------------------------------

  const heard = (ext?.heard || caseText || "").trim();
  const stageTitle = mic.recording
    ? "শুনছি… শেষ হলে আবার চাপুন"
    : busy
      ? "বুঝার চেষ্টা করছি…"
      : "চাপ দিন এবং আপনার সমস্যা বলুন";

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[5fr_7fr]">
      {/* voice stage */}
      <section className="rounded-3xl bg-gradient-to-br from-plum to-plum-dark p-6 text-white shadow-lg lg:sticky lg:top-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/logo-light.svg" alt="" width={40} height={40} />
            <div>
              <div className="text-2xl font-bold leading-tight">মাতৃকণ্ঠ</div>
              <div className="text-sm opacity-90">আপনার কণ্ঠই আপনার সুরক্ষা</div>
            </div>
          </div>
          <div
            className="grid size-10 place-items-center rounded-full bg-white/15 font-bold"
            title={profile.full_name}
            aria-hidden="true"
          >
            {profile.full_name.trim().slice(0, 1) || "ম"}
          </div>
        </div>

        <div className={`py-8 text-center ${step > 1 && !mic.recording ? "hidden lg:block" : ""}`}>
          <div className="relative mx-auto grid size-48 place-items-center">
            <span className={`absolute inset-0 rounded-full bg-white/10 ${mic.recording ? "animate-ping" : "mk-breath"}`} />
            <span className="mk-breath absolute inset-6 rounded-full bg-white/10 [animation-delay:.4s]" />
            <button
              type="button"
              onClick={toggleMic}
              disabled={!!busy}
              aria-pressed={mic.recording}
              aria-label={mic.recording ? "রেকর্ডিং বন্ধ করুন" : "রেকর্ডিং শুরু করুন"}
              className={`relative grid size-28 place-items-center rounded-full shadow-xl transition disabled:opacity-60 ${
                mic.recording ? "bg-white text-red-600" : "bg-blush text-plum-dark hover:scale-105"
              }`}
            >
              {mic.recording ? <Stop size={40} weight="fill" aria-hidden /> : <Microphone size={52} weight="fill" aria-hidden />}
            </button>
          </div>
          <p className="mt-6 text-xl font-semibold" aria-live="polite">
            {stageTitle}
          </p>
          <p className="mt-1 text-sm opacity-90">নিজের এলাকার ভাষাতেই বলুন — আমরা শুনছি</p>
          <div className="mt-3 flex h-9 items-center justify-center gap-1" aria-hidden="true">
            {WAVE.map((f, i) => (
              <i
                key={i}
                className="block h-7 w-1 rounded bg-blush transition-transform duration-75"
                style={{ transform: `scaleY(${0.18 + mic.level * f * 0.82})`, opacity: mic.recording ? 0.95 : 0.45 }}
              />
            ))}
          </div>
          <p className="mt-3 text-sm opacity-90">
            ৫-১০ সেকেন্ড ধরে, ফোন মুখের কাছে রেখে, শান্ত জায়গায় বললে ভালো ফল আসে।
          </p>
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={!!busy || mic.recording}
            className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm underline underline-offset-4 opacity-90 transition hover:bg-white/10 disabled:opacity-50"
          >
            <UploadSimple size={18} weight="bold" aria-hidden />
            অথবা অডিও ফাইল আপলোড করুন
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void handleAudio(file);
            }}
          />
          {mic.error && <p className="mt-3 rounded-lg bg-white/15 px-3 py-2 text-sm">{mic.error}</p>}
        </div>

        {step > 1 && heard && (
          <div className="mt-4 rounded-2xl bg-white/10 p-4">
            <div className="text-sm font-semibold opacity-90">আপনি বলেছেন</div>
            <div className="mt-1">“{heard.length > 220 ? `${heard.slice(0, 220)}…` : heard}”</div>
          </div>
        )}
      </section>

      {/* step-by-step flow */}
      <div className="space-y-4">
        <ol className="flex gap-2" aria-label="ধাপ">
          {STEPS.map((label, i) => (
            <li
              key={label}
              aria-current={step === i + 1 ? "step" : undefined}
              className={`flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-2 text-center text-xs font-semibold transition sm:gap-1.5 sm:px-3 sm:text-sm ${
                step > i + 1 ? "bg-blush text-plum-dark" : step === i + 1 ? "bg-plum text-white shadow" : "border border-line bg-white text-muted"
              }`}
            >
              {step > i + 1 ? <CheckCircle size={18} weight="fill" aria-hidden /> : <span aria-hidden>{i + 1}.</span>}
              {label}
            </li>
          ))}
        </ol>

        <p className="flex items-start gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm text-muted">
          <ShieldCheck size={20} weight="duotone" className="mt-0.5 shrink-0 text-plum" aria-hidden />
          এটি পরীক্ষামূলক স্ক্রিনিং সহায়ক—রোগ নির্ণয় বা চিকিৎসার বিকল্প নয়। জরুরি সমস্যা হলে AI-এর উত্তরের অপেক্ষা না করে
          হাসপাতালে যান।
        </p>

        {busy && (
          <p role="status" className="mk-rise flex items-center gap-3 rounded-xl border border-blush bg-chip px-4 py-3 font-medium text-plum-dark">
            <Spinner className="size-6 text-plum" />
            {busy}
          </p>
        )}
        <NoticeBox notice={notice} />

        <details key={step === 1 ? "open" : "closed"} open={step === 1} className="group rounded-2xl border border-line bg-white p-5 shadow-sm">
          <summary className="flex items-center gap-2 text-lg font-semibold text-plum-dark">
            {step === 1 ? <ClipboardText size={24} weight="duotone" aria-hidden /> : <PencilSimple size={24} weight="duotone" aria-hidden />}
            {step === 1 ? "১. রোগীর তথ্য ও বক্তব্য" : "রোগীর তথ্য ও বক্তব্য দেখুন / সম্পাদনা করুন"}
          </summary>
          <div className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium">গর্ভাবস্থার কত সপ্তাহ চলছে? জানা না থাকলে খালি রাখুন</span>
                <input
                  type="number"
                  min={0}
                  max={45}
                  inputMode="numeric"
                  value={info.gestational_weeks ?? ""}
                  onChange={(e) => {
                    const n = e.target.value === "" ? null : Math.max(0, Math.min(45, Math.trunc(Number(e.target.value))));
                    changeInfo({ ...info, gestational_weeks: n || null });
                  }}
                  className="w-full rounded-lg border border-line px-3 py-2.5 outline-none focus:border-plum focus:ring-2 focus:ring-blush"
                />
              </label>
              <LocationField
                address={info.village}
                onAddress={(village) => changeInfo({ ...info, village })}
                point={point}
                onPoint={setPoint}
              />
            </div>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">বক্তব্যের লেখা — যাচাই করুন এবং প্রয়োজনে সংশোধন করুন</span>
              <textarea
                rows={4}
                maxLength={4000}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="সমস্যাটি এখানে লিখুন…"
                className="w-full rounded-lg border border-line px-3 py-2.5 outline-none focus:border-plum focus:ring-2 focus:ring-blush"
              />
            </label>
            <PrimaryButton onClick={analyze} disabled={!!busy || mic.recording} icon={ChartLineUp}>
              লেখা বিশ্লেষণ করুন
            </PrimaryButton>
          </div>
        </details>

        {ext && (
          <Card title="২. শনাক্ত লক্ষণ নিশ্চিত করুন" icon={Stethoscope}>
            <MethodNotice method={ext.extraction_method} />
            {(ext.heard || ext.transcript) && (
              <p className="flex items-start gap-2 rounded-xl bg-cream px-3 py-2">
                <UserSound size={20} weight="duotone" className="mt-0.5 shrink-0 text-plum" aria-hidden />
                <span>আপনি যা বলেছেন: {ext.heard || ext.transcript}</span>
              </p>
            )}
            {ext.standard_bangla && (
              <p className="flex items-start gap-2 rounded-xl bg-green-50 px-3 py-2 text-green-900">
                <CheckCircle size={20} weight="duotone" className="mt-0.5 shrink-0" aria-hidden />
                <span>আমরা যা বুঝেছি (প্রমিত বাংলায়): {ext.standard_bangla}</span>
              </p>
            )}

            <div>
              <div className="mb-2 text-sm font-medium">লক্ষণ — ভুল হলে চাপ দিয়ে যোগ বা বাদ দিন</div>
              <div className="flex flex-wrap gap-2">
                {SYMPTOM_KEYS.map((key) => {
                  const on = ext[key] === true;
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={on}
                      disabled={!!busy}
                      onClick={() => toggleChip(key)}
                      className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition active:scale-[0.97] ${
                        on ? "border-plum bg-plum text-white shadow-sm" : "border-line bg-white text-ink hover:border-plum hover:bg-cream"
                      }`}
                    >
                      {on && <Check size={16} weight="bold" aria-hidden />}
                      {SYMPTOM_LABELS[key]}
                    </button>
                  );
                })}
              </div>
              {SYMPTOM_KEYS.some((k) => ext[k] === false) && (
                <p className="mt-2 text-sm text-muted">
                  নেই বলে নিশ্চিত: {SYMPTOM_KEYS.filter((k) => ext[k] === false).map((k) => SYMPTOM_LABELS[k]).join(", ")}
                </p>
              )}
              <p className="mt-1 text-sm text-muted">AI ভুল বুঝতে পারে। চিপ বাছাই না থাকা মানে লক্ষণটি নেই—এমন নয়।</p>
              {!!ext.keyword_overrides?.length && (
                <p className="mt-1 flex items-start gap-1.5 text-sm text-muted">
                  <ShieldCheck size={18} weight="duotone" className="mt-0.5 shrink-0 text-plum" aria-hidden />
                  <span>
                  নিরাপত্তার জন্য যোগ করা হয়েছে (কথায় এই শব্দ পাওয়া গেছে):{" "}
                  {ext.keyword_overrides.filter((k) => k in SYMPTOM_LABELS).map((k) => SYMPTOM_LABELS[k as SymptomKey]).join(", ")}
                  । ভুল হলে চিপ থেকে বাদ দিন।
                  </span>
                </p>
              )}
              <ExtraDetails ext={ext} />
            </div>

            {followUp && (
              <div className="mk-rise rounded-xl border border-blush bg-chip/50 p-4">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-plum-dark">
                  <ChatCircleDots size={20} weight="duotone" aria-hidden />
                  আরেকটি প্রশ্ন
                </div>
                <p className="mt-1 text-lg">{followUp.question}</p>
                {followUp.yes_no ? (
                  <>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      <SecondaryButton onClick={() => answerYesNo(true)} disabled={!!busy}>
                        হ্যাঁ
                      </SecondaryButton>
                      <SecondaryButton onClick={() => answerYesNo(false)} disabled={!!busy}>
                        না
                      </SecondaryButton>
                      <SecondaryButton onClick={() => answerYesNo(null)} disabled={!!busy}>
                        জানি না
                      </SecondaryButton>
                    </div>
                    <p className="mt-2 text-sm text-muted">&apos;না&apos; বললে লক্ষণটি তালিকা থেকে বাদ যাবে। নিশ্চিত না হলে &apos;জানি না&apos; চাপুন।</p>
                  </>
                ) : (
                  <>
                    <div className="mt-3 flex gap-2">
                      <input
                        aria-label="আপনার উত্তর"
                        value={answer}
                        maxLength={1000}
                        onChange={(e) => setAnswer(e.target.value)}
                        placeholder="যেমন: দুই দিন ধরে, সাথে শ্বাসকষ্টও আছে"
                        className={`${inputClass} min-w-0 flex-1`}
                      />
                      <button
                        type="button"
                        onClick={toggleAnswerMic}
                        disabled={!!busy}
                        aria-pressed={answerMic.recording}
                        aria-label={answerMic.recording ? "রেকর্ডিং বন্ধ করুন" : "মুখে উত্তর দিন"}
                        className={`grid size-11 shrink-0 place-items-center rounded-full ${
                          answerMic.recording ? "animate-pulse bg-red-600 text-white" : "bg-plum text-white"
                        }`}
                      >
                        {answerMic.recording ? <Stop size={18} weight="fill" aria-hidden /> : <Microphone size={22} weight="fill" aria-hidden />}
                      </button>
                    </div>
                    {answerMic.error && <p className="mt-2 text-sm text-red-700">{answerMic.error}</p>}
                    <div className="mt-3 grid grid-cols-[2fr_1fr] gap-2">
                      <SecondaryButton onClick={sendAnswer} disabled={!!busy || answerMic.recording} icon={PaperPlaneTilt}>
                        উত্তর পাঠান
                      </SecondaryButton>
                      <SecondaryButton onClick={() => answerYesNo(null)} disabled={!!busy} icon={SkipForward}>
                        এড়িয়ে যান
                      </SecondaryButton>
                    </div>
                    <p className="mt-2 text-sm text-muted">উত্তরটি মূল বক্তব্যের সাথে যোগ করে আবার বিশ্লেষণ করা হবে।</p>
                  </>
                )}
              </div>
            )}

            <PrimaryButton onClick={runAssessment} disabled={!!busy} icon={Stethoscope}>
              ঝুঁকি মূল্যায়ন করুন
            </PrimaryButton>
          </Card>
        )}

        {ext && result && (
          <Card title="৩. মূল্যায়নের ফলাফল" icon={ChartLineUp}>
            <ResultCard ext={ext} result={result.result} advice={result.advice} />
          </Card>
        )}
        {ext && result && (
          <>
            <Dispatch profile={profile} info={info} ext={ext} result={result.result} transcript={caseText} point={point} onPoint={setPoint} />
            <SecondaryButton onClick={startOver} icon={ArrowCounterClockwise}>
              নতুন মূল্যায়ন শুরু করুন
            </SecondaryButton>
          </>
        )}
        {process.env.NODE_ENV === "development" && (
          // Dev only: Next.js drops this branch from the production build.
          <details className="rounded-2xl border border-dashed border-line bg-white p-4 text-sm">
            <summary className="flex items-center gap-1.5 font-semibold text-muted">
              <Wrench size={18} aria-hidden /> Debug (শুধু development)
            </summary>
            <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap text-xs">
              {JSON.stringify(
                { asr_engine: asr?.engine ?? null, asr_text: asr?.text ?? null, asked, followUp, extraction: ext, result: result?.result },
                null,
                2,
              )}
            </pre>
          </details>
        )}
      </div>
    </div>
  );
}

function ResultCard({ ext, result, advice }: { ext: Extraction; result: RiskResult; advice: string[] }) {
  const style = RISK_STYLE[result.risk_level] ?? RISK_STYLE.UNKNOWN;
  const heard = (ext.heard || ext.transcript || "").trim();
  const used = SYMPTOM_KEYS.filter((k) => ext[k] === true).map((k) => SYMPTOM_LABELS[k]);
  return (
    <>
      <details open className="rounded-xl border border-line p-4">
        <summary className="font-semibold">ফলাফলের ভিত্তি: আপনি যা বলেছেন → আমরা যা বুঝেছি</summary>
        <div className="mt-2 space-y-1">
          {heard && <p><b>আপনি বলেছেন:</b> {heard}</p>}
          {ext.standard_bangla && <p><b>প্রমিত বাংলায় বুঝেছি:</b> {ext.standard_bangla}</p>}
          <p><b>মূল্যায়নে ধরা লক্ষণ:</b> {used.length ? used.join(", ") : "কোনো সতর্কতামূলক লক্ষণ বাছা হয়নি"}</p>
        </div>
      </details>

      <div className={`mk-rise rounded-2xl border-2 p-5 ${style.card}`} role="status">
        <div className="flex items-center gap-2 text-2xl font-bold">
          <RiskIcon level={result.risk_level} size={32} />
          {style.label}
        </div>
        <div className="mt-1 text-lg font-semibold">{style.action}</div>
        {!!result.reasons?.length && (
          <>
            <div className="mt-4 font-semibold">কেন?</div>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {result.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </>
        )}
        {result.recommendation && (
          <>
            <div className="mt-4 font-semibold">করণীয়</div>
            <p className="mt-1">{result.recommendation}</p>
          </>
        )}
      </div>
      <p className="text-sm text-muted">{DISCLAIMER}</p>
      {!result.assessment_reliable && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-amber-900">প্রাপ্ত তথ্যের ভিত্তিতে নির্ভরযোগ্য ঝুঁকি মূল্যায়ন করা সম্ভব হয়নি।</p>
      )}
      {!!advice.length && (
        <div>
          <h3 className="font-semibold">স্বাস্থ্য পরামর্শ</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {advice.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

function MethodNotice({ method }: { method?: string }) {
  if (method === "gemini") return <p className="rounded-lg bg-green-50 px-3 py-2 text-green-800">Gemini AI বিশ্লেষণ সম্পন্ন হয়েছে।</p>;
  if (method === "groq") return <p className="rounded-lg bg-green-50 px-3 py-2 text-green-800">AI বিশ্লেষণ সম্পন্ন হয়েছে (বিকল্প সার্ভার)।</p>;
  return (
    <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
      {method === "keyword_fallback"
        ? "AI ব্যবহার করা যায়নি। প্রাথমিক keyword-based fallback ব্যবহার করা হয়েছে। এই ফলাফল নির্ভরযোগ্য ক্লিনিক্যাল মূল্যায়ন নয়।"
        : "লক্ষণ শনাক্তকরণ সম্পূর্ণ নির্ভরযোগ্য নয়। স্বাস্থ্যকর্মীর মাধ্যমে তথ্য যাচাই করুন।"}
    </p>
  );
}

function ExtraDetails({ ext }: { ext: Extraction }) {
  const details = [
    ext.other_symptoms?.length ? `অন্যান্য: ${ext.other_symptoms.join(", ")}` : "",
    ext.duration ? `সময়কাল: ${ext.duration}` : "",
    ext.severity ? `তীব্রতা: ${ext.severity}` : "",
  ].filter(Boolean);
  return details.length ? <p className="mt-1 text-sm text-muted">{details.join(" · ")}</p> : null;
}
