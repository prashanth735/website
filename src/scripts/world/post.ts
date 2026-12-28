/** The camera's film: soft contact shading, a trace of bloom on lamps, tone and grain. Everything after the main picture runs at half size or less. */
import * as THREE from 'three';
import { uniforms } from './kit';

const VERT = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const target = (o: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
/** Light without an alpha channel: half the memory traffic of the usual format. */
const glow = (o: THREE.RenderTargetOptions = {}) => target({ format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type, ...o });

export class Post {
  private scene: THREE.WebGLRenderTarget; private ao = target({ format: THREE.RGFormat }); private aoSoft = target({ format: THREE.RGFormat }); private chain = Array.from({ length: 4 }, () => glow());
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private stage = new THREE.Scene(); private m: Record<string, THREE.ShaderMaterial>;
  shading = true;
  constructor(private gl: THREE.WebGLRenderer, samples: number) {
    this.scene = glow({ depthBuffer: true, samples }); this.scene.depthTexture = new THREE.DepthTexture(4, 4, THREE.FloatType); this.quad.frustumCulled = false; this.stage.add(this.quad);
    const mat = (u: Record<string, unknown>, fragmentShader: string) => new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])), vertexShader: VERT, fragmentShader: `varying vec2 vU;\n${fragmentShader}`, depthTest: false, depthWrite: false });
    const depth = 'uniform sampler2D tDepth; uniform vec4 uLens; uniform vec2 uNear; vec3 at(vec2 u){ float z = uNear.x / (texture2D(tDepth, u).r * 2.0 - 1.0 + uNear.y); return vec3((u * 2.0 - 1.0 + uLens.zw) * uLens.xy * z, -z); }';
    this.m = {
      ao: mat({ tDepth: null, uLens: new THREE.Vector4(), uNear: new THREE.Vector2(), uSize: new THREE.Vector2(), uScale: 1 }, `${depth} uniform vec2 uSize; uniform float uScale;
        void main(){ vec3 p = at(vU); float d = -p.z; if (d > 260.0) { gl_FragColor = vec4(1.0, d, 0.0, 1.0); return; }
          vec2 e = 1.0 / uSize; vec3 r = at(vU + vec2(e.x, 0.0)), l = at(vU - vec2(e.x, 0.0)), t = at(vU + vec2(0.0, e.y)), b = at(vU - vec2(0.0, e.y));
          vec3 dx = abs(r.z - p.z) < abs(l.z - p.z) ? r - p : p - l, dy = abs(t.z - p.z) < abs(b.z - p.z) ? t - p : p - b, n = normalize(cross(dx, dy));
          ivec2 c = ivec2(gl_FragCoord.xy) & 3; float turn = float((c.x * 5 + c.y * 7 + c.x * c.y * 3) & 15) / 16.0 * 6.2831, R = clamp(d * 0.035, 0.55, 3.2), sum = 0.0;
          for (int i = 0; i < 8; i++) { float k = (float(i) + 0.5) / 8.0, a = turn + float(i) * 2.399963; vec2 o = vec2(cos(a), sin(a)) * k * R * uScale / d; o.x *= uSize.y / uSize.x; vec3 v = at(vU + o) - p; float q = length(v); sum += max(dot(v / max(q, 1e-4), n) - 0.08, 0.0) * smoothstep(R * 1.6, 0.0, q); }
          gl_FragColor = vec4(pow(clamp(1.0 - sum / 8.0 * 2.5, 0.0, 1.0), 1.5), d, 0.0, 1.0); }`),
      soft: mat({ tMap: null, uSize: new THREE.Vector2() }, `uniform sampler2D tMap; uniform vec2 uSize; void main(){ vec2 c = texture2D(tMap, vU).rg; float s = 0.0, w = 0.0; for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec2 v = texture2D(tMap, vU + (vec2(x, y) + 0.5) / uSize).rg; float k = exp(-abs(v.g - c.g) * 6.0 / (0.3 + c.g * 0.05)) + 1e-4; s += v.r * k; w += k; } gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }`),
      first: mat({ tMap: null, uSize: new THREE.Vector2() }, `uniform sampler2D tMap; uniform vec2 uSize; vec3 g(vec2 o){ vec3 c = min(texture2D(tMap, vU + o / uSize).rgb, vec3(24.0)); float l = max(c.r, max(c.g, c.b)); return c * smoothstep(1.1, 2.4, l) / (1.0 + l * 0.12); } void main(){ gl_FragColor = vec4((g(vec2(1.0)) + g(vec2(-1.0)) + g(vec2(1.0, -1.0)) + g(vec2(-1.0, 1.0))) * 0.25, 1.0); }`),
      down: mat({ tMap: null, uSize: new THREE.Vector2() }, `uniform sampler2D tMap; uniform vec2 uSize; void main(){ vec2 e = 1.0 / uSize; vec3 c = texture2D(tMap, vU).rgb * 4.0; c += texture2D(tMap, vU + e).rgb + texture2D(tMap, vU - e).rgb + texture2D(tMap, vU + vec2(e.x, -e.y)).rgb + texture2D(tMap, vU + vec2(-e.x, e.y)).rgb; gl_FragColor = vec4(c / 8.0, 1.0); }`),
      up: mat({ tMap: null, uSize: new THREE.Vector2(), uK: 1 }, `uniform sampler2D tMap; uniform vec2 uSize; uniform float uK; void main(){ vec2 e = 1.0 / uSize; vec3 c = vec3(0.0); c += texture2D(tMap, vU + vec2(e.x * 2.0, 0.0)).rgb + texture2D(tMap, vU - vec2(e.x * 2.0, 0.0)).rgb + texture2D(tMap, vU + vec2(0.0, e.y * 2.0)).rgb + texture2D(tMap, vU - vec2(0.0, e.y * 2.0)).rgb; c += 2.0 * (texture2D(tMap, vU + e).rgb + texture2D(tMap, vU - e).rgb + texture2D(tMap, vU + vec2(e.x, -e.y)).rgb + texture2D(tMap, vU + vec2(-e.x, e.y)).rgb); gl_FragColor = vec4(c / 12.0 * uK, 1.0); }`),
      last: mat({ tMap: null, tAO: null, tBloom: null, uAO: 1, uTime: 0, uSize: new THREE.Vector2(), uAspect: 1 }, `uniform sampler2D tMap, tAO, tBloom; uniform float uAO, uTime, uAspect; uniform vec2 uSize;
        // Edges are smoothed here, on brightness as the eye will see it, because bright lamps survive ordinary multisampling as steps.
        vec4 tap(vec2 u){ vec3 c = texture2D(tMap, u).rgb; float l = dot(c, vec3(0.3, 0.6, 0.1)); return vec4(c, sqrt(l / (1.0 + l))); }
        vec3 smoothed(){ vec2 e = 1.0 / uSize; vec4 m = tap(vU), a = tap(vU + vec2(-e.x, e.y) * 0.75), b = tap(vU + e * 0.75), d = tap(vU - e * 0.75), f = tap(vU + vec2(e.x, -e.y) * 0.75);
          float lo = min(m.a, min(min(a.a, b.a), min(d.a, f.a))), hi = max(m.a, max(max(a.a, b.a), max(d.a, f.a))); if (hi - lo < max(0.022, hi * 0.09)) return m.rgb;
          vec2 g = vec2(-((a.a + b.a) - (d.a + f.a)), (b.a + f.a) - (a.a + d.a)); g = clamp(g / (min(abs(g.x), abs(g.y)) + max((a.a + b.a + d.a + f.a) * 0.03, 0.008)), -6.0, 6.0) * e;
          vec4 p = 0.5 * (tap(vU - g / 6.0) + tap(vU + g / 6.0)), q = p * 0.5 + 0.25 * (tap(vU - g * 0.5) + tap(vU + g * 0.5)); return (q.a < lo || q.a > hi) ? p.rgb : q.rgb; }
        void main(){ vec3 c = smoothed(); float l0 = dot(c, vec3(0.3, 0.6, 0.1)); float ao = mix(1.0, texture2D(tAO, vU).r, uAO * smoothstep(3.0, 1.0, l0)); c *= mix(vec3(0.2, 0.21, 0.23), vec3(1.0), ao);
          c += texture2D(tBloom, vU).rgb * 0.09;
          vec2 q = (vU - 0.5) * vec2(min(uAspect, 1.8) / 1.8, 1.0); c *= 1.0 - dot(q, q) * 0.34;
          // The renderer's own ACES curve and sRGB output; the grade between them only leans shadows cool and lights warm.
          #ifdef TONE_MAPPING
          c = toneMapping(c);
          #endif
          float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 1.03); c *= mix(vec3(0.97, 1.0, 1.045), vec3(1.012, 1.0, 0.982), smoothstep(0.02, 0.5, l)); c = linearToOutputTexel(vec4(c, 1.0)).rgb;
          float n = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61.7, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor = vec4(c + (n - 0.5) * 0.012, 1.0); }`),
    };
    this.m.up.blending = THREE.AdditiveBlending; this.m.up.transparent = true;
  }
  resize(w: number, h: number) {
    const s = (t: THREE.WebGLRenderTarget, k: number) => t.setSize(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k)));
    s(this.scene, 1); s(this.ao, 2); s(this.aoSoft, 2); this.chain.forEach((t, i) => s(t, 2 << i)); uniforms.uRes.value.set(w, h);
  }
  private pass(mat: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null, u: Record<string, unknown>) {
    for (const [k, v] of Object.entries(u)) mat.uniforms[k].value = v; this.quad.material = mat; this.gl.setRenderTarget(to); this.gl.render(this.stage, this.cam);
  }
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, time: number) {
    const { gl, m, chain } = this, size = (t: THREE.WebGLRenderTarget) => new THREE.Vector2(t.width, t.height);
    gl.setRenderTarget(this.scene); gl.clear(); gl.render(scene, camera); gl.autoClear = false;
    const map = this.scene.texture, tDepth = this.scene.depthTexture;
    const e = camera.projectionMatrix.elements; if (this.shading) { this.pass(m.ao, this.ao, { tDepth, uLens: new THREE.Vector4(1 / e[0], 1 / e[5], e[8], e[9]), uNear: new THREE.Vector2(e[14], e[10]), uSize: size(this.ao), uScale: camera.projectionMatrix.elements[5] * 0.5 }); this.pass(m.soft, this.aoSoft, { tMap: this.ao.texture, uSize: size(this.ao) }); }
    this.pass(m.first, chain[0], { tMap: map, uSize: size(this.scene) });
    for (let i = 1; i < chain.length; i++) this.pass(m.down, chain[i], { tMap: chain[i - 1].texture, uSize: size(chain[i - 1]) });
    for (let i = chain.length - 1; i > 0; i--) this.pass(m.up, chain[i - 1], { tMap: chain[i].texture, uSize: size(chain[i]), uK: 0.92 });
    this.pass(m.last, null, { tMap: map, tAO: this.aoSoft.texture, tBloom: chain[0].texture, uSize: size(this.scene), uAO: this.shading ? 1 : 0, uTime: time, uAspect: this.scene.width / this.scene.height }); gl.autoClear = true;
  }
  /** Prepares every pass, and the picture's own materials for this film format, without holding up the page. */
  async warm(scene: THREE.Scene, camera: THREE.Camera, shadows: THREE.Object3D) {
    const { gl } = this, g = new THREE.Group(), last = new THREE.Group(); for (const [k, x] of Object.entries(this.m)) (k === 'last' ? last : g).add(new THREE.Mesh(this.quad.geometry, x));
    const wait = () => new Promise<void>((r) => { setTimeout(r); }), jobs: Promise<unknown>[] = [], { fog, environment } = scene;
    // One object for each material, a few at a time, so the page stays responsive while shaders are written.
    const seen = new Set<THREE.Material>(), list: THREE.Object3D[] = []; scene.traverse((o) => { const x = (o as THREE.Mesh).material as THREE.Material | undefined; if (x && !seen.has(x)) { seen.add(x); list.push(o); } });
    let since = performance.now(); for (const o of list) { if (performance.now() - since > 24) { await wait(); since = performance.now(); } const kids = o.children; o.children = []; gl.setRenderTarget(this.scene); jobs.push(gl.compileAsync(o, camera, scene)); gl.setRenderTarget(null); o.children = kids; }
    await wait(); gl.setRenderTarget(this.scene);
    scene.fog = scene.environment = null; jobs.push(gl.compileAsync(shadows, camera, scene)); scene.fog = fog; scene.environment = environment;   // shadows know neither air nor sky
    jobs.push(gl.compileAsync(g, this.cam, this.stage)); gl.setRenderTarget(null); jobs.push(gl.compileAsync(last, this.cam, this.stage));   // only the last pass is toned, on its way to the screen
    await Promise.all(jobs);
  }
  dispose() { [this.scene, this.ao, this.aoSoft, ...this.chain].forEach((t) => t.dispose()); Object.values(this.m).forEach((x) => x.dispose()); }
}
