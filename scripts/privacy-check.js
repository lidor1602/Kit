#!/usr/bin/env node
// Blocks a commit that would publish private data. Kit is a public repo.
//
//   .githooks/pre-commit  → node scripts/privacy-check.js                  (staged added lines + file names)
//   .githooks/commit-msg  → node scripts/privacy-check.js --message <file> (the commit message)
//
// Built-in rules: paths on the G: drive and common secret formats. Private terms (username, server IP,
// private repo names) come from `.privacy-blocklist` at the repo root: gitignored, one term per line,
// `#` for comments, and `!phrase` to allow a phrase that contains a term (e.g. the public repo name).
// Without that file every commit is blocked.

'use strict';

const fs = require('fs');
const { execFileSync } = require('child_process');

const LIST = '.privacy-blocklist';

const RULES = [
  ['path on the G: drive', /\bG:[\\/]/i],
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['sk- API key', /\bsk-[A-Za-z0-9_-]{20,}/],
  ['GitHub token', /\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/],
  ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/],
  ['Slack token', /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  // A quoted value of 16+ chars assigned to a key/secret/token/password name, as in JSON or code.
  ['hardcoded secret', /(api_?key|secret|token|passw(?:or)?d)\w*['"]?\s*[:=]\s*['"][^'"\s$<{]{16,}['"]/i],
  // .env style: NAME=value at the start of a line.
  ['hardcoded secret', /^\s*(export\s+)?[A-Z0-9_]*(API_?KEY|SECRET|TOKEN|PASSWORD)[A-Z0-9_]*=[^\s$<{'"]{16,}/],
];

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function loadList() {
  if (!fs.existsSync(LIST)) return null;
  const block = [];
  const allow = [];
  for (const raw of fs.readFileSync(LIST, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('!')) allow.push(new RegExp(escape(line.slice(1).trim()), 'gi'));
    else block.push([line, new RegExp(`${/^\w/.test(line) ? '\\b' : ''}${escape(line)}${/\w$/.test(line) ? '\\b' : ''}`, 'i')]);
  }
  return { block, allow };
}

function check(text, list) {
  const hits = RULES.filter(([, re]) => re.test(text)).map(([name]) => name);
  const cleaned = list.allow.reduce((t, re) => t.replace(re, ''), text);
  for (const [term, re] of list.block) if (re.test(cleaned)) hits.push(`blocklist term "${term}"`);
  return hits;
}

// Added lines and file names from the staged diff, as [where, text].
function stagedLines() {
  const diff = execFileSync('git', ['diff', '--cached', '-U0', '--no-color', '--no-ext-diff', '--diff-filter=ACMR'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const out = [];
  let file = '';
  let n = 0;
  for (const line of diff.split('\n')) {
    if (line.startsWith('+++ ')) {
      file = line.slice(4).replace(/^b\//, '');
      out.push([`${file} (file name)`, file]);
    } else if (line.startsWith('@@')) {
      n = Number((/\+(\d+)/.exec(line) || [0, 0])[1]);
    } else if (line.startsWith('+')) {
      out.push([`${file}:${n++}`, line.slice(1)]);
    }
  }
  return out;
}

function messageLines(file) {
  return fs.readFileSync(file, 'utf8').split(/\r?\n/)
    .map((text, i) => [`commit message line ${i + 1}`, text])
    .filter(([, text]) => !text.startsWith('#'));
}

const list = loadList();
if (!list) {
  console.error(`privacy-check: ${LIST} is missing, so the commit is blocked.\n` +
    `Create it at the repo root (it is gitignored): one private term per line (username, server IP,\n` +
    `private repo names), '#' for comments, '!phrase' to allow a phrase such as the public repo name.`);
  process.exit(1);
}

const msgAt = process.argv.indexOf('--message');
const lines = msgAt > -1 ? messageLines(process.argv[msgAt + 1]) : stagedLines();
const found = [];
for (const [where, text] of lines) {
  if (where.startsWith(`${LIST} `)) found.push(`${where}: the blocklist itself`);
  for (const hit of check(text, list)) found.push(`${where}: ${hit}`);
}

if (found.length) {
  console.error(`privacy-check: commit blocked, private data found:\n  ${found.join('\n  ')}\n` +
    `Fix those lines. If a hit is wrong, add a '!phrase' line to ${LIST}.`);
  process.exit(1);
}
