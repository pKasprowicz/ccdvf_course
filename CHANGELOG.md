# Changelog

All notable changes to this course. Versions follow [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html), applied to a course as described in the README under "Versioning". The newest entry must match `package.json` and `public/js/version.js`; `tools/check.mjs` enforces it.

## [Unreleased]

See `TODO.md` for planned work.

## [1.6.0] - 2026-12-20

### Changed
- Moving progress between devices now has its own Sync tab (`#/sync`) instead of a card at the bottom of the Progress map. Copy link, Save as file, the import box and Erase progress here moved with it. The Progress page keeps the map and points to the Sync tab. Links made in 1.5.x (`#/sync/<code>`) still open the same confirmation screen.

## [1.5.1] - 2026-12-20

### Fixed
- Reading a corrupt compressed code crashed Node with an unhandled stream error (found by CI in 1.5.0, which therefore did not deploy). Browsers already reported it as an unreadable link. The error is now caught the same way everywhere.

## [1.5.0] - 2026-12-20

### Added
- Link transfer between devices. The Progress page makes a link (or a file) that carries item progress, tests, lab ticks and mock attempts, compressed into the part after `#` so no server receives it. Opening it on another device shows what it would add and merges only after you confirm. The merge keeps the more recently reviewed copy of each item and is safe to repeat. Pasted links, files and the older `CCDVF1:` code are all accepted.
- Imported data is cleaned before use: unknown fields, prototype keys, deep or oversized values and malformed items are dropped.
- `tools/test-sync.mjs`, 12 tests (round trips, size, old code, hostile payloads, merge order, repeat import, mock history), run in both CI workflows.

### Changed
- Mock attempts now travel with progress; the old copy code did not carry them.

## [1.4.4] - 2026-12-20

### Fixed
- Checked the first 84 mock-only questions against the current docs and corrected six artifacts or explanations: the 413 example body (38 MB is under the 128 MB Messages limit, now 140 MB); the spend-cap 429 example (now the documented shape: no `retry-after`, error code `enforced_spend_limit_reached`; a spend limit you set yourself returns 400); the structured-output parameter (`output_config.format`); the thinking-block 400 message; the Bedrock `bedrock-runtime` error text (needs an inference-profile ID); and the fork explanation (a fork copies the conversation; the docs do not say files are rolled back).
- Confirmed against the docs: retry defaults (two retries, `max_retries=0` turns them off, `retry-after` honoured), 529 overloaded, errors inside a 200 stream, cumulative `message_delta` usage, rate-limit header names, Bedrock mantle versus runtime model IDs, thinking-by-default models returning a thinking block first, cache write and read pricing, PreToolUse exit code 2 blocking, deny rules beating allow rules, `--permission-mode plan`, and the subagent `tools` field.

## [1.4.3] - 2026-12-20

### Fixed
- Second-reader pass on the 56 questions added in 1.4.2, checked against the current docs. Corrected a project `.mcp.json` example that used the key `servers` instead of `mcpServers`; made the plan-mode explanation precise (file-edit tools are blocked until approval, but shell commands can still change files); added to the `tool_choice` explanation that some current models reject forced tool use; reworded the thinking question to cover both thinking modes.
- Confirmed against the docs: batch pricing (50% discount, asynchronous), cache prefix behaviour (breakpoint at the end of the static prefix, a changing timestamp early in the prompt prevents hits), PostToolUse hooks with tool-name matchers, `claude -p`, session resume, `/compact`, and `permissions.allow` rules.

## [1.4.2] - 2026-12-20

### Added
- 56 more mock-only questions (D3 8, D4 9, D5 10, D6 13, D7 8, D8 8), mostly with a trace, log, config or table. The pool is now 140 (D1 24, D2 28, D3 12, D4 14, D5 16, D6 20, D7 12, D8 14), twice the per-attempt quota in every domain, so a mock no longer needs course questions to fill any domain.
- A test that asserts the twice-quota floor for the mock-only pool.

### Notes
- Written in one pass by one author with no second-reader review. Facts to check against current docs: caching and cache-breakpoint behaviour, batch pricing, tool_choice, MCP resources versus tools, Claude Code hooks, print mode and permission rules.

## [1.4.1] - 2026-12-20

### Added
- 36 more mock-only questions, 16 for domain 1 and 20 for domain 2, nearly all with a trace, log, code excerpt or table. The pool is 84 (D1 24, D2 28, D3 4, D4 5, D5 6, D6 7, D7 4, D8 6); domains 1 and 2 now have twice their per-attempt quota. 56 remain (see `TODO.md`).

## [1.4.0] - 2026-12-20

### Added
- A mock-only question pool, `public/js/data/mock_pool.js`: 48 original questions, most with a trace, config, log or table (D1 8, D2 8, D3 4, D4 5, D5 6, D6 7, D7 4, D8 6). The mock draws these first, unseen before seen, and fills a domain from unit questions only while it has fewer mock-only questions than its quota. The Mock page says how many of the pool are mock-only.
- Checks for the pool in `tools/check.mjs` (domain, four options, valid unit, no duplicates, progress against 2x quota per domain) and two tests in `tools/test-mock.mjs` (18 now).

### Notes
- The pool is not finished: the target is 140 and 92 are still to write (see `TODO.md`). Until then each mock repeats all 48.
- Saved progress and mock history stay valid.

## [1.3.1] - 2026-12-20

### Added
- 55 original scenario questions, one or more for every item that had none, so every one of the 253 items now has a scenario question for review at box 3 and above. The question pool is 250 (the mock draws from it); the answer-length tell stays at 31%.

## [1.3.0] - 2026-12-20

### Changed
- Typed-term questions are gone from practice, checkpoints, tests, review and play. Strong items (box 3 and up) now get a scenario question that uses the item, or a look-alike choice from its confusable set; box 2 mixes pick with look-alike choices; new and weak items keep see and pick. Question form never repeats back to back for an item within a session. Review and unit practice text updated.
- Unit practice no longer has the third, typed pass, so it is shorter.

### Removed
- Accepted-answer lists (`alts`) on all 239 items, the typed-answer checker and the hint button, which existed only for typing.

### Added
- `public/js/forms.js` and `tools/test-forms.mjs` (10 tests), run in CI.

### Notes
- Saved progress and boxes are unchanged and stay valid. A multiple-choice answer is easier to guess than a typed one, so a correct answer is somewhat weaker evidence than before; see `TODO.md`.

## [1.2.1] - 2026-12-20

### Fixed
- Using the hint on a typed question made every later correct answer to that question count as a miss, so it kept returning. The hint flag was stored on the question and never cleared. It now applies only to the attempt on which the hint was used, and the retry starts clean.

## [1.2.0] - 2026-12-20

### Added
- Mock exam (`#/mock`): 70 questions in 120 minutes, split across the eight domains by the exam weights (12, 14, 6, 7, 8, 10, 6, 7). Flagging, a question palette, keyboard shortcuts, resume after reload (deadline stored), auto-submit at 120 minutes, and a results page with a per-domain score and the missed questions with explanations. Prefers questions not seen in earlier mocks. State is stored apart from course progress.
- `tools/test-mock.mjs` (16 tests): quotas, draw, grading and clock; runs in CI.

## [1.1.0] - 2026-12-20

### Added
- Artifact-based scenario questions: a question can carry an `art` block (shown as preformatted text) with a trace, config, request body, error log, usage table or code excerpt. 17 new questions, written to the exam guide's description of analysing traces, configuration artifacts, error output and failing code. They cover agent loops, integration-layer vs model faults, judge calibration, mid-stream errors, model and prompt change control, citations, guardrail layers, environment key separation, approval gates, MCP authentication, capability mechanism choice, cost buckets, agent definitions, image formats, CLAUDE.md layering, permission rules and headless CI.
- Skill coverage improves from 68 to 83 of 93 parts with two or more scenarios (thin parts 23 to 8; 2 parts still not taught).

## [1.0.1] - 2026-12-20

### Fixed
- Answer-length tell: in 144 of 178 multiple-choice questions (81%) the correct option was the longest or tied, so a learner could score well by picking the longest option. Rewrote the distractors of about 140 questions to be plausible mistakes of similar length. The correct option is now the longest or tied in 53 (30%; chance is 25%). Wording of some correct options was shortened; no facts changed.

### Added
- Content check: fails if the correct option is the longest in more than 40% of questions, or if a question has duplicate options.

## [1.0.0] - 2026-12-20

First versioned release. Everything before it was built and pushed on the same day (see `git log`), so there are no earlier versions.

### Content
- 28 teaching units and one applied-cases unit (253 items, 122 scenario questions), aligned to the official CCDV-F Exam Guide v1.1 (effective 2026-12-07).
- Units 1 to 12: API behaviour, errors, models, prompting, tools, caching, agent patterns, MCP, Claude Code, safety.
- Units 13 to 19: exam-guide alignment (streaming events, context management, evaluation, Agent SDK, tool design, credentials, Claude Code configuration).
- Units 20 to 29: blueprint gaps (grounding, cloud platforms, Claude Code sessions, metrics and cost arithmetic, Agent SDK, defending agents, agent design, testing and debugging, long-work prompting).
- Hands-on lab (`#/lab`): eight steps, run live on 2026-12-20.
- Skill-by-skill coverage map of the exam guide's 24 skills (93 parts) on the Blueprint page.
- 61 sources with an honest status (34 read, 27 read through a summary).

### Features
- Leitner review (intervals 1, 2, 4, 8, 16, 32 days), guess-first quizzes, confusable drills, checkpoints, tests A to F and a final test with per-item reports.
- Progress export and import that keeps lab ticks.

### Tooling
- `tools/check.mjs` (content check) and `tools/test-schedule.mjs` (14 schedule tests), run by GitHub Actions in three time zones before every deploy to GitHub Pages.

### Notes
- Item count history: 180 items, grown to 277 by units 20 to 29, then trimmed to 253 by merging overlapping items. The trim means a learner's saved progress on a removed item no longer counts.
