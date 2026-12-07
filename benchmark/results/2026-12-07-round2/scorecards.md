# Design shoot-out, round 2 (2026-12-07)

Three deliberately AI-looking screens (`pairs/design-dashboard`, `design-form`, `design-landing`). Each skill ran alone,
on Sonnet, invoked by name. Each run had a real browser: Edge through `tools/screenshot.mjs`, and for Hallmark its own
`sloplint --render`. Measured numbers are in `summary.md`, the DOM checks in `design-checks.md` and the Hallmark audit in
`hallmark-audit-report.md`.

Screenshots: `design-<screen>-side-by-side-desktop.png` and `-phone.png` (before, frontend-design, Hallmark, Unslop),
and one file per page and width in `design-shots/<screen>/`.

- frontend-design: `claude-plugins-official` copy, prompt "frontend-design Reshape this existing UI: index.html".
- Hallmark: `Nutlope/hallmark` @ `04977e15`, `hallmark redesign index.html`.
- Unslop: `heydamir/unslop` @ `8091f22a`, `unslop index.html`.

**Checked for all nine runs:**
- Every form field (name, type, value), every select option, every link and every word of copy is still there.
- Phone overflow is 0 px at 360 and 390 wide. Before, it was 260, 137 and 360 px.
- Each result has `:focus-visible` and `prefers-reduced-motion` rules.
- Every run screenshotted itself (2 to 7 shots) and opened its own PNGs (3 to 17).
- Hallmark ran `sloplint --render --before` and `--kept` on every screen.

## Dashboard (bike workshop)

| | frontend-design | Hallmark | Unslop |
|---|---|---|---|
| Time | 2m2s | 3m34s | 2m25s |
| Tokens (output) | 457k (18k) | 1,622k (31k) | 948k (21k) |
| Cost (API-equivalent) | $0.44 | $1.01 | $0.67 |
| Broke or missing | nothing | nothing; footer 💜 became the word "love" | nothing |
| AI tells left | footer ♥ emoji, uppercase tracked status pills, "NEW" pill | none measured; its linter went from 75 FAIL to 0 | none measured |
| Look | dark navy, mint accent, booking form shaped like a luggage tag | dark graphite, light-blue button; the plainest of the three | light and warm, rust accent, ticket numbers as tags, kraft-paper header on the booking card |

**Pick: Unslop.** It is the only one that looks like a workshop rather than a generic dark SaaS panel, it has no tells left, and its phone layout is the clearest.

## Form (community-garden plot application, 16 fields)

| | frontend-design | Hallmark | Unslop |
|---|---|---|---|
| Time | 1m58s | 4m36s | 2m28s |
| Tokens (output) | 614k (18k) | 2,494k (36k) | 886k (23k) |
| Cost | $0.48 | $1.31 | $0.64 |
| Broke or missing | nothing | nothing; added "(required)" to four labels and made the 4 steps into links | nothing |
| AI tells left | footer 💚, tracked uppercase "APPLICATIONS OPEN" pill | 2 soft shadows (blur ≥ 24 px); linter 76 FAIL to 0 | none measured |
| Look | all dark green, condensed headings, numbered sections, mustard submit button | kraft-paper poster: League Gothic capitals, a neon-yellow sticky note, a neon-yellow selected plot | dark-green sidebar with the steps, cream form, Fraunces headings, plot pictures that fill in the chosen size |

**Pick: Unslop.** It is the calmest and easiest to fill in. Hallmark's is the boldest look, but neon yellow on kraft is loud for a 16-field form.

## Landing page (bakery bread subscription)

| | frontend-design | Hallmark | Unslop |
|---|---|---|---|
| Time | 2m57s | 5m14s | 2m13s |
| Tokens (output) | 882k (28k) | 2,400k (43k) | 779k (21k) |
| Cost | $0.66 | $1.30 | $0.62 |
| Broke or missing | nothing | nothing; added an "On your doorstep before 8am" fact card built from the page's own facts | nothing |
| AI tells left | footer 💜 | none measured; linter 121 FAIL to 0 | footer ♥ |
| Look | navy, yellow and kraft; a drawn paper bag on a doorstep carrying the "New: Sourdough Sundays" sticker; pricing shows one loaf icon per weekly loaf | cream, brown and royal blue, Grenze Gotisch blackletter headlines, giant wordmark footer; the most opinionated, and the blackletter may divide people | cream and rust, Fraunces, bag illustration, mono stats, scalloped edge on the closing band; tidy but the plainest |

**Pick: frontend-design.** It has the most brand character, and every section carries an idea. One emoji is left.

## Totals

| | frontend-design | Hallmark | Unslop |
|---|---|---|---|
| 3 screens: time | 7m | 13m24s | 7m6s |
| 3 screens: tokens | 1,953k | 6,516k | 2,613k |
| 3 screens: cost | $1.58 | $3.62 | $1.93 |
| Picks | 1 (landing) | 0 | 2 (dashboard, form) |

The audit cost another $0.41, so the round cost $7.54 in all. Most of the tokens are cache reads.

## Hallmark audit, on its own

Run: `hallmark audit index.html` on the landing page. It took 64 s and cost $0.41, changed no files, and rendered the page at 1440, 1280 and 375 px.

**Verdict: useful on its own, and the best single thing Hallmark produced in this round.**
- It found every tell I planted:
  - gradients, gradient text, emoji icons, orbs and glows
  - the fake logo wall, the invented stats, the generic testimonials
  - stock copy, tracked capitals, three-card rows
- It also found problems I did not plant:
  - Plan buttons and the waitlist form go nowhere (`href="#"`, `action="#"`).
  - The nav links vanish on phones, with nothing in their place.
  - Inter is named but never loaded.
  - The email field has no label.
  - A content contradiction: delivery is "Tuesday to Saturday", but the page sells Sunday pastry and "Sourdough Sundays".
- I checked its line numbers against the fixture. All are right, except that one gradient is cited one line late (`styles.css:9` for 8).
- It lists its own linter's false alarms instead of passing them on.
- Weak spots:
  - Rule codes like "46a" and "30a" mean nothing without Hallmark's reference files.
  - Some contrast findings are hedged ("by my reading").
  - It fixes nothing, by design.

## Caveats

- **Your `~/.claude/rules/common/ui-design.md` loaded in every run** (round 1 too).
  - The rule is path-scoped (`*.css`, `*.html`), and Claude Code loads path-scoped user rules when a matching file is read, even with `--setting-sources project,local`.
  - Sonnet cites it in 5 of the 10 logs.
  - It applied to all three contenders alike, and your real sessions load it too.
  - Still, the dark look and the Barlow Condensed, IBM Plex Mono and Inter fonts of the frontend-design and Hallmark dashboards (and frontend-design's form) come partly from your rule, not the skill.
  - Unslop overrode the rule explicitly: "those clash with this request, so I kept it light".
- 1 to 5 tool calls per run were denied. They were Python, `sed` or chained shell commands outside the benchmark's allowlist. Each run fell back to Edit and finished, and no screenshot was blocked.
- This is one run per skill per screen. Sonnet varies from run to run.

## Decision (the user, 2026-12-07)

- **Unslop** is the redesign skill for existing UI. It is name-only and runs when asked ("unslop this").
- **frontend-design** stays the default for new UI.
- **Hallmark** stays, name-only, for `audit` only (report-only); never build, redesign or polish. Its
  reference files stay, so rule codes like "46a" can be looked up.
- The clean rerun without `ui-design.md` was skipped.
