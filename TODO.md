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
- [ ] **23 parts have only one scenario question.** Add a second, original scenario to each:
  - D1: agent definitions.
  - D2: vision; settings.json; model version pinning; prompt versioning; plugins; CI integration.
  - D3: surfaces; settings.json and permission modes; headless and streaming modes.
  - D4: LLM-as-judge calibrated against human labels; behavioural checks.
  - D6: instruction clarity; system vs user placement; zero-, single- and multi-shot examples; input sanitisation; citing sources.
  - D7: guardrail layering; server-side proxying; environment separation.
  - D8: execution side and approval pattern; transport choice and authentication; built-in vs custom tools vs Skills vs MCP.
- [ ] Re-check the skill-to-item mapping in `public/js/data/skills.js`. It is one reader's judgement; a second reader would likely move a few parts.

## 3. Make practice resemble the exam

- [ ] **Add artifact-based scenarios.** The exam guide asks learners to analyse traces, configuration files, error output and failing code. The median question stem here is 97 characters and only 6 of 122 contain anything like code or a log. Write scenarios that show a short trace, a `settings.json`, a request body or a stack trace, and ask for the defect.
- [ ] **Add a full-length mock.** The exam is 70 questions in 120 minutes. The final test has 40 questions. Add a 70-question timed test drawn across domains in proportion to the exam weights, with a per-domain score report.
- [ ] Show per-domain accuracy on the Progress page so a learner can see which exam domain is weakest, not only which unit.

## 4. Verification debt

- [ ] 27 of 61 sources are marked `summary` (read through a delegated summary or only the relevant parts). Read each in full and upgrade it to `read`, correcting any item that changes. List them with: `grep '"summary")' public/js/data/sources.js`.
- [ ] Re-read the lessons of units that lost items in the 1.0.0 trim (7, 10, 11, 17, 19, 22, 23, 26, 27, 28) for sentences that still refer to a removed item. Unit 22 and unit 19 now have only 5 items, so their tell-apart sets have 3 items each.
- [ ] Re-verify dated facts (models, prices, defaults, spec revisions) before relying on them. They are dated 2026-12-20. The exam guide itself is v1.1, effective 2026-12-07; check for a newer version before the exam.
- [ ] The lab was run live once. Re-run it after any change to the SDK or Claude Code versions it names.

## 5. Learner evidence

- [ ] There is no data yet on whether the course works. Record, per learner, a pre-test and a post-test on unseen items, and compare. Until then, claims about readiness are inferences from coverage, not outcomes.
- [ ] Review the site on a phone and with a keyboard only. This has not been done.

## 6. Housekeeping

- [ ] Rotate or delete the API key used for the lab run, and close the old terminal tabs.
- [ ] Decide whether to keep `.gitlab-ci.yml` now that GitHub Pages is the live host.

## Versioning of these changes

Fixing question quality or adding scenario questions is a PATCH. A new test mode or page is a MINOR. Anything that renumbers units or invalidates saved progress is a MAJOR. See README "Versioning".
