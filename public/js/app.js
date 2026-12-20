import { ITEMS, byId } from "./data/items.js";
import { UNITS, unit } from "./data/units.js";
import { SOURCES } from "./data/sources.js";
import { BLUEPRINT } from "./data/blueprint.js";
import { LAB } from "./data/lab.js";
import { SKILLS } from "./data/skills.js";
import { coverage } from "./coverage.js";
import * as S from "./schedule.js";
import { VERSION } from "./version.js";
import { chooseForm } from "./forms.js";
import { mockPage } from "./mock_ui.js";
import * as X from "./sync.js";

/* ---------- helpers ---------- */
const now = () => window.__now ?? Date.now(); // tests can simulate the clock
const app = document.getElementById("app");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const VALID = new Set(ITEMS.map((i) => i.id));
const unitItems = (n) => ITEMS.filter((i) => i.unit === n);
const upTo = (n) => ITEMS.filter((i) => i.unit <= n);
const MAXU = Math.max(...ITEMS.map((i) => i.unit));
const setsOf = {};
for (const u of UNITS) for (const s of u.sets) for (const id of s) (setsOf[id] ||= []).push(s);

/* ---------- storage ---------- */
const KEY = "ccdvf.v1";
const blank = () => ({ items: {}, units: {}, tests: {}, streak: { last: 0, count: 0 }, lab: {} });
let state = (() => { try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return blank(); } })();
const save = () => localStorage.setItem(KEY, JSON.stringify(state));
const U = (n) => (state.units[n] ||= {}); // write access
const Ur = (n) => state.units[n] || {}; // read-only: never creates entries
const touch = () => { state.streak = S.touchStreak(state.streak, now()); save(); };
const box = (id) => state.items[id]?.box || 0;

/* ---------- question builders ---------- */
const MODE = { see: "See \u2192 meaning", pick: "Meaning \u2192 term", scenario: "Use it", tell: "Tell them apart", guess: "Guess first" };
const aidHtml = (it) => `<div class="aid">\ud83d\udca1 ${esc(it.aid)}</div>`;

function distractors(id, pool, n, only, textOf) {
  const t = byId[id];
  const mates = new Set();
  (only ? [only] : setsOf[id] || []).forEach((s) => s.forEach((x) => x !== id && mates.add(x)));
  const rank = (i) => (mates.has(i.id) ? 0 : i.unit === t.unit ? 1 : 2);
  const cand = shuffle(pool.filter((i) => i.id !== id)).sort((a, b) => rank(a) - rank(b));
  const out = [], seen = new Set([textOf(t)]);
  for (const c of cand) { const x = textOf(c); if (!seen.has(x)) { seen.add(x); out.push(c); if (out.length === n) break; } }
  return out;
}

function itemQ(id, mode, maxUnit, only = null) {
  const it = byId[id];
  return {
    key: `${id}:${mode}:${Math.random()}`, ids: [id], mode,
    build() {
      const forward = mode === "see";
      const textOf = (x) => (forward ? x.def : x.term);
      const pool = upTo(maxUnit);
      const ds = distractors(id, pool, 3, only, textOf);
      const opts = shuffle([it, ...ds]);
      return {
        kind: "mcq", mode, prompt: forward ? `<span class="term big">${esc(it.term)}</span><div class="ask">What does it mean?</div>` : `<div class="def">${esc(it.def)}</div><div class="ask">Which term is this?</div>`,
        options: opts.map((o) => textOf(o)), correct: opts.indexOf(it),
        feedback(i) {
          if (opts[i] === it) return `<b>Correct.</b> <span class="term">${esc(it.term)}</span>: ${esc(it.def)}${aidHtml(it)}`;
          const b = opts[i];
          return `<b>Not quite.</b> <span class="term">${esc(it.term)}</span>: ${esc(it.def)}${aidHtml(it)}<div class="chosen">You chose \u201c${esc(textOf(b))}\u201d, which ${forward ? "describes" : "means"}: ${forward ? `<b>${esc(b.term)}</b>` : esc(b.def)}.</div>`;
        },
      };
    },
  };
}
function caseQ(c, mode = "scenario") {
  return {
    key: `case:${c.q}:${Math.random()}`, ids: [], mode,
    build() {
      const idx = shuffle(c.o.map((_, i) => i));
      return {
        kind: "mcq", mode, prompt: `<div class="def">${esc(c.q)}</div>${c.art ? `<pre class="art">${esc(c.art)}</pre>` : ""}`, options: idx.map((i) => c.o[i]), correct: idx.indexOf(c.a),
        feedback: (i) => (i === idx.indexOf(c.a) ? `<b>Correct.</b> ${esc(c.why)}` : `<b>Not quite.</b> ${esc(c.why)}<div class="chosen">You chose \u201c${esc(c.o[idx[i]])}\u201d.</div>`),
      };
    },
  };
}
// Question form by strength (see forms.js). A scenario is a unit case that uses the item, credited to this item only.
const casesFor = (id, maxUnit) => UNITS.filter((u) => u.n <= maxUnit).flatMap((u) => u.cases.filter((c) => (c.uses || []).includes(id)));
const lastForm = {}; // per session in memory only: progress data is unchanged
function formQ(id, maxUnit, boxOverride = null) {
  const sets = setsOf[id] || [], cs = casesFor(id, maxUnit);
  const form = chooseForm({ box: boxOverride ?? box(id), hasScenario: cs.length > 0, hasSet: sets.length > 0, last: lastForm[id] });
  lastForm[id] = form;
  if (form === "scenario") {
    const q = caseQ(cs[Math.floor(Math.random() * cs.length)]);
    q.ids = [id]; q.key = `${id}:scenario:${Math.random()}`;
    return q;
  }
  if (form === "tell") {
    const q = itemQ(id, "pick", maxUnit, sets[Math.floor(Math.random() * sets.length)]);
    q.mode = "tell";
    return q;
  }
  return itemQ(id, form, maxUnit);
}
function spread(list) { // no two questions on the same item back to back
  const out = [];
  let rest = shuffle(list);
  while (rest.length) {
    let i = rest.findIndex((q) => !out.length || !q.ids.some((x) => out[out.length - 1].ids.includes(x)));
    if (i < 0) i = 0;
    out.push(rest.splice(i, 1)[0]);
  }
  return out;
}

/* ---------- session runner (retries, feedback, hints, timer) ---------- */
let TOKEN = 0;
function runSession(cfg) {
  const tok = ++TOKEN, alive = () => tok === TOKEN;
  const queue = cfg.questions.slice();
  const total = queue.length;
  const res = { first: {}, tally: {}, answered: 0, correct: 0, misses: [], missedIds: new Set() };
  let endAt = cfg.seconds ? Date.now() + cfg.seconds * 1000 : 0, clock = null;
  if (endAt) clock = setInterval(() => { if (!alive()) return clearInterval(clock); const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000)); const el = document.getElementById("clock"); if (el) el.textContent = left + " s"; if (!left) finish(); }, 250);
  let finished = false;
  function finish() { if (finished || !alive()) return; finished = true; clearInterval(clock); touch(); cfg.finish(res); }
  function record(q, ok) {
    const first = !q.seen; q.seen = true;
    if (first) {
      res.first[q.key] = ok; res.answered++; if (ok) res.correct++; else { res.misses.push(q); q.ids.forEach((x) => res.missedIds.add(x)); }
      q.ids.forEach((id) => { const t = (res.tally[id] ||= { right: 0, wrong: 0 }); ok ? t.right++ : t.wrong++; });
    }
    cfg.onAnswer?.(q, ok, first, res);
    if (!ok && !cfg.noRetry) {
      let at = Math.min(queue.length, 3);
      if (queue[at - 1] && queue[at - 1].ids.some((x) => q.ids.includes(x))) at++;
      queue.splice(Math.min(at, queue.length), 0, q);
    }
  }
  function next() {
    if (!alive() || finished) return;
    if (!queue.length) { if (cfg.gen) queue.push(cfg.gen(res)); else return finish(); }
    const q = queue.shift(), m = q.build();
    const left = queue.length + 1;
    app.innerHTML = `<div class="hud"><b>${esc(cfg.title)}</b><span>${cfg.gen ? `answered ${res.answered} \u00b7 right first time ${res.correct}` : `${left} to go \u00b7 right first time ${res.correct}/${res.answered}`}</span>${endAt ? `<span id="clock" class="clock"></span>` : ""}<button class="btn small ghost" id="stop">${cfg.gen ? "Finish" : "Quit"}</button></div>
      ${cfg.strip ? `<div class="strip" id="strip">${cfg.strip(res)}</div>` : ""}
      <section class="card q"><div class="tag">${MODE[q.mode] || q.mode}${q.seen ? " \u00b7 second try" : ""}</div><div class="prompt">${m.prompt}</div>
      <div id="ans"></div><div class="fb" id="fb" hidden></div><div class="row"><button class="btn primary" id="cont" hidden>Continue</button></div></section>`;
    document.getElementById("stop").onclick = () => (cfg.gen ? finish() : go("#/"));
    const ans = document.getElementById("ans"), fb = document.getElementById("fb"), cont = document.getElementById("cont");
    let done = false, timer = null;
    const advance = () => { clearTimeout(timer); next(); };
    cont.onclick = advance;
    const settle = (ok, html) => {
      if (done) return; done = true; record(q, ok);
      if (cfg.noFeedback) return setTimeout(() => alive() && advance(), 120);
      fb.hidden = false; fb.className = "fb " + (ok ? "good" : "bad"); fb.innerHTML = html;
      cont.hidden = false; cont.focus();
      if (ok) timer = setTimeout(() => alive() && advance(), cfg.fast ? 700 : 1400); // correct: move on by itself
    };
    if (m.kind === "mcq") {
      ans.innerHTML = m.options.map((o, i) => `<button class="opt" data-i="${i}"><kbd>${i + 1}</kbd><span>${esc(o)}</span></button>`).join("");
      const choose = (i) => {
        if (done) return;
        ans.querySelectorAll(".opt").forEach((b, k) => { b.disabled = true; if (k === m.correct) b.classList.add("right"); else if (k === i) b.classList.add("wrong"); });
        settle(i === m.correct, m.feedback(i));
      };
      ans.querySelectorAll(".opt").forEach((b) => (b.onclick = () => choose(+b.dataset.i)));
      document.onkeydown = (e) => { if (!alive()) return; if (/^[1-4]$/.test(e.key) && !done) choose(+e.key - 1); else if ((e.key === "Enter" || e.key === " ") && done) { e.preventDefault(); advance(); } };
    }
  }
  next();
  return res;
}

/* ---------- routing ---------- */
const go = (h) => { if (location.hash === h) route(); else location.hash = h; };
const STAGES = [["guess", "1 Guess"], ["meet", "2 Meet"], ["practise", "3 Practise"], ["tell", "4 Tell apart"], ["use", "5 Use"], ["check", "6 Checkpoint"], ["play", "7 Play"]];
const STAGES_APP = [["meet", "Intro"], ["use", "Cases"], ["play", "Play"]];

function route() {
  TOKEN++; document.onkeydown = null;
  const [, a, b, c] = location.hash.split("/");
  const due = S.dueIds(state.items, VALID, now()).length;
  const badge = document.getElementById("duebadge"); if (badge) { badge.textContent = due; badge.hidden = !due; }
  document.querySelectorAll("nav a").forEach((l) => l.classList.toggle("on", l.getAttribute("href") === `#/${a || ""}`));
  try {
    if (a === "unit") unitPage(+b, c); else if (a === "review") reviewPage(); else if (a === "tests") testsPage(b); else if (a === "mock") mockPage({ app, esc, now, go }, b); else if (a === "progress") progressPage(); else if (a === "sync") (b ? syncPage(b) : syncHomePage()); else if (a === "blueprint") blueprintPage(); else if (a === "lab") labPage(); else if (a === "method") methodPage(); else if (a === "sources") sourcesPage(); else homePage();
  } catch (e) { app.innerHTML = `<div class="card"><h2>Something broke</h2><pre>${esc(e.stack || e)}</pre></div>`; console.error(e); }
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);

/* ---------- home ---------- */
function homePage() {
  const enrolled = Object.keys(state.items).filter((id) => VALID.has(id));
  const mastered = enrolled.filter((id) => state.items[id].box >= S.MASTERED_BOX).length;
  const due = S.dueIds(state.items, VALID, now()).length;
  const streak = S.currentStreak(state.streak, now());
  const nextU = UNITS.find((u) => !Ur(u.n).done) || UNITS[0];
  app.innerHTML = `
  <section class="hero"><h1>Claude developer foundations</h1>
    <p>A self-study course for experienced engineers who want the technical background before the CCDV-F learning path: the Messages API, tools, caching, agents, MCP, Claude Code and safety. Text first, with questions on almost every screen, because recalling beats re-reading.</p>
    <div class="row"><a class="btn primary" href="#/unit/${nextU.n}/${nextU.guess.length ? "guess" : "meet"}">${Object.keys(state.units).length ? "Continue: unit " + nextU.n : "Start unit 1"}</a><a class="btn" href="#/review">Daily review${due ? ` (${due} due)` : ""}</a><a class="btn ghost" href="#/method">How this course teaches</a></div></section>
  <section class="tiles">
    <div class="tile"><b>${enrolled.length}<small>/${ITEMS.length}</small></b><span>items learned</span></div>
    <div class="tile"><b>${mastered}</b><span>mastered (box 5+)</span></div>
    <div class="tile ${due ? "warn" : ""}"><b>${due}</b><span>reviews due today</span></div>
    <div class="tile"><b>${streak}</b><span>day streak</span></div></section>
  <p class="next">${esc(S.describeNext(S.nextReview(state.items, VALID, now()), now()))}</p>
  <section class="callout"><b>Aligned to the official guide.</b> Units 13 to 29 were added after reading the CCDV-F Exam Guide v1.1 (effective 2026-12-07): 70 questions (60 scored), 120 minutes, pass 720/1000, scenario-based. See the <a href="#/blueprint">blueprint map</a> for what is covered and what is not. The exam rewards applied judgment on traces, configs and error output, so this course teaches the vocabulary and mechanics: also build one small agent yourself, as the guide advises. Every unit lists its sources and whether each page was read in full, summarised, or only listed (see <a href="#/sources">Sources</a>). Figures are dated 2026-12-20.</section>
  <h2>Units</h2><div class="units">${UNITS.map((u) => { const s = Ur(u.n); return `<a class="unit ${s.done ? "done" : ""}" href="#/unit/${u.n}/${u.guess.length ? "guess" : "meet"}"><span class="num">${u.n}</span><span><b>${esc(u.title)}</b><small>${u.application ? "applies everything" : unitItems(u.n).length + " items"} \u00b7 ${u.minutes} min${s.best ? ` \u00b7 checkpoint ${s.best}/10` : ""}${s.practised && !s.done ? " \u00b7 practised" : ""}</small></span><span class="st">${s.done ? "\u2713" : ""}</span></a>`; }).join("")}</div>
  <p class="row"><a class="btn" href="#/lab">Hands-on lab</a><a class="btn" href="#/blueprint">Exam blueprint map</a><a class="btn" href="#/tests">Tests</a><a class="btn" href="#/progress">Progress map</a><a class="btn ghost" href="#/sources">Sources</a></p>`;
}

/* ---------- unit page ---------- */
function unitPage(n, stage) {
  const u = unit(n); if (!u) return homePage();
  const stages = u.application ? STAGES_APP : STAGES.filter(([k]) => (k !== "guess" || u.guess.length) && (k !== "tell" || u.sets.length));
  stage = stage || stages[0][0];
  const head = `<header class="uhead"><a href="#/">\u2190 All units</a><h1>Unit ${n}: ${esc(u.title)}</h1><p class="meta">${u.application ? "No new items" : unitItems(n).length + " new items"} \u00b7 about ${u.minutes} minutes${u.domain ? ` \u00b7 exam domain ${u.domain}` : ""}</p>
    <div class="stages">${stages.map(([k, l]) => `<a href="#/unit/${n}/${k}" class="${k === stage ? "on" : ""}">${l}</a>`).join("")}</div></header>`;
  const nextStage = (k) => { const i = stages.findIndex(([x]) => x === k); return stages[i + 1] ? `#/unit/${n}/${stages[i + 1][0]}` : "#/"; };
  const show = (html) => (app.innerHTML = head + html);
  const mix = (arr) => spread(arr);
  const earlier = ITEMS.filter((i) => i.unit < n);

  if (stage === "guess") {
    const intro = `<section class="card"><h2>Guess first</h2><p>Answer before you have learned the material. Wrong guesses are <b>expected</b>: trying first, even wrongly, makes the lesson stick better. No score is kept.</p><button class="btn primary" id="go">Start guessing</button></section>`;
    show(intro);
    document.getElementById("go").onclick = () => runSession({ title: "Guess first", questions: u.guess.map((c) => caseQ(c, "guess")), noRetry: true, finish: () => show(`<section class="card"><h2>Now see how it really works</h2><p>Whatever you got wrong is now primed: the lesson will explain it.</p><a class="btn primary" href="${nextStage("guess")}">Meet the items</a></section>`) });
  } else if (stage === "meet") {
    const items = unitItems(n);
    show(`<section class="card lesson">${u.lesson}</section>${items.length ? `<h2>The items</h2><div class="cards">${items.map((it) => `<article class="icard"><h3>${esc(it.term)}</h3><p>${esc(it.def)}</p>${aidHtml(it)}</article>`).join("")}</div>` : ""}
      <section class="card srcs"><h3>Sources for this unit</h3><ul>${u.sources.map((k) => `<li><a href="${SOURCES[k].url}" target="_blank" rel="noopener">${esc(SOURCES[k].title)}</a> <span class="pill ${SOURCES[k].status}">${SOURCES[k].status}</span> <small>${SOURCES[k].date}</small></li>`).join("")}</ul></section>
      <p class="row"><a class="btn primary" href="${nextStage("meet")}">${u.application ? "Start the cases" : "Practise these items"}</a></p>`);
  } else if (stage === "practise") {
    const mine = unitItems(n);
    const rec = mine.flatMap((it) => [itemQ(it.id, "see", n), itemQ(it.id, "pick", n)]);
    const old = shuffle(earlier).slice(0, Math.min(6, earlier.length)).map((it) => formQ(it.id, n));
    let qs = [...mix(rec)];
    old.forEach((q) => qs.splice(Math.floor(Math.random() * (qs.length + 1)), 0, q));
    show(`<section class="card"><h2>Practise</h2><p>${qs.length} questions, recognising each item in both directions, mixed with items from earlier units. A miss comes back three or four questions later until you get it right. Finishing adds these items to your daily review.</p><button class="btn primary" id="go">Start</button></section>`);
    document.getElementById("go").onclick = () => runSession({ title: `Unit ${n} practice`, questions: qs, finish: (r) => {
      mine.forEach((it) => S.enrol(state.items, it.id, now())); U(n).practised = true; save();
      show(`<section class="card"><h2>Practice done</h2><p>Right first time: <b>${r.correct}/${r.answered}</b> (${pct(r.correct, r.answered)}%). ${mine.length} items were added to your daily review, due tomorrow.</p><p class="row"><a class="btn primary" href="${nextStage("practise")}">Next stage</a></p></section>`);
    } });
  } else if (stage === "tell") {
    const qs = [];
    u.sets.forEach((set) => set.forEach((id) => qs.push(itemQ(id, "pick", n, set))));
    qs.forEach((q) => (q.mode = "tell"));
    show(`<section class="card"><h2>Tell them apart</h2><p>These terms are easy to confuse. Each question offers only look-alikes, so you must find the feature that differs.</p><button class="btn primary" id="go">Start (${qs.length} questions)</button></section>`);
    document.getElementById("go").onclick = () => runSession({ title: "Tell them apart", questions: spread(qs), finish: (r) => show(`<section class="card"><h2>Done</h2><p>Right first time: <b>${r.correct}/${r.answered}</b>.</p><a class="btn primary" href="${nextStage("tell")}">Next stage</a></section>`) });
  } else if (stage === "use") {
    const qs = u.cases.map((c) => caseQ(c));
    show(`<section class="card"><h2>${u.application ? "Real cases" : "Use them"}</h2><p>${u.application ? "Realistic situations that mix everything so far. Name the cause before you read the options." : "Short situations that use only what you have been taught so far."}</p><button class="btn primary" id="go">Start (${qs.length} questions)</button></section>`);
    document.getElementById("go").onclick = () => runSession({ title: u.application ? "Cases" : "Use them", questions: spread(qs), finish: (r) => { if (u.application) { U(n).done = true; U(n).best = r.correct; save(); } show(`<section class="card"><h2>Done</h2><p>Right first time: <b>${r.correct}/${r.answered}</b>.</p><a class="btn primary" href="${nextStage("use")}">Next stage</a></section>`); } });
  } else if (stage === "check") {
    show(`<section class="card"><h2>Checkpoint</h2><p>Ten questions, no hints worth using: you need <b>9 right first time</b> to complete the unit. No retries here; a miss goes to the report.</p><button class="btn primary" id="go">Start</button></section>`);
    document.getElementById("go").onclick = () => {
      const mine = shuffle(unitItems(n)), old = shuffle(earlier);
      const pick = [...mine.slice(0, 6), ...old.slice(0, 4)];
      while (pick.length < 10) pick.push(mine[pick.length % mine.length]);
      const qs = pick.map((it, i) => formQ(it.id, n, i % 2 === 0 ? 4 : 1));
      runSession({ title: `Unit ${n} checkpoint`, questions: spread(qs), noRetry: true, noFeedback: true, finish: (r) => {
        const pass = r.correct >= 9; if (pass) U(n).done = true; U(n).best = Math.max(U(n).best || 0, r.correct); save();
        show(`<section class="card"><h2>${pass ? "Unit complete \u2713" : "Not yet"}</h2><p>You got <b>${r.correct}/10</b> right first time (need 9). ${pass ? "" : "Review the weak items below, then try again."}</p>${missedList(r)}<p class="row"><a class="btn primary" href="${pass ? nextStage("check") : `#/unit/${n}/meet`}">${pass ? "Next stage" : "Re-read the unit"}</a>${r.missedIds.size ? `<button class="btn" id="addm">Add misses to daily review</button>` : ""}</p></section>`);
        const am = document.getElementById("addm"); if (am) am.onclick = () => { addMisses(r.missedIds); am.textContent = "Added \u2713"; am.disabled = true; };
      } });
    };
  } else {
    show(`<section class="card"><h2>Play</h2><p>An endless game from all units so far. It serves your weakest items most often and shows your strength live. It never changes your review schedule.</p><label class="chk"><input type="checkbox" id="speed"> 60-second speed round (as many as you can)</label><p><button class="btn primary" id="go">Play</button></p></section>`);
    document.getElementById("go").onclick = () => {
      const pool = upTo(u.application ? MAXU : n), speed = document.getElementById("speed").checked;
      const gen = (r) => {
        const w = pool.map((it) => (1 + 4 * (1 - box(it.id) / 6)) * (r.tally[it.id]?.wrong ? 3 : 1) * (r.tally[it.id]?.right && !r.tally[it.id]?.wrong ? 0.4 : 1));
        let x = Math.random() * w.reduce((a, b) => a + b, 0), k = 0; while (k < pool.length - 1 && (x -= w[k]) > 0) k++;
        const it = pool[k]; return formQ(it.id, u.application ? MAXU : n);
      };
      const strip = (r) => pool.map((it) => { const t = r.tally[it.id]; const c = t ? (t.wrong ? "bad" : "good") : "b" + box(it.id); return `<i class="chip ${c}" title="${esc(it.term)}"></i>`; }).join("");
      runSession({ title: speed ? "Speed round" : "Play", questions: [gen({ tally: {} })], gen, strip, seconds: speed ? 60 : 0, fast: speed, noRetry: speed, finish: (r) => show(`<section class="card"><h2>${speed ? "Time!" : "Nice session"}</h2><p>Answered ${r.answered}, right first time <b>${r.correct}</b> (${pct(r.correct, r.answered)}%).</p>${missedList(r)}<p class="row"><a class="btn primary" href="#/unit/${n}/play">Play again</a></p></section>`) });
    };
  }
}
function missedList(r) {
  const ids = [...r.missedIds]; if (!ids.length) return "";
  return `<h3>To revisit</h3><ul class="miss">${ids.map((id) => `<li><b>${esc(byId[id].term)}</b>: ${esc(byId[id].def)} <a href="#/unit/${byId[id].unit}/meet">unit ${byId[id].unit}</a></li>`).join("")}</ul>`;
}
function addMisses(ids) { ids.forEach((id) => S.enrolMissed(state.items, id, now())); save(); }

/* ---------- daily review ---------- */
function reviewPage() {
  const due = S.dueIds(state.items, VALID, now());
  const nr = S.nextReview(state.items, VALID, now());
  const streak = S.currentStreak(state.streak, now());
  const doneToday = !due.length;
  app.innerHTML = `<h1>Daily review</h1><section class="card"><p class="big">${doneToday ? "Nothing due right now." : `<b>${due.length}</b> item${due.length === 1 ? "" : "s"} due today.`}</p><p>${esc(S.describeNext(nr, now()))}</p><p>Streak: <b>${streak}</b> day${streak === 1 ? "" : "s"}.</p>
    <p class="row">${doneToday ? "" : `<button class="btn primary" id="go">Start review (${Math.min(due.length, S.SESSION_CAP)} items)</button>`}<button class="btn" id="extra" ${Object.keys(state.items).length ? "" : "disabled"}>Extra practice (weakest items)</button></p>
    <p class="note">Only due reviews move items between boxes. Extra practice never changes the schedule. A correct answer moves an item up one box (1, 2, 4, 8, 16, 32 days); a miss sends it back to box 1.</p></section>`;
  const go1 = document.getElementById("go"); if (go1) go1.onclick = () => startReviewRound();
  document.getElementById("extra").onclick = () => {
    const ids = Object.keys(state.items).filter((id) => VALID.has(id)).sort((a, b) => state.items[a].box - state.items[b].box || state.items[b].wrong - state.items[a].wrong).slice(0, 15);
    runSession({ title: "Extra practice", questions: spread(ids.map((id) => formQ(id, MAXU))), finish: (r) => (app.innerHTML = `<section class="card"><h2>Extra practice done</h2><p>Right first time: <b>${r.correct}/${r.answered}</b>. Your schedule was not changed.</p><a class="btn primary" href="#/review">Back</a></section>`) });
  };
}
function startReviewRound() {
  const ids = S.dueIds(state.items, VALID, now()).slice(0, S.SESSION_CAP);
  const qs = ids.map((id) => formQ(id, MAXU));
  runSession({
    title: "Daily review", questions: spread(qs),
    onAnswer(q, ok, first) { const id = q.ids[0]; if (first) S.reviewFirst(state.items, id, ok, now()); else S.reviewRetry(state.items, id, ok, now()); save(); },
    finish(r) {
      const left = S.dueIds(state.items, VALID, now()).length, nr = S.nextReview(state.items, VALID, now());
      app.innerHTML = `<section class="card"><h2>${left ? "Round done" : "Review done for today \u2713"}</h2><p>Right first time: <b>${r.correct}/${r.answered}</b> (${pct(r.correct, r.answered)}%).</p>${left ? `<p><b>${left}</b> still due today.</p>` : ""}<p>${esc(S.describeNext(nr, now()))}</p><p>Streak: <b>${S.currentStreak(state.streak, now())}</b> day(s).</p>${missedList(r)}<p class="row">${left ? `<button class="btn primary" id="more">Continue review</button>` : ""}<a class="btn" href="#/">Home</a></p></section>`;
      const m = document.getElementById("more"); if (m) m.onclick = startReviewRound;
    },
  });
}

/* ---------- tests ---------- */
const TESTS = [{ id: "A", title: "Level A: units 1-4 (API fundamentals)", units: [1, 4], n: 20 }, { id: "B", title: "Level B: units 5-8 (models, prompting, tools, caching)", units: [5, 8], n: 20 }, { id: "C", title: "Level C: units 9-12 (agents, MCP, Claude Code, safety)", units: [9, 12], n: 20 }, { id: "D", title: "Level D: units 13-16 (integration, context, evals, agents)", units: [13, 16], n: 20 }, { id: "E", title: "Level E: units 17-19 (tools, credentials, Claude Code)", units: [17, 19], n: 20 }, { id: "F", title: "Level F: units 20-29 (grounding, platforms, Claude Code, metrics, Agent SDK, agent defence, agent design, testing and debugging, long-work prompting and cost levers)", units: [20, 29], n: 20 }, { id: "FINAL", title: "Final exam: everything, 40 questions", units: [1, MAXU], n: 40 }];
function testsPage(id) {
  const t = TESTS.find((x) => x.id === id);
  if (t) return startTest(t);
  app.innerHTML = `<h1>Tests</h1><p>Tests hold no lessons. They mix recognition, look-alike choices and short scenarios across units, give no feedback while you answer, and end in a per-item report that sends you back to the right unit.</p><div class="units">${TESTS.map((t) => { const r = state.tests[t.id]; return `<a class="unit" href="#/tests/${t.id}"><span class="num">${t.id === "FINAL" ? "\u2605" : t.id}</span><span><b>${esc(t.title)}</b><small>${r ? `last: ${r.score}/${r.total} on ${new Date(r.date).toLocaleDateString("en-GB")}` : "not taken"}</small></span></a>`; }).join("")}</div>`;
}
function startTest(t) {
  const items = ITEMS.filter((i) => i.unit >= t.units[0] && i.unit <= t.units[1]);
  const cases = UNITS.filter((u) => u.n >= t.units[0] && u.n <= t.units[1] || (t.id === "FINAL" && u.application)).flatMap((u) => u.cases.map((c) => ({ c, n: u.n })));
  const nCase = Math.round(t.n * 0.3), nItem = t.n - nCase;
  const picked = shuffle(items).slice(0, nItem);
  while (picked.length < nItem) picked.push(shuffle(items)[0]);
  const qs = [...picked.map((it, i) => formQ(it.id, t.units[1], i % 2 === 0 ? 2 : 1)), ...shuffle(cases).slice(0, nCase).map(({ c, n }) => Object.assign(caseQ(c), { unitN: n, text: c.q }))];
  runSession({ title: t.title.split(":")[0], questions: spread(qs), noRetry: true, noFeedback: true, finish(r) {
    const total = r.answered, caseMiss = r.misses.filter((q) => q.unitN);
    state.tests[t.id] = { date: now(), score: r.correct, total, missed: [...r.missedIds] }; save();
    const rows = Object.entries(r.tally).map(([id, v]) => `<a class="chip2 ${v.wrong ? "bad" : "good"}" href="#/unit/${byId[id].unit}/meet" title="${esc(byId[id].def)}">${esc(byId[id].term)}</a>`).join("");
    app.innerHTML = `<section class="card"><h2>${esc(t.title)}</h2><p class="big">${r.correct}/${total} right first time (${pct(r.correct, total)}%)</p><h3>Per item</h3><div class="chips2">${rows}</div>${missedList(r)}${caseMiss.length ? `<h3>Scenarios missed</h3><ul class="miss">${caseMiss.map((q) => `<li>${esc(q.text)} <a href="#/unit/${q.unitN}/use">unit ${q.unitN}</a></li>`).join("")}</ul>` : ""}<p class="row">${r.missedIds.size ? `<button class="btn primary" id="addm">Add all ${r.missedIds.size} misses to daily review</button>` : ""}<a class="btn" href="#/tests">All tests</a></p></section>`;
    const am = document.getElementById("addm"); if (am) am.onclick = () => { addMisses(r.missedIds); am.textContent = "Added \u2713"; am.disabled = true; };
  } });
}

/* ---------- receiving a transfer ---------- */
let pending = null; // a decoded transfer waiting for the learner to confirm
async function syncPage(code) {
  const readMock = () => { try { return { current: null, last: null, history: [], ...JSON.parse(localStorage.getItem(X.MOCK_KEY)) }; } catch { return { current: null, last: null, history: [] }; } };
  if (code && code !== "review") {
    app.innerHTML = `<div class="card"><h2>Reading the link\u2026</h2></div>`;
    try { pending = await X.decode(code); } catch { pending = null; app.innerHTML = `<div class="card"><h2>That link could not be read</h2><p>It may have been cut short by a messaging app. Make a new link, or use Save as file on the other device.</p><p class="row"><a class="btn" href="#/sync">Back to Sync</a></p></div>`; return; }
    history.replaceState(null, "", location.pathname + location.search + "#/sync/review");
  }
  if (!pending) { app.innerHTML = `<div class="card"><h2>Nothing to import</h2><p class="row"><a class="btn" href="#/sync">Back to Sync</a></p></div>`; return; }
  const inc = pending, sum = X.summarise(state, readMock(), inc);
  app.innerHTML = `<div class="card"><h2>Merge progress from another device?</h2><p>This copy has <b>${sum.items}</b> items with progress (${sum.newer} newer or new here), <b>${sum.tests}</b> tests and <b>${sum.mocks}</b> mock attempts (${sum.newMocks} new here). Merging keeps the more recently reviewed copy of each item and adds what is missing. Nothing on this device is overwritten by older data. Only merge a link that you made yourself.</p><p class="row"><button class="btn primary" id="ok">Merge</button><a class="btn ghost" href="#/sync" id="no">Cancel</a></p></div>`;
  document.getElementById("no").onclick = () => { pending = null; };
  document.getElementById("ok").onclick = () => { const r = X.applyImport(state, readMock(), inc); state = { ...blank(), ...r.progress }; save(); localStorage.setItem(X.MOCK_KEY, JSON.stringify(r.mock)); pending = null; app.innerHTML = `<div class="card"><h2>Merged</h2><p>${sum.newer} items updated or added, ${sum.newMocks} mock attempts added.</p><p class="row"><a class="btn primary" href="#/progress">See progress</a><a class="btn" href="#/review">Start a review</a></p></div>`; const due = S.dueIds(state.items, VALID, now()).length; const badge = document.getElementById("duebadge"); if (badge) { badge.textContent = due; badge.hidden = !due; } };
}

/* ---------- progress ---------- */
const NAMES = ["new", "box 1", "box 2", "box 3", "box 4", "box 5", "box 6"];
function progressPage() {
  app.innerHTML = `<h1>Progress map</h1><p>Every item, coloured by strength: <i class="chip b0"></i> not started <i class="chip b1"></i> box 1 <i class="chip b2"></i> 2 <i class="chip b3"></i> 3 <i class="chip b4"></i> 4 <i class="chip b5"></i> 5 <i class="chip b6"></i> 6. Hover for the memory aid and next due date.</p>
  ${UNITS.filter((u) => !u.application).map((u) => `<h3>Unit ${u.n}: ${esc(u.title)}</h3><div class="map">${unitItems(u.n).map((it) => { const st = state.items[it.id]; return `<a class="mapitem b${st ? st.box : 0}" href="#/unit/${u.n}/meet" title="${esc(it.aid)} \u2014 ${st ? "due " + new Date(st.due).toLocaleDateString("en-GB") : "not started"}">${esc(it.term)}<small>${st ? NAMES[st.box] : "new"}</small></a>`; }).join("")}</div>`).join("")}
  <section class="card"><h2>Using another device?</h2><p>Move your progress with a link on the <a href="#/sync">Sync</a> tab. Nothing leaves your browser unless you send the link yourself.</p></section>`;
}

/* ---------- sync tab ---------- */
function syncHomePage() {
  const readMock = () => { try { return { current: null, last: null, history: [], ...JSON.parse(localStorage.getItem(X.MOCK_KEY)) }; } catch { return { current: null, last: null, history: [] }; } };
  app.innerHTML = `<h1>Sync progress</h1><section class="card"><h2>Move progress to another device</h2><p>Progress lives only in this browser. Make a link, send it to yourself (message, mail, a note), and open it on the other device. That device shows what it would add and asks before it merges. The data sits after the # of the link, so no server receives it. It carries your item progress, tests, lab ticks and mock attempts. When both devices have an item, the more recently reviewed copy wins; nothing is overwritten.</p><p class="row"><button class="btn primary" id="mklink">Copy link</button><button class="btn" id="mkfile">Save as file</button></p><p class="note" id="linkinfo"></p><h3>Receive</h3><p>Open a link from the other device, or paste a link or code here, or choose a saved file.</p><textarea id="imp" rows="3" placeholder="Paste a link or code here"></textarea><p class="row"><button class="btn primary" id="merge">Check and merge</button><input type="file" id="impfile" accept=".json,.txt,application/json" aria-label="Choose a progress file"><button class="btn ghost" id="reset">Erase progress here</button></p><p id="msg" class="note" role="status"></p></section>`;
  const msg = (t) => { document.getElementById("msg").textContent = t; };
  const build = async () => X.encode(X.pack(state, readMock()));
  document.getElementById("mklink").onclick = async () => { try { const code = await build(), link = X.makeLink(location.origin + location.pathname, code); document.getElementById("linkinfo").textContent = `Link of ${link.length} characters${link.length > 6000 ? ". Long: some messaging apps cut long links, so use Save as file if it fails there." : "."}`; try { await navigator.clipboard.writeText(link); msg("Link copied. Open it on the other device."); } catch { document.getElementById("imp").value = link; msg("Could not use the clipboard. The link is in the box below: select it, copy it and open it on the other device."); } } catch { msg("Could not make a link in this browser."); } };
  document.getElementById("mkfile").onclick = async () => { try { const code = await build(), url = URL.createObjectURL(new Blob([code], { type: "text/plain" })), a = document.createElement("a"); a.href = url; a.download = "ccdvf-progress-" + new Date(now()).toISOString().slice(0, 10) + ".txt"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000); msg("File saved. Choose it on the other device."); } catch { msg("Could not save a file here."); } };
  const toSync = async (text) => { try { const inc = await X.decode(text); pending = inc; go("#/sync/review"); } catch { msg("That could not be read as a progress link, code or file."); } };
  document.getElementById("merge").onclick = () => toSync(document.getElementById("imp").value);
  document.getElementById("impfile").onchange = (e) => { const f = e.target.files[0]; if (f) f.text().then(toSync); };
  document.getElementById("reset").onclick = () => { if (confirm("Erase all progress in this browser?")) { state = blank(); save(); route(); } };
}


/* ---------- lab ---------- */
function labPage() {
  const L = (state.lab ||= {});
  const doneN = LAB.steps.filter((s) => L[s.id]).length;
  app.innerHTML = `<h1>${esc(LAB.title)}</h1><p>${esc(LAB.intro)}</p>
  <p class="meta">About ${LAB.minutes} minutes \u00b7 <b id="labcount">${doneN}/${LAB.steps.length}</b> steps done \u00b7 not graded: you tick a step when its check passes on your machine.</p>
  ${LAB.steps.map((s) => `<section class="card"><h2>${esc(s.title)}</h2><p class="meta">Exam domains: ${s.domains.join(", ")}</p><p>${esc(s.goal)}</p>
  <pre><code>${esc(s.code)}</code></pre><p><b>Done when:</b> ${esc(s.done)}</p>
  <details><summary><b>Answer first, then open:</b> ${esc(s.q)}</summary><p>${esc(s.a)}</p></details>
  <label class="row"><input type="checkbox" data-step="${s.id}" ${L[s.id] ? "checked" : ""}> I ran it and the check passed</label></section>`).join("")}
  <section class="card"><h2>Before you call it shipped</h2><ul>${LAB.finish.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></section>`;
  app.querySelectorAll("input[data-step]").forEach((el) => el.addEventListener("change", () => {
    L[el.dataset.step] = el.checked; save();
    document.getElementById("labcount").textContent = `${LAB.steps.filter((s) => L[s.id]).length}/${LAB.steps.length}`;
  }));
}

/* ---------- blueprint ---------- */
function coverageHtml() {
  const cov = coverage(SKILLS, ITEMS, UNITS);
  const all = cov.flatMap((s) => s.parts.map((p) => ({ ...p, skill: s.skill, d: s.d })));
  const n = (st) => all.filter((p) => p.status === st).length;
  const label = { ok: "covered", thin: "thin: 1 scenario", untested: "taught, no scenario", gap: "not taught" };
  const row = (p) => `<tr><td>D${p.d} ${esc(p.skill)}<br><small>${esc(p.label)}</small></td><td>${esc(label[p.status] || p.status)}</td><td>${p.items.length}</td><td>${p.cases}</td><td>${p.units.map((u) => `<a href="#/unit/${u}/meet">${u}</a>`).join(", ") || "-"}${p.gap ? `<br><small>${esc(p.gap)}</small>` : ""}</td></tr>`;
  const weak = all.filter((p) => p.status !== "ok");
  return `<section class="card"><h2>Skill-by-skill coverage</h2><p>The guide names ${cov.length} skills; split into the parts its descriptions list, that is ${all.length} parts. <b>${n("ok")}</b> are taught and tested by two or more scenario questions, <b>${n("thin")}</b> by one, <b>${n("untested")}</b> are taught but no scenario question uses them, and <b>${n("gap")}</b> are not taught. Scenario questions are the "Use them" cases and the Real-cases unit; recall and tell-apart drills are not counted here.</p>
  <h3>Parts to treat with care</h3><table class="t wide"><tr><th>Skill and part</th><th>Status</th><th>Items</th><th>Scenarios</th><th>Units</th></tr>${weak.map(row).join("")}</table>
  <details><summary>All ${all.length} parts</summary><table class="t wide"><tr><th>Skill and part</th><th>Status</th><th>Items</th><th>Scenarios</th><th>Units</th></tr>${all.map(row).join("")}</table></details></section>`;
}

function blueprintPage() {
  const done = (n) => !!Ur(n).done;
  app.innerHTML = `<h1>Exam blueprint map</h1><p>Source: Claude Certified Developer \u2013 Foundations Exam Guide v1.1, effective 2026-12-07 (<a href="${SOURCES.examguide.url}" target="_blank" rel="noopener">certification page</a>). 70 items (60 scored, 10 unscored), 120 minutes, scaled pass mark 720 of 1000, scenario-based multiple choice. Weights are approximate shares of scored items.</p>
  <table class="t wide"><tr><th>Domain</th><th>Weight</th><th>Skills measured</th><th>Units</th><th>Honest gap</th></tr>${BLUEPRINT.map((d) => `<tr><td><b>${d.n}. ${esc(d.title)}</b></td><td>${d.weight}%</td><td>${esc(d.skills)}</td><td>${d.units.map((n) => `<a href="#/unit/${n}/meet">${n}${done(n) ? " \u2713" : ""}</a>`).join(", ")}</td><td>${esc(d.gap)}</td></tr>`).join("")}</table>
  ${coverageHtml()}
  <section class="card"><h2>What the guide says to do</h2><ul><li>Self-assess against each objective in the blueprint.</li><li>Read the official docs for the Messages API, Claude Agent SDK, Managed Agents, Claude Code and MCP.</li><li>Build and ship at least one tool-using agent (<a href="#/lab">the hands-on lab</a> walks you through one) or workflow with custom tools or an MCP server, structured outputs, prompt caching, an evaluation against a golden set and deterministic guardrails.</li><li>Practise the sample questions in section 7 of the guide.</li></ul><p class="note">Exam content is confidential: this course contains no exam questions; all scenarios here are original.</p></section>`;
}

/* ---------- method + sources ---------- */
function methodPage() {
  app.innerHTML = `<h1>How this course teaches</h1><p>Effortful practice feels less productive than re-reading, even when it works better. The difficulty here is intended.</p>
  <table class="t wide"><tr><th>Technique</th><th>What the research says</th><th>How the course uses it</th></tr>
  <tr><td>Retrieval practice</td><td>Testing beats re-studying on delayed tests (2 days, 1 week), though re-studying wins after 5 minutes (Roediger &amp; Karpicke 2006)</td><td>Almost every screen is a question; teaching text is short</td></tr>
  <tr><td>Spacing</td><td>Spaced practice beats massed, and the best gap grows with how long you need to remember (Cepeda et al. 2006)</td><td>Leitner boxes: 1, 2, 4, 8, 16, 32 days; a separate daily review</td></tr>
  <tr><td>Successive relearning</td><td>Recall to a criterion, then relearn at widely spaced intervals (Rawson &amp; Dunlosky 2011)</td><td>A miss returns in the same session and again later</td></tr>
  <tr><td>Interleaving</td><td>Shuffled practice beat blocked practice on a later test (Rohrer &amp; Taylor 2007)</td><td>Earlier items mixed into every practice; tell-apart drills</td></tr>
  <tr><td>Pretesting</td><td>Unsuccessful retrieval attempts before study improved later test performance (Richland et al. 2009)</td><td>Each unit opens with a guess-first quiz</td></tr>
  <tr><td>Desirable difficulty</td><td>Conditions that make practice feel harder, such as spacing, testing, interleaving and varied practice, can improve long-term retention: Bjork called them “desirable difficulties” (Bjork 1994)</td><td>Recognition for weak items; look-alike choices and scenarios for strong ones</td></tr>
  <tr><td>Feedback</td><td>Feedback helps or hurts depending on its type and how it is given (Hattie &amp; Timperley 2007)</td><td>Answer, memory aid, and what your wrong choice actually was</td></tr>
  <tr><td>Cognitive load</td><td>Problem solving can use up the capacity needed to learn, so keep the load low (Sweller 1988)</td><td>5 to 11 new items per unit; only taught items in exercises</td></tr>
  <tr><td>Sleep</td><td>Memory consolidates during sleep (Walker &amp; Stickgold 2004)</td><td>One unit a day; review next morning before new material</td></tr></table>
  <section class="card"><h2>How to study</h2><ol><li>One unit per day: guess, meet, practise, tell apart, use, checkpoint (15 to 30 minutes).</li><li>Next morning, do the daily review first, then the next unit.</li><li>Use Play and the tests after a few units, not before.</li></ol><p class="note">The 1, 2, 4, 8, 16, 32-day intervals are this course's own design choice, not a figure from a paper. Claims in the middle column were checked against abstracts (Crossref) or machine summaries (Semantic Scholar), not full texts; the Bjork (1994) chapter is paywalled and was not read: the term and examples above come from the Bjork lab's own web page (secondary). Choosing recognition for weak items and look-alike choices and scenarios for strong ones is this course's design, not a claim from that chapter. Typing a term from its definition was dropped in 1.3.0: the exam asks you to choose between options in a situation, and a typed miss cannot tell a typo from a gap.</p><p class="note">Learning styles are left out on purpose: matching teaching to a preferred style has no good evidence of benefit (Pashler et al. 2008).</p></section>
  <section class="card"><h2>References</h2><p class="note">All 11 entries were checked against Crossref on 2026-12-20 (authors, title, journal, volume, pages, year, DOI). Only bibliographic details were checked: the claims drawn from each paper were not re-read.</p><ul class="refs"><li>Bjork (1994). Memory and metamemory considerations in the training of human beings. In <i>Metacognition</i> (MIT Press), pp. 185-206. doi:10.7551/mitpress/4561.003.0011</li><li>Cepeda et al. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. <i>Psychological Bulletin</i> 132(3), 354-380. doi:10.1037/0033-2909.132.3.354</li><li>Dunlosky, Rawson, Marsh, Nathan &amp; Willingham (2013). Improving students' learning with effective learning techniques: Promising directions from cognitive and educational psychology. <i>Psychological Science in the Public Interest</i> 14(1), 4-58. doi:10.1177/1529100612453266 (verified 2026-12-20 against Crossref, OpenAlex and Semantic Scholar; the abstract rates practice testing and distributed practice high; elaborative interrogation, self-explanation and interleaved practice moderate; summarization, highlighting, keyword mnemonic, imagery and rereading low. The full text was not accessible.)</li><li>Hattie &amp; Timperley (2007). The power of feedback. <i>Review of Educational Research</i> 77(1), 81-112. doi:10.3102/003465430298487</li><li>Pashler et al. (2008). Learning styles: Concepts and evidence. <i>Psychological Science in the Public Interest</i> 9(3), 105-119. doi:10.1111/j.1539-6053.2009.01038.x</li><li>Rawson &amp; Dunlosky (2011). Optimizing schedules of retrieval practice for durable and efficient learning: How much is enough? <i>J. Exp. Psychology: General</i> 140(3), 283-302. doi:10.1037/a0023956</li><li>Richland, Kornell &amp; Kao (2009). The pretesting effect: Do unsuccessful retrieval attempts enhance learning? <i>J. Exp. Psychology: Applied</i> 15(3), 243-257. doi:10.1037/a0016496</li><li>Roediger &amp; Karpicke (2006). Test-enhanced learning. <i>Psychological Science</i> 17(3), 249-255. doi:10.1111/j.1467-9280.2006.01693.x</li><li>Rohrer &amp; Taylor (2007). The shuffling of mathematics problems improves learning. <i>Instructional Science</i> 35(6), 481-498. doi:10.1007/s11251-007-9015-8</li><li>Sweller (1988). Cognitive load during problem solving: Effects on learning. <i>Cognitive Science</i> 12(2), 257-285. doi:10.1207/s15516709cog1202_4</li><li>Walker &amp; Stickgold (2004). Sleep-dependent learning and memory consolidation. <i>Neuron</i> 44(1), 121-133. doi:10.1016/j.neuron.2004.08.031</li></ul></section>`;
}
function sourcesPage() {
  const used = {}; UNITS.forEach((u) => u.sources.forEach((k) => (used[k] ||= []).push(u.n)));
  app.innerHTML = `<h1>Sources</h1><p>Every fact in the course is drawn from these pages. <b>read</b>: the relevant page was read on the date shown. <b>summary</b>: read through a delegated summary, so details may be missing. <b>unread</b>: cited from the documentation index or from the author's earlier knowledge and <i>not</i> re-read: verify before relying on it. Facts that change (models, prices, defaults, spec revisions) are dated in the units.</p>
  <table class="t wide"><tr><th>Source</th><th>Status</th><th>Date</th><th>Units</th></tr>${Object.entries(SOURCES).filter(([k]) => used[k]).map(([k, s]) => `<tr><td><a href="${s.url}" target="_blank" rel="noopener">${esc(s.title)}</a></td><td><span class="pill ${s.status}">${s.status}</span></td><td>${s.date}</td><td>${used[k].join(", ")}</td></tr>`).join("")}</table>`;
}

document.querySelector("footer")?.insertAdjacentHTML("beforeend", ` <span class="ver">Course version ${VERSION}, <a href="https://github.com/pKasprowicz/ccdvf_course/blob/main/CHANGELOG.md" target="_blank" rel="noopener">changelog</a>.</span>`);
route();
