// Leitner scheduling on LOCAL CALENDAR DAYS. Pure functions: no DOM, so tools/test-schedule.mjs can run them with a simulated clock.
export const INTERVALS = [1, 2, 4, 8, 16, 32]; // days until next review, per box 1..6
export const SESSION_CAP = 40;
export const MASTERED_BOX = 5;

export function dayStart(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
// Calendar-day arithmetic that survives daylight-saving changes (never adds 24 h blindly).
export function addDays(ts, n) {
  const d = new Date(ts);
  d.setDate(d.getDate() + n);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
export const isDue = (st, now) => dayStart(st.due) <= dayStart(now);

/** Enrol an item when the learner practises it: box 1, due from tomorrow's local midnight. Never resets an existing item. */
export function enrol(items, id, now) {
  if (items[id]) return false;
  items[id] = { box: 1, due: addDays(now, 1), last: now, right: 0, wrong: 0, missed: false };
  return true;
}
/** Enrol after a miss elsewhere (test, quiz): joins the deck due today; an enrolled item is left alone. */
export function enrolMissed(items, id, now) {
  if (items[id]) return false;
  items[id] = { box: 1, due: dayStart(now), last: now, right: 0, wrong: 0, missed: true };
  return true;
}
/** First attempt of a DUE review. Correct: up one box. Wrong: box 1, due again today. */
export function reviewFirst(items, id, correct, now) {
  const st = items[id];
  if (!st) return;
  st.last = now;
  if (correct) {
    st.right++;
    st.box = Math.min(6, st.box + 1);
    st.due = addDays(now, INTERVALS[st.box - 1]);
    st.missed = false;
  } else {
    st.wrong++;
    st.box = 1;
    st.due = dayStart(now);
    st.missed = true;
  }
}
/** In-session retry after a miss. A correct retry sets the item due tomorrow WITHOUT promoting it. */
export function reviewRetry(items, id, correct, now) {
  const st = items[id];
  if (!st || !correct || !st.missed) return;
  st.due = addDays(now, 1);
  st.missed = false;
  st.last = now;
}
/** Only items the review can turn into a question (present in course data) count as due, everywhere. */
export function dueIds(items, validIds, now) {
  return Object.keys(items)
    .filter((id) => validIds.has(id) && isDue(items[id], now))
    .sort((a, b) => items[a].due - items[b].due);
}
export function nextReview(items, validIds, now) {
  const today = dayStart(now);
  const future = Object.keys(items).filter((id) => validIds.has(id) && dayStart(items[id].due) > today);
  if (!future.length) return null;
  const day = Math.min(...future.map((id) => dayStart(items[id].due)));
  const count = future.filter((id) => dayStart(items[id].due) === day).length;
  const days = Math.round((day - today) / 86400000);
  return { day, count, days };
}
export function describeNext(nr, now) {
  if (!nr) return "No later review is scheduled yet: finish a unit's practice to add items.";
  const n = `${nr.count} item${nr.count === 1 ? "" : "s"}`;
  if (nr.days === 1) return `Next review: tomorrow, ${n}.`;
  const label = new Date(nr.day).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
  return `Next review: ${label} (in ${nr.days} days), ${n}.`;
}
/** Streak = consecutive calendar days with any review or practice. */
export function touchStreak(streak, now) {
  const today = dayStart(now);
  if (streak.last === today) return streak;
  const yesterday = addDays(today, -1);
  const count = streak.last === yesterday ? streak.count + 1 : 1;
  return { last: today, count };
}
export function currentStreak(streak, now) {
  const today = dayStart(now);
  return streak.last === today || streak.last === addDays(today, -1) ? streak.count : 0;
}
/** Merge two progress copies: the more recently reviewed copy of an item wins. */
export function mergeProgress(a, b) {
  const out = { items: {}, units: {}, tests: {}, streak: { last: 0, count: 0 } };
  for (const id of new Set([...Object.keys(a.items || {}), ...Object.keys(b.items || {})])) {
    const x = a.items?.[id], y = b.items?.[id];
    out.items[id] = !x ? y : !y ? x : (y.last || 0) > (x.last || 0) ? y : x;
  }
  for (const n of new Set([...Object.keys(a.units || {}), ...Object.keys(b.units || {})])) {
    const x = a.units?.[n] || {}, y = b.units?.[n] || {};
    out.units[n] = { ...x, ...y, done: !!(x.done || y.done), practised: !!(x.practised || y.practised), best: Math.max(x.best || 0, y.best || 0) };
  }
  for (const k of new Set([...Object.keys(a.tests || {}), ...Object.keys(b.tests || {})])) {
    const x = a.tests?.[k], y = b.tests?.[k];
    out.tests[k] = !x ? y : !y ? x : (y.date || 0) > (x.date || 0) ? y : x;
  }
  const sa = a.streak || { last: 0, count: 0 }, sb = b.streak || { last: 0, count: 0 };
  out.streak = sb.last > sa.last ? sb : sa;
  // Lab steps: a step ticked on either device stays ticked.
  out.lab = {};
  for (const k of new Set([...Object.keys(a.lab || {}), ...Object.keys(b.lab || {})])) if (a.lab?.[k] || b.lab?.[k]) out.lab[k] = true;
  return out;
}
