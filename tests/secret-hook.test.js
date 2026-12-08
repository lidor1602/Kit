'use strict';
// End-to-end tests for the secret-scan hook: install it into a throwaway repo, then make real `git commit`s.
// The fake token is built at runtime so this file passes the privacy check and gitleaks itself.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { findGitleaks } = require('../scripts/secret-hook.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'secret-hook.js');
const FAKE_TOKEN = 'ghp_' + 'Zq8Xv2Lm4Np6Rt1Wy3Bc5Df7Gh9Jk0Ms2Qu4';
// Skip only locally: CI installs gitleaks, so a missing one there must fail the run, not hide these tests.
const noGitleaks = !findGitleaks() && !process.env.CI && 'gitleaks is not installed';

function repo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-secret-'));
  const git = (...args) => spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
  git('init', '-q');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'test');
  const commit = (content, env = process.env) => {
    fs.writeFileSync(path.join(dir, 'file.txt'), content);
    git('add', 'file.txt');
    return spawnSync('git', ['commit', '-q', '-m', 'test commit'], { cwd: dir, encoding: 'utf8', env });
  };
  const install = () => spawnSync(process.execPath, [SCRIPT, dir], { encoding: 'utf8' });
  return { git, commit, install, hook: path.join(dir, '.git', 'hooks', 'pre-commit') };
}

test('blocks a commit with a fake key and lets a clean one through', { skip: noGitleaks }, () => {
  const r = repo();
  const installed = r.install();
  assert.equal(installed.status, 0, installed.stderr);

  const clean = r.commit('hello\n');
  assert.equal(clean.status, 0, clean.stderr);

  const leaky = r.commit(`const token = "${FAKE_TOKEN}";\n`);
  assert.equal(leaky.status, 1);
  assert.match(leaky.stdout + leaky.stderr, /github-pat/);
  assert.doesNotMatch(leaky.stdout + leaky.stderr, new RegExp(FAKE_TOKEN), 'the secret is redacted');
});

test('a second install is a no-op', { skip: noGitleaks }, () => {
  const r = repo();
  r.install();
  const again = r.install();
  assert.equal(again.status, 0, again.stderr);
  assert.match(again.stdout, /already installed/);
});

test('fails closed when gitleaks is gone at commit time', { skip: noGitleaks }, () => {
  const r = repo();
  r.install();
  fs.writeFileSync(r.hook, fs.readFileSync(r.hook, 'utf8').replace(/^gitleaks=.*$/m, "gitleaks='/nowhere/gitleaks'"));
  const gitleaksDir = path.dirname(findGitleaks());
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toUpperCase() !== 'PATH')); // Windows: "Path"
  env.PATH = process.env.PATH.split(path.delimiter).filter((d) => path.resolve(d) !== path.resolve(gitleaksDir)).join(path.delimiter);
  const out = r.commit('hello\n', env);
  assert.equal(out.status, 1);
  assert.match(out.stderr, /gitleaks not found, so the commit is blocked/);
});

test('leaves an existing pre-commit hook alone', () => {
  const r = repo();
  fs.writeFileSync(r.hook, '#!/bin/sh\necho mine\n');
  const out = r.install();
  assert.equal(out.status, 2);
  assert.match(out.stderr, /already has a pre-commit hook/);
  assert.match(out.stderr, /git --pre-commit --staged/, 'prints the line to add');
  assert.equal(fs.readFileSync(r.hook, 'utf8'), '#!/bin/sh\necho mine\n');
});

test('leaves a repo with core.hooksPath alone', () => {
  const r = repo();
  r.git('config', 'core.hooksPath', '.husky/_');
  const out = r.install();
  assert.equal(out.status, 2);
  assert.match(out.stderr, /core\.hooksPath/);
  assert.equal(fs.existsSync(r.hook), false);
});
