/** Distances for "nearest hospital". The mother's location stays in the browser. */

export type Point = { lat: number; lng: number };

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
