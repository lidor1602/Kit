# /kit-doctor

Offline consistency check between `~/.claude/kit.md` and what Claude Code has
actually registered and installed. No network, no changes.

Run:

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/doctor.js"
```

Show the output verbatim. Then:

- For each `✗` line, propose the one-line fix to the offending `kit.md` row
  (usually a marketplace that moved) and apply it only after the user agrees.
- For each `⚠ … not installed (tagged always)` line, offer to run `/kit`.
- For each `⚠ … installed but not in kit.md` line, offer to add a row.
- For a `⚠ privacy hooks off` line, offer to run its `git config` fix. For `⚠ .privacy-blocklist missing`,
  ask the user for the private terms; never guess them.

Exit code 1 means at least one `✗`; 0 means only advice or all good.
