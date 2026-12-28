# Genstratum website

Static Astro site. No backend, no database, no Worker code.

```bash
npm ci
npm run dev          # development, http://localhost:4321
npm run build        # type check and production build into ./dist
npm run preview      # serve ./dist through Wrangler, http://localhost:8788
npm run deploy       # preflight, build, link check, deploy to Cloudflare
```

First Playwright use on a new machine: `npx playwright install chromium`.

| Change this | Here |
| --- | --- |
| Email, phone, address, LinkedIn, form endpoint | `src/config/site.ts` and `.env` (copy `.env.example`) |
| Logo | `src/components/Wordmark.astro`, `public/favicon.svg` |
| Colours, type scale, motion curves | `src/styles/global.css` |
| Homepage and founder copy | `src/content/home.ts` |
| Connected systems, capabilities, services, industries | `src/content/company.ts` |
| Copy for all other pages | `src/content/pages.ts` |
| Images | `src/content/images.ts`, guide in `docs/images.md` |
| Shared scroll animation (`data-split`, `data-reveal`, `data-mask` …) | `src/scripts/motion.ts` |
| Security and cache headers, redirects | `public/_headers`, `public/_redirects` |

Checks, with `npm run preview` running: `npm test`, `npm run audit:lighthouse`, `npm run audit:interactions`, `npm run audit:links`.

More in `docs/`: [approvals](docs/approvals.md), [images](docs/images.md), [direction](docs/direction.md), [deployment](docs/deployment.md).
