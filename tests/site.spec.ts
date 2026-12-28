import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PAGES = ['/', '/platform/', '/capabilities/', '/ai-automation/', '/industries/', '/use-cases/', '/about/', '/contact/'];
const WIDTHS: [number, number][] = [[360, 740], [390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]];

function watch(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => { if (r.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(`${r.url()} ${r.failure()?.errorText}`); });
  return errors;
}
async function scrollThrough(page: Page) {
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = page.viewportSize()!.height * 0.8;
  for (let y = 0; y <= total; y += step) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(60); }
  await page.waitForTimeout(400);
}
const layout = (page: Page) => page.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  const bad = [...document.querySelectorAll<HTMLElement>('h1, h2, h3, h1 span, .btn, .lead, label, main p')].filter((e) => {
    if (e.closest('[aria-hidden=true], .sr-only, dialog, [data-strip], [tabindex="0"][role=region]') || !e.offsetParent) return false;
    const r = e.getBoundingClientRect();
    return r.width > 0 && (r.right > vw + 1 || r.left < -1);
  }).map((e) => e.textContent!.trim().slice(0, 40));
  return { overflow: document.documentElement.scrollWidth - vw, bad };
});

for (const [width, height] of WIDTHS) {
  for (const motion of ['no-preference', 'reduce'] as const) {
    test(`layout ${width}px, motion ${motion}`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: motion, hasTouch: width < 1000 });
      const page = await ctx.newPage();
      const errors = watch(page);
      for (const path of PAGES) {
        await page.goto(path);
        await scrollThrough(page);
        const r = await layout(page);
        expect.soft(r.overflow, `${path} horizontal overflow`).toBeLessThanOrEqual(0);
        expect.soft(r.bad, `${path} clipped elements`).toEqual([]);
      }
      expect(errors).toEqual([]);
      await ctx.close();
    });
  }
}

for (const [width, motion] of [[390, 'no-preference'], [1440, 'no-preference'], [1440, 'reduce']] as const) {
  test(`axe ${width}px, motion ${motion}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: motion });
    const page = await ctx.newPage();
    for (const path of [...PAGES, '/missing-page']) {
      await page.goto(path);
      await scrollThrough(page);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      expect.soft(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => n.target.join(' ')).join(' | ')}`), path).toEqual([]);
    }
    await ctx.close();
  });
}

test('every page has one h1, ordered headings, unique title, description and canonical', async ({ page }) => {
  const titles = new Set<string>();
  for (const path of PAGES) {
    await page.goto(path);
    const levels = await page.$$eval('h1,h2,h3,h4', (h) => h.map((e) => +e.tagName[1]));
    expect(levels.filter((l) => l === 1), path).toHaveLength(1);
    levels.forEach((l, i) => i && expect(l - levels[i - 1], `${path} heading ${i}`).toBeLessThanOrEqual(1));
    titles.add(await page.title());
    expect((await page.getAttribute('meta[name=description]', 'content'))!.length).toBeGreaterThan(50);
    expect(await page.getAttribute('link[rel=canonical]', 'href')).toMatch(new RegExp(`^https://[^/]+${path}$`));
  }
  expect(titles.size).toBe(PAGES.length);
});

test('mobile menu opens, traps focus, closes with Escape and returns focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const open = page.locator('[data-open]');
  await open.focus(); await page.keyboard.press('Enter');
  await expect(page.locator('[data-menu]')).toBeVisible();
  await expect(page.locator('[data-close]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-menu]')).toBeHidden();
  await expect(open).toBeFocused();
  await open.click(); await page.locator('[data-menu] a', { hasText: 'About' }).click();
  await expect(page).toHaveURL('/about/');
});

test('skip link and keyboard focus are visible', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip')).toBeFocused();
  expect((await page.locator('.skip').boundingBox())!.y).toBeGreaterThanOrEqual(0);
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle)).toBe('solid');
});

test('film: right file per device, follows the scroll both ways, never moves the page, skipped for reduced motion', async ({ browser }) => {
  for (const [w, motion, file] of [[1440, 'no-preference', 'film-wide'], [390, 'no-preference', 'film-square'], [1440, 'reduce', null]] as const) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, reducedMotion: motion }); const page = await ctx.newPage();
    const media: string[] = []; page.on('request', (r) => r.url().includes('/film-') && r.url().includes('.mp4') && media.push(r.url()));
    await page.goto('/'); await page.waitForTimeout(1200);
    if (w === 390) expect(media).toEqual([]);
    await page.mouse.wheel(0, 40); await page.waitForTimeout(1200);
    if (!file) { expect(media).toEqual([]); await expect(page.locator('.stills figure')).toHaveCount(4); await expect(page.locator('.stills').getByText('Genstratum follows the movement.')).toBeVisible(); await ctx.close(); continue; }
    expect(media.length).toBeGreaterThan(0); expect(media.every((u) => u.includes(file))).toBe(true);
    const at = async (k: number) => { await page.evaluate((v) => { const r = document.querySelector('[data-run]')!.getBoundingClientRect(); scrollTo(0, scrollY + r.top + (r.height - innerHeight) * v); }, k); const y = await page.evaluate(() => scrollY); await page.waitForTimeout(1500); expect(await page.evaluate(() => scrollY)).toBe(y); return page.locator('.film video').evaluate((v: HTMLVideoElement) => v.currentTime / v.duration); };
    const middle = await at(0.4); expect(middle).toBeGreaterThan(0.2); await expect(page.locator('[data-beats] li.now h2')).toHaveText('Its systems usually are not.');
    expect(await at(1)).toBeGreaterThan(0.95); await expect(page.locator('[data-beats] li.now h2')).toHaveText('Genstratum follows the movement.');
    expect(await at(0.25)).toBeLessThan(middle);
    await ctx.close();
  }
});

test('connected system: builds, explains every part, and lights only real connections', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await page.goto('/platform/'); await scrollThrough(page);
  await page.locator('[data-tell]').scrollIntoViewIfNeeded(); await page.waitForTimeout(1200);
  await expect(page.locator('[data-in].on')).toHaveCount(6); await expect(page.locator('[data-out].on')).toHaveCount(6); await expect(page.locator('[data-plate].on')).toHaveCount(5);
  const gps = page.getByRole('button', { name: /GPS and telematics/ }); await gps.focus(); await page.keyboard.press('Enter');
  await expect(gps).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('[data-out].lit')).toHaveCount(2); await expect(page.locator('[data-wires] path.lit')).toHaveCount(3); await expect(page.locator('[data-tell-text]')).toContainText('dot on a map');
  await page.getByRole('button', { name: /Inventory intelligence/ }).click(); await expect(page.locator('[data-in].lit')).toHaveCount(3); await expect(page.locator('[data-tell-name]')).toHaveText('Inventory intelligence');
  for (const b of await page.locator('[data-connected] button').all()) { await b.click(); expect((await page.locator('[data-tell-text]').textContent())!.length).toBeGreaterThan(30); }
  // Every line starts at its own part.
  const off = await page.evaluate(() => { const f = document.querySelector('[data-field]')!.getBoundingClientRect(), w = [...document.querySelectorAll<SVGPathElement>('[data-wires] path')], p = [...document.querySelectorAll('[data-in]'), ...document.querySelectorAll('[data-out]')]; return Math.max(...p.map((e, i) => { const r = e.getBoundingClientRect(), q = w[i].getPointAtLength(0); return Math.max(Math.abs(q.y - (r.top + r.height / 2 - f.top)), Math.min(Math.abs(q.x - (r.right - f.left)), Math.abs(q.x - (r.left - f.left)))); })); });
  expect(off).toBeLessThan(2);
});

test('prediction: each scenario changes picture, route, plan and advice; approval and undo', async ({ page }) => {
  await page.goto('/'); const b = page.locator('.jb'); await b.scrollIntoViewIfNeeded(); await page.waitForTimeout(1200);
  const pick = (n: string) => b.getByRole('radio', { name: n }).check({ force: true }), facts = async () => (await b.locator('dd').allTextContents()).join(' '), road = () => b.locator('.jb-now svg').getAttribute('aria-label');
  const picture = () => b.locator('.jb-view').getAttribute('aria-label');
  expect(await facts()).toBe('15:10 None'); await expect(b.getByText('No decision needed')).toBeVisible(); const p0 = await picture();
  await pick('Traffic delay'); await expect.poll(facts).toBe('16:02 23 min'); expect(await picture()).not.toBe(p0); await expect(b.getByText('75 min late')).toBeVisible();
  await b.getByRole('button', { name: 'Approve the new route' }).click(); await expect.poll(facts).toBe('15:26 None'); expect(await road()).toContain('other road'); await expect(b.getByText('16 min late')).toBeVisible();
  await b.getByRole('button', { name: 'Undo' }).click(); await expect.poll(facts).toBe('16:02 23 min');
  await pick('Site not ready'); await expect.poll(facts).toBe('15:10 55 min'); await b.getByRole('button', { name: 'Approve gate B' }).click(); await expect.poll(facts).toBe('15:10 5 min'); expect(await road()).toContain('gate B');
});

for (const motion of ['no-preference', 'reduce'] as const) test(`movement: scene, stock and record agree; limits hold, motion ${motion}`, async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: motion, viewport: { width: 1280, height: 800 } }); const page = await ctx.newPage(); const errors = watch(page);
  await page.goto('/'); const k = page.locator('.sk'); await k.scrollIntoViewIfNeeded(); await expect(k.locator('canvas')).toHaveAttribute('data-on', 'true', { timeout: 30_000 });
  const state = async () => { const c = k.locator('label').filter({ has: page.locator('input:checked') }); return [await c.locator('strong').textContent(), await c.locator('i[data-on]').count(), await k.locator('tbody tr').first().locator('td').last().textContent()].join('/'); };
  const go = async (n: string) => { await k.getByRole('button', { name: n }).click(); await expect(k.getByRole('radio').first()).toBeEnabled({ timeout: 30_000 }); };
  await go('Receive a pallet'); expect(await state()).toBe('6/6/6'); await go('Send one out'); expect(await state()).toBe('5/5/5');
  await k.getByRole('radio', { name: /Service kits/ }).check({ force: true }); await go('Send one out'); expect(await state()).toBe('1/1/1'); await expect(k.getByText('The service can start.')).toBeVisible(); await expect(k.locator('.sk-steps')).toContainText('reorder is proposed');
  await go('Send one out'); await expect(k.getByRole('button', { name: 'None left' })).toBeDisabled();
  for (let i = 0; i < 8; i++) await go('Receive a pallet'); expect(await state()).toBe('8/8/8'); await expect(k.getByRole('button', { name: 'Level is full' })).toBeDisabled();
  await k.getByRole('button', { name: 'Start again' }).click(); await expect.poll(state).toBe('2/2/5'); expect(errors).toEqual([]); await ctx.close();
});

test('movement still works without WebGL', async ({ page }) => {
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, t: string, ...a: unknown[]) { return t.startsWith('webgl') ? null : (g as (...x: unknown[]) => unknown).call(this, t, ...a); } as typeof g; });
  await page.goto('/'); const k = page.locator('.sk'); await k.scrollIntoViewIfNeeded(); await page.waitForTimeout(1000); await k.getByRole('button', { name: 'Receive a pallet' }).click(); await expect(k.locator('strong').first()).toHaveText('6', { timeout: 5000 });
});

test('automation waits for a person, then finishes; refusing changes nothing', async ({ page }) => {
  await page.goto('/'); const a = page.locator('#automation'); await a.locator('[data-n=find]').first().scrollIntoViewIfNeeded();
  await expect(a.getByRole('button', { name: 'Approve' })).toBeEnabled({ timeout: 10_000 }); await page.waitForTimeout(1500); await expect(a.locator('[data-n=follow].on')).toHaveCount(0);
  await a.getByRole('button', { name: 'Keep it running' }).click(); await expect(a.locator('[data-end]')).toContainText('Nothing was changed'); await expect(a.locator('[data-n=follow].on')).toHaveCount(0);
  await a.getByRole('button', { name: 'Run it again' }).click(); await expect(a.getByRole('button', { name: 'Approve' })).toBeEnabled({ timeout: 10_000 });
  await a.getByRole('button', { name: 'Approve' }).click(); await expect(a.locator('[data-n=follow].on')).toHaveCount(5, { timeout: 8000 }); await expect(a.locator('[data-end]')).toContainText('one decision');
});

test('headline words share one fixed line: widening one narrows the others', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await page.goto('/'); await page.locator('[data-linked]').first().scrollIntoViewIfNeeded(); await page.evaluate(() => { const r = document.querySelector('[data-linked]')!.getBoundingClientRect(); scrollTo(0, scrollY + r.top - 300); }); await page.waitForTimeout(4000);
  const read = () => page.$$eval('[data-linked]:not([aria-hidden]) [data-word]', (w) => w.map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, w: r.width }; }));
  const a = await read(); await page.locator('[data-word]').first().hover(); await page.waitForTimeout(1500); const b = await read();
  expect(b[0].w).toBeGreaterThan(a[0].w * 1.3); expect(b[1].w).toBeLessThan(a[1].w * 0.85); expect(Math.abs(b[2].r - a[2].r)).toBeLessThan(12);
  for (const x of [a, b]) { expect(x[0].r).toBeLessThan(x[1].l); expect(x[1].r).toBeLessThan(x[2].l); }
});

test('nothing keeps drawing off screen', async ({ page }) => {
  await page.goto('/?force3d'); await scrollThrough(page); await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(6000);
  expect(await page.$$eval('video', (v) => v.filter((x) => !(x as HTMLVideoElement).paused).length)).toBe(0);
  const frames = await page.evaluate(() => new Promise<number>((done) => { let n = 0; const f = window.requestAnimationFrame; window.requestAnimationFrame = (c) => { n++; return f.call(window, c); }; setTimeout(() => { window.requestAnimationFrame = f; done(n); }, 1500); }));
  expect(frames).toBeLessThan(120); // the animation library's own clock at most, no scene loop on top
});

test('contact form validates and never claims to have sent anything', async ({ page }) => {
  await page.goto('/contact/');
  const submit = page.locator('form button[type=submit]');
  await submit.click();
  await expect(page.locator('#name-e')).toBeVisible();
  await expect(page.locator('#name')).toBeFocused();
  await page.fill('#name', 'Test Person'); await page.fill('#email', 'bad'); await page.fill('#message', 'Hello');
  await submit.click();
  await expect(page.locator('#email-e')).toBeVisible();
  if (await page.getByText('Online enquiries are not connected yet').count()) {
    await page.fill('#email', 'test@example.com'); await submit.click();
    await expect(page.locator('[data-status]')).toContainText(/not been sent|blocked/);
  }
});

test('automation level control works from the keyboard', async ({ page }) => {
  await page.goto('/ai-automation/');
  await page.locator('input[value=approve]').focus(); await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-level=limits]')).toBeVisible();
  await expect(page.locator('[data-level=approve]')).toBeHidden();
});

test('all content is readable without JavaScript', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage(); await page.goto('/');
  for (const t of ['Genstratum follows the movement.', 'Predictive alerts', 'Truck 14 is where it should be.', 'Hydraulic fluid', 'Work order opened for 16:00', 'Nine trucks arrive before ten.']) await expect(page.getByText(t).first()).toBeVisible();
  await ctx.close();
});

test('hosting behaviour: 404, redirects, headers, sitemap, robots', async ({ request }) => {
  const miss = await request.get('/nope'); expect(miss.status()).toBe(404); expect(await miss.text()).toContain('Nothing arrived at this address');
  const red = await request.get('/support', { maxRedirects: 0 }); expect(red.status()).toBe(301); expect(red.headers().location).toBe('/contact/');
  for (const [from, to] of [['/logistics-intelligence/', '/#prediction'], ['/supply-chain-erp/', '/#movement'], ['/scenarios/', '/use-cases/']]) { const r = await request.get(from, { maxRedirects: 0 }); expect(r.status()).toBe(301); expect(r.headers().location).toBe(to); }
  const home = await request.get('/'); const h = home.headers();
  expect(h['content-security-policy']).toContain("default-src 'self'"); expect(h['content-security-policy']).not.toMatch(/script-src[^;]*unsafe-inline/);
  expect(h['strict-transport-security']).toBeTruthy(); expect(h['x-content-type-options']).toBe('nosniff');
  const asset = (await home.text()).match(/\/_astro\/[^"\s]+\.woff2/)![0];
  expect((await request.get(asset)).headers()['cache-control']).toBe('public, max-age=31536000, immutable');
  expect((await request.get('/media/film-wide.mp4')).headers()['content-type']).toContain('video/mp4');
  expect(await (await request.get('/robots.txt')).text()).toContain('sitemap-index.xml');
  const map = await (await request.get('/sitemap-0.xml')).text();
  for (const p of PAGES) expect(map).toContain(`${p}</loc>`);
  expect(map).not.toContain('404');
});
