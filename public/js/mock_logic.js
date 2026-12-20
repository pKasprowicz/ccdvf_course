// Mock exam logic: no DOM, so tools/test-mock.mjs can run it in Node.
// Shape follows the official CCDV-F Exam Guide v1.1: 70 items, 120 minutes, domain weights 17/20/8/10/12/15/8/10.
export const EXAM = { questions: 70, minutes: 120 };

// Units 1-12 carry no domain field; this is the course's hand mapping, also used by the blueprint audit.
export const BASE_DOMAIN = { 1: 5, 2: 2, 3: 2, 4: 2, 5: 5, 6: 6, 7: 8, 8: 5, 9: 1, 10: 8, 11: 3, 12: 7 };

/** Largest-remainder split of `total` across weights ({n, weight}); returns {n: count}. */
export function quotas(weights, total = EXAM.questions) {
  const sum = weights.reduce((a, w) => a + w.weight, 0);
  const rows = weights.map((w) => ({ n: w.n, exact: (total * w.weight) / sum }));
  rows.forEach((r) => (r.k = Math.floor(r.exact)));
  let left = total - rows.reduce((a, r) => a + r.k, 0);
  [...rows].sort((a, b) => b.exact - b.k - (a.exact - a.k) || a.n - b.n).slice(0, left).forEach((r) => r.k++);
  return Object.fromEntries(rows.map((r) => [r.n, r.k]));
}

/** Stable id from the question text, so history survives reordering of the data files. */
export function qid(q) {
  let h = 5381;
  for (let i = 0; i < q.length; i++) h = ((h << 5) + h + q.charCodeAt(i)) | 0;
  return "q" + (h >>> 0).toString(36);
}

/** Every multiple-choice question in the units, tagged with one exam domain. Domain = vote of the skills that
 *  contain the items the question uses (ties go to the unit's own domain); fall back to the unit's domain. */
export function buildPool(UNITS, SKILLS, MOCK = []) {
  const itemDomains = {};
  for (const s of SKILLS) for (const p of s.parts) for (const id of p.items) (itemDomains[id] ||= []).push(s.d);
  const pool = [];
  for (const u of UNITS) {
    const own = u.domain || BASE_DOMAIN[u.n] || null;
    u.guess.concat(u.cases).forEach((c) => {
      const votes = {};
      for (const id of c.uses || []) for (const d of itemDomains[id] || []) votes[d] = (votes[d] || 0) + 1;
      let best = null, bv = 0;
      for (const [d, n] of Object.entries(votes)) if (n > bv || (n === bv && +d === own)) { best = +d; bv = n; }
      pool.push({ id: qid(c.q), unit: u.n, domain: best || own, c });
    });
  }
  for (const c of MOCK) pool.push({ id: qid(c.q), unit: c.u, domain: c.d, c, mockOnly: true });
  return pool;
}

const shuffle = (a, rng) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Draw a mock: per domain, mock-only questions come first (unseen before seen), then course questions the same way, so the course questions are only a fallback while a domain has fewer mock-only ones than its quota. Returns questions in shuffled order with shuffled options. */
export function draw(pool, quota, seen = new Set(), rng = Math.random) {
  const picked = [];
  for (const [d, k] of Object.entries(quota)) {
    const mine = pool.filter((p) => p.domain === +d);
    if (mine.length < k) throw new Error(`domain ${d}: pool has ${mine.length}, needs ${k}`);
    const grp = (mo, sn) => shuffle(mine.filter((p) => !!p.mockOnly === mo && seen.has(p.id) === sn), rng);
    picked.push(...[...grp(true, false), ...grp(true, true), ...grp(false, false), ...grp(false, true)].slice(0, k));
  }
  return shuffle(picked, rng).map((p) => ({ id: p.id, unit: p.unit, domain: p.domain, order: shuffle(p.c.o.map((_, i) => i), rng) }));
}

/** answers: {questionIndex: shownOptionIndex}. `byId` maps id -> original question. Unanswered counts as wrong. */
export function grade(mock, byId, answers) {
  const byDomain = {};
  const missed = [];
  let correct = 0;
  mock.questions.forEach((q, i) => {
    const c = byId[q.id];
    const shown = answers[i];
    const ok = shown !== undefined && q.order[shown] === c.a;
    const row = (byDomain[q.domain] ||= { correct: 0, total: 0 });
    row.total++;
    if (ok) { row.correct++; correct++; } else missed.push({ index: i, id: q.id, unit: q.unit, domain: q.domain, answered: shown !== undefined });
  });
  return { correct, total: mock.questions.length, byDomain, missed, unanswered: mock.questions.filter((_, i) => answers[i] === undefined).length };
}

export const deadline = (mock) => mock.started + mock.minutes * 60000;
export const msLeft = (mock, now) => Math.max(0, deadline(mock) - now);
