# 🧰 My Kit

My curated Claude Code loadout. Edit freely — new finds go here, junk gets deleted.

**Two-tier model:**
- **Plugins** are the install unit (each bundles many skills)
- **Skills cheat-sheet** is just per-stack guidance (recorded into each project's trail, not installed separately)

Use `/kit` to install matching items into the current project.
Use `/kit-add <github-source>` to vet a new entry before adding it here.

---

## 🛡️ Trusted authors (security stage auto-pass)

GitHub owners pre-vetted. `/kit-add` auto-passes the security stage for these.

| Owner | Trust reason |
|-------|--------------|
| anthropics | Anthropic-official |
| obra | Superpowers author |
| affaan-m | ECC author |
| thedotmack | claude-mem author |

---

## 🧱 Plugins

Each row = one `/plugin install`. All sub-skills come bundled.

| Name | Source | Marketplace ID | Tags | Why |
|------|--------|----------------|------|-----|
| superpowers | anthropics/claude-plugins-official | claude-plugins-official | always | Brainstorm/TDD/debugging/plans skills |
| everything-claude-code | affaan-m/everything-claude-code | everything-claude-code | always | Comprehensive cross-stack skills bundle |
| claude-mem | thedotmack/claude-mem | thedotmack | always | Cross-session memory + smart code search |

## ⚙️ Skills cheat-sheet (per-stack reach-for-these-first)

These are recorded into `<project>/.claude/KIT_INSTALLED.md` so future Claude
sessions know which skills (already inside the installed plugins) to reach for.

| Skill | From plugin | Tags | Why |
|-------|-------------|------|-----|
| superpowers:brainstorming | superpowers | always | Design before building |
| superpowers:test-driven-development | superpowers | always | RED → GREEN → REFACTOR |
| frontend-patterns | everything-claude-code | react, vue, vite | UI patterns + a11y |
| python-patterns | everything-claude-code | python | PEP 8, type hints, idioms |
| claude-mem:smart-explore | claude-mem | always | Token-efficient AST code search |

(Add more rows as you find what works for your projects.)

## 🪝 Hooks

| Name | Event | Matcher | Command | Tags |
|------|-------|---------|---------|------|
| prettier-on-save | PostToolUse | Write\|Edit | `npx prettier --write "$CLAUDE_TOOL_INPUT_FILE_PATH" 2>/dev/null \|\| true` | typescript, react |
| black-on-save | PostToolUse | Write\|Edit | `python -m black "$CLAUDE_TOOL_INPUT_FILE_PATH" 2>/dev/null \|\| true` | python |

## 🔌 MCPs

| Name | Command | Env (secrets) | Tags |
|------|---------|---------------|------|
| context7 | `npx -y @upstash/context7-mcp` | — | always |
| github | `npx -y @modelcontextprotocol/server-github` | `GITHUB_TOKEN` | always |

## 📚 References (non-installable — curated lists, design docs, etc.)

| Name | Source | Tags | Why |
|------|--------|------|-----|
| awesome-design-md | VoltAgent/awesome-design-md | react, vue, vite, next | Real-world DESIGN.md files (Stripe, Vercel, Tesla) to seed UI work |

## 🧭 Per-project steps (optional — done once per repo)

A `/slash` command is printed for you to type. Any other command `/kit` runs in the repo root after your Y
(`<kit>` = the Kit plugin folder). Write these rows by hand: they run code.

| Name | Command | Tags | Why |
|------|---------|------|-----|
| secret-scan | `node <kit>/scripts/secret-hook.js` | always | gitleaks pre-commit hook that blocks a commit holding a secret. Needs gitleaks installed |

---

## How to grow

- **Find a tool on GitHub:** run `/kit-add <owner>/<repo>` — it runs security + duplicate gates before adding.
- **Find a tool you already trust** (manual add): edit this file, add the row, save.

## Tags

- `always` — every project
- Stack tags: `react`, `vue`, `vite`, `next`, `python`, `django`, `rust`, `go`, `java`, `kotlin`, `android`, `swift`, `docker`, `postgres`, `prisma`, `typescript`, `javascript`
- Invent your own (e.g. `finance`, `ml`, `mobile`) — runner matches strings literally
