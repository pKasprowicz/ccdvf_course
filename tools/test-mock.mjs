// Mock exam logic tests. Run: node tools/test-mock.mjs (also works in a browser console).
import { EXAM, quotas, qid, buildPool, draw, grade, msLeft, deadline } from "../public/js/mock_logic.js";
import { UNITS } from "../public/js/data/units.js";
import { SKILLS } from "../public/js/data/skills.js";
import { MOCK } from "../public/js/data/mock_pool.js";
import { BLUEPRINT } from "../public/js/data/blueprint.js";

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const assert = {
  equal(a, b, m) { if (a !== b) throw new Error((m || "equal") + `: got ${a}, want ${b}`); },
  deepEqual(a, b, m) { if (!same(a, b)) throw new Error((m || "deepEqual") + `: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); },
  ok(v, m) { if (!v) throw new Error(m || "not ok"); },
};
let n = 0;
const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error("FAIL " + name + ": " + e.message); throw e; } };

// seeded generator so draws are repeatable
const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const pool = buildPool(UNITS, SKILLS, MOCK);
const byId = Object.fromEntries(pool.map((p) => [p.id, p.c]));

t("exam shape matches the guide: 70 questions, 120 minutes", () => {
  assert.equal(EXAM.questions, 70); assert.equal(EXAM.minutes, 120);
});
t("weights in the blueprint sum to 100", () => assert.equal(BLUEPRINT.reduce((a, b) => a + b.weight, 0), 100));
t("quotas follow the domain weights and sum to 70", () => {
  const q = quotas(BLUEPRINT);
  assert.deepEqual(q, { 1: 12, 2: 14, 3: 6, 4: 7, 5: 8, 6: 10, 7: 6, 8: 7 });
  assert.equal(Object.values(q).reduce((a, b) => a + b, 0), 70);
});
t("quotas for other totals still sum to the total", () => {
  for (const total of [1, 7, 20, 59, 70, 100]) assert.equal(Object.values(quotas(BLUEPRINT, total)).reduce((a, b) => a + b, 0), total, "total " + total);
});
t("question ids are unique", () => assert.equal(new Set(pool.map((p) => p.id)).size, pool.length, "duplicate question text"));
t("qid is stable", () => assert.equal(qid("abc"), qid("abc")));
t("every question has a domain from 1 to 8", () => pool.forEach((p) => assert.ok(p.domain >= 1 && p.domain <= 8, p.id + " domain " + p.domain)));
t("each domain has at least 1.5x its quota in the pool", () => {
  const q = quotas(BLUEPRINT);
  for (const [d, k] of Object.entries(q)) assert.ok(pool.filter((p) => p.domain === +d).length >= 1.5 * k, `domain ${d} pool too small for variety`);
});
t("mock-only questions alone cover twice the quota in every domain", () => {
  const q = quotas(BLUEPRINT);
  for (const [d, k] of Object.entries(q)) assert.ok(MOCK.filter((c) => c.d === +d).length >= 2 * k, `domain ${d} has fewer mock-only questions than twice its quota`);
});
t("mock-only questions are valid: domain, answer index, unique text, not in the units", () => {
  const unitQs = new Set(UNITS.flatMap((u) => [...u.guess, ...u.cases]).map((c) => c.q));
  for (const c of MOCK) {
    assert.ok(c.d >= 1 && c.d <= 8, "domain " + c.q.slice(0, 30));
    assert.ok(c.a >= 0 && c.a < c.o.length && c.o.length === 4, "answer index " + c.q.slice(0, 30));
    assert.ok(!unitQs.has(c.q), "duplicates a unit question: " + c.q.slice(0, 30));
    assert.ok(c.why && c.u >= 1 && c.u <= 29, "why/unit " + c.q.slice(0, 30));
  }
});
t("a draw uses mock-only questions before any course question", () => {
  const q = quotas(BLUEPRINT), m = draw(pool, q, new Set(), seeded(9));
  for (const [d, k] of Object.entries(q)) {
    const have = pool.filter((p) => p.domain === +d && p.mockOnly).length;
    const got = m.filter((x) => x.domain === +d && pool.find((p) => p.id === x.id).mockOnly).length;
    assert.equal(got, Math.min(k, have), "domain " + d);
  }
});
t("a draw has 70 distinct questions in the exact domain split", () => {
  const m = draw(pool, quotas(BLUEPRINT), new Set(), seeded(1));
  assert.equal(m.length, 70); assert.equal(new Set(m.map((x) => x.id)).size, 70);
  const got = {}; m.forEach((x) => (got[x.domain] = (got[x.domain] || 0) + 1));
  assert.deepEqual(got, quotas(BLUEPRINT));
});
t("options are permuted, not dropped", () => {
  const m = draw(pool, quotas(BLUEPRINT), new Set(), seeded(2));
  m.forEach((x) => assert.deepEqual([...x.order].sort(), byId[x.id].o.map((_, i) => i)));
});
t("a draw prefers questions not seen before", () => {
  const first = draw(pool, quotas(BLUEPRINT), new Set(), seeded(3));
  const seen = new Set(first.map((x) => x.id));
  const second = draw(pool, quotas(BLUEPRINT), seen, seeded(4));
  const reused = second.filter((x) => seen.has(x.id)).length;
  const q = quotas(BLUEPRINT);
  // within a source group (mock-only, then course) a question repeats only when its unseen ones run out
  let forced = 0;
  for (const [d, k] of Object.entries(q)) {
    const mo = pool.filter((p) => p.domain === +d && p.mockOnly), co = pool.filter((p) => p.domain === +d && !p.mockOnly);
    const moUnseen = mo.filter((p) => !seen.has(p.id)).length, coUnseen = co.filter((p) => !seen.has(p.id)).length;
    const fromMo = Math.min(k, mo.length), fromCo = k - fromMo;
    forced += Math.max(0, fromMo - moUnseen) + Math.max(0, fromCo - coUnseen);
  }
  assert.equal(reused, forced);
});
t("a draw fails loudly when a domain pool is too small", () => {
  let threw = false;
  try { draw(pool.filter((p) => p.domain !== 3), quotas(BLUEPRINT), new Set(), seeded(5)); } catch { threw = true; }
  assert.ok(threw);
});
const mockFor = (seed) => ({ started: 1000, minutes: 120, questions: draw(pool, quotas(BLUEPRINT), new Set(), seeded(seed)) });
const correctAnswers = (m) => Object.fromEntries(m.questions.map((q, i) => [i, q.order.indexOf(byId[q.id].a)]));
t("perfect answers score 70 with every domain full", () => {
  const m = mockFor(6), g = grade(m, byId, correctAnswers(m));
  assert.equal(g.correct, 70); assert.equal(g.missed.length, 0); assert.equal(g.unanswered, 0);
  for (const r of Object.values(g.byDomain)) assert.equal(r.correct, r.total);
});
t("no answers score 0 and count as unanswered", () => {
  const m = mockFor(7), g = grade(m, byId, {});
  assert.equal(g.correct, 0); assert.equal(g.unanswered, 70); assert.equal(g.missed.length, 70);
});
t("one wrong answer is attributed to its domain", () => {
  const m = mockFor(8), ans = correctAnswers(m);
  ans[5] = (ans[5] + 1) % m.questions[5].order.length; // a different option than the correct one
  const g = grade(m, byId, ans), d = m.questions[5].domain;
  assert.equal(g.correct, 69); assert.equal(g.byDomain[d].correct, g.byDomain[d].total - 1);
  assert.deepEqual(g.missed.map((x) => x.index), [5]); assert.equal(g.missed[0].answered, true);
});
t("the clock runs out at exactly 120 minutes", () => {
  const m = { started: 5000, minutes: 120 };
  assert.equal(deadline(m), 5000 + 7200000); assert.equal(msLeft(m, 5000), 7200000);
  assert.equal(msLeft(m, 5000 + 7200000), 0); assert.equal(msLeft(m, 5000 + 8000000), 0);
});
console.log(`\n${n} mock tests passed.`);
