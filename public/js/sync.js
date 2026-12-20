// Moving progress between devices without a server (see README, "Moving progress").
// A transfer code is the progress (and the mock history) as JSON, compressed, in base64url. It is placed after the
// "#" of a link, which the browser never sends to a server. Importing always asks first and merges; it never overwrites.
import { mergeProgress } from "./schedule.js";

export const MOCK_KEY = "ccdvf.mock.v1";
export const FORMAT = 1;
const MAX_CODE = 400000; // characters; far above any real progress, a guard against pasted junk
const KEY_RE = /^[A-Za-z0-9_.:-]{1,80}$/;
const BAD_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const b64u = (bytes) => { let s = ""; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const unb64u = (t) => { const s = atob(t.replace(/-/g, "+").replace(/_/g, "/")); const out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; };

async function pipe(bytes, stream) {
  const w = stream.writable.getWriter();
  // On bad input the write and close promises reject as well; the read below reports that error, so these must not go unhandled.
  w.write(bytes).catch(() => {}); w.close().catch(() => {});
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}
export const canCompress = () => typeof CompressionStream === "function" && typeof DecompressionStream === "function";

/** Keep only plain data: numbers, booleans, short strings, arrays and small objects, to a limited depth. */
export function clean(v, depth = 0) {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (typeof v === "boolean") return v;
  if (typeof v === "string") return v.slice(0, 200);
  if (depth >= 5 || v === null || typeof v !== "object") return undefined;
  if (Array.isArray(v)) return v.slice(0, 2000).map((x) => clean(x, depth + 1)).filter((x) => x !== undefined);
  const out = {};
  for (const [k, x] of Object.entries(v)) {
    if (BAD_KEYS.has(k) || !KEY_RE.test(k)) continue;
    const c = clean(x, depth + 1); if (c !== undefined) out[k] = c;
  }
  return out;
}

/** Validate a decoded payload and return {progress, history} with only the parts this course uses. */
export function sanitize(payload) {
  if (!payload || typeof payload !== "object" || payload.v !== FORMAT) throw new Error("unsupported format");
  const p = payload.p && typeof payload.p === "object" ? payload.p : {};
  const progress = {};
  for (const k of ["items", "units", "tests", "lab"]) { const c = clean(p[k] || {}); progress[k] = c && !Array.isArray(c) ? c : {}; }
  const st = clean(p.streak || {}); progress.streak = st && typeof st.last === "number" && typeof st.count === "number" ? { last: st.last, count: st.count } : { last: 0, count: 0 };
  for (const [id, it] of Object.entries(progress.items)) {
    if (!it || typeof it.box !== "number" || it.box < 0 || it.box > 9 || typeof it.due !== "number") delete progress.items[id];
  }
  const h = Array.isArray(payload.m?.history) ? payload.m.history : [];
  const history = h.map((r) => clean(r)).filter((r) => r && typeof r.at === "number" && typeof r.correct === "number" && typeof r.total === "number" && Array.isArray(r.qids));
  return { progress, history };
}

export const pack = (progress, mockStore) => ({ v: FORMAT, p: progress, m: { history: (mockStore && mockStore.history) || [] } });

/** payload -> code. Prefix "2." is compressed, "1." plain. */
export async function encode(payload) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  if (canCompress()) return "2." + b64u(await pipe(bytes, new CompressionStream("deflate-raw")));
  return "1." + b64u(bytes);
}

/** Accepts a link, "2.", "1." codes, and the older "CCDVF1:" code (progress only). Returns {progress, history}. */
export async function decode(input) {
  let t = String(input || "").trim();
  if (t.length > MAX_CODE) throw new Error("too long");
  const m = t.match(/#\/sync\/([A-Za-z0-9_.-]+)/); if (m) t = m[1];
  if (t.startsWith("CCDVF1:")) {
    const o = JSON.parse(decodeURIComponent(escape(atob(t.slice(7)))));
    return sanitize({ v: FORMAT, p: o, m: { history: [] } });
  }
  const bytes = unb64u(t.slice(2));
  let json;
  if (t.startsWith("2.")) { if (!canCompress()) throw new Error("this browser cannot read compressed codes"); json = new TextDecoder().decode(await pipe(bytes, new DecompressionStream("deflate-raw"))); }
  else if (t.startsWith("1.")) json = new TextDecoder().decode(bytes);
  else throw new Error("not a transfer code");
  return sanitize(JSON.parse(json));
}

export const makeLink = (base, code) => base.split("#")[0] + "#/sync/" + code;

/** Union of mock attempts by start time; the local unfinished attempt and last result stay as they are. */
export function mergeMock(store, history) {
  const have = new Map((store.history || []).map((r) => [r.at, r]));
  for (const r of history || []) if (!have.has(r.at)) have.set(r.at, r);
  return { ...store, history: [...have.values()].sort((a, b) => a.at - b.at) };
}

/** What importing would add, for the confirmation screen. */
export function summarise(local, mockStore, incoming) {
  const newer = Object.keys(incoming.progress.items).filter((id) => { const a = local.items?.[id], b = incoming.progress.items[id]; return !a || (b.last || 0) > (a.last || 0); }).length;
  const have = new Set((mockStore.history || []).map((r) => r.at));
  return { items: Object.keys(incoming.progress.items).length, newer, tests: Object.keys(incoming.progress.tests).length, mocks: incoming.history.length, newMocks: incoming.history.filter((r) => !have.has(r.at)).length };
}

export const applyImport = (local, mockStore, incoming) => ({ progress: mergeProgress(local, incoming.progress), mock: mergeMock(mockStore, incoming.history) });
