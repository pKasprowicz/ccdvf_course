// Content check: fails the build on structural errors. Run: node tools/check.mjs
import { ITEMS, byId } from "../public/js/data/items.js";
import { UNITS } from "../public/js/data/units.js";
import { SOURCES } from "../public/js/data/sources.js";
import { MOCK } from "../public/js/data/mock_pool.js";
const isNode = typeof process !== "undefined" && !!process.versions?.node;
const fs = isNode ? await import("node:fs") : null;

const errs = [];
const err = (m) => errs.push(m);
const nums = new Set(UNITS.map((u) => u.n));

// lab
import { LAB } from "../public/js/data/lab.js";
import { SKILLS } from "../public/js/data/skills.js";
import { coverage } from "../public/js/coverage.js";
import { VERSION } from "../public/js/version.js";
{
  const ids = new Set();
  for (const s of LAB.steps) {
    if (ids.has(s.id)) err(`lab: duplicate step ${s.id}`);
    ids.add(s.id);
    for (const f of ["title", "goal", "code", "done", "q", "a"]) if (!s[f]) err(`lab step ${s.id}: missing ${f}`);
    if (!s.domains?.length || s.domains.some((d) => d < 1 || d > 8)) err(`lab step ${s.id}: bad domains`);
  }
}
// items
const seen = new Set();
for (const it of ITEMS) {
  if (seen.has(it.id)) err(`duplicate item id ${it.id}`);
  seen.add(it.id);
  for (const f of ["term", "def", "aid"]) if (!it[f]) err(`${it.id}: missing ${f}`);
  if (!nums.has(it.unit)) err(`${it.id}: unknown unit ${it.unit}`);
  if (it.def.length > 130) err(`${it.id}: definition longer than 130 chars (${it.def.length}); options become hard to compare`);
}
// units
for (const u of UNITS) {
  const mine = ITEMS.filter((i) => i.unit === u.n);
  if (!u.application && (mine.length < 5 || mine.length > 11)) err(`unit ${u.n}: ${mine.length} new items (want 5 to 11)`);
  if (u.application && mine.length) err(`unit ${u.n}: application unit must not teach new items`);
  if (!u.lesson) err(`unit ${u.n}: no lesson`);
  if (!u.sources?.length) err(`unit ${u.n}: no sources`);
  for (const k of u.sources || []) if (!SOURCES[k]) err(`unit ${u.n}: unknown source ${k}`);
  if (!u.application && u.cases.length < 3) err(`unit ${u.n}: fewer than 3 "use them" questions`);
  const allowed = (id) => byId[id] && byId[id].unit <= u.n;
  for (const set of u.sets) {
    for (const id of set) if (!allowed(id)) err(`unit ${u.n}: confusable set uses untaught/unknown item ${id}`);
    if (set.length < 3) err(`unit ${u.n}: confusable set too small: ${set.join(",")}`);
  }
  const qcheck = (c, where, strict) => {
    if (!c.q || c.o?.length !== 4 || !(c.a >= 0 && c.a < 4) || !c.why) err(`unit ${u.n} ${where}: malformed question "${c.q?.slice(0, 40)}"`);
    if (new Set(c.o).size !== c.o.length) err(`unit ${u.n} ${where}: duplicate options in "${c.q.slice(0, 40)}"`);
    if (strict) for (const id of c.uses) if (!allowed(id)) err(`unit ${u.n} ${where}: uses untaught/unknown item ${id}`);
    if (strict && !c.uses.length) err(`unit ${u.n} ${where}: scenario declares no items it uses`);
  };
  u.guess.forEach((c) => qcheck(c, "guess", false));
  u.cases.forEach((c) => qcheck(c, "case", true));
  // each unit needs enough distractor candidates
  if (ITEMS.filter((i) => i.unit <= u.n).length < 4 && !u.application) err(`unit ${u.n}: fewer than 4 items available for options`);
}
// exam-guide skill coverage: ids must exist, a part with no items must say why, and a part must name items
{
  const cov = coverage(SKILLS, ITEMS, UNITS);
  const count = {};
  for (const s of cov) for (const p of s.parts) {
    count[p.status] = (count[p.status] || 0) + 1;
    if (p.missing.length) err(`skills: "${s.skill} / ${p.label}" names unknown items ${p.missing.join(", ")}`);
    if (p.status === "empty") err(`skills: "${s.skill} / ${p.label}" has no items and no gap note`);
    if (p.gap && p.items.length) err(`skills: "${s.skill} / ${p.label}" is marked a gap but lists items`);
  }
  console.log("skill coverage by part:", JSON.stringify(count));
}
// version: SemVer, and the same number in package.json and the newest CHANGELOG.md entry (Node only: needs the files)
{
  const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/;
  if (!semver.test(VERSION)) err(`version "${VERSION}" is not Semantic Versioning (MAJOR.MINOR.PATCH)`);
  if (isNode) {
    const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    if (pkg.version !== VERSION) err(`package.json version ${pkg.version} differs from public/js/version.js ${VERSION}`);
    const log = fs.readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");
    const top = /^## \[(?!Unreleased)([^\]]+)\]/m.exec(log);
    if (!top || top[1] !== VERSION) err(`CHANGELOG.md newest entry is ${top ? top[1] : "missing"}, expected ${VERSION}`);
  }
}
// answer-length tell: if the correct option is usually the longest, learners can pass by picking it (chance is 25%)
{
  const qs = [...UNITS.flatMap((u) => [...u.guess, ...u.cases]), ...MOCK];
  const longest = qs.filter((c) => c.o[c.a].length >= Math.max(...c.o.filter((_, i) => i !== c.a).map((o) => o.length))).length;
  const share = longest / qs.length;
  console.log(`answer length: the correct option is the longest or tied in ${longest} of ${qs.length} questions (${Math.round(share * 100)}%; chance is 25%)`);
  if (share > 0.4) err(`correct option is the longest in ${Math.round(share * 100)}% of questions (limit 40%): lengthen or rewrite the distractors`);
  for (const c of qs) if (new Set(c.o.map((o) => o.trim().toLowerCase())).size !== c.o.length) err(`question "${c.q.slice(0, 50)}": duplicate options`);
}
// mock-only pool: structure and per-domain counts against twice the quota
{
  const quota = { 1: 12, 2: 14, 3: 6, 4: 7, 5: 8, 6: 10, 7: 6, 8: 7 }, have = {};
  for (const c of MOCK) {
    have[c.d] = (have[c.d] || 0) + 1;
    if (!(c.d >= 1 && c.d <= 8)) err(`mock question "${c.q.slice(0, 40)}": bad domain ${c.d}`);
    if (c.o.length !== 4 || !(c.a >= 0 && c.a < 4)) err(`mock question "${c.q.slice(0, 40)}": needs 4 options and a valid answer index`);
    if (!nums.has(c.u)) err(`mock question "${c.q.slice(0, 40)}": unknown unit ${c.u}`);
  }
  if (new Set(MOCK.map((c) => c.q)).size !== MOCK.length) err("mock pool has duplicate questions");
  console.log(`mock-only questions: ${MOCK.length} (target ${2 * 70}); per domain ${Object.keys(quota).map((d) => `D${d} ${have[d] || 0}/${2 * quota[d]}`).join(", ")}`);
}
// sources
for (const [k, s] of Object.entries(SOURCES)) {
  if (!/^https:\/\//.test(s.url)) err(`source ${k}: bad url`);
  if (!["read", "summary", "unread"].includes(s.status)) err(`source ${k}: bad status`);
  if (!UNITS.some((u) => u.sources.includes(k)) && k !== "dunlosky") err(`source ${k}: not used by any unit`);
}
// html/links: every file referenced by index.html exists
const html = isNode ? fs.readFileSync(new URL("../public/index.html", import.meta.url), "utf8") : await (await fetch(new URL("../public/index.html", import.meta.url))).text();
for (const m of html.matchAll(/(?:src|href)="((?:css|js)\/[^"]+)"/g)) {
  const u = new URL("../public/" + m[1], import.meta.url);
  const ok = isNode ? fs.existsSync(u) : (await fetch(u)).ok;
  if (!ok) err(`index.html references missing file ${m[1]}`);
}
// lesson HTML: balanced basic tags
for (const u of UNITS) for (const t of ["p", "table", "pre", "svg", "tr"]) {
  const o = (u.lesson.match(new RegExp(`<${t}[\\s>]`, "g")) || []).length, c = (u.lesson.match(new RegExp(`</${t}>`, "g")) || []).length;
  if (o !== c) err(`unit ${u.n}: unbalanced <${t}> (${o} open, ${c} close)`);
}
console.log(`${ITEMS.length} items, ${UNITS.length} units, ${Object.keys(SOURCES).length} sources checked.`);
if (errs.length) { console.error("\nFAILED:\n- " + errs.join("\n- ")); if (isNode) process.exit(1); else throw new Error(errs.join(" | ")); }
console.log("Content check passed.");
