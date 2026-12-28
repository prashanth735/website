import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { securityHeaders } from './scripts/security-headers.mjs';

// The public origin drives canonical URLs, the sitemap, robots.txt and social tags.
// Override it per environment with SITE_URL, for example in Workers Builds settings.
const site = process.env.SITE_URL || 'https://www.genstratum.com';

export default defineConfig({
  site,
  output: 'static',
  devToolbar: { enabled: false },
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always', assets: '_astro' },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  integrations: [react(), sitemap(), securityHeaders()],
  vite: { plugins: [tailwindcss()], build: { chunkSizeWarningLimit: 800 } },
});
