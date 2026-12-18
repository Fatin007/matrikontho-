"use client";

import { useState } from "react";
import { errorText, inputClass, NoticeBox, PrimaryButton, SecondaryButton, type Notice } from "@/components/ui";
import { currentPosition, type PickedPoint } from "@/lib/geo";
import { MapPicker } from "./MapPicker";

type Props = {
  address: string;
  onAddress: (v: string) => void;
  point: PickedPoint | null;
  onPoint: (p: PickedPoint) => void;
};

/** The mother's address in words, plus her location from the phone's GPS or a tap on the map. */
export function LocationField({ address, onAddress, point, onPoint }: Props) {
  const [locating, setLocating] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  async function locateMe() {
    setLocating(true);
    setNotice(null);
    try {
      onPoint({ ...(await currentPosition()), source: "gps" });
    } catch (e) {
      setShowMap(true);
      setNotice({ kind: "warn", text: errorText(e) });
    } finally {
      setLocating(false);
    }
  }

  return (
    <div className="space-y-2 sm:col-span-2">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">ঠিকানা</span>
        <input
          value={address}
          maxLength={120}
          placeholder="যেমন: বাড়ি/পাড়া, গ্রাম, ইউনিয়ন, উপজেলা"
          onChange={(e) => onAddress(e.target.value)}
          className={inputClass}
        />
      </label>
      <div className="grid gap-2 sm:grid-cols-2">
        <PrimaryButton onClick={locateMe} disabled={locating}>
          {locating ? "লোকেশন খোঁজা হচ্ছে…" : "📍 আমার লোকেশন নিন"}
        </PrimaryButton>
        <SecondaryButton onClick={() => setShowMap((v) => !v)}>{showMap ? "ম্যাপ বন্ধ করুন" : "🗺️ ম্যাপ থেকে অবস্থান বেছে নিন"}</SecondaryButton>
      </div>
      {showMap && (
        <MapPicker point={point} hospitals={[]} selectedId="" onPick={(p) => onPoint({ ...p, source: "map" })} onSelect={() => {}} />
      )}
      {point && (
        <p role="status" className="text-sm text-green-800">
          ✅ লোকেশন নেওয়া হয়েছে ({point.source === "gps" ? "ফোনের GPS" : "ম্যাপে বেছে নেওয়া"})। এর কাছের হাসপাতাল ফলাফলের নিচে দেখাবে।
        </p>
      )}
      <NoticeBox notice={notice} />
    </div>
  );
}
