/** Stops a production deploy that would publish an unreachable company. Override: ALLOW_INCOMPLETE=1 */
import { existsSync, readFileSync } from 'node:fs';
const env = { ...process.env };
for (const f of ['.env', '.env.production']) if (existsSync(f)) for (const l of readFileSync(f, 'utf8').split('\n')) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*"?([^"#]*?)"?\s*$/); if (m) env[m[1]] ??= m[2]; }
const cfg = readFileSync('src/config/site.ts', 'utf8');
const email = env.PUBLIC_CONTACT_EMAIL || /email: '[^']+@/.test(cfg);
const problems = [];
if (!email && !env.PUBLIC_CONTACT_ENDPOINT) problems.push('No contact route. Set PUBLIC_CONTACT_EMAIL or PUBLIC_CONTACT_ENDPOINT in .env, otherwise visitors cannot reach you.');
if (env.PUBLIC_CONTACT_ENDPOINT && !/^https:\/\//.test(env.PUBLIC_CONTACT_ENDPOINT)) problems.push('PUBLIC_CONTACT_ENDPOINT must start with https://');
if (/PLACEHOLDER/.test(readFileSync('src/components/Wordmark.astro', 'utf8'))) console.warn('Note: the logo is still the text placeholder (src/components/Wordmark.astro).');
if (!problems.length) console.log('Preflight passed.');
else { problems.forEach((p) => console.error(`Not ready: ${p}`)); if (!env.ALLOW_INCOMPLETE) process.exit(1); console.warn('Continuing because ALLOW_INCOMPLETE is set.'); }
