#!/usr/bin/env node
// SessionStart hook for kit plugin.
// Checks whether the current project has loaded the user's kit,
// and whether the kit has changed since last load.
// Emits a system-reminder via Claude Code's hook output protocol.
//
// Each nudge fires once per (project, state, kit.md mtime): a flag file under
// <claudeDir>/kit-nudged/<project-hash> records what was last nudged for, so a
// project you deliberately never /kit doesn't nag every session. The flag is
// cleared whenever the project is found up to date, so a trail that later goes
// missing (git clean, fresh checkout) nudges again. Lives in the config dir,
// not the project, so it never lands in someone's git repo.

'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const os = require('os');

function safeStat(p) {
  try { return fs.statSync(p); } catch (_) { return null; }
}

function safeRead(p) {
  try { return fs.readFileSync(p, 'utf8').trim(); } catch (_) { return null; }
}

// CLAUDE_CONFIG_DIR overrides ~/.claude, matching Claude Code itself.
function getClaudeDir() {
  return process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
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

function nudgeOnce(flagPath, key, message) {
  if (safeRead(flagPath) === key) return;
  emit(message);
  try {
    fs.mkdirSync(path.dirname(flagPath), { recursive: true });
    fs.writeFileSync(flagPath, key);
  } catch (_) {
    // Best-effort — a missing flag only means one extra reminder next time.
  }
}

// Windows paths are case-insensitive but path.resolve() keeps the casing it was
// given, so normalise before hashing or one project gets several flags.
function projectHash(projectDir) {
  const resolved = path.resolve(projectDir);
  const key = process.platform === 'win32' ? resolved.toLowerCase() : resolved;
  return crypto.createHash('sha1').update(key).digest('hex').slice(0, 12);
}

function main() {
  const claudeDir = getClaudeDir();
  const kitPath = path.join(claudeDir, 'kit.md');
  const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const installedMarker = path.join(projectDir, '.claude', 'KIT_INSTALLED.md');
  const flagPath = path.join(claudeDir, 'kit-nudged', projectHash(projectDir));

  const kitStat = safeStat(kitPath);
  if (!kitStat) {
    // User has no kit — nothing to nag about, exit silently.
    process.exit(0);
  }
  const kitMtime = String(kitStat.mtimeMs);

  const installedStat = safeStat(installedMarker);

  if (!installedStat) {
    nudgeOnce(flagPath, `missing:${kitMtime}`, [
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
    nudgeOnce(flagPath, `stale:${kitMtime}`, [
      `💡 **Kit updated since last load on this project${ageNote}.**`,
      '',
      `Your \`~/.claude/kit.md\` has changed. Run \`/kit\` to install any new items.`,
      `(Re-running is idempotent — already-installed items are skipped.)`,
    ].join('\n'));
    process.exit(0);
  }

  // Kit is loaded and up to date — stay silent, and forget any earlier nudge
  // so the next problem on this project gets reported once more.
  try { fs.unlinkSync(flagPath); } catch (_) {}
  process.exit(0);
}

try {
  main();
} catch (err) {
  // Never break the user's session because of a status check.
  process.stderr.write(`kit-hook: ${err && err.message ? err.message : String(err)}\n`);
  process.exit(0);
}
