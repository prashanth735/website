import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });
gsap.defaults({ ease: 'power3.out', duration: 1 });
document.fonts?.ready.then(() => ScrollTrigger.refresh());

export { gsap, ScrollTrigger, SplitText };
export const MOTION = '(prefers-reduced-motion: no-preference)';
export const DESKTOP = '(min-width: 900px)';
