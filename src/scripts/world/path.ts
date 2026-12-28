/** Where the truck goes: along the highway, off at the exit, through the gate, past the docks, then backwards into dock 4. */
import { EXIT, LANE, bend } from './land';

export const DOCK_Z = 90, AISLE = 60, dockX = (n: number) => 1198 - 7 * (n - 1);
export type P2 = [x: number, z: number];
const R1 = 22, R2 = 18, Q = Math.PI / 2;
const A = EXIT - R1, B = A + R1 * Q, C = B + (AISLE - R2 - LANE - R1), D = C + R2 * Q;
/** Distance along the route for a point on the aisle. */
export const aisle = (x: number) => D + x - (EXIT + R2);
export function road(s: number): P2 {
  if (s < A) return [s, LANE + bend(s)];
  if (s < B) { const a = (s - A) / R1; return [A + Math.sin(a) * R1, LANE + R1 - Math.cos(a) * R1]; }
  if (s < C) return [EXIT, LANE + R1 + s - B];
  if (s < D) { const a = (s - C) / R2; return [EXIT + R2 - Math.cos(a) * R2, AISLE - R2 + Math.sin(a) * R2]; }
  return [EXIT + R2 + s - D, AISLE];
}
/** The way out of a dock, measured from the door. Driven backwards, it is the way in. */
const R3 = 14;
function berth(u: number, x: number): P2 {
  const straight = DOCK_Z - AISLE - R3;
  if (u < straight) return [x, DOCK_Z - u];
  const a = (u - straight) / R3;
  return a < Q ? [x + R3 - Math.cos(a) * R3, AISLE + R3 - Math.sin(a) * R3] : [x + R3 + u - straight - R3 * Q, AISLE];
}
const TURN_X = 1202.5, HOME = dockX(4);
export const TURN = aisle(TURN_X);
const U0 = (DOCK_Z - AISLE - R3) + R3 * Q + TURN_X - HOME - R3, IN = 11.12;
export const END = TURN + U0 - IN, GATE = B - 1.5;
/** Points on the ground for something `ahead` metres in front of the drive axle, when that axle is at s. */
export const track = (s: number, ahead: number): P2 => (s <= TURN ? road(s + ahead) : berth(U0 - (s - TURN) + ahead, HOME));
/** The planned way to a dock, as a line to draw. */
export function lineTo(n: number, from: number) {
  const x = dockX(n), r = 11, pts: P2[] = [];
  for (let k = from; k < x - r; k += 1) pts.push([k, AISLE]);
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Q; pts.push([x - r + Math.sin(a) * r, AISLE + r - Math.cos(a) * r]); }
  for (let z = AISLE + r + 1; z <= DOCK_Z - 1.2; z += 1) pts.push([x, z]);
  return pts;
}
