// A customer seeing to the wall fan (item 1884, 「老闆或客人都會主動觸發」): one waiting on the bench, up off it and round before it to the pull switch between
// the two; or one on their way in along the aisle to their stool, a step aside to it as they come by. Turned to the wall, leant in, their hand up to the
// ivory bead, a tug for each speed on (a click each), a look up at it as it goes, and back to their place or on along their way. When and who:
// game/world/wallFan's duty. As guestbar/guestCat's run to a cat: their walk's time held meanwhile (GuestBar3D). Nothing's made each frame.
import * as THREE from 'three'
import { FAN_GUEST_OFF, FAN_GUEST_ON, FAN_THANKS } from '@/data/fanLines'
import type { Lang } from '@/data/i18n'
import { FAN, FAN_DUTY, guestWould, newTug, nextSpeed, pullsTo, speedFor, tugPose, whyOn, type FanJob } from '@/game/world/wallFan'
import { GAZE, OWNER_AT, SHOP, STAFF_SAY } from '@/game/world/shopState'
import { echoAfter } from '@/game/world/speechPace'
import { folkSpec } from '@/scene/people/FolkFigure'
import { FAN_CORD, TUG_D, folkDone, switchFan } from '@/shops/grill/decor/wallFan'
import { turnToward } from '@/shops/grill/staff/commuteWalk'
import { benchFree } from './benchLife'

/** where they stand at it, out from the wall (the world's), and how far they lean in to it (radians, their figure's stoop: over the benches' ends) */
const STAND = 0.92, LEAN = 0.17
/** and how far to its left of the cord (the world's): their right hand's the one that goes up to it, its arm by their face, not over it */
const ASIDE = 0.16
/** (the world's) one on their way in comes by it this near, or it's not on their way */
const BY = 0.42
/** how long one's sat on the bench before they'd get up for it (s) */
const SAT_FIRST = 5
/** how long they look up at it (ms) */
const LOOK_MS = 1600

/** their run to it: walking to it (`to`), at its cord (`pull`), back (`back`); that stage's clock (s); where they left, a corner on the way (off the bench:
 * the step before it), where they stand to it (their group's parent's frame); which way they face; how many pulls, how many clicked; what their figure's told:
 * the hand's reach (0..1) and its place (the world's), how far they lean */
export type GuestFanRun = { stage: 'to' | 'pull' | 'back'; job: FanJob; t: number; from: THREE.Vector3; via: THREE.Vector3 | null; at: THREE.Vector3; start: THREE.Vector3
  yaw: number; wall: number; pulls: number; clicks: number; k: number; hand: THREE.Vector3; lean: number; spoke: boolean }

const POSE = newTug(), V = new THREE.Vector3(), W = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0)
/** each customer's own draw for it, once a night (their id and the shop's day) */
const rollOf = (id: number) => { const x = Math.sin(id * 78.233 + SHOP.day * 37.719) * 43758.5453; return x - Math.floor(x) }
const could = (id: number) => !!FAN_DUTY.job && FAN_DUTY.job !== 'late' && FAN_DUTY.job !== 'shut' && FAN.by === null && !!FAN_CORD.mark && guestWould(rollOf(id), folkSpec(id).size)

function begin(id: number, par: THREE.Object3D, from: THREE.Vector3, via: THREE.Vector3 | null, yaw: number): GuestFanRun {
  FAN_CORD.mark!.getWorldPosition(V).addScaledVector(FAN_CORD.out, STAND).addScaledVector(W.crossVectors(FAN_CORD.out, UP), ASIDE)
  const at = par.worldToLocal(V.clone())
  par.worldToLocal(W.copy(V).sub(FAN_CORD.out))
  const wall = Math.atan2(W.x - at.x, W.z - at.z)
  at.y = from.y
  FAN.by = id
  return { stage: 'to', job: FAN_DUTY.job!, t: 0, from: from.clone(), via, at, start: from.clone(), yaw, wall, pulls: 0, clicks: 0, k: 0, hand: new THREE.Vector3(), lean: 0, spoke: false }
}
/** one waiting on the bench (`at` their place on it, `before` the step out in front of it), sat there `t` s: up for it, or null */
export function benchToFan(id: number, par: THREE.Object3D, at: THREE.Vector3, before: THREE.Vector3, yaw: number, t: number): GuestFanRun | null {
  if (t < SAT_FIRST || !could(id) || !benchFree(id)) return null
  return begin(id, par, at, before.clone(), yaw)
}
/** one on their way in, `g` drawn where they are along it: over to it as they come by, or null */
export function passToFan(id: number, g: THREE.Object3D): GuestFanRun | null {
  const par = g.parent
  if (!par || !could(id)) return null
  FAN_CORD.mark!.getWorldPosition(V).addScaledVector(FAN_CORD.out, STAND)
  g.getWorldPosition(W)
  if (Math.hypot(V.x - W.x, V.z - W.z) > BY) return null
  return begin(id, par, g.position, null, g.rotation.y)
}

/** walked along `pts` (two or three) for `d`: their place into `pos`, the way they face into the run's; true at its end */
function walked(r: GuestFanRun, a: THREE.Vector3, b: THREE.Vector3 | null, e: THREE.Vector3, d: number, pos: THREE.Vector3) {
  const l1 = b ? Math.hypot(b.x - a.x, b.z - a.z) : 0, f = b ?? a, l2 = Math.hypot(e.x - f.x, e.z - f.z)
  if (b && d < l1) { pos.lerpVectors(a, b, l1 > 1e-4 ? d / l1 : 1); if (l1 > 0.02) r.yaw = Math.atan2(b.x - a.x, b.z - a.z); return false }
  const k = l2 > 1e-4 ? Math.min(1, (d - l1) / l2) : 1
  pos.lerpVectors(f, e, k)
  if (l2 > 0.02) r.yaw = Math.atan2(e.x - f.x, e.z - f.z)
  return k >= 1
}
/** their run a frame on: `pos` put where they are, their facing in `r.yaw`; `v` their pace (their frame's units a second), `dt` the game's time. `say` puts
 * a line over them. True once they're back where they left */
export function guestFanStep(r: GuestFanRun, id: number, pos: THREE.Vector3, v: number, dt: number, lang: Lang, say: (id: number, text: string) => void): boolean {
  r.t += dt
  // (someone's seen to it, or the player's hand's been at it, or they've been taken off it: back)
  const mine = FAN.by === id
  if (r.stage === 'to') {
    if (!mine || FAN_DUTY.job !== r.job) { turnBack(r, id, pos); return false }
    if (!r.spoke) {
      r.spoke = true
      const pool = (r.job === 'on' ? FAN_GUEST_ON[whyOn(FAN.room)] : FAN_GUEST_OFF)[lang], line = pool[Math.floor(rollOf(id + 7) * pool.length) % pool.length]
      say(id, line)
      // (the owner back to them, at his place to hear it)
      if (performance.now() - OWNER_AT.hereAt < 600) window.setTimeout(() => { if (SHOP.open) STAFF_SAY.say('owner', FAN_THANKS) }, echoAfter(line) + 900)
    }
    if (walked(r, r.start, r.via, r.at, r.t * v, pos)) { r.stage = 'pull'; r.t = 0; r.pulls = pullsTo(FAN.speed, speedFor(r.job, FAN.warm)); r.clicks = 0 }
    return false
  }
  if (r.stage === 'pull') {
    const p = tugPose(r.t, r.pulls, POSE), mark = FAN_CORD.mark
    r.yaw = r.wall
    pos.copy(r.at)
    while (mine && r.clicks < p.clicks) { r.clicks++; switchFan(nextSpeed(FAN.speed)) }
    if (mine) { FAN_CORD.held = p.held; FAN_CORD.drawn = p.drawn }
    r.k = p.up
    r.lean = LEAN * p.up
    if (mark) mark.getWorldPosition(r.hand).setY(r.hand.y - p.drawn * TUG_D * FAN_CORD.k)
    // (a look up at it as it's clicked, and on as it goes)
    if (r.clicks > 0) GAZE.set(id, { x: FAN_CORD.at.x + FAN_CORD.out.x * 0.3, y: FAN_CORD.at.y, z: FAN_CORD.at.z + FAN_CORD.out.z * 0.3, until: performance.now() + LOOK_MS })
    if (p.done || !mark || !mine) { folkDone(id, r.clicks > 0); turnBack(r, id, pos) }
    return false
  }
  r.k = 0
  r.lean = 0
  return walked(r, r.start, r.via, r.from, r.t * v, pos)
}
function turnBack(r: GuestFanRun, id: number, pos: THREE.Vector3) {
  if (FAN.by === id) folkDone(id, false)
  r.stage = 'back'; r.t = 0; r.k = 0; r.lean = 0
  r.start.copy(pos)
}
/** their run dropped where it is (called to their stool, sent off, gone): nobody at it */
export function dropGuestFan(id: number) { if (FAN.by === id) folkDone(id, false) }
/** (once a frame) one gone whose run went with them: it's free again */
export function fanFrame(has: (id: number) => boolean) {
  if (typeof FAN.by === 'number' && !has(FAN.by)) folkDone(FAN.by, false)
}
/** their group turned the way they face, as the rest of the customers turn */
export const fanTurn = (g: THREE.Object3D, r: GuestFanRun, dt: number) => { g.rotation.y = turnToward(g.rotation.y, r.yaw, dt * 1.5) }
