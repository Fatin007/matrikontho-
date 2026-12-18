"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { LayerGroup, Map as LeafletMap } from "leaflet";
import type { Point } from "@/lib/geo";

type Place = Point & { id: string; name: string };
type Props = {
  point: Point | null;
  hospitals: Place[];
  selectedId: string;
  onPick: (p: Point) => void;
  onSelect: (id: string) => void;
};

const BANGLADESH: [number, number] = [23.7, 90.35];

/** OpenStreetMap map: tap to set the mother's location, tap a red dot to choose that hospital. */
export function MapPicker({ point, hospitals, selectedId, onPick, onSelect }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<{ L: typeof import("leaflet"); map: LeafletMap; layer: LayerGroup } | null>(null);
  const handlers = useRef({ onPick, onSelect });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    handlers.current = { onPick, onSelect };
  }, [onPick, onSelect]);

  useEffect(() => {
    let cancelled = false;
    // Leaflet touches window, so it loads in the browser only.
    import("leaflet").then((L) => {
      if (cancelled || !box.current) return;
      const m = L.map(box.current).setView(BANGLADESH, 7);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(m);
      m.on("click", (e) => handlers.current.onPick({ lat: e.latlng.lat, lng: e.latlng.lng }));
      map.current = { L, map: m, layer: L.layerGroup().addTo(m) };
      setReady(true);
    });
    return () => {
      cancelled = true;
      map.current?.map.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!ready || !map.current) return;
    const { L, map: m, layer } = map.current;
    layer.clearLayers();
    for (const h of hospitals) {
      const chosen = h.id === selectedId;
      L.circleMarker([h.lat, h.lng], {
        radius: chosen ? 10 : 6,
        color: chosen ? "#14532d" : "#b91c1c",
        fillOpacity: 0.85,
        bubblingMouseEvents: false, // a tap on a hospital is not a new location
      })
        .bindTooltip(h.name)
        .on("click", () => handlers.current.onSelect(h.id))
        .addTo(layer);
    }
    if (point) {
      L.circleMarker([point.lat, point.lng], { radius: 9, color: "#6d28d9", fillOpacity: 0.9 })
        .bindTooltip("আপনার অবস্থান")
        .addTo(layer);
      const near = hospitals.slice(0, 3).map((h) => [h.lat, h.lng] as [number, number]);
      m.fitBounds([[point.lat, point.lng], ...near], { padding: [30, 30], maxZoom: 14 });
    }
  }, [ready, point, hospitals, selectedId]);

  return (
    <div>
      <div ref={box} className="isolate h-72 w-full rounded-xl border border-line" aria-label="ম্যাপ: আপনার অবস্থানে চাপ দিন" />
      <p className="mt-1 text-xs text-muted">ম্যাপে আপনার অবস্থানে চাপ দিন। লাল বিন্দু = হাসপাতাল, চাপ দিলে সেটি বেছে নেওয়া হবে।</p>
    </div>
  );
}
