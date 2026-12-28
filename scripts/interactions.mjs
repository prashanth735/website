/** Lab stand-in for INP: real clicks with the CPU slowed 4x, measured with the Event Timing API. */
import { chromium } from '@playwright/test';
const b = await chromium.launch();
const rows = [];
async function run(name, path, width, act) {
  const p = await b.newPage({ viewport: { width, height: 844 } });
  await p.addInitScript(() => { window.__e = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => e.interactionId && window.__e.push(e.duration))).observe({ type: 'event', durationThreshold: 16, buffered: true }); });
  await p.goto((process.env.BASE ?? 'http://localhost:8788') + path);
  await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await act(p); await p.waitForTimeout(700);
  rows.push({ interaction: name, worst_ms: await p.evaluate(() => Math.max(0, ...window.__e)) });
  await p.close();
}
await run('Open and close mobile menu', '/', 390, async (p) => { await p.click('[data-open]'); await p.waitForTimeout(700); await p.click('[data-close]'); });
const near = async (p, q) => { await p.locator(q).first().scrollIntoViewIfNeeded(); await p.waitForTimeout(1800); };
await run('Connected system: select parts', '/platform/', 390, async (p) => { await near(p, '[data-in]'); for (const id of ['erp', 'gps']) { await p.click(`[data-in=${id}]`); await p.waitForTimeout(500); } await p.click('[data-out=alerts]'); });
await run('Prediction: scenarios and approval', '/', 390, async (p) => { await near(p, '.jb'); await p.check('input[value=delay]', { force: true }); await p.waitForTimeout(700); await p.click('.jb .go[type=button]'); await p.waitForTimeout(700); await p.check('input[value=site]', { force: true }); });
await run('Movement: receive a pallet', '/', 390, async (p) => { await near(p, '.sk'); await p.waitForTimeout(3000); await p.click('.sk-do button'); await p.waitForTimeout(5000); });
await run('Automation: approve', '/', 390, async (p) => { await near(p, '[data-n=find]'); await p.waitForTimeout(6000); await p.click('[data-yes]'); });
await run('AI page: change automation level', '/ai-automation/', 1440, async (p) => { for (const v of ['limits', 'suggest']) { await p.click(`input[value=${v}]`); await p.waitForTimeout(400); } });
await run('Contact form: validate', '/contact/', 390, async (p) => { await p.click('form button'); });
console.table(rows); await b.close();
