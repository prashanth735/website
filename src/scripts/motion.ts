/**
 * The shared motion system. Pages opt in with attributes:
 *   data-split      heading lines rise from behind a mask
 *   data-reveal     the element fades up
 *   data-stagger    its children fade up one after another
 *   data-mask       an image frame opens while the picture settles
 *   data-parallax   the picture drifts slowly inside its frame
 *   data-draw       every SVG path marked .draw is drawn, then .pop elements appear
 * Everything is visible by default; nothing depends on this file to be readable.
 */
import { gsap, SplitText, MOTION } from './gsap';

// Pictures fade in over their own average colour. Anything already loaded is left alone.
document.querySelectorAll<HTMLImageElement>('.art img').forEach((img) => {
  if (img.complete) return;
  img.classList.add('wait');
  const show = () => img.classList.remove('wait');
  // Decoding first means the fade shows a picture, not an empty frame turning opaque.
  img.addEventListener('load', () => img.decode().then(show, show), { once: true });
  img.addEventListener('error', show, { once: true });
});

// Once the first screen is done, fetch the rest of the page's pictures so none is still loading when scrolled to.
const fetchRest = () => {
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
  document.querySelectorAll<HTMLImageElement>('.art img[loading="lazy"]').forEach((img) => { img.fetchPriority = 'low'; img.loading = 'eager'; });
};
if (document.readyState === 'complete') fetchRest();
else addEventListener('load', fetchRest, { once: true });

const all = (selector: string) => gsap.utils.toArray<HTMLElement>(selector);

gsap.matchMedia().add(MOTION, () => {
  // What is already on screen stays put, so nothing flickers on load.
  const below = (el: Element) => el.getBoundingClientRect().top > innerHeight * 0.92;

  all('[data-split]').filter(below).forEach((el) => {
    SplitText.create(el, {
      type: 'lines', mask: 'lines', linesClass: 'sl', autoSplit: true, aria: 'none',
      onSplit: (self) => gsap.from(self.lines, { yPercent: 108, duration: 1.1, stagger: 0.09, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } }),
    });
  });

  all('[data-reveal]').filter(below).forEach((el) => {
    gsap.from(el, { opacity: 0, y: 26, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });

  all('[data-stagger]').filter(below).forEach((el) => {
    gsap.from(el.children, { opacity: 0, y: 30, stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
  });

  all('[data-mask]').filter(below).forEach((el) => {
    const picture = el.querySelector('.art');
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 86%', once: true }, defaults: { duration: 1.4, ease: 'power3.inOut' } });
    tl.fromTo(el, { clipPath: 'inset(16% 8% 16% 8% round 10px)' }, { clipPath: 'inset(0% 0% 0% 0% round 10px)', clearProps: 'clipPath' }, 0);
    if (picture) tl.from(picture, { scale: 1.16 }, 0);
  });

  all('[data-parallax]').forEach((el) => {
    const img = el.querySelector('img');
    if (img) gsap.fromTo(img, { yPercent: -5, scale: 1.12 }, { yPercent: 5, scale: 1.12, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  all('[data-draw]').forEach((el) => {
    const paths = el.querySelectorAll('.draw');
    const pops = el.querySelectorAll('.pop');
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 72%', once: true } });
    if (paths.length) tl.fromTo(paths, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.3, stagger: 0.35, ease: 'power2.inOut' }, 0);
    if (pops.length) tl.from(pops, { opacity: 0, y: 8, duration: 0.6, stagger: 0.14 }, 0.5);
  });
});
