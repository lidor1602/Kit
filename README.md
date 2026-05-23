# 🔫 Arsenal

A personal Claude Code project bootstrapper. One curated `arsenal.md` file holds
**your** Plugins + Skills cheat-sheet + Hooks + MCPs. A `/load-arsenal` command
reads it, detects the current project's stack, and installs the subset whose
tags match. A `/arsenal-add` command vets new GitHub-sourced entries through a
security + duplicate check before they're added.

**Single-user tool.** No paranoia about your own list — but every NEW entry
sourced from a stranger's GitHub goes through the gates first.

## How it works

```
~/.claude/arsenal.md          ← YOUR source of truth (edit freely)
        │
        ├─→  /load-arsenal     ← installs matching items into current project
        │       │
        │       ▼
        │   <project>/.claude/
        │     - settings.json  (hooks merged)
        │     - ARSENAL_INSTALLED.md  (trail + preferred-skills cheat sheet)
        │
        └─→  /arsenal-add <source>  ← 2-stage vet before adding new entries
                ├─ Stage 1: Security (whitelist / stars / age / content scan)
                └─ Stage 2: Duplicate (same name? same source? functional overlap?)
```

## Quick start

```bash
# 1. Register this plugin as a marketplace
/plugin marketplace add lidor1602/Setup-Project

# 2. Install the arsenal plugin
/plugin install arsenal@lidor-skills

# 3. Seed your arsenal file
cp <plugin-path>/templates/arsenal.md ~/.claude/arsenal.md

# 4. In any project, run:
/load-arsenal

# 5. Find a cool tool on GitHub? Vet + add it:
/arsenal-add some-owner/cool-skills
```

## The arsenal file format

Five sections. Pick the right one to add to.

```markdown
## 🛡️ Trusted authors
| Owner | Trust reason |

## 🧱 Plugins
| Name | Source | Marketplace ID | Tags | Why |

## ⚙️ Skills cheat-sheet
| Skill | From plugin | Tags | Why |

## 🪝 Hooks
| Name | Event | Matcher | Command | Tags |

## 🔌 MCPs
| Name | Command | Env (secrets) | Tags |
```

See `templates/arsenal.md` for the full seed file.

## Two key model points

1. **Plugins ≠ Skills.** A plugin is an install unit. Each plugin bundles many
   skills. `/load-arsenal` installs Plugins; the Skills cheat-sheet is just
   per-stack guidance recorded into each project so future sessions know which
   sub-skills to reach for.

2. **Trust at the right moment.** The arsenal is yours — installing FROM it is
   pure trust. Adding TO it from a stranger's GitHub is when security checks
   matter. That's where Stage 1/2 of `/arsenal-add` lives.

## Tags

`always` plus any stack tag: `react`, `vue`, `vite`, `next`, `python`, `django`,
`rust`, `go`, `java`, `kotlin`, `android`, `swift`, `flutter`, `docker`,
`postgres`, `prisma`, `typescript`, `javascript`, `tailwind`, etc. Invent your
own — runner matches strings literally.

## Safety rules

- Never overwrites existing hooks / settings — merges only
- Never writes secret VALUES into `arsenal.md` (only env-var NAMES)
- Always shows a diff before writing `.claude/settings.json`
- Re-running `/load-arsenal` on an unchanged arsenal is a clean no-op
- `/arsenal-add` never silently bypasses Stage 1 or Stage 2 verdicts — the user
  must explicitly override

## Grow your arsenal

Found a cool skill? `/arsenal-add <owner>/<repo>`. Stopped using one? Delete the
row in `arsenal.md`. The arsenal is YOUR secret weapon — keep it sharp.

## SessionStart reminder hook

If a project has no `ARSENAL_INSTALLED.md`, the plugin's SessionStart hook
injects a reminder so you don't forget to run `/load-arsenal` on first contact.
If your `arsenal.md` is newer than the project's trail, it nudges you to
re-load. Otherwise silent.

## Project status

v3.0.0 — Plugins/Skills split + `/arsenal-add` 2-stage vetting.

Design spec: `docs/specs/2026-05-24-arsenal-v3-design.md` (this rework) and
the original at `docs/specs/2026-05-23-arsenal-design.md`.

## License

MIT.
