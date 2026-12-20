# TODO

Open work, most important first. Each entry says why it matters and how to tell it is done. State as of version 1.0.0 (2026-12-20). Finished work belongs in `CHANGELOG.md`.

## 1. Question quality

- [x] Answer-length tell fixed in 1.0.1: the correct option is now the longest or tied in 53 of 178 multiple-choice questions (30%, chance is 25%), down from 144 (81%). `tools/check.mjs` fails above 40%.
- [ ] Review the rewritten distractors with a second reader. They were written to be plausible mistakes of similar length, but I wrote and checked them alone, so one may be arguably correct. Each question's "why" should name the mistake.
- [ ] Some questions are still recall of one term with very short options (for example command names). Length does not give those away, but they test recognition, not application.
- [ ] Answer position in the source is skewed (correct is option 2 in most questions). The app shuffles options when it shows them, so learners do not see it; rebalance the source anyway if the display code ever changes.

## 2. Close the gaps the coverage map shows

The Blueprint page lists these; the check counts scenario questions per exam-guide part.

- [ ] **Two parts are not taught at all.** (a) How Claude interprets instructions on different surfaces (D2). (b) Plugin dependencies (D2). Find primary documentation first; if none exists, keep the gap note rather than invent content.
- [ ] **8 parts have only one scenario question** (down from 23 in 1.1.0). Add a second, original scenario to each:
  - D2: plugins.
  - D3: surfaces.
  - D4: behavioural checks.
  - D6: instruction clarity; system vs user placement; zero-, single- and multi-shot examples; input sanitisation.
  - D7: server-side proxying.
- [ ] Re-check the skill-to-item mapping in `public/js/data/skills.js`. It is one reader's judgement; a second reader would likely move a few parts.

## 3. Make practice resemble the exam

- [x] Artifact-based scenarios added in 1.1.0: 17 questions show a trace, config file, request body, error log, usage table or code excerpt (the `art` field). Add more: the exam guide describes this style as its core, and 17 of 139 scenario questions is still a small share. Missing kinds: a longer multi-turn trace (20+ lines), a `.mcp.json`, a hook configuration, a prompt with a regression table, an Agent SDK loop with a result message.
- [x] Mock exam added in 1.2.0: 70 questions, 120 minutes, weighted by domain, with a per-domain report. Improve it:
  - Questions are mapped to a domain by the skills their items belong to, falling back to the unit's domain. 61 of the original 195 have no `uses` and use the fallback; review the mapping.
  - Show the mock history on the Progress page and include it in progress export (it is stored separately under `ccdvf.mock.v1`).
  - The real exam has 10 unscored items among the 70; the mock scores all 70.
- [ ] Show per-domain accuracy on the Progress page so a learner can see which exam domain is weakest, not only which unit.

## 3a. Scenario coverage for review

- [x] Every item has at least one scenario question as of 1.3.1 (55 added). These are short, text-only and unit-level, so they test recognition in a situation, not the longer artifact style; the second-reader review of distractors in section 1 should cover them too.
- [ ] A multiple-choice answer is easier to guess than the typed answer it replaced (25% by chance). Consider promoting an item past box 3 only after two correct answers in different forms.

## 3b. Mock-only question set

- [x] **Finish the mock-only pool.** Done in 1.4.2: 140 original questions, twice the quota in every domain, asserted by a test. 1.4.3 checked the new 56 against current docs for caching, batch, tool_choice, hooks, print mode, resume, compact and permission rules. Still open: a second-reader review of all 140 for distractor quality, (the earlier 84 were checked against the docs in 1.4.4; idempotency-key design and the MCP primitive roles are general practice and the MCP specification, not read again).
- [ ] The 84 were written in two passes by one author (me) and have not had a second-reader review of the distractors; options were also hand-adjusted to balance lengths (the correct option is longest or tied in 42% of the first 48 and 22% of the next 36). Their facts come from the course units and general API knowledge; check the cache, hook, MCP and permission ones against the current docs before the exam.

## 4. Verification debt

- [ ] 27 of 61 sources are marked `summary` (read through a delegated summary or only the relevant parts). Read each in full and upgrade it to `read`, correcting any item that changes. List them with: `grep '"summary")' public/js/data/sources.js`.
- [ ] Re-read the lessons of units that lost items in the 1.0.0 trim (7, 10, 11, 17, 19, 22, 23, 26, 27, 28) for sentences that still refer to a removed item. Unit 22 and unit 19 now have only 5 items, so their tell-apart sets have 3 items each.
- [ ] Re-verify dated facts (models, prices, defaults, spec revisions) before relying on them. They are dated 2026-12-20. The exam guide itself is v1.1, effective 2026-12-07; check for a newer version before the exam.
- [ ] The lab was run live once. Re-run it after any change to the SDK or Claude Code versions it names.

## 5. Learner evidence

- [ ] There is no data yet on whether the course works. Record, per learner, a pre-test and a post-test on unseen items, and compare. Until then, claims about readiness are inferences from coverage, not outcomes.
- [ ] Review the site on a phone and with a keyboard only. This has not been done.

## 5b. Testing gaps

- [ ] The practice-session runner (`runSession` in `public/js/app.js`) has no automated test. A bug found by use in 1.2.1 (a hint made every later correct answer to the same question count as a miss) would have been caught by one. Add a browser-free test by splitting the session queue logic from the DOM code, or a scripted browser check in CI.

## 6. Housekeeping

- [ ] Rotate or delete the API key used for the lab run, and close the old terminal tabs.
- [ ] Decide whether to keep `.gitlab-ci.yml` now that GitHub Pages is the live host.

## Versioning of these changes

Fixing question quality or adding scenario questions is a PATCH. A new test mode or page is a MINOR. Anything that renumbers units or invalidates saved progress is a MAJOR. See README "Versioning".

- [ ] **Transfer follow-ups.** 1.5.0 added link and file transfer. Open: a QR code for short links (needs a small generator; check the size fits), GitHub Gist sync if daily device switching turns out to be common (needs a classic token with the gist scope; not confirmed that fine-grained tokens work), and keeping a pending import across a reload of `#/sync/review`.
