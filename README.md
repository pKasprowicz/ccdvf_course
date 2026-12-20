# Claude developer foundations (CCDV-F prerequisites)

A static, evidence-based self-study course: 19 teaching units (180 items, aligned to the official CCDV-F exam guide v1.1) plus an applied-cases unit, a daily Leitner review, tests with per-item reports, and a progress map. Design follows `Designing evidence-based courses: a guide for LLM sessions.md`.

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

Both files also run in a browser console (`await import('/tools/check.mjs')` from a server rooted at the project).

## Editing content
- Items: `public/js/data/items.js`. Units, lessons, questions: `public/js/data/units.js`. Sources and their verification status: `public/js/data/sources.js`.
- Scenario questions must list `uses: [item ids]`; the check fails if a unit uses an item taught later.
- Facts that change (models, prices, defaults, spec revisions) are dated 2026-12-20. Re-verify against the sources page before relying on them.

## Hands-on lab

`#/lab` is an 8-step build-and-break exercise (a small refund agent in Python). Its code was checked offline against `anthropic` 2.23.0 with a mocked server, and the MCP server against `mcp` 1.30 and 2.4 (see the header of `public/js/data/lab.js`). Steps 1 to 7 were also run live against `claude-haiku-5-5` on 2026-12-20 and all worked; step 8 (MCP with Claude Code) was verified only up to the server connecting, because the call needs a valid Claude Code login.
