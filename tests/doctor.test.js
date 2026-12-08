'use strict';
// Tests for scripts/doctor.js — the offline consistency check for kit.md.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const DOCTOR = path.join(__dirname, '..', 'scripts', 'doctor.js');

const SECTIONS = ['## 🛡️ Trusted authors', '## 🧱 Plugins', '## ⚙️ Skills cheat-sheet',
  '## 🪝 Hooks', '## 🔌 MCPs', '## 📚 References'];

const PLUGIN_HEADER = '| Name | Source | Marketplace ID | Tags | Why |\n|---|---|---|---|---|\n';

function kitMd({ rows = [], omit = [] } = {}) {
  return SECTIONS.filter((s) => !omit.includes(s)).map((s) =>
    s === '## 🧱 Plugins' ? `${s}\n\n${PLUGIN_HEADER}${rows.join('\n')}\n` : `${s}\n\nnothing\n`
  ).join('\n');
}

function fixture({ kit, marketplaces = {}, installed = {} }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-doctor-'));
  const plugins = path.join(root, 'plugins');
  fs.mkdirSync(plugins);
  fs.writeFileSync(path.join(root, 'kit.md'), kit);
  fs.writeFileSync(path.join(plugins, 'known_marketplaces.json'), JSON.stringify(marketplaces));
  fs.writeFileSync(path.join(plugins, 'installed_plugins.json'), JSON.stringify({ version: 2, plugins: installed }));
  return { kitPath: path.join(root, 'kit.md'), plugins };
}

// project: the folder the doctor treats as the current project. Defaults to the fixture's own folder (not a
// git repo), so the Kit-clone privacy check stays out of the other tests.
function run({ kitPath, plugins }, project = path.dirname(kitPath)) {
  const res = spawnSync(process.execPath, [DOCTOR, kitPath, plugins],
    { encoding: 'utf8', cwd: project, env: { ...process.env, CLAUDE_PROJECT_DIR: project } });
  return { code: res.status, out: res.stdout + res.stderr };
}

// A throwaway git repo that looks like a Kit clone.
function kitClone({ hooksOn, list }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-clone-'));
  spawnSync('git', ['init', '-q'], { cwd: dir });
  fs.mkdirSync(path.join(dir, 'scripts'));
  fs.writeFileSync(path.join(dir, 'scripts', 'privacy-check.js'), '');
  if (hooksOn) spawnSync('git', ['config', 'core.hooksPath', '.githooks'], { cwd: dir });
  if (list) fs.writeFileSync(path.join(dir, '.privacy-blocklist'), 'term\n');
  return dir;
}

const GOOD_ROW = '| superpowers | anthropics/claude-plugins-official | claude-plugins-official | always | skills |';
const OFFICIAL = { 'claude-plugins-official': { source: { source: 'github', repo: 'anthropics/claude-plugins-official' } } };
const INSTALLED_SP = { 'superpowers@claude-plugins-official': [{ scope: 'user', version: '6.3.0' }] };

test('clean kit passes', () => {
  const r = run(fixture({ kit: kitMd({ rows: [GOOD_ROW] }), marketplaces: OFFICIAL, installed: INSTALLED_SP }));
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /superpowers@claude-plugins-official/);
});

test('flags a marketplace id that is not registered', () => {
  const stale = '| superpowers | obra/superpowers | superpowers-dev | always | skills |';
  const r = run(fixture({ kit: kitMd({ rows: [stale] }), marketplaces: OFFICIAL, installed: INSTALLED_SP }));
  assert.equal(r.code, 1);
  assert.match(r.out, /superpowers-dev/);
  assert.match(r.out, /not registered/);
});

test('only warns on an unregistered marketplace when nothing by that name is installed', () => {
  const optIn = '| graphify | safishamsi/graphify | graphify | big-codebase | graph |';
  const r = run(fixture({ kit: kitMd({ rows: [GOOD_ROW, optIn] }), marketplaces: OFFICIAL, installed: INSTALLED_SP }));
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /⚠ graphify@graphify.*not registered yet/);
});

test('warns when the row source disagrees with the registered marketplace repo', () => {
  const drift = '| superpowers | obra/superpowers | claude-plugins-official | always | skills |';
  const r = run(fixture({ kit: kitMd({ rows: [drift] }), marketplaces: OFFICIAL, installed: INSTALLED_SP }));
  assert.equal(r.code, 0);
  assert.match(r.out, /source .*obra\/superpowers.* registered as .*anthropics\/claude-plugins-official/);
});

test('warns on an always-tagged plugin that is not installed', () => {
  const r = run(fixture({ kit: kitMd({ rows: [GOOD_ROW] }), marketplaces: OFFICIAL, installed: {} }));
  assert.equal(r.code, 0);
  assert.match(r.out, /not installed/);
});

test('warns on installed plugins missing from kit.md (ignores kit itself)', () => {
  const installed = { ...INSTALLED_SP,
    'frontend-design@claude-plugins-official': [{ scope: 'user' }],
    'kit@lidor-skills': [{ scope: 'user' }] };
  const r = run(fixture({ kit: kitMd({ rows: [GOOD_ROW] }), marketplaces: OFFICIAL, installed }));
  assert.equal(r.code, 0);
  assert.match(r.out, /frontend-design@claude-plugins-official.*not in kit\.md/);
  assert.doesNotMatch(r.out, /kit@lidor-skills/);
});

test('fails on a Plugins row with the wrong number of columns', () => {
  const shifted = '| superpowers | anthropics/claude-plugins-official | always | skills |';
  const r = run(fixture({ kit: kitMd({ rows: [GOOD_ROW, shifted] }), marketplaces: OFFICIAL, installed: INSTALLED_SP }));
  assert.equal(r.code, 1);
  assert.match(r.out, /✗ Plugins row "superpowers": 4 cells, expected 5/);
  assert.doesNotMatch(r.out, /superpowers@always/);
});

test('fails when a required section is missing', () => {
  const r = run(fixture({ kit: kitMd({ rows: [GOOD_ROW], omit: ['## 📚 References'] }), marketplaces: OFFICIAL, installed: INSTALLED_SP }));
  assert.equal(r.code, 1);
  assert.match(r.out, /References/);
});

test('fails clearly when kit.md does not exist', () => {
  const f = fixture({ kit: '', marketplaces: OFFICIAL });
  const r = run({ kitPath: path.join(path.dirname(f.kitPath), 'missing.md'), plugins: f.plugins });
  assert.equal(r.code, 1);
  assert.match(r.out, /missing\.md/);
});

test('in a Kit clone, warns with the fixes when the privacy hooks are off and the list is missing', () => {
  const clone = kitClone({ hooksOn: false, list: false });
  const r = run(fixture({ kit: kitMd({ rows: [GOOD_ROW] }), marketplaces: OFFICIAL, installed: INSTALLED_SP }), clone);
  assert.equal(r.code, 0, r.out); // warnings, not failures
  assert.match(r.out, /⚠ privacy hooks off \(core\.hooksPath unset\) — fix: git -C ".+" config core\.hooksPath \.githooks/);
  assert.match(r.out, /⚠ \.privacy-blocklist missing, so every commit is blocked — fix: create .+\.privacy-blocklist/);
});

test('in a Kit clone with the hooks on and the list present, says so', () => {
  const clone = kitClone({ hooksOn: true, list: true });
  const r = run(fixture({ kit: kitMd({ rows: [GOOD_ROW] }), marketplaces: OFFICIAL, installed: INSTALLED_SP }), clone);
  assert.match(r.out, /✓ privacy hooks on/);
  assert.match(r.out, /✓ \.privacy-blocklist present/);
  assert.doesNotMatch(r.out, /⚠/);
});

test('outside a Kit clone, no privacy lines', () => {
  const r = run(fixture({ kit: kitMd({ rows: [GOOD_ROW] }), marketplaces: OFFICIAL, installed: INSTALLED_SP }));
  assert.doesNotMatch(r.out, /privacy/);
});
