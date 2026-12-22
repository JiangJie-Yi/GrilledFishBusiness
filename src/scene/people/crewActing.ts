// What one of the staff acts out over their work, frame by frame (item 1829, the owner's 「優化現有的角色動作。目前的動作太過拘束、死板」): the motion for what
// they're at (game/staff/crewActs) played their own way (game/staff/player), bigger and crisper with the place busy, the small things they do with
// nothing on, and their head round to what their hands are at. One of these a figure, its numbers changed in place.
import * as THREE from 'three'
import { actAt, CHANNELS, stillActing, type Acting } from '@/game/staff/acting'
import { followFeet, followHands, followsNone, newFollow, type BodyFollow } from '@/game/staff/bodyFollow'
import { newRest, restStep, type BreakId, type Rest } from '@/game/staff/breaks'
import { crewGo, newCrewNow, walksNow, type CrewNow } from '@/game/staff/crewActs'
import type { CrewMotionId } from '@/game/staff/crewMotions'
import { paced } from '@/game/staff/fireActs'
import { CLEAR_OF_HEAD, HEAD_MID } from '@/game/staff/handWay'
import { atEase, newGo, newPlayer, play, type Go, type Player } from '@/game/staff/player'
import { GAME_SPEED } from '@/scene/kit/speed'
import { motionOf } from './crewMotionStore'

/** how busy the fire and the floor are (0..1; the shop's: Roasting, GuestBar3D) */
export const PLACE_BUSY = { fire: 0, floor: 0 }

export type CrewActing = {
  now: CrewNow
  player: Player
  go: Go
  rest: Rest
  /** which side of them the small thing under way's done to */
  side: number
  walking: boolean
  busy: number
  /** their head round and down to what their hands are at (radians, eased); how much of its nod is let off, their hands before their chin */
  yaw: number
  dip: number
  chin: number
  /** how much of it their right and left hands have (0..1): none of it where something else has them */
  r: number
  l: number
  /** how far their hands are kept where they'd be with nothing acted: holding something the shop draws there; and how much of the lean of their work goes
   * for them then */
  kept: number
  bent: number
  /** how far it's from the waist up only (0..1: `now.rooted`, eased) */
  low: number
  /** their body going with their hands and their feet; where they stood in the world last frame and which way they faced (NaN: not seen yet) */
  follow: BodyFollow
  px: number
  pz: number
  pyaw: number
  plain: Acting
  /** what's laid on them this frame */
  laid: Acting
}
export const newCrewActing = (who: number): CrewActing => ({
  now: newCrewNow(), player: newPlayer(who), go: newGo(), rest: newRest(3 + (who % 7)), side: 1, walking: false, busy: 0, yaw: 0, dip: 0, chin: 0, r: 1, l: 1, kept: 0, bent: 1, low: 0, follow: newFollow(who), px: NaN, pz: NaN, pyaw: NaN, plain: stillActing(), laid: stillActing(),
})

/** the small things any of them can do where they stand; and with something in their hands */
const CAN: readonly BreakId[] = ['neck', 'sweat', 'reachUp'], HOLDING: readonly BreakId[] = ['neck']
const longOf = (id: BreakId) => motionOf(id).s
/** (s) how long the trunk's part takes to go, and to come again, as what's under them has them */
const ROOTED_S = 0.25

/** their body going with their hands and their feet this frame (before crewActs, which has it over the rest), `dt` s of the game's on: where a job has their hands, in the frame they stand
 * in (null: their own), and how far out they are to it (`on`, 0..1); that frame's place in the world (`at`, its elements); how free all of them is to go with it (`feet`, 0..1; none: from the
 * waist up only); how much of it there's to be (`much`) */
export function crewFollows(k: CrewActing, a: THREE.Vector3 | null, b: THREE.Vector3 | null, on: number, at: ArrayLike<number>, feet: number, much: number, dt: number) {
  if (dt <= 0) return
  const yaw = Math.atan2(at[8], at[10]), c = Math.cos(yaw), s = Math.sin(yaw), seen = Number.isFinite(k.px), dx = seen ? (at[12] - k.px) / dt : 0, dz = seen ? (at[14] - k.pz) / dt : 0
  const round = seen ? Math.atan2(Math.sin(yaw - k.pyaw), Math.cos(yaw - k.pyaw)) / dt : 0
  k.px = at[12]; k.pz = at[14]; k.pyaw = yaw
  followHands(k.follow, a, b, on, much * (0.92 + 0.3 * k.busy), feet, dt)
  followFeet(k.follow, dx * s + dz * c, dx * c - dz * s, round, feet * much, dt)
}
/** nothing on them, and nothing to come of what was */
export const crewStill = (k: CrewActing) => atEase(k.player) && followsNone(k.follow) && Math.abs(k.yaw) < 0.01 && Math.abs(k.dip) < 0.01

/** a frame of it, `dt` s of the game's on, for how they are now (`k.now`): what to lay on them, good till the next */
export function crewActs(k: CrewActing, dt: number): Acting {
  const { go, now, laid } = k
  k.busy += (Math.max(now.cook ? PLACE_BUSY.fire : PLACE_BUSY.floor, now.hurry) - k.busy) * Math.min(1, dt * 0.7)
  k.walking = walksNow(k.walking, now.walk)
  paced(go, k.busy, GAME_SPEED.value)
  const free = crewGo(now, go, k.walking)
  const was = k.rest.id, rest = restStep(k.rest, dt, free, k.busy, now.holds ? HOLDING : CAN, longOf)
  if (rest) {
    if (!was) k.side = rest !== 'sweat' && Math.random() < 0.5 ? -1 : 1
    go.id = rest; go.t = k.rest.t / longOf(rest); go.side = k.side; go.amp = 1; go.crisp = 0
  }
  const out = play(k.player, go, go.id ? motionOf(go.id as CrewMotionId) : null, dt)
  for (const c of CHANNELS) laid[c] = out[c]
  const s = now.said, f = k.follow
  laid.turn += f.turn; laid.twist += f.twist; laid.sway += f.sway; laid.squash += f.squash; laid.nod += f.nod; laid.ht += f.ht
  k.low = Math.min(1, Math.max(0, k.low + (now.rooted ? dt : -dt) / ROOTED_S))
  if (k.low > 0) {
    const on = 1 - k.low * k.low * (3 - 2 * k.low)
    laid.up *= on; laid.nod *= on; laid.sway *= on; laid.turn *= on; laid.squash *= on
  }
  if (s?.plain) { actAt(motionOf(s.id), s.t, k.plain, s.amp ?? 1, s.free ?? 1); for (const c of CHANNELS) laid[c] += k.plain[c] }
  return laid
}

/** how far round, up and down their head goes to it at the most (radians), and how high up them their eyes are (their own frame) */
const LOOK = { yaw: 0.6, up: 0.2, down: 0.4, eyes: 0.8 }
/** the furthest back it goes out of a hand's way (radians) */
const HEAD_BACK = -0.12
/** how far down it can go, turned `yaw` round, with a hand at `h` (their body's frame as it's posed, the neck `neck` up it): no further than to touch it */
function downTo(h: THREE.Vector3, yaw: number, neck: number): number {
  const c = Math.cos(yaw), s = Math.sin(yaw), x = h.x * c - h.z * s, y = h.y - neck, z = h.x * s + h.z * c
  // (its middle, nodded: that far from the hand's)
  const { up, on } = HEAD_MID, a = up * y + on * z, b = up * z - on * y, m = Math.hypot(a, b), far = (x * x + y * y + z * z + up * up + on * on - CLEAR_OF_HEAD ** 2) / 2
  return far >= m ? Infinity : Math.max(HEAD_BACK, Math.atan2(b, a) - Math.acos(Math.max(-1, far / m)))
}
/** their head eased round to `at` (in the frame they stand in; null: nothing they look at), on top of what's laid on them, their body and chest `turned` round already; no further
 * down than their two hands leave room for (`left`, `right`: where a job has them, in that frame; null: at their sides) */
export function crewLooks(k: CrewActing, at: THREE.Vector3 | null, dt: number, neck = 0, left: THREE.Vector3 | null = null, right: THREE.Vector3 | null = null, turned = 0) {
  let yaw = 0, dip = 0
  if (at) {
    const round = Math.atan2(at.x, at.z), seen = 1 - THREE.MathUtils.smoothstep(Math.abs(round), 1.6, 2.4)
    yaw = THREE.MathUtils.clamp(round - turned, -LOOK.yaw, LOOK.yaw) * seen
    dip = THREE.MathUtils.clamp(Math.atan2(LOOK.eyes - at.y, Math.hypot(at.x, at.z)), -LOOK.up, LOOK.down) * seen
  }
  const e = Math.min(1, dt * 9)
  k.yaw += (yaw - k.yaw) * e
  k.dip += (dip - k.dip) * e
  k.laid.ht += k.yaw
  k.laid.hn += k.dip
  // (their faces went down onto what their hands were at close before them, the hands in them: over the board, at the fryer's basket)
  const most = left && right ? Math.min(downTo(left, k.laid.ht + turned, neck), downTo(right, k.laid.ht + turned, neck)) : Infinity
  k.chin += (Math.max(0, k.laid.hn - most) - k.chin) * Math.min(1, dt * 14)
  k.laid.hn -= k.chin
}
/** eased to `to`, a tenth of a second for all of it */
export const toShare = (was: number, to: number, dt: number) => was + THREE.MathUtils.clamp(to - was, -dt / 0.1, dt / 0.1)
