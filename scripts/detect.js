#!/usr/bin/env node
// Stack detection shared by /kit and the SessionStart hook.
//
//   node scripts/detect.js [dir]   →   {"tags":[...]}  or  {"multiRepo":["rel/path", ...]}
//
// multiRepo means a folder of repos, not a project: /kit refuses to run there.

'use strict';

const fs = require('fs');
const path = require('path');

// ponytail: repos up to two levels down (<projects>\active\<repo>); deepen if a layout nests further.
const REPO_SEARCH_DEPTH = 2;

const read = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch (_) { return null; } };
const list = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }); } catch (_) { return []; } };
const subdirs = (d) => list(d)
  .filter((e) => e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules')
  .map((e) => path.join(d, e.name));

function markerTags(dir) {
  const names = list(dir).map((e) => e.name);
  const has = (name) => names.includes(name);
  const hasAny = (re) => names.some((n) => re.test(n));
  const pkg = has('package.json') ? read(path.join(dir, 'package.json')) : null;
  // ponytail: substring match on package.json text (also hits "name": "react"); parse deps if that misfires.
  const dep = (name) => pkg !== null && pkg.includes(`"${name}"`);
  const gradle = has('build.gradle') ? read(path.join(dir, 'build.gradle')) : null;
  const gradleKts = has('build.gradle.kts') ? read(path.join(dir, 'build.gradle.kts')) : null;
  const android = /com\.android\.application/;
  const rules = [
    [pkg !== null, ['javascript']],
    [has('tsconfig.json'), ['typescript']],
    [dep('react'), ['react']],
    [dep('vue'), ['vue']],
    [dep('svelte'), ['svelte']],
    [hasAny(/^next\.config\.[cm]?[jt]s$/), ['next', 'react']],
    [hasAny(/^vite\.config\.[cm]?[jt]s$/), ['vite']],
    [hasAny(/^tailwind\.config\.[cm]?[jt]s$/), ['tailwind']],
    [has('requirements.txt') || has('pyproject.toml'), ['python']],
    [has('manage.py'), ['django', 'python']],
    [has('Cargo.toml'), ['rust']],
    [has('go.mod'), ['go']],
    [has('pom.xml') || (gradle !== null && !android.test(gradle)), ['java']],
    [gradleKts !== null && android.test(gradleKts), ['kotlin', 'android']],
    [has('pubspec.yaml'), ['flutter', 'dart']],
    [has('Package.swift'), ['swift']],
    [has('docker-compose.yml') || has('docker-compose.yaml'), ['docker']],
    [has('prisma') && fs.existsSync(path.join(dir, 'prisma', 'schema.prisma')), ['prisma', 'postgres']],
  ];
  return rules.filter(([hit]) => hit).flatMap(([, tags]) => tags);
}

// npm workspaces from the root package.json, kept inside the root (a cloned repo writes this file).
// ponytail: plain folders and "folder/*" only; "**", "!" exclusions and pnpm/yarn formats are ignored.
function workspaceDirs(root) {
  let globs;
  try { globs = JSON.parse(read(path.join(root, 'package.json'))).workspaces; } catch (_) { return []; }
  if (!Array.isArray(globs)) return [];
  const inside = (p) => { const rel = path.relative(root, p); return !rel.startsWith('..') && !path.isAbsolute(rel); };
  return globs
    .filter((g) => typeof g === 'string')
    .flatMap((g) => (g.endsWith('/*') ? subdirs(path.join(root, g.slice(0, -2))) : [path.join(root, g)]))
    .filter(inside);
}

function detectTags(dir) {
  const tags = [dir, ...workspaceDirs(dir)].flatMap(markerTags);
  return [...new Set(tags)].sort();
}

function insideRepo(dir) {
  for (let d = path.resolve(dir); ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, '.git'))) return true;
    if (path.dirname(d) === d) return false;
  }
}

// Repos below a folder that isn't a project itself: not inside a repo and no
// marker files of its own ([] otherwise). Stops once `limit` are found.
function nestedRepos(dir, limit = Infinity) {
  if (insideRepo(dir) || markerTags(dir).length) return [];
  const found = [];
  const walk = (d, depth) => {
    for (const sub of subdirs(d)) {
      if (found.length >= limit) return;
      if (fs.existsSync(path.join(sub, '.git'))) found.push(path.relative(dir, sub).split(path.sep).join('/'));
      else if (depth > 1) walk(sub, depth - 1);
    }
  };
  walk(dir, REPO_SEARCH_DEPTH);
  return found.sort();
}

const isMultiRepo = (dir) => nestedRepos(dir, 2).length >= 2;

module.exports = { detectTags, isMultiRepo };

if (require.main === module) {
  // Same default as the hook, so /kit and the reminder look at the same folder.
  const dir = process.argv[2] || process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const repos = nestedRepos(dir);
  const out = repos.length >= 2 ? { multiRepo: repos } : { tags: detectTags(dir) };
  process.stdout.write(JSON.stringify(out) + '\n');
}
