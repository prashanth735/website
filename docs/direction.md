# Design direction

- **Type:** Plus Jakarta Sans for headings, Inter for everything else. Self-hosted, sizes set as tokens in `src/styles/global.css`.
- **Colour:** white, warm white, pale blue and deep navy, with one gradient (`--daybreak`) taken from the dawn photographs. Blue marks the system responding and primary actions. Amber marks something that changed. Neither is used as decoration.
- **Pictures:** full-width or large frames, never thumbnails. See `images.md`.
- **Motion:** first-screen entrances are CSS. Scroll motion is GSAP, switched on with `data-` attributes listed at the top of `src/scripts/motion.ts`. Nothing locks the scroll, and all of it is off when a visitor prefers reduced motion.
- **Drawings:** The homepage scene (`Hero`) ties the AI core to real places in the aerial photograph. `OpsVisual` (the operations dashboard), `SolutionVisual` and `Strata` are built in code and explain an idea. Any figures are illustrative and say so.
- **Copy:** name the operational problem first. No invented clients, figures or testimonials.
