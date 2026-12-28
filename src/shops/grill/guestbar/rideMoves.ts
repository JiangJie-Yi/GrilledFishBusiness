// (item 2032, the owner's 「老闆騎車出門與回來」) What he does at his scooter, moment by moment, from his standing by it to his gone down the road, and from the road's end to its box shut again
// with the fish in his arms: where it and he are, how each is held, where his hands are, what's on his head. guestbar/marketRide walks him to it and from it, and says who's in his way; the order
// of it all, how long each step takes and every way it goes are game/stock/scooterRide's. Nothing of the shop's asked for here (`env` has it), so it can be run through without a picture.
//
// Everything's in the room floor's frame and units (scooterRide's); his own lengths as he's drawn: 0.905 tall, his face to his front. Stood on its street side he faces it across: his left hand's
// toward its bars, his right toward its hind end. His arms are short: he steps in to a thing or tosses it, they don't grow. Whoever's looking on (the shop's overview) is behind him and to his
// left: what he carries off it he has on that side.
import * as THREE from 'three'
import {
  AT_BOX, AT_HELMET, BESIDE, BIKE, CATCHES, DOFF, HOLDS, KICKS, LEANT, LEAP, RIDE, SAT, TAKES, TOSS, WAITS, follow, heave, jolt, leanOf, lengthOf, nextOf, newPose, nodOf, onAfter, onBike, rollTo, steerOf,
  thrown, wheelUp, type Pose, type RideStep, type Roll, type Ways,
} from '@/game/stock/scooterRide'
import { smooth } from '@/game/stock/vanRun'
import { apart, BARS_PARKED, hold, homeOf, newStance, PARKED, putBack, shows, type Scooter, type ScooterPart, type Stance } from './scooterModel'

/** what's heard of it, where it is */
export type RideSound = 'strap' | 'toss' | 'pok' | 'upright' | 'stand' | 'bump' | 'hop' | 'key' | 'kick' | 'catch' | 'off' | 'heave' | 'open' | 'shut' | 'crate' | 'hair'
export type RideEnv = {
  /** the room floor's frame, and the scooter's stand in it (guestbar/scooter's); his figure, the frame it's moved in, and how big it's drawn (his own lengths over it: the figure's) */
  floor: THREE.Object3D; stand: THREE.Object3D; o: THREE.Object3D; par: THREE.Object3D; size: number
  /** his head's bone (where it rests, where it nods from: Boss's `nod`), once he's drawn */
  head: THREE.Object3D | null
  /** how high the ground is at a place, and how high his round bottom has him stand there */
  top: (x: number, z: number) => number; stands: (x: number, z: number) => number
  /** how far on it may go along the way it's on for whoever's in it (Infinity: all of it); whether the road's not his just now (a van on the move) */
  clear: (m: Moves, way: 'ride' | 'home', near?: number) => number; busy: (m: Moves) => boolean
  /** whether someone's walking by just where he's about to wheel it out to */
  passing: (m: Moves) => boolean
  hear: (what: RideSound, at: THREE.Vector3, k?: number) => void
  /** a puff at its silencer, that big */
  smoke: (at: THREE.Vector3, yaw: number, size: number) => void
}

/** a place his hand's at: in the frame of the scooter as it leans, of its bars, its lid, the helmet, the box of fish, or his own (x to the left, y up, z ahead) */
export type Grip = { on: 'bike' | 'bars' | 'lid' | 'helmet' | 'crate' | 'him'; x: number; y: number; z: number }
const grip = (on: Grip['on'], x: number, y: number, z: number): Grip => ({ on, x, y, z })
const held = (h: { along: number; left: number; up: number }, on: Grip['on'] = 'bike') => grip(on, h.left, h.up, h.along)
/** its near grip and its far one (and the near one as he's stood beside it: by its end, from under), the seat's near edge, its lock; its box's lid by its fore corner on his side, and by that side */
const BAR_L = held(HOLDS.grip, 'bars'), BESIDE_L = grip('bars', HOLDS.grip.left + 0.025, HOLDS.grip.up - 0.02, HOLDS.grip.along), BAR_R = grip('bars', -HOLDS.grip.left, HOLDS.grip.up, HOLDS.grip.along), SEAT = held(HOLDS.seat), LOCK = held(HOLDS.key, 'bars')
const LID_L = held(HOLDS.lid, 'lid'), LID_R = held(HOLDS.shut, 'lid')
/** the helmet's rim nearest him as it sits on the box, by each hand (worked out as he comes to it: `TO` up before him till then); his own (his arms go up as far as his cheeks): both hands thrown up after it, at his ears
 * pulling it down on him, at his chin, up at his band, at the back of his neck; his right hand out to his side as he hops with his left arm full (nothing bought: both), and on its way round to the box after it */
const RIM_L = grip('helmet', 0, 0, 0), RIM_R = grip('helmet', 0, 0, 0), TO_L = grip('him', 0.16, 0.5, 0.24), TO_R = grip('him', -0.16, 0.5, 0.24)
const UP_L = grip('him', 0.24, 0.565, 0.16), UP_R = grip('him', -0.24, 0.565, 0.16), PAT_L = grip('him', 0.255, 0.62, 0.03), PAT_R = grip('him', -0.255, 0.62, 0.03)
const CHIN_L = grip('him', 0.052, 0.468, 0.222), CHIN_R = grip('him', -0.052, 0.468, 0.222)
const BAND_L = grip('him', 0.255, 0.62, 0), BAND_R = grip('him', -0.255, 0.62, 0), KNOT_L = grip('him', 0.215, 0.575, -0.11), KNOT_R = grip('him', -0.215, 0.575, -0.11), OUT_R = grip('him', -0.38, 0.47, 0.06), NEAR_R = grip('him', -0.25, 0.5, 0.2), OUT_L = grip('him', 0.38, 0.47, 0.06), NEAR_L = grip('him', 0.25, 0.5, 0.2)
/** the box of fish by the top of its near end as he reaches in for it, by its sides as it's up; by its two ends in his arms, his right under it, his left at something else; by its far side, on his hip */
const TOP_L = grip('crate', 0.115, 0.13, 0.055), TOP_R = grip('crate', 0.115, 0.13, -0.055), BOX_L = grip('crate', 0.125, 0.05, 0.1), BOX_R = grip('crate', 0.125, 0.05, -0.1)
const END_L = grip('crate', 0.152, 0.052, 0.01), END_R = grip('crate', -0.152, 0.052, 0.01), HUG_R = grip('crate', -0.085, -0.012, -0.01), HIP_L = grip('crate', -0.03, 0.02, 0.1)
export const CRATE_GRIPS = { left: END_L, right: END_R, under: HUG_R, hip: HIP_L } as const
/** either hand hung at his side */
export const AT_SIDE = { left: grip('him', 0.26, 0.22, 0.02), right: grip('him', -0.26, 0.22, 0.02) } as const
/** his headcloth down over his head, and tied behind it, by each hand */
export const CLOTH_GRIPS = { down: [BAND_L, BAND_R], tie: [KNOT_L, KNOT_R] } as const

/** him, this frame: where he stands (`up` how high his round bottom is, `air` off that in a hop or on his toes), which way he faces; leant forward, his head bowed and turned to his left (radians), pressed down (+) or stretched up (-); on
 * the seat, held as it is */
export type Him = { x: number; z: number; up: number; air: number; yaw: number; lean: number; bow: number; look: number; press: number; sat: boolean }
type HandAt = { grip: Grip | null; k: number; from: THREE.Vector3; at: THREE.Vector3 }
export type Moves = {
  step: RideStep; t: number; ways: Ways; bike: Scooter
  /** the scooter: where, how far along its way and how fast, how it's held, its rear wheel lifted; its engine on, how it's revving (1 ticking over) */
  at: Pose; roll: Roll; q: Stance; rear: number; engine: boolean; revs: number
  him: Him; l: Grip | null; r: Grip | null; hands: readonly [HandAt, HandAt]
  /** the helmet: over its box, in the air, on his head; what's on his head besides: his headband, his own hair, as tall as it's pressed */
  hat: 'box' | 'air' | 'head'; band: number; hair: number; bandUp: number
  /** the box of fish: in its box behind the seat, in his arms */
  crate: 'none' | 'box' | 'arms'
  /** he comes home with nothing bought */
  bare: boolean
  waited: number; done: Set<string>; p0: THREE.Vector3; q0: THREE.Quaternion; p1: THREE.Vector3; q1: THREE.Quaternion
}

const V = new THREE.Vector3(), W = new THREE.Vector3(), C0 = new THREE.Vector3(), C1 = new THREE.Vector3(), UPWARD = new THREE.Vector3(0, 1, 0), ACROSS = new THREE.Vector3()
const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4()
const newHand = (): HandAt => ({ grip: null, k: 1, from: new THREE.Vector3(), at: new THREE.Vector3() })

/** eased from 0 at `a` to 1 at `b`; up from `a` to `b`, held, and down from `c` to `d`; a knock from `at` on, dying away in about `s` */
const seg = (t: number, a: number, b: number) => smooth((t - a) / (b - a))
export const hump = (t: number, a: number, b: number, c: number, d: number) => seg(t, a, b) * (1 - seg(t, c, d))
export const knock = (t: number, at: number, hz: number, s: number) => (t < at ? 0 : (1 - Math.exp((at - t) * 40)) * Math.exp((-3 * (t - at)) / s) * Math.cos(2 * Math.PI * hz * (t - at)))
const mix = (a: number, b: number, k: number) => a + (b - a) * k
/** how high in a jump off the ground at `a` and down again at `b`, `high` at the top of it */
export const leap = (t: number, a: number, b: number, high: number) => { const u = (t - a) / (b - a); return u <= 0 || u >= 1 ? 0 : 4 * high * u * (1 - u) }
/** the short way round, `k` of it */
const round = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
/** turned toward `to` a frame, no faster than anyone in the shop turns (staff/commuteWalk's turnEase) */
const turnOn = (cur: number, to: number, dt: number, rate = 11) => { const d = Math.atan2(Math.sin(to - cur), Math.cos(to - cur)), most = 6 * dt; return cur + Math.max(-most, Math.min(most, d * (1 - Math.exp(-dt * rate)))) }

/** facing it from its street side; a little toward the way it goes as he wheels it */
const FACE = -Math.PI / 2, WHEELING = 0.3
/** how much of a hop it is up onto the seat, and down off it; how long a hand takes from one place to the next (s) */
const HOP = 0.13, HAND_S = 0.17
/** the helmet's middle, about which it turns in the air; tipped so far toward him as it's lifted off the box; its rim on his head, over where he stands */
const HAT_MID = new THREE.Vector3(0, 0.05, 0), TIPPED = 0.2, HAT_UP = 0.805
/** the box of fish in his arms: its foot so high, its middle so far before him; or on his hip, under his left arm, its long side the way he faces: as far round to his left (radians) */
export const IN_ARMS = { up: 0.335, ahead: 0.315, hip: 1.25 } as const
/** kicked: his foot up over the lever and down with it */
const KICK_S = 0.4

export function newMoves(bike: Scooter, ways: Ways): Moves {
  return {
    step: 'helmet', t: 0, ways, bike, at: newPose(ways.stand), roll: { s: 0, v: 0, a: 0 }, q: newStance(), rear: 0, engine: false, revs: 0,
    him: { x: 0, z: 0, up: 0, air: 0, yaw: 0, lean: 0, bow: 0, look: 0, press: 0, sat: false }, l: null, r: null, hands: [newHand(), newHand()],
    hat: 'box', band: 1, hair: 0, bandUp: 0, crate: 'none', bare: false, waited: 0, done: new Set(),
    p0: new THREE.Vector3(), q0: new THREE.Quaternion(), p1: new THREE.Vector3(), q1: new THREE.Quaternion(),
  }
}
/** at the moment `at` of a step, once */
function once(m: Moves, key: string, at = 0) {
  if (m.t < at || m.done.has(key)) return false
  m.done.add(key)
  return true
}
/** on to the next thing he does */
export function goOn(m: Moves, step: RideStep) { m.step = step; m.t = m.waited = 0; m.roll.s = m.roll.v = m.roll.a = 0; m.done.clear() }

/** he's stood by it, `along` it and to its `left` */
function by(m: Moves, along: number, left: number) { const [x, z] = onBike(m.at, along, left); m.him.x = x; m.him.z = z }
/** a part's place in the world, for its sound */
const placeOf = (m: Moves, key: ScooterPart) => m.bike.part[key].getWorldPosition(new THREE.Vector3())

// ---- the helmet
/** where the helmet sits over its box (the floor's frame), as the scooter's held now */
function sitsAt(m: Moves, env: RideEnv, p: THREE.Vector3, q: THREE.Quaternion) {
  const h = homeOf(m.bike, 'helmet')
  h.on.updateWorldMatrix(true, false); env.floor.updateWorldMatrix(true, false)
  M.compose(h.at, h.turn, V.set(1, 1, 1)).premultiply(h.on.matrixWorld).premultiply(M2.copy(env.floor.matrixWorld).invert())
  M.decompose(p, q, V)
}
const M2 = new THREE.Matrix4()
/** the two places on its rim his hands take, stood as he is before it there */
function rims(m: Moves, env: RideEnv) {
  sitsAt(m, env, C0, Q)
  const { yaw } = m.him, inv = Q.invert()
  for (const [g, s] of [[RIM_L, 0.105], [RIM_R, -0.105]] as const) {
    // (across him by `s`, and the rim's as much nearer him as it's round there)
    const near = Math.sqrt(0.212 * 0.212 - s * s)
    W.set(Math.cos(yaw) * s - Math.sin(yaw) * near, 0.012, -Math.sin(yaw) * s - Math.cos(yaw) * near).applyQuaternion(inv)
    g.x = W.x; g.y = W.y; g.z = W.z
  }
}
/** loose, held or flying: a part of its own in the floor's frame, where it was */
function loose(m: Moves, env: RideEnv, key: ScooterPart) {
  const p = m.bike.part[key]
  p.updateWorldMatrix(true, false); env.floor.updateWorldMatrix(true, false)
  env.floor.attach(p)
  m.p0.copy(p.position); m.q0.copy(p.quaternion)
}
/** on his head, its rim level, `tip` forward */
export function hatOn(m: Moves, env: RideEnv, tip = 0) {
  const p = m.bike.part.helmet, n = env.head?.userData.nod as { rest: number[] } | undefined
  m.hat = 'head'
  if (!env.head || !n) return
  if (p.parent !== env.head) env.head.add(p)
  // (his figure's drawn at DRAWN of its model's size, its parts at the floor's: made up for)
  p.scale.setScalar(1 / DRAWN)
  p.position.set(-n.rest[0], HAT_UP / DRAWN - n.rest[1], -n.rest[2])
  p.rotation.set(tip, 0, 0)
}
/** as big as his model's drawn on the floor (Roasting's BOSS_SCALE, over the floor's own) */
export const DRAWN = 0.84
/** through the air from m.p0, m.q0 to m.p1, m.q1, turning right over once: `k` of the way, `way` -1 toward him, 1 away from him; `lead` how far round it already is. Level again as it comes
 * down on his head, and not over till it's clear of it */
function fly(m: Moves, k: number, way: 1 | -1, over: number, lead = 0) {
  const p = m.bike.part.helmet, { yaw } = m.him
  ACROSS.set(Math.cos(yaw), 0, -Math.sin(yaw))
  const turn = way < 0 ? 1 - (1 - Math.min(1, k / 0.86)) ** 1.5 : smooth((k - 0.16) / 0.68)
  Q.setFromAxisAngle(ACROSS, way * mix(lead, 2 * Math.PI, turn))
  Q2.slerpQuaternions(m.q0, m.q1, smooth(k)).premultiply(Q)
  C0.copy(HAT_MID).applyQuaternion(Q.setFromAxisAngle(ACROSS, way * lead).multiply(m.q0)).add(m.p0)
  C1.copy(HAT_MID).applyQuaternion(m.q1).add(m.p1)
  V.set(mix(C0.x, C1.x, k), thrown(C0.y, C1.y, over, k), mix(C0.z, C1.z, k))
  p.quaternion.copy(Q2)
  p.position.copy(V).sub(W.copy(HAT_MID).applyQuaternion(Q2))
}

// ---- each thing he does (true: done)
type Does = (m: Moves, env: RideEnv, dt: number) => boolean
const kickAt = (t: number, i: number) => { const u = t - KICKS[i]; return u < 0 || u > KICK_S ? 0 : hump(u, 0.12, 0.2, 0.24, 0.38) }

/** come to it from the door: he's turned to it before he puts his hands out (s) */
const TURNED_AT = 0.1
const helmet: Does = (m, env, dt) => {
  const { him: h, q } = m, face = m.at.yaw + FACE, t0 = m.t
  // (a last half step in to it as he comes)
  by(m, AT_HELMET.along, mix(AT_HELMET.from, AT_HELMET.left, seg(t0, 0, 0.2)))
  h.yaw = turnOn(h.yaw, face, dt)
  // (turned to it first)
  if (m.hat === 'box' && t0 >= TURNED_AT && Math.abs(Math.atan2(Math.sin(face - h.yaw), Math.cos(face - h.yaw))) > 0.12) m.t = Math.min(t0, TURNED_AT)
  const t = m.t
  // (both hands to its rim, down a little under it, and up with a hop, it flung on over him from the top of that; down again, and there it is on him)
  h.air = leap(t, LEAP.from, LEAP.to, LEAP.high)
  h.press = 0.04 * hump(t, 0.16, 0.3, 0.33, LEAP.from + 0.03) - 0.09 * hump(t, LEAP.from, LEAP.from + 0.08, TOSS.go, LEAP.to) + 0.06 * knock(t, LEAP.to, 3, 0.2) + 0.13 * knock(t, TOSS.land, 2.7, 0.42)
  h.lean = 0.045 * hump(t, 0.1, 0.24, 0.3, 0.4) - 0.05 * hump(t, 0.52, 0.62, 0.74, 0.88)
  h.bow = 0.12 * hump(t, 0.04, 0.18, 0.28, 0.4) - 0.3 * hump(t, 0.44, 0.54, 0.7, 0.86) + 0.12 * knock(t, TOSS.land, 2.4, 0.4)
  Object.assign(q, PARKED)
  q.lean = LEANT + 0.012 * jolt(t - TOSS.hold - 0.06, 3.2, 0.4)
  // (the two places on its rim, once he's turned square to it)
  if (once(m, 'rims', TURNED_AT + 0.01)) rims(m, env)
  if (t < TURNED_AT + 0.02) { m.l = TO_L; m.r = TO_R } else if (t < TOSS.go) { m.l = RIM_L; m.r = RIM_R } else if (t < TOSS.land - 0.06) { m.l = UP_L; m.r = UP_R } else if (t < TOSS.strap - 0.24) { m.l = PAT_L; m.r = PAT_R }
  else if (t < TAKES.helmet - 0.14) { m.l = CHIN_L; m.r = CHIN_R } else m.l = m.r = null
  if (once(m, 'hold', TOSS.hold)) { loose(m, env, 'helmet'); m.hat = 'air' }
  if (once(m, 'toss', TOSS.go)) env.hear('toss', placeOf(m, 'helmet'))
  if (once(m, 'down', LEAP.to)) env.hear('hop', V.set(h.x, h.up, h.z).applyMatrix4(env.floor.matrixWorld).clone(), 0.4)
  if (m.hat === 'air') {
    // (his head as it is to be when it lands on him)
    m.p1.set(h.x, h.up + HAT_UP, h.z); m.q1.setFromAxisAngle(UPWARD, h.yaw)
    if (t < TOSS.go) {
      const up = 0.115 * Math.min(1, (t - TOSS.hold) / (TOSS.go - TOSS.hold)) ** 1.3, tip = TIPPED * seg(t, TOSS.hold + 0.07, TOSS.go), p = m.bike.part.helmet
      ACROSS.set(Math.cos(h.yaw), 0, -Math.sin(h.yaw))
      Q.setFromAxisAngle(ACROSS, -tip)
      p.quaternion.copy(m.q0).premultiply(Q)
      p.position.copy(HAT_MID).applyQuaternion(m.q0).add(m.p0).setY(m.p0.y + HAT_MID.y + up).sub(W.copy(HAT_MID).applyQuaternion(p.quaternion))
    } else {
      if (once(m, 'gone')) { const p = m.bike.part.helmet; ACROSS.set(Math.cos(h.yaw), 0, -Math.sin(h.yaw)); m.p0.copy(p.position); m.q0.copy(p.quaternion).premultiply(Q.setFromAxisAngle(ACROSS, TIPPED)) }
      fly(m, Math.min(1, (t - TOSS.go) / (TOSS.land - TOSS.go)), -1, TOSS.over, TIPPED)
      if (t >= TOSS.land) { hatOn(m, env); m.band = 0; m.hair = 1; env.hear('pok', placeOf(m, 'helmet')) }
    }
  } else if (m.hat === 'head') hatOn(m, env, 0.1 * knock(t, TOSS.land, 3.1, 0.3))
  if (once(m, 'strap', TOSS.strap)) { shows(m.bike, 'strap', true); env.hear('strap', placeOf(m, 'helmet')) }
  return t >= TAKES.helmet
}

const upright: Does = (m, env) => {
  const { him: h, q, t } = m, k = seg(t, 0, 0.36)
  by(m, mix(AT_HELMET.along, BESIDE.along, k), mix(AT_HELMET.left, BESIDE.left, k))
  h.yaw = m.at.yaw + FACE + WHEELING * seg(t, 0.55, TAKES.upright)
  h.lean = 0.1 * seg(t, 0.2, 0.4) + 0.05 * hump(t, 0.36, 0.48, 0.66, 0.84)
  h.bow = 0.1 * hump(t, 0.1, 0.3, 0.7, 0.9); h.press = 0.04 * hump(t, 0.28, 0.38, 0.4, 0.52); h.look = 0
  m.l = t > 0.27 ? BESIDE_L : null; m.r = t > 0.3 ? SEAT : null
  const up = seg(t, 0.4, 0.72)
  Object.assign(q, PARKED)
  q.lean = LEANT * (1 - up) - 0.022 * jolt(t - 0.7, 2.6, 0.3); q.steer = BARS_PARKED * (1 - up)
  q.stand = 1 - seg(t, 0.62, 0.8)
  if (once(m, 'up', 0.42)) env.hear('upright', placeOf(m, 'body'))
  if (once(m, 'stand', 0.76)) env.hear('stand', placeOf(m, 'stand'), 0.7)
  return t >= TAKES.upright
}

/** as it's wheeled: his hands and his lean, and its wheels over the curb heard */
function wheeled(m: Moves, env: RideEnv, effort: number) {
  const h = m.him
  by(m, BESIDE.along, BESIDE.left)
  h.yaw = m.at.yaw + FACE + WHEELING
  h.lean = 0.1 + 0.05 * effort; h.bow = 0; h.press = 0; h.look = 0.25
  m.l = BESIDE_L; m.r = SEAT
  const { sin, cos } = ahead(m), f = env.top(m.at.x + sin * BIKE.base, m.at.z + cos * BIKE.base), r = env.top(m.at.x, m.at.z)
  bumps(m, env, f, r, 0.5)
}
const ahead = (m: Moves) => ({ sin: Math.sin(m.at.yaw), cos: Math.cos(m.at.yaw) })
/** up a curb's edge or down it, each wheel's once (`f`, `r`: how high the ground is under them) */
function bumps(m: Moves, env: RideEnv, f: number, r: number, k: number) {
  if (f > CURB && !m.done.has('curbF')) { m.done.add('curbF'); m.p1.x = m.t; env.hear('bump', placeOf(m, 'wheelF'), k) }
  if (r > CURB && !m.done.has('curbR')) { m.done.add('curbR'); m.p1.y = m.t; env.hear('bump', placeOf(m, 'wheelR'), k * 0.8) }
}
/** higher than this it's the curb under a wheel, not the gravel or the earth; how fast he goes up a curb himself, or down it (units/s) */
const CURB = -0.43, STEP_UP = 0.55

const push: Does = (m, env, dt) => {
  const { q, ways: w } = m
  // (a van on the move there: stood with it till that's by)
  if (m.roll.s === 0 && ((m.waited < WAITS.van && env.busy(m)) || (m.waited < WAITS.folk && env.passing(m)))) { m.waited += dt; m.t = 0; wheeled(m, env, 0); m.him.look = 0.7 * Math.sin(m.waited * 1.3); return false }
  const s0 = m.roll.s, done = rollTo(m.roll, lengthOf(w.push), RIDE.hand, dt, 1.1, 1.1)
  follow(w.stand, w.push, m.roll.s, m.at)
  Object.assign(q, { lean: 0.02, steer: 0.5 * hump(m.roll.s, 0, 0.12, lengthOf(w.push) - 0.12, lengthOf(w.push)), stand: 0, kick: 0, lid: 0, shake: 0 })
  q.rolled += m.roll.s - s0
  q.nod = 0.03 * jolt(m.t - (m.done.has('curbF') ? m.p1.x : 1e9), 3.4, 0.4) - 0.03 * jolt(m.t - (m.done.has('curbR') ? m.p1.y : 1e9), 3.4, 0.4)
  wheeled(m, env, Math.min(1, m.roll.v / RIDE.hand))
  return done
}

/** between the ground beside it and its seat, `k` of the way up onto it (0 stood .. 1 sat), in a hop */
function hopping(m: Moves, env: RideEnv, k: number) {
  const h = m.him, [x, z] = onBike(m.at, BESIDE.along, BESIDE.left), e = smooth(k), low = env.stands(x, z), [sx, sz] = onBike(m.at, SAT.along, 0)
  h.sat = k >= 1
  h.x = mix(x, sx, e); h.z = mix(z, sz, e)
  h.up = mix(low, rootUp(m, env) + SAT.up, k) + HOP * 4 * k * (1 - k)
  h.yaw = round(m.at.yaw + FACE + WHEELING, m.at.yaw, e)
  // (his legs over it as he comes down on the seat)
  for (const key of ['legL', 'legR'] as const) m.bike.part[key].scale.setScalar(seg(k, 0.5, 0.86))
}
/** how high the ground is under its rear wheel */
const rootUp = (m: Moves, env: RideEnv) => { const { sin, cos } = ahead(m); return wheelUp(env.top, m.at.x, m.at.z, sin, cos) }

const mount: Does = (m, env) => {
  const { him: h, q, t } = m, k = Math.min(1, Math.max(0, (t - 0.18) / 0.36))
  Object.assign(q, { lean: 0.02 * (1 - k) + 0.03 * knock(t, 0.54, 2.6, 0.35), steer: 0, stand: 0 })
  q.nod = -0.02 * knock(t, 0.54, 3, 0.4); q.shake = -0.012 * hump(t, 0.52, 0.58, 0.6, 0.74)
  hopping(m, env, k)
  h.lean = 0.05 + 0.09 * (1 - k); h.look = 0.25 * (1 - k); h.bow = 0.06 * k
  h.press = 0.04 * hump(t, 0, 0.14, 0.16, 0.24) - 0.07 * hump(t, 0.2, 0.28, 0.4, 0.54) + 0.12 * knock(t, 0.54, 2.8, 0.34)
  m.l = k < 0.5 ? BESIDE_L : BAR_L; m.r = t < 0.26 ? SEAT : t < 0.42 ? null : BAR_R
  if (once(m, 'land', 0.54)) env.hear('hop', placeOf(m, 'body'))
  return t >= TAKES.mount
}

/** sat on it: hands on the grips */
function riding(m: Moves) { const h = m.him; h.sat = true; h.yaw = m.at.yaw; h.press = 0; m.l = BAR_L; m.r = BAR_R }
/** its engine ticking over: a shiver */
const idle = (m: Moves) => (m.engine ? 0.0011 * Math.sin(m.t * 71) : 0)

const start: Does = (m, env) => {
  const { him: h, q, t } = m
  riding(m)
  if (t < 0.34) m.r = LOCK
  if (once(m, 'key', 0.18)) { putBack(m.bike, 'key'); shows(m.bike, 'key', true); env.hear('key', placeOf(m, 'key')) }
  const up = KICKS.map((at) => hump(t, at - 0.1, at + 0.06, at + 0.1, at + 0.2)), down = KICKS.map((_, i) => kickAt(t, i))
  m.bike.part.legR.rotation.x = -0.5 * (up[0] + up[1]) + 0.12 * (down[0] + down[1])
  Object.assign(q, { lean: 0.02 * (down[0] + down[1]) - 0.012 * (up[0] + up[1]), steer: 0, stand: 0 })
  q.kick = Math.min(1, down[0] + down[1])
  q.nod = -0.018 * (down[0] + down[1])
  h.bow = 0.26 * hump(t, 0, 0.14, 0.26, 0.42) + 0.1 * (down[0] + down[1]); h.lean = 0.04; h.look = -0.18 * (down[0] + down[1])
  h.press = -0.05 * (up[0] + up[1]) + 0.08 * (down[0] + down[1])
  KICKS.forEach((at, i) => { if (once(m, `kick${i}`, at + 0.13)) env.hear('kick', placeOf(m, 'kick'), i) })
  if (once(m, 'catch', CATCHES)) { m.engine = true; shows(m.bike, 'lampHead', true); shows(m.bike, 'lampTail', true); env.hear('catch', placeOf(m, 'body')) }
  const on = t - CATCHES
  // (it catches with a jolt; a twist of his wrist)
  q.shake = m.engine ? 0.013 * jolt(on, 11, 0.4) + idle(m) : 0
  m.revs = m.engine ? 1 + 2.2 * hump(on, 0.02, 0.12, 0.2, 0.42) + 1.5 * hump(on, 0.44, 0.52, 0.58, 0.76) : 0
  if (once(m, 'puff1', CATCHES + 0.05) || once(m, 'puff2', CATCHES + 0.24) || once(m, 'puff3', CATCHES + 0.5)) smoke(m, env, 0.085)
  return t >= TAKES.start
}
const smoke = (m: Moves, env: RideEnv, size: number) => env.smoke(m.bike.lean.localToWorld(new THREE.Vector3(-0.085, 0.137, -0.17)), m.at.yaw, size)

/** a look right, a look left, and round to the front: over and over while he's kept there */
const looks = (t: number) => { const u = t % TAKES.look; return -0.72 * hump(u, 0, 0.16, 0.34, 0.48) + 0.85 * hump(u, 0.46, 0.62, 0.8, 1.0) }
const look: Does = (m, env, dt) => {
  riding(m)
  m.him.look = looks(m.t); m.him.bow = 0; m.him.lean = 0.02
  Object.assign(m.q, { lean: 0, steer: 0, nod: 0, kick: 0, shake: idle(m) })
  m.bike.part.legR.rotation.x = 0
  m.revs = 1
  if (m.t < TAKES.look) return false
  m.waited += dt
  // (off as he's looked, unless there's someone in his way right there, or a van coming)
  return (env.clear(m, 'ride') > 0.4 && !env.busy(m)) || m.waited > WAITS.van
}

/** ridden: how it's held for how fast and how tight it goes */
function underWay(m: Moves, k: number, s0: number, dt: number) {
  const { q, him: h, roll } = m, soft = 1 - Math.exp(-dt * 9)
  riding(m)
  q.rolled += roll.s - s0
  q.lean += (leanOf(roll.v, k) - q.lean) * soft
  q.steer += (steerOf(k) * (roll.v > 0.05 ? 1 : 0.4) - q.steer) * soft
  q.nod += (nodOf(roll.a) - q.nod) * (1 - Math.exp(-dt * 11))
  q.stand = 0; q.kick = 0; q.lid = 0
  q.shake = idle(m) * (1 - Math.min(0.6, roll.v * 0.3)) + 0.0025 * Math.sin(roll.s * 21) * Math.min(1, roll.v)
  h.lean = 0.03 + 0.05 * Math.min(1, roll.v / RIDE.road) + roll.a * 0.012; h.bow = 0
  h.look += ((roll.v < 0.08 ? looks(m.waited) : Math.max(-0.5, Math.min(0.5, k * 0.45))) - h.look) * (1 - Math.exp(-dt * 7))
}
/** kept waiting on the road for someone (scooterRide's onAfter) */
function onTo(m: Moves, env: RideEnv, way: 'ride' | 'home', end: number, dt: number): [to: number, slow: boolean] {
  const wide = env.clear(m, way)
  if (wide >= end) { if (m.roll.v > 0.1) m.waited = 0 } else if (m.roll.v < 0.06) m.waited += dt
  return onAfter(m.waited, m.roll.s, end, wide, () => env.clear(m, way, WAITS.near))
}

const ride: Does = (m, env, dt) => {
  const { ways: w, roll } = m, end = w.gone, [to, slow] = onTo(m, env, 'ride', end, dt), s0 = roll.s
  // (into second a moment after he's off: the engine drops, its nose with it)
  if (roll.v > 1.5 && once(m, 'second')) m.p1.x = m.t
  const shift = m.done.has('second') ? hump(m.t - m.p1.x, 0, 0.05, 0.13, 0.24) : 0
  rollTo(roll, to, slow ? WAITS.by : RIDE.road, dt, RIDE.up * (1 - 0.8 * shift))
  const k = follow(w.off, w.ride, roll.s, m.at)
  underWay(m, k, s0, dt)
  m.revs = 1 + roll.v * (m.done.has('second') ? 0.75 : 1.35) + Math.max(0, roll.a) * 0.35 - 0.7 * shift
  if (once(m, 'puff', 0.12) || once(m, 'puffB', 0.34)) smoke(m, env, 0.075)
  return roll.s >= end - 0.01
}

const heard: Does = (m, env, dt) => {
  // (out past the ground's end: his engine coming nearer; a van on the move, or someone on the road there, let by first)
  follow(m.ways.from, m.ways.home, 0, m.at)
  riding(m)
  m.engine = true
  m.revs = 2.6
  if (m.t < TAKES.heard) return false
  m.waited += dt
  return !env.busy(m) || m.waited > WAITS.van
}

const come: Does = (m, env, dt) => {
  const { ways: w, roll } = m, end = lengthOf(w.home), [to, slow] = onTo(m, env, 'home', end, dt), s0 = roll.s
  if (once(m, 'in')) roll.v = RIDE.road * 0.85
  // (as fast as he can still roll in from where he shuts it off, its own weight the only brake)
  const roll0 = 1.5, off = roll.s >= w.coast, top = off ? RIDE.road : Math.min(RIDE.road, Math.hypot(roll0, Math.sqrt(2 * 1.7 * Math.max(0, w.coast - roll.s))))
  rollTo(roll, to, slow ? WAITS.by : top, dt, RIDE.up, off ? RIDE.roll : RIDE.brake)
  const k = follow(w.from, w.home, roll.s, m.at)
  if (off && m.engine && to >= end) { m.engine = false; shows(m.bike, 'lampHead', false); shows(m.bike, 'lampTail', false); env.hear('off', placeOf(m, 'body')) }
  underWay(m, k, s0, dt)
  m.revs = m.engine ? 1 + roll.v * 0.7 + Math.max(0, roll.a) * 0.3 : 0
  const { sin, cos } = ahead(m)
  bumps(m, env, env.top(m.at.x + sin * BIKE.base, m.at.z + cos * BIKE.base), -1, 1)
  if (m.done.has('curbF')) m.q.nod += 0.012 * jolt(m.t - m.p1.x, 3.2, 0.5)
  return roll.s >= end - 0.004
}

const off: Does = (m, env, dt) => {
  const { him: h, q, t } = m, k = 1 - Math.min(1, Math.max(0, (t - 0.44) / 0.36))
  riding(m)
  // (its bars held as they came in, then over as it's wheeled; his key out of it)
  q.steer += (0.05 - q.steer) * (1 - Math.exp(-dt * 8))
  Object.assign(q, { lean: 0.03 * hump(t, 0.3, 0.44, 0.7, 0.9), nod: 0.02 * jolt(t, 2.4, 0.4), shake: 0 })
  h.lean = 0.03 + 0.09 * (1 - k); h.look = 0; h.bow = 0.2 * hump(t, 0.02, 0.14, 0.24, 0.36)
  m.r = t < 0.28 ? LOCK : t < 0.46 ? BAR_R : t < 0.66 ? null : SEAT
  if (t > 0.7) m.l = BESIDE_L
  if (once(m, 'key', 0.2)) { shows(m.bike, 'key', false); env.hear('key', placeOf(m, 'key')) }
  hopping(m, env, k)
  h.press = 0.09 * hump(t, 0.3, 0.42, 0.44, 0.52) - 0.05 * hump(t, 0.46, 0.54, 0.64, 0.78) + 0.03 * knock(t, 0.8, 2.8, 0.34)
  if (once(m, 'land', 0.8)) env.hear('hop', V.set(h.x, h.up, h.z).applyMatrix4(env.floor.matrixWorld).clone(), 0.5)
  return t >= TAKES.off
}

const swing: Does = (m, env) => {
  const { him: h, q, t } = m, k = Math.min(1, t / (TAKES.heave - 0.06)), n = (k * 2) % 1
  m.rear = heave(m.ways, k, m.at)
  Object.assign(q, { lean: 0.02, nod: 0, stand: 0, shake: 0 })
  q.steer = mix(0.05, BARS_PARKED, smooth(k))
  by(m, BESIDE.along, BESIDE.left)
  h.yaw = m.at.yaw + FACE + WHEELING * (1 - k)
  // (each: gathered, up with it, set down)
  h.press = 0.015 * hump(n, 0, 0.18, 0.22, 0.34) - 0.07 * hump(n, 0.24, 0.42, 0.6, 0.8); h.air = 0.03 * hump(n, 0.24, 0.42, 0.6, 0.8); h.lean = 0.06 + 0.03 * hump(n, 0, 0.2, 0.5, 0.8); h.bow = 0; h.look = 0
  m.l = BESIDE_L; m.r = SEAT
  for (const i of [0, 1]) if (once(m, `down${i}`, ((i + 0.84) / 2) * (TAKES.heave - 0.06))) env.hear('heave', placeOf(m, 'wheelR'))
  return t >= TAKES.heave
}

/** on its stand; and his hands free of it, his helmet's strap undone */
const stand: Does = (m, env) => {
  const { him: h, q, t } = m
  m.at.x = m.ways.stand.x; m.at.z = m.ways.stand.z; m.at.yaw = m.ways.stand.yaw; m.rear = 0
  Object.assign(q, PARKED)
  q.stand = seg(t, 0.02, 0.2)
  q.lean = LEANT * seg(t, 0.2, 0.44) + 0.02 * jolt(t - 0.42, 3, 0.4)
  by(m, BESIDE.along, BESIDE.left)
  h.yaw = m.at.yaw + FACE; h.lean = 0.1 * (1 - seg(t, 0.3, 0.5)); h.bow = 0.14 * hump(t, 0, 0.12, 0.3, 0.5) - 0.12 * hump(t, 0.46, 0.58, DOFF.undone, 0.92); h.press = 0.03 * hump(t, 0.18, 0.3, 0.36, 0.5); h.look = 0
  m.l = t < 0.46 ? BESIDE_L : t < DOFF.undone + 0.08 ? CHIN_L : null; m.r = t < 0.42 ? SEAT : t < DOFF.undone + 0.08 ? CHIN_R : null
  if (once(m, 'stand', 0.18)) env.hear('stand', placeOf(m, 'stand'))
  if (once(m, 'strap', DOFF.undone)) { shows(m.bike, 'strap', false); env.hear('strap', placeOf(m, 'helmet')) }
  return t >= TAKES.stand
}

// ---- home: the box behind the seat, the fish in it, and his helmet off onto it
/** its lid thrown up by its fore corner, over by itself to stand behind it: whoever's looking on sees in */
const lid: Does = (m, env) => {
  const { him: h, q, t } = m, k = seg(t, 0, 0.3)
  by(m, mix(BESIDE.along, AT_BOX.along, k), mix(BESIDE.left, AT_BOX.left, k))
  h.yaw = m.at.yaw + FACE
  h.lean = 0.07 * hump(t, 0.12, 0.27, 0.31, 0.4) - 0.05 * hump(t, 0.34, 0.46, 0.56, 0.78); h.bow = 0.1 * hump(t, 0.06, 0.22, 0.29, 0.38) - 0.1 * hump(t, 0.34, 0.46, 0.6, 0.8); h.look = 0
  h.press = 0.035 * hump(t, 0.18, 0.3, 0.33, 0.38) - 0.07 * hump(t, 0.34, 0.46, 0.54, 0.72)
  m.l = t > 0.12 && t < 0.43 ? LID_L : null; m.r = null
  Object.assign(q, PARKED)
  q.lid = 0.3 * seg(t, 0.33, 0.5) + 0.7 * seg(t, 0.43, 0.66) + 0.045 * jolt(t - 0.66, 3.2, 0.3)
  q.lean = LEANT - 0.01 * jolt(t - 0.68, 3, 0.35)
  if (once(m, 'in')) { putBack(m.bike, 'crate'); shows(m.bike, 'crate', true); shows(m.bike, 'crateLid', true); m.crate = 'box' }
  if (once(m, 'open', 0.36)) env.hear('open', placeOf(m, 'lid'))
  return t >= TAKES.lid
}

/** both hands in for the foam box, up with it over the side, round over the seat and in under his left arm */
const lift: Does = (m, env) => {
  const { him: h, q, t } = m, p = m.bike.part.crate
  by(m, AT_BOX.along, AT_BOX.left)
  // (his shoulders go round with it)
  h.yaw = m.at.yaw + FACE + 0.2 * hump(t, 0.42, 0.62, 0.72, 0.96)
  h.lean = 0.04 * hump(t, 0, 0.18, 0.22, 0.34) - 0.06 * hump(t, 0.4, 0.54, 0.76, 0.96); h.bow = 0.05 * hump(t, 0, 0.14, 0.18, 0.28) - 0.14 * hump(t, 0.3, 0.46, 0.62, 0.8); h.look = 0.3 * hump(t, 0.4, 0.58, 0.7, 0.92)
  h.press = 0.05 * hump(t, 0.12, 0.24, 0.27, 0.34) - 0.1 * hump(t, 0.3, 0.46, 0.6, 0.8) + 0.055 * knock(t, 0.84, 2.6, 0.3); h.air = 0.04 * hump(t, 0.32, 0.46, 0.6, 0.78)
  m.l = t < 0.3 ? TOP_L : t < 0.6 ? BOX_L : HIP_L; m.r = t < 0.3 ? TOP_R : t < 0.54 ? BOX_R : null
  Object.assign(q, PARKED)
  q.lid = 1; q.lean = LEANT - 0.014 * jolt(t - 0.34, 2.8, 0.5)
  if (once(m, 'hold', 0.26)) { loose(m, env, 'crate'); m.crate = 'arms'; env.hear('crate', placeOf(m, 'crate'), 0.6) }
  if (m.crate === 'arms') {
    // (up over the box's rim; to his left, still out before him, and only then in to his hip, round him; let down as it's clear of the box)
    inArms(h, 1, C1, Q2)
    const face = m.at.yaw + FACE, side = ACROSS.set(Math.cos(face), 0, -Math.sin(face)), d = V.subVectors(C1, m.p0), round_ = d.dot(side)
    d.addScaledVector(side, -round_)
    // (up the way the box it's in stands, leant as that is)
    C0.set(0, RISE * seg(t, 0.26, 0.46), 0).applyQuaternion(m.q0).add(m.p0)
    p.position.copy(C0).addScaledVector(side, round_ * seg(t, 0.43, 0.72)).addScaledVector(d, seg(t, 0.58, 0.9))
    p.position.y = mix(C0.y, C1.y, seg(t, 0.64, 0.92))
    p.quaternion.slerpQuaternions(m.q0, Q2, seg(t, 0.46, 0.8))
  }
  return t >= TAKES.lift
}
/** how far the foam box comes up to clear the rim of the one it's in */
const RISE = 0.2
/** where the box of fish is in his arms (the floor's frame): before him, its long side across him, its label out; `hip` of the way round onto his left hip, under that arm, its long side the way he faces */
function inArms(h: Him, hip: number, p: THREE.Vector3, q: THREE.Quaternion) {
  const a = h.yaw + hip * IN_ARMS.hip
  p.set(h.x + Math.sin(a) * IN_ARMS.ahead, h.up + IN_ARMS.up, h.z + Math.cos(a) * IN_ARMS.ahead)
  q.setFromAxisAngle(UPWARD, h.yaw + (hip * Math.PI) / 2)
}
/** in his arms for good: carried by his figure */
export function hugs(m: Moves, env: RideEnv, hip = 0) {
  const p = m.bike.part.crate, a = hip * IN_ARMS.hip, far = IN_ARMS.ahead / env.size
  if (p.parent !== env.o) env.o.add(p)
  p.scale.setScalar(1 / env.size)
  p.position.set(Math.sin(a) * far, IN_ARMS.up / env.size, Math.cos(a) * far)
  p.quaternion.setFromAxisAngle(UPWARD, (hip * Math.PI) / 2)
  m.crate = 'arms'
}

const shut: Does = (m, env) => {
  const { him: h, q, t } = m
  by(m, AT_BOX.along, AT_BOX.left)
  h.yaw = m.at.yaw + FACE - 0.16 * hump(t, 0, 0.14, 0.26, 0.44)
  h.lean = 0.07 * hump(t, 0, 0.12, 0.17, 0.27) - 0.05 * hump(t, 0.2, 0.3, 0.38, 0.54); h.bow = 0.1 * hump(t, 0.36, 0.44, 0.48, 0.6); h.look = -0.24 * hump(t, 0, 0.12, 0.26, 0.42)
  h.press = -0.06 * hump(t, 0, 0.14, 0.24, 0.38) + 0.035 * hump(t, 0.34, 0.42, 0.44, 0.56); h.air = 0
  hugs(m, env, 1)
  // (his right hand to its side, pulled over and let fall)
  m.l = HIP_L; m.r = t < 0.36 ? LID_R : null
  Object.assign(q, PARKED)
  q.lid = 1 - 0.42 * seg(t, 0.17, 0.32) - 0.58 * Math.min(1, Math.max(0, (t - 0.29) / 0.13)) ** 2 + 0.04 * Math.max(0, jolt(t - 0.42, 4, 0.2))
  q.lean = LEANT + 0.012 * jolt(t - 0.42, 3, 0.4)
  if (once(m, 'shut', 0.42)) env.hear('shut', placeOf(m, 'lid'))
  return t >= TAKES.shut
}

/** his arms full: drawn back, a nod with a hop in it, and off his head it goes, right over and onto the box; a hand to it as it lands (nothing bought: his arms out, and both hands) */
const doff: Does = (m, env) => {
  const { him: h, q, t, bare } = m, k = seg(t, 0, 0.22), hop = DOFF.go + 0.18, was = bare ? BESIDE : AT_BOX
  by(m, mix(was.along, AT_HELMET.along, k), mix(was.left, AT_HELMET.left, k))
  h.yaw = m.at.yaw + FACE; h.look = 0; h.lean = 0
  h.air = leap(t, DOFF.go - 0.1, hop, 0.06)
  h.press = 0.07 * hump(t, 0.16, 0.27, 0.29, 0.36) + 0.05 * knock(t, hop, 2.8, 0.3)
  h.bow = -0.16 * hump(t, 0.16, 0.29, 0.32, 0.38) + 0.46 * hump(t, 0.34, DOFF.go + 0.02, DOFF.go + 0.09, DOFF.go + 0.27) + 0.1 * hump(t, 0.8, 0.9, 0.98, TAKES.doff)
  if (!bare) hugs(m, env, 1)
  const hand = t < 0.18 || t > DOFF.still + 0.1 ? null : t < DOFF.go + 0.08 ? 0 : t < DOFF.land - 0.06 ? 1 : 2
  m.l = !bare ? HIP_L : hand === null ? null : [OUT_L, NEAR_L, RIM_L][hand]; m.r = hand === null ? null : [OUT_R, NEAR_R, RIM_R][hand]
  Object.assign(q, PARKED)
  q.lean = LEANT + 0.016 * jolt(t - DOFF.still, 3, 0.5)
  if (once(m, 'rims')) rims(m, env)
  if (once(m, 'go', DOFF.go)) {
    env.o.updateWorldMatrix(true, true)
    loose(m, env, 'helmet')
    m.hat = 'air'
    env.hear('hair', placeOf(m, 'helmet'))
  }
  if (m.hat === 'air') {
    // (down onto the box, a little over it first; there, it's the scooter's again)
    sitsAt(m, env, m.p1, m.q1)
    const y = m.p1.y
    m.p1.y += 0.03 * (1 - seg(t, DOFF.land, DOFF.still))
    fly(m, Math.min(1, (t - DOFF.go) / (DOFF.land - DOFF.go)), 1, DOFF.over)
    m.p1.y = y
    if (t >= DOFF.still) { putBack(m.bike, 'helmet'); m.bike.part.helmet.scale.setScalar(1); m.hat = 'box'; apart(m.bike, false) }
  }
  if (once(m, 'on', DOFF.land)) env.hear('pok', placeOf(m, 'helmet'), 0.6)
  // (his hair flat from it, up again with a bounce)
  const out = t - DOFF.go
  m.band = 0
  m.hair = t >= TAKES.doff ? 1 : 1 - (out < 0 ? 0 : 0.26 * Math.exp(-out * 5) * Math.cos(out * 21))
  return t >= TAKES.doff
}

const DOES: Partial<Record<RideStep, Does>> = { helmet, upright, push, mount, start, look, ride, heard, come, off, heave: swing, stand, lid, lift, shut, doff }
/** which steps are at the scooter (the rest he's walking, or away) */
export const atIt = (s: RideStep) => s in DOES
/** which have it off its stand, held up by him or ridden */
const OUT_WITH_IT: ReadonlySet<RideStep> = new Set(['upright', 'push', 'mount', 'start', 'look', 'ride', 'come', 'off', 'heave', 'stand'])
export const hasIt = (s: RideStep) => OUT_WITH_IT.has(s)

/** a frame of it: on by `dt` s at what he's at, the scooter and he put where that has them; the step after it, once it's done */
export function moveOn(m: Moves, env: RideEnv, dt: number): RideStep | null {
  const does = DOES[m.step]
  if (!does) return null
  m.t += dt
  const h = m.him
  h.air = 0
  const done = does(m, env, dt)
  // (up a curb and down it no quicker than a step takes)
  if (!h.sat && m.step !== 'mount' && m.step !== 'off') h.up += Math.max(-STEP_UP * dt, Math.min(STEP_UP * dt, env.stands(h.x, h.z) - h.up))
  placeBike(m, env)
  placeHim(m, env)
  return done ? nextOf(m.step, m.bare) : null
}
/** the scooter where it is, its wheels on the ground under each */
export function placeBike(m: Moves, env: RideEnv) {
  const { bike, at } = m, { sin, cos } = ahead(m)
  env.floor.updateWorldMatrix(true, false); env.stand.updateWorldMatrix(true, false)
  env.stand.worldToLocal(env.floor.localToWorld(V.set(at.x, 0, at.z)))
  bike.root.position.set(V.x, 0, V.z)
  bike.root.rotation.set(0, at.yaw - m.ways.stand.yaw, 0)
  const rear = wheelUp(env.top, at.x, at.z, sin, cos) + m.rear, front = wheelUp(env.top, at.x + sin * BIKE.base, at.z + cos * BIKE.base, sin, cos)
  hold(bike, m.q, rear + V.y, front + V.y)
  bike.root.updateWorldMatrix(true, true)
}
/** and he, on it or beside it */
export function placeHim(m: Moves, env: RideEnv) {
  const { o, par } = env, h = m.him, s = env.size
  par.updateWorldMatrix(true, false)
  if (h.sat) {
    const [x, z] = onBike(m.at, SAT.along, 0)
    h.x = x; h.z = z
    par.worldToLocal(m.bike.lean.localToWorld(o.position.set(0, SAT.up, SAT.along)))
    o.quaternion.copy(par.getWorldQuaternion(Q).invert()).multiply(m.bike.lean.getWorldQuaternion(Q2))
  } else {
    par.worldToLocal(env.floor.localToWorld(o.position.set(h.x, h.up + h.air, h.z)))
    o.rotation.set(0, h.yaw, 0)
  }
  o.scale.set(s * (1 + h.press * 0.6), s * (1 - h.press), s * (1 + h.press * 0.6))
  o.updateWorldMatrix(false, false)
}

// ---- his hands
/** where a place to hold is, in the world */
export function gripAt(m: Moves, env: RideEnv, g: Grip, out: THREE.Vector3): THREE.Vector3 {
  const { part, lean } = m.bike
  switch (g.on) {
    case 'bike': return lean.localToWorld(out.set(g.x, g.y, g.z))
    case 'bars': case 'lid': {
      const p = part[g.on === 'bars' ? 'fork' : 'lid']
      return p.localToWorld(out.set(g.x, g.y, g.z).sub(p.position))
    }
    case 'helmet': case 'crate': part[g.on].updateWorldMatrix(true, false); return part[g.on].localToWorld(out.set(g.x, g.y, g.z))
    case 'him': {
      // (leant over about his feet, as he is)
      const a = m.him.lean, s = env.size
      return env.o.localToWorld(out.set(g.x / s, (g.y * Math.cos(a) - g.z * Math.sin(a)) / s, (g.z * Math.cos(a) + g.y * Math.sin(a)) / s))
    }
  }
}
/** where each hand is now (the world's; null: let hang): there as what it holds goes, over from the last thing it held in a moment. `side` 0 his left, 1 his right */
export function handAt(m: Moves, env: RideEnv, side: 0 | 1, dt: number): THREE.Vector3 | null {
  const g = side ? m.r : m.l, h = m.hands[side]
  if (!g) { h.grip = null; return null }
  if (g !== h.grip) {
    if (h.grip) { env.o.worldToLocal(h.from.copy(h.at)); h.k = 0 } else h.k = 1
    h.grip = g
  }
  h.k = Math.min(1, h.k + dt / HAND_S)
  gripAt(m, env, g, W)
  if (h.k < 1) env.o.localToWorld(h.at.copy(h.from)).lerp(W, smooth(h.k)); else h.at.copy(W)
  return h.at
}

/** taken up at the start of a step without those before it (the time skipped, the page loaded again): all of it as it would be there */
export function setUp(m: Moves, env: RideEnv, step: RideStep) {
  const { bike, ways: w, him: h, q } = m, part = bike.part, riding = step === 'heard'
  apart(bike, true)
  goOn(m, step)
  Object.assign(q, PARKED)
  for (const key of ['helmet', 'strap', 'key', 'crate', 'crateLid'] as const) { putBack(bike, key); part[key].scale.setScalar(1) }
  for (const key of ['strap', 'crate', 'crateLid', 'lampHead', 'lampTail', 'key', 'legL', 'legR'] as const) shows(bike, key, false)
  part.legR.rotation.x = 0
  m.hat = 'box'; m.band = 1; m.hair = 0; m.bandUp = 0; m.crate = 'none'; m.rear = 0; m.engine = false; m.revs = 0
  m.l = m.r = null; m.hands[0].grip = m.hands[1].grip = null
  Object.assign(m.at, w.stand)
  Object.assign(h, { air: 0, lean: 0, bow: 0, look: 0, press: 0, sat: false, yaw: w.stand.yaw + FACE })
  // (his helmet on, its strap undone as he goes to its box)
  if (riding || step === 'lid' || step === 'doff') { hatOn(m, env); shows(bike, 'strap', riding); m.band = 0; m.hair = 1 }
  if (riding) {
    Object.assign(m.at, w.from)
    Object.assign(q, { lean: 0, steer: 0, stand: 0 })
    for (const key of ['lampHead', 'lampTail', 'key', 'legL', 'legR'] as const) shows(bike, key, true)
    m.engine = true; h.sat = true
  } else { const [x, z] = onBike(w.stand, BESIDE.along, BESIDE.left); h.x = x; h.z = z; h.up = env.stands(x, z) }
}
/** all of it back on the scooter as it stands parked: his helmet over its box, nothing of his on it, nothing of it with him */
export function putAway(bike: Scooter) {
  apart(bike, false)
  for (const key of ['helmet', 'strap', 'key', 'crate', 'crateLid'] as const) { putBack(bike, key); bike.part[key].scale.setScalar(1) }
  for (const key of ['strap', 'crate', 'crateLid', 'lampHead', 'lampTail', 'key', 'legL', 'legR'] as const) shows(bike, key, false)
  bike.part.legR.rotation.x = 0
  bike.root.position.set(0, 0, 0); bike.root.rotation.set(0, 0, 0)
  hold(bike, PARKED, 0, 0)
}
