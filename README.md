# 🧰 Kit

A personal Claude Code project bootstrapper. One curated `kit.md` file holds
**your** Plugins + Skills cheat-sheet + Hooks + MCPs. A `/kit` command reads it,
detects the current project's stack, and installs the subset whose tags match.
A `/kit-add` command vets new GitHub-sourced entries through a security +
duplicate check before they're added.

**Single-user tool.** No paranoia about your own list — but every NEW entry
sourced from a stranger's GitHub goes through the gates first.

## How it works

```
~/.claude/kit.md              ← YOUR source of truth (edit freely)
        │
        ├─→  /kit              ← installs matching items into current project
        │       │
        │       ▼
        │   <project>/.claude/
        │     - settings.json  (hooks merged)
        │     - KIT_INSTALLED.md  (trail + preferred-skills cheat sheet)
        │
        ├─→  /kit-add <source>  ← 2-stage vet before adding new entries
        │       ├─ Stage 1: Security (whitelist / stars / age / content scan)
        │       └─ Stage 2: Duplicate (same name? same source? functional overlap?)
        │
        └─→  /kit-doctor        ← offline check: does kit.md still match reality?
```

## Quick start

```bash
# 1. Register this plugin as a marketplace
/plugin marketplace add lidor1602/Kit

# 2. Install the kit plugin
/plugin install kit@lidor-skills

# 3. Seed your kit file
cp <plugin-path>/templates/kit.md ~/.claude/kit.md

# 4. In any project, run:
/kit

# 5. Find a cool tool on GitHub? Vet + add it:
/kit-add some-owner/cool-skills

# 6. Every so often, make sure the file hasn't rotted:
/kit-doctor
```

## The kit file format

Six sections, plus an optional seventh. Pick the right one to add to.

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

## 📚 References
| Name | Source | Tags | Why |

## 🧭 Per-project steps (optional)
| Name | Command | Tags | Why |
```

A per-project step is done once per repo. A `/slash` command is printed for you to type; any other command
`/kit` runs in the repo root (`<kit>` = this plugin's folder). See `templates/kit.md` for the full seed file.

## Secret scan

The per-project step `node <kit>/scripts/secret-hook.js` installs a local pre-commit hook that runs
[gitleaks](https://github.com/gitleaks/gitleaks) on the staged changes and blocks a commit holding a secret
(install gitleaks first: `winget install --id Gitleaks.Gitleaks -e`, `brew install gitleaks`). It never touches a
repo's own hooks; the script's header says what it does instead. `templates/kit.md` has the row. A committer can
still pass a finding with a `gitleaks:allow` comment or `.gitleaksignore`, by design.

## Two key model points

1. **Plugins ≠ Skills.** A plugin is an install unit. Each plugin bundles many
   skills. `/kit` installs Plugins; the Skills cheat-sheet is just per-stack
   guidance recorded into each project so future sessions know which sub-skills
   to reach for.

2. **Trust at the right moment.** The kit is yours — installing FROM it is
   pure trust. Adding TO it from a stranger's GitHub is when security checks
   matter. That's where Stage 1/2 of `/kit-add` lives.

## Tags

`always` plus any stack tag: `react`, `vue`, `vite`, `next`, `python`, `django`,
`rust`, `go`, `java`, `kotlin`, `android`, `swift`, `flutter`, `docker`,
`postgres`, `prisma`, `typescript`, `javascript`, `tailwind`, etc. Invent your
own — runner matches strings literally.

## Safety rules

- Never overwrites existing hooks / settings — merges only
- Never writes secret VALUES into `kit.md` (only env-var NAMES)
- Always shows a diff before writing `.claude/settings.json`
- Re-running `/kit` on an unchanged kit is a clean no-op
- `/kit-add` never silently bypasses Stage 1 or Stage 2 verdicts — the user
  must explicitly override

## Grow your kit

Found a cool skill? `/kit-add <owner>/<repo>`. Stopped using one? Delete the
row in `kit.md`. The kit is YOUR loadout — keep it sharp.

## SessionStart reminder hook

If a project has no `KIT_INSTALLED.md`, the plugin's SessionStart hook
injects a reminder so you don't forget to run `/kit` on first contact.
If your `kit.md` is newer than the project's trail, it nudges you to
re-load. If the project's stack no longer matches the trail's newest
`Stack detected:` line (say it gained Python or dropped Vite), it says what
changed (`+python, -vite`) and asks for `/kit` again. Each nudge fires **once**
per project per `kit.md` change and per stack
(flag: `~/.claude/kit-nudged/<project-hash>`, never inside your repo), so a project you deliberately
skip doesn't nag every session. It stays silent in a folder that holds several
repos. Honours `CLAUDE_CONFIG_DIR`.

## Stack detection

`scripts/detect.js` is the one place that turns marker files into tags. `/kit`
and the SessionStart hook both run it, so they can't disagree.

```bash
node scripts/detect.js [dir]   # {"tags":["javascript","react","typescript","vite"]}
                               # {"multiRepo":["active/my-app","active/other-app", ...]}
```

It reads the folder's root and every npm workspace (`package.json` →
`workspaces`, plain folders or `folder/*`, never outside the root). A folder that
isn't inside a git repo, has no marker files of its own, and holds two or more
repos (up to two levels down) is reported as
`multiRepo`; `/kit` then changes nothing and tells you which project folder to
start Claude Code in. Claude Code reads `.claude/settings.json` only from the
folder it starts in, so a loadout written above the repos would never reach them.

## `/kit-doctor`

`kit.md` is a hand-maintained table, and hand-maintained tables rot: a
marketplace moves, a plugin gets installed by hand and never listed, a row
gets added and never installed. `/kit-doctor` (or `npm run doctor`) checks
it against `known_marketplaces.json` / `installed_plugins.json` offline:

- `✗` a row's marketplace ID is wrong (same plugin installed from elsewhere), or a section is missing
- `⚠` listed-but-not-installed, installed-but-not-listed, source/marketplace repo mismatch
- `✓` row resolves and is installed

Run inside a Kit clone, it also warns, with the fix, when the privacy hooks are off or `.privacy-blocklist` is
missing (see "Privacy check").

## Tests

`npm test` — Node's built-in runner, zero dependencies. Covers the
SessionStart hook end-to-end (spawned against throwaway config dirs), the
stack detection against throwaway folders, the doctor's every verdict, and the
privacy check and secret scan (real commits in throwaway repos). The secret-scan
commit tests skip when gitleaks isn't installed; CI installs a pinned copy.

## Privacy check

This repo is public, so a pre-commit and a commit-msg hook (`scripts/privacy-check.js`) block a commit whose
added lines, file names or message contain a path on the G: drive, a common secret format, or a term from
`.privacy-blocklist`. That list is gitignored and stays on your machine: one private term per line (username,
server IP, private repo names), `#` for comments, `!phrase` to allow a phrase that contains a term (such as the
public repo name). Without it every commit is blocked. Turn the hooks on once per clone:

```bash
git config core.hooksPath .githooks
```

## Project status

v3.5.0 — Secret scan: a per-project step installs a gitleaks pre-commit hook, and `/kit` now runs per-project steps that are shell commands (slash commands are still only printed).

v3.4.0 — Privacy check: pre-commit and commit-msg hooks block private data (local blocklist), and `/kit-doctor` warns in a Kit clone when they're off or the list is missing.

v3.3.0 — Shared stack detection (`scripts/detect.js`, reads npm workspaces), `/kit` refuses a folder of repos, and a once-only nudge when a project's stack drifts from its trail.

v3.1.0 — `/kit-doctor` consistency check, once-only session nudge, `CLAUDE_CONFIG_DIR` support, test suite + CI. Patterns borrowed from [ponytail](https://github.com/DietrichGebert/ponytail)'s drift guards.

v3.0.0 — Plugins/Skills split + `/kit-add` 2-stage vetting + rename from "arsenal" to "kit".

Design specs:
- `docs/specs/2026-05-24-kit-v3-design.md` (current)
- `docs/specs/2026-12-08-kit-pods-design.md` (pods: per-project stack loadouts, deferred)
- `docs/specs/2026-05-23-arsenal-design.md` (v2, historical — the project was called "arsenal" at the time)

## The global setup (`setup/`)

Copies of the parts of the setup that aren't plugins: three personal skills (napkin, Hallmark, Unslop), four
reviewer agents, the hook scripts, the global rules and a settings fragment. `setup/README.md` says where
each goes and how to restore them on a fresh machine.

## License

MIT, see `LICENSE` (Copyright (c) 2026 Lidor Jacobshtamm).

Third-party files keep their own license next to them, and `setup/README.md` lists them:
- `setup/skills/napkin/`: MIT, blader.
- `setup/skills/hallmark/`: MIT, Hallmark contributors.
- `setup/skills/unslop/`: CC BY 4.0, Damir Sokolovsky (https://github.com/heydamir/unslop), unmodified.
- `setup/agents/`, `setup/scripts/`, `setup/rules/`: MIT, Affaan Mustafa (everything-claude-code). The rules are modified.
