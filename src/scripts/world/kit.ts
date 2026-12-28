/** Shared pieces of the live scene: light, air, one noise texture, surfaces with detail in the shader, geometry helpers. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** The highway repeats every PERIOD metres, so the truck can drive for as long as a visitor watches. */
export const PERIOD = 300;
export const SUN = new THREE.Vector3(0.48, 0.4, -0.78).normalize();
export const uniforms = {
  uTime: { value: 0 }, uNoise: { value: null as THREE.Texture | null }, uMirror: { value: null as THREE.Texture | null },
  uMirrorOn: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
};

const v3 = (v: THREE.Vector3) => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`;
export const AIR = /* glsl */ `
  const vec3 SUN = ${v3(SUN)};
  vec3 airColor(vec3 d) {
    float s = max(dot(d, SUN), 0.0), h = clamp(d.y * 3.0, 0.0, 1.0);
    vec3 c = mix(vec3(0.47, 0.545, 0.625), vec3(0.25, 0.37, 0.56), h);
    c += vec3(1.0, 0.72, 0.46) * (pow(s, 3.0) * 0.12 + pow(s, 14.0) * 0.18) * (1.0 - h * 0.55);
    return c;
  }
  // Haze lies in the valley: thick near the ground, thin above it.
  float airAmount(vec3 from, vec3 ray, float dist, float density) {
    const float FALL = 0.014;
    float k = ray.y * FALL, t = abs(k) > 1e-5 ? (1.0 - exp(-k * dist)) / k : dist;
    return 1.0 - exp(-density * exp(-max(from.y, 0.0) * FALL) * t);
  }`;
// Aerial perspective replaces three's flat fog for every material in the scene.
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vAir;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vAir = (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n varying vec3 vAir; uniform float fogDensity; uniform vec3 fogColor;\n${AIR}\n#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  { float d = length(vAir); vec3 r = vAir / d; gl_FragColor.rgb = mix(gl_FragColor.rgb, airColor(r), airAmount(cameraPosition, r, d, fogDensity)); }
#endif`;

/** Repeatable random numbers: the world is the same on every visit. */
export const random = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** R: broad clouds, G: fine grain, B: cracks, A: broad clouds again, unrelated to R. Tiles in both directions. */
export function noiseTexture(size = 256) {
  const data = new Uint8Array(size * size * 4);
  const field = (cells: number, seed: number) => { const r = random(seed); return Float32Array.from({ length: cells * cells }, r); };
  const layer = (base: number, octaves: number, seed: number) => {
    const fields = Array.from({ length: octaves }, (_, o) => [base << o, field(base << o, seed + o)] as const);
    return (x: number, y: number) => {
      let sum = 0, amp = 0.5, total = 0;
      for (const [n, f] of fields) {
        const u = (x / size) * n, v = (y / size) * n, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b);
        const g = (p: number, q: number) => f[(q % n) * n + (p % n)];
        sum += amp * mix(mix(g(i, j), g(i + 1, j), s), mix(g(i, j + 1), g(i + 1, j + 1), s), t); total += amp; amp *= 0.5;
      }
      return sum / total;
    };
  };
  const a = layer(4, 6, 11), b = layer(32, 3, 47), c = layer(4, 6, 83), warp = layer(8, 4, 131);
  const cells = 7, r = random(5), pts = Array.from({ length: cells * cells }, () => [r(), r()]);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const w = (warp(x, y) - 0.5) * 0.9, u = (x / size) * cells + w, v = (y / size) * cells - w, i = Math.floor(u), j = Math.floor(v);
    let d1 = 9, d2 = 9;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) {
      const o = pts[((j + q + cells) % cells) * cells + ((i + p + cells) % cells)], d = Math.hypot(i + p + o[0] - u, j + q + o[1] - v);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    const k = (y * size + x) * 4, s = (n: number) => clamp((n - 0.5) * 1.9 + 0.5) * 255;
    data[k] = s(a(x, y)); data[k + 1] = s(b(x, y)); data[k + 2] = clamp(1 - (d2 - d1) * 11) * 255; data[k + 3] = s(c(x, y));
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true;
  return t;
}

export interface Surface {
  /** GLSL with access to: col, rgh, met, hgt (metres of relief), emi, wet, and vW (world), vL (local), vUv2 (metres). */
  body: string; vertex?: string; pars?: string; foliage?: boolean; mirror?: boolean; /** Reflections keep their full strength however clear the pane is. */ glass?: boolean; bump?: boolean; key: string;
}
/** Adds detail to a standard material in the shader, so there are no image textures to download. */
export function surface<T extends THREE.MeshStandardMaterial>(mat: T, s: Surface): T {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms, mat.userData.uniforms ?? {});
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vL; varying vec2 vUv2; uniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vL = position; vUv2 = uv;\n vec4 origin = vec4(0.0,0.0,0.0,1.0);\n#ifdef USE_INSTANCING\n origin = instanceMatrix * origin;\n#endif\n origin = modelMatrix * origin;\n${s.vertex ?? ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n { vec4 w = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n w = instanceMatrix * w;\n#endif\n vW = (modelMatrix * w).xyz; }`);
    let f = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vL; varying vec2 vUv2; uniform float uTime; uniform sampler2D uNoise; uniform sampler2D uMirror; uniform float uMirrorOn; uniform vec2 uRes;\n${s.pars ?? ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n vec3 col = diffuseColor.rgb, emi = vec3(0.0); float rgh = roughness, met = metalness, hgt = 0.0, wet = 0.0; float far = length(vViewPosition);\n${s.body}\n diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rgh, 0.03, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = met;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += emi;');
    if (s.foliage) f = f.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.0;');
    if (s.bump) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1);
        vec3 g = sign(det) * (dFdx(hgt) * r1 + dFdy(hgt) * r2); normal = normalize(max(abs(det), 1e-9) * normal - g); }`);
    if (s.glass) f = f.replace('#include <opaque_fragment>', 'float edge = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 4.0); diffuseColor.a = clamp(opacity + edge * 0.6, 0.0, 1.0);\n#include <opaque_fragment>');
    if (s.mirror) f = f.replace('#include <opaque_fragment>', `
      if (uMirrorOn > 0.5) { vec3 V = normalize(vViewPosition); vec3 up = normalize((viewMatrix * vec4(0.0,1.0,0.0,0.0)).xyz);
        vec2 q = gl_FragCoord.xy / uRes; vec2 off = (normal - up).xy * 0.5 + (texture2D(uNoise, vW.xz * 0.7).rg - 0.5) * 0.02 * rgh;
        float lod = rgh * 7.0; vec4 m = textureLod(uMirror, vec2(1.0 - q.x, q.y) + off * vec2(-1.0, 1.0), lod);
        float fr = 0.035 + 0.965 * pow(1.0 - max(dot(V, normal), 0.0), 5.0);
        float k = m.a * fr * smoothstep(0.75, 0.12, rgh); outgoingLight = mix(outgoingLight, min(m.rgb / max(m.a, 0.001), vec3(2.5)), clamp(k * 1.35, 0.0, 0.9)); }
      #include <opaque_fragment>`);
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => s.key;
  return mat;
}

/* ---------- geometry ---------- */
export type RGB = [number, number, number];
const WHITE: RGB = [1, 1, 1];
export const hex = (h: number): RGB => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const tmp = new THREE.Matrix4(), eul = new THREE.Euler(), quat = new THREE.Quaternion();
export const place = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s: number | [number, number, number] = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), quat.setFromEuler(eul.set(rx, ry, rz)).clone(), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));

/** Collects parts by material and welds each group into a single draw call. */
export class Parts {
  private groups = new Map<string, THREE.BufferGeometry[]>();
  add(key: string, source: THREE.BufferGeometry, at?: THREE.Matrix4, color: RGB = WHITE, shade?: (x: number, y: number, z: number) => number) {
    const g = source.clone(); if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));   // shared corners are drawn once
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
    if (at) { g.applyMatrix4(at); if (at.determinant() < 0) flip(g); }
    const p = g.attributes.position, c = new Float32Array(p.count * 3);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
    for (let i = 0; i < p.count; i++) { const k = shade ? shade(p.getX(i), p.getY(i), p.getZ(i)) : 1; c[i * 3] = color[0] * k; c[i * 3 + 1] = color[1] * k; c[i * 3 + 2] = color[2] * k; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    if (!this.groups.has(key)) this.groups.set(key, []);
    this.groups.get(key)!.push(g); return this;
  }
  /** A box given by its centre and size. */
  box(key: string, x: number, y: number, z: number, w: number, h: number, d: number, color?: RGB, ry = 0, rz = 0, rx = 0) { return this.add(key, new THREE.BoxGeometry(w, h, d), place(x, y, z, rx, ry, rz), color); }
  /** A cylinder between two points. */
  rod(key: string, a: [number, number, number], b: [number, number, number], r: number, color?: RGB, sides = 8, r2 = r) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r2, r, d.length(), sides);
    return this.add(key, g, tmp.compose(A.add(B).multiplyScalar(0.5), quat.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)).clone(), color);
  }
  merge(other: Parts, at: THREE.Matrix4) { other.groups.forEach((list, key) => list.forEach((g) => { const c = g.clone().applyMatrix4(at); if (!this.groups.has(key)) this.groups.set(key, []); this.groups.get(key)!.push(c); })); return this; }
  build() { const out: Record<string, THREE.BufferGeometry> = {}; this.groups.forEach((list, key) => { out[key] = mergeGeometries(list)!; out[key].computeBoundingSphere(); }); return out; }
}
function flip(g: THREE.BufferGeometry) { const a = g.index!.array; for (let i = 0; i < a.length; i += 3) { const x = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = x; } }

/** A skin through a grid of points; `at(u, v)` gives a point for u, v in 0..1. */
export function skin(nu: number, nv: number, at: (u: number, v: number) => [number, number, number], uvAt?: (u: number, v: number, p: [number, number, number]) => [number, number]) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = at(i / nu, j / nv); pos.push(...p); uv.push(...(uvAt ? uvAt(i / nu, j / nv, p) : [i / nu, j / nv] as const)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true) {
  const el = document.createElement('canvas'); el.width = w; el.height = h; draw(el.getContext('2d')!);
  const t = new THREE.CanvasTexture(el); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/**
 * three.js looks up a material's program again whenever it moves between plain, instanced and tinted objects, which costs
 * more than the drawing itself. So every combination gets a material of its own, for the picture and for shadows.
 */
const twins = new Map<string, THREE.Material>();
export function twin<T extends THREE.Material>(mat: T, kind: string): T {
  const id = `${mat.uuid}:${kind}`; if (!twins.has(id)) { const c = mat.clone(); c.onBeforeCompile = mat.onBeforeCompile; c.customProgramCacheKey = mat.customProgramCacheKey; twins.set(id, c); } return twins.get(id) as T;
}
const depths = new Map<string, THREE.MeshDepthMaterial>();
export function shadowOf(m: THREE.Mesh) {
  const mat = m.material as THREE.MeshStandardMaterial, i = m as THREE.InstancedMesh, id = `${i.isInstancedMesh ? (i.instanceColor ? 'tint' : 'many') : 'one'}:${mat.alphaTest ? mat.map!.uuid : ''}`;
  if (!depths.has(id)) depths.set(id, new THREE.MeshDepthMaterial({ side: THREE.DoubleSide, ...(mat.alphaTest ? { map: mat.map, alphaTest: mat.alphaTest } : {}) }));
  mat.shadowSide = THREE.DoubleSide; m.customDepthMaterial = depths.get(id)!;
}
/** One object for each kind of shadow, so their programs can be prepared ahead of time. */
export function shadowSamples(root: THREE.Object3D) {
  const seen = new Set<THREE.Material>(), out = new THREE.Group();
  root.traverse((o) => { const m = o as THREE.InstancedMesh, d = m.customDepthMaterial; if (!d || seen.has(d)) return; seen.add(d); const c = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, d, 1) : new THREE.Mesh(m.geometry, d); if (m.isInstancedMesh && m.instanceColor) (c as THREE.InstancedMesh).setColorAt(0, new THREE.Color()); out.add(c); });
  return out;
}
/** The caches belong to one scene; a new scene starts clean. */
export const forget = () => { twins.forEach((m) => m.dispose()); depths.forEach((m) => m.dispose()); twins.clear(); depths.clear(); };
/** Casts a simple shape's shadow in place of a detailed one's, and is never seen itself. */
export const caster = () => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
/** Many copies of one thing in as few draw calls as it has materials. */
export function instanced(geo: Record<string, THREE.BufferGeometry>, mats: Record<string, THREE.Material>, matrices: THREE.Matrix4[], colors?: Record<string, RGB[]>, shadow = true) {
  const group = new THREE.Group();
  for (const [key, g] of Object.entries(geo)) {
    const m = new THREE.InstancedMesh(g, twin(mats[key], colors?.[key] ? 'tint' : 'many'), matrices.length); m.name = key;
    matrices.forEach((x, i) => m.setMatrixAt(i, x));
    const c = colors?.[key]; if (c) matrices.forEach((_, i) => m.setColorAt(i, new THREE.Color(...c[i % c.length])));
    m.castShadow = shadow && !['glass', 'lamp', 'alloy'].includes(key); m.receiveShadow = true; m.computeBoundingSphere();
    if (group.children.length) m.instanceMatrix = (group.children[0] as THREE.InstancedMesh).instanceMatrix;   // positions are stored and sent once
    group.add(m);
  }
  return group;
}
