/** Contact shadows: the soft dark area where something heavy meets the ground. They sit under the sun's shadow maps, all in one draw call for each set. */
import * as THREE from 'three';
import { WHEELS } from './truck';

/** A pad on the ground, in metres: centre, size, strength at the centre, width of the soft edge, and 1 for round. */
export type Pad = [x: number, z: number, length: number, width: number, strength: number, soft: number, round?: number];

/** Under a truck: tractor and trailer separately, because they turn separately, then every tyre. */
export const TRACTOR_PADS: Pad[] = [[2.0, 0, 8.6, 4.7, 0.8, 1.7], ...WHEELS.filter((w) => !w.trailer).map((w): Pad => [w.x, w.z, 1.65, 1.02, 0.95, 1, 1])];
export const TRAILER_PADS: Pad[] = [[-5, 0, 14, 4.8, 0.78, 1.8], ...WHEELS.filter((w) => w.trailer).map((w): Pad => [w.x, w.z, 1.65, 1.02, 0.95, 1, 1])];
export const CAR_PADS: Pad[] = [[0, 0, 5.2, 2.6, 0.8, 0.7], ...[1.38, -1.36].flatMap((x) => [-0.8, 0.8].map((z): Pad => [x, z, 0.85, 0.5, 0.7, 1, 1]))];

const material = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  vertexShader: `attribute vec3 look; varying vec2 vP; varying vec2 vHalf; varying vec3 vLook; varying float vD;
    void main(){ vHalf = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz)) * 0.5; vP = position.xz * 2.0 * vHalf; vLook = look; vec4 p = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); vD = -p.z; gl_Position = projectionMatrix * p; }`,
  fragmentShader: `varying vec2 vP; varying vec2 vHalf; varying vec3 vLook; varying float vD;
    void main(){ vec2 e = vHalf - abs(vP), s = smoothstep(vec2(0.0), vec2(vLook.y), e); float r = 1.0 - smoothstep(0.1, 1.0, length(vP / vHalf)); float a = mix(s.x * s.y, r, vLook.z) * vLook.x * exp(-vD * 0.0016); gl_FragColor = vec4(vec3(0.012, 0.014, 0.018), a); }`,
});

export class Contacts {
  mesh: THREE.InstancedMesh; private n = 0; private look: THREE.InstancedBufferAttribute;
  constructor(size: number) {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.look = new THREE.InstancedBufferAttribute(new Float32Array(size * 3), 3); g.setAttribute('look', this.look);
    this.mesh = new THREE.InstancedMesh(g, material(), size); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
  }
  /** Start over, for pads that move. */
  reset() { this.n = 0; }
  /** Lays pads that belong to one object standing at x, z and turned by `angle`. */
  lay(pads: Pad[], x = 0, z = 0, angle = 0) {
    const c = Math.cos(angle), s = Math.sin(angle), e = this.mesh.instanceMatrix.array;
    for (const [px, pz, l, w, k, soft, round = 0] of pads) {
      if (this.n >= this.mesh.instanceMatrix.count) return; const o = this.n * 16;
      e[o] = c * l; e[o + 2] = -s * l; e[o + 5] = 1; e[o + 8] = s * w; e[o + 10] = c * w; e[o + 12] = x + c * px + s * pz; e[o + 13] = 0.018; e[o + 14] = z - s * px + c * pz; e[o + 15] = 1;
      this.look.setXYZ(this.n, k, soft, round); this.n++;
    }
  }
  send() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = this.look.needsUpdate = true; }
}
