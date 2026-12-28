/** The highway and the valley it runs through. Built in 300 m pieces that repeat, so near detail is stored once and drawn many times. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { AIR, PERIOD, Parts, SUN, canvasTexture, clamp, hex, instanced, mix, place, random, skin, smooth, surface, uniforms, type RGB } from './kit';

/** The road bends gently on the open stretch and straightens before the distribution center. */
export const bend = (x: number) => (x < 900 ? 6 * (1 - Math.cos((x / PERIOD) * Math.PI * 2)) : 0);
export const LANE = 8.05, SITE = { x0: 1062, x1: 1262, z0: 14, z1: 215 }, EXIT = 1100;
/** 1 on the levelled ground of the site, fading to 0 around it. */
const level = (x: number, z: number) => smooth(70, 0, Math.max(SITE.x0 - 30 - x, x - SITE.x1 - 40, SITE.z0 - z, z - SITE.z1 - 20, 0)) * (z > 0 ? 1 : 0);
export function ground(x: number, z: number) {
  const q = z - bend(x), a = Math.abs(q), t = (x / PERIOD) * Math.PI * 2, s = q < 0 ? 0 : 2.4;
  const w = q * 0.012 + 0.7 * Math.sin(t + q * 0.009 + s);
  const hill = 26 + 17 * Math.sin(w * 1.3 + s) + 13 * Math.sin(t + w + s * 2) + 8 * Math.sin(2 * t - q * 0.021 + s) + 4 * Math.sin(3 * t + q * 0.05);
  const roll = 0.5 * Math.sin(3 * t + q * 0.08) + 0.35 * Math.sin(5 * t - q * 0.13);
  const h = -0.3 * smooth(12, 13.5, a) - 0.55 * smooth(14, 19, a) * smooth(30, 20, a) + roll * smooth(18, 40, a) + hill * smooth(46, 330, a) * 1.75 * (0.55 + 0.45 * smooth(100, 500, a));
  return mix(a < 12 ? -0.35 : h, -0.12, level(x, z));
}

function leafTexture() {
  return canvasTexture(256, 256, (c) => {
    const r = random(9);
    for (let i = 0; i < 260; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, s = 6 + r() * 9, l = 40 + r() * 42;
      c.save(); c.translate(x, y); c.rotate(r() * 6.28); if (i === 0) { c.fillStyle = '#93a35c'; c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.arc(128, 128, 30, 0, 7); c.fill(); }
      c.fillStyle = `hsl(${74 + r() * 34} ${28 + r() * 20}% ${l}%)`; c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * 0.62, s, 0); c.quadraticCurveTo(0, s * 0.62, -s, 0); c.fill(); c.restore();
    }
  });
}
function tree(kind: number, cards: number) {
  const p = new Parts(), r = random(20 + kind), tall = kind === 1, crown = new THREE.Vector3(0, tall ? 5.6 : 5.4, 0), size = tall ? new THREE.Vector3(1.75, 4.9, 1.75) : new THREE.Vector3(3.3, 2.75, 3.3);
  p.rod('bark', [0, -0.5, 0], [0.1, tall ? 5 : 3.6, 0.05], 0.2, [0.42, 0.24, 0.3], 6, 0.1);
  if (!tall && cards > 20) for (let i = 0; i < 5; i++) { const a = i * 1.3; p.rod('bark', [0.05, 2.2 + i * 0.3, 0], [Math.cos(a) * 1.7, 4.4 + i * 0.35, Math.sin(a) * 1.7], 0.07, [0.42, 0.24, 0.3], 4, 0.03); }
  const list: THREE.BufferGeometry[] = [];
  for (let i = 0; i < cards; i++) {
    const y = 1 - (2 * (i + 0.5)) / cards, a = i * 2.39996 + r(), k = 0.55 + 0.45 * r(), ring = Math.sqrt(1 - y * y), taper = tall ? mix(1.15, 0.35, y * 0.5 + 0.5) : 1;
    const at = new THREE.Vector3(Math.cos(a) * ring * k * size.x * taper, y * k * size.y, Math.sin(a) * ring * k * size.z * taper), s = (tall ? 1.7 : 2.5) * (0.8 + r() * 0.5) * (cards < 20 ? 1.6 : 1);
    const g = new THREE.PlaneGeometry(s, s); g.applyMatrix4(place(at.x + crown.x, at.y + crown.y, at.z + crown.z, r() * 3, r() * 6.3, r() * 3));
    // Shaded as one round crown, darker inside and underneath.
    const pos = g.attributes.position, n = g.attributes.normal;
    for (let v = 0; v < 4; v++) { const d = new THREE.Vector3(pos.getX(v) - crown.x, (pos.getY(v) - crown.y) + 0.6, pos.getZ(v) - crown.z).divide(size); const l = d.length(); d.normalize(); n.setXYZ(v, d.x, d.y, d.z); pos.needsUpdate = true; g.userData[v] = l; }
    list.push(g);
  }
  for (const g of list) p.add('leaf', g, undefined, [1, 1, 1], (x, y, z) => { const d = Math.hypot((x - crown.x) / size.x, (y - crown.y) / size.y, (z - crown.z) / size.z); return clamp(0.22 + 0.62 * d * d, 0.2, 1) * (0.72 + 0.28 * smooth(-1, 1, (y - crown.y) / size.y)); });
  // Trunk and leaves share one draw call: the trunk samples a solid spot of the leaf picture.
  const g = p.build(), uv = g.bark.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, 0.5);
  return { leaf: mergeGeometries([g.leaf, g.bark])! };
}
function tuft() {
  const p = new Parts(), r = random(3);
  for (let i = 0; i < 11; i++) {
    const a = r() * 6.28, h = 0.32 + r() * 0.42, w = 0.009 + r() * 0.009, lean = 0.1 + r() * 0.26, x = (r() - 0.5) * 0.36, z = (r() - 0.5) * 0.36, g = new THREE.BufferGeometry();
    const c = Math.cos(a), s = Math.sin(a), P = (o: number, u: number, l: number) => [x + c * o + s * l, u, z + s * o - c * l];
    g.setAttribute('position', new THREE.Float32BufferAttribute([...P(-w, 0, 0), ...P(w, 0, 0), ...P(w * 0.7, h * 0.55, lean * 0.35), ...P(-w, 0, 0), ...P(w * 0.7, h * 0.55, lean * 0.35), ...P(-w * 0.7, h * 0.55, lean * 0.35), ...P(-w * 0.7, h * 0.55, lean * 0.35), ...P(w * 0.7, h * 0.55, lean * 0.35), ...P(0, h, lean)], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(9).fill([0.15 * c, 0.97, 0.15 * s]).flat(), 3));
    p.add('grass', g, undefined, [1, 1, 1], (_, y) => 0.35 + 1.25 * y);
  }
  return p.build();
}

export function landMaterials() {
  const land = surface(new THREE.MeshStandardMaterial({ roughness: 0.96 }), {
    key: 'land', bump: true, body: /* glsl */ `
    vec2 q = vW.xz / 300.0; vec2 warp = (texture2D(uNoise, q * 2.0).ra - 0.5) * 0.22;
    float a = texture2D(uNoise, q * 3.0 + warp).r, b = texture2D(uNoise, q * 13.0 + warp).a, c = texture2D(uNoise, q * 60.0).r, e = texture2D(uNoise, q * 190.0).g;
    float hillside = smoothstep(2.0, 9.0, vW.y + (a - 0.5) * 9.0);
    vec3 meadow = mix(vec3(0.05, 0.078, 0.022), vec3(0.165, 0.15, 0.052), smoothstep(0.38, 0.85, a * 0.6 + b * 0.4));
    float turf = texture2D(uNoise, q * 60.0 + vec2(-0.02, -0.016)).r; meadow *= 0.55 + 0.6 * c + clamp((c - turf) * 1.6, -0.3, 0.6); meadow = mix(meadow, vec3(0.14, 0.108, 0.07) * (0.5 + e), smoothstep(0.66, 0.8, b + (c - 0.5) * 0.3) * 0.7);
    // Forest seen from a distance: crowns catch the light, the gaps between them fall away.
    vec2 tosun = vec2(-0.0052, -0.0042); float crowns = texture2D(uNoise, q * 23.0 + warp).r * 0.45 + texture2D(uNoise, q * 71.0).a * 0.55; float behind = texture2D(uNoise, (q + tosun * 0.4) * 23.0 + warp).r * 0.45 + texture2D(uNoise, (q + tosun * 0.16) * 71.0).a * 0.55;
    float lit = clamp(0.5 + (crowns - behind) * 2.6, 0.0, 1.0); vec3 forest = mix(vec3(0.009, 0.017, 0.011), vec3(0.115, 0.12, 0.036), lit * smoothstep(0.25, 0.7, crowns)) * (0.7 + 0.6 * a);
    col = mix(meadow, forest, hillside); hgt = (1.0 - hillside) * (c * 0.25 * smoothstep(45.0, 15.0, far) + e * 0.05 * smoothstep(25.0, 6.0, far));`,
  });
  const asphalt = surface(new THREE.MeshStandardMaterial({ roughness: 0.8 }), {
    key: 'asphalt', bump: true, mirror: true, pars: /* glsl */ `
    float band(float v, float c, float w, float px) { return smoothstep(w * 0.5 + px, w * 0.5 - px, abs(v - c)); }`, body: /* glsl */ `
    vec2 q = vUv2 / 300.0; float z = vUv2.y, az = abs(z), px = max(fwidth(z), 0.004) * 0.75, px2 = max(fwidth(vUv2.x), 0.004) * 0.75;
    float broad = texture2D(uNoise, q * vec2(9.0, 24.0)).r, fine = texture2D(uNoise, q * 150.0).r, grit = texture2D(uNoise, q * 700.0).g, near = smoothstep(45.0, 6.0, far);
    col = vec3(0.036, 0.037, 0.041) * (0.72 + 0.56 * broad) * (0.86 + 0.28 * fine); col *= 1.0 + (grit - 0.5) * 0.9 * near;
    // Two polished wheel tracks in every lane, with a darker oil line between them.
    float lane = mod(az - 2.5, 3.7) - 1.85, inLane = step(2.5, az) * step(az, 9.9); float track = exp(-pow((abs(lane) - 0.98) / 0.34, 2.0)) * inLane;
    col *= 1.0 - 0.17 * track * (0.6 + 0.8 * broad); col *= 1.0 - 0.22 * exp(-lane * lane * 9.0) * inLane * fine;
    float patch1 = step(0.985, texture2D(uNoise, floor(vUv2 / vec2(10.0, 3.7)) * 0.137).g + 0.31); col *= mix(1.0, 0.72, patch1 * inLane);
    float crack = texture2D(uNoise, q * vec2(13.0, 21.0) + (fine - 0.5) * 0.012).b * smoothstep(0.52, 0.7, broad) * smoothstep(90.0, 20.0, far); float seam = band(z, 6.2 * sign(z) + 0.16, 0.03, px) * 0.5;
    col *= 1.0 - 0.7 * max(crack, seam); hgt = (grit * 0.0032 - crack * 0.006) * near + fine * 0.0016 * smoothstep(80.0, 20.0, far);
    rgh = 0.74 + (fine - 0.5) * 0.24 - track * 0.1;
    // It has just stopped raining: water lies in the tracks and in shallow dips.
    float pool = smoothstep(0.42, 0.8, broad * 0.62 + texture2D(uNoise, q * vec2(4.0, 11.0) + 0.37).a * 0.42 + track * 0.13 - fine * 0.08); wet = 0.42 + 0.58 * pool;
    // Paint, worn where tyres cross it.
    float dash = smoothstep(px2 + 1.5, 1.5 - px2, abs(mod(vUv2.x, 12.0) - 6.0)); dash = mix(dash, 0.25, smoothstep(0.8, 5.0, px2));
    float paint = max(max(band(az, 9.98, 0.17, px), band(az, 2.38, 0.17, px)), band(az, 6.2, 0.14, px) * dash); paint *= smoothstep(0.16, 0.42, fine * 0.6 + grit * 0.5 * near + 0.3 * (1.0 - near) + 0.08);
    float cat = band(az, 6.2, 0.11, px) * smoothstep(px2 + 0.055, 0.055 - px2, abs(mod(vUv2.x, 12.0) - 0.0)); 
    col = mix(col, vec3(0.62, 0.61, 0.57), paint * 0.92); col = mix(col, vec3(0.13, 0.115, 0.095) * (0.6 + 0.8 * grit), smoothstep(11.9, 12.6, az + (fine - 0.5) * 0.9));
    float on = 1.0 - smoothstep(11.6, 12.4, az); col *= mix(1.0, 0.62, wet * on * (1.0 - paint * 0.6)); rgh = mix(rgh, mix(0.42, 0.19, pool), wet * on); hgt *= 1.0 - pool * on;`,
  });
  const leafMap = leafTexture();
  const glow = `float back = pow(max(dot(normalize(-vViewPosition), normalize((viewMatrix * vec4(SUN_DIR, 0.0)).xyz)), 0.0), 3.0);`.replace('SUN_DIR', `vec3(${SUN.x.toFixed(4)},${SUN.y.toFixed(4)},${SUN.z.toFixed(4)})`);
  const leaf = surface(new THREE.MeshStandardMaterial({ map: leafMap, alphaTest: 0.42, vertexColors: true, roughness: 0.78, side: THREE.DoubleSide }), {
    key: 'leaf', foliage: true, vertex: 'transformed.xz += sin(uTime * vec2(1.1, 1.4) + origin.xz * 0.2 + position.y * 0.6) * 0.035 * position.y * 0.4;',
    body: `${glow} col *= vec3(0.36, 0.4, 0.2); emi = col * vec3(1.0, 0.62, 0.2) * back * 1.6;`,
  });
  const grass = surface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), {
    key: 'grass', foliage: true, vertex: 'transformed.xz += (sin(uTime * 2.1 + origin.x * 0.35 + origin.z * 0.5) * 0.6 + 0.4) * vec2(0.16, 0.09) * position.y * position.y * 2.2;', body: `${glow} emi = col * vec3(1.0, 0.7, 0.25) * back * 0.9;`,
  });
  const steel = surface(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.75, roughness: 0.42, side: THREE.DoubleSide }), { key: 'steel', body: `float f = texture2D(uNoise, vW.xy * vec2(0.11, 0.7)).r, g = texture2D(uNoise, vW.xy * 1.3).g; col *= 0.7 + 0.5 * f; col = mix(col, vec3(0.13, 0.06, 0.03), smoothstep(0.76, 0.95, g * 0.5 + f * 0.5) * 0.6); rgh += (g - 0.4) * 0.35;` });
  const lamp = new THREE.MeshBasicMaterial({ vertexColors: true });
  return { land, asphalt, leaf, grass, steel, lamp };
}

export class Land {
  group = new THREE.Group(); private pieces: { x: number; near: THREE.Object3D[]; far: THREE.Object3D[]; grass: THREE.Object3D[] }[] = []; private ridges = new THREE.Group(); private banks: THREE.Mesh[] = [];
  constructor(private mats: ReturnType<typeof landMaterials>, tier: number) {
    const trees = [tree(0, tier ? 38 : 26), tree(1, tier ? 32 : 22)], low = [tree(0, 11), tree(1, 9)], blade = tuft();
    const open = this.piece(0, 1), straight = this.piece(1500, 2);
    const plants = (x0: number, seed: number) => {
      const r = random(seed), kinds: THREE.Matrix4[][] = [[], []], tint: RGB[][] = [[], []], grass: THREE.Matrix4[] = [], gt: RGB[] = [];
      for (let i = 0; i < 2600 && kinds[0].length + kinds[1].length < 330; i++) {
        const x = r() * PERIOD, q = (r() < 0.5 ? -1 : 1) * (27 + Math.pow(r(), 1.7) * 230), wx = x0 + x, z = q + bend(wx), k = r() < 0.36 ? 1 : 0;
        if (level(wx, z) > 0.02 || Math.abs(q + 78) < 9) continue;
        if (Math.sin((x / PERIOD) * Math.PI * 6 + q * 0.05) + r() * 1.5 < 0.35) continue;   // they grow in groups
        const s = 0.75 + r() * 0.75 + smooth(60, 200, Math.abs(q)) * 0.5; kinds[k].push(place(x, ground(wx, z) - 0.1, z, 0, r() * 6.28, 0, [s, s * (0.85 + r() * 0.35), s])); tint[k].push([0.8 + r() * 0.55, 0.85 + r() * 0.3, 0.7 + r() * 0.4]);
      }
      for (let i = 0; i < [1100, 2500, 4200][tier]; i++) {
        const x = r() * PERIOD, s = r() < 0.5 ? -1 : 1, q = s * (13.1 + Math.pow(r(), 1.8) * 19), wx = x0 + x, z = q + bend(wx); if (level(wx, z) > 0.02 && z > 15) continue;
        const k = 0.65 + r() * 0.95; grass.push(place(x, ground(wx, z) - 0.03, z, 0, r() * 6.28, 0, [k * 1.25, k, k * 1.25])); const d = r(); gt.push([mix(0.13, 0.36, d), mix(0.15, 0.27, d), mix(0.045, 0.1, d)]);
      }
      return { kinds, tint, grass, gt };
    };
    const sets = [plants(0, 1), plants(1500, 2), plants(900, 3), plants(1200, 4)];
    const made = sets.map((s) => ({
      near: trees.map((g, i) => instanced(g, mats as never, s.kinds[i], { leaf: s.tint[i] })), far: low.map((g, i) => instanced(g, mats as never, s.kinds[i], { leaf: s.tint[i] }, false)), grass: instanced(blade, mats as never, s.grass, { grass: s.gt }, false),
    }));
    for (let k = -4; k <= 7; k++) {
      const x = k * PERIOD, site = k === 3 || k === 4, set = made[k < 3 ? 0 : site ? k - 1 : 1], g = new THREE.Group(); g.position.x = x;
      const base = site ? this.piece(x, 3) : k < 3 ? open : straight; base.children.forEach((c) => g.add((c as THREE.Mesh).clone()));
      const near = set.near.map((o) => o.clone()), far = set.far.map((o) => o.clone()), grass = [set.grass.clone()]; g.add(...near, ...far, ...grass);
      this.group.add(g); this.pieces.push({ x: x + PERIOD / 2, near, far, grass });
    }
    this.sky(); this.group.updateMatrixWorld(true); this.group.traverse((o) => { o.matrixAutoUpdate = o === this.ridges; });
  }
  /** One 300 m length of ground, road and roadside. */
  private piece(x0: number, seed: number) {
    const g = new THREE.Group(), { mats } = this, P = PERIOD;
    const lines: number[] = []; for (let z = 0; z <= 760; z += z < 12 ? 6 : z < 36 ? 3 : z < 120 ? 9 : z < 300 ? 16 : 46) lines.push(z);
    const zs = [...lines.slice(1).reverse().map((z) => -z), ...lines];
    const land = skin(48, zs.length - 1, (u, v) => { const x = u * P, z = zs[Math.round(v * (zs.length - 1))] + bend(x0 + x); return [x, ground(x0 + x, z), z]; });
    land.index!.array.reverse(); land.computeVertexNormals();
    const a = new THREE.Mesh(land, mats.land); a.receiveShadow = true; a.name = 'land'; g.add(a);
    const road = skin(60, 8, (u, v) => { const x = u * P; return [x, 0, mix(-12.8, 12.8, v) + bend(x0 + x)]; }, (u, v) => [u * P, mix(-12.8, 12.8, v)]); road.index!.array.reverse(); road.computeVertexNormals();
    const b = new THREE.Mesh(road, mats.asphalt); b.receiveShadow = true; b.name = 'road'; g.add(b);

    const p = new Parts(), r = random(seed + 70), GAL: RGB = [0.5, 0.52, 0.55];
    // W-beam guardrail: pressed profile, posts, spacer blocks and reflectors.
    const beam: [number, number][] = [[0.43, 0], [0.46, 0.035], [0.52, 0.08], [0.56, 0.08], [0.6, 0.02], [0.62, 0.02], [0.66, 0.08], [0.7, 0.08], [0.76, 0.035], [0.79, 0]];
    const rail = (q: number, face: number, from = 0, to = P) => {
      if (to <= from) return;
      const n = Math.round((to - from) / 5); p.add('steel', skin(n, beam.length - 1, (u, v) => { const x = mix(from, to, u), [y, d] = beam[Math.round(v * (beam.length - 1))]; return [x, y, q + face * (d + 0.06) + bend(x0 + x)]; }), undefined, GAL);
      for (let x = from + 1; x < to; x += 4) { const z = q + bend(x0 + x); p.box('steel', x, 0.33, z - face * 0.05, 0.1, 0.96, 0.14, [0.34, 0.35, 0.37]); if (((x - 1) / 4) % 6 === 0) p.box('lamp', x, 0.83, z + face * 0.03, 0.05, 0.06, 0.1, [1.5, 0.8, 0.3]); }
    };
    const gap = (q: number, face: number) => { const s = Math.max(0, Math.min(P, SITE.x0 + 6 - x0)), e = Math.max(0, Math.min(P, EXIT + 34 - x0)); rail(q, face, 0, s); rail(q, face, e, P); };
    rail(-13.1, 1); gap(13.1, -1); rail(-0.32, -1); rail(0.32, 1);
    for (let x = 25; x < P; x += 50) {   // lamp posts in the median
      const z = bend(x0 + x); p.rod('steel', [x, 0, z], [x, 10.4, z], 0.115, [0.3, 0.31, 0.33], 8, 0.065);
      for (const s of [-1, 1]) { p.rod('steel', [x, 10.3, z], [x, 10.9, z + s * 2.4], 0.045, [0.3, 0.31, 0.33], 6); p.box('steel', x, 10.9, z + s * 2.75, 0.26, 0.1, 0.8, [0.2, 0.2, 0.22]); p.box('lamp', x, 10.84, z + s * 2.75, 0.18, 0.02, 0.6, [6, 3.9, 2.1]); }
    }
    for (let x = 37; x < P; x += 75) for (const s of [-1, 1]) if (s < 0 || x0 < 900 || x0 > 1300) p.box('steel', x, 0.5, s * 14.2 + bend(x0 + x), 0.12, 1.05, 0.08, [0.75, 0.75, 0.74]).box('lamp', x, 0.86, s * 14.2 + bend(x0 + x), 0.13, 0.12, 0.09, [0.9, 0.25, 0.08]);
    // Transmission line on the north side.
    for (const x of [75, 225]) {
      const z = -78, y = ground(x0 + x, z) - 0.3, H = 31, C: RGB = [0.2, 0.21, 0.23]; const w = (h: number) => mix(2.9, 0.55, smooth(0, 0.72, h / H) * 0.9 + (h / H) * 0.1);
      const at = (h: number, i: number): [number, number, number] => { const k = w(h), [a, b] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4]; return [x + a * k, y + h, z + b * k]; };
      const hs = [0, 6, 11.5, 16, 20, 23.5, 27, H];
      for (let j = 0; j < hs.length - 1; j++) for (let i = 0; i < 4; i++) { p.rod('steel', at(hs[j], i), at(hs[j + 1], i), 0.075, C, 4); p.rod('steel', at(hs[j], i), at(hs[j + 1], i + 1), 0.035, C, 3); p.rod('steel', at(hs[j], i + 1), at(hs[j + 1], i), 0.035, C, 3); }
      for (const [h, l] of [[20, 6.2], [24.5, 7.4], [29, 5.4]]) for (const s of [-1, 1]) { p.rod('steel', [x, y + h, z], [x, y + h + 0.5, z + s * l], 0.07, C, 4); p.rod('steel', [x, y + h + 1.6, z], [x, y + h + 0.5, z + s * l], 0.05, C, 4); p.rod('steel', [x, y + h + 0.4, z + s * l], [x, y + h - 1.6, z + s * l], 0.07, [0.4, 0.24, 0.18], 5); }
    }
    for (const [h, l] of [[20, 6.2], [24.5, 7.4], [29, 5.4]]) for (const s of [-1, 1]) {   // wires sag between towers and meet at the ends of the piece
      const y0 = ground(x0 + 75, -78) - 1.9 + h, y1 = ground(x0 + 225, -78) - 1.9 + h;
      const wire = (a: number, ya: number, b: number, yb: number) => { let last: [number, number, number] | null = null; for (let i = 0; i <= 12; i++) { const u = i / 12, now: [number, number, number] = [mix(a, b, u), mix(ya, yb, u) - 4.2 * 4 * u * (1 - u), -78 + s * l]; if (last) p.rod('steel', last, now, 0.022, [0.05, 0.05, 0.06], 3); last = now; } };
      wire(75, y0, 225, y1); wire(225, y1, 375, y0);
    }
    for (const [k, geo] of Object.entries(p.build())) { const m = new THREE.Mesh(geo, (mats as unknown as Record<string, THREE.Material>)[k]); m.castShadow = k === 'steel'; m.receiveShadow = true; g.add(m); }
    return g;
  }
  /** Distant ranges and banks of mist. They travel with the camera, as anything kilometres away seems to. */
  private sky() {
    const mat = surface(new THREE.MeshStandardMaterial({ roughness: 1 }), { key: 'ridge', body: `float a = texture2D(uNoise, vUv2 * vec2(34.0, 3.0)).r, a2 = texture2D(uNoise, vUv2 * vec2(34.0, 3.0) + 0.02).r, b = texture2D(uNoise, vUv2 * vec2(130.0, 9.0)).a; col = mix(vec3(0.008, 0.016, 0.011), vec3(0.075, 0.084, 0.032), clamp(0.4 + (a - a2) * 3.0, 0.0, 1.0) * (0.6 + 0.6 * b));` });
    ([[1250, 150, 3], [1900, 270, 8], [2900, 520, 15]] as const).forEach(([R, H, s]) => {
      const g = skin(220, 7, (u, v) => {
        const a = u * Math.PI * 2, n = 0.5 + 0.24 * Math.sin(a * 5 + s) + 0.17 * Math.sin(a * 11 + s * 2.1) + 0.09 * Math.sin(a * 23 + s * 3.3) + 0.05 * Math.sin(a * 47 + s) + 0.03 * Math.sin(a * 91 + s * 5);
        const valley = mix(0.3, 1, smooth(0.1, 0.65, Math.abs(Math.sin(a)))); return [Math.cos(a) * (R + v * R * 0.16), -20 + H * n * valley * Math.sin(v * 1.6), Math.sin(a) * (R + v * R * 0.16)];
      });
      const m = new THREE.Mesh(g, mat); mat.side = THREE.DoubleSide; m.frustumCulled = false; this.ridges.add(m);
    });
    const mist = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...uniforms, uSeed: { value: 0 } },
      vertexShader: 'varying vec2 vU; varying vec3 vP; void main(){ vU = uv; vP = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP,1.0); }',
      fragmentShader: `varying vec2 vU; varying vec3 vP; uniform sampler2D uNoise; uniform float uTime; ${AIR}
        void main(){ vec2 q = vU * vec2(1.6, 0.42) + vP.z * 0.001; float n = texture2D(uNoise, q + vec2(uTime * 0.0016, 0.0)).r * 0.6 + texture2D(uNoise, q * 2.7 - vec2(uTime * 0.0027, 0.0)).a * 0.4;
        float e = smoothstep(0.0, 0.25, vU.x) * smoothstep(1.0, 0.75, vU.x) * smoothstep(0.0, 0.18, vU.y) * smoothstep(1.0, 0.25, vU.y); vec3 d = normalize(vP - cameraPosition);
        float near = smoothstep(60.0, 220.0, length(vP - cameraPosition)); gl_FragColor = vec4(airColor(normalize(vec3(d.x, 0.02, d.z))) * 1.12 + 0.02, smoothstep(0.4, 0.8, n) * e * 0.62 * near); }`,
    });
    const r = random(44);
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(420 + r() * 260, 46 + r() * 26), mist); const s = i % 2 ? 1 : -1; m.position.set((i - 4) * 210, 24 + r() * 16, s * (250 + r() * 160)); m.userData = { x: m.position.x, z: m.position.z }; m.rotation.y = (r() - 0.5) * 0.5; m.renderOrder = 5; this.banks.push(m); this.ridges.add(m); }
    this.group.add(this.ridges);
  }
  update(cam: THREE.Vector3, showSite: boolean) {
    this.ridges.position.x = cam.x;
    this.pieces.forEach((p) => { const d = Math.max(0, Math.abs(cam.x - p.x) - PERIOD / 2), close = d < (cam.y > 14 ? 60 : 130); p.near.forEach((o) => { o.visible = close; }); p.far.forEach((o) => { o.visible = !close; }); p.grass.forEach((o) => { o.visible = d < 40 && cam.y < 15; }); });
    this.banks.forEach((b) => { b.visible = !(showSite && b.position.z > 0 && Math.abs(b.position.x + cam.x - 1170) < 420); });
  }
}
