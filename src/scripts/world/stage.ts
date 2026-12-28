/** The live scene behind "Follow one order". `frame(p)` draws the story at scroll position p, from 0 to 1; time keeps running on its own, so the place is alive even when nobody scrolls. */
import * as THREE from 'three';
import { AIR, PERIOD, SUN, caster, clamp, forget, hex, instanced, mix, noiseTexture, place, random, shadowOf, shadowSamples, smooth, uniforms } from './kit';
import { FRONT_AXLE, TRAILER_AXLE, Truck, carParts, parkedTruck, truckShape, vehicleMaterials } from './truck';
import { Land, bend, landMaterials } from './land';
import { AISLE, DOCK_Z, END, GATE, TURN, aisle, dockX, track } from './path';
import { Site, siteMaterials } from './site';
import { Fx, GREEN, WARM, type FxState } from './fx';
import { CAR_PADS, Contacts, TRACTOR_PADS, TRAILER_PADS } from './contact';
import { Post } from './post';

const rest = () => new Promise<void>((r) => { setTimeout(r); });
/** Resolves when the graphics chip has finished what it was given, without holding up the page. */
const settled = async (gl: THREE.WebGLRenderer) => { const c = gl.getContext() as WebGL2RenderingContext, s = c.fenceSync(c.SYNC_GPU_COMMANDS_COMPLETE, 0); c.flush(); for (let i = 0; s && i < 300 && c.getSyncParameter(s, c.SYNC_STATUS) !== c.SIGNALED && !c.isContextLost(); i++) await new Promise((r) => { setTimeout(r, 16); }); c.deleteSync(s); };
type V = [number, number, number];
interface Key { p: number; eye: V; look: V; fov: number; /** Coordinates are measured from the truck. */ ride?: boolean }
/** One unbroken camera move. */
const KEYS: Key[] = [
  { p: -0.05, ride: true, eye: [38, 8.6, -6.6], look: [0, 2.6, 0.6], fov: 32 },
  { p: 0, ride: true, eye: [33, 7, -6.6], look: [0, 2.6, 0.6], fov: 32 },
  { p: 0.065, ride: true, eye: [13.5, 2.3, -6.4], look: [0.6, 2, 0], fov: 38 },
  { p: 0.13, ride: true, eye: [8.4, 1.9, -6.7], look: [-0.6, 1.95, 0], fov: 50 },
  { p: 0.19, ride: true, eye: [-25, 13.5, -12], look: [9, 0.6, 1], fov: 42 },
  { p: 0.27, ride: true, eye: [-60, 33, -19], look: [70, 0, 10], fov: 40 },
  { p: 0.34, ride: true, eye: [-56, 26, -24], look: [58, 0, 14], fov: 38 },
  { p: 0.4, eye: [992, 22, -30], look: [1106, 0, 30], fov: 42 },
  { p: 0.48, eye: [1140, 8.5, 32], look: [1178, 3.2, 80], fov: 42 },
  { p: 0.55, eye: [1163, 13, 30], look: [1188, 2.2, 80], fov: 42 },
  { p: 0.62, eye: [1160, 15, 31], look: [1180, 2.0, 82], fov: 42 },
  { p: 0.69, eye: [1165, 20, 14], look: [1172, 1.5, 78], fov: 44 },
  { p: 0.755, eye: [1171, 48, -78], look: [1175, 5, 66], fov: 48 },
  { p: 0.81, eye: [1167, 45, -74], look: [1173, 5, 66], fov: 48 },
  { p: 0.838, eye: [1143, 19, 24], look: [1110, 2, 42], fov: 44 },
  { p: 0.864, eye: [1102.6, 2.5, 57], look: [1099.4, 2.5, 32], fov: 40 },
  { p: 0.893, eye: [1140, 5.5, 46.5], look: [1122, 1.8, 58.5], fov: 44 },
  { p: 0.925, eye: [1205.5, 5.4, 44], look: [1194, 1.6, 62], fov: 46 },
  { p: 0.965, eye: [1201, 6.2, 41], look: [1184, 1.2, 71], fov: 42 },
  { p: 1, eye: [1192.5, 3.6, 55], look: [1177.5, 3.3, 80], fov: 44 },
  { p: 1.05, eye: [1192, 3.6, 55.5], look: [1177.5, 3.3, 80], fov: 44 },
];
/** The least and most distance the truck may have covered at each scroll position. Between the two it drives by itself. */
const RUN: [number, number, number][] = [[0, 300, 600], [0.12, 320, 600], [0.27, 830, 890], [0.34, 935, 965], [0.4, 1036, 1052], [0.52, GATE - 4, GATE], [0.868, GATE, GATE], [0.897, aisle(1128), aisle(1134)], [0.93, TURN, TURN], [0.945, TURN, TURN], [0.99, END, END]];
const LOOP = 0.1;
const between = (p: number, k: 1 | 2) => { let i = RUN.findIndex((r) => r[0] > p); if (i < 0) return RUN[RUN.length - 1][k]; i = Math.max(1, i); const a = RUN[i - 1], b = RUN[i]; return mix(a[k], b[k], (p - a[0]) / (b[0] - a[0])); };

export type Spot = 'truck' | 'site' | 'dock2' | 'dock4' | 'ghost' | 'queue' | 'carrier' | 'office' | 'customer';
export interface World { frame(p: number, dt: number): void; resize(w: number, h: number, dpr: number): void; spot(k: Spot): { x: number; y: number; seen: boolean }; speed(): number; dispose(): void; }

export async function createWorld(canvas: HTMLCanvasElement, phone: boolean, density: number): Promise<World> {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  gl.outputColorSpace = THREE.SRGBColorSpace; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.2; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.shadowMap.autoUpdate = false; gl.info.autoReset = false; gl.debug.checkShaderErrors = false;
  // Three grades: phones, built-in graphics, and separate graphics cards. Each keeps the same scene and light.
  const chip = (() => { const c = gl.getContext(), e = c.getExtension('WEBGL_debug_renderer_info'); return String(e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''); })();
  const tier = phone ? 0 : /intel|iris|uhd|radeon\(tm\) (vega|graphics)|radeon graphics|mali|adreno|powervr|swiftshader/i.test(chip) || !chip ? 1 : 2, light = tier === 0;
  // Built-in graphics get three filtered shadow samples at fixed offsets in place of five turned ones.
  if (tier < 2) THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/float phi = interleavedGradientNoise[\s\S]*?\) \* 0\.2;/, 'shadow = (texture(shadowMap, vec3(shadowCoord.xy + vec2(-0.6, -0.35) * radius, shadowCoord.z)) + texture(shadowMap, vec3(shadowCoord.xy + vec2(0.6, -0.35) * radius, shadowCoord.z)) + texture(shadowMap, vec3(shadowCoord.xy + vec2(0.0, 0.7) * radius, shadowCoord.z))) / 3.0;');
  uniforms.uNoise.value = noiseTexture(); await rest();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1.6, 0.4, 5200); scene.fog = new THREE.FogExp2(0x808080, 0.00085);

  // Sky: a clear late afternoon with thin broken cloud.
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: { ...uniforms, uEnv: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position * 10.0, 1.0); gl_Position = p.xyww; }',
    fragmentShader: /* glsl */ `varying vec3 vD; uniform sampler2D uNoise; uniform float uTime, uEnv; ${AIR}
      float cloud(vec2 q){ vec2 w = (texture2D(uNoise, q * 0.35).ra - 0.5) * 0.36; return texture2D(uNoise, q * 0.42 + w).r * 0.56 + texture2D(uNoise, q * 1.1 + w * 1.6).a * 0.29 + texture2D(uNoise, q * 3.1 + w).r * 0.15; }
      void main(){ vec3 d = normalize(vD); float s = max(dot(d, SUN), 0.0), h = max(d.y, 0.0);
        vec3 c = mix(vec3(0.5, 0.6, 0.71), vec3(0.085, 0.2, 0.47), pow(smoothstep(0.0, 0.75, h), 0.6)); c = mix(c, vec3(0.74, 0.68, 0.6), exp(-h * 10.0) * 0.4);
        c += vec3(1.0, 0.8, 0.56) * (pow(s, 6.0) * 0.16 + pow(s, 40.0) * 0.5 + pow(s, 260.0) * 2.2);
        vec2 q = d.xz / (h + 0.16) * 0.3 + vec2(uTime * 0.0009, uTime * 0.0003); float n = cloud(q), k = smoothstep(0.5, 0.78, n) * smoothstep(0.02, 0.16, d.y);
        float n2 = cloud(q + normalize(SUN.xz) * 0.05), lit = clamp((n - n2) * 4.0 + 0.55, 0.0, 1.0);
        c = mix(c, mix(vec3(0.46, 0.52, 0.62), vec3(1.0, 0.95, 0.88), lit) * (1.0 + pow(s, 8.0) * 0.6), k * 0.8); c += vec3(14.0, 11.5, 8.0) * smoothstep(0.99955, 0.99985, s) * (1.0 - uEnv);
        c = mix(airColor(normalize(vec3(d.x, max(d.y, 0.0) , d.z))), c, smoothstep(-0.01, 0.085, d.y));
        if (uEnv > 0.5 && d.y < 0.0) c = mix(c * 0.7, vec3(0.13, 0.135, 0.125), smoothstep(0.0, -0.1, d.y));
        gl_FragColor = vec4(c, 1.0); }`,
  })); sky.frustumCulled = false; sky.renderOrder = 10;
  { const u = (sky.material as THREE.ShaderMaterial).uniforms, s = new THREE.Scene(); u.uEnv.value = 1; s.add(sky); const probe = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); gl.setRenderTarget(probe); const ready = gl.compileAsync(s, camera); gl.setRenderTarget(null); await ready; probe.dispose(); const pm = new THREE.PMREMGenerator(gl), rt = pm.fromScene(s, 0, 0.1, 100); scene.environment = rt.texture; scene.environmentIntensity = 0.62; u.uEnv.value = 0; pm.dispose(); } scene.add(sky);
  const sun = new THREE.DirectionalLight(0xffe0bf, 4.8); sun.castShadow = true; sun.shadow.mapSize.setScalar([2048, 2048, 4096][tier]); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.2; sun.layers.enable(1); scene.add(sun, sun.target, new THREE.HemisphereLight(0xbccbe0, 0x66675f, 0.5));   // one sun, one sky
  await rest();

  const cars = vehicleMaterials(), one = parkedTruck(); await rest();
  const truck = new Truck(cars); scene.add(truck.root); const shiny = (o: THREE.Object3D) => o.traverse((c) => { if (!['dark', 'alloy', 'rubber', 'glass', 'steel'].includes(c.name) || tier === 2) c.layers.enable(1); }); shiny(truck.root); await rest();
  const land = new Land(landMaterials(), tier); scene.add(land.group); await rest();
  const site = new Site(siteMaterials(), cars, one); scene.add(site.group); site.reflect.forEach(shiny); await rest();
  const splitX = dockX(4) - 11, fx = new Fx(one, aisle(splitX), splitX); scene.add(fx.group); fx.ghost.position.set(dockX(5) - 2.5, 0, AISLE);

  // Other traffic.
  const r = random(61), LANES = [[-8.05, -24], [-4.35, -31], [4.35, 29]] as const, N = light ? 9 : 16, T = light ? 3 : 5;
  const flow = Array.from({ length: N + T }, (_, i) => { const big = i >= N, [z, v] = big ? LANES[0] : LANES[i % 3]; return { big, z, v: v * (big ? 1 : 0.94 + (i % 3) * 0.02), x: 300 + (i * 1040) / (big ? T : N) + (big ? 90 : 0) + r() * 14 }; });
  const none = place(0, -50, 0), carsMesh = instanced(carParts(), cars, Array(N).fill(none), { paint: [0x9ea3aa, 0x15181d, 0x7a1717, 0x4a5a66, 0xc8c8c4, 0x3a3f45].map(hex) }), bigMesh = instanced(one, cars, Array(T).fill(none), { paint: [0xb7bcc4, 0x7b2018, 0x8b9299, 0x2b2f35, 0xc7c2b4].map(hex), box: [0xa5a29a, 0x1f5a4a, 0x8f4a1c, 0x8a8577, 0x7f8790].map(hex) }, false), bigShape = instanced(truckShape(), { shape: caster() }, Array(T).fill(none));
  (bigShape.children[0] as THREE.InstancedMesh).instanceMatrix = (bigMesh.children[0] as THREE.InstancedMesh).instanceMatrix;
  for (const g of [carsMesh, bigMesh, bigShape]) { scene.add(g); g.children.forEach((m) => { m.frustumCulled = false; if (tier === 2) m.layers.enable(1); }); }
  // Everything heavy is grounded by a contact shadow: what stands still is laid once, what moves is laid every frame.
  const still = new Contacts(400), moving = new Contacts(400); still.lay(site.pads); site.park.forEach(([x, z, a]) => { still.lay(TRACTOR_PADS, x, z, a); still.lay(TRAILER_PADS, x, z, a); }); still.send(); site.group.add(still.mesh); scene.add(moving.mesh);

  // Reflections in standing water: vehicles and buildings, mirrored in the ground, at under half size.
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), eye2 = new THREE.PerspectiveCamera(); eye2.layers.set(1); uniforms.uMirror.value = mirror.texture;
  const post = new Post(gl, tier < 2 ? 2 : 4); let mirrorOn = tier === 2;   // damp patches are few: elsewhere the sky alone reflects well enough

  let turn = false, time = 0, s = 300, v = 21, cam = 0, ready = false, W = 4, H = 4, dpr = 1, scale = tier === 1 ? 0.88 : 1, sum = 0, count = 0, pixels = true, tried: { ms: number; scale: number } | null = null; const mouse = new THREE.Vector2(), aim = new THREE.Vector2();
  const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') aim.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); }; addEventListener('pointermove', move, { passive: true });
  const pos = new THREE.Vector3(), nose = new THREE.Vector3(), look = new THREE.Vector3(), a = new THREE.Vector3(), m4 = new THREE.Matrix4(); let heading = 0;
  let stale = false; const apply = () => { stale = false; const w = Math.max(2, Math.round(W * dpr * scale)), h = Math.max(2, Math.round(H * dpr * scale)); gl.setPixelRatio(1); gl.setSize(w, h, false); post.resize(w, h); mirror.setSize(Math.round(w * 0.34), Math.round(h * 0.34)); };

  /** Catmull-Rom through the keys, with uneven spacing, measured from the truck where a key rides with it. */
  const shot = (p: number) => {
    let i = KEYS.findIndex((k) => k.p > p) - 1; if (i < 0) i = KEYS.length - 2; i = clamp(i, 1, KEYS.length - 3); const k = [KEYS[i - 1], KEYS[i], KEYS[i + 1], KEYS[i + 2]], t = clamp((p - k[1].p) / (k[2].p - k[1].p));
    const get = (n: number, what: 'eye' | 'look', c: number) => k[n][what][c] + (k[n].ride ? (c === 0 ? pos.x : c === 2 ? pos.z : 0) : 0);
    const curve = (f: (n: number) => number) => { const h = k[2].p - k[1].p, p0 = f(0), p1 = f(1), p2 = f(2), p3 = f(3), m1 = ((p2 - p0) / (k[2].p - k[0].p)) * h * 0.85, m2 = ((p3 - p1) / (k[3].p - k[1].p)) * h * 0.85, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * m2; };
    camera.position.set(curve((n) => get(n, 'eye', 0)), Math.max(0.9, curve((n) => get(n, 'eye', 1))), curve((n) => get(n, 'eye', 2))); look.set(curve((n) => get(n, 'look', 0)), curve((n) => get(n, 'look', 1)), curve((n) => get(n, 'look', 2))); return curve((n) => k[n].fov);
  };

  const story = (p: number): FxState => ({
    route: smooth(0.012, 0.04, p) * (1 - smooth(0.93, 0.95, p)), split: p < 0.3 ? 1e6 : mix(1290, 1122, smooth(0.3, 0.4, p)), ring: smooth(0.012, 0.04, p) * (1 - smooth(0.95, 0.985, p)), ghost: smooth(0.33, 0.4, p) * (1 - smooth(0.55, 0.6, p)),
    book: smooth(0.4, 0.45, p), move: smooth(0.7, 0.755, p), swap: smooth(0.73, 0.77, p), talk: smooth(0.745, 0.815, p) * (1 - smooth(0.818, 0.838, p)), near: smooth(0.94, 0.97, p),
  });

  const frame = (p: number, dt: number) => {
    time += dt; uniforms.uTime.value = time; gl.info.reset(); if (stale) apply();
    // Drive.
    const lo = between(p, 1), hi = between(p, 2); if (!ready) { s = lo; cam = p; ready = true; }
    const cruise = p < 0.36 ? 21 : 6, want = s < lo ? Math.min(cruise, (lo - s) * 1.5 + 1) + (lo - s) * 1.7 : s <= hi ? cruise * clamp((hi - s) / 40) : (hi - s) * 1.8, v0 = v; v += (want - v) * (1 - Math.exp(-dt * 6)); let step = v * dt;
    if (s < lo && s + step > hi) step = hi - s; if (p > 0.5 && Math.abs(want) < 0.02) { v = want; }
    s += step; if (p < LOOP && s > 600) { s -= PERIOD; flow.forEach((c) => { c.x -= PERIOD; }); }
    const f = track(s, FRONT_AXLE), d = track(s, 0), t = track(s, TRAILER_AXLE), f2 = track(s, FRONT_AXLE + 0.6), h0 = Math.atan2(-(f[1] - d[1]), f[0] - d[0]), h1 = Math.atan2(-(f2[1] - f[1]), f2[0] - f[0]);
    truck.pose(f, d, t, step, clamp((v - v0) / Math.max(dt, 0.004), -9, 9), time, dt, clamp(Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0)), -0.6, 0.6)); heading = h0; pos.set(d[0], 0, d[1]); nose.set(d[0] + Math.cos(h0) * 5.2, 0, d[1] - Math.sin(h0) * 5.2);
    const slow = s > 1010 ? clamp(1 - Math.abs(v) / 12) : clamp((v0 - v) * 4); truck.brake.color.setRGB(0.3, 0.015, 0.008).multiplyScalar(slow);

    // Story lights.
    const st = story(p); fx.update(st, s, [nose.x, nose.z], h0); site.arm.rotation.z = -1.42 * smooth(0.846, 0.868, p);
    if (st.book > 0.1 && st.swap < 0.5) site.lamps.two.color.setRGB(1.9, 0.72, 0.06); else site.lamps.two.color.setRGB(1.7, 0.07, 0.04);
    site.lamps.four.color.setRGB(0.1, 1.7, 0.75); if (p > 0.846) site.lamps.gate.color.setRGB(0.1, 2, 0.8); else site.lamps.gate.color.setRGB(2, 0.7, 0.06); const showSite = p > LOOP; site.group.visible = showSite; site.update(time);
    moving.reset(); moving.lay(TRACTOR_PADS, d[0], d[1], h0); moving.lay(TRAILER_PADS, d[0], d[1], truck.trailer.rotation.y);
    flow.forEach((c, i) => {
      c.x += c.v * dt; if (c.x < pos.x - 420) c.x += 1040; if (c.x > pos.x + 620) c.x -= 1040; const z = c.z + bend(c.x), ang = -Math.atan((bend(c.x + 1) - bend(c.x - 1)) / 2) + (c.v < 0 ? Math.PI : 0), k = c.big ? i - N : i;
      m4.copy(place(c.x, 0, z, 0, ang)); ((c.big ? bigMesh : carsMesh).children[0] as THREE.InstancedMesh).setMatrixAt(k, m4); if (c.big) { moving.lay(TRACTOR_PADS, c.x, z, ang); moving.lay(TRAILER_PADS, c.x, z, ang); } else moving.lay(CAR_PADS, c.x, z, ang);
    }); for (const g of [carsMesh, bigMesh]) (g.children[0] as THREE.InstancedMesh).instanceMatrix.needsUpdate = true; moving.send();

    // Camera: the planned move, trailing the story a little as anything with weight does, a breath of hand movement, and a slight answer to the pointer.
    cam = THREE.MathUtils.damp(cam, p, 5, dt); let fov = shot(cam); mouse.lerp(aim, 1 - Math.exp(-dt * 2.5)); const dist = camera.position.distanceTo(look), sway = dist * 0.0022;
    a.subVectors(look, camera.position).normalize().cross(camera.up).normalize(); camera.position.addScaledVector(a, mouse.x * dist * 0.05 + Math.sin(time * 0.6) * sway); camera.position.y = Math.max(0.8, camera.position.y - mouse.y * dist * 0.025 + Math.sin(time * 0.83 + 1) * sway * 0.6); look.y += Math.sin(time * 7.7) * 0.004 * clamp(v / 20) * (p < 0.18 ? 1 : 0);
    const aspect = W / H; if (aspect < 1.5) fov = Math.min(78, (2 * Math.atan((Math.tan((fov * Math.PI) / 360) * 1.5) / Math.max(aspect, 0.62)) * 180) / Math.PI);
    camera.fov = fov; camera.aspect = aspect; camera.near = clamp(camera.position.y * 0.12, 0.35, 3); const wide = aspect > 1.15; camera.setViewOffset(W, H, wide ? -W * 0.05 : 0, H * (wide ? 0.105 : 0.17), W, H); camera.lookAt(look); camera.updateMatrixWorld(); sky.position.copy(camera.position);
    land.update(camera.position);

    // Shadows cover what the camera is looking at, tight when it is close.
    const reach = clamp(dist * 0.95 + camera.position.y * 0.6, 24, 120), c = sun.shadow.camera, centre = a.copy(look).lerp(camera.position, dist > 60 ? 0.15 : 0.08); centre.y = 0; if (p < 0.2) centre.lerp(pos, 0.4);
    c.left = c.bottom = -reach; c.right = c.top = reach; c.near = 10; c.far = 620; c.updateProjectionMatrix(); const texel = (reach * 2) / sun.shadow.mapSize.x * 4; centre.x = Math.round(centre.x / texel) * texel; centre.z = Math.round(centre.z / texel) * texel;
    sun.target.position.copy(centre); sun.position.copy(centre).addScaledVector(SUN, 320); sun.target.updateMatrixWorld();

    const wet = mirrorOn && camera.position.y < 17; uniforms.uMirrorOn.value = 0;
    if (wet) {
      eye2.projectionMatrix.copy(camera.projectionMatrix); eye2.projectionMatrix.elements[8] *= -1; eye2.projectionMatrixInverse.copy(eye2.projectionMatrix).invert(); eye2.position.copy(camera.position); eye2.position.y *= -1; eye2.up.set(0, 1, 0); eye2.lookAt(a.set(look.x, -look.y, look.z)); eye2.updateMatrixWorld();
      gl.setRenderTarget(mirror); gl.setClearColor(0, 0); gl.clear(); gl.render(scene, eye2); uniforms.uMirrorOn.value = 1;
    }
    // Nothing in a wide or parked shot moves far in one frame, so its shadows are drawn every other frame.
    turn = !turn; gl.shadowMap.needsUpdate = tier === 2 || turn || (camera.position.y < 9 && Math.abs(v) > 3); post.render(scene, camera, time);

    // Adapt to the machine. Fewer pixels first; if that does not help, the pixels come back and an effect goes instead.
    if (dt < 0.1) { sum += dt; count++; }
    if (count >= 50) {
      const ms = (sum / count) * 1000; sum = count = 0;
      if (tried) { if (ms > tried.ms * 0.93) { scale = tried.scale; stale = true; pixels = false; } tried = null; }
      else if (ms > 20.5) {
        if (pixels && scale > 0.6) { tried = { ms, scale }; scale = Math.max(0.6, scale * (ms > 30 ? 0.8 : 0.88)); stale = true; }
        else if (ms > 24 && mirrorOn) mirrorOn = false; else if (ms > 24 && post.shading) post.shading = false;
      }
    }
  };

  const spots: Record<Spot, () => V> = {
    truck: () => [pos.x - Math.cos(truck.trailer.rotation.y) * 1.2, 4.35, pos.z + Math.sin(truck.trailer.rotation.y) * 1.2], site: () => [1172, 13.4, 90], dock2: () => [dockX(2), 7.3, 89.6], dock4: () => [dockX(4), 7.3, 89.6], ghost: () => [fx.ghost.position.x - 3, 4.3, AISLE], queue: () => [1218.5, 4.3, 54],
    carrier: () => [1100, 4.35, 30], office: () => [1227, 15.6, 90], customer: () => { const q = new THREE.QuadraticBezierCurve3(new THREE.Vector3(dockX(4), 7.2, 89.4), new THREE.Vector3((dockX(4) + 1035) / 2, 155, 305), new THREE.Vector3(1035, 95, 520)).getPoint(0.12); return [q.x, q.y, q.z]; },
  };
  const resize = (w: number, h: number, d: number) => { if (w === W && h === H && d === dpr) return; W = w; H = h; dpr = tier === 1 ? Math.min(d, 1.25) : d; apply(); };
  scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.castShadow) shadowOf(m); });
  // Compile everything before the first visible frame, so scrolling in does not stutter.
  resize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight, density); site.group.visible = true; await rest(); await post.warm(scene, camera, shadowSamples(scene)); for (const p of [0.6, 0.3, 0.05]) { frame(p, 0.016); await settled(gl); } ready = false; sum = count = 0; tried = null; pixels = true;
  return {
    frame, resize, speed: () => Math.abs(v),
    spot: (k) => { a.set(...spots[k]()).project(camera); return { x: (a.x * 0.5 + 0.5) * W, y: (0.5 - a.y * 0.5) * H, seen: a.z < 1 && Math.abs(a.x) < 1.25 && Math.abs(a.y) < 1.3 }; },
    dispose() { removeEventListener('pointermove', move); scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); for (const x of m.material ? [m.material].flat() : []) { for (const t of Object.values(x)) if (t instanceof THREE.Texture) t.dispose(); x.dispose(); } }); scene.environment?.dispose(); uniforms.uNoise.value?.dispose(); mirror.dispose(); post.dispose(); forget(); gl.dispose(); },
  };
}
