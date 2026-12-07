# Design shoot-out (2026-12-07)

One run per skill on `pairs/design` (now `pairs/design-dashboard`) (a deliberately AI-looking bike-workshop dashboard), Sonnet for all three,
each skill invoked by name as the only skill in the run (no plugins, no user skills). Measured numbers are in
`summary.md`; screenshots are `design-side-by-side-desktop.png`, `design-side-by-side-phone.png` and `design-shots/`.

- frontend-design: the claude.ai-synced copy (identical to claude-plugins-official's SKILL.md).
- Hallmark: `Nutlope/hallmark` @ `04977e15`, run as `/hallmark redesign index.html`.
- Unslop: `heydamir/unslop` @ `8091f22a`, run as `/unslop index.html`.

| | frontend-design | Hallmark | Unslop |
|---|---|---|---|
| Time | 1m23s | 1m59s | 1m20s |
| Tokens (output) | 358k (12.5k) | 1,056k (17.1k) | 367k (12.2k) |
| API-equivalent cost | $0.32 | $0.67 | $0.37 |
| Files changed | 2 | 7 (adds tokens.css, base.css, `.hallmark/`) | 2 |
| Look | dark green-black, celeste accent | dark graphite, amber only on the main action | light grey, one blue accent |
| Main idea | the booking form is a manila repair tag (punched hole, tear line) | none beyond a tidy table-first layout | ticket numbers as small repair tags; status as a dot plus coloured text |
| Tells left | uppercase tracked status pills, the footer emoji, "New" pill | "New" badge | "New" label, a stray ring where the tag hole should be |

**The same in all three:**
- They kept every table row and every form field (name and type), checked in the DOM.
- Phone overflow went from 260 px at 360 wide to 0, by stacking each repair into a block.
- Each added `:focus-visible` and `prefers-reduced-motion` rules.
- All three picked Barlow Condensed and IBM Plex Mono, which is Sonnet's own taste showing through.
- No run saw its own render. Each tried to screenshot itself, and the harness blocks browsers for all three alike.
- Hallmark also npm-installed puppeteer-core into `%TEMP%` for its render checks. The checks then couldn't start, because there's no Chrome here.

**Main difference:**
- **frontend-design** makes the boldest move: one memorable element, the tag. It leaves some tells in place.
- **Hallmark** gives the cleanest, most "product" result and runs its own linter (62 failures down to 0). It also looks the most like any other dark SaaS dashboard, and it cost three times the tokens.
- **Unslop** removes the tells instead of swapping them for a new style. It has the calmest hierarchy and reads best on a phone.

**Pick: Unslop.** It gave the most finished result for the least cost, and its job (fixing an existing
AI-looking screen) complements frontend-design (building new UI). Hallmark would compete with frontend-design
for every new build.

Caveats:
- This is one run per skill, on one screen.
- Hallmark's `study` verb is not in this version (see SETUP-MANIFEST.md), so it is tested separately.
