/** What the software knows, drawn as light in the place it is about: the route, the live position, the predicted truck, the dock appointment, the messages. */
import * as THREE from 'three';
import { AIR, canvasTexture, clamp, mix, random, smooth, uniforms } from './kit';
import { DOCK_Z, dockX, lineTo, road, type P2 } from './path';

export const BLUE = new THREE.Color(0.07, 0.24, 1), WARM = new THREE.Color(1, 0.25, 0.02), GREEN = new THREE.Color(0.03, 0.62, 0.17);
const light = (extra: Record<string, THREE.IUniform>, vertexShader: string, fragmentShader: string, more: Partial<THREE.ShaderMaterialParameters> = {}) =>
  new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...uniforms, ...extra }, vertexShader, fragmentShader: `uniform float uTime;\n${fragmentShader}`, ...more });

/** A line of light along points, lying on the ground or, for messages, facing the viewer. It never gets thinner than a hairline on screen. */
class Ribbon {
  mesh: THREE.Mesh; u = { uFrom: { value: 0 }, uTo: { value: 1e6 }, uColor: { value: BLUE.clone() }, uLate: { value: WARM.clone() }, uSplit: { value: 1e6 }, uAlpha: { value: 0 }, uWide: { value: 0.46 } };
  length = 0;
  constructor(pts: THREE.Vector3[], start: number, air = false) {
    const pos: number[] = [], tan: number[] = [], info: number[] = [], idx: number[] = []; let s = start;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = b.clone().sub(a).normalize(); if (i) s += p.distanceTo(pts[i - 1]);
      for (const k of [-1, 1]) { pos.push(p.x, p.y, p.z); tan.push(t.x, t.y, t.z); info.push(s, k); } if (i) { const n = i * 2; idx.push(n - 2, n - 1, n, n - 1, n + 1, n); }
    });
    this.length = s - start; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('tan', new THREE.Float32BufferAttribute(tan, 3)); g.setAttribute('info', new THREE.Float32BufferAttribute(info, 2)); g.setIndex(idx); g.computeBoundingSphere();
    this.mesh = new THREE.Mesh(g, light(this.u, `attribute vec3 tan; attribute vec2 info; varying vec2 vI; varying float vD; uniform float uWide;
      void main(){ vI = info; vec3 toCam = cameraPosition - position; vD = length(toCam); vec3 side = normalize(cross(tan, ${air ? 'toCam' : 'vec3(0.0,1.0,0.0)'})); float w = max(uWide, vD * ${air ? '0.0026' : '0.0034'}); gl_Position = projectionMatrix * viewMatrix * vec4(position + side * info.y * w, 1.0); }`,
      `varying vec2 vI; varying float vD; uniform float uFrom, uTo, uSplit, uAlpha; uniform vec3 uColor, uLate;
      void main(){ float s = vI.x, a = abs(vI.y); if (s < uFrom || s > uTo) discard; vec3 c = mix(uColor, uLate, smoothstep(uSplit - 6.0, uSplit + 6.0, s));
        ${air ? `float run = fract((s - uTime * 26.0) / 34.0); float pulse = smoothstep(0.72, 1.0, run); float body = exp(-a * a * 9.0) * 0.55 + exp(-a * a * 3.0) * pulse * 2.6;`
          : `float k = fract((s - a * 0.5 - uTime * 7.0) / 6.0); float px = fwidth(s) / 6.0; float chev = smoothstep(0.0, 0.05 + px, k) * smoothstep(0.42 + px, 0.3, k); chev = mix(chev, 0.3, smoothstep(0.12, 0.5, px)); float body = smoothstep(1.0, 0.8, a) * (0.16 + 0.8 * chev) + smoothstep(0.14, 0.05, abs(a - 0.9)) * 0.7;`}
        float end = smoothstep(uFrom, uFrom + 5.0, s) * smoothstep(uTo, uTo - 1.5, s); gl_FragColor = vec4(c * (1.5 + 0.8 * body), clamp(body, 0.0, 1.0) * uAlpha * end * exp(-vD * 0.0007)); }`,
      { side: THREE.DoubleSide, polygonOffset: !air, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
    this.mesh.renderOrder = 3; this.mesh.frustumCulled = false;
  }
}

/** A dock's floor space as a frame of light, with a low glow standing on its edges. */
class Zone {
  group = new THREE.Group(); u = { uColor: { value: BLUE.clone() }, uAlpha: { value: 0 }, uFill: { value: 0 } };
  constructor(w: number, d: number) {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), light({ ...this.u, uSize: { value: new THREE.Vector2(w, d) } }, 'varying vec2 vQ; uniform vec2 uSize; void main(){ vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      `varying vec2 vQ; uniform vec2 uSize; uniform vec3 uColor; uniform float uAlpha, uFill; void main(){ vec2 e = uSize * 0.5 - abs(vQ); float m = min(e.x, e.y), px = fwidth(m); float edge = smoothstep(0.17 + px, 0.13, m) + 0.35 * exp(-m * 2.2); float hatch = smoothstep(0.42, 0.5, abs(fract((vQ.x + vQ.y) * 0.8 - uTime * 0.25) - 0.5) + 0.03) * 0.3; gl_FragColor = vec4(uColor * 1.9, (edge * 0.9 + (hatch + 0.12) * uFill) * uAlpha); }`, { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.03; floor.renderOrder = 3; this.group.add(floor);
    const curtain = light(this.u, 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', 'varying vec2 vU; uniform vec3 uColor; uniform float uAlpha; void main(){ float a = pow(clamp(1.0 - vU.y, 0.0, 1.0), 2.6) * 0.42; gl_FragColor = vec4(uColor * 1.5, a * uAlpha); }', { side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    for (const [x, z, l, r] of [[-w / 2, 0, d, Math.PI / 2], [w / 2, 0, d, Math.PI / 2], [0, -d / 2, w, 0]] as const) { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, 1.5), curtain); m.position.set(x, 0.75, z); m.rotation.y = r; m.renderOrder = 4; this.group.add(m); }
  }
  set(color: THREE.Color, alpha: number, fill = 0) { this.u.uColor.value.copy(color); this.u.uAlpha.value = alpha; this.u.uFill.value = fill; this.group.visible = alpha > 0.004; }
}

export const soft = () => canvasTexture(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
export const contactMaterial = () => new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false, opacity: 0.72, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, alphaMap: canvasTexture(256, 64, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 256, 64); c.filter = 'blur(6px)'; c.fillStyle = '#fff'; c.fillRect(13, 14, 230, 36); }, false) });

export interface FxState { route: number; split: number; ring: number; ghost: number; book: number; move: number; swap: number; talk: number; near: number }
export class Fx {
  group = new THREE.Group(); trunk: Ribbon; two: Ribbon; four: Ribbon; zones = [new Zone(3.5, 16.4), new Zone(3.5, 16.4)]; slab = new Zone(3.5, 7); arcs: Ribbon[]; rings: THREE.Mesh; ghost = new THREE.Group();
  beam: THREE.Mesh; blob: THREE.Mesh; private ghostU = { uAlpha: { value: 0 } }; private ringU = { uAlpha: { value: 0 }, uColor: { value: BLUE.clone() } };
  private spray: THREE.Points; private drops: { life: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; size: number }[] = []; private steam: THREE.Points; readonly trunkEnd: number;
  constructor(truck: Record<string, THREE.BufferGeometry>, trunkEnd: number, splitX: number) {
    this.trunkEnd = trunkEnd; const up = (p: P2, y = 0.045) => new THREE.Vector3(p[0], y, p[1]), pts: THREE.Vector3[] = [];
    for (let s = 240; s < trunkEnd; s += s < 900 ? 4 : 1) pts.push(up(road(s))); pts.push(up(road(trunkEnd)));
    this.trunk = new Ribbon(pts, 240); this.two = new Ribbon(lineTo(2, splitX).map((p) => up(p, 0.05)), trunkEnd); this.four = new Ribbon(lineTo(4, splitX).map((p) => up(p, 0.055)), trunkEnd);
    const arc = (a: number[], b: number[], h: number) => new Ribbon(new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3((a[0] + b[0]) / 2, Math.max(a[1], b[1]) + h, (a[2] + b[2]) / 2), new THREE.Vector3(...b)).getPoints(60), 0, true);
    const from = [dockX(4), 7.2, DOCK_Z - 0.6]; this.arcs = [arc(from, [1100, 4.05, 31], 17), arc(from, [1227, 15.4, 90], 9), arc(from, [1035, 95, 520], 60)]; this.arcs.forEach((a) => { a.u.uColor.value.copy(GREEN); a.u.uWide.value = 0.14; });
    this.group.add(this.trunk.mesh, this.two.mesh, this.four.mesh, ...this.arcs.map((a) => a.mesh));
    [2, 4].forEach((n, i) => { this.zones[i].group.position.set(dockX(n), 0, DOCK_Z - 8.6); this.group.add(this.zones[i].group); }); this.group.add(this.slab.group);

    this.rings = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), light(this.ringU, 'varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      `varying vec2 vQ; uniform float uAlpha; uniform vec3 uColor; void main(){ vec2 q = abs(vQ) - vec2(6.6, 0.0); float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0), w = fwidth(d); float a = 0.0;
        for (int i = 0; i < 3; i++) { float k = fract(uTime * 0.3 + float(i) / 3.0), r = 1.9 + k * 3.6; a += smoothstep(0.1 + w, 0.03, abs(d - r)) * pow(1.0 - k, 1.6) + exp(-abs(d - r) * 1.6) * 0.12 * (1.0 - k); }
        a += smoothstep(0.09 + w, 0.04, abs(d - 2.0)) * 0.9; gl_FragColor = vec4(uColor * 2.0, a * uAlpha); }`, { polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }));
    this.rings.rotation.x = -Math.PI / 2; this.rings.renderOrder = 3; this.group.add(this.rings);

    // The same truck, where it is going to be: a shape made of light. Depth first, so only its outside shows.
    const holo = light(this.ghostU, 'varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      `varying vec3 vN; varying vec3 vP; uniform float uAlpha; void main(){ vec3 V = normalize(cameraPosition - vP); float f = pow(1.0 - abs(dot(normalize(vN), V)), 1.7); float line = smoothstep(0.35, 0.5, abs(fract(vP.y * 5.0 - uTime * 0.35) - 0.5)); float sweep = exp(-pow(fract(uTime * 0.22 + vP.x * 0.03) - 0.5, 2.0) * 160.0); gl_FragColor = vec4(mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.72, 0.4), f) * (1.0 + sweep), (0.13 + f * 0.75 + line * 0.13 + sweep * 0.3) * uAlpha); }`, { depthFunc: THREE.LessEqualDepth, side: THREE.DoubleSide });
    const mask = new THREE.ShaderMaterial({ vertexShader: holo.vertexShader, fragmentShader: 'varying vec3 vN; varying vec3 vP; void main(){ gl_FragColor = vec4(1.0); }', colorWrite: false, side: THREE.DoubleSide });
    for (const g of Object.values(truck)) { const a = new THREE.Mesh(g, mask), b = new THREE.Mesh(g, holo); a.renderOrder = 6; b.renderOrder = 7; this.ghost.add(a, b); }
    this.group.add(this.ghost);

    // Headlamps on the wet road.
    this.beam = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), light({ uK: { value: 1 } }, 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', 'varying vec2 vU; uniform float uK; void main(){ float x = vU.x, w = mix(0.12, 0.44, x), y = vU.y - 0.5; float a = 0.0; for (int i = 0; i < 2; i++) { float d = (y - (i == 0 ? -0.095 : 0.095)) / w; a += exp(-d * d * 5.0); } a *= smoothstep(0.0, 0.12, x) * pow(clamp(1.0 - x, 0.0, 1.0), 1.8); gl_FragColor = vec4(vec3(1.0, 0.92, 0.72) * 0.17 * uK, a * 0.55); }', { blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.beam.rotation.order = 'YXZ'; this.beam.rotation.x = -Math.PI / 2; this.beam.renderOrder = 2; this.group.add(this.beam);

    // Spray from the wheels, and steam from the stack.
    const cloud = (n: number) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('look', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      const m = new THREE.Points(g, light({ uMap: { value: map }, uScale: { value: 1 } }, 'attribute vec2 look; varying float vA; varying vec3 vP; uniform vec2 uRes; void main(){ vA = look.y; vP = position; vec4 p = viewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_PointSize = min(look.x * projectionMatrix[1][1] * uRes.y * 0.5 / -p.z, 420.0); vA *= smoothstep(1.5, 6.0, -p.z); }',
        `varying float vA; varying vec3 vP; uniform sampler2D uMap; ${AIR} void main(){ float a = texture2D(uMap, gl_PointCoord).a; vec3 d = normalize(vP - cameraPosition); gl_FragColor = vec4(airColor(d) * 1.25 + vec3(0.05), a * a * vA); }`)); m.frustumCulled = false; m.renderOrder = 8; this.group.add(m); return m;
    }; const map = soft();
    this.spray = cloud(110); this.steam = cloud(46); const r = random(8); this.drops = Array.from({ length: 110 }, () => ({ life: r(), x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, size: 1 }));
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(18.4, 4), contactMaterial()); this.blob.rotation.order = 'YXZ'; this.blob.rotation.x = -Math.PI / 2; this.blob.renderOrder = 1; this.group.add(this.blob);
  }
  update(f: FxState, s: number, nose: P2, heading: number, trailer: THREE.Object3D, speed: number, time: number, dt: number) {
    const t = this.trunk.u; t.uFrom.value = s + 5.6; t.uAlpha.value = f.route; t.uSplit.value = f.split; t.uLate.value.copy(WARM);
    for (const [r, a, c] of [[this.two, f.route * (1 - f.swap), f.split < 1e5 ? WARM : BLUE], [this.four, f.swap * f.route, GREEN]] as const) { r.u.uFrom.value = Math.max(s + 5.6, 0); r.u.uAlpha.value = a; r.u.uColor.value.copy(c); r.mesh.visible = a > 0.01; }
    if (f.swap > 0) { t.uLate.value.copy(WARM).lerp(GREEN, f.swap); t.uColor.value.copy(BLUE).lerp(GREEN, f.swap); } else t.uColor.value.copy(BLUE);
    this.trunk.mesh.visible = f.route > 0.01 && s < this.trunkEnd;
    this.rings.position.set(nose[0] - Math.cos(heading) * 8, 0.04, nose[1] + Math.sin(heading) * 8); this.rings.rotation.set(-Math.PI / 2, 0, heading, 'XYZ'); this.rings.visible = f.ring > 0.01; this.ringU.uAlpha.value = f.ring; this.ringU.uColor.value.copy(BLUE).lerp(WARM, clamp(f.ghost)).lerp(GREEN, f.swap);
    this.ghost.visible = f.ghost > 0.01; this.ghostU.uAlpha.value = f.ghost;
    const pulse = 0.82 + 0.18 * Math.sin(time * 3.2); this.zones[0].set(WARM, f.book * (1 - f.swap) * pulse, 1); this.zones[1].set(GREEN, Math.max(f.move * 0.35, f.swap) * (1 - f.near), f.swap);
    // The appointment itself: it lifts off dock 2 and settles on dock 4.
    const m = smooth(0, 1, f.move), x = mix(dockX(2), dockX(4), m); this.slab.group.position.set(x, 0.05 + Math.sin(m * Math.PI) * 6.5, DOCK_Z - 20.5); this.slab.set(WARM.clone().lerp(GREEN, m), f.book * (1 - f.near), 1.6);
    this.arcs.forEach((a, i) => { const k = clamp(f.talk * 3.4 - i * 0.8); a.u.uAlpha.value = Math.min(k * 3, 1) * (1 - f.near); a.u.uTo.value = a.length * smooth(0, 1, k); a.mesh.visible = k > 0.01 && f.near < 0.99; });
    this.beam.position.set(nose[0] + Math.cos(heading) * 13.2, 0.03, nose[1] - Math.sin(heading) * 13.2); this.beam.rotation.set(-Math.PI / 2, 0, heading, 'XYZ');
    this.blob.position.set(trailer.position.x, 0.022, trailer.position.z); this.blob.position.x += -Math.cos(trailer.rotation.y) * 2.95; this.blob.position.z += Math.sin(trailer.rotation.y) * 2.95; this.blob.rotation.set(-Math.PI / 2, 0, trailer.rotation.y, 'XYZ');

    const go = s < 1070 ? clamp((Math.abs(speed) - 7) / 12) : 0, c = Math.cos(trailer.rotation.y), n = Math.sin(trailer.rotation.y), P = this.spray.geometry.attributes.position as THREE.BufferAttribute, L = this.spray.geometry.attributes.look as THREE.BufferAttribute;
    this.drops.forEach((d, i) => {
      d.life += dt * (0.62 + (i % 5) * 0.07);
      if (d.life >= 1) { if (go < 0.02) { d.life = 1; L.setXY(i, 0, 0); return; } d.life = Math.random() * 0.05; const ax = [-7.4, -8.7, -10.2, -10.9][i % 4], z = (i % 2 ? 1 : -1) * (0.95 + Math.random() * 0.35); d.x = trailer.position.x + c * ax + n * z; d.z = trailer.position.z - n * ax + c * z; d.y = 0.2; d.vx = speed * 0.42 * c; d.vz = -speed * 0.42 * n + (i % 2 ? 0.8 : -0.8); d.vy = 0.7 + Math.random() * 0.9; d.size = 0.9 + Math.random() * 1.1; }
      const drag = Math.exp(-dt * 2.4); d.vx *= drag; d.vz *= drag; d.vy *= drag; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; P.setXYZ(i, d.x, d.y, d.z); L.setXY(i, d.size * (0.7 + d.life * 3.2), 0.2 * go * Math.sin(Math.min(1, d.life * 1.02) * Math.PI) * (1 - d.life * 0.5));
    }); P.needsUpdate = L.needsUpdate = true;
    const Q = this.steam.geometry.attributes.position as THREE.BufferAttribute, K = this.steam.geometry.attributes.look as THREE.BufferAttribute;
    for (let i = 0; i < Q.count; i++) { const k = (time * 0.034 + i / Q.count) % 1, w = Math.sin(i * 12.99) * 0.5; Q.setXYZ(i, 1101 + k * 34 + w * k * 14, 31 + Math.pow(k, 0.7) * 27 + Math.sin(i * 7.7) * k * 5, 104 + k * 10 + Math.cos(i * 3.3) * k * 9); K.setXY(i, 2.6 + k * 17, 0.34 * Math.pow(1 - k, 1.5) * Math.min(1, k * 14)); } Q.needsUpdate = K.needsUpdate = true;
  }
  /** Keeps the spray with the truck when the endless road starts over. */
  shift(dx: number) { this.drops.forEach((d) => { d.x += dx; }); }
}
