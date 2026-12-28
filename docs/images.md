# Image library

Every picture is requested by slot name. To replace one, put the file in `src/assets/images/`, then change that slot in `src/content/images.ts`: `src`, `alt`, `tone` (the colour shown while it loads) and `focus` (which part stays in view on wide and narrow screens). Sizes, formats and lazy loading are handled at build time.

The pictures are illustrations, not Genstratum or client sites, and the footer says so.

**Founder portrait:** none supplied yet. Add it as a slot, then use `<Founder portrait="your-slot" />` on the homepage and About page.
