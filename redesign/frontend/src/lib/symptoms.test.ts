import assert from "node:assert/strict";
import { test } from "node:test";
import { applyChips, applyYesNo, type Extraction } from "./symptoms.ts";

test("chips: selecting adds, deselecting a present symptom marks it denied", () => {
  const ext: Extraction = { bleeding: true, fever: null, symptoms: ["bleeding", "কোমরে ব্যথা"] };
  const next = applyChips(ext, new Set(["fever"]));
  assert.equal(next.bleeding, false);
  assert.equal(next.fever, true);
  assert.equal(next.user_confirmed, true);
  assert.deepEqual(next.symptoms, ["fever", "কোমরে ব্যথা"]);
  assert.equal(ext.bleeding, true, "input is not mutated");
});

test("yes/no: 'জানি না' records the answer but keeps the symptom as it was", () => {
  const ext: Extraction = { bleeding: true };
  const unsure = applyYesNo(ext, "bleeding", null);
  assert.equal(unsure.bleeding, true);
  assert.equal(unsure.follow_up_answers?.bleeding, null);
  assert.equal(unsure.user_confirmed, undefined);

  const no = applyYesNo(ext, "bleeding", false);
  assert.equal(no.bleeding, false);
  assert.deepEqual(no.symptoms, []);
});
