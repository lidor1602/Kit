# Arsenal — Design Spec

**Date:** 2026-05-23
**Author:** Lidor
**Status:** Approved (design phase)
**Replaces:** Setup_Project v1.0.0

---

## Purpose

A personal Claude Code project bootstrapper. One curated `arsenal.md` file holds your hand-picked Skills, Hooks, and MCPs. A `/load-arsenal` command reads it, detects the current project's stack, and installs everything tagged for that stack.

**Single-user (you).** No public marketplace audits, no star checks, no security scanning of strangers' code. You trust your own list — that's the whole premise.

## Why this design replaces Setup_Project v1

The original Setup_Project was a public skill installer with three layers of security audit (whitelist + star count + SKILL.md injection scan). Problems:

- Star counts in `stack-mapper.md` were fabricated (141k for everything-claude-code etc. — implausible)
- Snyk "ToxicSkills" citation was unverifiable
- 2000-star threshold blocked many legitimate small skills
- Heavy maintenance (whitelist, mapper, patterns all needed updating per skill)
- Wrong scope — it was solving the *public installer* problem when what's actually needed is *your personal loadout*

Net result: same outcome (your projects come pre-loaded), ~70% less code, ~95% less maintenance.

## Core Concepts

### The Arsenal File: `~/.claude/arsenal.md`

A single markdown file. Three tables (Skills, Hooks, MCPs). One row per item. Tags determine which items apply to which project stacks.

- Lives globally in `~/.claude/`
- You hand-edit it freely
- New finds → add a row
- Outdated tools → delete a row
- Source of truth for `/load-arsenal`

### The Runner: `/load-arsenal`

A Claude Code command that:

1. Detects the current project's stack (reads `package.json`, `Cargo.toml`, `go.mod`, etc.)
2. Reads `~/.claude/arsenal.md`
3. Filters entries where `tags` matches the detected stack OR is `always`
4. Presents the filtered list (action-first, no bloat)
5. On user confirmation, installs each item using its type-specific primitive
6. Writes `.claude/ARSENAL_INSTALLED.md` to the project root

## File Format

```markdown
# 🔫 Lidor's Arsenal

My curated Claude Code loadout. Edit freely.

## ⚙️ Skills

| Name | Source | Tags | Why |
|------|--------|------|-----|
| superpowers | obra/superpowers | always | Brainstorm → plan → TDD |
| frontend-patterns | affaan-m/everything-claude-code | react, vue, vite | UI patterns + a11y |
| python-patterns | affaan-m/everything-claude-code | python | PEP 8, type hints, idioms |

## 🪝 Hooks

| Name | Event | Matcher | Command | Tags |
|------|-------|---------|---------|------|
| prettier-on-save | PostToolUse | Write\|Edit | `npx prettier --write "$FILE"` | typescript, react |
| black-on-save | PostToolUse | Write\|Edit | `python -m black "$FILE"` | python |

## 🔌 MCPs

| Name | Command | Env (secrets) | Tags |
|------|---------|---------------|------|
| context7 | `npx -y @upstash/context7-mcp` | — | always |
| github | `npx -y @modelcontextprotocol/server-github` | `GITHUB_TOKEN` | always |
```

### Tags

- `always` = goes into every project regardless of stack
- Stack tags: `react`, `vue`, `vite`, `next`, `python`, `django`, `rust`, `go`, `java`, `spring`, `typescript`, `javascript`, `flutter`, `swift`, `android`, `kotlin`, `docker`, `postgres`, `prisma`
- A row can have multiple comma-separated tags

### Stack Detection (used by runner to match tags)

| File present | Tags added |
|---|---|
| `package.json` + `tsconfig.json` | `typescript`, `javascript` |
| `next.config.*` | `next`, `react` |
| `vite.config.*` | `vite` |
| `tailwind.config.*` | `tailwind` |
| `src/components/` + react in package.json | `react` |
| `requirements.txt` / `pyproject.toml` | `python` |
| `manage.py` | `django` |
| `Cargo.toml` | `rust` |
| `go.mod` | `go` |
| `pom.xml` / `build.gradle` | `java` |
| `pubspec.yaml` | `flutter` |
| `Package.swift` | `swift` |
| `*.gradle.kts` with Android plugin | `kotlin`, `android` |
| `docker-compose.yml` | `docker` |
| `prisma/schema.prisma` | `prisma`, `postgres` |

## Install Primitives

| Type | Mechanism | Idempotency |
|------|-----------|-------------|
| Skill | `/plugin marketplace add <owner>/<repo>` (if needed) + `/plugin install <skill>@<marketplace>` | Skip if already installed |
| Hook | Read `.claude/settings.json`, merge hook JSON under `hooks.<Event>`, write back. Never overwrite existing hooks. | Skip if same matcher+command exists |
| MCP | Read `~/.claude/settings.json`, merge under `mcpServers.<name>`. If `env` secrets are required, prompt inline (`Enter GITHUB_TOKEN:`). Never write secret values to arsenal.md. | Skip if same name+command exists |

## Runner UX

```
╔═══════════════════════════════════════════════════════════╗
║  🔫 ARSENAL → financewhere                                 ║
║  Detected: React + Vite + TypeScript                       ║
╚═══════════════════════════════════════════════════════════╝

⚙️  3 SKILLS match
  ✓ superpowers              [always]      Brainstorm → plan → TDD
  ✓ frontend-patterns        [react,vite]  UI patterns + a11y
  ✓ e2e-testing              [react,vite]  Playwright wiring

🪝  1 HOOK matches
  ✓ prettier-on-save         [typescript]  PostToolUse → npx prettier

🔌  2 MCPs match
  ✓ context7                 [always]      Docs lookup
  ✓ playwright               [react,vite]  Browser automation

⏭️  6 items in arsenal don't match — skipped

Install all? [Y / n / pick]
```

- **Y** → installs everything shown
- **n** → abort, no changes
- **pick** → interactive checkbox: toggle each item, then install only the kept ones

## Output Trail

After install, runner writes `.claude/ARSENAL_INSTALLED.md`:

```markdown
# Arsenal loadout — 2026-05-23

Installed via /load-arsenal from ~/.claude/arsenal.md

Skills:  superpowers, frontend-patterns, e2e-testing
Hooks:   prettier-on-save
MCPs:    context7, playwright

To update: edit ~/.claude/arsenal.md, re-run /load-arsenal.
```

## Safety Rules (non-negotiable)

- NEVER overwrite existing hooks or settings.json entries → JSON merge only
- NEVER write a secret value into `arsenal.md` (only the name of the required env var)
- ALWAYS show the final settings.json diff before writing it
- ALWAYS skip items already installed (no duplicate work, no surprise overwrites)
- ALWAYS abort if any required input (a secret) is refused
- NEVER install anything not in `arsenal.md` (no implicit additions)

## File Layout

```
~/.claude/arsenal.md                           # YOUR source of truth
~/.claude/plugins/.../arsenal/                 # plugin install location
   ├── .claude-plugin/
   │   ├── plugin.json
   │   └── marketplace.json
   ├── commands/load-arsenal.md                # `/load-arsenal` entry point
   ├── skills/load-arsenal/SKILL.md            # the runner brain
   ├── templates/arsenal.md                    # seed template for new users
   └── README.md

<project>/.claude/ARSENAL_INSTALLED.md         # written per-project after install
```

## Out of Scope (v1)

- Public marketplace publishing (you can; not required)
- Multi-stack/monorepo detection (one stack per project for now)
- Uninstall / sync mode (one-way install only)
- CLAUDE.md template generation (deferred)
- Auto-update of arsenal entries (manual edit only — that's the point)

## Naming

- Repo dir stays `AI Project/Setup_Project/` (git remote unchanged)
- Plugin name in `plugin.json`: `arsenal`
- Command: `/load-arsenal`
- Skill: `load-arsenal`
- File: `~/.claude/arsenal.md`

## Success Criteria

- `/load-arsenal` works end-to-end on financewhere (React+Vite+TypeScript): detects stack, matches arsenal entries, installs cleanly, writes trail file
- Re-running `/load-arsenal` on same project is a no-op (idempotent)
- Adding a row to `arsenal.md` and re-running installs only the new item
- No `arsenal.md` present → runner prints "create one at `~/.claude/arsenal.md` (template at `templates/arsenal.md`)" and exits
