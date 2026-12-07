'use strict';
// Behavioural tests for hooks/check-kit.js. Each case runs the hook as a child
// process against throwaway HOME / CLAUDE_CONFIG_DIR / CLAUDE_PROJECT_DIR.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const HOOK = path.join(__dirname, '..', 'hooks', 'check-kit.js');

function sandbox() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-hook-'));
  const home = path.join(root, 'home');
  const project = path.join(root, 'project');
  fs.mkdirSync(path.join(home, '.claude'), { recursive: true });
  fs.mkdirSync(project, { recursive: true });
  return { root, home, project, kit: path.join(home, '.claude', 'kit.md') };
}

function run({ home, project }, extraEnv = {}) {
  const res = spawnSync(process.execPath, [HOOK], {
    encoding: 'utf8',
    env: { PATH: process.env.PATH, HOME: home, USERPROFILE: home, CLAUDE_PROJECT_DIR: project, ...extraEnv },
  });
  assert.equal(res.status, 0, `hook must never fail: ${res.stderr}`);
  return res.stdout;
}

function setMtime(file, epochSeconds) {
  fs.utimesSync(file, epochSeconds, epochSeconds);
}

test('silent when the user has no kit.md', () => {
  const sb = sandbox();
  assert.equal(run(sb), '');
});

test('nudges once when the project has no trail, then stays silent', () => {
  const sb = sandbox();
  fs.writeFileSync(sb.kit, '# kit');
  assert.match(run(sb), /Kit not loaded/);
  assert.equal(run(sb), '', 'second session must not repeat the nudge');
});

test('nudges again when kit.md changes after the first nudge', () => {
  const sb = sandbox();
  fs.writeFileSync(sb.kit, '# kit');
  setMtime(sb.kit, 1_700_000_000);
  run(sb);
  setMtime(sb.kit, 1_700_000_100);
  assert.match(run(sb), /Kit not loaded/);
});

test('nudges once when kit.md is newer than the trail', () => {
  const sb = sandbox();
  const trail = path.join(sb.project, '.claude', 'KIT_INSTALLED.md');
  fs.mkdirSync(path.dirname(trail), { recursive: true });
  fs.writeFileSync(trail, '# trail');
  fs.writeFileSync(sb.kit, '# kit');
  setMtime(trail, 1_700_000_000);
  setMtime(sb.kit, 1_700_000_000 + 3 * 86_400);
  const out = run(sb);
  assert.match(out, /Kit updated since last load/);
  assert.match(out, /3d newer/);
  assert.equal(run(sb), '');
});

test('nudges again when the trail disappears while kit.md is unchanged', () => {
  const sb = sandbox();
  const trail = path.join(sb.project, '.claude', 'KIT_INSTALLED.md');
  fs.writeFileSync(sb.kit, '# kit');
  setMtime(sb.kit, 1_700_000_000);
  assert.match(run(sb), /Kit not loaded/);
  fs.mkdirSync(path.dirname(trail), { recursive: true });
  fs.writeFileSync(trail, '# trail');
  setMtime(trail, 1_700_000_500);
  assert.equal(run(sb), '', 'trail present and newer: silent');
  fs.rmSync(path.dirname(trail), { recursive: true });
  assert.match(run(sb), /Kit not loaded/, 'trail gone again: must nudge again');
});

test('nudge flag is case-insensitive on Windows', { skip: process.platform !== 'win32' }, () => {
  const sb = sandbox();
  fs.writeFileSync(sb.kit, '# kit');
  assert.match(run(sb), /Kit not loaded/);
  assert.equal(run({ ...sb, project: sb.project.toUpperCase() }), '');
});

test('silent when the trail is up to date', () => {
  const sb = sandbox();
  const trail = path.join(sb.project, '.claude', 'KIT_INSTALLED.md');
  fs.mkdirSync(path.dirname(trail), { recursive: true });
  fs.writeFileSync(sb.kit, '# kit');
  setMtime(sb.kit, 1_700_000_000);
  fs.writeFileSync(trail, '# trail');
  setMtime(trail, 1_700_000_500);
  assert.equal(run(sb), '');
});

test('honours CLAUDE_CONFIG_DIR over ~/.claude', () => {
  const sb = sandbox();
  const custom = path.join(sb.root, 'custom-config');
  fs.mkdirSync(custom, { recursive: true });
  fs.writeFileSync(path.join(custom, 'kit.md'), '# kit');
  assert.match(run(sb, { CLAUDE_CONFIG_DIR: custom }), /Kit not loaded/);
});

// Writes kit.md and a trail. The trail is newer unless staleKit, so by default
// only the stack check can speak.
function loaded(sb, trailText, { staleKit = false } = {}) {
  const trail = path.join(sb.project, '.claude', 'KIT_INSTALLED.md');
  fs.mkdirSync(path.dirname(trail), { recursive: true });
  fs.writeFileSync(sb.kit, '# kit');
  fs.writeFileSync(trail, trailText);
  setMtime(trail, 1_700_000_000);
  setMtime(sb.kit, 1_700_000_000 + (staleKit ? 86_400 : -86_400));
}

function touch(sb, names) {
  for (const n of names) fs.writeFileSync(path.join(sb.project, n), '{}');
}

test('nudges once when the detected stack gained a tag since /kit', () => {
  const sb = sandbox();
  loaded(sb, '# Kit loadout\n\nStack detected: javascript\n');
  touch(sb, ['package.json', 'tsconfig.json']);
  const out = run(sb);
  assert.match(out, /Stack changed/);
  assert.match(out, /\+typescript/);
  assert.equal(run(sb), '', 'second session must not repeat the nudge');
});

test('nudges when the detected stack lost a tag since /kit', () => {
  const sb = sandbox();
  loaded(sb, 'Stack detected: javascript, python\n');
  touch(sb, ['package.json']);
  assert.match(run(sb), /-python/);
});

test('nudges again when the stack changes a second time', () => {
  const sb = sandbox();
  loaded(sb, 'Stack detected: javascript\n');
  touch(sb, ['package.json', 'tsconfig.json']);
  run(sb);
  touch(sb, ['go.mod']);
  assert.match(run(sb), /\+go/);
});

test('silent when the detected stack matches the newest trail entry', () => {
  const sb = sandbox();
  loaded(sb, '# Kit loadout — new\n\nStack detected: typescript, javascript\n\n# Kit loadout — old\n\nStack detected: javascript\n');
  touch(sb, ['package.json', 'tsconfig.json']);
  assert.equal(run(sb), '');
});

test('reports a stale kit and a changed stack in one nudge', () => {
  const sb = sandbox();
  loaded(sb, 'Stack detected: javascript\n', { staleKit: true });
  touch(sb, ['package.json', 'tsconfig.json']);
  const out = run(sb);
  assert.match(out, /Kit updated since last load/);
  assert.match(out, /\+typescript/);
});

test('silent in a folder that holds several repos', () => {
  const sb = sandbox();
  fs.writeFileSync(sb.kit, '# kit');
  fs.mkdirSync(path.join(sb.project, 'a', '.git'), { recursive: true });
  fs.mkdirSync(path.join(sb.project, 'b', '.git'), { recursive: true });
  assert.equal(run(sb), '');
});

test('emits the SessionStart hookSpecificOutput envelope', () => {
  const sb = sandbox();
  fs.writeFileSync(sb.kit, '# kit');
  const payload = JSON.parse(run(sb));
  assert.equal(payload.hookSpecificOutput.hookEventName, 'SessionStart');
  assert.match(payload.hookSpecificOutput.additionalContext, /^<kit-status>/);
});
