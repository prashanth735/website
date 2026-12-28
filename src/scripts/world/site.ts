/** The distribution center: gatehouse, concrete yard, eleven docks, offices, silos, stacked containers and the trucks already there. */
import * as THREE from 'three';
import { AISLE, DOCK_Z, dockX } from './path';
import { EXIT, SITE } from './land';
import type { Pad } from './contact';
import { truckShape } from './truck';
import { Parts, canvasTexture, caster, hex, instanced, mix, place, random, skin, surface, type RGB } from './kit';

const WALL: RGB = [0.6, 0.61, 0.615], NAVY = hex(0x0f2a68), GREY: RGB = [0.2, 0.21, 0.225], DARK: RGB = [0.028, 0.03, 0.034], YELLOW = hex(0xe5a017), CONC: RGB = [0.36, 0.355, 0.34];
const X0 = 1118, X1 = 1212, H = 12.4, FULL = [1, 2, 3, 6, 8, 11], OPEN = [4, 9];

export function siteMaterials() {
  const concrete = surface(new THREE.MeshStandardMaterial({ roughness: 0.8 }), {
    key: 'concrete', bump: true, mirror: true, body: /* glsl */ `
    vec2 q = vW.xz; float a = texture2D(uNoise, q * 0.021).r, b = texture2D(uNoise, q * 0.09).a, c = texture2D(uNoise, q * 0.47).r, g = texture2D(uNoise, q * 2.3).g, near = smoothstep(60.0, 8.0, far);
    vec2 cell = floor(q / 6.0); float tone = texture2D(uNoise, cell * 0.173 + 0.05).g; col = vec3(0.258, 0.268, 0.255) * (0.74 + 0.28 * a + 0.24 * b) * (0.86 + 0.22 * tone) * (0.9 + 0.2 * c);
    vec2 e = abs(fract(q / 6.0 + 0.5) - 0.5) * 6.0; float px = max(fwidth(q.x), fwidth(q.y)); float joint = 1.0 - smoothstep(0.008, 0.02 + px, min(e.x, e.y)); joint *= smoothstep(0.7, 0.12, px);
    // Tyre rubber along the aisle and curving into the docks; oil where trailers stand.
    float aisle = exp(-pow((q.y - ${AISLE.toFixed(1)}) / 3.4, 2.0)); float bay = abs(fract((q.x - ${(dockX(1) - 3.5).toFixed(1)}) / 7.0) - 0.5) * 7.0; float stand = smoothstep(70.0, 78.0, q.y) * exp(-pow((bay - 1.05) / 0.36, 2.0));
    float skid = smoothstep(0.45, 0.8, texture2D(uNoise, q * vec2(0.012, 0.31)).r) * aisle; col *= 1.0 - 0.34 * clamp(aisle * 0.55 + skid + stand * 0.8, 0.0, 1.0) * (0.55 + 0.7 * b);
    float oil = smoothstep(0.7, 0.86, b * 0.75 + c * 0.25); col *= 1.0 - 0.26 * oil; float crack = texture2D(uNoise, q * 0.047 + (c - 0.5) * 0.01).b * smoothstep(0.55, 0.7, a) * smoothstep(80.0, 20.0, far);
    col *= 1.0 - 0.3 * max(joint, crack * 0.6); hgt = (g * 0.003 + c * 0.004) * near - joint * 0.012 * near;
    float pool = smoothstep(0.66, 0.86, a * 0.74 + b * 0.24 + c * 0.05); wet = pool; rgh = mix(0.86 + (c - 0.5) * 0.14 - oil * 0.2, 0.24, wet); col *= mix(1.0, 0.68, wet); hgt *= 1.0 - pool;`,
  });
  const clad = surface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.25 }), {
    key: 'clad', bump: true, body: /* glsl */ `
    float along = vL.x + vL.z, px = fwidth(along), r = fract(along / 0.3); float ribs = 0.5 - 0.5 * cos(r * 6.2832), show = smoothstep(0.1, 0.025, px); hgt = ribs * 0.022 * show * smoothstep(0.045, 0.02, px); col *= 1.0 - 0.24 * (1.0 - ribs) * show;
    float s = texture2D(uNoise, vec2(along * 0.11, vL.y * 0.012)).r, d = texture2D(uNoise, vec2(along, vL.y) * 0.045).a; col *= 0.8 + 0.3 * d; col = mix(col, col * vec3(0.62, 0.57, 0.5), smoothstep(0.52, 0.85, s) * 0.55 * smoothstep(-1.0, 9.0, vL.y)); col *= mix(0.62, 1.0, smoothstep(0.0, 1.7, vL.y + s * 0.6)); 
    float seam = smoothstep(0.03 + px, 0.0, abs(fract(along / 6.0) - 0.5) * 6.0 - 0.0) * 0.4; col *= 1.0 - seam; rgh += (d - 0.4) * 0.35;`,
  });
  const solid = surface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.1 }), { key: 'solid', body: `float a = texture2D(uNoise, (vW.xy + vW.zx) * 0.09).r, b = texture2D(uNoise, (vW.xy + vW.zx) * 0.8).g; col *= 0.72 + 0.42 * a + 0.14 * b; rgh += (b - 0.5) * 0.2;` });
  const steel = surface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.7, side: THREE.DoubleSide }), { key: 'steel2', body: `float a = texture2D(uNoise, (vW.xy + vW.zx) * vec2(0.3, 0.06)).r; col *= 0.72 + 0.45 * a; rgh += (a - 0.4) * 0.3;` });
  const roof = surface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), { key: 'roof', body: `float a = texture2D(uNoise, vW.xz * 0.02).r, b = texture2D(uNoise, vW.xz * 0.11).a; col *= 0.62 + 0.5 * a + 0.15 * b; vec2 e = abs(fract(vW.xz / vec2(9.0, 4.5)) - 0.5); col *= 1.0 - 0.18 * smoothstep(0.485, 0.5, max(e.x, e.y));` });
  const office = surface(new THREE.MeshStandardMaterial({ color: 0x26323c, roughness: 0.06, metalness: 0.75 }), {
    key: 'office', body: /* glsl */ `
    vec2 q = vec2(vW.x + vW.z, vW.y); vec2 id = floor(q / vec2(2.4, 3.4)), f = fract(q / vec2(2.4, 3.4)); float r = texture2D(uNoise, id * 0.217 + 0.11).g, px = fwidth(q.x) * 0.4;
    float frame = max(smoothstep(0.035 + px, 0.03, min(f.x, 1.0 - f.x)), step(f.y, 0.2)); float blind = step(0.72, fract(r * 7.3)) * smoothstep(0.5, 0.52, f.y);
    float on = smoothstep(0.62, 0.7, r); vec3 room = mix(vec3(1.0, 0.55, 0.24), vec3(0.8, 0.72, 0.62), step(0.62, r)) * (0.35 + 0.9 * f.y) * (0.75 + 0.5 * texture2D(uNoise, q * 0.21).r); emi = room * on * (1.0 - frame) * (1.0 - 0.6 * blind) * 0.1; col = mix(col, vec3(0.3, 0.31, 0.32), frame); rgh = mix(rgh, 0.5, frame);`,
  });
  const inside = new THREE.MeshBasicMaterial({ vertexColors: true });
  const paint = surface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { key: 'line', body: `float a = texture2D(uNoise, vW.xz * 0.33).r, b = texture2D(uNoise, vW.xz * 1.9).g; diffuseColor.a *= smoothstep(0.24, 0.5, a * 0.55 + b * 0.45) * 0.88; rgh = 0.32; col *= 0.75;` });
  const fence = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec2 vU; void main(){ vec2 q = vec2(vU.x + vU.y, vU.x - vU.y) / 0.085; vec2 f = abs(fract(q) - 0.5), w = fwidth(q); vec2 l = smoothstep(0.44 - w, 0.44 + w, f + 0.0); float a = mix(max(l.x, l.y), 0.2, smoothstep(0.3, 1.2, max(w.x, w.y))); gl_FragColor = vec4(vec3(0.13, 0.135, 0.15), a * 0.75); }',
  });
  const lamp = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x7a7a7a });
  return { concrete, clad, solid, steel, roof, office, inside, line: paint, fence, lamp };
}

const signs = () => canvasTexture(1024, 512, (c) => {
  c.fillStyle = '#12337d'; c.fillRect(0, 0, 1024, 512); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let n = 1; n <= 11; n++) { const i = n - 1, x = (i % 8) * 128 + 64, y = Math.floor(i / 8) * 128 + 68; c.font = '700 78px "Plus Jakarta Sans", Arial'; c.fillText(String(n).padStart(2, '0'), x, y); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 4; c.strokeRect(x - 57, y - 61, 114, 114); }
  c.fillStyle = '#0c4a9e'; c.fillRect(0, 256, 1024, 256); c.strokeStyle = '#fff'; c.lineWidth = 7; c.strokeRect(12, 268, 1000, 232); c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = '700 74px "Plus Jakarta Sans", Arial'; c.fillText('Distribution Center', 48, 340); c.font = '600 58px "Plus Jakarta Sans", Arial'; c.fillText('Trucks: next exit', 48, 432);
  c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.moveTo(890, 460); c.quadraticCurveTo(890, 370, 960, 330); c.moveTo(918, 322); c.lineTo(964, 328); c.lineTo(950, 374); c.stroke();
});

/** Where the parked trucks stand: x, z and heading. */
type Spot = [x: number, z: number, angle: number];
export class Site {
  group = new THREE.Group(); arm = new THREE.Group(); reflect: THREE.Object3D[] = []; park: Spot[] = []; pads: Pad[] = [];
  /** Lamps over docks 2 and 4 and at the gate, coloured by the story. */
  lamps = { two: new THREE.MeshBasicMaterial(), four: new THREE.MeshBasicMaterial(), gate: new THREE.MeshBasicMaterial() };
  private lifts: THREE.Group[] = [];
  constructor(mats: ReturnType<typeof siteMaterials>, vehicle: Record<string, THREE.Material>, truck: Record<string, THREE.BufferGeometry>) {
    const p = new Parts(), all = { ...mats } as unknown as Record<string, THREE.Material>, r = random(77), sheet = signs();
    // Ground: the yard slab, and a flared apron to the highway.
    const s = new THREE.Shape(); s.moveTo(SITE.x0, -24); s.lineTo(1090, -24); s.quadraticCurveTo(1089, -13, 1066, -12.2); s.lineTo(1136, -12.2); s.quadraticCurveTo(1111, -13, 1110, -24); s.lineTo(SITE.x1, -24); s.lineTo(SITE.x1, -DOCK_Z - 1); s.lineTo(SITE.x0, -DOCK_Z - 1); s.closePath();
    const slab = new THREE.Mesh(new THREE.ShapeGeometry(s, 12).applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2)), mats.concrete); slab.position.y = 0.006; slab.receiveShadow = true; slab.renderOrder = 3; this.group.add(slab);

    // Dock wall, assembled around its openings.
    const bays = 11, left = dockX(bays) - 3.5, right = dockX(1) + 3.5, Z = DOCK_Z, wall = (x0: number, x1: number, y0: number, y1: number, c = WALL) => p.box('clad', (x0 + x1) / 2, (y0 + y1) / 2, Z + 0.15, x1 - x0, y1 - y0, 0.3, c);
    wall(X0, left, 0, H); wall(right, X1, 0, H); wall(left, right, 4.35, 9.0); wall(left, right, 10.3, H); wall(left, right, 0, 1.15, [0.3, 0.3, 0.31]);
    p.box('clad', (X0 + X1) / 2, H - 0.45, Z - 0.03, X1 - X0 + 0.3, 1.5, 0.3, NAVY); p.box('steel', (X0 + X1) / 2, H + 0.34, Z - 0.05, X1 - X0 + 0.5, 0.1, 0.45, GREY);
    p.box('solid', (X0 + X1) / 2, 0.35, Z - 0.06, X1 - X0, 0.7, 0.32, CONC);
    for (let x = left; x < right - 0.1; x += 3.5) { p.box('inside', x + 1.75, 9.65, Z + 0.24, 3.3, 1.2, 0.05, [0.12, 0.15, 0.18]); for (const k of [0, 1.1, 2.2, 3.3]) p.box('steel', x + 0.1 + k, 9.65, Z + 0.1, 0.09, 1.3, 0.2, DARK); }
    p.box('steel', (left + right) / 2, 9.02, Z + 0.02, right - left, 0.08, 0.35, DARK); p.box('steel', (left + right) / 2, 10.28, Z + 0.02, right - left, 0.08, 0.35, DARK);
    for (let n = 1; n <= bays; n++) {
      const x = dockX(n), full = FULL.includes(n), open = OPEN.includes(n);
      wall(x - 3.5, x - 1.5, 1.15, 4.35); wall(x + 1.5, x + 3.5, 1.15, 4.35);
      // Foam shelter, bumpers, leveller, guide rails, lamps.
      for (const k of [-1, 1]) {
        p.box('solid', x + k * 1.62, 2.75, Z - 0.3, 0.42, 3.35, 0.62, DARK); p.box('solid', x + k * 1.62, 2.75, Z - 0.615, 0.12, 3.3, 0.012, YELLOW); p.box('solid', x + k * 1.05, 0.95, Z - 0.3, 0.28, 0.5, 0.3, DARK);
        p.rod('solid', [x + k * 1.62, 0, Z - 2.2], [x + k * 1.62, 1.05, Z - 2.2], 0.1, YELLOW, 12); p.rod('solid', [x + k * 1.55, 0.13, Z - 2.4], [x + k * 1.55, 0.13, Z - 7.4], 0.09, YELLOW, 8);
        p.box('solid', x + k * 2.05, 2.5, Z - 0.06, 0.1, 5, 0.12, [0.42, 0.43, 0.44]); p.box('solid', x + k * 1.62, 0.2, Z - 2.2, 0.34, 0.06, 0.34, GREY);
        p.add('line', new THREE.PlaneGeometry(0.13, 17), place(x + k * 1.85, 0.02, Z - 9.5, -Math.PI / 2), [0.75, 0.52, 0.1]);
      }
      p.box('solid', x, 4.55, Z - 0.3, 3.66, 0.5, 0.62, DARK); p.box('steel', x, 1.16, Z - 0.12, 2.1, 0.05, 0.5, GREY); p.box('solid', x, 0.58, Z - 0.2, 3.7, 1.12, 0.3, CONC);
      p.box('solid', x + 2.5, 3.1, Z - 0.1, 0.3, 0.62, 0.2, DARK); p.box('steel', x - 2.5, 1.5, Z - 0.08, 0.34, 0.5, 0.16, [0.5, 0.51, 0.52]);
      const bar = new THREE.BoxGeometry(0.15, 0.15, 0.05);
      if (n === 2 || n === 4) { const m = new THREE.Mesh(bar, n === 2 ? this.lamps.two : this.lamps.four); m.position.set(x + 2.5, n === 2 ? 3.24 : 2.96, Z - 0.215); this.group.add(m); } else p.add('lamp', bar, place(x + 2.5, full ? 3.24 : 2.96, Z - 0.215), full ? [2.6, 0.12, 0.06] : [0.15, 2.4, 1.1]);
      if (!open && !full) { p.box('steel', x, 2.75, Z + 0.2, 3, 3.2, 0.08, [0.6, 0.61, 0.62]); for (let i = 0; i < 6; i++) p.box('solid', x, 1.7 + i * 0.52, Z + 0.155, 3, 0.02, 0.02, DARK); p.box('inside', x, 2.95, Z + 0.15, 0.8, 0.2, 0.02, [0.9, 0.55, 0.28]); }
      const sign = new THREE.PlaneGeometry(1.35, 1.35), uv = sign.attributes.uv, i = n - 1; for (let k = 0; k < 4; k++) uv.setXY(k, ((i % 8) + uv.getX(k)) / 8, 1 - (Math.floor(i / 8) + 1 - uv.getY(k)) / 4);
      p.add('sign', sign, place(x, 6.35, Z - 0.03, 0, Math.PI)); p.box('steel', x, 6.35, Z + 0.0, 1.45, 1.45, 0.05, GREY);
    }
    // A canopy over the doors on tie rods, downpipes, staff doors with steps, and a drain along the yard.
    p.box('steel', (left + right) / 2, 5.32, Z - 1.35, right - left + 0.6, 0.1, 2.7, [0.62, 0.63, 0.64]); p.box('clad', (left + right) / 2, 5.3, Z - 2.72, right - left + 0.7, 0.34, 0.08, NAVY);
    for (let k = 0; k <= bays; k++) { const x = left + k * 7; p.box('steel', x, 5.2, Z - 1.35, 0.12, 0.2, 2.6, GREY); p.rod('steel', [x, 7.1, Z - 0.02], [x, 5.4, Z - 2.4], 0.03, GREY, 6); if (k % 2 === 0) { p.rod('steel', [x, 5.4, Z - 0.1], [x, 11.7, Z - 0.1], 0.08, [0.5, 0.51, 0.52], 8); p.box('steel', x, 11.75, Z - 0.14, 0.34, 0.3, 0.28, [0.5, 0.51, 0.52]); } }
    for (const x of [X0 + 4, right + 4.5]) { p.box('solid', x, 1.65, Z - 0.02, 1.25, 2.4, 0.1, [0.2, 0.22, 0.25]); p.box('solid', x, 1.62, Z - 0.09, 1.02, 2.2, 0.05, [0.34, 0.36, 0.39]); p.box('office', x, 2.25, Z - 0.125, 0.4, 0.55, 0.02); p.box('steel', x + 0.38, 1.6, Z - 0.14, 0.05, 0.16, 0.06, DARK); p.box('steel', x, 3.05, Z - 0.5, 1.7, 0.07, 1, GREY); for (let k = 0; k < 3; k++) p.box('solid', x, 0.09 + k * 0.13, Z - 1.15 + k * 0.32, 1.7, 0.18 + k * 0.05, 0.36, CONC); }
    p.box('steel', (left + right) / 2, 0.012, Z - 18.2, right - left, 0.012, 0.3, [0.1, 0.1, 0.105]); p.box('steel', 1160, 0.012, 27.2, 78, 0.012, 0.3, [0.1, 0.1, 0.105]);
    // Behind the doors: a lit warehouse with racking and goods.
    const lit = (x: number, y: number, z: number) => mix(1.25, 0.26, Math.min(1, (z - Z) / 24)) * mix(0.62, 1.1, Math.min(1, y / 7)), IN = (c: RGB): RGB => [c[0] * 1.35, c[1] * 0.92, c[2] * 0.58];
    const room = (x: number, y: number, z: number, w: number, h: number, d: number, c: RGB) => p.add('inside', new THREE.BoxGeometry(w, h, d), place(x, y, z), IN(c), lit);
    room((X0 + X1) / 2, 1.1, Z + 13.3, X1 - X0 - 1, 0.1, 26, [0.42, 0.4, 0.37]); room((X0 + X1) / 2, 5, Z + 26, X1 - X0, 9, 0.2, [0.3, 0.3, 0.3]); room((X0 + X1) / 2, 8.6, Z + 13, X1 - X0, 0.2, 26, [0.24, 0.24, 0.25]);
    for (const n of OPEN) for (let k = -2; k <= 2; k++) {
      const x = dockX(n) + k * 2.9; if (k === 0) continue; for (const z of [Z + 9, Z + 13, Z + 17]) { for (const w of [-1.35, 1.35]) room(x + w, 4.4, z, 0.1, 6.4, 0.1, [0.08, 0.16, 0.5]); for (let l = 0; l < 3; l++) { room(x, 1.35 + l * 2.1, z, 2.8, 0.12, 1.1, [0.75, 0.3, 0.06]); for (const w of [-0.68, 0.68]) if (r() < 0.86) room(x + w, 2.05 + l * 2.1, z, 1.12, 0.9 + r() * 0.5, 0.95, r() < 0.3 ? [0.2, 0.3, 0.5] : [0.5, 0.36, 0.2]); } }
    }
    for (const n of OPEN) for (let i = 0; i < 3; i++) p.box('lamp', dockX(n), 8.3, Z + 5 + i * 7, 1.6, 0.06, 0.3, [7, 5, 3.2]);

    // Rest of the shell, roof and plant on it.
    const shell = (x0: number, x1: number, z0: number, z1: number, h: number, c: RGB, front = true) => { p.box('clad', x0 + 0.15, h / 2, (z0 + z1) / 2, 0.3, h, z1 - z0, c); p.box('clad', x1 - 0.15, h / 2, (z0 + z1) / 2, 0.3, h, z1 - z0, c); p.box('clad', (x0 + x1) / 2, h / 2, z1 - 0.15, x1 - x0, h, 0.3, c); if (front) p.box('clad', (x0 + x1) / 2, h / 2, z0 + 0.15, x1 - x0, h, 0.3, c); p.box('roof', (x0 + x1) / 2, h - 0.5, (z0 + z1) / 2, x1 - x0 - 0.5, 0.2, z1 - z0 - 0.5, [0.4, 0.4, 0.4]); };
    shell(X0, X1, Z + 0.2, 188, H, WALL, false);
    for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) p.box('office', X0 + 8 + i * 11.3, H - 0.3, 104 + k * 27, 2.2, 0.35, 15);
    for (let i = 0; i < 13; i++) { const x = X0 + 7 + r() * 82, z = 97 + r() * 82, w = 2 + r() * 2.4; p.box('steel', x, H + 0.6, z, w, 1.8, w * 0.8, [0.42, 0.43, 0.44]); p.rod('solid', [x, H + 1.5, z], [x, H + 1.75, z], w * 0.3, DARK, 14); for (let k = 0; k < 5; k++) p.box('solid', x, H + 0.15 + k * 0.27, z - w * 0.4 - 0.02, w * 0.84, 0.07, 0.05, DARK); p.box('steel', x + w * 0.5 + 0.5, H + 0.35, z, 1.1, 0.45, 0.5, GREY); }
    for (let i = 0; i < 5; i++) { const x = X0 + 14 + i * 17; p.rod('steel', [x, H, 95], [x, H, 184], 0.22, [0.45, 0.46, 0.47], 8); }
    // Offices.
    p.box('office', 1227, 7.5, 99, 28, 14, 26); p.box('solid', 1227, 14.8, 99, 28.8, 0.7, 26.8, [0.5, 0.5, 0.51]); p.box('solid', 1227, 0.25, 99, 28.4, 0.6, 26.4, CONC); p.box('solid', 1227, 3.9, 84.6, 9, 0.28, 3.4, NAVY); for (const x of [1223, 1231]) p.rod('steel', [x, 0, 83.3], [x, 3.8, 83.3], 0.1, GREY); p.rod('steel', [1234, 15, 104], [1234, 23, 104], 0.09, GREY); p.add('steel', new THREE.SphereGeometry(1.2, 20, 8, 0, 6.3, 0, 1.2), place(1221, 16.2, 100, 0.9), [0.6, 0.6, 0.62]);
    // A second hall, silos with pipework, a boiler stack.
    shell(1066, 1108, 112, 188, 10, [0.42, 0.46, 0.52]); p.box('clad', 1087, 9.5, 111.9, 42.3, 1.4, 0.3, NAVY); for (let i = 0; i < 5; i++) p.box('solid', 1072 + i * 7.6, 2.4, 111.9, 4.4, 4.8, 0.2, [0.3, 0.31, 0.33]);
    for (let i = 0; i < 4; i++) { const x = 1071 + i * 8.4, z = 101; p.add('steel', new THREE.CylinderGeometry(3.6, 3.6, 17, 36), place(x, 9.8, z), [0.56, 0.57, 0.59]); p.add('steel', new THREE.ConeGeometry(3.75, 1.9, 36), place(x, 19.25, z), [0.5, 0.51, 0.53]); for (let y = 2.5; y < 18; y += 2.2) p.add('steel', new THREE.TorusGeometry(3.62, 0.06, 5, 36), place(x, y, z, Math.PI / 2), GREY); for (let k = 0; k < 6; k++) p.rod('solid', [x + Math.cos(k * 1.05) * 3.2, 0, z + Math.sin(k * 1.05) * 3.2], [x + Math.cos(k * 1.05) * 3.2, 1.4, z + Math.sin(k * 1.05) * 3.2], 0.16, GREY); }
    p.box('steel', 1083.6, 20.5, 101, 31, 0.12, 1.1, GREY); for (const z of [100.5, 101.5]) p.box('steel', 1083.6, 21.5, z, 31, 0.05, 0.05, YELLOW); for (let x = 1069; x < 1099; x += 2) for (const z of [100.5, 101.5]) p.box('steel', x, 21, z, 0.05, 1, 0.05, YELLOW);
    p.rod('steel', [1101, 0, 104], [1101, 31, 104], 1.05, [0.5, 0.5, 0.52], 20, 0.8); for (const y of [24, 27.5]) p.rod('solid', [1101, y, 104], [1101, y + 1.5, 104], 0.93, hex(0xa83224), 20, 0.9); p.box('lamp', 1101, 31.2, 104, 0.3, 0.3, 0.3, [6, 0.3, 0.15]);

    // Gate: canopy, booth, island, signals. The arm itself moves.
    const g = 37;
    p.box('solid', EXIT + 4.6, 0.11, g, 3.1, 0.2, 12, CONC); p.box('solid', EXIT + 4.7, 1.0, g + 1, 2.2, 1.6, 3.6, [0.62, 0.63, 0.64]); p.box('office', EXIT + 4.7, 2.35, g + 1, 2.16, 1.15, 3.55); p.box('solid', EXIT + 4.7, 3.02, g + 1, 2.8, 0.2, 4.3, NAVY); p.box('lamp', EXIT + 4.7, 2.88, g + 1, 1.7, 0.03, 2.8, [3.2, 2.7, 2]);
    for (const x of [EXIT - 6.4, EXIT + 13.4]) for (const z of [g - 3.5, g + 5]) p.rod('steel', [x, 0, z], [x, 5.7, z], 0.17, [0.5, 0.51, 0.53], 12);
    p.box('clad', EXIT + 3.5, 6.05, g + 0.75, 21.5, 0.75, 10.5, [0.7, 0.71, 0.73]); p.box('solid', EXIT + 3.5, 6.05, g - 4.55, 21.6, 0.8, 0.08, NAVY); for (const x of [EXIT - 2, EXIT + 2, EXIT + 9]) p.box('lamp', x, 5.655, g + 0.75, 0.35, 0.03, 6.5, [4.2, 3.7, 3]);
    p.box('steel', EXIT + 3.25, 0.62, g - 2.2, 0.36, 1.15, 0.36, YELLOW); this.arm.position.set(EXIT + 3.25, 1.12, g - 2.2);
    const ap = new Parts(); for (let i = 0; i < 9; i++) ap.box('solid', -0.35 - i * 0.78, 0, 0, 0.78, 0.13, 0.07, i % 2 ? [0.75, 0.74, 0.72] : hex(0xb3261c)); ap.box('lamp', -4, 0.09, 0, 0.12, 0.08, 0.08, [5, 0.4, 0.2]);
    for (const [k, geo] of Object.entries(ap.build())) { const m = new THREE.Mesh(geo, all[k]); m.castShadow = true; this.arm.add(m); } this.group.add(this.arm);
    p.rod('steel', [EXIT + 3.5, 0, g - 3.4], [EXIT + 3.5, 2.9, g - 3.4], 0.06, GREY); p.box('solid', EXIT + 3.5, 3.05, g - 3.4, 0.34, 0.5, 0.2, DARK); const sig = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 10), this.lamps.gate); sig.position.set(EXIT + 3.5, 3.05, g - 3.52); this.group.add(sig);
    // Fence, light masts, painted lanes, bollards.
    const run = (a: [number, number], b: [number, number]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 3); p.add('fence', skin(1, 1, (u, v) => [mix(a[0], b[0], u), 0.05 + v * 2.35, mix(a[1], b[1], u)], (u, v) => [u * L, v * 2.35])); for (let i = 0; i <= n; i++) { const x = mix(a[0], b[0], i / n), z = mix(a[1], b[1], i / n); p.rod('steel', [x, 0, z], [x, 2.55, z], 0.035, GREY, 5); } p.rod('steel', [a[0], 2.4, a[1]], [b[0], 2.4, b[1]], 0.024, GREY, 5); };
    run([SITE.x0 + 1, 24.5], [EXIT - 9, 24.5]); run([EXIT + 9, 24.5], [SITE.x1 - 1, 24.5]); run([SITE.x0 + 1, 24.5], [SITE.x0 + 1, 110]); run([SITE.x1 - 1, 24.5], [SITE.x1 - 1, 120]);
    for (const [x, z] of [[1068, 48], [1146, 30], [1240, 30], [1252, 48], [1252, 80]]) { p.rod('steel', [x, 0, z], [x, 17, z], 0.17, GREY, 10, 0.09); p.box('solid', x, 0.4, z, 0.8, 0.8, 0.8, CONC); p.box('steel', x, 17, z, 2.6, 0.12, 0.12, GREY); for (const k of [-0.95, 0, 0.95]) { p.box('steel', x + k, 17.2, z + 0.15, 0.6, 0.42, 0.14, DARK, 0, 0, 0.7); p.box('lamp', x + k, 17.12, z + 0.24, 0.5, 0.32, 0.02, [9, 6.6, 4], 0, 0, 0.7); } }
    const stripe = (x: number, z: number, w: number, d: number, c: RGB = [0.62, 0.61, 0.58], ry = 0) => p.add('line', new THREE.PlaneGeometry(w, d), place(x, 0.02, z, -Math.PI / 2, 0, ry), c);
    for (let x = 1122; x < 1206; x += 6) { stripe(x, AISLE - 4.4, 3, 0.14); stripe(x, AISLE + 4.4, 3, 0.14); } for (let i = 0; i < 7; i++) stripe(1093.6 + i * 1.6, 31.2, 0.9, 0.5);
    for (const x of [1208.7, 1215.2, 1221.7, 1228.2]) stripe(x, 58, 0.14, 21, [0.75, 0.52, 0.1]); for (let i = 0; i < 9; i++) stripe(1096 + i * 0.95, 49, 0.42, 2.6, [0.62, 0.61, 0.58]);
    for (const [k, geo] of Object.entries(p.build())) {
      const m = new THREE.Mesh(geo, k === 'sign' ? new THREE.MeshStandardMaterial({ map: sheet, roughness: 0.5, emissive: 0xffffff, emissiveMap: sheet, emissiveIntensity: 0.22 }) : all[k]); m.name = k;
      m.castShadow = !['lamp', 'line', 'fence', 'inside'].includes(k); m.receiveShadow = true; if (k === 'fence') m.renderOrder = 2; this.group.add(m); if (['clad', 'lamp', 'inside', 'solid', 'office', 'sign'].includes(k)) this.reflect.push(m);
    }
    // Sign over the highway before the exit.
    { const q = new Parts(); for (const z of [-0.6, 13.6]) q.rod('steel', [925, 0, z], [925, 8.4, z], 0.17, [0.42, 0.43, 0.45], 10); for (const [y, x] of [[7.2, 924.6], [8.3, 924.6], [7.2, 925.4], [8.3, 925.4]]) q.rod('steel', [x, y, -0.6], [x, y, 13.6], 0.06, [0.42, 0.43, 0.45], 6); for (let i = 0; i < 14; i++) q.rod('steel', [924.6, i % 2 ? 7.2 : 8.3, i], [924.6, i % 2 ? 8.3 : 7.2, i + 1], 0.035, [0.42, 0.43, 0.45], 4);
      const pl = new THREE.PlaneGeometry(10.4, 2.6), uv = pl.attributes.uv; for (let k = 0; k < 4; k++) uv.setY(k, uv.getY(k) / 2); q.add('sign', pl, place(924.45, 7.9, 6.9, 0, -Math.PI / 2)); q.box('steel', 924.52, 7.9, 6.9, 0.08, 2.7, 10.5, GREY);
      for (const [k, geo] of Object.entries(q.build())) { const m = new THREE.Mesh(geo, k === 'sign' ? new THREE.MeshStandardMaterial({ map: sheet, roughness: 0.45, emissive: 0xffffff, emissiveMap: sheet, emissiveIntensity: 0.3 }) : all[k]); m.castShadow = true; this.group.add(m); } }
    // Containers stacked by the fence.
    const box = new Parts(); box.box('clad', 0, 1.295, 0, 12.19, 2.59, 2.44); for (const x of [-6, 6]) for (const z of [-1.14, 1.14]) box.box('solid', x, 1.295, z, 0.2, 2.6, 0.18, [0.6, 0.6, 0.6]);
    const at: THREE.Matrix4[] = [], tint: RGB[] = [], hue = [0x133a86, 0x8c2f1f, 0x2d5f5a, 0x9a9a96, 0xb0641c, 0x1d2b46, 0x6d1f22].map(hex); for (let row = 0; row < 4; row++) for (let k = 0; k < 2; k++) for (let y = 0; y < 1 + Math.floor(r() * 3.4); y++) { at.push(place(1070.5 + k * 12.9 + (r() - 0.5) * 0.12, y * 2.6, 60 + row * 2.75 + (r() - 0.5) * 0.08, 0, r() < 0.5 ? Math.PI : 0)); tint.push(hue[Math.floor(r() * hue.length)]); }
    this.group.add(instanced(box.build(), all, at, { clad: tint, solid: tint }));
    // Trucks at the docks, and three waiting in the staging lanes.
    const park = [...FULL.map((n) => place(dockX(n) + (r() - 0.5) * 0.1, 0, DOCK_Z - 11.12, 0, Math.PI / 2 + (r() - 0.5) * 0.008)), ...[1212, 1218.5, 1225].map((x, i) => place(x, 0, 58 + i * 0.9, 0, -Math.PI / 2))];
    this.park = [...FULL.map((n): Spot => [dockX(n), DOCK_Z - 11.12, Math.PI / 2]), ...[1212, 1218.5, 1225].map((x, i): Spot => [x, 58 + i * 0.9, -Math.PI / 2])];
    const trucks = instanced(truck, vehicle, park, { paint: [0xd4d6d8, 0x7d2621, 0xc9ccce, 0x2b2f35, 0xd8d4c8, 0x3f5b58, 0xb7bcc4, 0x8f8a80, 0x4a5058].map(hex), box: [0xb9bcc0, 0x8d8f90, 0xc4c6c7, 0x6f7f8a, 0x5d7467, 0xa39a86, 0x7a4038, 0x6b7a88, 0xb4b1a6].map(hex) }, false); this.group.add(trucks, instanced(truckShape(), { shape: caster() }, park)); this.reflect.push(trucks);
    // Where the buildings and heavy fixtures meet the ground.
    this.pads.push([(X0 + X1) / 2, Z, X1 - X0 + 4, 7, 0.55, 3.4], [1227, 99, 33, 31, 0.55, 3], [1087, 112, 47, 6, 0.5, 2.8], [X0, 140, 6, 104, 0.5, 2.8], [EXIT + 4.6, 38, 4.6, 7, 0.5, 1.2], [1077, 64.2, 27.5, 13.5, 0.62, 1.4]);
    for (let n = 1; n <= bays; n++) for (const k of [-1, 1]) this.pads.push([dockX(n) + k * 1.62, Z - 0.6, 1.3, 2, 0.6, 0.6], [dockX(n) + k * 1.62, Z - 2.2, 0.7, 0.7, 0.6, 1, 1]);
    for (let i = 0; i < 4; i++) this.pads.push([1071 + i * 8.4, 101, 10.5, 10.5, 0.75, 1, 1]); for (const [x, z] of [[1068, 48], [1146, 30], [1240, 30], [1252, 48], [1252, 80]]) this.pads.push([x, z, 2, 2, 0.6, 0.6]); for (const x of [EXIT - 6.4, EXIT + 13.4]) for (const z of [g - 3.5, g + 5]) this.pads.push([x, z, 1.1, 1.1, 0.6, 1, 1]);
    this.forklifts(all); this.people(all);
    this.group.updateMatrixWorld(true); this.group.traverse((o) => { o.matrixAutoUpdate = o === this.arm || this.lifts.includes(o as THREE.Group); });
  }
  private forklifts(all: Record<string, THREE.Material>) {
    for (let i = 0; i < 2; i++) {
      const p = new Parts(), Y = i ? hex(0xd9681a) : YELLOW;
      p.box('solid', -0.2, 0.62, 0, 1.6, 0.6, 1.05, Y); p.box('solid', -0.85, 0.85, 0, 0.5, 0.9, 1.05, DARK); p.box('solid', -0.25, 1.05, 0, 0.5, 0.3, 0.5, DARK); for (const s of [-1, 1]) { p.rod('steel', [0.45, 0.9, s * 0.46], [0.2, 2.15, s * 0.44], 0.035, DARK); p.rod('steel', [-0.9, 1.2, s * 0.46], [-0.75, 2.15, s * 0.44], 0.035, DARK); p.rod('steel', [0.78, 0.1, s * 0.3], [0.78, 2.3, s * 0.3], 0.05, GREY, 6); p.box('steel', 1.35, 0.17, s * 0.27, 1.1, 0.04, 0.12, GREY); for (const [x, w] of [[0.45, 0.32], [-0.75, 0.24]]) p.rod('solid', [x, w, s * 0.4], [x, w, s * 0.58], w, DARK, 16); p.box('lamp', 0.5, 1.95, s * 0.4, 0.06, 0.1, 0.14, [6, 5.6, 5]); }
      p.box('solid', -0.28, 2.17, 0, 1.05, 0.05, 0.96, DARK); p.box('lamp', -0.7, 2.27, 0, 0.12, 0.14, 0.12, [7, 2.6, 0.2]); p.rod('solid', [-0.25, 1.15, 0], [-0.2, 1.65, 0], 0.17, hex(0xd6e21f), 8); p.add('solid', new THREE.SphereGeometry(0.14, 10, 8), place(-0.18, 1.82, 0), [0.8, 0.8, 0.78]);
      p.box('solid', 1.42, 0.27, 0, 1.15, 0.14, 1.0, [0.4, 0.28, 0.16]); for (let k = 0; k < 8; k++) p.box('solid', 1.14 + (k % 2) * 0.55, 0.62 + Math.floor(k / 4) * 0.52, k % 4 < 2 ? -0.25 : 0.25, 0.53, 0.5, 0.48, [0.47 - k * 0.012, 0.34, 0.2]);
      const g = new THREE.Group(); for (const [k, geo] of Object.entries(p.build())) { const m = new THREE.Mesh(geo, all[k]); m.castShadow = k !== 'lamp'; g.add(m); } this.lifts.push(g); this.group.add(g); this.reflect.push(g);
    }
  }
  private people(all: Record<string, THREE.Material>) {
    const p = new Parts(); for (const s of [-1, 1]) { p.rod('solid', [0, 0.08, s * 0.1], [0, 0.88, s * 0.09], 0.075, [0.03, 0.04, 0.08], 8, 0.095); p.rod('solid', [0, 1.4, s * 0.2], [0.07, 0.95, s * 0.27], 0.055, hex(0xc9d61c), 8, 0.045); p.box('solid', 0.05, 0.04, s * 0.1, 0.27, 0.09, 0.1, DARK); }
    p.add('solid', new THREE.CapsuleGeometry(0.17, 0.36, 4, 10), place(0, 1.18, 0, 0, 0, 0, [0.85, 1, 1.15]), hex(0xc9d61c)); for (const y of [1.05, 1.25]) p.add('solid', new THREE.CylinderGeometry(0.178, 0.178, 0.05, 12), place(0, y, 0, 0, 0, 0, [0.86, 1, 1.16]), [0.8, 0.8, 0.8]); p.add('solid', new THREE.SphereGeometry(0.11, 12, 10), place(0.01, 1.62, 0), [0.4, 0.26, 0.18]); p.add('solid', new THREE.SphereGeometry(0.135, 12, 8, 0, 6.3, 0, 1.6), place(0, 1.65, 0), [0.85, 0.85, 0.83]);
    this.group.add(instanced(p.build(), all, [[EXIT + 7.4, 38.6, 2.8], [1206.4, 83, 2.2], [1207.2, 83.7, -0.6], [1173.6, 85.8, 1.9], [1088, 58, 1.2]].map(([x, z, a]) => place(x, 0, z, 0, a))));
  }
  update(time: number) {
    // Two forklifts shuttle between the containers and the second hall, and along the office side.
    this.lifts.forEach((g, i) => {
      const T = i ? 34 : 26, u = ((time + i * 9) % T) / T, a: [number, number] = i ? [1203, 86.5] : [1088, 73], b: [number, number] = i ? [1206, 34] : [1091, 92], go = u < 0.42 ? u / 0.42 : u < 0.5 ? 1 : u < 0.92 ? 1 - (u - 0.5) / 0.42 : 0, k = go * go * (3 - 2 * go);
      const h = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), turn = u < 0.42 ? 0 : u < 0.5 ? ((u - 0.42) / 0.08) * Math.PI : u < 0.92 ? Math.PI : Math.PI + ((u - 0.92) / 0.08) * Math.PI;
      g.position.set(mix(a[0], b[0], k), 0.01, mix(a[1], b[1], k)); g.rotation.y = h + turn;
    });
  }
}
