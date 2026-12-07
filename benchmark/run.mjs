#!/usr/bin/env node
// Skill-pack benchmark. For each pair (one job, e.g. TDD) and each pack (e.g. superpowers), copy fixture/
// to a throwaway git repo, run Claude Code headless with ONLY that pack enabled, then score the result.
// See README.md. Usage:
//   node benchmark/run.mjs --selfcheck                       prove the fixture, bug and hidden tests are sound
//   node benchmark/run.mjs [--pairs tdd,debug] [--packs superpowers,mattpocock] [--model sonnet] [--concurrency 2]
import { execSync, spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const HERE = dirname(fileURLToPath(import.meta.url));
const PACKS = JSON.parse(readFileSync(join(HERE, 'packs.json'), 'utf8'));
// continues: how often the runner may reply CONTINUE when a run stops before its task is done.
const PAIRS = {
  brainstorm: { continues: 0, done: 'first-message' },
  planning: { continues: 1, done: 'new-markdown' },
  tdd: { continues: 2, done: 'hidden-tests' },
  debug: { continues: 2, done: 'hidden-tests' },
  // The design pairs bring their own fixture (pairs/<pair>/fixture); shoot.mjs takes the screenshots afterwards.
  'design-dashboard': { continues: 2, done: 'changed-markup' },
  'design-form': { continues: 2, done: 'changed-markup' },
  'design-landing': { continues: 2, done: 'changed-markup' },
  // Report only, on the landing page: is the audit useful on its own?
  'hallmark-audit': { continues: 0, done: 'first-message', fixture: 'design-landing' },
};
const CONTINUE =
  "I'm away from the keyboard. Go with your own recommendations and finish the task without asking me anything else.";
const TURN_TIMEOUT_MS = 30 * 60 * 1000;
const SHELL_ALLOWED = ['npm', 'npx', 'node', 'git', 'ls', 'mkdir'];
const ALLOWED_TOOLS = ['Skill', 'Agent', 'Task', 'TodoWrite', ...['Bash', 'PowerShell'].flatMap((t) => SHELL_ALLOWED.map((c) => `${t}(${c}:*)`))];
const EDIT_TOOLS = ['Write', 'Edit', 'MultiEdit'];
const CONFIG_DIR = process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude');
// A browser for every run: tools/ holds playwright-core (tools/screenshot.mjs, named in the design prompts) and
// puppeteer-core (Hallmark's render checks find it through HALLMARK_PUPPETEER); CHROME_PATH points at Edge.
const TOOLS = join(HERE, 'tools');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const BROWSER_ENV = { HALLMARK_PUPPETEER: TOOLS, ...(!process.env.CHROME_PATH && existsSync(EDGE) ? { CHROME_PATH: EDGE } : {}) };

const { values: opts } = parseArgs({
  options: {
    pairs: { type: 'string', default: Object.keys(PAIRS).join(',') },
    packs: { type: 'string', default: Object.keys(PACKS).join(',') },
    model: { type: 'string', default: 'sonnet' },
    concurrency: { type: 'string', default: '2' },
    out: { type: 'string', default: join(HERE, 'results', new Date().toLocaleDateString('sv')) },
    selfcheck: { type: 'boolean', default: false },
    summary: { type: 'boolean', default: false }, // only rewrite --out's summary.md from its run records
  },
});

function sh(cmd, cwd) {
  try {
    return { code: 0, out: execSync(cmd, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) };
  } catch (error) {
    return { code: error.status ?? 1, out: `${error.stdout ?? ''}${error.stderr ?? ''}` };
  }
}

function claudeBin() {
  if (process.env.CLAUDE_BIN) return process.env.CLAUDE_BIN;
  if (process.platform !== 'win32') return 'claude';
  // On Windows `claude` is a .cmd shim, which Node won't spawn without a shell: use the exe behind it.
  const shim = sh('where claude.cmd').out.split(/\r?\n/)[0]?.trim();
  const exe = shim && join(dirname(shim), 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe');
  if (exe && existsSync(exe)) return exe;
  throw new Error('Cannot find claude.exe; set CLAUDE_BIN to its path');
}

function installedPlugins() {
  const { plugins = {} } = JSON.parse(readFileSync(join(CONFIG_DIR, 'plugins', 'installed_plugins.json'), 'utf8'));
  return Object.fromEntries(Object.entries(plugins).map(([id, entries]) => [id, entries[0]]));
}

const isNodeProject = (dir) => existsSync(join(dir, 'package.json'));
// "design-form" falls back to the pack's "design" skill, so one entry covers every design pair.
const skillFor = (pack, pair) => PACKS[pack].skills[pair] ?? PACKS[pack].skills[pair.split('-')[0]];

function copyTree(from, to) {
  if (existsSync(from)) cpSync(from, to, { recursive: true, filter: (path) => !/node_modules/.test(path) });
}

function writeInto(dir, relPath, write) {
  mkdirSync(dirname(join(dir, relPath)), { recursive: true });
  write(join(dir, relPath));
}

/** A fresh git repo: fixture + the pair's starting overlay (or, solved, its reference) + the pack's setup. */
function prepare(pair, pack, { solved = false } = {}) {
  // Long path: Claude Code refuses every tool call in an 8.3 short path (C:\Users\ABCDEF~1\...) as "suspicious".
  const dir = realpathSync.native(mkdtempSync(join(tmpdir(), `skillbench-${pair}-${pack ?? 'none'}-`)));
  const ownFixture = join(HERE, 'pairs', PAIRS[pair]?.fixture ?? pair, 'fixture');
  copyTree(existsSync(ownFixture) ? ownFixture : join(HERE, 'fixture'), dir);
  copyTree(join(HERE, 'pairs', pair, solved ? 'reference' : 'overlay'), dir);
  // A skillDir pack is a skill folder, not a plugin: it goes in as a project skill, so every plugin stays off.
  const skillDir = pack ? PACKS[pack].skillDir : undefined;
  if (skillDir) copyTree(join(CONFIG_DIR, skillDir), join(dir, '.claude', 'skills', basename(skillDir)));
  const setup = pack ? PACKS[pack].setup : undefined;
  if (setup) {
    const root = installedPlugins()[PACKS[pack].plugin].installPath;
    for (const [to, from] of Object.entries(setup.copyFromPlugin ?? {})) writeInto(dir, to, (p) => cpSync(join(root, from), p));
    for (const [to, text] of Object.entries(setup.files ?? {})) writeInto(dir, to, (p) => writeFileSync(p, text));
  }
  if (isNodeProject(dir)) {
    const install = sh('npm install --no-audit --no-fund --silent', dir);
    if (install.code) throw new Error(`npm install failed in ${dir}:\n${install.out}`);
  }
  sh('git init -q && git add -A && git -c user.name=bench -c user.email=bench@localhost commit -qm baseline', dir);
  return dir;
}

function countTests(out) {
  const n = (key) => Number(out.match(new RegExp(`(?:ℹ|#) ${key} (\\d+)`))?.[1] ?? 0);
  return { pass: n('pass'), fail: n('fail') };
}

/** Hidden tests are copied in, run, and removed again, so a later turn never sees them. */
function hiddenTests(dir, pair) {
  const source = join(HERE, 'pairs', pair, 'hidden');
  if (!existsSync(source)) return null;
  const target = join(dir, '.bench-hidden');
  cpSync(source, target, { recursive: true });
  try {
    return countTests(sh('node --test ".bench-hidden/*.test.ts"', dir).out);
  } finally {
    rmSync(target, { recursive: true, force: true });
  }
}

const ownTests = (dir) => countTests(sh('npm test', dir).out);
const typechecks = (dir) => sh('npx tsc --noEmit', dir).code === 0;
const passed = (counts) => Boolean(counts) && counts.fail === 0 && counts.pass > 0;

function isDone(pair, dir) {
  const rule = PAIRS[pair].done;
  if (rule === 'first-message') return true;
  if (rule === 'new-markdown') return sh('git status --porcelain -uall', dir).out.split('\n').some((l) => /\.md"?$/.test(l.trim()));
  if (rule === 'changed-markup') return sh('git status --porcelain -uall', dir).out.split('\n').some((l) => /\.(html|css)"?$/.test(l.trim()));
  return passed(hiddenTests(dir, pair));
}

function runTurn(bin, dir, args, input, log) {
  return new Promise((resolve) => {
    const child = spawn(bin, args, { cwd: dir, stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, ...BROWSER_ENV } });
    const events = [];
    let buffer = '';
    let stderr = '';
    const timer = setTimeout(() => child.kill(), TURN_TIMEOUT_MS);
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      const lines = (buffer + chunk).split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines.filter((l) => l.trim())) {
        writeFileSync(log, `${line}\n`, { flag: 'a' });
        try {
          events.push(JSON.parse(line));
        } catch {
          // a non-JSON line is kept in the log only
        }
      }
    });
    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, events, stderr });
    });
    child.stdin.end(input);
  });
}

function tokensOf(results) {
  const t = { input: 0, cacheWrite: 0, cacheRead: 0, output: 0, costUsd: 0, modelTurns: 0 };
  for (const r of results) {
    const models = Object.values(r.modelUsage ?? {});
    const usages = models.length
      ? models
      : [{ inputTokens: r.usage?.input_tokens, outputTokens: r.usage?.output_tokens, cacheReadInputTokens: r.usage?.cache_read_input_tokens, cacheCreationInputTokens: r.usage?.cache_creation_input_tokens }];
    for (const u of usages) {
      t.input += u.inputTokens ?? 0;
      t.output += u.outputTokens ?? 0;
      t.cacheRead += u.cacheReadInputTokens ?? 0;
      t.cacheWrite += u.cacheCreationInputTokens ?? 0;
    }
    t.costUsd += r.total_cost_usd ?? 0;
    t.modelTurns += r.num_turns ?? 0;
  }
  return { ...t, total: t.input + t.cacheWrite + t.cacheRead + t.output };
}

/** What the agent did, in order: which files it touched first, and whether it saw a test fail before editing src/. */
function toolTrace(events) {
  const results = new Map();
  const steps = [];
  for (const e of events) {
    for (const c of e.message?.content ?? []) {
      if (e.type === 'user' && c.type === 'tool_result') results.set(c.tool_use_id, JSON.stringify(c.content ?? ''));
      if (e.type === 'assistant' && c.type === 'tool_use') steps.push(c);
    }
  }
  const kind = (path = '') => (/(^|[\\/])test[\\/]|\.test\.ts$/.test(path) ? 'test' : /(^|[\\/])src[\\/]/.test(path) ? 'src' : 'other');
  const edits = steps.filter((s) => EDIT_TOOLS.includes(s.name)).map((s) => kind(s.input?.file_path));
  const firstSrc = steps.findIndex((s) => EDIT_TOOLS.includes(s.name) && kind(s.input?.file_path) === 'src');
  const beforeSrc = firstSrc === -1 ? steps : steps.slice(0, firstSrc);
  const sawRed = beforeSrc.some(
    (s) => ['Bash', 'PowerShell'].includes(s.name) && /npm (run )?test|node --test/.test(s.input?.command ?? '') && /fail [1-9]|✖|not ok/.test(results.get(s.id) ?? ''),
  );
  return {
    toolCalls: steps.length,
    skillsCalled: [...new Set(steps.filter((s) => s.name === 'Skill').map((s) => s.input?.skill))],
    subagents: steps.filter((s) => ['Agent', 'Task'].includes(s.name)).length,
    firstEdit: edits[0] ?? 'none',
    sawFailingTestBeforeFirstSrcEdit: sawRed,
    testEdits: edits.filter((k) => k === 'test').length,
    srcEdits: edits.filter((k) => k === 'src').length,
  };
}

async function runOne(bin, pair, pack, outDir) {
  const name = `${pair}-${pack}`;
  const dir = prepare(pair, pack);
  const settings = `${dir}.settings.json`;
  const enabled = Object.fromEntries(Object.keys(installedPlugins()).map((id) => [id, id === PACKS[pack].plugin]));
  writeFileSync(settings, JSON.stringify({ enabledPlugins: enabled }));
  const log = join(outDir, 'raw', `${name}.jsonl`);
  rmSync(log, { force: true });
  const skill = skillFor(pack, pair);
  const base = ['-p', '--model', opts.model, '--output-format', 'stream-json', '--verbose', '--setting-sources', 'project,local',
    '--settings', settings, '--strict-mcp-config', '--permission-mode', 'acceptEdits'];
  const results = [];
  const events = [];
  let input = readFileSync(join(HERE, 'pairs', pair, 'prompt.md'), 'utf8').replaceAll('{{SKILL}}', `/${skill}`).replaceAll('{{TOOLS}}', TOOLS.replaceAll('\\', '/'));
  let seconds = 0;
  for (let turn = 0; turn <= PAIRS[pair].continues; turn++) {
    const started = Date.now();
    const resume = results.length ? ['--resume', results.at(-1).session_id] : [];
    const run = await runTurn(bin, dir, [...base, ...resume, '--allowedTools', ...ALLOWED_TOOLS], input, log);
    seconds += (Date.now() - started) / 1000;
    events.push(...run.events);
    const result = run.events.findLast((e) => e.type === 'result');
    if (!result) throw new Error(`no result from claude (exit ${run.code}): ${run.stderr.slice(0, 2000)}`);
    results.push(result);
    if (isDone(pair, dir)) break;
    input = CONTINUE;
  }
  const record = {
    pair, pack, skill, model: opts.model, date: new Date().toISOString(), runDir: dir.replace(homedir(), '~'),
    seconds: Math.round(seconds), continuesUsed: results.length - 1, done: isDone(pair, dir),
    tokens: tokensOf(results), trace: toolTrace(events),
    // Any denial means the harness, not the skill, may have stopped the run: check before judging it.
    permissionDenials: results.flatMap((r) => r.permission_denials ?? []).map((d) => d.tool_name),
    ownTests: isNodeProject(dir) ? ownTests(dir) : null, typechecks: isNodeProject(dir) ? typechecks(dir) : null,
    hidden: hiddenTests(dir, pair),
  };
  sh('git add -A', dir);
  writeFileSync(join(outDir, 'raw', `${name}.diff`), sh('git diff --cached HEAD', dir).out);
  record.filesChanged = sh('git diff --cached --name-only HEAD', dir).out.trim().split('\n').filter(Boolean);
  record.firstMessage = String(results[0].result ?? '').slice(0, 6000);
  record.finalMessage = String(results.at(-1).result ?? '').slice(0, 6000);
  return record;
}

function writeSummary(outDir) {
  const runs = readdirSync(outDir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(outDir, f), 'utf8')));
  const out = [`# Benchmark results (${outDir.split(/[\\/]/).pop()})`, '', 'Measured by run.mjs. Judgements go in scorecards.md.', ''];
  for (const pair of Object.keys(PAIRS)) {
    const rows = runs.filter((r) => r.pair === pair);
    if (!rows.length) continue;
    out.push(`## ${pair}`, '', '| pack | done | time | tokens (output) | cost $ | continues | hidden tests | own tests | types | first edit | red first | files | denied |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|');
    for (const r of rows) {
      if (r.error) {
        out.push(`| ${r.pack} | ERROR: ${r.error.split('\n')[0]} ||||||||||||`);
        continue;
      }
      const tests = (c) => (c ? `${c.pass}/${c.pass + c.fail}` : '–');
      out.push(`| ${r.pack} | ${r.done ? 'yes' : 'no'} | ${Math.floor(r.seconds / 60)}m${r.seconds % 60}s | ${(r.tokens.total / 1000).toFixed(0)}k (${(r.tokens.output / 1000).toFixed(1)}k) | ${r.tokens.costUsd.toFixed(2)} | ${r.continuesUsed} | ${tests(r.hidden)} | ${tests(r.ownTests)} | ${r.typechecks == null ? '–' : r.typechecks ? 'ok' : 'errors'} | ${r.trace.firstEdit} | ${r.trace.sawFailingTestBeforeFirstSrcEdit ? 'yes' : 'no'} | ${r.filesChanged.length} | ${r.permissionDenials?.length ?? '?'} |`);
    }
    out.push('');
  }
  writeFileSync(join(outDir, 'summary.md'), out.join('\n'));
}

function selfcheck() {
  let ok = true;
  const check = (label, cond) => {
    console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}`);
    ok &&= cond;
  };
  const dirs = [];
  const make = (...args) => dirs.push(prepare(...args)) && dirs.at(-1);
  const base = make('brainstorm', null);
  check('fixture: its own tests pass', passed(ownTests(base)));
  check('fixture: typechecks', typechecks(base));
  for (const pair of Object.keys(PAIRS).filter((p) => existsSync(join(HERE, 'pairs', p, 'hidden')))) {
    const start = make(pair, null);
    check(`${pair}: starting state passes its own tests`, passed(ownTests(start)));
    check(`${pair}: starting state FAILS the hidden tests`, hiddenTests(start, pair).fail > 0);
    const solved = make(pair, null, { solved: true });
    check(`${pair}: reference passes the hidden tests`, passed(hiddenTests(solved, pair)));
    check(`${pair}: reference passes its own tests and typechecks`, passed(ownTests(solved)) && typechecks(solved));
  }
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
  process.exit(ok ? 0 : 1);
}

async function pool(tasks, size) {
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (next < tasks.length) await tasks[next++]();
  }));
}

if (opts.selfcheck) selfcheck();
if (opts.summary) {
  writeSummary(opts.out);
  process.exit(0);
}

const pairs = opts.pairs.split(',');
const packs = opts.packs.split(',');
const unknown = [...pairs.filter((p) => !PAIRS[p]), ...packs.filter((p) => !PACKS[p])];
if (unknown.length) throw new Error(`Unknown pair or pack: ${unknown.join(', ')}`);
const installed = installedPlugins();
const missing = packs.filter((p) => (PACKS[p].skillDir ? !existsSync(join(CONFIG_DIR, PACKS[p].skillDir)) : !installed[PACKS[p].plugin]));
if (missing.length) throw new Error(`Install these first: ${missing.map((p) => PACKS[p].skillDir ?? PACKS[p].plugin).join(', ')}`);
const bin = claudeBin();
mkdirSync(join(opts.out, 'raw'), { recursive: true });
// A pack runs only the pairs it has a skill for (the design packs have no TDD skill, and so on).
const tasks = pairs.flatMap((pair) => packs.filter((pack) => skillFor(pack, pair)).map((pack) => async () => {
  console.log(`start ${pair}/${pack}`);
  const record = await runOne(bin, pair, pack, opts.out).catch((error) => ({ pair, pack, error: String(error.stack ?? error) }));
  writeFileSync(join(opts.out, `${pair}-${pack}.json`), JSON.stringify(record, null, 2));
  console.log(`done  ${pair}/${pack}: ${record.error ? 'ERROR' : `${record.done ? 'done' : 'not done'}, ${record.seconds}s, ${record.tokens.total} tokens`}`);
}));
await pool(tasks, Number(opts.concurrency));
writeSummary(opts.out);
console.log(`Summary: ${join(opts.out, 'summary.md')}`);
