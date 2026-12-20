// Skill-by-skill coverage of the official exam guide. Shared by the Blueprint page and tools/check.mjs.
// A part is "taught" if it lists items, and "tested" by each scenario question whose `uses` includes one of them.
export function coverage(SKILLS, ITEMS, UNITS) {
  const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  const scenarios = [];
  for (const u of UNITS) for (const c of u.cases) scenarios.push({ unit: u.n, uses: c.uses || [] });
  return SKILLS.map((s) => {
    const parts = s.parts.map((p) => {
      const items = p.items.filter((id) => byId[id]);
      const missing = p.items.filter((id) => !byId[id]);
      const set = new Set(items);
      const cases = scenarios.filter((c) => c.uses.some((id) => set.has(id)));
      const units = [...new Set(items.map((id) => byId[id].unit))].sort((a, b) => a - b);
      const status = p.gap ? "gap" : !items.length ? "empty" : !cases.length ? "untested" : cases.length < 2 ? "thin" : "ok";
      return { label: p.label, gap: p.gap, items, missing, cases: cases.length, units, status };
    });
    return { d: s.d, skill: s.skill, parts };
  });
}
