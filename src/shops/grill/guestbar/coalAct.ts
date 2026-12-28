// The charcoal put on the fire with the irons, acted out (item 1832, the owner's 「NPC 角色在火灶台取炭的時候，要做出用鉗子夾木炭、再放進火灶台裡面的
// 動畫」): game/staff/coalRound's clock and path put on whoever's at it, the tongs and the stick in them, in the fire's own frame. The plater's round
// (GuestBar3D's platerRun: the third cook where he stands in his bay, or the second standing in for him there) and the owner's (its bossCoal) the same.
// There's the one pair of tongs, so one round at a time (bar.ts's COAL_ROUND.by).
//
// Worked out from the tips up, never the other way about: the tips where the path has them, the stick between them however it's turned, the handle up
// from the tips, the hand on the handle. So a stick's never off the tips nor the tongs out of the hand, whatever the speed and however long a frame.
// Where a stick's to be gripped and laid is asked of the crate and the bed as it's begun (COAL_STICKS), never a place written down here.
import * as THREE from 'three'
import { FEET, heightOver, lieAt, type Lay, NET_AT, NET_R, OVER_NET } from '@/game/kitchen/coalPile'
import { RING_AZ } from '@/game/kitchen/fireSlots'
import { keep } from '@/game/system/hotKeep'
import { sizeOf } from '@/game/staff/acting'
import {
  FACE, GRIP_AT, HAND_L, HAND_UP, SWING_D, WAYS, apart, crossOf, beatAt, beatLength, flickOf, newTongs, pokeTongs, roundTongs, startRound, stepRound, stickTongs, strokesOf, takeTongs, wayIn,
  type CoalBeat, type CoalRound, type Drop, type Spot, type Tongs,
} from '@/game/staff/coalRound'
import type { Said } from '@/game/staff/crewActs'
import { pinHand, type Pin } from '@/scene/people/pinnedHand'
import { COAL_ROUND, COAL_STICKS, FIRE_TONGS, TONGS_SIZE, type CarriedCoal } from '@/shops/grill/bar'
import { MODEL_LEN, MODEL_R } from '@/shops/grill/kitchen/binchotanModel'
import { PIT_LIFT, ringFootR } from '@/shops/grill/roasting/hearth'

/** how far up from its middle a stick's gripped, of its half length: near its top, clear of the others round it in the crate */
const GRIP = 0.7
/** how much further than shut on the stick each arm opens, wide (radians) */
const WIDE = 0.1
/** how much higher than the rim a stick's foot is lifted before it's swung round, and how high over its place it's let go of (metres) */
const RIM_ROOM = 0.03, SET_DOWN = 0.02
/** a stick let go of short of its place goes on to it over the others there: let go of at least so far over it, and no lower than so high */
const TOSS_OVER = 0.04, TOSS_Y = 0.32
/** and as far as this again (metres) the long way round, clear of what stands there, rather than past it; the end of a stick away from whoever's
 * at it taken hold of only for this much */
const PAST = 0.25, FAR_END = 0.05
/** laid down, how far off its place's own line a stick may still lie as it's let go of rather than have the wrist rolled for it (radians): it settles
 * onto it as it comes down */
const LAY_OFF = 0.1
/** what stands round the fire that the irons aren't to go through: a skewer, leaning in over it (so much further in than its foot, so high up), its
 * rod bare up to its food (from so far up it, so round); a leg of the trivet, in two straight pieces out and down from under the net's ring (how
 * far out from the net's middle and how high each end: game/kitchen/coalPile's TRIVET); the ring itself (its underside), over all that goes in under it. How round they
 * are (metres) */
const ROD_IN = 0.16, ROD_UP = 0.98, FOOD_AT = 0.42, FOOD_R = 0.07, LEG = [0.292, 0.4, 0.368, 0.306, 0.4, 0.19] as const, RING_Y = 0.391, POST_R = 0.009
/** how round an arm of the tongs is, the hand, with a little room to them, and the room a stick's to have (metres) */
const ARM_R = 0.012, HAND_ROOM = 0.095, STICK_ROOM = 0.004
/** looking along a way in: the quickest anything on it goes (metres a second, their own pace's), the least step (of the beat); how far on the tips go
 * after a let-go (of how fast they were going, and the beat: game/staff/coalRound's stickTongs) */
const QUICK = 6, LOOK_STEP = 0.006, ON_AFTER = 0.0104
/** how many looks along the ways in there are to a frame, as this stick's is looked for on the way to its grip (all that's left at the grip: it's gone by
 * from there) */
const LOOKS = 60
/** the salt and the hearth's frame round it, under a stick on its way in */
const PIT_Y = 0.16
/** the bed's top where it's poked, with nothing laid just now to go by; how far out, at the most */
const BED_TOP = 0.27, POKE_D = 1.36
/** how the irons are turned to on the way back to their place and over to the fire */
const TO_REST = { face: FACE.crate, lean: 0.07 }, TO_FIRE = { face: FACE.fire, lean: 0.2 }
/** the hand let go of the irons, back to where the figure has it (seconds) */
const LET_GO_S = 0.25
/** the other hand, by the belly (the figure's own frame) */
const OTHER: readonly [number, number, number] = [0.27, 0.28, 0.14]

/** what's come of a round: a stick's in and it's the last of them, the bed's been poked for the last time, the irons are back in their place */
export type CoalNews = null | 'in' | 'raked' | 'done'

type Act = {
  by: 'plater' | 'owner'
  /** whose it is (a number of theirs: how big they do each: game/staff/acting's sizeOf), how big this stick's done and the one before */
  who: number; big: number; bigWas: number
  r: CoalRound
  /** the sticks to go in, in order; this one's time */
  list: CarriedCoal[]; each: number
  /** where whoever's at it stands (the fire's frame) */
  x: number; z: number
  /** the irons' own place: their grip point, how high the handle is there, how they stand and how they're rolled */
  rest: Spot; handAt: number; restQ: THREE.Quaternion; rollRest: number
  /** the tips now, and as this beat began; the first beat after they're taken up */
  at: Tongs; from: Tongs; fresh: boolean
  /** where this stick's gripped, where it's let go of, how high it's lifted, how long it's then on its way; where the bed's poked */
  grip: Spot; lay: Drop; clear: number; slide: number; poke: Drop
  /** the tongs' roll about their own length: now, as the beat began, at the grip and at the let-go; the stick's turn between the jaws and the tongs'
   * own slope at those two */
  roll: number; rollFrom: number; roll0: number; roll1: number; turn0: number; turn1: number; slope0: number; slope1: number
  /** the ways in to this stick's place still to be looked at (from which on; -1: looked at), and as they're looked at: what the nearest clear one costs,
   * how clear the clearest is, which of them it's to be */
  way: number; least: number; most: number; best: number
  /** the stick's size in the crate against the bed's; the radius the jaws were last let open from */
  w0: number; l0: number; shut: number
  /** the irons in the hand; over (its hand still going back) and for how long */
  inHand: boolean; over: boolean; since: number
  /** how far the acting's let on (eased in and out: it isn't at rest as a round of sticks starts or ends) */
  shown: number
  /** the hand, found once; where it's on the handle, how far it's taken there, where its middle's drawn (the owner's: its bone's origin isn't in it) */
  hand: THREE.Object3D | null; pin: Pin
}
/** the round there is (kept through a hot update: the irons in a hand, the sticks kept for it) */
const NOW: { act: Act | null; sticks: number } = keep(import.meta.hot, 'COAL_ACT', { act: null, sticks: 0 })

const UP = new THREE.Vector3(0, 1, 0)
/** scratch: the tips' grip point, the tongs' own axes (the way they open, up them to the hand, across), the hand, a stick's way */
const T = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(), P = new THREE.Vector3(), H = new THREE.Vector3(), V = new THREE.Vector3()
const E1 = new THREE.Vector3(), E2 = new THREE.Vector3(), W = new THREE.Vector3()
const Q = new THREE.Quaternion(), QR = new THREE.Quaternion(), M = new THREE.Matrix4(), INV = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1)
const TMP = newTongs(), AT: Spot = { a: 0, d: 0, y: 0 }
const HANDS = { left: new THREE.Vector3(), right: new THREE.Vector3() }
/** (the hand on the irons is put on their handle after, whatever the acting has it do: only his other one's let go to it) */
const ACTING: Said & { amp: number } = { id: 'coal', t: 0, amp: 1, free: 1, plain: true }

const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k))
const span = (k: number, a: number, b: number) => ease((k - a) / (b - a))
const nearest = (a: number, near: number) => near + Math.atan2(Math.sin(a - near), Math.cos(a - near))
/** `a` told as the half turn of it nearest `near`: the tongs half a turn round are the same tongs */
const halfNear = (a: number, near: number) => near + (((a - near + Math.PI / 2) % Math.PI) + Math.PI) % Math.PI - Math.PI / 2
/** how far each arm's open, shut on something of radius `r` */
const shutOn = (r: number) => Math.asin(Math.min(0.5, Math.max(0, (r - TONGS_SIZE.half) / (TONGS_SIZE.arm - TONGS_SIZE.bite))))

/** a point of the fire's frame told round whoever's at it */
const polar = (A: Act, p: THREE.Vector3, out: Spot) => { out.a = Math.atan2(p.x - A.x, p.z - A.z); out.d = Math.hypot(p.x - A.x, p.z - A.z); out.y = p.y; return out }
/** the way the tongs run from the tips up to the hand, and the two ways square to it a roll of theirs is counted from: level, and up */
function runOf(t: Tongs) {
  const up = Math.min(0.97, Math.max(-0.97, (t.hand - t.y) / HAND_L)), c = Math.sqrt(1 - up * up), b = t.a + crossOf(t.d)
  U.set(-Math.sin(b) * c, up, -Math.cos(b) * c)
  axesOf(U)
}
function axesOf(u: THREE.Vector3) {
  E1.set(u.z, 0, -u.x).normalize()
  E2.crossVectors(u, E1)
}
/** what a grip's told by: the tongs' roll, the stick's turn between the jaws (round the way they open, from along the tongs), the tongs' slope */
const GOT = { roll: 0, turn: 0, slope: 0 }
/**
 * How the tongs (their run in U, its axes worked out) are rolled, and the stick turned between the jaws, to have it lie along `v`: it lies in the plane
 * square to the way they open. Of the two that do (half a turn of the tongs apart, the stick turned the other way), the one with the least to do from
 * `roll` and `turn` as they are (`turn` null: the roll only); rolled only till the stick's within `off` of it
 */
function gripFor(v: THREE.Vector3, roll: number, turn: number | null, off: number) {
  const s = W.crossVectors(U, v).length(), want = Math.atan2(W.dot(E2), W.dot(E1))
  let least = Infinity
  GOT.slope = Math.asin(U.y)
  for (let half = 0; half < 2; half++) {
    const to = nearest(want + half * Math.PI, roll), by = to - roll
    const r = s * Math.abs(Math.sin(by)) > off || Math.abs(by) > Math.PI / 2 ? to - Math.sign(by) * (off > 0 ? Math.asin(Math.min(1, off / Math.max(s, 1e-4))) : 0) : roll
    S.copy(E1).multiplyScalar(Math.cos(r)).addScaledVector(E2, Math.sin(r))
    P.crossVectors(S, U)
    const t = Math.atan2(v.dot(P), v.dot(U)), at = turn === null ? t : nearest(t, turn), cost = Math.abs(r - roll) + (turn === null ? 0 : Math.abs(at - turn))
    if (cost < least) { least = cost; GOT.roll = r; GOT.turn = at }
  }
}

/** the tips at `k` of a beat's way through (A.at) */
function trace(A: Act, beat: CoalBeat, k: number) {
  if (beat === 'take') takeTongs(k, A.from, A.rest, A.handAt, A.at)
  else if (beat === 'stick') stickTongs(k, A.each, A.from, A.grip, A.lay, A.clear, A.at)
  else if (beat === 'poke') pokeTongs(k, A.r.poke, A.from, A.poke, strokesOf(A.r.poke), A.at)
  else if (beat === 'go') roundTongs(k, A.from, A.poke, A.poke.y + HAND_UP.fire + 0.04, TO_FIRE, A.at)
  else if (beat === 'back') roundTongs(k, A.from, A.rest, A.handAt, TO_REST, A.at)
}
/** and the tongs there: their grip point (T), their axes (S, U, P) and turn (Q), the hand (H), how far each arm's open (told) */
function solve(A: Act, beat: CoalBeat, k: number) {
  const t = A.at
  T.set(A.x + Math.sin(t.a) * t.d, t.y, A.z + Math.cos(t.a) * t.d)
  runOf(t)
  const flip = beat === 'back' ? halfNear(A.rollRest, A.rollFrom) : A.rollRest
  A.roll = beat === 'stick' ? (k < GRIP_AT ? A.rollFrom + (A.roll0 - A.rollFrom) * span(k, 0.05, 0.36) : A.roll0 + (A.roll1 - A.roll0) * t.roll)
    : beat === 'go' ? A.rollFrom + (halfNear(0, A.rollFrom) - A.rollFrom) * span(k, 0.15, 0.6)
      : beat === 'poke' ? A.rollFrom + (halfNear(0, A.rollFrom) - A.rollFrom) * span(k, 0, 0.2)
        : beat === 'back' ? A.rollFrom + (flip - A.rollFrom) * span(k, 0.15, 0.6) : A.rollRest
  S.copy(E1).multiplyScalar(Math.cos(A.roll)).addScaledVector(E2, Math.sin(A.roll))
  P.crossVectors(S, U)
  Q.setFromRotationMatrix(M.makeBasis(S, U, P))
  // (from and to just how they stand in their place)
  const stood = beat === 'take' ? 1 : beat === 'back' ? span(k, 0.72, 1) : A.fresh ? 1 - span(k, 0, 0.2) : 0
  if (stood > 0) {
    QR.copy(A.restQ)
    if (Math.round((flip - A.rollRest) / Math.PI) % 2) QR.multiply(HALF)
    if (stood < 1) Q.slerp(QR, stood); else Q.copy(QR)
    S.set(1, 0, 0).applyQuaternion(Q); U.set(0, 1, 0).applyQuaternion(Q); P.set(0, 0, 1).applyQuaternion(Q)
  }
  H.copy(T).addScaledVector(U, HAND_L)
  // (shut on the stick; let open from it, then as near the next as its own width)
  const c = beat === 'stick' ? A.list[A.r.n] : undefined
  const r1 = c ? c.wide * MODEL_R : 0, r0 = r1 * A.w0
  const r = !c ? A.shut * (1 - span(k, 0, 0.1)) : k < GRIP_AT ? Math.max(A.shut * (1 - span(k, 0, 0.1)), r0 * span(k, 0.28, 0.4)) : r0 + (r1 - r0) * t.size
  return shutOn(r) + WIDE * t.open
}
const HALF = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI)
/** the stick between the jaws, as the tongs are now (solve): the way it lies (V, up it from the end that hangs), its size against its own in the bed */
const HUNG = { wide: 1, long: 1 }
function hang(A: Act) {
  const t = A.at, o = t.over
  // (hung from the jaws as it stood, whatever way the tongs tip as it's lifted; laid over as it comes to its place)
  const turn = A.turn0 + (A.turn1 - A.turn0) * o + Math.cos(A.roll) * (Math.asin(Math.min(1, Math.max(-1, U.y))) - (A.slope0 + (A.slope1 - A.slope0) * o))
  V.copy(U).multiplyScalar(Math.cos(turn)).addScaledVector(P, Math.sin(turn))
  HUNG.wide = A.w0 + (1 - A.w0) * t.size; HUNG.long = A.l0 + (1 - A.l0) * t.size
}
/** and drawn there */
function carry(A: Act, c: CarriedCoal) {
  hang(A)
  c.g.scale.set(HUNG.wide, HUNG.long, HUNG.wide)
  c.g.quaternion.setFromUnitVectors(UP, V)
  if (c.roll) c.g.quaternion.multiply(QR.setFromAxisAngle(UP, c.roll))
  c.g.position.copy(T).addScaledVector(V, (-GRIP * MODEL_LEN * c.long * HUNG.long) / 2)
  COAL_STICKS.moved?.(c)
}

/** what stands round the fire (the fire's frame): each a straight piece from a to b. The trivet's legs always, a skewer's rod and its food while it's
 * there (one of each a place, the places in their order) */
type Post = readonly [number, number, number, number, number, number]
const standing = (from: number, to: number): readonly Post[] => RING_AZ.map((az) => {
  const t = (az * Math.PI) / 180, x = Math.cos(t), z = Math.sin(t), r = ringFootR(x, z), at = (k: number) => [x * (r - ROD_IN * k), PIT_Y + ROD_UP * k, z * (r - ROD_IN * k)]
  return [...at(from), ...at(to)] as unknown as Post
})
const RODS = standing(0, FOOD_AT), FOODS = standing(FOOD_AT, 1)
const LEGS: readonly Post[] = FEET.flatMap(([fx, fz]) => {
  const l = Math.hypot(fx - NET_AT.x, fz - NET_AT.z), x = (fx - NET_AT.x) / l, z = (fz - NET_AT.z) / l, [r0, y0, r1, y1, r2, y2] = LEG
  const at = (r: number, y: number) => [NET_AT.x + x * r, y, NET_AT.z + z * r]
  return [[...at(r0, y0), ...at(r1, y1)], [...at(r1, y1), ...at(r2, y2)]] as unknown as Post[]
})
/** which of the places round the fire have a skewer in them, as a way in's looked for */
const TAKEN = RING_AZ.map(() => true)
const seeRing = () => { for (let i = 0; i < TAKEN.length; i++) TAKEN[i] = COAL_STICKS.stands?.(i) ?? true }
/** how much is left between a straight piece (so round, the room it's to be left with it) and what stands there: the least of it (metres; under 0,
 * it's too near) */
function roomBy(ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number) {
  let least = Infinity
  for (let i = 0; i < RODS.length; i++) {
    if (!TAKEN[i]) continue
    const q = RODS[i], f = FOODS[i]
    least = Math.min(least, apart(ax, ay, az, bx, by, bz, q[0], q[1], q[2], q[3], q[4], q[5]), apart(ax, ay, az, bx, by, bz, f[0], f[1], f[2], f[3], f[4], f[5]) - FOOD_R + POST_R)
  }
  for (const q of LEGS) least = Math.min(least, apart(ax, ay, az, bx, by, bz, q[0], q[1], q[2], q[3], q[4], q[5]))
  return least - r - POST_R
}
/** and between one and the net on its trivet's ring, where it goes in under that; or, the tower's higher than it (item 2025), all of it over what's grilling there */
function underRing(ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number) {
  const ux = bx - ax, uz = bz - az, x = ax - NET_AT.x, z = az - NET_AT.z, a = ux * ux + uz * uz + 1e-12, b = x * ux + z * uz, h = b * b - a * (x * x + z * z - NET_R * NET_R)
  if (h <= 0) return Infinity
  const q = Math.sqrt(h), t0 = Math.max(0, (-b - q) / a), t1 = Math.min(1, (q - b) / a)
  if (t0 >= t1) return Infinity
  const y0 = ay + (by - ay) * t0, y1 = ay + (by - ay) * t1
  return Math.max(RING_Y - Math.max(y0, y1), Math.min(y0, y1) - OVER_NET) - r
}
/** and by all of it: the irons as they are now (solve: each arm open so far), gone on outward by `on`, the hand, what's in them */
function roomNow(A: Act, c: CarriedCoal | null, open: number, on: number) {
  const x = T.x + Math.sin(A.at.a) * on, z = T.z + Math.cos(A.at.a) * on, up = HAND_L + 0.1, wide = TONGS_SIZE.off + TONGS_SIZE.arm * Math.sin(open)
  let least = roomBy(H.x, H.y, H.z, H.x, H.y, H.z, HAND_ROOM)
  for (let s = -1; s < 2; s += 2) {
    const ax = x + S.x * s * wide - U.x * TONGS_SIZE.bite, ay = T.y + S.y * s * wide - U.y * TONGS_SIZE.bite, az = z + S.z * s * wide - U.z * TONGS_SIZE.bite
    const bx = x + U.x * up, by = T.y + U.y * up, bz = z + U.z * up
    least = Math.min(least, roomBy(ax, ay, az, bx, by, bz, ARM_R), underRing(ax, ay, az, bx, by, bz, ARM_R))
  }
  if (!c) return least
  hang(A)
  const h = (MODEL_LEN * c.long * HUNG.long) / 2, r = MODEL_R * c.wide * HUNG.wide, u = (1 - GRIP) * h - r, d = (1 + GRIP) * h - r
  const ax = T.x + V.x * u, ay = T.y + V.y * u, az = T.z + V.z * u, bx = T.x - V.x * d, by = T.y - V.y * d, bz = T.z - V.z * d
  return Math.min(least, roomBy(ax, ay, az, bx, by, bz, r + STICK_ROOM), underRing(ax, ay, az, bx, by, bz, r))
}
/** how many looks there have been since a frame's began */
let looks = 0
/** the least of it from `from` on to a beat's end, as it's to be done, or as soon as it's not over `most`: from the end back (most of what's in the way is
 * in it there), looked at the oftener the nearer it is (what's so far off can't be reached for so long, however quick it goes) */
function roomIn(A: Act, c: CarriedCoal | null, beat: CoalBeat, from: number, each: number, most: number) {
  let least = Infinity
  for (let k = 1; ;) {
    trace(A, beat, k)
    const open = solve(A, beat, k)
    let room = roomNow(A, c, open, 0)
    // (let go of, the arms opened off it as they go on a little)
    if (c && k >= 1) room = Math.min(room, roomNow(A, null, open + 0.35 * WIDE, A.lay.flick * each * ON_AFTER))
    looks++
    least = Math.min(least, room)
    if (least <= most || k <= from) return least
    k = Math.max(from, k - Math.max(LOOK_STEP, Math.abs(room) / (QUICK * each)))
  }
}

/** how much higher than their middle the irons may be, an arm of them turned uppermost (metres) */
const IRONS_HIGH = 0.016
/** how much is left under the trivet's ring by what goes in under it, the tips at (x, y, z), `d` out at bearing `a`: a stick gripped there, pointing `v`
 * to its near end, and the irons */
function ringOver(a: number, d: number, x: number, y: number, z: number, v: THREE.Vector3, half: number, r: number) {
  const n = (1 - GRIP) * half - r, l = (1 + GRIP) * half - r, b = a + crossOf(d), up = HAND_UP.fire / HAND_L, along = HAND_L * Math.sqrt(1 - up * up)
  return Math.min(underRing(x + v.x * n, y + v.y * n, z + v.z * n, x - v.x * l, y - v.y * l, z - v.z * l, r),
    underRing(x, y, z, x - Math.sin(b) * along, y + HAND_UP.fire, z - Math.cos(b) * along, ARM_R + IRONS_HIGH))
}
/** the sticks lying in the bed as this one's way in to it is looked for; one held over them, as it's asked about; which way it points then */
let BED: Lay[] = []
const HELD: Lay = { x: 0, z: 0, yaw: 0, y: 0, slope: 0 }, POINTS = new THREE.Vector3()
/** one let go of short of its place, by each way in (0 out: not worked out yet): how far out the tips are then, how high, how steeply it rises to the
 * end gripped */
const LET = Array.from({ length: 2 * WAYS }, () => ({ d: 0, y: 0, m: 0 }))
/**
 * That, for the tips no more than `d` out at bearing `a`, the stick pointing `yaw` from its middle to the end gripped (item 1835: the heap's high in the
 * middle: let go of at its place's own height and slope, one going to its far side went in through it): as it'd come to rest on what lies there, a little
 * over it, no lower than `low`; only as far in as it goes in so, the irons too, under the trivet's ring; and not against what stands there, if it
 * needn't be let go of much sooner for that
 */
function letGo(A: Act, a: number, d: number, yaw: number, half: number, r: number, low: number, out: { d: number; y: number; m: number }) {
  const cx = Math.cos(yaw), cz = Math.sin(yaw), n = (1 - GRIP) * half - r, l = (1 + GRIP) * half - r
  out.d = 0
  for (let m = 0; ; d -= 0.03) {
    const x = A.x + Math.sin(a) * d, z = A.z + Math.cos(a) * d
    let y = 0
    for (let k = 0; k < 2; k++) {
      const g = (GRIP * half) / Math.hypot(1, m), rest = lieAt(x - cx * g, z - cz * g, yaw, half, r, BED, PIT_LIFT)
      m = rest.slope
      y = rest.y + (m * GRIP * half) / Math.hypot(1, m)
    }
    y = Math.max(low, y + SET_DOWN)
    looks += 12
    const v = POINTS.set(cx, m, cz).normalize(), last = d < SWING_D + 0.25
    const clear = ringOver(a, d, x, y, z, v, half, r) > 0.004
    const stands = clear && roomBy(x + v.x * n, y + v.y * n, z + v.z * n, x - v.x * l, y - v.y * l, z - v.z * l, r + STICK_ROOM) < 0
    if (clear && !stands || !out.d && (clear || last)) { out.d = d; out.y = y; out.m = m }
    if (clear && !stands || last || out.d && d < out.d - 0.12) return
  }
}

/** the next stick: where it's gripped, stood in the crate as it is, the wrist for it */
function aimStick(A: Act) {
  const c = A.list[A.r.n]
  BED = COAL_STICKS.bed?.() ?? []
  for (const l of LET) l.d = 0
  A.each = A.r.each
  A.bigWas = A.big; A.big = sizeOf(A.who, NOW.sticks++).amp
  A.w0 = c.g.scale.x; A.l0 = c.g.scale.y
  V.copy(UP).applyQuaternion(c.g.quaternion)
  polar(A, T.copy(c.g.position).addScaledVector(V, (GRIP * MODEL_LEN * c.long * A.l0) / 2), A.grip)
  A.clear = A.grip.y + (c.rim ?? 0.3) + RIM_ROOM
  stickTongs(GRIP_AT, A.each, A.from, A.grip, A.lay, A.clear, TMP)
  runOf(TMP)
  gripFor(V, A.rollFrom, null, 0)
  A.roll0 = GOT.roll; A.turn0 = GOT.turn; A.slope0 = GOT.slope
  A.way = 0; A.least = Infinity; A.most = -Infinity; A.best = 0
  seeRing()
}
/** and by which way it goes in to its place, looked for a few looks a frame (or `all` that's left: it took a frame 5 ms and more at once): the nearest
 * that's clear of all that stands there; with none that is, the clearest */
function aimWay(A: Act, all: boolean) {
  const c = A.list[A.r.n]
  looks = 0
  for (; A.way < 2 * WAYS; A.way++) {
    if (!all && looks >= LOOKS) return
    const cost = layBy(A, c, A.way, A.least)
    if (cost >= A.least) continue
    const room = roomIn(A, c, 'stick', 0.74, A.each, A.most)
    if (room >= 0) { A.least = cost; A.most = 0; A.best = A.way } else if (A.least === Infinity && room > A.most) { A.most = room; A.best = A.way }
  }
  A.way = -1
  layBy(A, c, A.best, Infinity)
}
/** the `i`-th way in (either end of it can be the one gripped): where it's let go of, how fast the tips go by then and how long it's on its way after, the
 * wrist for it. What that way costs told (its way on to its place, metres; not under `least`, and nothing's worked out) */
function layBy(A: Act, c: CarriedCoal, i: number, least: number) {
  const s = i % 2 ? -1 : 1, half = (MODEL_LEN * c.long) / 2, flat = Math.hypot(1, c.slope), r = MODEL_R * c.wide
  const wx = (s * Math.cos(c.yaw)) / flat, wy = (s * c.slope) / flat, wz = (s * Math.sin(c.yaw)) / flat
  polar(A, T.set(c.tx + wx * GRIP * half, c.top + wy * GRIP * half, c.tz + wz * GRIP * half), AT)
  let left = wayIn(AT, i >> 1, A.lay)
  A.lay.above = Math.hypot(c.tx - NET_AT.x, c.tz - NET_AT.z) > NET_R + 0.1
  const end = wx * (A.x - c.tx) + wz * (A.z - c.tz) > 0 ? 0 : FAR_END
  let cost = left + end
  if (cost >= least) return cost
  // (short of it: only as far in as it's let go of over what lies there)
  const got = left > 0.02 ? LET[i] : null
  if (got) {
    if (!got.d) letGo(A, A.lay.a, A.lay.d, Math.atan2(wz, wx), half, r, Math.max(AT.y + TOSS_OVER, TOSS_Y), got)
    A.lay.d = Math.min(A.lay.d, got.d)
    left = Math.hypot(A.x + Math.sin(A.lay.a) * A.lay.d - T.x, A.z + Math.cos(A.lay.a) * A.lay.d - T.z)
    cost = left + end
    if (cost >= least) return cost
  }
  // (past what stands there on the last of its way, if it's by a good deal the nearer)
  if (left > 0.02) {
    const gx = A.x + Math.sin(A.lay.a) * A.lay.d - T.x, gz = A.z + Math.cos(A.lay.a) * A.lay.d - T.z, up = (1 - GRIP) * half - r, dn = (1 + GRIP) * half - r
    let room = Infinity
    for (let k = 1; k <= 4; k++) {
      const x = T.x + (gx * k) / 5, y = T.y + (TOSS_OVER * k) / 5, z = T.z + (gz * k) / 5
      room = Math.min(room, roomBy(x + wx * up, y + wy * up, z + wz * up, x - wx * dn, y - wy * dn, z - wz * dn, r))
    }
    if (room < 0) { cost += PAST; if (cost >= least) return cost }
  }
  c.back = s < 0
  const f = flickOf(left, A.lay.d, A.each), m = f.flick > 0 && got ? got.m : c.slope * s
  V.set(Math.cos(c.yaw) * s, m, Math.sin(c.yaw) * s).normalize()
  A.lay.flick = f.flick; A.slide = f.s
  A.lay.y = f.flick > 0 && got ? got.y : AT.y + SET_DOWN
  // (in over those by its place, not through them, the last of the way in: then down onto it)
  if (BED.length) {
    HELD.yaw = Math.atan2(V.z, V.x); HELD.slope = m; HELD.half = half; HELD.r = r
    let y = A.lay.y
    for (let n = 0; n < 5; n++) {
      const d = A.lay.d - 0.02 * n
      HELD.x = A.x + Math.sin(A.lay.a) * d - V.x * GRIP * half; HELD.z = A.z + Math.cos(A.lay.a) * d - V.z * GRIP * half
      y = Math.max(y, heightOver(HELD, BED, PIT_LIFT) + V.y * GRIP * half + 0.006)
    }
    // (no higher than goes in under the trivet's ring)
    const x = A.x + Math.sin(A.lay.a) * A.lay.d, z = A.z + Math.cos(A.lay.a) * A.lay.d
    y = Math.min(y, A.lay.y + Math.max(0, Math.min(0.07, ringOver(A.lay.a, A.lay.d, x, A.lay.y, z, V, half, r) - 0.004)))
    looks += 2
    if (!(f.flick > 0)) A.slide = Math.max(f.s, Math.sqrt((y - AT.y) / 4.9))
    A.lay.y = y
  }
  stickTongs(1, A.each, A.from, A.grip, A.lay, A.clear, TMP)
  runOf(TMP)
  gripFor(V, A.roll0, A.turn0, LAY_OFF)
  A.roll1 = GOT.roll; A.turn1 = GOT.turn; A.slope1 = GOT.slope
  return cost
}
/** the bed to be poked: down among the sticks just laid, where the last was let go of; with none, its middle; by the nearest way in that's clear, or
 * the clearest */
function aimPoke(A: Act) {
  let top = 0, n = 0
  for (let i = 0; i < A.r.n; i++) { top += A.list[i].top; n++ }
  A.poke.y = Math.min(TOSS_Y, (n ? top / n : BED_TOP) + 0.06)
  AT.a = n ? A.from.a : Math.atan2(-A.x, -A.z); AT.d = Math.min(POKE_D, n ? A.from.d : Math.hypot(A.x, A.z))
  const beat = A.r.beat
  seeRing()
  let most = -Infinity, best = 0
  // (half the ways a stick's are looked for by: as far round as the bed's sides; with none clear it's all looked through in the one frame)
  for (let i = 0; i < WAYS / 2 && most < 0; i++) {
    wayIn(AT, i, A.poke)
    const room = roomIn(A, null, beat, beat === 'go' ? 0.6 : 0, beatLength(A.r), most)
    if (room > most) { most = Math.min(0, room); best = i }
  }
  wayIn(AT, best, A.poke)
}

/**
 * Begun: whoever's at it stood at `feet` (the world's) facing `yaw`, for a portion of charcoal, or (`rake`, seconds) only the bed raked over. 'wait':
 * the irons aren't to be had just now (being used, or not there yet); 'none': no stick to be had (the crate empty, the bed full)
 */
export function beginCoal(by: 'plater' | 'owner', who: string, feet: THREE.Vector3, yaw: number, rake?: number): 'on' | 'wait' | 'none' {
  const F = COAL_STICKS.frame
  if (!F || !COAL_STICKS.keep || COAL_ROUND.by !== null || FIRE_TONGS.held || !FIRE_TONGS.hold || !FIRE_TONGS.rest?.(M)) return 'wait'
  const list = rake === undefined ? COAL_STICKS.keep() : []
  if (rake === undefined && !list.length) return 'none'
  F.updateWorldMatrix(true, false)
  M.premultiply(INV.copy(F.matrixWorld).invert())
  F.worldToLocal(T.copy(feet))
  let n = 0
  for (let i = 0; i < who.length; i++) n = (n * 31 + who.charCodeAt(i)) % 997
  const A: Act = NOW.act = {
    by, who: n, big: 1, bigWas: 1, r: startRound(list.length, COAL_ROUND.pace, rake), list, each: 1, x: T.x, z: T.z,
    rest: { a: 0, d: 0, y: 0 }, handAt: 0, restQ: new THREE.Quaternion().setFromRotationMatrix(M), rollRest: 0,
    at: newTongs(), from: newTongs(), fresh: false, grip: { a: 0, d: 0, y: 0 }, lay: { a: 0, d: 0, y: 0, flick: 0 }, clear: 0, slide: 0, poke: { a: 0, d: 0, y: 0, flick: 0 },
    roll: 0, rollFrom: 0, roll0: 0, roll1: 0, turn0: 0, turn1: 0, slope0: 0, slope1: 0, way: -1, least: 0, most: 0, best: 0, w0: 1, l0: 1, shut: 0,
    inHand: false, over: false, since: 0, shown: 0, hand: null, pin: { side: -1, at: new THREE.Vector3(), k: 0, palm: null },
  }
  // (the irons as they stand: what they're gripped by, how high the handle is, how they're rolled as a roll's counted here)
  U.set(0, 1, 0).applyQuaternion(A.restQ)
  S.set(1, 0, 0).applyQuaternion(A.restQ)
  T.setFromMatrixPosition(M).addScaledVector(U, TONGS_SIZE.bite)
  polar(A, T, A.rest)
  A.handAt = T.y + U.y * HAND_L
  axesOf(U)
  A.roll = A.rollFrom = A.rollRest = Math.atan2(S.dot(E2), S.dot(E1))
  A.from.yaw = A.at.yaw = yaw
  A.from.a = A.at.a = yaw
  COAL_ROUND.by = by
  return 'on'
}

/** whether `by`'s at it: the irons his from the round begun till they're back in their place */
export const coalOn = (by: 'plater' | 'owner') => !!NOW.act && NOW.act.by === by && !NOW.act.over
/** `by`'s round on by `dt` (the game's seconds) at their own pace; `stop`: the one in the tongs still put in, and no more after it. What's come of it
 * told */
export function stepCoal(by: 'plater' | 'owner', dt: number, pace: number, stop: boolean): CoalNews {
  const A = NOW.act
  if (!A || A.over || A.by !== by) return null
  const beat = A.r.beat
  // (one lifted out, the last of the portion, and the fire still well short of what it's kept at: on with another without the irons put down)
  const touch = stepRound(A.r, dt * pace, { pace: COAL_ROUND.pace, stop })
  if (A.way >= 0) aimWay(A, touch === 'grip')
  if (A.r.beat === beat && touch !== 'drop') {
    trace(A, beat, beatAt(A.r))
    if (touch === 'grip') {
      COAL_STICKS.gripped?.(A.list[A.r.n])
      if (!stop && A.r.n + 1 >= A.r.of && COAL_ROUND.short > 1) {
        const more = COAL_STICKS.keep?.() ?? []
        A.list.push(...more)
        A.r.of += more.length
      }
    } else if (touch === 'poke') {
      const t = A.at
      COAL_STICKS.spark?.(A.x + Math.sin(t.a) * t.d, t.y - 0.02, A.z + Math.cos(t.a) * t.d)
      if (A.r.struck >= strokesOf(A.r.poke)) return 'raked'
    }
    return null
  }
  // (a beat done: the next from just where it ended)
  const was = touch === 'drop' ? A.r.n - 1 : A.r.n, next = A.r.n
  A.r.n = was
  trace(A, beat, 1)
  solve(A, beat, 1)
  let news: CoalNews = null
  if (touch === 'drop') {
    const c = A.list[was]
    carry(A, c)
    COAL_STICKS.drop?.(c, A.slide / Math.max(0.1, pace))
    A.shut = c.wide * MODEL_R
    if (A.r.beat !== 'stick') {
      news = 'in'
      if (A.list.length > next) COAL_STICKS.leave?.(A.list.splice(next))
    }
  } else if (touch === 'taken') {
    A.inHand = true
    if (A.r.beat === 'back' && A.list.length) COAL_STICKS.leave?.(A.list.splice(0))
  }
  A.r.n = next
  A.fresh = beat === 'take'
  Object.assign(A.from, A.at)
  A.rollFrom = A.roll
  if (A.r.beat === 'stick') aimStick(A)
  else if (A.r.beat === 'go' || (A.r.beat === 'poke' && beat !== 'go')) aimPoke(A)
  if (A.r.beat !== 'stick' && touch !== 'drop') A.shut = 0
  if (touch === 'put') {
    FIRE_TONGS.hold?.(null, 0)
    COAL_ROUND.by = null
    A.inHand = false; A.over = true; A.since = 0
    return 'done'
  }
  trace(A, A.r.beat, beatAt(A.r))
  return news
}
/** the way `by` faces at it now (a yaw in the fire's frame, the bar's too); null, they're not */
export const coalYaw = (by: 'plater' | 'owner') => (coalOn(by) ? NOW.act!.at.yaw : null)

/**
 * `by`'s round put on their figure `o` (its group, moved and turned already this frame): the irons and the stick in them drawn where they are now, his
 * hand on the handle; how he leans, his other hand and the acting for his figure's next frame. `middleOf`: the owner's walker, his hands bones of his
 * skin, each drawn off its bone's origin (staff/Boss's drawnCentre: where its middle is, in the bone's own frame). Asked every frame he's drawn: a moment
 * after the round's over (`dt`, real seconds) his hand's still on its way back to where the figure has it, and none of it's left on him after. The hand's
 * put there again by his figure, last of all in its own frame (`pin`: scene/people/pinnedHand), whichever of the two comes later
 */
export function poseCoal(by: 'plater' | 'owner', o: THREE.Object3D, dt: number, middleOf?: (root: THREE.Object3D, bone: THREE.Object3D) => THREE.Vector3) {
  const A = NOW.act, F = COAL_STICKS.frame, ud = o.userData
  if (!A || !F || A.by !== by) {
    if (ud.handsKeep) { ud.handsAt = ud.handsKeep = ud.act = undefined; ud.lean = 0 }
    ud.pin = undefined
    return
  }
  const beat = A.r.beat, k = beatAt(A.r)
  let w = 1
  if (A.over) {
    A.since += dt
    w = 1 - ease(A.since / LET_GO_S)
    ud.handsAt = undefined; ud.handsKeep = undefined; ud.act = undefined
    if (w <= 0) { NOW.act = null; ud.pin = undefined; return }
  } else {
    F.updateWorldMatrix(true, false)
    const open = solve(A, beat, k)
    if (A.inHand) {
      M.compose(W.copy(T).addScaledVector(U, -TONGS_SIZE.bite), Q, ONE).premultiply(F.matrixWorld)
      FIRE_TONGS.hold?.(M, open)
      if (beat === 'stick' && A.r.held) carry(A, A.list[A.r.n])
    }
    A.pin.at.copy(H).applyMatrix4(F.matrixWorld)
    if (beat === 'take') w = span(k, 0.55, 1)
    ud.lean = A.at.lean
    ud.handsKeep = true
    HANDS.left.copy(A.pin.at)
    o.updateWorldMatrix(true, false)
    HANDS.right.set(OTHER[0], OTHER[1], OTHER[2]).applyMatrix4(o.matrixWorld)
    ud.handsAt = beat === 'take' && k < 0.25 ? undefined : HANDS
    // (the acting over it: a stick's beat to a beat of it, let on as the sticks start and off as they end)
    A.shown = Math.min(1, Math.max(0, A.shown + (beat === 'stick' ? dt : -dt) / 0.2))
    if (beat === 'stick') ACTING.t = k
    ACTING.amp = ease(A.shown) * (A.bigWas + (A.big - A.bigWas) * (beat === 'stick' ? span(k, 0, 0.2) : 1))
    ud.act = ACTING
  }
  if (!A.hand?.parent) {
    A.hand = o.getObjectByName(middleOf ? 'BossHandL' : 'handL') ?? null
    A.pin.palm = middleOf && A.hand ? middleOf(o, A.hand) : null
  }
  A.pin.k = w
  ud.pin = w > 0 ? A.pin : undefined
  pinHand(A.hand, A.pin)
}

/** dropped where it is (the shop shut on it, whoever was at it gone): the irons back in their place, what's still to go in back in the crate */
export function endCoal(by?: 'plater' | 'owner') {
  const A = NOW.act
  if (!A || (by && A.by !== by)) return
  if (!A.over) {
    COAL_STICKS.leave?.(A.list.slice(A.r.n))
    FIRE_TONGS.hold?.(null, 0)
    COAL_ROUND.by = null
  }
  NOW.act = null
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __coalAct: NOW })
