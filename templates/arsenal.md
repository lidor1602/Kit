# 🔫 My Arsenal

My curated Claude Code loadout. Edit freely — new finds go here, junk gets deleted.

Used by the `/load-arsenal` command. Tag rows with stack names (`react`, `python`,
`rust`, etc.) or `always`. On `/load-arsenal`, the runner detects the project's
stack and installs only items whose tags match.

---

## ⚙️ Skills

| Name | Source | Tags | Why |
|------|--------|------|-----|
| superpowers | obra/superpowers | always | Brainstorm → plan → TDD → review workflow |
| frontend-patterns | affaan-m/everything-claude-code | react, vue, vite, next | UI patterns + a11y checks |
| e2e-testing | affaan-m/everything-claude-code | react, vue, vite, next | Playwright wiring |
| nextjs-turbopack | affaan-m/everything-claude-code | next | Next.js specifics |
| python-patterns | affaan-m/everything-claude-code | python | PEP 8, type hints, idioms |
| django-patterns | affaan-m/everything-claude-code | django | Django architecture |
| django-tdd | affaan-m/everything-claude-code | django | Test-first Django |
| postgres-patterns | affaan-m/everything-claude-code | postgres, prisma | Query patterns, indexing |
| rust-patterns | affaan-m/everything-claude-code | rust | Ownership + idioms |
| rust-build | affaan-m/everything-claude-code | rust | Borrow checker rescue |
| golang-patterns | affaan-m/everything-claude-code | go | Idiomatic Go |
| docker-patterns | affaan-m/everything-claude-code | docker | Compose + multi-stage builds |

## 🪝 Hooks

| Name | Event | Matcher | Command | Tags |
|------|-------|---------|---------|------|
| prettier-on-save | PostToolUse | Write\|Edit | `npx prettier --write "$CLAUDE_TOOL_INPUT_FILE_PATH" 2>/dev/null \|\| true` | typescript, javascript, react, vue |
| black-on-save | PostToolUse | Write\|Edit | `python -m black "$CLAUDE_TOOL_INPUT_FILE_PATH" 2>/dev/null \|\| true` | python |
| rustfmt-on-save | PostToolUse | Write\|Edit | `rustfmt "$CLAUDE_TOOL_INPUT_FILE_PATH" 2>/dev/null \|\| true` | rust |
| gofmt-on-save | PostToolUse | Write\|Edit | `gofmt -w "$CLAUDE_TOOL_INPUT_FILE_PATH" 2>/dev/null \|\| true` | go |

## 🔌 MCPs

| Name | Command | Env (secrets) | Tags |
|------|---------|---------------|------|
| context7 | `npx -y @upstash/context7-mcp` | — | always |
| playwright | `npx -y @playwright/mcp` | — | react, vue, vite, next |
| github | `npx -y @modelcontextprotocol/server-github` | `GITHUB_TOKEN` | always |

---

## How to add to your arsenal

1. Find a skill/hook/MCP worth adopting.
2. Add a row to the right table.
3. Tag with the stacks where it earns its slot. Use `always` for universals.
4. Next `/load-arsenal` picks it up automatically.

## How to remove

Delete the row. `/load-arsenal` won't install it on future projects. Existing
projects keep what they have (this tool does not uninstall).
