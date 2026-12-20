// Tests for moving progress between devices (public/js/sync.js). Run: node tools/test-sync.mjs
import * as X from "../public/js/sync.js";
import { mergeProgress } from "../public/js/schedule.js";

const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);
const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b)); // key order does not matter
// Tiny assert shim so this file runs in Node and in a browser console alike.
const assert = {
  equal(a, b, m) { if (a !== b) throw new Error((m || "equal") + `: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); },
  deepEqual(a, b, m) { if (!same(a, b)) throw new Error((m || "deepEqual") + `: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); },
  ok(v, m) { if (!v) throw new Error(m || "not ok"); },
  match(s, re, m) { if (!re.test(s)) throw new Error((m || "match") + `: ${s} !~ ${re}`); },
  async rejects(fn, m) { let threw = false; try { await fn(); } catch { threw = true; } if (!threw) throw new Error("should reject: " + (m || "")); },
};
let n = 0, failed = 0;
const t = (name, fn) => Promise.resolve().then(fn).then(() => { n++; console.log("ok  " + name); }, (e) => { console.error("FAIL " + name + "\n" + (e.stack || e)); failed++; if (typeof process !== "undefined") process.exitCode = 1; });

const day = 86400000, T0 = 1767225600000;
const item = (box, last) => ({ box, due: last + day, last, right: 2, wrong: 1, missed: false });
const progress = () => ({ items: { a: item(3, T0), b: item(1, T0 + day) }, units: { 1: { done: true, practised: true, best: 90 } }, tests: { 1: { date: T0, score: 5, total: 6, missed: ["a"] } }, streak: { last: T0, count: 4 }, lab: { setup: true } });
const rec = (at) => ({ at, usedMs: 1000, correct: 40, total: 70, byDomain: { 1: { correct: 5, total: 8 } }, unanswered: 0, qids: ["q1", "q2"] });

await t("a code round-trips progress and mock history", async () => {
  const code = await X.encode(X.pack(progress(), { history: [rec(5), rec(9)] }));
  const back = await X.decode(code);
  assert.deepEqual(back.progress.items, progress().items);
  assert.deepEqual(back.progress.units, progress().units);
  assert.deepEqual(back.progress.tests, progress().tests);
  assert.deepEqual(back.progress.lab, { setup: true });
  assert.deepEqual(back.progress.streak, { last: T0, count: 4 });
  assert.equal(back.history.length, 2);
});
await t("a link round-trips and is plain URL-safe text", async () => {
  const code = await X.encode(X.pack(progress(), { history: [] }));
  assert.match(code, /^[A-Za-z0-9_.-]+$/);
  const link = X.makeLink("https://x.example/course/index.html#/progress", code);
  assert.ok(link.startsWith("https://x.example/course/index.html#/sync/"));
  assert.equal(link.split("#").length, 2);
  assert.deepEqual((await X.decode(link)).progress.items, progress().items);
});
await t("compression keeps a realistic code small", async () => {
  const items = {}; for (let i = 0; i < 253; i++) items["item-" + i] = item(1 + (i % 6), T0 + i * 1000);
  const h = []; for (let i = 0; i < 6; i++) h.push({ ...rec(i + 1), qids: Array.from({ length: 70 }, (_, k) => "q" + (i * 70 + k)) });
  const code = await X.encode(X.pack({ ...progress(), items }, { history: h }));
  assert.ok(code.length < 12000, "code length " + code.length);
});
await t("the older CCDVF1 code still imports (progress only)", async () => {
  const old = "CCDVF1:" + btoa(unescape(encodeURIComponent(JSON.stringify(progress()))));
  const back = await X.decode(old);
  assert.deepEqual(back.progress.items, progress().items); assert.deepEqual(back.history, []);
});
await t("garbage, truncated and wrong-format input is rejected", async () => {
  for (const bad of ["", "hello", "2.@@@", "3.abcd", "2." + "A".repeat(20)]) await assert.rejects(() => X.decode(bad), bad.slice(0, 12));
  const code = await X.encode(X.pack(progress(), { history: [] }));
  await assert.rejects(() => X.decode(code.slice(0, code.length - 12)), "truncated");
  await assert.rejects(() => X.decode("1." + btoa(JSON.stringify({ v: 99, p: {} }))), "unknown version");
});
await t("a hostile payload is cleaned: no prototype keys, no code, bounded", () => {
  const evil = JSON.parse('{"v":1,"p":{"items":{"__proto__":{"box":1,"due":1},"ok":{"box":2,"due":5,"last":4,"x":{"y":"<img src=x onerror=1>"}},"bad":{"box":"a","due":1},"neg":{"box":-3,"due":1}},"units":{"1":{"done":true,"fn":null}},"tests":{},"streak":{"last":"no","count":1},"lab":{"a":true},"extra":{"z":1}},"m":{"history":[{"at":1,"correct":1,"total":2,"qids":["a"]},{"at":"x"},5]}}');
  const r = X.sanitize(evil);
  assert.deepEqual(Object.keys(r.progress.items), ["ok"]);
  assert.equal(Object.getPrototypeOf(r.progress.items), Object.prototype); assert.equal({}.box, undefined);
  assert.equal(r.progress.extra, undefined);
  assert.deepEqual(r.progress.streak, { last: 0, count: 0 });
  assert.equal(r.history.length, 1);
});
await t("clean limits depth, string length and array length", () => {
  const deep = { a: { b: { c: { d: { e: { f: { g: 1 } } } } } } };
  assert.equal(JSON.stringify(X.clean(deep)).includes('"g"'), false);
  assert.equal(X.clean("x".repeat(500)).length, 200);
  assert.equal(X.clean(Array.from({ length: 5000 }, (_, i) => i)).length, 2000);
});
await t("import merges: newer review wins and nothing is lost", async () => {
  const local = { items: { a: item(5, T0 + 3 * day), c: item(2, T0) }, units: {}, tests: {}, streak: { last: 0, count: 0 }, lab: {} };
  const inc = await X.decode(await X.encode(X.pack(progress(), { history: [] })));
  const r = X.applyImport(local, { current: null, last: null, history: [] }, inc);
  assert.equal(r.progress.items.a.box, 5, "local copy of a is newer and stays");
  assert.equal(r.progress.items.b.box, 1, "b arrives");
  assert.equal(r.progress.items.c.box, 2, "local-only c stays");
  assert.equal(r.progress.lab.setup, true);
});
await t("importing twice changes nothing (idempotent)", async () => {
  const inc = await X.decode(await X.encode(X.pack(progress(), { history: [rec(5)] })));
  const first = X.applyImport({ items: {}, units: {}, tests: {}, streak: { last: 0, count: 0 }, lab: {} }, { history: [] }, inc);
  const second = X.applyImport(first.progress, first.mock, inc);
  assert.deepEqual(second.progress, first.progress); assert.deepEqual(second.mock, first.mock);
});
await t("merge order does not matter", async () => {
  const a = progress(), b = { ...progress(), items: { a: item(5, T0 + 2 * day), z: item(4, T0) } };
  assert.deepEqual(mergeProgress(a, b), mergeProgress(b, a));
});
await t("mock history merges by start time and keeps the local unfinished attempt", () => {
  const store = { current: { started: 1 }, last: { x: 1 }, history: [rec(10), rec(30)] };
  const m = X.mergeMock(store, [rec(20), rec(30)]);
  assert.deepEqual(m.history.map((r) => r.at), [10, 20, 30]);
  assert.deepEqual(m.current, { started: 1 }); assert.deepEqual(m.last, { x: 1 });
});
await t("the summary counts what would be added", async () => {
  const inc = await X.decode(await X.encode(X.pack(progress(), { history: [rec(5), rec(9)] })));
  const s = X.summarise({ items: { a: item(3, T0 + day) } }, { history: [rec(5)] }, inc);
  assert.deepEqual(s, { items: 2, newer: 1, tests: 1, mocks: 2, newMocks: 1 });
});

if (failed) throw new Error(failed + " sync tests failed");
console.log(`\n${n} sync tests passed.`);
