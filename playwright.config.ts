import { defineConfig } from '@playwright/test';
/** Runs against the production build served by Wrangler, so headers, CSP, redirects and the 404 page are the real ones. */
export default defineConfig({
  testDir: 'tests', timeout: 90_000, workers: 2, retries: 0, reporter: [['list'], ['json', { outputFile: 'reports/playwright.json' }]],
  use: { baseURL: 'http://localhost:8788' },
  webServer: { command: 'npx wrangler dev --port 8788', url: 'http://localhost:8788', reuseExistingServer: true, timeout: 60_000 },
});
