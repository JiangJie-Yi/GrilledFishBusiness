// (item 1431) Everyone but the owner over the door's steps and the genkan's edges: where they are in the way in's own frame (bar's doorAt), how high
// they stand there (game/world/doorGround), drawn off the genkan's edge by the till, their soft shadow on what's under them. Asked for everyone
// walking about the shop, every frame: only numbers, nothing made for it but each one's DoorStand, once.
import * as THREE from 'three'
import { shadeSize } from '@/game/staff/doorSteps'
import { type Body, FOLK_STANCE, type Hung, LEAN_KEPT, STEP_Y_RATE, WALK_LEAN, atDoorGround, doorStandY, handsUp, hungStandY, settleTo, shadeAt, tillOff } from '@/game/world/doorGround'
import { blobOf, layBlob } from '@/scene/effects/BlobShadow'
import { folkSpec } from '@/scene/people/FolkFigure'
import { ALONG, type Counter, doorOf, genkanY } from '@/shops/grill/bar'

/** how one stands there, from frame to frame */
export type DoorStand = {
  body: Body
  /** how big they're drawn (FolkFigure's folkSpec; the staff 1) */
  size: number
  /** how high they're shown (over the room's floor); none yet: put there at once */
  y: number | undefined
  /** where they were the frame before (the bar's frame); how far they were leant forward then and the one before it (radians) */
  x: number; z: number; tilt: number; tiltWas: number
  /** whether they're about the door; their place in the way in's own frame, which way they face and are leant, how far, and how much of that's sure (doorStandY's
   * `behind`) */
  door: boolean; atX: number; atZ: number; faceX: number; faceZ: number; leanX: number; leanZ: number; behind: number
  /** what hangs low on them, if anything (a guitar's bag on their back); and how they're leant at the least (the lean above's at the most) */
  hung: Hung | null; sureX: number; sureZ: number
  /** how high they were shown the frame before, and how long ago it was: for one moved again after (standMoved) */
  from: number; dt: number
  /** how far what's under their middle is under their feet; their soft shadow there, once found, and how many of the bar's units one of their group's is */
  over: number; blob: THREE.Object3D | null; unit: number
}
/** (by their group: React puts a new userData on the staff's at each redraw) */
const STANDS = new WeakMap<THREE.Object3D, DoorStand>()
export const standOf = (g: THREE.Object3D) => STANDS.get(g)
function newStand(g: THREE.Object3D, body: Body, size: number): DoorStand {
  const st: DoorStand = { body, size, y: undefined, x: 0, z: 0, tilt: 0, tiltWas: 0, door: false, atX: 0, atZ: 0, faceX: 0, faceZ: 1, leanX: 0, leanZ: 0, behind: 0, hung: null, sureX: 0, sureZ: 0, from: 0, dt: 0, over: 0, blob: null, unit: 1 }
  STANDS.set(g, st)
  return st
}
const guestStand = (g: THREE.Object3D, id: number) => STANDS.get(g) ?? newStand(g, 'guest', folkSpec(id).size)
export const staffStand = (g: THREE.Object3D) => STANDS.get(g) ?? newStand(g, 'staff', 1)

/** the way in's own frame in the bar's: where its middle is (doorOf) and which way it goes out (ALONG), found once for each set of counters */
const FRAMES = new WeakMap<Counter[], { x: number; z: number; ax: number; az: number }>()
export function frameOf(cs: Counter[]) {
  let f = FRAMES.get(cs)
  if (!f) {
    const d = doorOf(cs), a = ALONG.clone().normalize()
    f = { x: d.x, z: d.z, ax: a.x, az: a.z }
    FRAMES.set(cs, f)
  }
  return f
}
/** whether one at `p` is about the door; if so, where and how they are there set on their stand */
function atDoor(cs: Counter[], p: THREE.Vector3, yaw: number, st: DoorStand, tilt: number | undefined, tip: number) {
  const f = frameOf(cs), rx = p.x - f.x, rz = p.z - f.z
  st.atX = rx * f.az - rz * f.ax; st.atZ = rx * f.ax + rz * f.az
  if (tilt !== undefined) { st.tiltWas = st.tilt; st.tilt = tilt }
  st.door = atDoorGround(st.atX, st.atZ, st.body)
  if (!st.door) return false
  // (their figure's lean is the frame before's: leaning further, as much further again by now; going, at least a walk's, which it comes to over their first
  // steps; for their back, only what there is of it)
  const going = Math.abs(p.x - st.x) + Math.abs(p.z - st.z) > 1e-4, is = Math.max(0, st.tilt)
  const k = Math.max(going ? WALK_LEAN : 0, is, 2 * is - Math.max(0, st.tiltWas)), fx = Math.sin(yaw), fz = Math.cos(yaw)
  st.faceX = fx * f.az - fz * f.ax; st.faceZ = fx * f.ax + fz * f.az
  st.leanX = k * st.faceX - tip * f.ax; st.leanZ = k * st.faceZ + tip * f.az
  st.behind = k > 0 ? (LEAN_KEPT * is) / k : 0
  st.sureX = LEAN_KEPT * is * st.faceX - tip * f.ax; st.sureZ = LEAN_KEPT * is * st.faceZ + tip * f.az
  return true
}
/** how high one stands there, `dx`, `dz` from where they were found */
function standsAt(st: DoorStand, dx = 0, dz = 0) {
  const x = st.atX + dx, z = st.atZ + dz, h = st.hung, y = doorStandY(x, z, st.body, st.size, st.leanX, st.leanZ, st.behind)
  // (what hangs on them in nothing, leant as little as they may be or as far)
  return h ? Math.max(y, hungStandY(x, z, h, st.size, st.faceX, st.faceZ, st.leanX, st.leanZ), hungStandY(x, z, h, st.size, st.faceX, st.faceZ, st.sureX, st.sureZ)) : y
}
/** `p` moved off the genkan's edge by the till, if it's nearer it than they are round */
function offEdge(cs: Counter[], p: THREE.Vector3, st: DoorStand) {
  const dx = tillOff(st.atZ, standsAt(st), st.body, st.size, st.leanX) - st.atX
  if (!(dx > 0)) return
  const f = frameOf(cs)
  st.atX += dx
  p.x += f.az * dx; p.z -= f.ax * dx
}

/** further than this in a frame (the bar's units) nobody walks: they've been put there (first shown; in from the street, home the night before) */
const PUT = 0.8
/**
 * How high one stands at `p` (the bar's frame, over the room's floor), `dt` since the frame before, `p` first moved off the genkan's edge by the till; their
 * stand set to it. Away from the door, the floor there: `ground`, or bar's genkanY. `yaw` the way they face, `tilt` how far they're leant that way as
 * drawn (none known this frame: as it was), `tip` how far their whole group's tipped over toward the bar's +z as well
 */
export function standAt(cs: Counter[], p: THREE.Vector3, yaw: number, st: DoorStand, dt: number, tilt: number | undefined, tip = 0, ground?: (p: THREE.Vector3) => number) {
  const door = atDoor(cs, p, yaw, st, tilt, tip)
  // (put there: as high as it is there at once, not come down to it through the air)
  st.from = st.y === undefined || Math.abs(p.x - st.x) + Math.abs(p.z - st.z) > PUT ? -Infinity : st.y
  st.dt = dt; st.x = p.x; st.z = p.z
  if (door) offEdge(cs, p, st)
  st.y = settleTo(st.from, door ? standsAt(st) : ground ? ground(p) : genkanY(cs, p), dt)
  st.over = door ? st.y - shadeAt(st.atX, st.atZ) : 0
  return st.y
}
/** their soft shadow on what's under their middle, not in the air at their feet: the smaller the further under them it is. `unit`: how many of the bar's
 * units one of their group's own is */
export function shadeUnder(g: THREE.Object3D, st: DoorStand, unit = g.scale.x) {
  if (st.blob?.parent !== g) st.blob = blobOf(g)
  st.unit = unit
  if (st.blob) layBlob(st.blob, st.over / unit, shadeSize(st.over))
}
/**
 * One moved again since (the sliding door's own pass, shopFront, the last thing before a frame's drawn: into its open way, out of its leaves), `dx`, `dz` in
 * the way in's own frame: how much higher they stand there, their soft shadow under them there. As high as they were, they were in the step they'd been
 * moved to, or over it
 */
export function standMoved(g: THREE.Object3D, dx: number, dz: number) {
  const st = STANDS.get(g)
  if (!st?.door || st.y === undefined) return 0
  const was = st.y
  st.y = settleTo(st.from, standsAt(st, dx, dz), st.dt)
  st.over = st.y - shadeAt(st.atX + dx, st.atZ + dz)
  shadeUnder(g, st, st.unit)
  return st.y - was
}

/** a customer's group (in the bar's frame) down in the genkan drawn off its edge by the till: moved as far as they need */
export function offTill(cs: Counter[], g: THREE.Object3D, id: number) {
  const st = guestStand(g, id), f = FOLK_STANCE.get(id)
  st.hung = f?.hung ?? null
  if (atDoor(cs, g.position, g.rotation.y, st, f?.tilt, g.rotation.x)) offEdge(cs, g.position, st)
}
/** a customer's group put as high as they stand where it is, their soft shadow under them, their hands up over the steps. `bow`: how far a bow has them leant this
 * very frame (their figure's lean is the frame before's); `sat`: on the bench */
export function standGuest(cs: Counter[], g: THREE.Object3D, id: number, dt: number, bow = 0, sat = false) {
  const st = guestStand(g, id), f = FOLK_STANCE.get(id)
  st.hung = f?.hung ?? null
  g.position.y = standAt(cs, g.position, g.rotation.y, st, dt, sat ? 0 : Math.max(f?.tilt ?? 0, bow), g.rotation.x)
  if (f) f.up = st.door ? handsUp(st.atZ) : 0
  shadeUnder(g, st)
}
/** a customer's group `y` high whatever's under them (sat on a toilet), up to it or down no quicker than down a step */
export function seatGuest(g: THREE.Object3D, id: number, y: number, dt: number) {
  const st = guestStand(g, id), was = st.y ?? y, most = STEP_Y_RATE * dt
  g.position.y = st.y = was + Math.max(-most, Math.min(most, y - was))
  st.over = 0
  shadeUnder(g, st)
}
/** how high one of the staff stands where their group is (in the bar's frame; it's moved off the till's edge), facing `yaw`, their soft shadow under them */
export function standStaff(cs: Counter[], g: THREE.Object3D, yaw: number, dt: number, ground?: (p: THREE.Vector3) => number) {
  const st = staffStand(g), y = standAt(cs, g.position, yaw, st, dt, g.userData.tilt, 0, ground)
  shadeUnder(g, st)
  return y
}
