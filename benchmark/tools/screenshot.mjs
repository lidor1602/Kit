#!/usr/bin/env node
// Offered to the agent in the design pairs (their prompt names it): a full-page screenshot of a local HTML file in
// headless Microsoft Edge, so every contender can look at its own work.
//   node screenshot.mjs <file.html> <out.png> [width, default 1440]
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [file, out, width = '1440'] = process.argv.slice(2);
if (!file || !out || !(Number(width) > 0)) {
  console.error('usage: node screenshot.mjs <file.html> <out.png> [width]');
  process.exit(1);
}
const { chromium } = createRequire(import.meta.url)('playwright-core');
const browser = await chromium.launch({ channel: 'msedge' });
try {
  const page = await browser.newPage({ viewport: { width: Number(width), height: 900 } });
  await page.goto(pathToFileURL(resolve(file)).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  mkdirSync(dirname(resolve(out)), { recursive: true });
  await page.screenshot({ path: resolve(out), fullPage: true });
  console.log(`saved ${resolve(out)} (${width}px wide, full page)`);
} finally {
  await browser.close();
}
