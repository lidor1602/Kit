# /arsenal-add

Add a new weapon (plugin / hook / MCP) to `~/.claude/arsenal.md` after running
a 2-stage check:

1. **Security** — author whitelist, GitHub stars/age, SKILL.md/source content scan
2. **Duplicate** — is something similar already in the arsenal?

Invoke the `arsenal-add` skill.

Usage:
- `/arsenal-add <github-owner>/<repo>` — add a plugin source
- `/arsenal-add <github-url>` — same, accepts full GitHub URL
- `/arsenal-add` — interactive mode (asks what type and source)
