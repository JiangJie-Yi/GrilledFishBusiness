// (item 1462) The shop's side of everyone in it stepping aside for each other (game/guests/stepAside): what there's no room in. Along the first counter's wall, the benches, the
// cats' stand and the helmet's, the shoe cupboard, the bamboo outside (aisle's WallKeep); at the sliding door, its leaves (game/world/slideDoor); down in the genkan, its edge
// by the till (doorGround's tillOff) and the small step before the till (item 1953, payStep's payStepRoom). Asked for everyone walking, every frame: only numbers.
import { type Folk, type Going } from '@/game/guests/stepAside'
import { WALK_LEAN, tillOff } from '@/game/world/doorGround'
import { payStepRoom } from '@/game/world/payStep'
import { DOOR_R, DOOR_THROUGH, backThrough, doorComing, doorTaken, offBeside, roomBeside, roomThrough } from '@/game/world/slideDoor'
import { type Counter } from '@/shops/grill/bar'
import { WALL_PAST, type WallKeep, squeezeOf, wallClear } from '@/shops/grill/guestbar/aisle'
import { frameOf } from '@/shops/grill/guestbar/doorStand'

/** how far down the genkan is (doorGround's); how near its edge by the till one's middle comes there, `vx` of how fast they're going (`v`) toward it or off it */
const GENKAN_Y = -0.0925
const tillEdge = (z: number, vx: number, v: number) => tillOff(z, GENKAN_Y, 'guest', 1, v > 0.2 ? (WALK_LEAN * vx) / v : 0)
/** whether one's anywhere near the door (the doorway's frame), out of the genkan's step's reach or the street's */
const nearDoor = (x: number, z: number) => z > -1.4 && z < 1.4 && x > -1.4 && x < 1.1
/** how round one there's taken to be: going through it, or not */
const roundAt = (vx: number, vz: number) => (Math.abs(vz) > 0.2 && Math.abs(vz) > Math.abs(vx) ? DOOR_R.through : DOOR_R.stand)

/** how far one can step that way (sx, sz: the bar's frame, a length of one) before they'd be in the sliding door's leaves, up against the genkan's edge by the till, off the
 * small step before it or into its side; no end to it: Infinity */
export function roomAtDoor(cs: Counter[], f: Going, sx: number, sz: number) {
  const d = frameOf(cs), rx = f.x - d.x, rz = f.z - d.z, x = rx * d.az - rz * d.ax, z = rx * d.ax + rz * d.az
  if (!nearDoor(x, z)) return Infinity
  const vx = f.vx * d.az - f.vz * d.ax, vz = f.vx * d.ax + f.vz * d.az, dx = sx * d.az - sz * d.ax, dz = sx * d.ax + sz * d.az
  const room = Math.min(roomThrough(x, z, vz, dx), roomBeside(x, z, dx, dz, roundAt(vx, vz)), payStepRoom(x, z, dx, dz))
  return dx < -0.1 ? Math.min(room, Math.max(0, x - tillEdge(z, vx, f.v)) / -dx) : room
}
/** where one's to step to kept out of them */
export function offDoor(cs: Counter[], f: Folk) {
  const d = frameOf(cs), rx = f.x - d.x, rz = f.z - d.z, x = rx * d.az - rz * d.ax, z = rx * d.ax + rz * d.az
  if (!nearDoor(x, z) || (f.ax === 0 && f.az === 0)) return
  const vx = f.vx * d.az - f.vz * d.ax, vz = f.vx * d.ax + f.vz * d.az, ax = f.ax * d.az - f.az * d.ax, az = f.ax * d.ax + f.az * d.az
  const at = offBeside(x, z, x + ax + backThrough(x, z, vz, ax, az), z + az, roundAt(vx, vz)), tx = Math.max(at.x, Math.min(x, tillEdge(at.z, vx, f.v))) - x, tz = at.z - z
  // (item 1953: and as far that way as the step before the till lets them)
  const far = Math.hypot(tx, tz), k = far > 1e-6 ? Math.min(1, payStepRoom(x, z, tx / far, tz / far) / far) : 1, bx = tx * k - ax, bz = tz * k - az
  if (bx === 0 && bz === 0) return
  f.ax += d.az * bx + d.ax * bz; f.az += d.az * bz - d.ax * bx
}
/** whether one whose way has them at `p` has the sliding door's way first, for one stopped before it going `out` or coming in, who's waited so long (slideDoor's doorTaken) */
export function firstThrough(cs: Counter[], p: { x: number; z: number } | undefined, out: boolean, waited: number) {
  if (!p) return false
  const d = frameOf(cs), rx = p.x - d.x, rz = p.z - d.z
  return doorTaken(out, rx * d.az - rz * d.ax, rx * d.ax + rz * d.az, waited)
}
/** (item 1999) whether one coming in, where the crowd had them the frame before (nowhere yet: just set out from the street), is on their way up to the door or in through it: not in past the genkan's middle */
export function upToDoor(cs: Counter[], p: { x: number; z: number } | undefined) {
  if (!p) return true
  const d = frameOf(cs), rx = p.x - d.x, rz = p.z - d.z, z = rx * d.ax + rz * d.az
  return z > -0.4 && z < 3.3 && Math.abs(rx * d.az - rz * d.ax - DOOR_THROUGH.x) < 0.7
}
/** whether one of the staff who stops for no one, whose way has them at `p` going (vx, vz), is through the sliding door the other way first (slideDoor's doorComing) */
export function staffThrough(cs: Counter[], p: { x: number; z: number; vx: number; vz: number } | undefined, out: boolean) {
  if (!p) return false
  const d = frameOf(cs), rx = p.x - d.x, rz = p.z - d.z
  return doorComing(out, rx * d.az - rz * d.ax, rx * d.ax + rz * d.az, p.vx * d.ax + p.vz * d.az)
}
/** and out of what stands against the first counter's wall (item 193: stepping aside for someone, customers went 0.11 to 0.24 into a bench's seat): no nearer it than just
 * short of touching it (a body's half width (`half`) and 2 cm from its front), or than their own way has them, if that runs nearer it (to a place on the bench, and up from it)
 * (item 1494: by the shoe cupboard, all of them: their hands, head and bag (aisle's wallClear); a body's width off it, those pushed over to it put their hands into it.
 * Let up to it (stepAside's squeeze, stepping aside its way, side on to it: aisle's squeezeOf), their body, their hands drawn in) */
export function offWall(c: Counter, boxes: WallKeep['boxes'], half: number, f: Folk) {
  const dx = f.x + f.ax - c.at.x, dz = f.z + f.az - c.at.z, al = dx * c.along.x + dz * c.along.z, own = (f.x - c.at.x) * c.lay.x + (f.z - c.at.z) * c.lay.z
  const squeeze = squeezeOf(c.lay, f, f.squeeze)
  let ly = dx * c.lay.x + dz * c.lay.z
  for (const b of boxes) {
    if (al < b.a0 - half || al > b.a1 + half || own < b.front - WALL_PAST) continue
    const near = Math.min(wallClear(b, half, al, squeeze), own)
    if (ly >= near) continue
    f.ax += c.lay.x * (near - ly); f.az += c.lay.z * (near - ly)
    ly = near
  }
}
