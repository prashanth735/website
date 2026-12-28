# What needs approval before launch

| Item | Status | Where |
| --- | --- | --- |
| Logo | Working wordmark and symbol, not an official logo | `src/components/Wordmark.astro`, `public/favicon.svg` |
| Founder paragraph and portrait | Paragraph written for this site; no portrait supplied | `src/content/home.ts`, `docs/images.md` |
| Homepage hero dashboard | Every figure is illustrative and labelled so. Replace or keep | `src/content/home.ts`, `src/components/home/OpsVisual.astro` |
| Vision, mission, About page story, use cases | Written for this site | `src/content/home.ts`, `src/content/pages.ts` |
| Capability claims | Described in the present tense. Confirm what is live, in pilot or planned | `src/content/home.ts`, `src/content/company.ts`, `src/content/pages.ts` |
| Contact form | Opens the visitor's email app until `PUBLIC_CONTACT_ENDPOINT` is set | `.env` |
| Privacy notice | Not included. Needed once the form collects personal data | |
| Domain | `https://www.genstratum.com` assumed | `SITE_URL` |
