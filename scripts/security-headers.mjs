import { readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Astro emits a few inline scripts (the "js" flag and island bootstraps).
 * This integration hashes them after the build and writes a strict
 * Content-Security-Policy into dist/_headers, so 'unsafe-inline' is never
 * needed for scripts. Everything else in _headers comes from public/_headers.
 */
export function securityHeaders() {
  return {
    name: 'genstratum:security-headers',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const files = (await readdir(root, { recursive: true })).filter((f) => f.endsWith('.html'));
        const hashes = new Set();
        for (const file of files) {
          const html = await readFile(join(root, file), 'utf8');
          for (const [, attrs, body] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
            if (/\bsrc=/.test(attrs) || /application\/ld\+json/.test(attrs) || !body.trim()) continue;
            hashes.add(`'sha256-${createHash('sha256').update(body).digest('base64')}'`);
          }
        }
        const formOrigin = process.env.PUBLIC_CONTACT_ENDPOINT ? ` ${new URL(process.env.PUBLIC_CONTACT_ENDPOINT).origin}` : '';
        const csp = [
          "default-src 'self'",
          `script-src 'self' 'wasm-unsafe-eval' ${[...hashes].join(' ')}`,
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data:",
          "font-src 'self'",
          "media-src 'self' blob:",
          `connect-src 'self'${formOrigin}`,
          `form-action 'self'${formOrigin}`,
          "base-uri 'self'",
          "object-src 'none'",
          "frame-ancestors 'none'",
          'upgrade-insecure-requests',
        ].join('; ');
        const line = `  Content-Security-Policy: ${csp}`;
        if (line.length > 2000) throw new Error(`CSP is ${line.length} characters; Cloudflare allows 2000 per _headers line.`);
        const path = join(root, '_headers');
        const headers = await readFile(path, 'utf8');
        if (!headers.includes('  # csp')) throw new Error('public/_headers is missing the "# csp" marker');
        await writeFile(path, headers.replace('  # csp', line));
        logger.info(`CSP written with ${hashes.size} inline script hashes`);
      },
    },
  };
}
