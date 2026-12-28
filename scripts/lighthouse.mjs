/** Lighthouse against the production build on Wrangler (npm run preview). Median of three runs per page. */
import lighthouse, { desktopConfig } from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
const base = process.env.BASE ?? 'http://localhost:8788';
const runs = +(process.env.RUNS ?? 3);
const pages = process.argv.slice(2).length ? process.argv.slice(2) : ['/', '/platform/', '/capabilities/', '/ai-automation/', '/industries/', '/use-cases/', '/about/', '/contact/'];
const chrome = await chromeLauncher.launch({ chromePath: process.env.CHROME_PATH ?? chromium.executablePath(), chromeFlags: ['--headless=new', '--no-sandbox'] });
await mkdir('reports', { recursive: true });
const rows = [];
for (const form of ['mobile', 'desktop']) for (const path of pages) {
  const got = [];
  for (let i = 0; i < runs; i++) {
    const { lhr } = await lighthouse(base + path, { port: chrome.port, logLevel: 'error' }, form === 'desktop' ? desktopConfig : undefined);
    got.push(lhr);
  }
  const mid = got.sort((a, b) => a.categories.performance.score - b.categories.performance.score)[Math.floor(runs / 2)];
  const c = (k) => Math.round(mid.categories[k].score * 100), a = (k) => mid.audits[k].numericValue;
  rows.push({ form, path, perf: c('performance'), a11y: c('accessibility'), best: c('best-practices'), seo: c('seo'), LCP_s: +(a('largest-contentful-paint') / 1000).toFixed(2), FCP_s: +(a('first-contentful-paint') / 1000).toFixed(2), TBT_ms: Math.round(a('total-blocking-time')), CLS: +a('cumulative-layout-shift').toFixed(3), KB: Math.round(a('total-byte-weight') / 1024) });
  const fails = Object.values(mid.audits).filter((x) => x.score !== null && x.score < 0.9 && ['binary', 'numeric', 'metricSavings'].includes(x.scoreDisplayMode)).map((x) => x.id);
  console.log(JSON.stringify(rows.at(-1)), fails.join(','));
}
await writeFile('reports/lighthouse.json', JSON.stringify(rows, null, 2));
console.table(rows);
await chrome.kill();
