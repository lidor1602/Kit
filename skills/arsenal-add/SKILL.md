# Arsenal Add

Vet a proposed new entry (plugin / hook / MCP) and, if it passes both gates,
append it to the right section of `~/.claude/arsenal.md`.

Two gates run in order. Either can block — both must pass (or the user must
explicitly override) before the row is written.

## When to Activate

- User runs `/arsenal-add` (with or without args)
- User says: "add to arsenal", "add this skill", "vet this plugin"

Do NOT activate to silently add something the user didn't explicitly request.

## Reference Files

Read these from your skill directory before starting:
- `security-patterns.md` — injection / exfiltration / suspicious patterns to scan for
- `thresholds.md` — default GitHub thresholds (stars, age) — user-overridable

The authoritative arsenal is `~/.claude/arsenal.md`. Read the entire file once
at start so both stages can reference it.

---

## Step 1 — Parse the Input

Resolve what the user gave you to:
- `type` — `plugin` | `hook` | `mcp` (ask if unclear)
- `source` — a GitHub `<owner>/<repo>` path (always required for plugins; optional for hooks/MCPs if hand-written)
- `name`, `tags`, `why` (and event/matcher/command for hooks, command/env for MCPs)

If the user gave only a GitHub URL/path:
- Assume `type=plugin` unless they say otherwise
- Fetch the repo to determine `name` (from `.claude-plugin/marketplace.json` if present)

If anything required is missing, ask one focused question to fill it in. Do
not bulk-prompt — drip clarification as needed.

---

## Step 2 — STAGE 1: Security check

Run all sub-checks. Collect findings as a list of (severity, message) tuples.

### 2a. Trusted-author auto-pass

Parse the `## 🛡️ Trusted authors` table in `arsenal.md`. Extract the owner
column.

If `source.owner` is in that list:
- Mark: `✅ Author '<owner>' is trusted (auto-pass)`
- **Skip the remaining security checks.** Go directly to Stage 2.

### 2b. GitHub metadata

Use WebFetch on `https://api.github.com/repos/<owner>/<repo>` to get:
- `stargazers_count` → `stars`
- `created_at` → compute `age_days`
- `license.spdx_id` → `license` (or "none")
- `pushed_at` → compute `days_since_push`
- `archived` → boolean
- `fork` → boolean

Threshold check (defaults; user can override via `thresholds.md`):
| Metric | Default | Severity if fails |
|---|---|---|
| `stars < 500` | 500 | ⚠️ Warn |
| `stars < 100` | 100 | ❌ Block |
| `age_days < 14` | 14 | ⚠️ Warn |
| `age_days < 1` | 1 | ❌ Block |
| `days_since_push > 365` | 365 | ⚠️ Warn (stale) |
| `archived == true` | — | ⚠️ Warn |
| `license is "none"` | — | ⚠️ Warn |

If WebFetch fails (rate limit, network), record `⚠️ GitHub metadata unavailable — manual review required` and continue.

### 2c. Content scan

Fetch the relevant file from the repo and scan against `security-patterns.md`.

For `type=plugin`, try in order until 200:
1. `https://raw.githubusercontent.com/<owner>/<repo>/main/.claude-plugin/marketplace.json` → then locate the plugin's `source` and fetch its main SKILL.md or plugin.json
2. `https://raw.githubusercontent.com/<owner>/<repo>/main/SKILL.md`
3. `https://raw.githubusercontent.com/<owner>/<repo>/main/README.md` (fallback for documentation review only)

For `type=hook` (inline command provided by user): scan the `Command` string itself.

For `type=mcp` (command provided by user): scan the `Command` string + the
package's README from npm/PyPI if available.

Apply every pattern from `security-patterns.md`:
- **Critical** matches → ❌ Block (record exact line + pattern)
- **Warning** matches → ⚠️ Warn (record + require confirm)

If all 3 fetches return 404: `⚠️ Could not fetch source for content scan — manual review required`.

### 2d. Stage 1 verdict

Compute:
- `block_count` = count of ❌ findings
- `warn_count` = count of ⚠️ findings

| Outcome | Condition |
|---|---|
| ✅ PASS | `block_count = 0` AND `warn_count = 0` |
| ⚠️ REVIEW NEEDED | `block_count = 0` AND `warn_count > 0` |
| ❌ BLOCKED | `block_count > 0` |

---

## Step 3 — STAGE 2: Duplicate check

Search `arsenal.md` for matches against the proposed entry.

### 3a. Hard duplicate

For `type=plugin`:
- Same `Source` (`<owner>/<repo>`) already in Plugins table → ❌ Block (exact dupe)
- Same `Name` in Plugins table → ❌ Block

For `type=hook`:
- Same `Command` already in Hooks table → ❌ Block
- Same `Name` in Hooks table → ❌ Block

For `type=mcp`:
- Same `Command` already in MCPs table → ❌ Block
- Same `Name` in MCPs table → ❌ Block

### 3b. Soft overlap (functional similarity)

Inspect every existing row in the same section.
- If proposed `tags` overlap with an existing row's tags AND the `Why`
  descriptions describe similar functionality, mark as ⚠️ possible overlap.
- For hooks specifically: if proposed `Event`+`Matcher` equals an existing
  row's, mark as ⚠️ possible overlap (e.g., two formatters on the same matcher).

When in doubt, ask the user. Show side-by-side:
```
Proposed:  prettier-fix    PostToolUse  Write|Edit  npx prettier --write...
Existing:  prettier-on-save PostToolUse Write|Edit  npx prettier --write...
```

### 3c. Stage 2 verdict

| Outcome | Condition |
|---|---|
| ✅ UNIQUE | no hard dupe AND no soft overlap |
| ⚠️ OVERLAP | no hard dupe AND soft overlap |
| ❌ DUPLICATE | hard dupe (exact name or source/command match) |

---

## Step 4 — Present the Verdict

Render this block:

```
═══════════════════════════════════════════════════════════
  /arsenal-add  →  <type> :: <name>  (<source>)
═══════════════════════════════════════════════════════════

🛡️  STAGE 1 — Security
  ✅ Author '<owner>' trusted        (or each check result)
  ✅ Stars: <N>
  ⚠️ Age: <N> days (below 14d threshold)
  ✅ License: MIT
  ✅ Content scan: clean
  Verdict: ⚠️ REVIEW NEEDED

🔁  STAGE 2 — Duplicates
  ⚠️ Possible overlap with '<existing-name>'
     Existing tags: [react, vue] · Why: <existing why>
     Proposed tags: [react] · Why: <new why>
  Verdict: ⚠️ OVERLAP

PROPOSED ROW (will append to ## <Section>):
  | <name> | <source> | <tags> | <why> |

Decide:
  [a] add anyway     [e] edit before adding     [n] cancel
```

Wait for the user's choice.

- `a` → append the row (Step 5)
- `e` → ask which field to change, re-render, loop back to verdict
- `n` → abort, no changes

If verdict is **❌ BLOCKED**:
- Still show full findings
- Replace choices with `[o] override (security/dupe block ignored) [n] cancel`
- Require explicit override — never silently bypass

---

## Step 5 — Append to arsenal.md

1. Read `~/.claude/arsenal.md`.
2. Locate the right section (`## 🧱 Plugins`, `## 🪝 Hooks`, `## 🔌 MCPs`).
3. Append the new row to the end of that section's table.
4. Show the user the unified diff before writing.
5. On their confirm, write the file.

### Updating the trusted-authors list

If during the run the user says "trust this author from now on" (or types `t`
at the verdict prompt), append the owner to the `## 🛡️ Trusted authors`
table with a brief reason.

---

## Step 6 — Report

```
✓ Added '<name>' to ~/.claude/arsenal.md
  Section: <section>
  Source:  <source>
  Tags:    <tags>

Next /load-arsenal in a project with these tags will pick it up.
```

---

## Rules (Non-Negotiable)

- **ALWAYS run both stages** — never skip Stage 2 because Stage 1 was clean.
- **NEVER auto-append without showing the diff** in Step 5.
- **NEVER write trusted-authors changes without an explicit user request.**
- **NEVER fetch arbitrary URLs beyond `api.github.com` and `raw.githubusercontent.com`** in the security check.
- **NEVER store the proposed source's secrets** — if it's an MCP needing
  `GITHUB_TOKEN`, record the name only (never ask for the value here).
- **ALWAYS preserve the user's intent override** — if they choose `[o]`, log
  what was overridden in `~/.claude/arsenal-overrides.log` so they can
  audit later.
