/** The mother's location and distances for "nearest hospital". */

export type Point = { lat: number; lng: number };
export type PickedPoint = Point & { source: "gps" | "map" };

/** The phone's GPS position, or a Bangla message saying why not. */
export function currentPosition(): Promise<Point> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("এই ব্রাউজারে লোকেশন পাওয়া যায় না। ম্যাপ থেকে অবস্থান বেছে নিন।"));
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) =>
        reject(
          new Error(
            err.code === err.PERMISSION_DENIED
              ? "লোকেশনের অনুমতি দেওয়া হয়নি। ম্যাপ থেকে আপনার অবস্থান বেছে নিন।"
              : "লোকেশন পাওয়া যায়নি। ম্যাপ থেকে আপনার অবস্থান বেছে নিন।",
          ),
        ),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  });
}

/** Straight-line distance in km (haversine). Road distance is longer. */
export function distanceKm(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** The n places closest to `from`, nearest first, each with its distance. */
export function nearest<T extends Point>(places: T[], from: Point, n: number): (T & { km: number })[] {
  return places
    .map((p) => ({ ...p, km: distanceKm(from, p) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, n);
}

/** "২.৪ কিমি" */
export const kmText = (km: number) => `${km.toLocaleString("bn-BD", { maximumFractionDigits: km < 10 ? 1 : 0 })} কিমি`;
