// (item 2022, the owner's 「當排隊的人潮有擋到送貨車輛時，車子會按喇叭。」) Those of the line outside stood in a supplier's truck's way, asked by its horn: each in their own time a look round at it, then a step or
// two in to the strip between the road and the gravel, turned to it as it goes by (a nod back to its driver), and back to where they stood (game/stock/vanHorn's). Only where they're drawn:
// their place in the line, their umbrella, what they're thinking of the shop, all as it was. Asked by GuestBar3D for each of its figures out there, after it's placed them (`giveWay`). No React.
import * as THREE from 'three'
import { backIn, heardIn, kerbOf, ROOM, STEP_PACE, stepIns } from '@/game/stock/vanHorn'
import { TRUCK } from '@/game/stock/vanRun'
import { unit } from '@/game/staff/commute'
import { keep } from '@/game/system/hotKeep'
import { GAZE } from '@/game/world/shopState'
import { turnToward } from '@/shops/grill/staff/commuteWalk'
import { DOOR } from './doorBoxes'

/** the truck on its way off before the door (guestbar/delivery, each frame of it): its horn sounded so many times, and when; its nose, its tail and its middle (the floor's frame); where its
 * driver's head is (the world's); whether it's raining, their umbrellas up; everybody out there as they're drawn; those who've made way for it, in turn. `bike`: it's the owner on his scooter
 * asking (item 2032, guestbar/marketRide), which way he goes along the road (1 as the truck does, -1 the other way); 0: the truck */
export const VAN_WAY = keep(import.meta.hot, 'VAN_WAY', {
  toots: 0, tootAt: -1e9, seen: -1e9, nose: 0, tail: 0, z: 0, cab: new THREE.Vector3(), rain: false, folk: [] as { x: number; z: number }[], n: 0, made: [] as number[], bike: 0 as 0 | 1 | -1,
})
/** the strip they step in to, from where to where: clear of whoever's at the stacks by the door, and of the ground's end */
const ENDS = [0.85, 2.62] as const
/** (an umbrella reaches out further than its holder: that much further in with it) */
const BROLLY = 0.1
const FRESH = 400, PICK_UP = 3.2, SLOW_DOWN = 1.9, NEAR = 0.012
/** over to the side of the one before them first, and in from there (the floor's units: any further over than `over`, by a place so far in): straight across they'd brush by them */
const BY = { over: 0.2, in: 0.26 } as const
/** one of them: when they stir (ms); where they're to (the floor's), once they have; how far they've stepped from where they'd stand, how fast, whether round the one before them yet (going in,
 * going back); which way they face (the bar's); when they're to go back; looked up last, and nodded */
type Side = { at: number; to: { x: number; z: number } | null; x: number; z: number; v: number; by: boolean; yaw: number; back: number; look: number; nodded: boolean }
const SIDES = keep(import.meta.hot, 'VAN_SIDES', new Map<number, Side>())
/** where each of them was the frame before (the floor's), those on their way let walk on: only one stood there steps out of it */
const WAS = new Map<number, { x: number; z: number }>()
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __vanWay: VAN_WAY, __vanSides: SIDES })
const P = new THREE.Vector3(), INV = new THREE.Matrix4()

/** whether they've been asked aside, and aren't back yet: the line doesn't move up meanwhile */
export const asideNow = (key: number) => SIDES.has(key)
/** whether anyone's to be asked of just now */
export const vanAsks = () => SIDES.size > 0 || (VAN_WAY.toots > 0 && performance.now() - VAN_WAY.seen < FRESH)
/** one of them, `g` their figure placed where they'd stand (the bar's frame): out of its way if they're in it; whether they're stepping. `key` theirs among everyone out there, `id` a customer's own */
export function giveWay(key: number, g: THREE.Object3D, dt: number, id = key): boolean {
  const W = VAN_WAY, fl = DOOR.scene?.frame, now = performance.now(), dir = W.bike || 1
  let s = SIDES.get(key)
  const on = W.toots > 0 && now - W.seen < FRESH
  if (!fl || (!s && !on)) return false
  fl.updateMatrix()
  P.copy(g.position).applyMatrix4(INV.copy(fl.matrix).invert())
  const base = g.rotation.y, bx = P.x, bz = P.z, lane = W.z - (W.rain ? BROLLY : 0), kerb = kerbOf(lane), inIt = bz > kerb && bz < W.z + TRUCK.half + ROOM.body
  if (!s) {
    if (!inIt || (bx - W.nose) * dir < -ROOM.body || bx > ENDS[1]) { WAS.delete(key); return false }
    const was = WAS.get(key), walks = !was || Math.hypot(bx - was.x, bz - was.z) > 0.2 * dt
    if (was) { was.x = bx; was.z = bz } else WAS.set(key, { x: bx, z: bz })
    if (walks) {
      if (was && now - W.tootAt < 600 && (GAZE.get(id)?.until ?? 0) <= now) GAZE.set(id, { x: W.cab.x, z: W.cab.z, from: now, until: now + 700, walk: true })
      return false
    }
    const sees = now + heardIn(unit(String(key), 'horn')) * 1000
    s = { at: sees, to: null, x: 0, z: 0, v: 0, by: false, yaw: g.rotation.y, back: Infinity, look: sees - 180, nodded: false }
    SIDES.set(key, s)
  }
  // (its tail by them, or it's gone: back in a moment; the line gone on in meanwhile, with it)
  if (s.back === Infinity && (!on || (W.tail - bx - s.x) * dir > 0.3)) s.back = now + backIn(unit(String(key), 'back')) * 1000
  if (!s.to && s.back === Infinity && now >= s.at && inIt) {
    const others = W.folk.slice(0, W.n).filter((q) => Math.hypot(q.x - bx, q.z - bz) > 0.06)
    for (const [k, q] of SIDES) if (k !== key && q.to) others.push(q.to)
    s.to = stepIns([{ k: 0, x: bx, z: bz }], others, lane, ENDS, dir).get(0) ?? null
    if (s.to && id === key && !W.bike && !W.made.includes(id)) W.made.push(id)
  }
  const home = !s.to || now >= s.back || !inIt, tx = home ? 0 : s.to!.x - bx, tz = home ? 0 : s.to!.z - bz
  // (`by`: in past that place, or not begun; back, not past it yet)
  let dx = tx - s.x, dz = tz - s.z, more = 0
  if (s.to && Math.abs(s.to.x - bx) > BY.over && bz - s.to.z > BY.in * 1.5) {
    const px = s.to.x - bx, pz = -BY.in
    if (!home && !s.by && Math.hypot(px - s.x, pz - s.z) < 0.07) s.by = true
    if (home && s.by && Math.hypot(px - s.x, pz - s.z) < 0.07) s.by = false
    if (home === s.by) { more = Math.hypot(tx - px, tz - pz); dx = px - s.x; dz = pz - s.z }
  }
  const far = Math.hypot(dx, dz) + more, leg = far - more
  s.v = Math.min(s.v + PICK_UP * dt, STEP_PACE, Math.sqrt(2 * SLOW_DOWN * far) + 0.04)
  const go = far < NEAR ? far : Math.min(leg, s.v * dt)
  if (leg > 1e-6) { s.x += (dx / leg) * go; s.z += (dz / leg) * go }
  if (far < NEAR) s.v = 0
  // (a look up at it, whichever of them; its driver by them, a nod back)
  if (now > s.look && now < s.back) {
    const by = !s.nodded && !!s.to && (W.nose - bx - s.x) * dir > 0.5
    if (by) s.nodded = true
    if (id === key) GAZE.set(id, { x: W.cab.x, z: W.cab.z, from: now, until: now + 900, nod: by, walk: true })
    s.look = now + (by ? 1000 : 700)
  }
  // (the way they step, a step or two; stood there, out to the road and it; back, the way they faced)
  const stirs = now >= s.at && (!!s.to || far > NEAR), turn = fl.rotation.y
  if (stirs) {
    const want = far > 0.16 ? Math.atan2(dx, dz) : home ? null : Math.atan2(Math.max(-0.9, Math.min(0.9, W.nose - 0.5 * dir - (bx + s.x))), 1)
    s.yaw = want === null ? turnToward(s.yaw, base, dt) : turnToward(s.yaw, want + turn, dt * 0.8)
    g.rotation.y = s.yaw
  }
  if (now >= s.back && far < NEAR && Math.abs(Math.atan2(Math.sin(base - s.yaw), Math.cos(base - s.yaw))) < 0.08) { SIDES.delete(key); return false }
  if (s.x || s.z) g.position.copy(P.set(bx + s.x, P.y, bz + s.z).applyMatrix4(fl.matrix))
  return far > NEAR
}
