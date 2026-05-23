# /kit-add

Add a new entry (plugin / hook / MCP) to `~/.claude/kit.md` after running
a 2-stage check:

1. **Security** — author whitelist, GitHub stars/age, SKILL.md/source content scan
2. **Duplicate** — is something similar already in the kit?

Invoke the `kit-add` skill.

Usage:
- `/kit-add <github-owner>/<repo>` — add a plugin source
- `/kit-add <github-url>` — same, accepts full GitHub URL
- `/kit-add` — interactive mode (asks what type and source)
