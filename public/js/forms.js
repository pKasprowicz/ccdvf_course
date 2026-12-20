// Which question form an item gets, by strength (Leitner box). No DOM, so tools/test-forms.mjs can run it in Node.
// Forms: see (term -> meaning, pick), pick (meaning -> term, pick), tell (pick among look-alikes only),
// scenario (a situation that uses the item). Typing a term is deliberately not a form: see README "Question forms".
export const FORMS = ["see", "pick", "tell", "scenario"];

/** @param {{box:number, hasScenario:boolean, hasSet:boolean, last?:string|null, rng?:()=>number}} o */
export function chooseForm({ box, hasScenario, hasSet, last = null, rng = Math.random }) {
  let pool;
  if (box <= 1) pool = ["see", "pick"];
  else if (box === 2) pool = hasSet ? ["pick", "tell"] : ["pick", "see"];
  else {
    pool = [];
    if (hasScenario) pool.push("scenario", "scenario", "scenario");
    if (hasSet) pool.push("tell", "tell");
    pool.push("pick");
    if (!hasScenario && !hasSet) pool.push("see");
  }
  const fresh = pool.filter((f) => f !== last);
  const from = fresh.length ? fresh : pool; // never repeat the last form while another is possible
  return from[Math.floor(rng() * from.length)];
}
