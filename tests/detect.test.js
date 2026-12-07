'use strict';
// Tests for scripts/detect.js — the stack detection /kit and the SessionStart hook share.
// Each case builds a throwaway folder. Tag cases call detectTags directly; the
// folder-of-repos cases run the CLI the way the /kit skill does.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const DETECT = path.join(__dirname, '..', 'scripts', 'detect.js');
const { detectTags } = require(DETECT);

// files: { 'relative/path': 'content' }; a path ending in '/' makes a directory.
function folder(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-detect-'));
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(root, rel);
    if (rel.endsWith('/')) { fs.mkdirSync(full, { recursive: true }); continue; }
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
  }
  return root;
}

function detect(dir) {
  const res = spawnSync(process.execPath, [DETECT, dir], { encoding: 'utf8' });
  assert.equal(res.status, 0, res.stderr);
  return JSON.parse(res.stdout);
}

const markerCases = [
  { files: { 'package.json': '{}' }, want: ['javascript'] },
  { files: { 'package.json': '{"dependencies":{"react":"^19"}}', 'tsconfig.json': '{}', 'vite.config.ts': '' },
    want: ['javascript', 'react', 'typescript', 'vite'] },
  { files: { 'package.json': '{"dependencies":{"vue":"^3"}}' }, want: ['javascript', 'vue'] },
  { files: { 'next.config.mjs': '' }, want: ['next', 'react'] },
  { files: { 'tailwind.config.js': '' }, want: ['tailwind'] },
  { files: { 'requirements.txt': '' }, want: ['python'] },
  { files: { 'manage.py': '', 'pyproject.toml': '' }, want: ['django', 'python'] },
  { files: { 'Cargo.toml': '' }, want: ['rust'] },
  { files: { 'go.mod': '' }, want: ['go'] },
  { files: { 'pom.xml': '' }, want: ['java'] },
  { files: { 'build.gradle': 'plugins { id "java" }' }, want: ['java'] },
  { files: { 'build.gradle': 'apply plugin: "com.android.application"' }, want: [] },
  { files: { 'build.gradle.kts': 'plugins { id("com.android.application") }' }, want: ['android', 'kotlin'] },
  { files: { 'pubspec.yaml': '' }, want: ['dart', 'flutter'] },
  { files: { 'Package.swift': '' }, want: ['swift'] },
  { files: { 'docker-compose.yaml': '' }, want: ['docker'] },
  { files: { 'prisma/schema.prisma': '' }, want: ['postgres', 'prisma'] },
  { files: { 'README.md': '' }, want: [] },
];

for (const { files, want } of markerCases) {
  test(`detects [${want.join(', ')}] from ${Object.keys(files).join(' + ')}`, () => {
    assert.deepEqual(detectTags(folder(files)), want);
  });
}

test('reads the stack of every npm workspace, not just the root', () => {
  const dir = folder({
    'package.json': '{"workspaces":["apps/*","packages/shared"]}',
    'tsconfig.base.json': '{}',
    'apps/web/package.json': '{"dependencies":{"react":"^19"}}',
    'apps/web/vite.config.ts': '',
    'apps/server/tsconfig.json': '{}',
    'packages/shared/package.json': '{}',
    'packages/other/Cargo.toml': '',
  });
  assert.deepEqual(detectTags(dir), ['javascript', 'react', 'typescript', 'vite']);
});

test('ignores workspace entries that are not strings or point outside the root', () => {
  const dir = folder({
    'project/package.json': '{"workspaces":[1,null,"../*","../sibling"]}',
    'sibling/Cargo.toml': '',
  });
  assert.deepEqual(detectTags(path.join(dir, 'project')), ['javascript']);
});

test('a folder holding several repos reports them instead of a stack', () => {
  const dir = folder({
    'active/one/.git/': '',
    'active/one/package.json': '{}',
    'paused/two/.git/': '',
    'notes.md': '',
  });
  assert.deepEqual(detect(dir), { multiRepo: ['active/one', 'paused/two'] });
});

test('a repo with nested repos inside it is still one project', () => {
  const dir = folder({
    '.git/': '',
    'package.json': '{}',
    'vendor/a/.git/': '',
    'vendor/b/.git/': '',
  });
  assert.deepEqual(detect(dir), { tags: ['javascript'] });
});

test('a non-git project with its own markers and cloned repos inside is still one project', () => {
  const dir = folder({
    'package.json': '{}',
    'vendor/a/.git/': '',
    'vendor/b/.git/': '',
  });
  assert.deepEqual(detect(dir), { tags: ['javascript'] });
});

test('with no folder argument the CLI reads CLAUDE_PROJECT_DIR, like the hook', () => {
  const dir = folder({ 'go.mod': '' });
  const res = spawnSync(process.execPath, [DETECT], {
    encoding: 'utf8', cwd: os.tmpdir(), env: { ...process.env, CLAUDE_PROJECT_DIR: dir },
  });
  assert.deepEqual(JSON.parse(res.stdout), { tags: ['go'] });
});

test('a subfolder of a repo is part of that project, not a multi-repo folder', () => {
  const dir = folder({
    '.git/': '',
    'tools/x/.git/': '',
    'tools/y/.git/': '',
    'tools/package.json': '{}',
  });
  assert.deepEqual(detect(path.join(dir, 'tools')), { tags: ['javascript'] });
});
