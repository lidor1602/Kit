#!/usr/bin/env node
// SessionStart hook for arsenal plugin.
// Checks whether the current project has loaded the user's arsenal,
// and whether the arsenal has changed since last load.
// Emits a system-reminder via Claude Code's hook output protocol.

'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

function safeStat(p) {
  try { return fs.statSync(p); } catch (_) { return null; }
}

function emit(message) {
  const context = `<arsenal-status>\n${message}\n</arsenal-status>`;
  const payload = {
    hookSpecificOutput: {
      hookEventName: 'SessionStart',
      additionalContext: context,
    },
  };
  process.stdout.write(JSON.stringify(payload));
}

function main() {
  const arsenalPath = path.join(os.homedir(), '.claude', 'arsenal.md');
  const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const installedMarker = path.join(projectDir, '.claude', 'ARSENAL_INSTALLED.md');

  const arsenalStat = safeStat(arsenalPath);
  if (!arsenalStat) {
    // User has no arsenal — nothing to nag about, exit silently.
    process.exit(0);
  }

  const installedStat = safeStat(installedMarker);

  if (!installedStat) {
    emit([
      '🔫 **Arsenal not loaded for this project.**',
      '',
      `Your personal arsenal lives at \`~/.claude/arsenal.md\`.`,
      `Run \`/load-arsenal\` to install the curated skills/hooks/MCPs that match this project's stack.`,
    ].join('\n'));
    process.exit(0);
  }

  if (arsenalStat.mtimeMs > installedStat.mtimeMs) {
    const ageDays = Math.floor(
      (arsenalStat.mtimeMs - installedStat.mtimeMs) / (1000 * 60 * 60 * 24)
    );
    const ageNote = ageDays > 0 ? ` (${ageDays}d newer)` : '';
    emit([
      `💡 **Arsenal updated since last load on this project${ageNote}.**`,
      '',
      `Your \`~/.claude/arsenal.md\` has changed. Run \`/load-arsenal\` to install any new items.`,
      `(Re-running is idempotent — already-installed items are skipped.)`,
    ].join('\n'));
    process.exit(0);
  }

  // Arsenal is loaded and up to date — stay silent.
  process.exit(0);
}

try {
  main();
} catch (err) {
  // Never break the user's session because of a status check.
  // Write to stderr so the hook still exits cleanly.
  process.stderr.write(`arsenal-hook: ${err && err.message ? err.message : String(err)}\n`);
  process.exit(0);
}
