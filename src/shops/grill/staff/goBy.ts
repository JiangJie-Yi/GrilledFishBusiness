// (item 1393) One of the staff on their way in or out (commuteWalk) going by the shop's people, not through them: game/staff/passBy's rule, given
// who's about just now (everyone drawn, FIGURES, but those on such a way themselves, who keep behind one another (commute's yieldTo), and the
// owner on his, who makes way himself), where there's floor (the shop's map his own ways are made on: nothing standing there) and their way as
// it lies in the world.
import * as THREE from 'three'
import { DOOR_IN, EACH, easeOff, newPassing, PASS, passStep, straightOn, type Passing } from '@/game/staff/passBy'
import { GAME_SPEED } from '@/scene/kit/speed'
import { BOSS_BED, FIGURES, FIRE_SHIFT, GRILL_COUNTERS, ROAST_OFFSET, GRILL_SCALE, inGenkan, toGrillScene } from '@/shops/grill/bar'
import { goneRound, waitedFor } from '@/shops/grill/guestbar/scooterNow'
import type { OnWay } from '@/shops/grill/guestbar/walking'

/** a way as it lies in the world: each of its points (and as plain x, z) and how far along it is (the way's own measure); its measure in metres; its
 * frame's x and z there; how the one on it is going by those about, and how fast they're stepping aside just now (the world's) */
export type Ground = { way: THREE.Vector3[]; xz: Float64Array; at: Float64Array; perM: number; xx: number; xz1: number; zx: number; zz: number; pass: Passing; vx: number; vz: number }
export function groundOf(way: THREE.Vector3[], world: (v: THREE.Vector3) => THREE.Vector3): Ground {
  const o = world(new THREE.Vector3()), x = world(new THREE.Vector3(1, 0, 0)).sub(o), z = world(new THREE.Vector3(0, 0, 1)).sub(o)
  const xz = new Float64Array(way.length * 2), at = new Float64Array(way.length), wayW = way.map((p) => world(p).clone())
  way.forEach((p, i) => { xz[i * 2] = wayW[i].x; xz[i * 2 + 1] = wayW[i].z; at[i] = i ? at[i - 1] + p.distanceTo(way[i - 1]) : 0 })
  return { way: wayW, xz, at, perM: Math.hypot(x.x, x.z), xx: x.x, xz1: x.z, zx: z.x, zz: z.z, pass: newPassing(), vx: 0, vz: 0 }
}

/** everyone about, this frame (passBy's, the world's), and how each was going (a second of the game's, smoothed) */
const ABOUT = { stamp: -1, f: 0, list: [] as number[], ids: [] as (string | undefined)[], skip: null as ((id: string) => boolean) | null }
type Going = { x: number; z: number; vx: number; vz: number; t: number; f: number }
const GOING = new Map<THREE.Object3D, Going>()
const V = new THREE.Vector3()
/** slower than this (the world's metres a second) the owner's stood, not on a way of his */
const OWNER_STOOD = 0.35
function note(_role: unknown, o: THREE.Object3D) {
  if (!o.visible || !o.parent) return
  const id = o.userData.staffId
  if (typeof id === 'string' && ABOUT.skip?.(id)) return
  o.getWorldPosition(V)
  // (one standing aside as they're drawn (roasting/hearthGuard: `aside`): put at their own place again by their own frame since, that far off it)
  const aside = o.userData.aside as { off: THREE.Vector3; drawn: THREE.Vector3; to: THREE.Vector3 | null } | undefined
  if (aside && o.position.distanceToSquared(aside.drawn) > 1e-12) V.add(aside.off)
  let g = GOING.get(o)
  if (!g) { g = { x: V.x, z: V.z, vx: 0, vz: 0, t: ABOUT.stamp, f: ABOUT.f }; GOING.set(o, g) }
  const dt = ((ABOUT.stamp - g.t) / 1000) * GAME_SPEED.value
  if (dt > 1e-4) {
    let vx = (V.x - g.x) / dt, vz = (V.z - g.z) / dt
    // (a leap, a phase begun somewhere else, or not seen for a while: no walk)
    if (vx * vx + vz * vz > 36 || g.f < ABOUT.f - 1) { vx = 0; vz = 0 }
    const a = Math.min(1, dt * 12)
    g.vx += (vx - g.vx) * a; g.vz += (vz - g.vz) * a
    g.x = V.x; g.z = V.z; g.t = ABOUT.stamp
  }
  g.f = ABOUT.f
  if (o.name === 'BossFollow' && g.vx * g.vx + g.vz * g.vz > OWNER_STOOD * OWNER_STOOD) return
  ABOUT.ids.push(id)
  // (stepping aside: stood where they're stepping to, from the next go on)
  if (aside?.to) {
    const L = ABOUT.list
    L.push(0, V.x, V.z)
    for (let k = 1; k <= PASS.goes; k++) L.push(V.x - aside.off.x + aside.to.x, V.z - aside.off.z + aside.to.z)
    return
  }
  // (on along the way they're on, round its corners; else straight on as they're going: one back from the toilet, turning in at the aisles' corner
  // where the stock keeper had stopped for them, was taken to be going straight on by, and walked through, 0.08 off (the bar's))
  if (!alongTheirs(o, g)) straightOn(g.x, g.z, g.vx, g.vz, ABOUT.list)
}
/** ... and something stood there, or as good as */
const thereToo = (x: number, z: number, vx = 0, vz = 0) => straightOn(x, z, vx, vz, ABOUT.list)
/** one of those about seen on along the way they're on (walking's onWay, this frame's or the last's) at the pace they're going; whether they're on one */
function alongTheirs(o: THREE.Object3D, g: Going) {
  const w = o.userData.onWay as OnWay | undefined, v = Math.hypot(g.vx, g.vz)
  if (!w || !o.parent || v < PASS.moving || performance.now() - w.at > 250) return false
  const m = o.parent.matrixWorld.elements, perM = Math.hypot(m[0], m[2]), n = w.path.length
  if (n < 2 || perM < 1e-6) return false
  // (the leg they're on, and how far along it)
  let i = 1, a = w.d
  while (i < n - 1 && a > w.path[i].distanceTo(w.path[i - 1])) { a -= w.path[i].distanceTo(w.path[i - 1]); i++ }
  const L = ABOUT.list, step = (v * PASS.ahead) / PASS.goes / perM
  let x = 0, z = 0, x0 = 0, z0 = 0
  L.push(1)
  for (let k = 0; k <= PASS.goes; k++) {
    let p = w.path[i - 1], q = w.path[i], len = q.distanceTo(p)
    if (k) {
      a += w.back ? -step : step
      while (a > len && i < n - 1) { a -= len; i++; p = w.path[i - 1]; q = w.path[i]; len = q.distanceTo(p) }
      while (a < 0 && i > 1) { i--; p = w.path[i - 1]; q = w.path[i]; len = q.distanceTo(p); a += len }
      a = Math.min(len, Math.max(0, a))
    }
    const f = len > 1e-6 ? a / len : 1
    x = p.x + (q.x - p.x) * f; z = p.z + (q.z - p.z) * f
    if (!k) { x0 = x; z0 = z }
    // (as far off their way as they are just now)
    L.push(g.x + (x - x0) * m[0] + (z - z0) * m[8], g.z + (x - x0) * m[2] + (z - z0) * m[10])
  }
  return true
}
/** everyone about just now but those `skip` says (the frame's own time tells whether they've been looked at this frame) */
function aboutNow(skip: (id: string) => boolean) {
  const t = typeof document !== 'undefined' && document.timeline ? Number(document.timeline.currentTime) : performance.now()
  if (t !== ABOUT.stamp) {
    ABOUT.stamp = t; ABOUT.f++; ABOUT.skip = skip; ABOUT.list.length = ABOUT.ids.length = 0
    FIGURES.forEach(note)
    // (item 2032: and the owner's scooter outside, on its stand or with him, gone round as someone stood there is)
    goneRound(thereToo)
    if ((ABOUT.f & 127) === 0) for (const [o, g] of GOING) if (g.f < ABOUT.f - 120) GOING.delete(o)
  }
  return ABOUT.list
}

/** ... but `me`, one of them himself (item 1999: carrying in what's by the front door, seen by those on their way as anyone at work is) */
const REST: number[] = []
function restNow(skip: (id: string) => boolean, me: string, too?: readonly number[]) {
  const L = aboutNow(skip), at = ABOUT.ids.indexOf(me)
  if (at < 0 && !too?.length) return L
  REST.length = 0
  for (let i = 0; i < L.length; i++) if (at < 0 || i < at * EACH || i >= (at + 1) * EACH) REST.push(L[i])
  if (too) for (let i = 0; i < too.length; i++) REST.push(too[i])
  return REST
}

/** a body turned sideways, its half (the world's) */
const HALF = 0.2
const MAP = { made: false }
/** whether the shop's floor map's made (it's made a while after the page is in: something stands on it at the first counter's middle) */
const mapMade = () => (MAP.made ||= !!BOSS_BED.frame && !!BOSS_BED.taken?.(BOSS_BED.frame.localToWorld(toGrillScene(GRILL_COUNTERS[0].at).sub(FIRE_SHIFT)), 0.1))
/** whether there's floor there for one stepping aside: the room's, nothing standing on it; or the genkan's (the map's room is without it) */
export function floorAt(x: number, z: number) {
  if (BOSS_BED.clear?.(V.set(x, 0, z), HALF)) return true
  const f = BOSS_BED.frame
  if (!f || !mapMade() || BOSS_BED.taken?.(V.set(x, 0, z), HALF)) return false
  return inGenkan(GRILL_COUNTERS, f.worldToLocal(V.set(x, f.position.y, z)).add(FIRE_SHIFT).sub(ROAST_OFFSET).divideScalar(GRILL_SCALE))
}

/** the way looked along (wayAt's) */
const ON = { g: null as Ground | null, d: 0 }, HERE = [0, 0, 1, 0]
function wayAt(s: number, out: number[]) {
  const { xz, at, perM } = ON.g!, n = at.length, d = Math.min(at[n - 1], Math.max(0, ON.d + s / perM))
  let i = 1
  while (i < n - 1 && (at[i] < d || at[i] - at[i - 1] < 1e-6)) i++
  const a = (i - 1) * 2, b = i * 2, seg = at[i] - at[i - 1], k = seg > 1e-6 ? (d - at[i - 1]) / seg : 1, ux = xz[b] - xz[a], uz = xz[b + 1] - xz[a + 1], l = Math.hypot(ux, uz) || 1
  out[0] = xz[a] + ux * k; out[1] = xz[a + 1] + uz * k; out[2] = ux / l; out[3] = uz / l
}
/**
 * A frame of it: `d` along the way, to `end` of it (the way's own measure), at `speed` (its own a second); those `skip` says (by id) left out. How
 * fast they go on (their pace's share) given back; their step aside left in the ground (offOf). `floor`: where there's room to step aside to, the shop's own
 * floor if not said (item 1977: a supplier's driver, on the pavement too); `me`: himself, if `skip` doesn't leave him out, and `too` those of them he's to go by after all (passBy's, the world's)
 */
export function goBy(g: Ground, d: number, end: number, speed: number, dt: number, skip: (id: string) => boolean, floor: (x: number, z: number) => boolean = floorAt, me?: string, too?: readonly number[]) {
  ON.g = g; ON.d = d
  // (item 2032: the owner's scooter out there in his hands, across their way: waited for till it's off, not squeezed by)
  if (g.pass.waited) { wayAt(0, HERE); g.pass.waited = waitedFor(g.pass.waited, HERE[0], HERE[1]) }
  const { x, z } = g.pass, k = passStep(g.pass, wayAt, (end - d) * g.perM, speed * g.perM, me ? restNow(skip, me, too) : aboutNow(skip), floor, dt)
  stepping(g, x, z, dt)
  return k
}
/** nobody gone by just now (in a doorway, at the door turned to the room): back onto their way */
export function goOn(g: Ground, dt: number) {
  const { x, z } = g.pass
  g.pass.k = g.pass.wantK = 1; g.pass.side = 0
  easeOff(g.pass, 0, 0, dt)
  stepping(g, x, z, dt)
}
/** how fast they've stepped aside this frame, from (x, z) off their way */
function stepping(g: Ground, x: number, z: number, dt: number) {
  g.vx = dt > 1e-4 ? (g.pass.x - x) / dt : 0
  g.vz = dt > 1e-4 ? (g.pass.z - z) / dt : 0
}
/** which way they face (a yaw, in their way's frame) going along `dir` at `speed` (its own measure a second), `k` of it just now: with a step aside,
 * where they're really off to (no slower along it than half their pace: stood waiting, a step to the side's taken without turning to it) */
export function faceBy(g: Ground, dir: THREE.Vector3, speed: number, k: number) {
  const l = Math.hypot(dir.x, dir.z)
  if (l < 1e-6) return null
  const on = (speed * Math.max(0.5, k)) / l, m2 = g.perM * g.perM
  return Math.atan2(dir.x * on + (g.vx * g.xx + g.vz * g.xz1) / m2, dir.z * on + (g.vx * g.zx + g.vz * g.zz) / m2)
}
/** those about on a way through the doorway (a way in's first leg, outside it to just in) for one outside it to come in: how far each has to go to
 * it along their way, how fast they're going, in turn (passBy's doorFree); those `skip` says (by id) left out */
const TO_DOOR: number[] = []
/** how near the doorway's middle line counts as in it (the world's), how far along a way's looked, a step at a time */
const IN_DOORWAY = 0.55, DOOR_LOOK = 7, DOOR_STEP = 0.25
const DW = { x: 0, z: 0, ux: 0, uz: 0, len: 1, skip: null as ((id: string) => boolean) | null }
export function doorGoers(g: Ground, skip: (id: string) => boolean) {
  aboutNow(skip)
  TO_DOOR.length = 0
  DW.x = g.xz[0]; DW.z = g.xz[1]; DW.len = Math.hypot(g.xz[2] - DW.x, g.xz[3] - DW.z) || 1
  DW.ux = (g.xz[2] - DW.x) / DW.len; DW.uz = (g.xz[3] - DW.z) / DW.len; DW.skip = skip
  FIGURES.forEach(toDoor)
  return TO_DOOR
}
function toDoor(_role: unknown, o: THREE.Object3D) {
  const w = o.userData.onWay as OnWay | undefined, id = o.userData.staffId
  if (!w || !o.visible || !o.parent || w.path.length < 2 || performance.now() - w.at > 250 || (typeof id === 'string' && DW.skip?.(id))) return
  const m = o.parent.matrixWorld.elements, perM = Math.hypot(m[0], m[2]), going = GOING.get(o), v = going ? Math.hypot(going.vx, going.vz) : 0
  if (perM > 1e-6) onToIt(w.path, w.d, w.back, v, m, perM)
}
/** one `d` along `path` (its frame's to the world: `m`), going at `v` (the world's): how far they've to go to it, noted with `v`; Infinity, not at it before long */
function onToIt(path: THREE.Vector3[], d: number, back: boolean, v: number, m: ArrayLike<number>, perM: number) {
  const most = Math.min(DOOR_LOOK, Math.max(v, DOOR_IN.pace) * DOOR_IN.ahead)
  let i = 1, a = d
  while (i < path.length - 1 && a > path[i].distanceTo(path[i - 1])) { a -= path[i].distanceTo(path[i - 1]); i++ }
  for (let s = 0; s <= most; s += DOOR_STEP) {
    const p = path[i - 1], q = path[i], len = q.distanceTo(p), k = len > 1e-6 ? Math.min(1, Math.max(0, a / len)) : 1
    const lx = p.x + (q.x - p.x) * k, lz = p.z + (q.z - p.z) * k, x = m[0] * lx + m[8] * lz + m[12] - DW.x, z = m[2] * lx + m[10] * lz + m[14] - DW.z
    const at = Math.min(DW.len, Math.max(0, x * DW.ux + z * DW.uz))
    if (Math.hypot(x - DW.ux * at, z - DW.uz * at) < IN_DOORWAY) { TO_DOOR.push(s, v); return s }
    // (a step on along their way; its end come to: nowhere near it)
    a += (back ? -DOOR_STEP : DOOR_STEP) / perM
    if (a > len) { if (i >= path.length - 1) return Infinity; a -= len; i++ } else if (a < 0) { if (i <= 1) return Infinity; i--; a += path[i].distanceTo(path[i - 1]) }
  }
  return Infinity
}
const WORLD = new THREE.Matrix4().elements
/** (item 1999: after doorGoers, for the same doorway) one on a way of the world's, `d` along it at `v`: how far he's to go to it; Infinity, not on his way through it */
export const alsoToDoor = (way: THREE.Vector3[], d: number, v: number) => onToIt(way, d, false, v, WORLD, 1)
/** whether (x, z) is by the way's first `first` metres, no further than `by` from it (the world's), and not off along it himself (`go`, the way he's going; null, stood there) */
export function byItsFirst(g: Ground, x: number, z: number, go: { x: number; z: number } | null, first: number, by: number) {
  const { xz, at, perM } = g
  for (let i = 1; i < at.length && at[i - 1] * perM < first; i++) {
    const a = (i - 1) * 2, b = i * 2, ux = xz[b] - xz[a], uz = xz[b + 1] - xz[a + 1], l2 = ux * ux + uz * uz
    const most = Math.min(1, (first - at[i - 1] * perM) / (Math.sqrt(l2) || 1)), k = l2 > 1e-9 ? Math.min(most, Math.max(0, ((x - xz[a]) * ux + (z - xz[a + 1]) * uz) / l2)) : 0
    if (Math.hypot(xz[a] + ux * k - x, xz[a + 1] + uz * k - z) < by) return !go || go.x * ux + go.z * uz < 0.5 * Math.sqrt(l2)
  }
  return false
}
/**
 * (item 1977) Whether anyone about (but those `skip` says) is walking along the stretch from (x0, z0) to (x1, z1) (the world's), no further than `half` to either side of it, toward
 * its start: for one about to set out along it with his arms full, no room for the two of them in it
 */
export function comingAlong(x0: number, z0: number, x1: number, z1: number, half: number, skip: (id: string) => boolean) {
  const L = aboutNow(skip), len = Math.hypot(x1 - x0, z1 - z0) || 1, ux = (x1 - x0) / len, uz = (z1 - z0) / len
  for (let i = 0; i + EACH <= L.length; i += EACH) {
    if (!L[i]) continue
    const x = L[i + 1] - x0, z = L[i + 2] - z0, s = x * ux + z * uz, end = i + EACH - 2
    if (s < 0 || s > len || Math.abs(x * uz - z * ux) > half) continue
    if ((L[end] - L[i + 1]) * ux + (L[end + 1] - L[i + 2]) * uz < -0.3) return true
  }
  return false
}
/** (item 1999) how far on before (x, z), going along (ux, uz) (all the world's), the nearest of those about is, `from` on at the least, no further than `half` to either side of that line;
 * Infinity, nobody is. Those `skip` says left out, and of those `but` says (by id). `soon` (item 2029): and nearer than `from`, that far on at the least, whoever's walking on along it too */
export function nextAhead(x: number, z: number, ux: number, uz: number, from: number, half: number, skip: (id: string) => boolean, but: (id: string) => boolean, soon = from) {
  const L = aboutNow(skip)
  let near = Infinity
  for (let i = 0; i + EACH <= L.length; i += EACH) {
    const id = ABOUT.ids[i / EACH]
    if (id !== undefined && but(id)) continue
    const dx = L[i + 1] - x, dz = L[i + 2] - z, s = dx * ux + dz * uz
    if (s <= soon || s >= near || Math.abs(dx * uz - dz * ux) >= half) continue
    const end = i + EACH - 2
    if (s > from || (L[i] && (L[end] - L[i + 1]) * ux + (L[end + 1] - L[i + 2]) * uz > 0.3)) near = s
  }
  return near
}
/** before the door, coming in (goBy's just been asked): someone in the way on from it yet, going through it or coming at them */
export const waitsOutside = (g: Ground) => g.pass.wantK < 1 || g.pass.side !== 0
/** how far off their way they are just now (the world's) */
export const offBy = (g: Ground) => Math.hypot(g.pass.x, g.pass.z)
/** a point of the way put as far off it as they've stepped aside (its own frame) */
export function offOf(g: Ground, p: THREE.Vector3) {
  const m2 = g.perM * g.perM
  p.x += (g.pass.x * g.xx + g.pass.z * g.xz1) / m2
  p.z += (g.pass.x * g.zx + g.pass.z * g.zz) / m2
  return p
}
