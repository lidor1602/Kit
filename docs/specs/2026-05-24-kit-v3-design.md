# Kit v3 — Plugins/Skills split + `/kit-add` gates

**Date:** 2026-05-24
**Author:** Lidor
**Status:** Approved + implemented
**Renames:** Project was called "arsenal" in v2 (`2026-05-23-arsenal-design.md`). Renamed to "kit" in v3 for clarity (less aggressive, more universal). All file paths/commands/strings updated accordingly.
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

### 1. Kit file restructure

New sections (in order) in `~/.claude/kit.md`:
1. `## 🛡️ Trusted authors` — owners whose repos auto-pass Stage 1
2. `## 🧱 Plugins` — install units; what `/kit` actually installs
3. `## ⚙️ Skills cheat-sheet` — per-stack reach-for-these-first guide; recorded
   into project trail, never installed individually
4. `## 🪝 Hooks` (unchanged)
5. `## 🔌 MCPs` (unchanged)

### 2. `kit` runner

- Install primitive for skills now installs PLUGINS, not individual skills.
- New step writes a "Preferred skills for this stack" list into
  `<project>/.claude/KIT_INSTALLED.md` so future Claude sessions know which
  sub-skills to reach for first.
- Render shows skill rows with `•` (recorded) instead of `✓` (installed) so
  the user understands the distinction.

### 3. New `/kit-add` command + `kit-add` skill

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
  `~/.claude/kit-overrides.log` for audit)

### 4. SessionStart hook (unchanged behavior, renamed file)

`hooks/check-kit.js`. Still reminds on missing/stale trail.

## File layout

```
~/.claude/kit.md                     ← YOUR file (5 sections)
~/.claude/kit-overrides.log          ← audit log of any /kit-add overrides

kit/
  ├── .claude-plugin/
  │   ├── plugin.json                (skills: [kit, kit-add])
  │   └── marketplace.json           (v3.0.0)
  ├── commands/
  │   ├── kit.md
  │   └── kit-add.md
  ├── skills/
  │   ├── kit/SKILL.md
  │   └── kit-add/
  │       ├── SKILL.md
  │       ├── security-patterns.md
  │       └── thresholds.md
  ├── hooks/
  │   ├── hooks.json                 (references check-kit.js)
  │   └── check-kit.js
  ├── templates/kit.md
  └── docs/specs/
      ├── 2026-05-23-arsenal-design.md       (v2 — historical, kept as-is)
      └── 2026-05-24-kit-v3-design.md        (this doc)
```

## Renamed terminology (arsenal → kit)

| Old | New |
|---|---|
| 🔫 arsenal | 🧰 kit |
| `~/.claude/arsenal.md` | `~/.claude/kit.md` |
| `/load-arsenal` | `/kit` |
| `/arsenal-add` | `/kit-add` |
| Plugin name `arsenal` | `kit` |
| Skill names `load-arsenal`, `arsenal-add` | `kit`, `kit-add` |
| `ARSENAL_INSTALLED.md` | `KIT_INSTALLED.md` |
| `~/.claude/arsenal-overrides.log` | `~/.claude/kit-overrides.log` |
| `hooks/check-arsenal.js` | `hooks/check-kit.js` |
| Local dir `setup-project` → `kit` | renamed for consistency |
| GitHub repo `Setup-Project` → `Kit` (private) | renamed + made private |

## Out of scope (v3)

- LLM-judged similarity in Stage 2 beyond rule-based heuristics (could improve later)
- Auto-revoke / quarantine of overridden installs that turn out malicious
- Per-marketplace key/signature verification (Claude Code doesn't expose this yet)
- Multi-stack / monorepo detection (deferred from v2)
- Auto-update of plugin versions

## Success criteria

- `/kit` on a React+Vite+TypeScript project correctly installs `superpowers`,
  `everything-claude-code`, `claude-mem` (one install each, not 80) and writes
  a preferred-skills trail for the React+Vite+TS stack
- `/kit-add anthropics/some-new-skill` auto-passes Stage 1 (trusted),
  runs Stage 2, appends row on confirm
- `/kit-add randomstranger/unknown-skill` produces both Stage 1 warnings
  AND a clear go/no-go prompt
- `/kit-add affaan-m/everything-claude-code` produces hard duplicate block
  (already in kit) — no override needed, just clear refusal

## Non-goals

- Replicating Snyk-style continuous vulnerability scanning
- Building a community-shared kit (this is personal by design)
