// Scheduling tests on a simulated clock. Run in several time zones: see package.json "test" script.
import * as S from "../public/js/schedule.js";
// Tiny assert shim so this file runs in Node and in a browser console alike.
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const assert = {
  equal(a, b, m) { if (a !== b) throw new Error((m || "equal") + `: got ${a}, want ${b}`); },
  deepEqual(a, b, m) { if (!same(a, b)) throw new Error((m || "deepEqual") + `: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); },
  match(a, re, m) { if (!re.test(a)) throw new Error((m || "match") + `: ${a} !~ ${re}`); },
};
const TZ = typeof process !== "undefined" ? process.env.TZ : Intl.DateTimeFormat().resolvedOptions().timeZone;

const at = (y, m, d, h = 0, mi = 0) => new Date(y, m - 1, d, h, mi).getTime();
const V = (...ids) => new Set(ids);
let n = 0;
const t = (name, fn) => { fn(); n++; console.log("ok  " + name); };

t("learned in the afternoon, due next morning at 07:00", () => {
  const items = {}; S.enrol(items, "a", at(2026, 12, 14, 15, 0));
  assert.equal(S.dueIds(items, V("a"), at(2026, 12, 14, 23, 59)).length, 0, "not due the same evening");
  assert.equal(S.dueIds(items, V("a"), at(2026, 12, 15, 7, 0)).length, 1, "due next morning, before the 15:00 learning time");
});
t("learned just before midnight is due from the next local midnight", () => {
  const items = {}; S.enrol(items, "a", at(2026, 12, 14, 23, 59));
  assert.equal(S.dueIds(items, V("a"), at(2026, 12, 15, 0, 1)).length, 1);
  assert.equal(S.dueIds(items, V("a"), at(2026, 12, 14, 23, 59)).length, 0);
});
t("a correct due review climbs one box with growing intervals", () => {
  const now = at(2026, 12, 10, 9);
  for (let box = 1; box < 6; box++) {
    const items = { a: { box, due: at(2026, 12, 10), last: 0, right: 0, wrong: 0, missed: false } };
    S.reviewFirst(items, "a", true, now);
    assert.equal(items.a.box, box + 1);
    assert.equal(items.a.due, S.addDays(now, S.INTERVALS[box]));
  }
});
t("box is capped at 6 and keeps the 32-day interval", () => {
  const items = { a: { box: 6, due: at(2026, 12, 1), last: 0, right: 0, wrong: 0, missed: false } };
  S.reviewFirst(items, "a", true, at(2026, 12, 1, 8));
  assert.equal(items.a.box, 6);
  assert.equal(items.a.due, S.addDays(at(2026, 12, 1), 32));
});
t("a miss goes to box 1, due today; a correct retry sets due tomorrow without promotion", () => {
  const items = { a: { box: 4, due: at(2026, 12, 1), last: 0, right: 0, wrong: 0, missed: false } };
  const now = at(2026, 12, 1, 9);
  S.reviewFirst(items, "a", false, now);
  assert.equal(items.a.box, 1); assert.equal(S.isDue(items.a, now), true);
  S.reviewRetry(items, "a", true, now + 60000);
  assert.equal(items.a.box, 1, "retry must not promote");
  assert.equal(items.a.due, S.addDays(now, 1));
});
t("a wrong retry keeps the item due today", () => {
  const items = { a: { box: 3, due: at(2026, 12, 1), last: 0, right: 0, wrong: 0, missed: false } };
  const now = at(2026, 12, 1, 9);
  S.reviewFirst(items, "a", false, now); S.reviewRetry(items, "a", false, now + 1000);
  assert.equal(S.isDue(items.a, now), true);
});
t("a backlog over the session cap still counts every due item; rounds drain it", () => {
  const items = {}, ids = [];
  for (let i = 0; i < 95; i++) { ids.push("i" + i); S.enrol(items, "i" + i, at(2026, 11, 1)); }
  const valid = new Set(ids), now = at(2026, 12, 15, 8);
  assert.equal(S.dueIds(items, valid, now).length, 95);
  let rounds = 0;
  while (S.dueIds(items, valid, now).length) { const r = S.dueIds(items, valid, now).slice(0, S.SESSION_CAP); r.forEach((id) => S.reviewFirst(items, id, true, now)); rounds++; }
  assert.equal(rounds, 3); // 40 + 40 + 15
});
t("items missing from course data are never counted as due", () => {
  const items = {}; S.enrol(items, "gone", at(2026, 11, 1)); S.enrol(items, "here", at(2026, 11, 1));
  assert.deepEqual(S.dueIds(items, V("here"), at(2026, 12, 15)), ["here"]);
  assert.equal(S.nextReview(items, V("here"), at(2026, 12, 15)), null);
});
t("next review line: tomorrow vs a later day, with counts", () => {
  const items = {}; const now = at(2026, 12, 15, 9);
  items.a = { box: 2, due: S.addDays(now, 1), last: 0 }; items.b = { box: 3, due: S.addDays(now, 1), last: 0 }; items.c = { box: 3, due: S.addDays(now, 3), last: 0 };
  let nr = S.nextReview(items, V("a", "b", "c"), now);
  assert.equal(S.describeNext(nr, now), "Next review: tomorrow, 2 items.");
  delete items.a; delete items.b; nr = S.nextReview(items, V("c"), now);
  assert.match(S.describeNext(nr, now), /\(in 3 days\), 1 item\.$/);
});
t("daylight-saving changes: due dates stay on local midnight (Europe/Warsaw 2026-03-29 and 2026-10-25)", () => {
  const spring = at(2026, 3, 28, 15), autumn = at(2026, 10, 24, 15);
  for (const start of [spring, autumn]) {
    const items = {}; S.enrol(items, "a", start);
    const due = new Date(items.a.due);
    assert.equal(due.getHours(), 0); assert.equal(due.getMinutes(), 0);
    assert.equal(S.dueIds(items, V("a"), S.addDays(start, 1) + 60000).length, 1);
    const later = S.addDays(start, 4); assert.equal(new Date(later).getHours(), 0);
  }
});
t("streak counts consecutive calendar days and resets after a gap", () => {
  let s = { last: 0, count: 0 };
  s = S.touchStreak(s, at(2026, 12, 14, 9)); s = S.touchStreak(s, at(2026, 12, 14, 22)); assert.equal(s.count, 1);
  s = S.touchStreak(s, at(2026, 12, 15, 8)); assert.equal(s.count, 2);
  assert.equal(S.currentStreak(s, at(2026, 12, 16, 8)), 2, "yesterday counts until today ends");
  assert.equal(S.currentStreak(s, at(2026, 12, 18, 8)), 0);
  s = S.touchStreak(s, at(2026, 12, 18, 8)); assert.equal(s.count, 1);
});
t("merge: the more recently reviewed copy of an item wins", () => {
  const a = { items: { x: { box: 3, last: 100 }, y: { box: 1, last: 5 } }, units: { 1: { done: true, best: 9 } }, tests: {}, streak: { last: 1, count: 1 } };
  const b = { items: { x: { box: 2, last: 200 } }, units: { 1: { best: 10 } }, tests: {}, streak: { last: 3, count: 4 } };
  const m = S.mergeProgress(a, b);
  assert.equal(m.items.x.box, 2); assert.equal(m.items.y.box, 1); assert.equal(m.units[1].done, true); assert.equal(m.units[1].best, 10); assert.equal(m.streak.count, 4);
});
t("merge: lab ticks from either copy survive", () => {
  const m = S.mergeProgress({ items: {}, units: {}, tests: {}, lab: { setup: true } }, { items: {}, units: {}, tests: {}, lab: { tools: true, guard: false } });
  assert.deepEqual(m.lab, { setup: true, tools: true });
  assert.deepEqual(S.mergeProgress({}, {}).lab, {});
});
t("enrolment never resets an existing item; missed items join due today", () => {
  const items = {}; S.enrol(items, "a", at(2026, 12, 1)); items.a.box = 4;
  assert.equal(S.enrol(items, "a", at(2026, 12, 2)), false); assert.equal(items.a.box, 4);
  S.enrolMissed(items, "b", at(2026, 12, 5, 14)); assert.equal(S.isDue(items.b, at(2026, 12, 5, 14)), true);
});
console.log(`\n${n} schedule tests passed (TZ=${TZ || "system"}).`);
