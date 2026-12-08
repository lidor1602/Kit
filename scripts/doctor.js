#!/usr/bin/env node
// kit doctor — offline consistency check between kit.md and what Claude Code
// actually has registered/installed. Catches the rot that a hand-maintained
// table accumulates: a marketplace that moved, a plugin listed but never
// installed, a plugin installed but never listed, a section that vanished.
//
//   node scripts/doctor.js [kitPath] [pluginsDir]
//
// Defaults: $CLAUDE_CONFIG_DIR/kit.md (or ~/.claude/kit.md) and the plugins/
// directory next to it. Exit 1 on any ✗ line, 0 otherwise (⚠ lines are advice).

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const REQUIRED_SECTIONS = ['Trusted authors', 'Plugins', 'Skills cheat-sheet', 'Hooks', 'MCPs', 'References'];
const TEMPLATE = path.join(__dirname, '..', 'templates', 'kit.md');

const claudeDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
const kitPath = process.argv[2] || path.join(claudeDir, 'kit.md');
const pluginsDir = process.argv[3] || path.join(claudeDir, 'plugins');

const lines = [];
let errors = 0;
const ok = (m) => lines.push(`  ✓ ${m}`);
const info = (m) => lines.push(`  ◯ ${m}`);
const warn = (m) => lines.push(`  ⚠ ${m}`);
const fail = (m) => { errors += 1; lines.push(`  ✗ ${m}`); };

function readJson(p) {
  // Strip a UTF-8 BOM some Windows editors prepend (breaks JSON.parse).
  return JSON.parse(fs.readFileSync(p, 'utf8').replace(/^﻿/, ''));
}

function missingSections(markdown) {
  const headings = markdown.split(/\r?\n/).filter((l) => l.startsWith('## '));
  return REQUIRED_SECTIONS.filter((s) => !headings.some((h) => h.includes(s)));
}

const PLUGIN_COLUMNS = 5; // Name | Source | Marketplace ID | Tags | Why

function pluginRows(markdown) {
  const section = markdown.split(/\r?\n(?=## )/).find((s) => /^## .*Plugins/.test(s)) || '';
  const rows = [];
  for (const line of section.split(/\r?\n/).filter((l) => l.startsWith('|')).slice(2)) { // header + separator
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (!cells[0]) continue;
    if (cells.length !== PLUGIN_COLUMNS) {
      // A shifted column would otherwise be read as a plausible-looking wrong row.
      fail(`Plugins row "${cells[0]}": ${cells.length} cells, expected ${PLUGIN_COLUMNS}`);
      continue;
    }
    const [name, source, marketplace, tags] = cells;
    rows.push({ name, source, marketplace, tags });
  }
  return rows;
}

function checkSections(label, file) {
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch (e) { fail(`${label}: ${e.message}`); return null; }
  const missing = missingSections(text);
  if (missing.length) fail(`${label}: missing section(s) ${missing.join(', ')}`);
  else ok(`${label}: all ${REQUIRED_SECTIONS.length} sections present`);
  return text;
}

function checkPlugins(kit) {
  let known = {};
  let installed = {};
  try { known = readJson(path.join(pluginsDir, 'known_marketplaces.json')); } catch (e) { warn(`known_marketplaces.json unreadable: ${e.message}`); }
  try { installed = readJson(path.join(pluginsDir, 'installed_plugins.json')).plugins || {}; } catch (e) { warn(`installed_plugins.json unreadable: ${e.message}`); }

  const listed = new Set();
  for (const { name, source, marketplace, tags } of pluginRows(kit)) {
    const id = `${name}@${marketplace}`;
    listed.add(id);
    const registered = known[marketplace];
    if (!registered) {
      // Same plugin name already installed from another marketplace = the row
      // points at the wrong place. Otherwise it's just an opt-in row whose
      // marketplace /kit hasn't added yet, which can't be verified offline.
      const elsewhere = Object.keys(installed).find((k) => k.startsWith(`${name}@`));
      if (elsewhere) fail(`${id}: marketplace "${marketplace}" is not registered, but ${elsewhere} is installed — fix the row`);
      else warn(`${id}: marketplace "${marketplace}" is not registered yet — cannot verify offline (known: ${Object.keys(known).join(', ') || 'none'})`);
      continue;
    }
    const repo = registered.source && registered.source.repo;
    if (repo && repo !== source) warn(`${id}: source "${source}" but marketplace is registered as "${repo}"`);
    if (installed[id]) ok(`${id} installed${installed[id][0] && installed[id][0].version ? ' v' + installed[id][0].version : ''}`);
    else if (/\balways\b/.test(tags)) warn(`${id}: not installed (tagged always — run /kit)`);
    else info(`${id}: not installed (tags: ${tags})`);
  }

  for (const id of Object.keys(installed)) {
    if (!listed.has(id) && !id.startsWith('kit@')) warn(`${id}: installed but not in kit.md`);
  }
}

// In a Kit clone (the project has scripts/privacy-check.js) the privacy hooks must be on and the local
// blocklist present, or private data can reach the public repo.
function checkPrivacyHooks() {
  const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  let root;
  try { root = git(['rev-parse', '--show-toplevel'], process.env.CLAUDE_PROJECT_DIR || process.cwd()); } catch (_) { return; }
  if (!fs.existsSync(path.join(root, 'scripts', 'privacy-check.js'))) return;
  let hooksPath = '';
  try { hooksPath = git(['config', '--get', 'core.hooksPath'], root); } catch (_) { /* unset: git exits 1 */ }
  if (hooksPath === '.githooks') ok('privacy hooks on (core.hooksPath .githooks)');
  else warn(`privacy hooks off (core.hooksPath ${hooksPath ? `is "${hooksPath}"` : 'unset'}) — fix: git -C "${root}" config core.hooksPath .githooks`);
  const list = path.join(root, '.privacy-blocklist');
  if (fs.existsSync(list)) ok('.privacy-blocklist present');
  else warn(`.privacy-blocklist missing, so every commit is blocked — fix: create ${list} with one private term per line (README, "Privacy check")`);
}

console.log(`kit doctor — ${kitPath}`);
const kit = checkSections('kit.md', kitPath);
checkSections('templates/kit.md', TEMPLATE);
if (kit) checkPlugins(kit);
checkPrivacyHooks();
console.log(lines.join('\n'));
console.log(errors ? `\n${errors} problem(s) found.` : '\nAll good.');
process.exit(errors ? 1 : 0);
