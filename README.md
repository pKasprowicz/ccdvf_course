# Claude developer foundations (CCDV-F prerequisites)

A static, evidence-based self-study course: 28 teaching units (253 items, aligned to the official CCDV-F exam guide v1.1) plus an applied-cases unit, a daily Leitner review, tests with per-item reports, and a progress map. Design follows `Designing evidence-based courses: a guide for LLM sessions.md`.

## Status and plans
Current version: see `CHANGELOG.md`. Open work, ordered by importance, is in [`TODO.md`](TODO.md); the Blueprint page of the site shows which exam-guide skills still have thin or no practice.

## Run locally
Needs any static server (ES modules do not load from `file://`):

    python -m http.server 8080 --directory public

then open http://localhost:8080.

## Publish on GitHub Pages
Push to `main`. `.github/workflows/pages.yml` runs the content check and the schedule tests (in three time zones), then publishes `public/`. Site: https://pkasprowicz.github.io/ccdvf_course/ . In the repository settings, Pages must use the "GitHub Actions" source.

## Publish on GitLab Pages (alternative)
Push to the default branch. `.gitlab-ci.yml` runs the content check and schedule tests, then publishes `public/`. No build step.

## Checks (Node 18+)
    node tools/check.mjs            # items, units, taught-only items, sources, files
    TZ=Europe/Warsaw node tools/test-schedule.mjs   # scheduling on a simulated clock (also run with other TZ values)

    node tools/test-mock.mjs        # mock exam logic: weighted draw, grading, clock
    node tools/test-forms.mjs       # which question form an item gets by strength

All four files also run in a browser console (`await import('/tools/check.mjs')` from a server rooted at the project).

## Editing content
- Items: `public/js/data/items.js`. Units, lessons, questions: `public/js/data/units.js`. Sources and their verification status: `public/js/data/sources.js`.
- Scenario questions must list `uses: [item ids]`; the check fails if a unit uses an item taught later. A question may carry a sixth argument, `art`, a string shown as a preformatted trace, config or log above the options.
- Facts that change (models, prices, defaults, spec revisions) are dated 2026-12-20. Re-verify against the sources page before relying on them.

## Question forms
Items are asked in four forms, chosen by strength (Leitner box) in `public/js/forms.js`: **see** (term to meaning) and **pick** (meaning to term) for new and weak items; **tell** (choose among look-alikes from the item's confusable set) from box 2; and **scenario** (a unit case that uses the item, credited to that item alone) from box 3, falling back to tell or pick when an item has no scenario or set. An item does not get the same form twice in a row within a session. Typing a term was removed in 1.3.0: the exam asks you to choose in a situation, and a typed miss cannot tell a typo or a missing synonym from a real gap.

## Mock exam
`#/mock` is a 70-question, 120-minute practice run with the number of questions per domain set by the exam weights (12/14/6/7/8/10/6/7 for domains 1 to 8). It draws from the course's multiple-choice questions, prefers ones not seen in an earlier mock, allows flagging and going back, resumes after a reload (the deadline is stored, not a countdown), and ends in a per-domain score and a list of missed questions. Its state lives under its own storage key, `ccdvf.mock.v1`, and is not part of progress export. It reports percent correct only: the guide does not publish how raw answers map to the 720-of-1000 pass mark.

The mock draws first from `public/js/data/mock_pool.js`: questions written only for the mock, never shown in practice, review or tests, each tagged with its exam domain and a unit to revisit after a miss, most with a trace, config, log or usage table in the `art` field. Where a domain has fewer mock-only questions than its quota, unit questions fill in. `tools/check.mjs` prints the progress against the target of twice the quota per domain.

## Moving progress between devices
Progress is stored only in the browser (`ccdvf.v1`, and `ccdvf.mock.v1` for mock attempts). The Sync tab (`#/sync`) makes a transfer link: the data is JSON, compressed with `CompressionStream` (deflate-raw) and written in base64url after the `#`, which browsers never send to a server. Opening the link on another device (or pasting it, or choosing a saved file) shows a summary and asks before merging. The merge keeps the more recently reviewed copy of each item, ORs unit and lab flags, keeps the better score, and unions mock attempts by start time, so it is safe to repeat and the order does not matter. Imported data is cleaned first (`public/js/sync.js`, tested by `tools/test-sync.mjs`). It is a manual transfer, not live sync; only merge links you made yourself. Not built: QR codes (a QR holds about 2.9 KB, so it would need a library and may not fit) and cloud sync (needs a token or an account).

## Hands-on lab

`#/lab` is an 8-step build-and-break exercise (a small refund agent in Python). Its code was checked offline against `anthropic` 2.23.0 with a mocked server, and the MCP server against `mcp` 1.30 and 2.4 (see the header of `public/js/data/lab.js`). All eight steps were also run live on 2026-12-20 (steps 1 to 7 against `claude-haiku-5-5`, step 8 through Claude Code) and worked as written. Model behaviour can differ on other models or later dates.

## Versioning
The course follows [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html), `MAJOR.MINOR.PATCH`. For a course, the public contract is the learner's saved progress (storage key `ccdvf.v1`, item ids, the export format) and the shape of the site.

- **MAJOR**: a change that can invalidate saved progress or break the structure: renumbering units, renaming or bulk-removing item ids, changing the progress format.
- **MINOR**: backward-compatible additions: new units, items, tests, pages or features.
- **PATCH**: fixes: wording, corrected facts, new scenario questions on existing items, source status updates, tooling.

To release: edit `public/js/version.js` and `package.json` to the same number, move the `[Unreleased]` notes in `CHANGELOG.md` under a new `## [x.y.z] - date` heading, run the checks (`tools/check.mjs` fails if the three disagree), commit, then tag with `git tag -a vX.Y.Z -m "..."` and `git push origin vX.Y.Z`. The site footer shows the running version.
