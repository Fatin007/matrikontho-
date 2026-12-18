// Run: npm test. Same cases as backend/tests/test_api.py.
import assert from "node:assert/strict";
import { test } from "node:test";
import { loginEmail, normalizePhone } from "./loginEmail.ts";

test("normalizePhone", () => {
  assert.equal(normalizePhone("+880 1712-345678"), "01712345678");
  assert.equal(normalizePhone("০১৭১২৩৪৫৬৭৮"), "01712345678");
  assert.equal(normalizePhone("12345"), null);
});

test("loginEmail matches the backend", () => {
  assert.equal(loginEmail("mother", "+8801712345678"), "mother.01712345678@users.matrikontho.local");
  assert.equal(loginEmail("health_worker", " Demo "), "hw.demo@users.matrikontho.local");
  assert.equal(loginEmail("admin", "০১৮১২৩৪৫৬৭৮"), "admin.01812345678@users.matrikontho.local");
});
