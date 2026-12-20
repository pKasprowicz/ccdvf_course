// Question-form selection tests. Run: node tools/test-forms.mjs (also works in a browser console).
import { FORMS, chooseForm } from "../public/js/forms.js";

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const assert = {
  equal(a, b, m) { if (a !== b) throw new Error((m || "equal") + `: got ${a}, want ${b}`); },
  deepEqual(a, b, m) { if (!same(a, b)) throw new Error((m || "deepEqual") + `: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); },
  ok(v, m) { if (!v) throw new Error(m || "not ok"); },
};
let n = 0;
const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error("FAIL " + name + ": " + e.message); throw e; } };
const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const seen = (o, runs = 400) => { const r = seeded(7), s = new Set(); for (let i = 0; i < runs; i++) s.add(chooseForm({ ...o, rng: r })); return [...s].sort(); };

t("typing is not a form", () => assert.ok(!FORMS.includes("type")));
t("new and weak items get recognition only", () => {
  for (const box of [0, 1]) assert.deepEqual(seen({ box, hasScenario: true, hasSet: true }), ["pick", "see"]);
});
t("box 2 mixes pick with look-alike picks when the item has a set", () => {
  assert.deepEqual(seen({ box: 2, hasScenario: true, hasSet: true }), ["pick", "tell"]);
  assert.deepEqual(seen({ box: 2, hasScenario: true, hasSet: false }), ["pick", "see"]);
});
t("strong items get scenarios and look-alikes, never plain see", () => {
  assert.deepEqual(seen({ box: 4, hasScenario: true, hasSet: true }), ["pick", "scenario", "tell"]);
});
t("strong items without a scenario fall back to look-alikes", () => {
  assert.deepEqual(seen({ box: 5, hasScenario: false, hasSet: true }), ["pick", "tell"]);
});
t("strong items with neither fall back to recognition", () => {
  assert.deepEqual(seen({ box: 6, hasScenario: false, hasSet: false }), ["pick", "see"]);
});
t("a scenario is never chosen when none exists", () => {
  for (const box of [0, 1, 2, 3, 4, 5, 6]) assert.ok(!seen({ box, hasScenario: false, hasSet: true }).includes("scenario"));
});
t("the last form is not repeated while another is possible", () => {
  for (const last of ["scenario", "tell", "pick"]) assert.ok(!seen({ box: 4, hasScenario: true, hasSet: true, last }).includes(last), last);
  assert.deepEqual(seen({ box: 1, hasScenario: false, hasSet: false, last: "see" }), ["pick"]);
});
t("a single possible form may repeat", () => {
  // box 1 always has two forms, so build a one-form case by excluding via last on a pool of one
  assert.deepEqual(seen({ box: 3, hasScenario: true, hasSet: false, last: "pick" }), ["scenario"]);
  assert.deepEqual(seen({ box: 3, hasScenario: true, hasSet: false, last: "scenario" }), ["pick"]);
});
t("scenarios dominate at high boxes when available", () => {
  const r = seeded(11); let sc = 0;
  for (let i = 0; i < 1000; i++) if (chooseForm({ box: 4, hasScenario: true, hasSet: true, rng: r }) === "scenario") sc++;
  assert.ok(sc > 400, "scenario share " + sc / 10 + "%");
});
console.log(`\n${n} form tests passed.`);
