#!/usr/bin/env node
// SessionStart hook for kit plugin.
// Checks whether the current project has loaded the user's kit,
// and whether the kit has changed since last load.
// Emits a system-reminder via Claude Code's hook output protocol.

'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

function safeStat(p) {
  try { return fs.statSync(p); } catch (_) { return null; }
}

function emit(message) {
  const context = `<kit-status>\n${message}\n</kit-status>`;
  const payload = {
    hookSpecificOutput: {
      hookEventName: 'SessionStart',
      additionalContext: context,
    },
  };
  process.stdout.write(JSON.stringify(payload));
}

function main() {
  const kitPath = path.join(os.homedir(), '.claude', 'kit.md');
  const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const installedMarker = path.join(projectDir, '.claude', 'KIT_INSTALLED.md');

  const kitStat = safeStat(kitPath);
  if (!kitStat) {
    // User has no kit — nothing to nag about, exit silently.
    process.exit(0);
  }

  const installedStat = safeStat(installedMarker);

  if (!installedStat) {
    emit([
      '🧰 **Kit not loaded for this project.**',
      '',
      `Your personal kit lives at \`~/.claude/kit.md\`.`,
      `Run \`/kit\` to install the curated plugins/hooks/MCPs that match this project's stack.`,
    ].join('\n'));
    process.exit(0);
  }

  if (kitStat.mtimeMs > installedStat.mtimeMs) {
    const ageDays = Math.floor(
      (kitStat.mtimeMs - installedStat.mtimeMs) / (1000 * 60 * 60 * 24)
    );
    const ageNote = ageDays > 0 ? ` (${ageDays}d newer)` : '';
    emit([
      `💡 **Kit updated since last load on this project${ageNote}.**`,
      '',
      `Your \`~/.claude/kit.md\` has changed. Run \`/kit\` to install any new items.`,
      `(Re-running is idempotent — already-installed items are skipped.)`,
    ].join('\n'));
    process.exit(0);
  }

  // Kit is loaded and up to date — stay silent.
  process.exit(0);
}

try {
  main();
} catch (err) {
  // Never break the user's session because of a status check.
  process.stderr.write(`kit-hook: ${err && err.message ? err.message : String(err)}\n`);
  process.exit(0);
}
