# Kit

Read `~/.claude/kit.md`, detect the current project's tech stack, install
the matching Plugins / Hooks / MCPs, and write a per-project trail listing the
preferred sub-skills for this stack (from the cheat-sheet section).

This is a **personal bootstrapper**. The user maintains the kit — you do
not audit it, second-guess it, or add things that aren't in it.

## When to Activate

Activate when ANY of these are true:
- User runs `/kit`
- User says: "load kit", "load my loadout", "setup project", "install my skills"
- New project detected (no `.claude/KIT_INSTALLED.md` exists yet) AND user
  starts work AND has `~/.claude/kit.md`

Do NOT activate mid-task or in the middle of unrelated implementation work.

## Reference

The authoritative kit is always `~/.claude/kit.md`.

`kit.md` has SIX sections you must parse:
1. `## 🛡️ Trusted authors` — NOT used by /kit (used by /kit-add)
2. `## 🧱 Plugins` — what to actually install
3. `## ⚙️ Skills cheat-sheet` — per-stack reach-for-these-first guide (recorded, not installed)
4. `## 🪝 Hooks` — to merge into project's `.claude/settings.json`
5. `## 🔌 MCPs` — to merge into `~/.claude/settings.json.mcpServers`
6. `## 📚 References` — non-installable resources (curated lists, design docs). Recorded into trail like cheat-sheet, never auto-installed.

Optional seventh section: `## 🧭 Per-project steps` — commands the user types once per repo
(user-only skills). Printed in Step 8, never run. Skip it if absent.

---

## Step 1 — Locate Kit

Read `~/.claude/kit.md`.

If it does not exist:
- Look for a template at the plugin's `templates/kit.md`.
- Tell the user:
  ```
  No kit found at ~/.claude/kit.md
  Create one from the template:
    cp <plugin-path>/templates/kit.md ~/.claude/kit.md
  Then run /kit again.
  ```
- Exit.

If it exists but the expected sections cannot be parsed, tell the user which
sections were expected and exit. Do not guess.

---

## Step 2 — Parse Kit

### Plugins table
Columns: `Name | Source | Marketplace ID | Tags | Why`
- `Source` is `<owner>/<repo>` for `/plugin marketplace add`
- `Marketplace ID` is the name to use after `@` in `/plugin install` (this is what the marketplace's marketplace.json self-declares as `name`)

### Skills cheat-sheet table
Columns: `Skill | From plugin | Tags | Why`
- These are NOT installed individually. They are recorded into the project trail
  as "preferred skills for this stack" so future sessions know which to reach for.

### Hooks table
Columns: `Name | Event | Matcher | Command | Tags`
- `Event` is one of `PreToolUse`, `PostToolUse`, `Stop`, `SessionStart`, etc.
- `Matcher` is the Claude Code matcher pattern. Pipe `|` is escaped as `\|` in
  markdown tables — restore it during parse.
- `Command` may contain backticks (literal — strip them).

### MCPs table
Columns: `Name | Command | Env (secrets) | Tags`
- `Env (secrets)` is comma-separated env var NAMES. `—` or empty means none.

### References table
Columns: `Name | Source | Tags | Why`
- These are NOT installed. They are recorded into the project trail
  as "reference resources available for this stack" so future sessions know
  they exist and what they're for. Treat exactly like the Skills cheat-sheet.

### Per-project steps table (optional)
Columns: `Name | Command | Tags | Why`
- `Command` is what the user types (a slash command). Never run it yourself.

Skip rows with empty `Name`. Trim whitespace from every cell.

### Opt-in tags (never auto-detected)

Some tags are explicitly opt-in — they never appear in the detected-tags set
from Step 3 even if matched by file presence. These exist so the user can
manually include heavyweight items via `pick` without them triggering on every
project. Treat these tags as "skipped by default, includable via /kit pick":
- `big-codebase` — for tools that only earn their keep on large multi-module repos

---

## Step 3 — Detect Stack

Read these files from the project root (skip absent):
- `package.json`, `tsconfig.json`, `next.config.js`, `next.config.ts`
- `vite.config.ts`, `vite.config.js`, `tailwind.config.js`, `tailwind.config.ts`
- `requirements.txt`, `pyproject.toml`, `manage.py`
- `Cargo.toml`, `go.mod`, `pom.xml`, `build.gradle`, `build.gradle.kts`
- `pubspec.yaml`, `Package.swift`
- `docker-compose.yml`, `docker-compose.yaml`
- `prisma/schema.prisma`

Also check directories: `src/components/`, `src/pages/`, `src/app/`

Build the **detected tags** set using this mapping:

| Trigger | Tag(s) added |
|---|---|
| `package.json` exists | `javascript` |
| `tsconfig.json` exists | `typescript` |
| `package.json` mentions `"react"` | `react` |
| `package.json` mentions `"vue"` | `vue` |
| `package.json` mentions `"svelte"` | `svelte` |
| `next.config.*` | `next`, `react` |
| `vite.config.*` | `vite` |
| `tailwind.config.*` | `tailwind` |
| `requirements.txt` OR `pyproject.toml` | `python` |
| `manage.py` | `django`, `python` |
| `Cargo.toml` | `rust` |
| `go.mod` | `go` |
| `pom.xml` OR `build.gradle` (no Android) | `java` |
| `build.gradle.kts` + `com.android.application` plugin | `kotlin`, `android` |
| `pubspec.yaml` | `flutter`, `dart` |
| `Package.swift` | `swift` |
| `docker-compose.*` | `docker` |
| `prisma/schema.prisma` | `prisma`, `postgres` |

Always add the implicit tag `always`.

---

## Step 4 — Filter Kit by Tags

For each row in each section:
- Parse its tag list.
- If ANY of its tags appears in the detected-tags set, **include** it.
- Otherwise, **skip** it.

Count matched/skipped for each of: Plugins, Skills, Hooks, MCPs.

---

## Step 5 — Present the Plan

Render this block (substitute values):

```
╔═══════════════════════════════════════════════════════════╗
║  🧰 KIT → <project-folder-name>                            ║
║  Detected: <comma-separated tags, omitting "always">       ║
╚═══════════════════════════════════════════════════════════╝

🧱  <N> PLUGINS match
  ✓ <name>                  [<tags>]      <why>
  ...

⚙️  <N> PREFERRED SKILLS  (recorded, not installed — already inside plugins)
  • <skill>                 [<tags>]      <why>
  ...

🪝  <N> HOOKS match
  ✓ <name>                  [<tags>]      <event> → <command (truncated)>
  ...

🔌  <N> MCPs match
  ✓ <name>                  [<tags>]      <command>
  ...

📚  <N> REFERENCES match  (recorded, not installed — external resources)
  • <name>                  [<tags>]      <why>
  ...

⏭️  <N> items don't match this stack — skipped

Install all? [Y / n / pick]
```

- `✓` = will install (not already present)
- `•` = will record but not install (skills cheat-sheet entries)
- `◯` = already installed (will skip)
- If a section has 0 matches, OMIT the whole section header

Wait for user answer:
- `Y` / `y` / empty → install everything shown with ✓
- `n` / `N` → abort with "No changes." and exit
- `pick` → walk each ✓ item one at a time as `[1] <name> — install? (Y/n)`,
  collect kept set, then proceed

---

## Step 6 — Install (per type)

### 6a. Plugins (the actual install unit for skills)

For each Plugins row:
1. Check if `<name>@<marketplace-id>` is already in installed plugins. If yes,
   mark as already installed and skip.
2. Check if the marketplace is already registered. If not, run:
   ```
   /plugin marketplace add <Source>
   ```
3. Install:
   ```
   /plugin install <Name>@<Marketplace ID>
   ```
4. Verify by re-listing plugins. If install failed, report the error and
   continue with the next plugin. Do not abort the entire run.

### 6b. Hooks

For each matched Hooks row:
1. Read `<project>/.claude/settings.json`. If absent, start with `{}`.
2. Ensure `hooks.<Event>` is an array.
3. Build the hook entry:
   ```json
   {
     "matcher": "<Matcher>",
     "hooks": [
       { "type": "command", "command": "<Command>" }
     ]
   }
   ```
4. Idempotency: if an existing entry has the same `matcher` AND contains a hook
   with the same `command`, skip.
5. Otherwise, append. Never overwrite or delete an existing entry.
6. Show the user a diff of the new `.claude/settings.json` before writing.
7. Write the merged file.

### 6c. MCPs

For each matched MCPs row:
1. Read `~/.claude/settings.json`. If absent, start with `{}`.
2. Ensure `mcpServers` is an object.
3. Idempotency: if `mcpServers[<Name>]` exists AND its `command` matches, skip.
4. For each env var in `Env (secrets)`:
   - If the var is already set on the user's machine (`process.env`), use it.
   - Otherwise, prompt: `Enter <ENV_VAR> for MCP "<name>" (empty = skip MCP):`
   - Empty input → skip this MCP entirely (no partial install).
5. Build the entry; show the user a diff (mask secret VALUES as `***`); write.

---

## Step 7 — Write the Trail (includes preferred skills cheat-sheet)

Write `<project>/.claude/KIT_INSTALLED.md`:

```markdown
# Kit loadout — <YYYY-MM-DD>

Installed via /kit from ~/.claude/kit.md

Stack detected: <comma-separated tags>

## 🧱 Plugins installed this run
- <name>@<marketplace-id> — <why>

## 🧱 Plugins already present (skipped)
- <name>@<marketplace-id>

## ⚙️ Preferred skills for this stack
(These are already available inside the installed plugins. Reach for them first
when working in this project.)

- **superpowers:brainstorming** — Design before building
- **frontend-patterns** — UI patterns + a11y
- **e2e-testing** — Playwright wiring
- ...

## 🪝 Hooks merged into .claude/settings.json
- <name> (<event> / <matcher>)

## 🔌 MCPs merged into ~/.claude/settings.json
- <name>

## 📚 References available for this stack
(External resources, not installed. Pull what you need into the project when relevant.)

- **<name>** — `<source>` — <why>

## To update
Edit `~/.claude/kit.md`, re-run `/kit`.
```

If the file already exists, prepend the new entry — never overwrite history.

---

## Step 8 — Report

Final compact summary to the user:

```
✓ Kit loaded.
   Plugins:  N installed, M already present
   Skills:   N preferred skills recorded for stack
   Hooks:    N installed, M already present
   MCPs:     N installed, M already present
   Trail:    .claude/KIT_INSTALLED.md
```

Then, for each matched Per-project steps row, print one line for the user to act on:

```
→ Type in this repo once: <Command>   (<Why>)
```

---

## Rules (Non-Negotiable)

- **NEVER install anything not in `~/.claude/kit.md`** — no implicit additions.
- **NEVER install individual skills as plugins** — skills come bundled inside plugins (Plugins table). The Skills cheat-sheet is recorded, not installed.
- **NEVER overwrite existing hooks or settings.json entries** — merge only.
- **NEVER write a secret VALUE into `kit.md`** — only env-var NAMES.
- **NEVER skip the diff preview** before writing settings.json files.
- **NEVER silently skip a failure** — report what failed and why.
- **ALWAYS show what matched, what didn't, and what's already installed** in Step 5.
- **ALWAYS make `/kit` idempotent** — re-running on an unchanged kit + project must be a clean no-op.
