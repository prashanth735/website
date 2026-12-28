/** Checks every internal href, src and srcset in dist/, including #fragments. */
import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
const files = (await readdir('dist', { recursive: true })).filter((f) => f.endsWith('.html'));
const html = new Map(await Promise.all(files.map(async (f) => [f, await readFile(join('dist', f), 'utf8')])));
const exists = async (p) => { try { return (await stat(join('dist', p))).isFile(); } catch { return false; } };
const broken = []; let n = 0; const external = new Set();
for (const [f, h] of html) {
  const urls = [...h.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  for (const m of h.matchAll(/srcset="([^"]+)"/g)) urls.push(...m[1].split(', ').map((s) => s.split(' ')[0]));
  for (const u of urls) {
    if (/^(mailto:|tel:|data:)/.test(u)) continue;
    if (/^https?:/.test(u)) { external.add(u); continue; }
    n++;
    const [path, hash] = u.split('#');
    let target = path ? path.split('?')[0].slice(1) : f;
    if (target === '' || target.endsWith('/')) target += 'index.html';
    if (!(await exists(target))) broken.push(`${f}: ${u}`);
    else if (hash && !html.get(target)?.includes(`id="${hash}"`)) broken.push(`${f}: ${u} (no such id)`);
  }
}
console.log(`${files.length} pages, ${n} internal references checked, ${broken.length} broken`);
console.log('External:', [...external].join(', ') || 'none');
if (broken.length) { console.error(broken.join('\n')); process.exit(1); }
