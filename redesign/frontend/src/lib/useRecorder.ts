"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type Recording = { blob: Blob; seconds: number; peak: number };

function pickMimeType(): string {
  // Chrome/Firefox: webm; Safari (iPhone): mp4. Both are accepted by the speech-to-text engines.
  for (const type of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"]) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}

/** Microphone recording with a live 0..1 loudness level for the wave. */
export function useRecorder() {
  const [recording, setRecording] = useState(false);
  const [level, setLevel] = useState(0);
  const [error, setError] = useState("");
  const stopRef = useRef<(() => Promise<Recording | null>) | null>(null);

  useEffect(() => () => void stopRef.current?.(), []);

  const start = useCallback(async () => {
    setError("");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError("মাইক্রোফোন চালু করা যায়নি। ব্রাউজারে মাইক্রোফোনের অনুমতি দিন, অথবা নিচে লিখে দিন।");
      return;
    }
    const mimeType = pickMimeType();
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);

    const audioCtx = new AudioContext();
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 1024;
    audioCtx.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    let peak = 0;
    let frame = 0;
    const tick = () => {
      analyser.getFloatTimeDomainData(samples);
      let sum = 0;
      for (const s of samples) sum += s * s;
      const rms = Math.sqrt(sum / samples.length);
      peak = Math.max(peak, rms);
      setLevel(Math.min(1, rms * 6));
      frame = requestAnimationFrame(tick);
    };
    tick();

    const startedAt = performance.now();
    recorder.start();
    setRecording(true);

    stopRef.current = () =>
      new Promise((resolve) => {
        stopRef.current = null;
        recorder.onstop = () => {
          cancelAnimationFrame(frame);
          stream.getTracks().forEach((t) => t.stop());
          void audioCtx.close();
          setRecording(false);
          setLevel(0);
          const blob = new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" });
          resolve({ blob, seconds: (performance.now() - startedAt) / 1000, peak });
        };
        recorder.stop();
      });
  }, []);

  const stop = useCallback(async () => (stopRef.current ? stopRef.current() : null), []);

  return { recording, level, error, start, stop };
}

/** 'block' | 'warn' | 'ok' with a Bangla message, like ui/record.py _check_audio. */
export function checkRecording({ seconds, peak }: Recording): ["ok" | "warn" | "block", string] {
  if (seconds < 1) return ["block", "রেকর্ডিং প্রায় খালি। আবার রেকর্ড করে অন্তত কয়েক সেকেন্ড বলুন।"];
  if (peak < 0.01) return ["block", "আওয়াজ প্রায় শোনা যাচ্ছে না। ফোন মুখের কাছে ধরে, শান্ত জায়গায় আবার বলুন।"];
  if (seconds < 3)
    return [
      "warn",
      `রেকর্ডিং মাত্র ${seconds.toFixed(1)} সেকেন্ডের। খুব ছোট রেকর্ডিংয়ে ভুল হতে পারে, ৫-১০ সেকেন্ড ধরে বললে ভালো ফল পাওয়া যায়।`,
    ];
  if (peak < 0.03) return ["warn", "আওয়াজ কিছুটা কম। ফোন মুখের কাছে ধরলে ফল ভালো হবে।"];
  return ["ok", ""];
}
