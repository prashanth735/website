/** What the software knows, marked on the ground it is about: the route, the live position, the predicted truck, the dock appointment, the messages. Matte and thin, like paint, never like neon. */
import * as THREE from 'three';
import { clamp, mix, smooth, uniforms } from './kit';
import { DOCK_Z, dockX, lineTo, road, type P2 } from './path';

export const BLUE = new THREE.Color(0.1, 0.36, 0.74), WARM = new THREE.Color(0.86, 0.4, 0.07), GREEN = new THREE.Color(0.05, 0.52, 0.36);
const light = (extra: Record<string, THREE.IUniform>, vertexShader: string, fragmentShader: string, more: Partial<THREE.ShaderMaterialParameters> = {}) =>
  new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...uniforms, ...extra }, vertexShader, fragmentShader: `uniform float uTime;\n${fragmentShader}`, ...more });
const FLAT = 'varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';

/** A line along points, lying on the ground or, for messages, facing the viewer. It never gets thinner than a hairline on screen. */
class Ribbon {
  mesh: THREE.Mesh; u = { uFrom: { value: 0 }, uTo: { value: 1e6 }, uColor: { value: BLUE.clone() }, uLate: { value: WARM.clone() }, uSplit: { value: 1e6 }, uAlpha: { value: 0 }, uWide: { value: 0.27 } };
  length = 0;
  constructor(pts: THREE.Vector3[], start: number, air = false) {
    const pos: number[] = [], tan: number[] = [], info: number[] = [], idx: number[] = []; let s = start;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = b.clone().sub(a).normalize(); if (i) s += p.distanceTo(pts[i - 1]);
      for (const k of [-1, 1]) { pos.push(p.x, p.y, p.z); tan.push(t.x, t.y, t.z); info.push(s, k); } if (i) { const n = i * 2; idx.push(n - 2, n - 1, n, n - 1, n + 1, n); }
    });
    this.length = s - start; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('tan', new THREE.Float32BufferAttribute(tan, 3)); g.setAttribute('info', new THREE.Float32BufferAttribute(info, 2)); g.setIndex(idx); g.computeBoundingSphere();
    this.mesh = new THREE.Mesh(g, light(this.u, `attribute vec3 tan; attribute vec2 info; varying vec2 vI; varying float vD; uniform float uWide;
      void main(){ vI = info; vec3 toCam = cameraPosition - position; vD = length(toCam); vec3 side = normalize(cross(tan, ${air ? 'toCam' : 'vec3(0.0,1.0,0.0)'})); float w = max(uWide, vD * ${air ? '0.0011' : '0.0026'}); gl_Position = projectionMatrix * viewMatrix * vec4(position + side * info.y * w, 1.0); }`,
      `varying vec2 vI; varying float vD; uniform float uFrom, uTo, uSplit, uAlpha; uniform vec3 uColor, uLate;
      void main(){ float s = vI.x, a = abs(vI.y); if (s < uFrom || s > uTo) discard; vec3 c = mix(uColor, uLate, smoothstep(uSplit - 6.0, uSplit + 6.0, s)); float e = fwidth(vI.y);
        ${air ? `float run = smoothstep(0.8, 1.0, fract((s - uTime * 14.0) / 46.0)); float body = smoothstep(1.0, 1.0 - max(e, 0.4), a) * (0.42 + 0.5 * run);`
          : `// A thin line, and small chevrons that drift the way the truck will go.
        float px = fwidth(s), k = mod(s + a * 0.42 - uTime * 2.2, 7.0), chev = smoothstep(0.0, px + 0.05, k) * smoothstep(0.34 + px, 0.3, k) * smoothstep(1.0, 1.0 - e, a) * smoothstep(1.1, 0.3, px);
        float line = smoothstep(0.24 + e, 0.24, a); float body = max(max(line * 0.78, chev * 0.9), smoothstep(1.0, 0.7, a) * 0.14);`}
        float end = smoothstep(uFrom, uFrom + 6.0, s) * smoothstep(uTo, uTo - 1.5, s); gl_FragColor = vec4(c, body * uAlpha * end * exp(-vD * 0.0011)); }`,
      { side: THREE.DoubleSide, polygonOffset: !air, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
    this.mesh.renderOrder = 3; this.mesh.frustumCulled = false;
  }
}

/** A dock's floor space as a thin frame, with light hatching when it is taken. */
class Zone {
  group = new THREE.Group(); u = { uColor: { value: BLUE.clone() }, uAlpha: { value: 0 }, uFill: { value: 0 } };
  constructor(w: number, d: number) {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), light({ ...this.u, uSize: { value: new THREE.Vector2(w, d) } }, FLAT,
      `varying vec2 vQ; uniform vec2 uSize; uniform vec3 uColor; uniform float uAlpha, uFill; void main(){ vec2 e = uSize * 0.5 - abs(vQ); float m = min(e.x, e.y), px = fwidth(m), h = (vQ.x + vQ.y) / 0.9, ph = fwidth(h); float edge = smoothstep(0.075 + px, 0.075, m);
        float hatch = mix(smoothstep(0.38 - ph, 0.38 + ph, abs(fract(h) - 0.5)), 0.24, smoothstep(0.25, 0.8, ph)); gl_FragColor = vec4(uColor, (edge * 0.85 + 0.12 + hatch * 0.3 * uFill) * uAlpha); }`, { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.03; floor.renderOrder = 3; this.group.add(floor);
  }
  set(color: THREE.Color, alpha: number, fill = 0) { this.u.uColor.value.copy(color); this.u.uAlpha.value = alpha; this.u.uFill.value = fill; this.group.visible = alpha > 0.004; }
}

export interface FxState { route: number; split: number; ring: number; ghost: number; book: number; move: number; swap: number; talk: number; near: number }
export class Fx {
  group = new THREE.Group(); trunk: Ribbon; two: Ribbon; four: Ribbon; zones = [new Zone(3.5, 16.4), new Zone(3.5, 16.4)]; slab = new Zone(3.5, 6); arcs: Ribbon[]; outline: THREE.Mesh; ghost = new THREE.Group();
  private ghostU = { uAlpha: { value: 0 } }; private outU = { uAlpha: { value: 0 }, uColor: { value: BLUE.clone() } }; private tone = new THREE.Color(); readonly trunkEnd: number;
  constructor(truck: Record<string, THREE.BufferGeometry>, trunkEnd: number, splitX: number) {
    this.trunkEnd = trunkEnd; const up = (p: P2, y = 0.03) => new THREE.Vector3(p[0], y, p[1]), pts: THREE.Vector3[] = [];
    for (let s = 240; s < trunkEnd; s += s < 900 ? 4 : 1) pts.push(up(road(s))); pts.push(up(road(trunkEnd)));
    this.trunk = new Ribbon(pts, 240); this.two = new Ribbon(lineTo(2, splitX).map((p) => up(p, 0.034)), trunkEnd); this.four = new Ribbon(lineTo(4, splitX).map((p) => up(p, 0.038)), trunkEnd);
    const arc = (a: number[], b: number[], h: number) => new Ribbon(new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3((a[0] + b[0]) / 2, Math.max(a[1], b[1]) + h, (a[2] + b[2]) / 2), new THREE.Vector3(...b)).getPoints(60), 0, true);
    const from = [dockX(4), 7.2, DOCK_Z - 0.6]; this.arcs = [arc(from, [1100, 4.05, 31], 17), arc(from, [1227, 15.4, 90], 9), arc(from, [1035, 95, 520], 60)]; this.arcs.forEach((a) => { a.u.uColor.value.setRGB(0.42, 0.8, 0.68); a.u.uWide.value = 0.05; });
    this.group.add(this.trunk.mesh, this.two.mesh, this.four.mesh, ...this.arcs.map((a) => a.mesh));
    [2, 4].forEach((n, i) => { this.zones[i].group.position.set(dockX(n), 0, DOCK_Z - 8.6); this.group.add(this.zones[i].group); }); this.group.add(this.slab.group);

    // Live position: one fine outline around the truck.
    this.outline = new THREE.Mesh(new THREE.PlaneGeometry(22, 8), light(this.outU, FLAT,
      `varying vec2 vQ; uniform float uAlpha; uniform vec3 uColor; void main(){ vec2 q = abs(vQ) - vec2(8.3, 1.15); float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0), w = fwidth(d); float a = smoothstep(0.045 + w, 0.045, abs(d - 1.0)) * 0.8; gl_FragColor = vec4(uColor, a * uAlpha); }`, { polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }));
    this.outline.renderOrder = 3; this.group.add(this.outline);

    // The same truck, where it is going to be: a pale glass shape. Depth first, so only its outside shows.
    const holo = light(this.ghostU, 'varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      'varying vec3 vN; varying vec3 vP; uniform float uAlpha; void main(){ vec3 V = normalize(cameraPosition - vP), n = normalize(vN); float f = pow(1.0 - abs(dot(n, V)), 2.0), up = abs(n.y); gl_FragColor = vec4(mix(vec3(0.8, 0.56, 0.32), vec3(1.0, 0.84, 0.64), f + up * 0.35), (0.24 + f * 0.5 + up * 0.08) * uAlpha); }', { depthFunc: THREE.LessEqualDepth, side: THREE.DoubleSide });
    const mask = new THREE.ShaderMaterial({ vertexShader: holo.vertexShader, fragmentShader: 'varying vec3 vN; varying vec3 vP; void main(){ gl_FragColor = vec4(1.0); }', colorWrite: false, side: THREE.DoubleSide });
    for (const g of Object.values(truck)) { const a = new THREE.Mesh(g, mask), b = new THREE.Mesh(g, holo); a.renderOrder = 6; b.renderOrder = 7; this.ghost.add(a, b); }
    this.group.add(this.ghost);
  }
  update(f: FxState, s: number, nose: P2, heading: number) {
    const t = this.trunk.u; t.uFrom.value = s + 5.9; t.uAlpha.value = f.route; t.uSplit.value = f.split; t.uLate.value.copy(WARM);
    for (const [r, a, c] of [[this.two, f.route * (1 - f.swap), f.split < 1e5 ? WARM : BLUE], [this.four, f.swap * f.route, GREEN]] as const) { r.u.uFrom.value = Math.max(s + 5.9, 0); r.u.uAlpha.value = a; r.u.uColor.value.copy(c); r.mesh.visible = a > 0.01; }
    t.uColor.value.copy(BLUE); if (f.swap > 0) { t.uLate.value.lerp(GREEN, f.swap); t.uColor.value.lerp(GREEN, f.swap); }
    this.trunk.mesh.visible = f.route > 0.01 && s < this.trunkEnd;
    this.outline.position.set(nose[0] - Math.cos(heading) * 8, 0.032, nose[1] + Math.sin(heading) * 8); this.outline.rotation.set(-Math.PI / 2, 0, heading, 'XYZ'); this.outline.visible = f.ring > 0.01; this.outU.uAlpha.value = f.ring; this.outU.uColor.value.copy(BLUE).lerp(WARM, clamp(f.ghost)).lerp(GREEN, f.swap);
    this.ghost.visible = f.ghost > 0.01; this.ghostU.uAlpha.value = f.ghost;
    this.zones[0].set(WARM, f.book * (1 - f.swap), 1); this.zones[1].set(GREEN, Math.max(f.move * 0.35, f.swap) * (1 - f.near), 0);
    // The appointment itself: it slides across the yard from dock 2 to dock 4.
    const m = smooth(0, 1, f.move); this.slab.group.position.set(mix(dockX(2), dockX(4), m), 0.01, DOCK_Z - 20.4); this.slab.set(this.tone.copy(WARM).lerp(GREEN, m), f.book * (1 - f.near), 0.8);
    this.arcs.forEach((a, i) => { const k = clamp(f.talk * 3.4 - i * 0.8); a.u.uAlpha.value = Math.min(k * 3, 1) * (1 - f.near); a.u.uTo.value = a.length * smooth(0, 1, k); a.mesh.visible = k > 0.01 && f.near < 0.99; });
  }
}
