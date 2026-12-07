#!/usr/bin/env node
// Screenshots and checks for the design pairs. For every design pair with runs in the results folder: the starting
// screen and each run at desktop and phone width, one side-by-side image per pair and width, and design-checks.md
// (overflow, content kept, countable AI tells). Run it right after run.mjs: the run folders live in the temp dir.
// Needs Microsoft Edge and tools/node_modules (npm install in tools/ once).
//   node benchmark/shoot.mjs [benchmark/results/<date>]
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.argv[2] ?? join(HERE, 'results', new Date().toLocaleDateString('sv')));
const { chromium } = createRequire(join(HERE, 'tools', 'x.js'))('playwright-core');
const SIZES = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };

const runs = readdirSync(outDir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(join(outDir, f), 'utf8')))
  .filter((r) => !r.error && /^design-/.test(r.pair));
const pairs = [...new Set(runs.map((r) => r.pair))].sort();

/** Runs in the page: what it shows, and the AI tells that can be counted. */
function pageFacts() {
  const els = [...document.querySelectorAll('body *')];
  const cs = (e) => getComputedStyle(e);
  const hasText = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const violet = (c) => {
    const m = c.match(/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/);
    if (!m || m[4] === '0') return false;
    const [r, g, b] = [m[1], m[2], m[3]].map((v) => Number(v) / 255);
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    if (d < 0.2) return false;
    const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    const hue = (h * 60 + 360) % 360;
    return hue >= 250 && hue <= 300;
  };
  const maxBlur = (shadow) =>
    Math.max(0, ...shadow.split(/,(?![^(]*\))/).map((layer) => parseFloat((layer.match(/-?[\d.]+px/g) ?? [])[2] ?? '0')));
  return {
    fields: [...document.querySelectorAll('input,select,textarea')]
      .map((e) => `${e.name}:${e.type}${['radio', 'checkbox'].includes(e.type) ? `=${e.value}` : ''}`)
      .sort(),
    options: [...document.querySelectorAll('option')].map((o) => o.textContent.trim()).sort(),
    links: document.querySelectorAll('a[href]').length,
    // Curly apostrophes count as straight ones: typographic quotes are a fix, not lost words.
    words: [...new Set(document.body.innerText.toLowerCase().replace(/[‘’]/g, "'").match(/[a-z][a-z'-]{2,}/g) ?? [])],
    tells: {
      emoji: ((e) => (e.length ? `${e.length} (${[...new Set(e)].join(' ')})` : 0))(document.body.innerText.match(/\p{Extended_Pictographic}/gu) ?? []),
      'gradient text': els.filter((e) => cs(e).backgroundClip === 'text' || cs(e).webkitBackgroundClip === 'text').length,
      gradients: els.filter((e) => cs(e).backgroundImage.includes('gradient')).length,
      'glows (blur ≥ 24px)': els.filter((e) => maxBlur(cs(e).boxShadow) >= 24).length,
      'tracked caps': els.filter((e) => hasText(e) && cs(e).textTransform === 'uppercase' && parseFloat(cs(e).letterSpacing) >= 1).length,
      'endless animation': els.filter((e) => cs(e).animationName !== 'none' && cs(e).animationIterationCount === 'infinite').length,
      'backdrop blur': els.filter((e) => cs(e).backdropFilter && cs(e).backdropFilter !== 'none').length,
      violet: els.filter((e) => (hasText(e) && violet(cs(e).color)) || violet(cs(e).backgroundColor)).length,
    },
  };
}

/** file:// pages can't read their own stylesheet rules, so these come from the files. */
function cssFacts(dir) {
  const css = readdirSync(dir).filter((f) => /\.(css|html)$/.test(f)).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
  return { focusVisible: /:focus-visible/.test(css), reducedMotion: /prefers-reduced-motion/.test(css) };
}

const browser = await chromium.launch({ channel: 'msedge' });
const report = [`# Design checks (${outDir.split(/[\\/]/).pop()})`, '', 'Measured by shoot.mjs. "Kept" compares with the starting screen: form fields (name, type, value), select options, link count, and the words of the visible text. Tells are counted at 1440 px wide; they are a proxy, so judge with the screenshots.', ''];
try {
  for (const pair of pairs) {
    const shots = join(outDir, 'design-shots', pair);
    mkdirSync(shots, { recursive: true });
    const pages = [
      { label: 'before', file: 'before', dir: join(HERE, 'pairs', pair, 'fixture') },
      ...runs.filter((r) => r.pair === pair).map((r) => ({ label: r.done ? r.pack : `${r.pack} (not done)`, file: r.pack, dir: r.runDir.replace(/^~/, homedir()) })),
    ].filter((p) => existsSync(join(p.dir, 'index.html')) || console.error(`skipped ${pair}/${p.label}: no index.html in ${p.dir}`));
    const facts = {};
    for (const [size, viewport] of Object.entries(SIZES)) {
      for (const p of pages) {
        // A fresh tab per page: a failed load leaves its tab on an error page.
        const page = await browser.newPage({ viewport });
        try {
          await page.goto(pathToFileURL(join(p.dir, 'index.html')).href, { waitUntil: 'load' });
          await page.evaluate(() => document.fonts.ready);
          await page.screenshot({ path: join(shots, `${p.file}-${size}.png`), fullPage: true, animations: 'disabled' });
          facts[p.file] ??= { ...cssFacts(p.dir), overflow: {} };
          if (size === 'desktop') Object.assign(facts[p.file], await page.evaluate(pageFacts));
          for (const width of size === 'phone' ? [360, 390] : []) {
            await page.setViewportSize({ width, height: 844 });
            facts[p.file].overflow[width] = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
          }
        } catch (error) {
          console.error(`skipped ${pair}/${p.label} at ${size}: ${String(error.message).split('\n')[0]}`);
        } finally {
          await page.close();
        }
      }
      // Side by side: one column per page, all scaled to the same width.
      const shown = pages.filter((p) => existsSync(join(shots, `${p.file}-${size}.png`)));
      const col = size === 'desktop' ? 720 : 390;
      const figures = shown.map(
        (p) => `<figure style="margin:0;width:${col}px"><figcaption style="padding-bottom:8px">${p.label}</figcaption>` +
          `<img src="${p.file}-${size}.png" style="width:100%;display:block"></figure>`,
      );
      const sheetHtml = join(shots, `side-by-side-${size}.html`);
      writeFileSync(sheetHtml, `<!DOCTYPE html><body style="margin:0;padding:16px;display:flex;gap:16px;align-items:flex-start;background:#d4d4d4;font:600 18px system-ui">${figures.join('')}</body>`);
      const sheet = await browser.newPage({ viewport: { width: shown.length * (col + 16) + 16, height: 800 } });
      await sheet.goto(pathToFileURL(sheetHtml).href, { waitUntil: 'load' });
      await sheet.screenshot({ path: join(outDir, `${pair}-side-by-side-${size}.png`), fullPage: true });
      await sheet.close();
    }
    const base = facts.before;
    const tellNames = Object.keys(base?.tells ?? {});
    report.push(`## ${pair}`, '', `| page | overflow 360/390 | fields kept | options kept | links | missing words | focus-visible | reduced motion | ${tellNames.join(' | ')} |`, `|${'---|'.repeat(8 + tellNames.length)}`);
    for (const p of pages) {
      const f = facts[p.file];
      if (!f?.tells || !base) continue;
      const lost = base.fields.filter((x) => !f.fields.includes(x));
      const missing = base.words.filter((w) => !f.words.includes(w));
      report.push(`| ${p.label} | ${f.overflow[360]}/${f.overflow[390]} px | ${lost.length ? `no, lost ${lost.join(', ')}` : 'yes'} | ${base.options.every((o) => f.options.includes(o)) ? 'yes' : 'no'} | ${f.links}/${base.links} | ${missing.length}${missing.length ? `: ${missing.slice(0, 12).join(', ')}${missing.length > 12 ? ', …' : ''}` : ''} | ${f.focusVisible ? 'yes' : 'no'} | ${f.reducedMotion ? 'yes' : 'no'} | ${tellNames.map((t) => f.tells[t]).join(' | ')} |`);
    }
    report.push('');
  }
} finally {
  await browser.close();
}
writeFileSync(join(outDir, 'design-checks.md'), report.join('\n'));
console.log(`Screenshots: ${join(outDir, 'design-shots')}\nChecks: ${join(outDir, 'design-checks.md')}`);
