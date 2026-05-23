# 🔫 Arsenal

A personal Claude Code project bootstrapper. One curated `arsenal.md` file holds
**your** Skills + Hooks + MCPs. A `/load-arsenal` command reads it, detects the
current project's stack, and installs the subset whose tags match.

**Single-user tool.** No public-marketplace security audits — you trust your own
list. That's the entire premise.

## How it works

```
~/.claude/arsenal.md          ←  YOUR source of truth (edit freely)
        │
        ▼
   /load-arsenal              ←  reads arsenal + detects stack + installs
        │
        ▼
<project>/.claude/            ←  skills, hooks, MCPs installed
       ARSENAL_INSTALLED.md   ←  record of what got installed and why
```

## Quick start

```bash
# 1. Register this plugin as a marketplace
/plugin marketplace add lidor1602/Setup-Project

# 2. Install the arsenal plugin
/plugin install arsenal@lidor-skills

# 3. Seed your arsenal file
cp <plugin-path>/templates/arsenal.md ~/.claude/arsenal.md
# (or write one from scratch — see template for the format)

# 4. In any project, run:
/load-arsenal
```

## The arsenal file format

Three markdown tables. One row per item. Tags drive what installs where.

```markdown
## ⚙️ Skills
| Name | Source | Tags | Why |
|------|--------|------|-----|
| superpowers | obra/superpowers | always | Brainstorm → plan → TDD |
| frontend-patterns | affaan-m/everything-claude-code | react, vue | UI patterns |

## 🪝 Hooks
| Name | Event | Matcher | Command | Tags |
|------|-------|---------|---------|------|
| prettier-on-save | PostToolUse | Write|Edit | `npx prettier --write "$FILE"` | typescript |

## 🔌 MCPs
| Name | Command | Env (secrets) | Tags |
|------|---------|---------------|------|
| context7 | `npx -y @upstash/context7-mcp` | — | always |
```

See `templates/arsenal.md` for the full seed file.

## Tags

- `always` — installs on every project
- Stack tags — `react`, `vue`, `vite`, `next`, `python`, `django`, `rust`, `go`,
  `java`, `kotlin`, `android`, `swift`, `flutter`, `docker`, `postgres`, `prisma`,
  `typescript`, `javascript`, `tailwind`

A row can have multiple tags. If any tag matches the detected stack, it installs.

## Safety rules

- Never overwrites existing hooks / settings — merges only
- Never writes secret VALUES into `arsenal.md` (only env-var NAMES)
- Always shows a diff before writing `.claude/settings.json`
- Re-running `/load-arsenal` on an unchanged arsenal is a clean no-op
- Only installs what's in YOUR arsenal — never suggests or adds anything implicitly

## Grow your arsenal

Found a cool skill? Add a row. Stopped using one? Delete it. The arsenal is YOUR
secret weapon — keep it sharp.

## Project status

v2.0.0 — full rewrite of the original `setup-project` plugin. Design spec at
`docs/specs/2026-05-23-arsenal-design.md`.

## License

MIT.
