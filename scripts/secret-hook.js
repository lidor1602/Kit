#!/usr/bin/env node
// Installs a pre-commit hook that blocks a commit whose staged changes hold a secret (API key, token, private
// key), using gitleaks and its built-in rules. /kit runs it once per repo (kit.md, "Per-project steps").
//
//   node scripts/secret-hook.js [repo]
//
// It writes <repo>/.git/hooks/pre-commit, which is local and never committed. Exit codes:
//   0  installed, or already installed
//   2  left alone: the repo already has a pre-commit hook, or sets core.hooksPath (husky, a committed .githooks
//      folder). The script prints the line to add to that hook instead.
//   1  failed: not a git repo, or gitleaks isn't installed
// The hook fails closed: if gitleaks is gone at commit time, the commit is blocked.

'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const MARK = '# kit secret-scan';

function findGitleaks() {
  const exe = process.platform === 'win32' ? 'gitleaks.exe' : 'gitleaks';
  const dirs = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
  // winget adds this folder to the user PATH, which a shell opened before the install doesn't have yet.
  if (process.env.LOCALAPPDATA) {
    dirs.push(path.join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Packages', 'Gitleaks.Gitleaks_Microsoft.Winget.Source_8wekyb3d8bbwe'));
  }
  const found = dirs.map((d) => path.resolve(d, exe)).find((p) => fs.statSync(p, { throwIfNoEntry: false })?.isFile());
  if (!found) return null;
  return process.platform === 'win32' ? found.replace(/\\/g, '/') : found; // Git for Windows' sh wants C:/...
}

const shQuote = (s) => `'${s.replace(/'/g, `'\\''`)}'`;
const SCAN = 'git --pre-commit --staged --redact --no-banner --verbose --log-level warn';

function hookBody(gitleaks) {
  return `#!/bin/sh
${MARK}: installed by Kit (scripts/secret-hook.js), which rewrites this file. Blocks a commit whose staged
# changes hold a secret. A false positive: add its Fingerprint line to .gitleaksignore, or put "gitleaks:allow" in a
# comment on that line.
gitleaks=${shQuote(gitleaks)}
[ -x "$gitleaks" ] || gitleaks=$(command -v gitleaks) || {
  echo "secret-scan: gitleaks not found, so the commit is blocked. Reinstall it, then rerun /kit." >&2
  exit 1
}
exec "$gitleaks" ${SCAN}
`;
}

function install(repo) {
  const git = (...args) => spawnSync('git', args, { cwd: repo, encoding: 'utf8' });
  const hooksDir = git('rev-parse', '--git-path', 'hooks');
  if (hooksDir.status !== 0) return { code: 1, err: `secret-scan: ${repo} is not a git repo, nothing installed.` };

  const gitleaks = findGitleaks();
  const addLine = `  ${shQuote(gitleaks || 'gitleaks')} ${SCAN} || exit 1`;
  const hooksPath = git('config', '--get', 'core.hooksPath').stdout.trim();
  if (hooksPath) {
    return { code: 2, err: `secret-scan: this repo runs its hooks from core.hooksPath "${hooksPath}", so Kit leaves them alone.\nAdd this line near the top of its pre-commit hook:\n${addLine}` };
  }
  const hook = path.resolve(repo, hooksDir.stdout.trim(), 'pre-commit');
  const current = fs.existsSync(hook) ? fs.readFileSync(hook, 'utf8') : null;
  if (current !== null && !current.includes(MARK)) {
    return { code: 2, err: `secret-scan: ${hook} already has a pre-commit hook, so Kit leaves it alone.\nAdd this line near its top:\n${addLine}` };
  }
  if (!gitleaks) {
    return { code: 1, err: 'secret-scan: gitleaks not found, nothing installed. Install it: winget install --id Gitleaks.Gitleaks -e (Windows), brew install gitleaks (macOS).' };
  }

  const body = hookBody(gitleaks);
  if (current === body) return { code: 0, out: `secret-scan: already installed in ${hook}` };
  fs.mkdirSync(path.dirname(hook), { recursive: true });
  fs.writeFileSync(hook, body);
  fs.chmodSync(hook, 0o755);
  return { code: 0, out: `secret-scan: installed ${hook} (gitleaks ${gitleaks})` };
}

if (require.main === module) {
  const { code, out, err } = install(path.resolve(process.argv[2] || '.'));
  if (out) console.log(out);
  if (err) console.error(err);
  process.exit(code);
}

module.exports = { findGitleaks };
