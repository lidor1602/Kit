# Skill-pack benchmark

Compares skill packs (superpowers, mattpocock, or any new one) on the same four jobs, in the same
neutral repo, with the same model. Rerun it when a pack updates or before adopting a new skill.

## What it does

For every **pair** (job) and **pack**, `run.mjs`:

1. Copies `fixture/` (a small TypeScript shop library, 14 tests) into a throwaway folder under the
   system temp dir, adds the pair's `overlay/` (the debug pair's planted bug) and the pack's setup
   files, runs `npm install`, and commits a baseline.
2. Runs Claude Code headless (`claude -p`) with **only that pack's plugin enabled**:
   `--setting-sources project,local` keeps your own settings and hooks out, and a settings file turns
   every other plugin off. The prompt starts with the pack's skill as a slash command
   (`/superpowers:test-driven-development ...`).
3. If the run stops before the job is done (asks a question), replies once or twice with the same
   neutral line: "I'm away from the keyboard. Go with your own recommendations and finish the task
   without asking me anything else." Brainstorm gets no reply: its first message is what's compared.
4. Scores it: time, tokens and API-equivalent cost, replies needed, the hidden tests (never shown to
   the agent), the repo's own tests, `tsc`, which file it edited first, and whether it saw a failing
   test before touching `src/`. It also counts permission denials. A run with denials may have been
   stopped by the harness rather than by the skill, so read its `permissionDenials` before judging it.

## The pairs

| Pair | Task (`pairs/<pair>/prompt.md`) | Done when |
|---|---|---|
| brainstorm | "Let shoppers save their cart and come back later" | first message (compare the questions) |
| planning | Saved carts, with the decisions already made; plan only | a plan or ticket file exists |
| tdd | Quantity tiers in the price list, test-first | `pairs/tdd/hidden/` passes |
| debug | Shop owner's report: Studio Monitor shows $1.00. The planted bug is in a shared parser, so a fix in the price list alone fails the hidden coupon tests | `pairs/debug/hidden/` passes |

## Run it

```
node benchmark/run.mjs --selfcheck
node benchmark/run.mjs                                   # all pairs x all packs, Sonnet, 2 at a time
node benchmark/run.mjs --pairs tdd --packs mattpocock --model opus
```

`--selfcheck` proves the benchmark itself is sound (fixture green, the bug and the missing feature
fail the hidden tests, the reference solutions in `pairs/*/reference` pass them). Run it after
editing anything here.

Results go to `results/<date>/`: one JSON per run, `summary.md` (measured), and `scorecards.md`
(written by whoever judges the run). `results/*/raw/` holds full transcripts and diffs and is not
committed. Each run's folder stays in the temp dir (its path is `runDir` in the JSON).

## Adding a pack or a pair

- **Pack:** add it to `packs.json`: its plugin id (installed first), the skill for each pair, and
  any per-repo setup the pack expects (`setup.copyFromPlugin` copies files from the installed plugin;
  `setup.files` writes literal files). Matt Pocock's entry reproduces what
  `/setup-matt-pocock-skills` writes for a local-markdown tracker.
- **Pair:** add `pairs/<name>/prompt.md` (with `{{SKILL}}`), optional `overlay/`, `hidden/` and
  `reference/`, and an entry in `PAIRS` at the top of `run.mjs`.

## Known bias

Your global rules (`~/.claude/rules`, `~/.claude/CLAUDE.md`) still load in every run, and they name
superpowers skills, which gives superpowers a small home advantage.
