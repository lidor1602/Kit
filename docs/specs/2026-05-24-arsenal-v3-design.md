# Arsenal v3 — Plugins/Skills split + `/arsenal-add` gates

**Date:** 2026-05-24
**Author:** Lidor
**Status:** Approved (design phase) — implementation in progress
**Builds on:** `2026-05-23-arsenal-design.md` (v2)

---

## Why v3

Two problems surfaced after v2 shipped:

1. **Plugin-vs-Skill confusion.** v2's `arsenal.md` listed individual skills
   (e.g. `frontend-patterns`, `python-patterns`) as if each was a separate
   `/plugin install` unit. They aren't — Claude Code marketplaces ship monolithic
   PLUGINS that bundle many skills. Both `superpowers` (14 skills) and
   `everything-claude-code` (125 skills) are single plugins. v2's install
   primitive would have failed on 73 of its 80 skill rows.

2. **No vetting for new additions from GitHub.** v1 had a security model
   (whitelist + stars + injection scan) but applied it at the wrong moment
   (per-install). v2 dropped it entirely. The right moment is **when adding a
   new entry from a stranger's GitHub** — paranoia when *acquiring*, trust when
   *installing*.

## Changes

### 1. Arsenal file restructure

New sections (in order):
1. `## 🛡️ Trusted authors` — owners whose repos auto-pass Stage 1
2. `## 🧱 Plugins` — install units; what `/load-arsenal` actually installs
3. `## ⚙️ Skills cheat-sheet` — per-stack reach-for-these-first guide; recorded
   into project trail, never installed individually
4. `## 🪝 Hooks` (unchanged)
5. `## 🔌 MCPs` (unchanged)

### 2. `load-arsenal` runner

- Install primitive for skills now installs PLUGINS, not individual skills.
- New step writes a "Preferred skills for this stack" list into
  `<project>/.claude/ARSENAL_INSTALLED.md` so future Claude sessions know which
  sub-skills to reach for first.
- Render shows skill rows with `•` (recorded) instead of `✓` (installed) so
  the user understands the distinction.

### 3. New `/arsenal-add` command + `arsenal-add` skill

Two gates run in order before any row is appended:

**Stage 1 — Security**
- Trusted-author auto-pass (skip rest if owner is whitelisted)
- GitHub API metadata: stars, age, license, archived, last push
- Threshold checks (`thresholds.md`):
  - stars < 500 → warn; stars < 100 → block
  - age < 14d → warn; age < 1d → block
  - stale (>365d no push) → warn
  - archived → warn
  - no license → warn
- Content scan against `security-patterns.md`:
  - Critical: prompt injection, secret exfil, network exfil, perm escalation,
    destructive ops, overly broad triggers
  - Warning: external fetches, FS writes outside project, dynamic exec,
    telemetry, unauthorized git ops

**Stage 2 — Duplicate**
- Hard dupe (same `Name` OR same `Source`/`Command`) → block
- Soft overlap (overlapping tags + similar function or same matcher) → warn
- Side-by-side view of the existing vs proposed row

**Verdict & override:**
- ✅ PASS: append (with diff preview)
- ⚠️ REVIEW NEEDED: surface findings + `[a]dd anyway / [e]dit / [n]o`
- ❌ BLOCKED: surface findings + `[o]verride / [n]o` (logs to
  `~/.claude/arsenal-overrides.log` for audit)

### 4. SessionStart hook (unchanged from v2)

Same `check-arsenal.js`. Still reminds on missing/stale trail.

## File layout

```
~/.claude/arsenal.md                 ← YOUR file (now with 5 sections)
~/.claude/arsenal-overrides.log      ← audit log of any /arsenal-add overrides

G:\Claude\active\setup-project\
  ├── .claude-plugin/
  │   ├── plugin.json                (skills: [load-arsenal, arsenal-add])
  │   └── marketplace.json           (v3.0.0)
  ├── commands/
  │   ├── load-arsenal.md            (unchanged)
  │   └── arsenal-add.md             (NEW)
  ├── skills/
  │   ├── load-arsenal/SKILL.md      (updated for plugin install)
  │   └── arsenal-add/               (NEW)
  │       ├── SKILL.md
  │       ├── security-patterns.md
  │       └── thresholds.md
  ├── hooks/
  │   ├── hooks.json                 (unchanged)
  │   └── check-arsenal.js           (unchanged)
  ├── templates/arsenal.md           (5-section template)
  └── docs/specs/
      ├── 2026-05-23-arsenal-design.md       (v2, kept)
      └── 2026-05-24-arsenal-v3-design.md    (this doc)
```

## Out of scope (v3)

- LLM-judged similarity in Stage 2 beyond rule-based heuristics (could improve later)
- Auto-revoke / quarantine of overridden installs that turn out malicious
- Per-marketplace key/signature verification (Claude Code doesn't expose this yet)
- Multi-stack / monorepo detection (deferred from v2)
- Auto-update of plugin versions

## Success criteria

- `/load-arsenal` on financewhere correctly installs `superpowers`,
  `everything-claude-code`, `claude-mem` (one install each, not 80) and writes
  a preferred-skills trail for the React+Vite+TS stack
- `/arsenal-add anthropics/some-new-skill` auto-passes Stage 1 (trusted),
  runs Stage 2, appends row on confirm
- `/arsenal-add randomstranger/unknown-skill` produces both Stage 1 warnings
  AND a clear go/no-go prompt
- `/arsenal-add affaan-m/everything-claude-code` produces hard duplicate block
  (already in arsenal) — no override needed, just clear refusal

## Non-goals

- Replicating Snyk-style continuous vulnerability scanning
- Building a community-shared arsenal (this is personal by design)
