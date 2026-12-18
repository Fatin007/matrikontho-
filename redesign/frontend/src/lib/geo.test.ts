// Run: npm test.
import assert from "node:assert/strict";
import { test } from "node:test";
import { distanceKm, nearest } from "./geo.ts";

const dhakaMedical = { lat: 23.7257, lng: 90.3976 };
const ctgMedical = { lat: 22.3594, lng: 91.8302 };

test("distanceKm", () => {
  assert.equal(distanceKm(dhakaMedical, dhakaMedical), 0);
  const km = distanceKm(dhakaMedical, ctgMedical); // about 213 km in a straight line
  assert.ok(km > 205 && km < 220, String(km));
});

test("nearest sorts by distance and keeps n", () => {
  const places = [
    { id: "ctg", ...ctgMedical },
    { id: "dmc", ...dhakaMedical },
    { id: "far", lat: 26, lng: 88.5 },
  ];
  const got = nearest(places, { lat: 23.7, lng: 90.4 }, 2);
  assert.deepEqual(got.map((p) => p.id), ["dmc", "ctg"]);
  assert.ok(got[0].km < 5);
});
