# Load Arsenal

Read the user's personal `~/.claude/arsenal.md`, detect the current project's
tech stack, and install the subset of skills/hooks/MCPs whose tags match.

This is a **personal bootstrapper**. The user maintains the arsenal — you do not
audit it, second-guess it, or add things that aren't in it.

## When to Activate

Activate when ANY of these are true:
- User runs `/load-arsenal`
- User says: "load arsenal", "load my loadout", "setup project", "install my skills"
- New project detected (no `.claude/ARSENAL_INSTALLED.md` exists yet) AND user starts work AND has `~/.claude/arsenal.md`

Do NOT activate mid-task or in the middle of unrelated implementation work.

## Reference Files

Before starting, read these from your skill directory if present:
- `stack-detection.md` — extended stack detection rules (optional helper)
- `install-primitives.md` — exact mechanics per item type (optional helper)

The authoritative arsenal is always `~/.claude/arsenal.md`. Do not use any
hardcoded list of skills in this SKILL.md as a fallback.

---

## Step 1 — Locate Arsenal

Read `~/.claude/arsenal.md`.

If it does not exist:
- Look for a template at the plugin's `templates/arsenal.md`.
- Tell the user:
  ```
  No arsenal found at ~/.claude/arsenal.md
  Create one from the template:
    cp <plugin-path>/templates/arsenal.md ~/.claude/arsenal.md
  Then run /load-arsenal again.
  ```
- Exit.

If it exists but cannot be parsed (no Skills/Hooks/MCPs tables found):
- Tell the user what was expected and exit. Do not guess.

---

## Step 2 — Parse Arsenal

The file has three sections, each with a markdown table:

### Skills table
Columns: `Name | Source | Tags | Why`
- `Source` is a GitHub `owner/repo` path (e.g., `obra/superpowers`)
- `Tags` is a comma-separated list (e.g., `react, vite, typescript`)

### Hooks table
Columns: `Name | Event | Matcher | Command | Tags`
- `Event` is one of: `PreToolUse`, `PostToolUse`, `Stop`, `SessionStart`, etc.
- `Matcher` is the Claude Code matcher pattern (e.g., `Write|Edit`, `Bash(git commit*)`)
- `Command` is the shell command. Backticks in the cell are literal — strip them.

### MCPs table
Columns: `Name | Command | Env (secrets) | Tags`
- `Command` is the shell command to start the MCP server (e.g., `npx -y @upstash/context7-mcp`)
- `Env (secrets)` is comma-separated env var names. `—` or empty means none.

Skip rows with empty/missing `Name`. Trim whitespace from every cell.

---

## Step 3 — Detect Stack

Read these files from the project root (skip if absent):
- `package.json`, `tsconfig.json`, `next.config.js`, `next.config.ts`
- `vite.config.ts`, `vite.config.js`, `tailwind.config.js`, `tailwind.config.ts`
- `requirements.txt`, `pyproject.toml`, `manage.py`
- `Cargo.toml`, `go.mod`, `pom.xml`, `build.gradle`, `build.gradle.kts`
- `pubspec.yaml`, `Package.swift`
- `docker-compose.yml`, `docker-compose.yaml`
- `prisma/schema.prisma`

Also check directories: `src/components/`, `src/pages/`, `src/app/`

Build the set of **detected tags** using this mapping (add a tag if its trigger matches):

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

Always add the implicit tag `always`. It matches every project.

---

## Step 4 — Filter Arsenal by Tags

For each item in each table:
- Parse its tag list.
- If ANY of its tags appears in the detected-tags set, **include** it.
- Otherwise, **skip** it.

Count: matched, skipped.

---

## Step 5 — Present the Plan

Render a single block in this exact shape (substitute values):

```
╔═══════════════════════════════════════════════════════════╗
║  🔫 ARSENAL → <project-folder-name>                        ║
║  Detected: <comma-separated tags, omitting "always">       ║
╚═══════════════════════════════════════════════════════════╝

⚙️  <N> SKILLS match
  ✓ <name>                  [<tags>]      <why>
  ...

🪝  <N> HOOKS match
  ✓ <name>                  [<tags>]      <event> → <command>
  ...

🔌  <N> MCPs match
  ✓ <name>                  [<tags>]      <command>
  ...

⏭️  <N> items in arsenal don't match — skipped

Install all? [Y / n / pick]
```

- Use ✓ for items NOT already installed (will install)
- Use • for items ALREADY installed (will skip — detected per Step 6 checks below)
- If a section has 0 matches, OMIT the whole section (don't print a blank header)

Wait for the user's answer.
- `Y` / `y` / empty → proceed to install everything shown with ✓
- `n` / `N` → abort with "No changes." and exit
- `pick` → present each ✓ item as `[1] superpowers — install? (Y/n)` one at a time; collect the kept set; then proceed

---

## Step 6 — Install (per type)

For each item to install, run the type-specific primitive. Stop and report any error; do NOT continue past a failed install of the same kind.

### Skills

1. Check if the skill is already installed: list installed plugins; if `<name>@<marketplace>` is present, mark as already installed and skip.
2. Check if the marketplace is registered: if not, run
   ```
   /plugin marketplace add <source>
   ```
3. Run
   ```
   /plugin install <name>@<marketplace-id-from-marketplace-add>
   ```
4. Verify the install succeeded by listing plugins again. If not, report the error and skip the rest of the Skills section's items only if the failure looks marketplace-wide; otherwise continue with the next skill.

### Hooks

1. Read `<project>/.claude/settings.json`. If it doesn't exist, start with `{}`.
2. Ensure `hooks.<Event>` is an array.
3. Build the hook entry:
   ```json
   {
     "matcher": "<matcher>",
     "hooks": [
       { "type": "command", "command": "<command>" }
     ]
   }
   ```
4. Idempotency: if an existing entry has the same `matcher` AND contains a hook with the same `command`, skip — already installed.
5. Otherwise, append the new entry. Never overwrite or delete any existing entry.
6. Show the user a diff of the new `.claude/settings.json` before writing.
7. Write the merged file.

### MCPs

1. Read `~/.claude/settings.json`. If it doesn't exist, start with `{}`.
2. Ensure `mcpServers` is an object.
3. Idempotency: if `mcpServers[<name>]` exists AND its `command` matches, skip.
4. For each env-var name listed in `Env (secrets)`:
   - Check if the env var is already set on the user's machine (read `$ENV_VAR`). If set, use it.
   - Otherwise, prompt the user inline: `Enter <ENV_VAR> for MCP "<name>" (leave empty to skip this MCP):`
   - If the user provides empty input, skip this MCP entirely — do not partially install it.
5. Build the MCP entry:
   ```json
   {
     "command": "<command-binary>",
     "args": ["<arg1>", "<arg2>", ...],
     "env": { "<ENV_VAR>": "<value>" }
   }
   ```
6. Show the user the diff of `~/.claude/settings.json` before writing (mask secret values as `***` in the displayed diff).
7. Write the merged file.

---

## Step 7 — Write the Trail

After installs complete, write `<project>/.claude/ARSENAL_INSTALLED.md`:

```markdown
# Arsenal loadout — <YYYY-MM-DD>

Installed via /load-arsenal from ~/.claude/arsenal.md

Stack detected: <comma-separated tags>

Skills:  <comma-separated names that were installed THIS run>
Hooks:   <comma-separated names>
MCPs:    <comma-separated names>

Already-installed (skipped this run):
  Skills: <names>
  Hooks:  <names>
  MCPs:   <names>

To update: edit ~/.claude/arsenal.md, re-run /load-arsenal.
```

If the file already exists, prepend the new entry — never overwrite history.

---

## Step 8 — Report

Print a final compact summary:

```
✓ Arsenal loaded.
   Skills:  N installed, M already present
   Hooks:   N installed, M already present
   MCPs:    N installed, M already present
   Trail:   .claude/ARSENAL_INSTALLED.md
```

---

## Rules (Non-Negotiable)

- **NEVER install anything not in `~/.claude/arsenal.md`** — no implicit additions.
- **NEVER overwrite existing hooks or settings.json entries** — merge only.
- **NEVER write a secret value into `arsenal.md`** — secrets only live in user's env or `~/.claude/settings.json.mcpServers.*.env`.
- **NEVER skip the diff preview** before writing settings.json files.
- **NEVER silently skip a failure** — report what failed and why.
- **ALWAYS show what matched, what didn't, and what's already installed** in Step 5.
- **ALWAYS make `/load-arsenal` idempotent** — re-running on an unchanged arsenal + project must be a clean no-op.
- If the arsenal lists a skill from a source the user does not recognize, that's the user's problem — the skill does not audit user choices.
