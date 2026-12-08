'use strict';
// End-to-end tests for the privacy check: real `git commit`s in a throwaway repo whose core.hooksPath points
// at Kit's .githooks. Bad strings are built at runtime so this file passes the check itself.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const HOOKS = path.join(__dirname, '..', '.githooks').replace(/\\/g, '/');
const TERM = 'acme' + '-private';
const LIST = `# test list\n${TERM}\n!${TERM}/public\n`;

function repo(list = LIST) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-privacy-'));
  const git = (...args) => spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
  git('init', '-q');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'test');
  git('config', 'core.hooksPath', HOOKS);
  if (list !== null) fs.writeFileSync(path.join(dir, '.privacy-blocklist'), list);
  const commit = (content, message = 'test commit') => {
    fs.writeFileSync(path.join(dir, 'file.txt'), content);
    git('add', 'file.txt');
    return git('commit', '-q', '-m', message);
  };
  return { commit, git };
}

test('lets a clean commit through, including an allowed phrase', () => {
  const r = repo().commit(`hello\nsee ${TERM}/public for details\n`);
  assert.equal(r.status, 0, r.stderr);
});

test('blocks a blocklist term, a G: drive path and a secret, naming each', () => {
  const r = repo().commit([`made for ${TERM}`, 'G' + ':\\work\\notes', 'key: sk-' + 'a1'.repeat(12), '"MY_API_KEY": "' + 'x9'.repeat(10) + '"'].join('\n'));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /file\.txt:1: blocklist term "acme-private"/);
  assert.match(r.stderr, /file\.txt:2: path on the G: drive/);
  assert.match(r.stderr, /file\.txt:3: sk- API key/);
  assert.match(r.stderr, /file\.txt:4: hardcoded secret/);
});

test('blocks a blocklist term in the commit message', () => {
  const r = repo().commit('clean\n', `fix for ${TERM}`);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /commit message line 1: blocklist term/);
});

test('blocks every commit when the list is missing', () => {
  const r = repo(null).commit('clean\n');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /\.privacy-blocklist is missing/);
});

test('blocks committing the list itself', () => {
  const { git } = repo();
  git('add', '-f', '.privacy-blocklist');
  const r = git('commit', '-q', '-m', 'oops');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /the blocklist itself/);
});
