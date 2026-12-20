// Mock exam page: 70 questions, 120 minutes, weighted by the exam domains. Stored apart from course progress
// (localStorage key ccdvf.mock.v1) so it never touches the saved-progress format.
import { UNITS } from "./data/units.js";
import { MOCK } from "./data/mock_pool.js";
import { SKILLS } from "./data/skills.js";
import { BLUEPRINT } from "./data/blueprint.js";
import { EXAM, quotas, buildPool, draw, grade, deadline, msLeft } from "./mock_logic.js";

const KEY = "ccdvf.mock.v1";
const load = () => { try { return { current: null, last: null, history: [], ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { current: null, last: null, history: [] }; } };
const persist = (s) => localStorage.setItem(KEY, JSON.stringify(s));
const domainTitle = (d) => BLUEPRINT.find((b) => b.n === d)?.title || "Domain " + d;
const clock = (ms) => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}`; };
const mins = (ms) => Math.round(ms / 60000) + " min";

let pool = null, byId = null;
const ensurePool = () => { if (!pool) { pool = buildPool(UNITS, SKILLS, MOCK); byId = Object.fromEntries(pool.map((p) => [p.id, p.c])); } };

export function mockPage(ctx, sub) {
  const { app, esc, now, go } = ctx;
  ensurePool();
  const store = load();
  let timer = null;
  const stop = () => { clearInterval(timer); timer = null; document.onkeydown = null; };

  function submit() {
    stop();
    const m = store.current, g = grade(m, byId, m.answers), ended = Math.min(now(), deadline(m));
    const rec = { at: m.started, usedMs: ended - m.started, correct: g.correct, total: g.total, byDomain: g.byDomain, unanswered: g.unanswered, qids: m.questions.map((q) => q.id) };
    store.history.push(rec); store.last = { mock: m, grade: g, rec }; store.current = null; persist(store);
    go("#/mock/results");
  }

  /* ---------- start ---------- */
  function startPage() {
    const q = quotas(BLUEPRINT);
    const hist = store.history.slice().reverse();
    app.innerHTML = `<h1>Mock exam</h1>
    <section class="card"><p>A practice run shaped like the real CCDV-F exam: <b>${EXAM.questions} multiple-choice scenario questions in ${EXAM.minutes} minutes</b>, with the number of questions per domain matching the exam weights (Exam Guide v1.1). There is no feedback until you submit. You can skip, flag and go back, and the clock keeps running if you close the tab.</p>
    <table class="t"><tr><th>Domain</th><th>Weight</th><th>Questions</th></tr>${BLUEPRINT.map((b) => `<tr><td>${b.n}. ${esc(b.title)}</td><td>${b.weight}%</td><td>${q[b.n]}</td></tr>`).join("")}</table>
    <div class="row"><button class="btn primary" id="mstart">Start the mock exam</button></div>
    <p class="note">Drawn from ${pool.length} questions, preferring ones you have not met in an earlier mock. ${pool.filter((p) => p.mockOnly).length} of them were written for the mock only and never appear in practice; where a domain has too few of those, course questions fill in, and you may remember them. Treat the score as an upper bound while the mock-only set is still growing, and take the mock after a few days of spaced review. The real exam's pass mark is 720 on a 1000-point scale and the guide does not say how raw answers map to it, so this page reports percent correct, not a pass or fail.</p></section>
    ${hist.length ? `<section class="card"><h2>Earlier attempts</h2><table class="t"><tr><th>Date</th><th>Score</th><th>Time used</th><th>Weakest domain</th></tr>${hist.map((h) => { const w = weakest(h.byDomain); return `<tr><td>${new Date(h.at).toLocaleDateString()}</td><td>${h.correct}/${h.total} (${Math.round((100 * h.correct) / h.total)}%)</td><td>${mins(h.usedMs)}</td><td>${esc(domainTitle(w.d))} (${w.pct}%)</td></tr>`; }).join("")}</table>${store.last ? `<p><a href="#/mock/results">Review the last attempt</a></p>` : ""}</section>` : ""}`;
    document.getElementById("mstart").onclick = () => {
      const seen = new Set(store.history.flatMap((h) => h.qids));
      store.current = { started: now(), minutes: EXAM.minutes, questions: draw(pool, q, seen), answers: {}, flags: {}, pos: 0 };
      persist(store); examPage();
    };
  }

  const weakest = (byDomain) => Object.entries(byDomain).map(([d, r]) => ({ d: +d, pct: Math.round((100 * r.correct) / r.total) })).sort((a, b) => a.pct - b.pct || a.d - b.d)[0];

  /* ---------- exam ---------- */
  function startTimer() {
    clearInterval(timer);
    timer = setInterval(() => {
      const el = document.getElementById("mclock");
      if (!el || !store.current) return stop();
      const left = msLeft(store.current, now());
      el.textContent = clock(left); el.classList.toggle("warn", left < 10 * 60000);
      if (!left) submit();
    }, 1000);
  }
  const palette = (m, here) => `<div class="pal">${m.questions.map((_, i) => `<button class="${[m.answers[i] !== undefined ? "ans" : "", m.flags[i] ? "flag" : "", i === here ? "cur" : ""].join(" ")}" data-i="${i}" title="Question ${i + 1}">${i + 1}</button>`).join("")}</div>
    <p class="note"><span class="sw ans"></span> answered <span class="sw flag"></span> flagged <span class="sw cur"></span> current</p>`;
  function hookPalette(m) { document.querySelectorAll(".pal button").forEach((b) => (b.onclick = () => { m.pos = +b.dataset.i; persist(store); examPage(); })); }

  function examPage() {
    const m = store.current;
    if (!m) return startPage();
    if (!msLeft(m, now())) return submit();
    const i = m.pos, q = m.questions[i], c = byId[q.id];
    app.innerHTML = `<div class="hud"><b>Mock exam</b><span>Question ${i + 1} of ${m.questions.length}</span><span id="mclock" class="clock">${clock(msLeft(m, now()))}</span><button class="btn small ghost" id="mflag">${m.flags[i] ? "Unflag" : "Flag"} <kbd>f</kbd></button><button class="btn small" id="mrev">Review and submit</button></div>
    <section class="card q"><div class="prompt"><div class="def">${esc(c.q)}</div>${c.art ? `<pre class="art">${esc(c.art)}</pre>` : ""}</div>
    <div id="mopts">${q.order.map((oi, k) => `<button class="opt ${m.answers[i] === k ? "sel" : ""}" data-k="${k}"><kbd>${k + 1}</kbd><span>${esc(c.o[oi])}</span></button>`).join("")}</div>
    <div class="row"><button class="btn" id="mprev" ${i ? "" : "disabled"}>Previous</button><button class="btn primary" id="mnext" ${i < m.questions.length - 1 ? "" : "disabled"}>Next</button><button class="btn ghost small" id="mclear" ${m.answers[i] === undefined ? "disabled" : ""}>Clear answer</button></div></section>
    ${palette(m, i)}`;
    const pick = (k) => { if (k >= q.order.length) return; m.answers[i] = k; persist(store); examPage(); };
    const move = (d) => { const j = i + d; if (j < 0 || j >= m.questions.length) return; m.pos = j; persist(store); examPage(); };
    document.querySelectorAll("#mopts .opt").forEach((b) => (b.onclick = () => pick(+b.dataset.k)));
    document.getElementById("mprev").onclick = () => move(-1);
    document.getElementById("mnext").onclick = () => move(1);
    document.getElementById("mclear").onclick = () => { delete m.answers[i]; persist(store); examPage(); };
    const flag = () => { m.flags[i] = !m.flags[i]; if (!m.flags[i]) delete m.flags[i]; persist(store); examPage(); };
    document.getElementById("mflag").onclick = flag;
    document.getElementById("mrev").onclick = reviewPage;
    hookPalette(m);
    document.onkeydown = (e) => {
      if (e.target.tagName === "INPUT" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[1-9]$/.test(e.key)) pick(+e.key - 1); else if (e.key === "ArrowRight") move(1); else if (e.key === "ArrowLeft") move(-1); else if (e.key === "f" || e.key === "F") flag();
    };
    startTimer();
  }

  function reviewPage() {
    const m = store.current;
    const answered = Object.keys(m.answers).length, flagged = Object.keys(m.flags).length;
    app.innerHTML = `<div class="hud"><b>Mock exam: review</b><span id="mclock" class="clock">${clock(msLeft(m, now()))}</span></div>
    <section class="card"><h2>Before you submit</h2><p>${answered} of ${m.questions.length} answered${answered < m.questions.length ? `, <b>${m.questions.length - answered} unanswered</b> (they count as wrong)` : ""}${flagged ? `; ${flagged} flagged` : ""}. Click a number to go back to that question.</p>
    ${palette(m, -1)}
    <div class="row"><button class="btn" id="mback">Back to questions</button><button class="btn primary" id="msubmit">Submit and see results</button></div>
    <p class="note">Submitting ends the attempt. You cannot change answers afterwards.</p></section>`;
    document.getElementById("mback").onclick = examPage;
    document.getElementById("msubmit").onclick = submit;
    hookPalette(m);
    startTimer();
  }

  /* ---------- results ---------- */
  function resultsPage() {
    const L = store.last;
    if (!L) return startPage();
    const { mock, grade: g, rec } = L;
    const pct = Math.round((100 * g.correct) / g.total);
    const rows = Object.entries(g.byDomain).map(([d, r]) => ({ d: +d, ...r, pct: Math.round((100 * r.correct) / r.total) })).sort((a, b) => a.d - b.d);
    const w = weakest(g.byDomain);
    const missed = g.missed.map((x) => {
      const q = mock.questions[x.index], c = byId[x.id];
      if (!c) return "";
      const shown = mock.answers[x.index];
      return `<li><b>Question ${x.index + 1}</b> <span class="note">(${esc(domainTitle(q.domain))})</span><div class="def">${esc(c.q)}</div>${c.art ? `<pre class="art">${esc(c.art)}</pre>` : ""}
      <div class="note">${shown === undefined ? "Not answered." : `You chose: \u201c${esc(c.o[q.order[shown]])}\u201d`}</div><div><b>Correct:</b> ${esc(c.o[c.a])}</div><div class="note">${esc(c.why)} <a href="#/unit/${q.unit}/meet">Unit ${q.unit}</a></div></li>`;
    }).join("");
    app.innerHTML = `<h1>Mock exam results</h1>
    <section class="card"><p class="big">${g.correct} of ${g.total} correct (${pct}%)</p><p>Time used: ${mins(rec.usedMs)} of ${EXAM.minutes}.${g.unanswered ? ` ${g.unanswered} unanswered.` : ""}</p>
    <table class="t"><tr><th>Domain</th><th>Correct</th><th></th></tr>${rows.map((r) => `<tr><td>${r.d}. ${esc(domainTitle(r.d))}</td><td>${r.correct}/${r.total} (${r.pct}%)</td><td style="width:35%"><div class="bar"><i style="width:${r.pct}%"></i></div></td></tr>`).join("")}</table>
    <div class="callout">Weakest domain: <b>${esc(domainTitle(w.d))}</b> (${w.pct}%). Go back to its units on the <a href="#/blueprint">blueprint map</a>, then take another mock after some days.</div>
    <p class="note">Percent correct only: the real exam's scaled score (pass mark 720 of 1000) cannot be computed from this. A rule of thumb of my own, not an official threshold: aim for about 85% or more on two mocks taken on different days, with no domain under 75%. These questions also appear in unit practice, so the score is an upper bound.</p>
    <div class="row"><a class="btn primary" href="#/mock">Back to the mock page</a></div></section>
    <section class="card"><h2>Questions you missed (${g.missed.length})</h2>${g.missed.length ? `<ol class="miss">${missed}</ol>` : "<p>None. Take it again after a few days to check it holds.</p>"}</section>`;
  }

  /* ---------- route ---------- */
  stop();
  if (store.current && !msLeft(store.current, now())) { submit(); return; }
  if (sub === "results") return resultsPage();
  if (store.current) return examPage();
  startPage();
}
