/** The truck: a cab-over tractor and a 40 ft container trailer, modelled in code. x is forward, y up, z to the driver's right. The origin is on the road under the drive axle. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Parts, canvasTexture, clamp, hex, mix, place, skin, smooth, surface, twin, type RGB } from './kit';

export const FRONT_AXLE = 3.7, TRAILER_AXLE = -8.6, NOSE = 5.2, REAR = -11.05, WHEEL = 0.505;
const DARK: RGB = [0.022, 0.024, 0.028], MID: RGB = [0.06, 0.064, 0.072], STEEL: RGB = [0.62, 0.64, 0.67], FRAME: RGB = [0.035, 0.037, 0.042], YELLOW = hex(0xf2a81d);
const LAMP: RGB = [1.9, 2.05, 2.2], RED: RGB = [1.7, 0.05, 0.03], AMBER: RGB = [1.6, 0.55, 0.06];

/* The cab is one continuous skin. Every panel, window and lamp is a patch of that same skin, so they all follow its curves. */
const HALF = 1.245, BACK = 2.62;
const front = (y: number) => 5.13 - 0.05 * smooth(1.0, 0.35, y) - 0.03 * smooth(1.5, 1.95, y) - 0.36 * smooth(1.75, 3.15, y) * smooth(1.6, 3.2, y) - 0.95 * Math.pow(clamp((y - 3.08) / 0.82), 1.7);
const half = (y: number) => HALF - 0.075 * smooth(2.0, 3.3, y) - 0.17 * Math.pow(clamp((y - 3.2) / 0.7), 2.2);
const radius = (y: number) => 0.24 + 0.12 * smooth(1.2, 2.2, y) + 0.22 * smooth(3.0, 3.8, y);
/** t: 0 is the centre of the nose, 0.5 to 0.65 the corner, 1 the back of the side. The sign picks the side. */
function hull(t: number, y: number, out = 0): [number, number, number] {
  const a = Math.abs(t), s = t < 0 ? -1 : 1, w = half(y), r = radius(y), x0 = front(y);
  let x: number, z: number, nx: number, nz: number;
  if (a < 0.5) { x = x0; z = (a / 0.5) * (w - r); nx = 1; nz = 0; }
  else if (a < 0.65) { const q = ((a - 0.5) / 0.15) * Math.PI * 0.5; nx = Math.cos(q); nz = Math.sin(q); x = x0 - r + r * nx; z = w - r + r * nz; }
  else { x = mix(x0 - r, BACK, (a - 0.65) / 0.35); z = w; nx = 0; nz = 1; }
  x -= 0.1 * (z / HALF) ** 2 * clamp((x - 3.4) / 1.4);
  return [x + nx * out, y, (z + nz * out) * s];
}
/** Position along the side (metres, x) to t, so side panels can be laid out in real dimensions. */
const side = (x: number, y = 2) => 0.65 + (0.35 * (front(y) - radius(y) - x)) / (front(y) - radius(y) - BACK);
type Edge = number | ((v: number) => number);
const val = (e: Edge, v: number) => (typeof e === 'number' ? e : e(v));
/** A panel of the skin between two t edges and two heights, standing `out` metres proud of it. */
const patch = (t0: Edge, t1: Edge, y0: Edge, y1: Edge, out: number, nu = 10, nv = 6) => skin(nu, nv, (u, v) => hull(mix(val(t0, v), val(t1, v), u), mix(val(y0, u), val(y1, u), v), out));

function wheel(p: Parts, at: THREE.Matrix4, dish: number, fine = true) {
  // Lathe profile: radius against width. The tyre has shoulders, a bulging wall and three rain grooves.
  const tyre: [number, number][] = [[0.3, -0.15], [0.335, -0.158], [0.42, -0.165], [0.475, -0.158], [0.497, -0.135], [0.505, -0.09], [0.505, -0.062], [0.49, -0.058], [0.49, -0.046], [0.505, -0.042], [0.506, -0.008], [0.49, -0.006], [0.49, 0.006], [0.506, 0.008], [0.505, 0.042], [0.49, 0.046], [0.49, 0.058], [0.505, 0.062], [0.505, 0.09], [0.497, 0.135], [0.475, 0.158], [0.42, 0.165], [0.335, 0.158], [0.3, 0.15]];
  if (!fine) {   // the ones far away: shoulder, wall and a dished face
    const m = at.clone().multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)), low = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 18);
    p.add('rubber', low([[0.3, -0.15], [0.475, -0.16], [0.505, -0.1], [0.505, 0.1], [0.475, 0.16], [0.3, 0.15]]), m, DARK); p.add('alloy', low([[0.3, 0.15], [0.265, dish], [0.14, dish + 0.03], [0.1, dish + 0.1], [0.0001, dish + 0.1]]), m, STEEL); return;
  }
  const turn = (pts: [number, number][], n = 36) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
  const lay = new THREE.Matrix4().makeRotationX(Math.PI / 2), m = at.clone().multiply(lay);
  p.add('rubber', turn(tyre), m, [0.04, 0.04, 0.042]);
  const d = dish;   // the face sits deep on the drive axle and stands out on the others
  p.add('alloy', turn([[0.3, 0.15], [0.308, 0.156], [0.296, 0.14], [0.27, 0.1], [0.262, d], [0.2, d + 0.012], [0.15, d + 0.02], [0.14, d + 0.045], [0.118, d + 0.05], [0.112, d + 0.085], [0.085, d + 0.1], [0.0001, d + 0.1]], 40), m, STEEL);
  p.add('alloy', turn([[0.3, -0.15], [0.26, -0.1], [0.2, -0.02], [0.0001, -0.02]], 20), m, MID);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    p.add('alloy', new THREE.CylinderGeometry(0.0125, 0.014, 0.035, 6), m.clone().multiply(place(Math.cos(a) * 0.168, d + 0.032, Math.sin(a) * 0.168)), [0.75, 0.76, 0.78]);
    p.add('rubber', new THREE.CylinderGeometry(0.027, 0.027, 0.008, 12), m.clone().multiply(place(Math.cos(a + 0.31) * 0.23, d + 0.007, Math.sin(a + 0.31) * 0.23)), [0.01, 0.01, 0.01]);
  }
}
/** Every wheel: x, z, dish and side. */
export const WHEELS: { x: number; z: number; dish: number; steer?: boolean; trailer?: boolean }[] = [];
for (const s of [-1, 1]) {
  WHEELS.push({ x: FRONT_AXLE, z: s * 1.06, dish: 0.07, steer: true }, { x: 0, z: s * 1.085, dish: -0.07 }, { x: 0, z: s * 0.74, dish: -0.07 });
  for (const x of [-7.29, -8.6, -9.91]) WHEELS.push({ x, z: s * 1.06, dish: 0.04, trailer: true });
}

export function wheelParts(fine = true) { const p = new Parts(); wheel(p, new THREE.Matrix4(), 0.055, fine); return p; }

export function tractorParts(detail = true) {
  const p = new Parts(), n = detail ? 1 : 0.5, N = (k: number) => Math.max(2, Math.round(k * n)), block = (w: number, h: number, d: number, k: number, r: number) => (detail ? new RoundedBoxGeometry(w, h, d, k, r) : new THREE.BoxGeometry(w, h, d));
  // Skin: the main shell, its roof and its back.
  // The truck seen close up has real openings behind its glass, with a lined cab, seats and a driver inside.
  const pane = detail ? 'pane' : 'glass', open = (g: THREE.BufferGeometry) => {
    if (!detail) return g; const uv = g.attributes.uv, src = g.index!.array, keep: number[] = [], a0 = side(4.4, 2.5), a1 = side(3.4, 2.5);
    for (let i = 0; i < src.length; i += 6) { let u = 0, v = 0; for (const k of [src[i], src[i + 2]]) { u += uv.getX(k) / 2; v += uv.getY(k) / 2; } const t = Math.abs(u * 2 - 1), y = mix(1.12, 3.9, v); if (!((t < 0.582 && y > 1.96 && y < 2.9) || (t > a0 + 0.03 * (y - 2) && t < a1 && y > 2.05 && y < 2.8))) for (let k = 0; k < 6; k++) keep.push(src[i + k]); }
    g.setIndex(keep); return g;
  };
  p.add('paint', open(patch(-1, 1, 1.12, 3.9, 0, N(84), N(46))));
  if (detail) {
    p.add('dark', open(patch(-0.98, 0.98, 1.12, 3.9, -0.045, 84, 46)), undefined, [0.075, 0.077, 0.082]);
    p.box('dark', 3.7, 1.42, 0, 2.2, 0.06, 2.3, [0.03, 0.03, 0.033]); p.box('dark', 2.72, 2.4, 0, 0.05, 2.3, 2.2, [0.14, 0.135, 0.13]); p.box('dark', 3.55, 3.12, 0, 1.8, 0.05, 2.1, [0.2, 0.195, 0.185]);
    p.add('dark', new RoundedBoxGeometry(0.62, 0.5, 2.16, 3, 0.09), place(4.42, 1.7, 0), [0.05, 0.052, 0.057]); p.add('dark', new RoundedBoxGeometry(0.12, 0.2, 0.62, 2, 0.04), place(4.26, 1.97, -0.6), DARK);
    for (const z of [-0.62, 0.62]) { const C: RGB = [0.07, 0.082, 0.105]; p.add('dark', new RoundedBoxGeometry(0.52, 0.17, 0.52, 2, 0.06), place(3.45, 1.8, z), C); p.add('dark', new RoundedBoxGeometry(0.17, 0.78, 0.5, 3, 0.07), place(3.14, 2.2, z, 0, 0, 0.12), C); p.add('dark', new RoundedBoxGeometry(0.12, 0.2, 0.28, 2, 0.05), place(3.07, 2.68, z, 0, 0, 0.1), C); }
    p.add('dark', new THREE.TorusGeometry(0.21, 0.018, 8, 28), place(4.02, 2.02, -0.62, 0, Math.PI / 2, 0).multiply(new THREE.Matrix4().makeRotationX(0.55)), [0.015, 0.015, 0.017]);
    p.add('dark', new THREE.CapsuleGeometry(0.19, 0.3, 4, 12), place(3.36, 2.13, -0.62, 0, 0, 0.1, [0.8, 1, 1.15]), [0.12, 0.17, 0.26]); p.add('dark', new THREE.SphereGeometry(0.115, 16, 12), place(3.4, 2.6, -0.62, 0, 0, 0, [1, 1.18, 0.9]), [0.42, 0.28, 0.2]); p.add('dark', new THREE.SphereGeometry(0.122, 16, 8, 0, 6.3, 0, 1.5), place(3.39, 2.63, -0.62), [0.05, 0.06, 0.09]);
    for (const s of [-1, 1]) { p.rod('dark', [3.42, 2.3, -0.62 + s * 0.21], [3.68, 2.0, -0.62 + s * 0.24], 0.05, [0.12, 0.17, 0.26]); p.rod('dark', [3.68, 2.0, -0.62 + s * 0.24], [3.98, 2.06, -0.62 + s * 0.17], 0.04, [0.42, 0.28, 0.2]); }
  }
  p.add('paint', skin(N(40), 4, (u, v) => { const [x, y, z] = hull(mix(-1, 1, u), 3.9); return [mix(x, 3.1, v), y + 0.035 * Math.sin(v * Math.PI * 0.5), z * (1 - v)]; }), new THREE.Matrix4().makeScale(1, 1, 1));
  p.add('dark', skin(2, 2, (u, v) => [BACK, mix(1.0, 3.9, v), mix(half(mix(1, 3.9, v)), -half(mix(1, 3.9, v)), u)]), undefined, FRAME);
  // Bumper and the skirt under the headlamps, ahead of the wheel.
  const arch = side(4.27, 1);
  p.add('paint', patch(() => -arch, () => arch, 0.42, 1.125, 0.012, N(56), 8));
  p.add('dark', patch(-0.62, 0.62, 0.3, 0.44, -0.03, N(30), 2), undefined, DARK); p.add('dark', patch(() => -arch, () => arch, 0.415, 0.585, 0.019, N(56), 2), undefined, MID);
  p.add('dark', patch(-0.6, 0.6, 1.105, 1.13, 0.002, N(30), 1), undefined, DARK);
  // Face: a black grille in two parts, slats, and a light bar across the nose.
  p.add('dark', patch((v) => mix(-0.335, -0.42, v), (v) => mix(0.335, 0.42, v), 0.5, 1.09, 0.02, N(24), 4), undefined, DARK);
  p.add('dark', patch(-0.43, 0.43, 1.15, 1.56, 0.012, N(24), 4), undefined, DARK);
  for (let i = 0; i < 6; i++) p.add('dark', patch(-0.36, 0.36, 0.545 + i * 0.09, 0.545 + i * 0.09 + 0.052, 0.05, N(20), 1), undefined, MID);
  for (let i = 0; i < 4; i++) p.add('dark', patch(-0.4, 0.4, 1.19 + i * 0.09, 1.19 + i * 0.09 + 0.05, 0.034, N(20), 1), undefined, MID);
  p.add('lamp', patch(-0.42, 0.42, 1.585, 1.607, 0.016, N(24), 1), undefined, [0.55, 0.6, 0.68]);
  p.add('alloy', patch(-0.44, 0.44, 1.565, 1.625, 0.011, N(24), 1), undefined, [0.3, 0.31, 0.33]);
  for (const s of [-1, 1]) {
    const q = (a: Edge, b: Edge): [Edge, Edge] => (s > 0 ? [a, b] : [(v: number) => -val(b, v), (v: number) => -val(a, v)]);
    // Headlamp: black housing, a bright outline, two projector lenses.
    const L = q((v) => mix(0.4, 0.45, v), (v) => mix(0.615, 0.645, v));
    p.add('glass', patch(...L, 0.6, 1.07, 0.024, N(18), 4), undefined, DARK);
    p.add('lamp', patch(...q((v) => mix(0.405, 0.418, v), (v) => mix(0.42, 0.433, v)), 0.9, 1.05, 0.032, 2, 4), undefined, [0.9, 0.95, 1]);
    p.add('lamp', patch(...q(0.43, 0.59), 0.628, 0.643, 0.032, N(14), 1), undefined, LAMP);
    p.add('alloy', patch(...q(0.42, 0.6), 0.7, 1.02, 0.026, N(14), 3), undefined, [0.2, 0.205, 0.21]);
    for (const [t, y] of [[0.475, 0.9], [0.535, 0.83]] as const) { const [x, , z] = hull(t * s, y, 0.018); p.add('lamp', new THREE.SphereGeometry(0.062, 14, 10), place(x, y, z, 0, 0, 0, [0.5, 1, 1]), [3.6, 3.8, 4]); }
    p.add('lamp', patch(...q(0.45, 0.56), 0.475, 0.51, 0.022, N(8), 1), undefined, [1, 1.05, 1.1]);
    p.add('lamp', patch(...q(side(4.33, 1.2), side(4.2, 1.2)), 1.2, 1.235, 0.014, 2, 1), undefined, AMBER);
    // Side window with a rising sill, the quarter window behind it, seams and handle.
    const sill = (u: number) => 2.02 - 0.0 * u;
    p.add(pane, patch(...q((v) => side(mix(4.42, 4.18, v), 2.5), side(3.36, 2.5)), sill, 2.84, 0.012, N(12), 6), undefined, DARK);
    if (detail) { const a = (v: number) => side(mix(4.42, 4.18, v), 2.5), b = side(3.36, 2.5); for (const [e, y0, y1] of [[q(a, b), 1.99, 2.075], [q((v) => side(4.2, 2.5) - 0.0 * v, b), 2.775, 2.86], [q(a, (v) => a(v) + 0.026), 1.99, 2.86], [q(b - 0.02, b + 0.004), 1.99, 2.86]] as const) p.add('glass', patch(...e, y0, y1, 0.017, 8, 4), undefined, [0.012, 0.012, 0.014]); }
    p.add('glass', patch(...q(side(3.26, 2.5), (v) => side(mix(3.02, 2.84, v), 2.5)), (u) => 2.12 + (s > 0 ? u : 1 - u) * 0.14, 2.8, 0.012, N(6), 6), undefined, DARK);
    p.add('dark', patch(...q((v) => side(mix(4.46, 4.22, v), 2.5), (v) => side(mix(4.42, 4.18, v), 2.5)), 1.98, 2.88, 0.014, 1, 6), undefined, DARK);
    for (const x of [4.46, 3.31]) p.add('dark', patch(...q(side(x, 2), side(x - 0.014, 2)), 1.14, x > 4 ? 1.98 : 2.92, 0.003, 1, 6), undefined, [0.006, 0.006, 0.007]);
    p.add('dark', patch(...q(side(4.44, 2), side(3.31, 2)), 1.13, 1.143, 0.003, 6, 1), undefined, [0.006, 0.006, 0.007]);
    p.add('dark', patch(...q(side(4.4, 2), side(3.33, 2)), 1.36, 1.373, 0.004, 6, 1), undefined, [0.02, 0.02, 0.022]);
    p.add('dark', patch(...q(side(3.62, 2), side(3.4, 2)), 1.77, 1.83, 0.022, 3, 1), undefined, DARK);
    // Deflector behind the cab, closing the gap to the container.
    p.add('paint', skin(8, 10, (u, v) => { const y = mix(1.15, 3.88, v); return [mix(BACK + 0.02, 1.92, u), y, s * (half(y) - 0.015 - 0.05 * u)]; }), undefined, [0.92, 0.92, 0.92]);
    p.add('dark', skin(1, 10, (u, v) => { const y = mix(1.15, 3.88, v); return [mix(BACK + 0.014, BACK - 0.01, u), y, s * (half(y) + 0.002)]; }), undefined, DARK);
    // Steps, wheel arch, side fairing with tank and battery box, rear mudguard.
    p.add('dark', block(0.46, 0.72, 0.42, 2, 0.05), place(2.86, 0.72, s * 1.02), DARK);
    for (const y of [0.52, 0.82]) p.box('alloy', 2.88, y, s * 1.235, 0.36, 0.03, 0.05, STEEL);
    p.add('dark', skin(20, 3, (u, v) => { const a = mix(-0.25, Math.PI + 0.25, u); return [FRONT_AXLE + Math.cos(a) * 0.595, WHEEL + Math.sin(a) * 0.61, s * mix(0.84, 1.262, v)]; }), undefined, DARK);
    p.add('dark', skin(20, 1, (u, v) => { const a = mix(-0.2, Math.PI + 0.2, u), r = mix(0.595, 0.69, v); return [FRONT_AXLE + Math.cos(a) * r, WHEEL + Math.sin(a) * r * 1.02, s * 1.262]; }), undefined, MID);
    p.add('alloy', block(1.58, 0.62, 0.5, 5, 0.16), place(1.72, 0.76, s * 0.98), [0.6, 0.61, 0.63]);
    for (const x of [1.24, 2.2]) p.add('dark', block(0.06, 0.64, 0.52, 4, 0.16), place(x, 0.76, s * 0.98), MID); p.rod('dark', [1.72, 1.05, s * 1.05], [1.72, 1.1, s * 1.07], 0.06, DARK, 12);
    p.box('lamp', 1.72, 0.41, s * 1.2, 0.1, 0.025, 0.01, AMBER);
    p.add('dark', skin(18, 3, (u, v) => { const a = mix(0.05, Math.PI + 0.3, u); return [Math.cos(a) * 0.6, WHEEL + Math.sin(a) * 0.6, s * mix(0.56, 1.262, v)]; }), undefined, DARK);
    p.add('dark', skin(18, 1, (u, v) => { const a = mix(0.05, Math.PI + 0.3, u); return [Math.cos(a) * 0.6, WHEEL + Math.sin(a) * 0.6 - v * 0.07, s * 1.262]; }), undefined, MID);
    p.box('dark', -0.66, 0.42, s * 0.92, 0.02, 0.5, 0.62, DARK);
    p.box('lamp', -1.16, 0.86, s * 0.95, 0.03, 0.11, 0.4, RED);
    // Mirrors on two arms.
    const [mx, , mz] = hull(side(4.55, 2.5) * s, 2.5);
    p.add('dark', block(0.16, 0.48, 0.25, 3, 0.05), place(mx + 0.2, 2.5, mz + s * 0.24, 0, s * 0.12), DARK); p.add('dark', block(0.16, 0.26, 0.25, 3, 0.05), place(mx + 0.2, 2.1, mz + s * 0.24, 0, s * 0.12), DARK);
    p.box('alloy', mx + 0.115, 2.5, mz + s * 0.24, 0.012, 0.42, 0.2, [0.5, 0.55, 0.62], s * 0.12);
    p.rod('dark', [mx, 2.74, mz - s * 0.02], [mx + 0.2, 2.72, mz + s * 0.2], 0.024, DARK); p.rod('dark', [mx, 1.98, mz - s * 0.02], [mx + 0.2, 1.99, mz + s * 0.2], 0.024, DARK);
    // Roof lamps.
    const [rx, , rz] = hull(0.36 * s, 3.36, 0.012); p.add('lamp', block(0.03, 0.045, 0.2, 2, 0.012), place(rx, 3.36, rz), [0.8, 0.85, 0.9]);
  }
  // Windscreen, sun visor and wipers.
  p.add(pane, patch((v) => mix(-0.6, -0.575, v), (v) => mix(0.6, 0.575, v), 1.93, 2.92, 0.01, N(40), 10), undefined, DARK);
  if (detail) for (const s of [-1, 1]) p.add('glass', patch((v) => s * (s > 0 ? 0.552 : mix(0.612, 0.59, v)), (v) => s * (s > 0 ? mix(0.612, 0.59, v) : 0.552), 1.9, 2.94, 0.016, 6, 8), undefined, [0.012, 0.012, 0.014]);
  p.add('dark', patch(-0.605, 0.605, 1.86, 1.935, 0.012, N(30), 1), undefined, DARK);
  p.add('dark', patch(-0.585, 0.585, 2.9, 3.06, (0.075), N(30), 3), undefined, DARK);
  p.add('dark', skin(N(30), 1, (u, v) => hull(mix(-0.585, 0.585, u), mix(2.92, 2.9, v), mix(0.01, 0.075, v))), undefined, DARK);
  for (const z of [0.12, -0.72]) { const x = front(2.0) + 0.02; p.rod('dark', [x, 1.95, z], [front(2.12) + 0.025, 2.1, z + 0.62], 0.012, DARK, 5); }
  p.box('alloy', 5.115, 0.72, 0, 0.012, 0.115, 0.5, [0.8, 0.8, 0.78]);
  // Chassis: rails, cross members, fifth wheel, tanks, air lines, exhaust.
  for (const s of [-1, 1]) { p.box('dark', 1.6, 0.86, s * 0.4, 6.1, 0.24, 0.075, FRAME); p.rod('dark', [2.4, 1.5, s * 0.18], [1.1, 1.15, s * 0.22], 0.022, s > 0 ? [0.4, 0.03, 0.02] : [0.02, 0.05, 0.3], 6); }
  for (const x of [-1.1, -0.4, 0.6, 1.5, 2.3]) p.box('dark', x, 0.86, 0, 0.1, 0.18, 0.8, FRAME);
  p.add('dark', new THREE.CylinderGeometry(0.46, 0.46, 0.09, 28), place(0.15, 1.12, 0), MID); p.rod('dark', [0, WHEEL, -0.8], [0, WHEEL, 0.8], 0.13, FRAME, 12); p.add('dark', new THREE.SphereGeometry(0.24, 16, 12), place(0, WHEEL, 0), FRAME); p.rod('dark', [0, WHEEL, 0], [2.6, 0.72, 0], 0.055, FRAME, 10);
  p.rod('alloy', [2.15, 0.55, 0.9], [2.15, 0.55, 1.2], 0.07, [0.4, 0.38, 0.36], 14); p.rod('dark', [2.15, 0.55, 0.2], [2.15, 0.55, 0.95], 0.16, MID, 14);   // silencer and tailpipe
  p.rod('dark', [FRONT_AXLE, WHEEL - 0.06, -0.9], [FRONT_AXLE, WHEEL - 0.06, 0.9], 0.07, FRAME, 8); p.box('dark', 3.9, 0.95, 0, 2.2, 0.5, 1.7, DARK); p.box('dark', -1.2, 0.8, 0, 0.09, 0.2, 2.3, FRAME);
  return p;
}

export function trailerParts(fine = true) {
  const p = new Parts(), X0 = 1.28, X1 = -10.91, W = 1.219, Y0 = 1.2, Y1 = 4.08;
  // Container walls: real pressed corrugation, 38 mm deep.
  const rib = (d: number) => { const m = (((d % 0.278) + 0.278) % 0.278) / 0.278; return 0.038 * (m < 0.26 ? 0 : m < 0.5 ? (m - 0.26) / 0.24 : m < 0.76 ? 1 : 1 - (m - 0.76) / 0.24); };
  const stops: number[] = []; for (let d = 0; d < X0 - X1 - 0.3; d += 0.278) stops.push(d, d + 0.072, d + 0.139, d + 0.211); if (!fine) stops.splice(0, stops.length, ...Array.from({ length: 58 }, (_, i) => i * 0.1045 * 2));
  const wall = (s: number) => {
    const g = new THREE.BufferGeometry(), pos: number[] = [], uv: number[] = [], n = stops.length;
    const pt = (i: number, y: number) => { const d = Math.min(stops[i], X0 - X1 - 0.3); pos.push(X0 - 0.15 - d, y, s * (W - 0.012 - (fine ? rib(d + 0.001) : i % 2 ? 0.038 : 0))); uv.push(d, y); };
    for (let i = 0; i < n - 1; i++) { const a = [i, Y0 + 0.12], b = [i + 1, Y0 + 0.12], c = [i + 1, Y1 - 0.09], d = [i, Y1 - 0.09]; for (const [k, y] of s > 0 ? [a, d, c, a, c, b] : [a, c, d, a, b, c]) pt(k, y); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
  };
  for (const s of [-1, 1]) {
    p.add('box', wall(s)); p.box('box', (X0 + X1) / 2, Y0 + 0.07, s * (W - 0.045), X0 - X1 - 0.2, 0.15, 0.09); p.box('box', (X0 + X1) / 2, Y1 - 0.05, s * (W - 0.03), X0 - X1 - 0.2, 0.08, 0.06);
    for (const x of [X0 - 0.09, X1 + 0.09]) {
      p.box('box', x, (Y0 + Y1) / 2, s * (W - 0.08), 0.16, Y1 - Y0 - 0.2, 0.16);
      for (const y of [Y0 + 0.06, Y1 - 0.06]) { p.box('box', x, y, s * (W - 0.079), 0.19, 0.125, 0.166, [0.7, 0.7, 0.72]); p.box('dark', x, y, s * (W + 0.0035), 0.09, 0.055, 0.004, [0.004, 0.004, 0.005]); }
    }
    for (let i = 0; i < 5; i++) p.box('dark', X0 - 0.3 - i * 0.12, Y1 - 0.045, s * (W + 0.002), 0.06, 0.07, 0.004, YELLOW, 0, 0.35);
    // Skeletal chassis below: rail, guards with two bars, lamps, landing leg.
    p.box('dark', -4.9, 1.0, s * 0.46, 12, 0.3, 0.07, FRAME); p.box('dark', -10.2, 0.92, s * 1.12, 1.3, 0.05, 0.1, FRAME);
    for (const y of [0.62, 0.88]) p.box('alloy', -4.2, y, s * 1.19, 3.9, 0.095, 0.03, STEEL);
    for (const x of [-2.5, -4.2, -5.9]) p.box('dark', x, 0.86, s * 1.15, 0.07, 0.62, 0.06, FRAME);
    for (const x of [-0.4, -2.2, -4, -5.8]) p.box('lamp', x, 1.13, s * 1.225, 0.1, 0.035, 0.012, AMBER);
    p.box('dark', -1.45, 0.72, s * 0.86, 0.13, 0.76, 0.13, MID); p.box('dark', -1.45, 0.34, s * 0.86, 0.26, 0.04, 0.24, MID);
    for (const x of [-7.29, -8.6, -9.91]) p.add('dark', skin(12, 2, (u, v) => { const a = mix(0.35, Math.PI - 0.35, u); return [x + Math.cos(a) * 0.62, WHEEL + Math.sin(a) * 0.6, s * mix(0.86, 1.235, v)]; }), undefined, DARK);
    p.box('dark', -10.62, 0.45, s * 0.98, 0.02, 0.5, 0.42, DARK);
    p.box('dark', -11.0, 0.78, s * 0.93, 0.08, 0.17, 0.52, DARK); p.box('lamp', -11.045, 0.78, s * 0.99, 0.012, 0.1, 0.24, RED); p.box('lamp', -11.045, 0.78, s * 0.76, 0.012, 0.1, 0.1, AMBER); p.box('lamp', -10.925, Y1 - 0.05, s * 1.1, 0.012, 0.035, 0.09, RED);
    // Doors with locking bars.
    p.box('box', X1 + 0.03, (Y0 + Y1) / 2, s * 0.565, 0.05, Y1 - Y0 - 0.22, 1.1, [0.94, 0.94, 0.95]);
    for (let i = 0; i < 4; i++) p.box('box', X1 - 0.004, Y0 + 0.42 + i * 0.68, s * 0.565, 0.02, 0.4, 0.98, [0.86, 0.86, 0.88]);
    for (const z of [0.25, 0.85]) { p.rod('alloy', [X1 - 0.035, Y0 + 0.08, s * z], [X1 - 0.035, Y1 - 0.08, s * z], 0.017, [0.55, 0.57, 0.6], 6); for (const y of [Y0 + 0.2, Y0 + 1.1, Y1 - 0.25]) p.box('dark', X1 - 0.025, y, s * z, 0.03, 0.08, 0.12, MID); p.box('alloy', X1 - 0.05, Y0 + 0.95, s * (z + 0.12), 0.015, 0.035, 0.3, [0.55, 0.57, 0.6]); }
  }
  p.box('box', (X0 + X1) / 2, Y1 - 0.025, 0, X0 - X1 - 0.12, 0.03, W * 2 - 0.12, [0.8, 0.82, 0.85]); p.box('dark', (X0 + X1) / 2, Y0 + 0.02, 0, X0 - X1 - 0.1, 0.08, W * 2 - 0.1, FRAME);
  p.box('box', X0 - 0.05, (Y0 + Y1) / 2, 0, 0.05, Y1 - Y0 - 0.1, W * 2 - 0.2, [0.88, 0.88, 0.9]); for (let i = -4; i < 5; i++) p.box('box', X0 - 0.012, (Y0 + Y1) / 2, i * 0.235, 0.03, Y1 - Y0 - 0.34, 0.11);
  for (let x = -10.4; x < 0.6; x += 1.1) p.box('dark', x, 1.02, 0, 0.09, 0.14, 2.1, FRAME);
  for (const x of [-7.29, -8.6, -9.91]) p.rod('dark', [x, WHEEL, -0.95], [x, WHEEL, 0.95], 0.075, FRAME, 10);
  p.box('dark', -11.0, 0.78, 0, 0.09, 0.13, 2.36, FRAME); p.box('alloy', -11.05, 0.6, 0, 0.01, 0.11, 0.5, [0.8, 0.75, 0.3]);
  p.rod('dark', [-3.4, 0.78, -0.2], [-4.8, 0.78, -0.2], 0.16, MID, 14);
  return p;
}

/** Paint, rubber and glass, shared by every vehicle in the scene. */
export function vehicleMaterials() {
  // Road film: grime collects low down and behind the wheels, and breaks up along the panels.
  const dirt = `float g = texture2D(uNoise, vL.xy * vec2(0.13, 0.31) + vL.z * 0.21).r, f = texture2D(uNoise, vL.xy * 0.9 + vL.z).g;
    float low = smoothstep(1.7, 0.25, vL.y + (g - 0.5) * 1.3); float film = clamp(low * 0.5, 0.0, 1.0);`;
  const paint = surface(new THREE.MeshPhysicalMaterial({ vertexColors: true, color: 0xffffff, metalness: 0.5, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.35, side: THREE.DoubleSide }), {
    key: 'paint', body: `${dirt} col = mix(col, vec3(0.085, 0.08, 0.075), film * 0.35); met = mix(met, 0.0, film); col *= 0.97 + 0.06 * f; rgh = mix(rgh + (f - 0.5) * 0.05, 0.75, film * 0.8);` });
  const box = surface(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.1, roughness: 0.42, side: THREE.DoubleSide }), {
    key: 'box', body: `${dirt} float streak = texture2D(uNoise, vec2(vL.x * 0.9 + vL.z, vL.y * 0.05)).r; float chip = smoothstep(0.95, 1.0, texture2D(uNoise, vL.xy * 0.4 + vL.z * 0.3).g + low * 0.04) * 0.6;
      col *= 0.86 + 0.28 * streak; col = mix(col, col * 0.55 + vec3(0.03, 0.024, 0.02), smoothstep(0.55, 0.9, streak) * 0.35); col = mix(col, vec3(0.07, 0.035, 0.025), chip * 0.75); rgh += (streak - 0.5) * 0.25 + chip * 0.4 + film * 0.25; col = mix(col, vec3(0.09, 0.08, 0.07), film * 0.35);` });
  const dark = surface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, metalness: 0, side: THREE.DoubleSide }), { key: 'dark', body: `${dirt} rgh += (f - 0.5) * 0.12; col = mix(col, vec3(0.058, 0.057, 0.056), film * 0.45); col *= vec3(0.9, 0.97, 1.08);` });
  const rubber = surface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }), {
    key: 'rubber', bump: true, body: `float a = atan(vL.x, vL.y), r = length(vL.xy); float tread = step(0.488, r) * smoothstep(0.1, 0.16, abs(fract(a * 11.0 + abs(vL.z) * 9.0) - 0.5)); hgt = far < 30.0 ? tread * 0.006 : 0.0;
      float d = texture2D(uNoise, vec2(a * 0.4, r * 2.0)).r; col = mix(col, vec3(0.04, 0.041, 0.043), 0.25 + 0.4 * d); rgh += 0.05 + (d - 0.5) * 0.1; col *= vec3(0.8, 0.93, 1.1); col *= 0.75 + 0.25 * tread + step(r, 0.488) * 0.2; float ring = smoothstep(0.004, 0.0, abs(r - 0.43)); col += ring * 0.02;` });
  const alloy = surface(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.95, roughness: 0.28 }), { key: 'alloy', body: `float f = texture2D(uNoise, vL.xy * 1.7 + vL.z).r; rgh += (f - 0.35) * 0.12; col *= 0.9 + 0.14 * f;` });
  const glass = new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1, ior: 1.7, side: THREE.DoubleSide });
  const pane = surface(new THREE.MeshStandardMaterial({ color: 0x0c1316, metalness: 0, roughness: 0.03, envMapIntensity: 1.5, transparent: true, opacity: 0.34, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), { key: 'pane', glass: true, body: '' });
  const lamp = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  return { paint, box, dark, rubber, alloy, glass, pane, lamp } as Record<string, THREE.Material>;
}

/** Container number and the small print, painted on both sides. */
export function decals() {
  const t = canvasTexture(1024, 256, (c) => {
    c.fillStyle = '#eef2fa'; c.font = '700 74px "Plus Jakarta Sans", Arial'; c.textBaseline = 'top'; c.fillText('GSTU 713694 5', 8, 8); c.fillText('45G1', 8, 92);
    c.font = '600 25px Inter, Arial'; ['MAX GR  30,480 KG', 'TARE       3,900 KG', 'CU.CAP     76.3 CU.M'].forEach((s, i) => c.fillText(s, 660, 14 + i * 34));
    c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { c.globalAlpha = 0.5; c.fillRect((i * 397) % 1024, (i * 163) % 256, 1 + (i % 4), 1 + (i % 3)); }
  });
  const mat = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false });
  const g = new THREE.Group();
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.775), mat); m.position.set(s > 0 ? -8.9 : -0.8, 3.42, s * 1.222); if (s < 0) m.rotation.y = Math.PI; g.add(m); }
  return g;
}

/** The truck the story follows: articulated, with turning and steering wheels and a sprung body. */
const flare = () => canvasTexture(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
export class Truck {
  root = new THREE.Group(); tractor = new THREE.Group(); trailer = new THREE.Group(); cab = new THREE.Group();
  private wheels: THREE.InstancedMesh[] = []; private m = new THREE.Matrix4(); private spin = 0; private pitch = 0; private lift = 0;
  brake = new THREE.MeshBasicMaterial({ map: flare(), color: new THREE.Color(0, 0, 0), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  constructor(mats: Record<string, THREE.Material>) {
    const mesh = (geo: Record<string, THREE.BufferGeometry>, to: THREE.Group, tint: Record<string, number>) => { for (const [k, g] of Object.entries(geo)) { let mat = mats[k] as THREE.MeshStandardMaterial; if (tint[k]) { const c = mat.clone(); c.onBeforeCompile = mat.onBeforeCompile; c.customProgramCacheKey = mat.customProgramCacheKey; c.color.setHex(tint[k]); mat = c; } const m = new THREE.Mesh(g, mat); m.name = k; m.castShadow = !['lamp', 'glass', 'pane', 'alloy'].includes(k); m.receiveShadow = true; to.add(m); } };
    mesh(tractorParts().build(), this.cab, { paint: 0x123b74 }); mesh(trailerParts().build(), this.trailer, { box: 0x1d3d68 });
    this.trailer.add(decals()); this.tractor.add(this.cab); this.root.add(this.tractor, this.trailer);
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), this.brake); b.position.set(-11.12, 0.78, s * 0.95); b.rotation.y = -Math.PI / 2; this.trailer.add(b); }
    for (const [k, g] of Object.entries(wheelParts().build())) { const m = new THREE.InstancedMesh(g, twin(mats[k], 'many'), WHEELS.length); m.name = k; m.castShadow = k === 'rubber'; m.receiveShadow = true; m.frustumCulled = false; this.wheels.push(m); this.root.add(m); }
  }
  /** Poses from three points on the road (front axle, drive axle, trailer axle), each [x, z]. */
  pose(f: number[], d: number[], t: number[], moved: number, accel: number, time: number, dt: number, steer: number) {
    const h = Math.atan2(-(f[1] - d[1]), f[0] - d[0]), th = Math.atan2(-(d[1] - t[1]), d[0] - t[0]);
    // Two things move a loaded truck on its springs: braking, and a road that is never quite flat.
    const go = clamp(Math.abs(moved) / Math.max(dt, 0.001) / 14);
    this.pitch += (clamp(-accel * 0.0032, -0.014, 0.018) - this.pitch) * (1 - Math.exp(-dt * 4));
    this.lift = (Math.sin(time * 9.1) * 0.35 + Math.sin(time * 5.3 + 1) * 0.65) * 0.0085 * go;
    this.tractor.position.set(d[0], 0, d[1]); this.tractor.rotation.set(0, h, 0);
    this.cab.position.y = this.lift; this.cab.rotation.set(Math.sin(time * 3.1) * 0.0028 * go, 0, -this.pitch + Math.sin(time * 6.7) * 0.0012 * go);
    this.trailer.position.set(d[0], this.lift * 0.4, d[1]); this.trailer.rotation.set(Math.sin(time * 2.3 + 1) * 0.0026 * go, th, 0);
    this.spin -= moved / WHEEL;
    const a = new THREE.Matrix4(), b = new THREE.Matrix4();
    WHEELS.forEach((w, i) => {
      const base = w.trailer ? th : h;
      a.makeRotationY(base).setPosition(d[0], 0, d[1]); b.makeTranslation(w.x, WHEEL - 0.004, w.z); a.multiply(b);
      if (w.steer) a.multiply(b.makeRotationY(steer));
      if (w.z < 0) a.multiply(b.makeRotationY(Math.PI));
      a.multiply(this.m.makeRotationZ(w.z < 0 ? -this.spin : this.spin));
      if (w.dish < 0) a.multiply(b.makeRotationY(Math.PI));   // drive wheels show their deep side
      this.wheels.forEach((mesh) => mesh.setMatrixAt(i, a));
    });
    this.wheels.forEach((mesh) => { mesh.instanceMatrix.needsUpdate = true; });
  }
}
/** A whole truck in one piece, for the ones that stand in the yard or pass by. */
export function parkedTruck() {
  const p = tractorParts(false); p.merge(trailerParts(false), new THREE.Matrix4());
  const w = wheelParts(false); WHEELS.forEach((x) => p.merge(w, place(x.x, WHEEL, x.z, 0, x.z < 0 ? Math.PI : 0)));
  return p.build();
}
/** The outline of a truck in a few boxes, for shadows. */
export function truckShape() {
  const p = new Parts(); p.box('shape', 3.72, 2.5, 0, 2.3, 2.65, 2.36).box('shape', 2.6, 0.85, 0, 5, 0.7, 2.2).box('shape', -4.82, 2.64, 0, 12.2, 2.88, 2.42).box('shape', -5, 0.98, 0, 12, 0.3, 1.1);
  for (const w of WHEELS) p.rod('shape', [w.x, WHEEL, w.z - 0.15], [w.x, WHEEL, w.z + 0.15], 0.5, undefined, 12); return p.build();
}
/** A family car: the same skin idea as the cab, small. */
export function carParts() {
  const p = new Parts(), len = 4.5, w = 0.9;
  const top = (x: number) => { const s = (x + len / 2) / len; return 0.72 + 0.2 * smooth(0, 0.1, s) - 0.1 * smooth(0.78, 1, s) + 0.55 * smooth(0.08, 0.3, s) * smooth(0.76, 0.52, s); };
  const wide = (x: number) => { const s = Math.abs(x) / (len / 2); return w * (1 - 0.16 * s ** 4); };
  p.add('paint', skin(44, 22, (u, v) => { const x = mix(-len / 2, len / 2, u), a = v * Math.PI, H = top(x), cab = smooth(0.95, 1.3, H), c = Math.cos(a), s = Math.sin(a), e = Math.pow(s, 0.42), y = 0.3 + (H - 0.3) * e; return [x, y, -Math.sign(c) * Math.pow(Math.abs(c), 0.35) * wide(x) * (1 - 0.24 * cab * smooth(0.9, 1.35, y))]; }));
  for (const s of [-1, 1]) p.add('glass', skin(16, 3, (u, v) => { const x = mix(-1.35, 0.72, u), y = mix(0.93, Math.min(1.28, top(x) - 0.09), v); return [x, y, s * (wide(x) * (1 - 0.24 * smooth(0.95, 1.3, top(x)) * smooth(0.9, 1.35, y)) + 0.012)]; }), s > 0 ? undefined : undefined, DARK);
  for (const [a, b] of [[0.62, 1.12], [-1.95, -1.3]]) p.add('glass', skin(4, 8, (u, v) => { const x = mix(a, b, u); return [x, top(x) + 0.012, mix(-0.62, 0.62, v)]; }), undefined, DARK);
  p.box('dark', 0, 0.27, 0, 4.2, 0.16, 1.6, DARK);
  for (const s of [-1, 1]) { p.box('lamp', 2.12, 0.66, s * 0.62, 0.14, 0.1, 0.28, [1.5, 1.6, 1.7], s * 0.3); p.box('lamp', -2.17, 0.76, s * 0.6, 0.1, 0.08, 0.36, RED); }
  for (const x of [1.38, -1.36]) for (const s of [-1, 1]) { p.rod('rubber', [x, 0.33, s * 0.7], [x, 0.33, s * 0.91], 0.33, DARK, 22); p.rod('alloy', [x, 0.33, s * 0.9], [x, 0.33, s * 0.918], 0.21, STEEL, 12); }
  return p.build();
}
