// The third cook's hands at his jobs off the fire, and what's in them (item 1829, the owner's 「優化現有的角色動作。目前的動作太過拘束、死板，尤其是正在燒烤的時候」):
// on the board with the knife and what he cuts there for the fryer, round a rice ball for the tray, at the pans' handles and the fryer's basket's with the long chopsticks in the other, under the dish
// he's made out to the serving counter and down on it, round the plates off a rack's pile into his arms and down on the stack. When each comes is game/staff/platerActs'
// and prepWork's; where the pans are kitchen/stoveMoves'; here where all of it is this frame, worked out in his own frame from where he stands and where the shop has the
// pans, the piles and the counters, his hands on it exactly: what's in them is drawn from the same (GuestBar3D: his stack, his dishes; what's on the board, his figure).
// (The plates came into his hands of themselves and flew off them onto the stack, a dish he'd made was nowhere till it stood on the counter, his hands hung over the
// boiling oil and chopped at a bare board.) Nothing's made a frame.
import * as THREE from 'three'
import { easeOf } from '@/game/staff/acting'
import type { Said } from '@/game/staff/crewActs'
import type { BunchPhase } from '@/game/staff/skewerBunch'
import { boardOut, boardRound, dishApart, DISH_DOWN_S, DISH_NEXT_S, dishUp, downWith, handAt, HANDS, newShift, newSticks, platerBendsAt, PLATES, platerSays, roundShelf, SHIFT_S, sticksAt, sticksSeen, upWith,
  type HandAt, type PlaterNow, type Shift, type Ware } from '@/game/staff/platerActs'
import { newPrep, planPrep, prepAt, prepCarried, PREP_OF, prepTipped, TIPPED, type PrepKind, type PrepPart } from '@/game/staff/prepWork'
import { BALL_AT, ballAt, newBall } from '@/game/staff/riceBall'
import { caseGrip, caseLid } from '@/game/staff/counterRound'
import { holdsLid } from '@/shops/grill/kitchen/counterStore'
import type { Cookware } from '@/data/kitchenDishes'
import { SHAPE_EACH } from '@/game/kitchen/rice'
import { prepSeconds } from '@/game/kitchen/station'
import { passClash, passFree, passWide } from '@/game/service/passSpots'
import { lowToBring, platesToBring } from '@/game/service/plates'
import { PLATE_DIMS, plateHides, type PlateKind } from '@/game/service/plateSize'
import { stackHeights, stackOf } from '@/game/service/plateKinds'
import { cookingAt, LOW_RACK, ONIGIRI_TRAY, PLATE_RACK, PLATING } from '@/shops/grill/bar'
import { KNIFE_PITCH } from '@/scene/people/cooksKnife'
import { STICKS_LONG } from '@/scene/people/cookingSticks'
import { LOW_EDGE, lowPileOf, PER_RACK, pileOf } from '@/shops/grill/kitchen/PlateRack'
import { BASKET, basketNow, basketPlace, PANS, panPlace, pansNow, RACK_AT, wareOf } from '@/shops/grill/kitchen/stoveMoves'
import { STAFF_SCALE } from './fixedSizes'
import { riceBowlGoes, riceBowlOff } from './riceBowl'
import { pourOver } from './pourRound'
import { cornered, turnBy } from './service'
import { coverPlate, showKind } from '@/shops/grill/kitchen/plateWare'
import { LIFT, skewersGo } from './skewersGo'
import { SERVER_SPEED } from './walking'

/** what he's at, as GuestBar3D has it (its platerRun) */
export type PlaterRun = { phase: string; t: number; len: number; yaw: number; n: number; src?: 'low' | 'rack'
  /** (item 1890) the plates in his hands, which kind each is, the bottom one first */
  kinds?: PlateKind[] }
/** the dish he's making (its kitchenJob) */
export type PlaterJob = { guest: number; seat: number; id: string; of: number; more: { guest: number; seat: number }[]; takeout?: boolean }
/** what of the shop he's at it by: a thing of it by its name; the top of the plating place's stack and a row of the serving counter (the bar's frame), whether that row's
 * free, the way a dish lies there; the stack of plates that goes about with him, the rice ball he shapes, the skewers and the bowl of rice he washes; how high the sink's top is (the bar's frame); whether what's on the
 * board is of the figure that's out (StaffFigure's `board`: the owner's, standing in, has none) */
export type PlaterShop = {
  mark: (name: string) => THREE.Object3D | null | undefined
  stackAt: THREE.Vector3
  pass: (row: number, out: THREE.Vector3) => THREE.Vector3
  free: (row: number) => boolean
  lies: (seat: number) => number
  stack: THREE.Object3D | null
  ball: THREE.Object3D | null
  bunch: THREE.InstancedMesh | null
  bowl: THREE.Object3D | null
  sinkTop: () => number
  board: boolean
}
/** a dish on its way in his hands (the bar's frame), as the counter's and the trays' are drawn (KitchenDishes) */
export type HeldDish = { key: string; id: string; at: THREE.Vector3; yaw: number }

const clamp01 = (k: number) => Math.min(1, Math.max(0, k))
const soft = (k: number) => { const x = clamp01(k); return x * x * (3 - 2 * x) }
/** half as big as a hand is round, up over what it's on (his own units) */
const PALM = 0.068
/** whether something's before him (his own frame), not off to a side of him or behind: he's turned to it, his hands go out to it */
const before = (v: THREE.Vector3) => v.z > 0.5 * Math.hypot(v.x, v.z)

const V = new THREE.Vector3(), W = new THREE.Vector3(), P = new THREE.Vector3(), H = new THREE.Vector3(), Q = new THREE.Quaternion(), F = new THREE.Vector3(), TO = new THREE.Vector3()
/** his own right hand (at -x of him) and his left, in his own frame; the way the chopsticks go up from their tips to the right one */
const R = new THREE.Vector3(), L = new THREE.Vector3(), UPWARD = new THREE.Vector3()
/** out of the world into his own frame, and back; his own into the bar's; a station's (a rack's, a counter's) into his own */
const OWN = new THREE.Matrix4(), TO_WORLD = new THREE.Matrix4(), TO_BAR = new THREE.Matrix4(), OF_BAR = new THREE.Matrix4(), AT = new THREE.Matrix4()
const HANDS_AT = { left: new THREE.Vector3(), right: new THREE.Vector3() }, SEEN = new THREE.Vector3(), STICKS = { k: 0, tip: new THREE.Vector3() }
const SAID: Said = { id: 'take', t: 0, amp: 1, free: 0, freeL: 0, side: 1 }, NOW: PlaterNow = { phase: '', t: 0, of: 0, near: 0, ware: null, yaw: 0, prep: null }
const RIGHT = newShift(), LEFT = newShift(), TIPS = newSticks()

/** the start of a frame of him (his walker's userData): let go of whatever he was at */
export function platerBegins(ud: Record<string, unknown>) { ud.handsKeep = ud.act = ud.look = ud.sticks = ud.knife = ud.board = ud.scrub = undefined }
/** how far he's bent over what he's at, on its way to `to` (radians): put on and taken off in one frame, he snapped to it */
let bent = 0, bentAt = platerBendsAt('')
export const platerLeans = (to: number, dt: number) => (bent += (to - bent) * (1 - Math.exp(-9 * dt)))
/** and where he's bent, on its way to `to` likewise */
export const platerLeansAt = (to: number, dt: number) => (bentAt += (to - bentAt) * (1 - Math.exp(-9 * dt)))

// ---- by the stove and the fryer (their own frames, stoveMoves': +x to his right, +z toward him, 0 the counter's top)

/** a hand's middle at the least over the counter there; on its edge before him (either side); over the crock of long chopsticks; at the burner's knob */
const PLACE = {
  stove: { mark: 'stove-top', low: 0.116, edge: new THREE.Vector3(0.28, 0.116, 0.56) }, fryer: { mark: 'fryer-top', low: 0.1, edge: new THREE.Vector3(0.24, 0.1, 0.34) },
} as const
const CROCK = new THREE.Vector3(-0.03, 0.33, -0.27), KNOB = new THREE.Vector3(0.125, 0.135, 0.12)
/** which way the long chopsticks come up from a pan to his hand */
const SLANT: Record<'fry' | 'square', THREE.Vector3> = { fry: new THREE.Vector3(0.5, 0.55, 0.67).normalize(), square: new THREE.Vector3(0.62, 0.5, 0.6).normalize() }
/** where a dish is as it's turned out: under the pan's lip, over the counter between the stove and him; on the draining rack; at the board, over it in his left hand, the
 * second of two in his right (his own frame) */
const MADE: Record<Ware, THREE.Vector3> = { fry: new THREE.Vector3(0.06, 0.25, 0.06), square: new THREE.Vector3(0.06, 0.25, 0.06), pot: new THREE.Vector3(0.06, 0.25, 0.06), basket: RACK_AT }
const ON_BOARD = { left: new THREE.Vector3(0.07, 0.755, 0.42), right: new THREE.Vector3(-0.1, 0.755, 0.42) }

/** one of his hands (`side`: 1 his right) at `at` by the stove or the fryer, into `out` (his own frame) */
function placeAt(ware: Ware, at: HandAt, side: 1 | -1, t: number, out: THREE.Vector3): THREE.Vector3 {
  const st = ware === 'basket' ? PLACE.fryer : PLACE.stove
  if (at === 'dish') return out.copy(side > 0 ? UNDER_R : UNDER_L)
  if (at === 'grip') { if (ware === 'basket') basketPlace(BASKET, P, Q, out); else panPlace(ware, PANS.held, P, Q, out) }
  // (none to be drawn off: it stood by already)
  else if (at === 'aside' && !PANS.wasBy) panPlace('fry', PANS.by, P, Q, out)
  else if (at === 'crock') out.copy(CROCK)
  else if (at === 'knob') out.copy(KNOB)
  else if (at === 'sticks' && (ware === 'fry' || ware === 'square')) {
    panPlace(ware, PANS.held, P, Q, H)
    sticksAt(ware, t, TIPS)
    out.set(P.x + TIPS.x, P.y + 0.006 + TIPS.y, P.z + TIPS.z).applyMatrix4(AT)
    return out.addScaledVector(V.copy(SLANT[ware]).transformDirection(AT), STICKS_LONG)
  } else { out.copy(st.edge); out.x *= side }
  out.y = Math.max(out.y, st.low)
  return out.applyMatrix4(AT)
}
/** ... as it is on its way from one of them to the next, up a little over what's between */
function handOf(ware: Ware, s: Shift, side: 1 | -1, t: number, out: THREE.Vector3) {
  placeAt(ware, s.at, side, t, out)
  if (s.k >= 1) return
  placeAt(ware, s.was, side, t, W)
  const e = soft(s.k), up = 0.5 * Math.min(0.24, W.distanceTo(out)) * e * (1 - e)
  out.lerpVectors(W, out, e)
  out.y += up
}
/** his two hands at a dish in `ware`, `t` s into its `of` (and on, past its end) */
function atPans(ware: Ware, t: number, of: number, shop: PlaterShop, ud: Record<string, unknown>): boolean {
  const st = ware === 'basket' ? PLACE.fryer : PLACE.stove, m = shop.mark(st.mark)?.parent
  if (!m) return false
  AT.multiplyMatrices(OWN, m.matrixWorld)
  if (!before(V.setFromMatrixPosition(AT))) return false
  if (ware === 'basket') basketNow(cookingAt('fryer')); else pansNow(cookingAt('stove'))
  const h = HANDS[ware]
  handAt(h.right, t, of, RIGHT); handAt(h.left, t, of, LEFT)
  underDishes(ware, t, of)
  handOf(ware, RIGHT, 1, t, R); handOf(ware, LEFT, -1, t, L)
  // (the long chopsticks: up out of their crock, over to the pan aslant, and back)
  if (ware === 'fry' || ware === 'square') {
    const k = sticksSeen(ware, t, of)
    if (k > 0.001) {
      const over = RIGHT.at === 'sticks' ? soft(RIGHT.k) : RIGHT.was === 'sticks' ? 1 - soft(RIGHT.k) : 0
      UPWARD.copy(SLANT[ware]).transformDirection(AT)
      UPWARD.x *= over; UPWARD.z *= over; UPWARD.y += 1 - over
      STICKS.k = k
      STICKS.tip.copy(R).addScaledVector(UPWARD.normalize(), -STICKS_LONG).applyMatrix4(TO_WORLD)
      ud.sticks = STICKS
    }
  }
  if (t <= of) {
    if (ware === 'basket') basketPlace(BASKET, P, Q, H); else panPlace(ware, PANS.held, P, Q, H)
    ud.look = SEEN.copy(P).applyMatrix4(m.matrixWorld)
  }
  return true
}

// ---- the dish he's made, from there into his arms and out to the serving counter

/** one's middle in his arms as he goes with it; how high he has it over a counter, his hands under it, and over the stove's as he's stood at it (his own units) */
const CARRY = { y: 0.43, z: 0.41 }, CLEAR = 0.13, OVER_TOP = 0.73
/** where each is off that by how many there are: before him; one in each hand; the third on his left forearm (and the pot's second on his right one, till his left's free of the pot) */
const SPREAD: readonly (readonly (readonly [x: number, y: number, z: number])[])[] = [[[0, 0, 0]], [[-0.1, 0, 0], [0.1, 0, 0]], [[-0.1, 0, 0], [0.1, 0, 0], [0.235, 0.015, -0.14]]]
const RIGHT_ARM = [-0.235, 0.015, -0.14] as const
/** half as wide as what it lies on is (across him): the omurice's oval, the soup's bowl, the round plate */
const HALF: Record<Cookware, number> = { fry: 0.123, square: 0.084, pot: 0.051, basket: 0.084, board: 0.084 }
/** a portion of it: whose; still his; the counter's row it's to go down on and how far down (0..1); in his right hand, his left, on his left forearm; how long that hand's had it
 * (s); where it is, his own frame */
type Portion = { guest: number; on: boolean; row: number; k: number; hand: 0 | 1 | 2; had: number; at: THREE.Vector3 }
const PORTIONS: Portion[] = [0, 1, 2].map(() => ({ guest: -1, on: false, row: -1, k: 0, hand: 0, had: 0, at: new THREE.Vector3() }))
let of1: PlaterJob | null = null, portions = 0
/** under his two hands' dishes, where they are now (his own frame) */
const UNDER_R = new THREE.Vector3(), UNDER_L = new THREE.Vector3()
/** those to be drawn: in his hands now */
const DISHES: HeldDish[] = PORTIONS.map((_, i) => ({ key: `plater:dish:${i}`, id: '', at: new THREE.Vector3(), yaw: 0 }))
let shown = 0
/** what's in his hands this frame, after the counter's own (`list`: GuestBar3D's movingDishes) */
export function platerDishes(list: HeldDish[]) { for (let i = 0; i < shown; i++) list.push(DISHES[i]) }
/** the counter's row a customer's portion is down on, out of his hand (-1: not down yet) */
export function platerRow(guest: number): number {
  for (let i = 0; i < portions; i++) if (PORTIONS[i].guest === guest && PORTIONS[i].k >= 1) return PORTIONS[i].row
  return -1
}
/** whether one of his is on its way down onto that spot of it, or in the way there (nobody else's bowls to be set there) */
export function platerHas(row: number): boolean {
  for (let i = 0; i < portions; i++) if (PORTIONS[i].on && passClash(PORTIONS[i].row, row)) return true
  return false
}

/** whose they are: his job's, a new one's as it's begun */
function whose(j: PlaterJob) {
  if (of1 !== j) {
    of1 = j
    portions = Math.min(PORTIONS.length, 1 + j.more.length)
    for (let i = 0; i < portions; i++) {
      const p = PORTIONS[i]
      p.guest = i ? j.more[i - 1].guest : j.guest
      p.row = -1; p.k = 0; p.hand = i as 0 | 1 | 2; p.had = 1
    }
  }
  for (let i = 0; i < portions; i++) {
    const p = PORTIONS[i]
    p.on = p.guest === j.guest
    for (let k = 0; !p.on && k < j.more.length; k++) p.on = p.guest === j.more[k].guest
  }
}
/** (item 2028) with a dish the owner's to taste: on the way to him with it, held out to him, a little further out and up; then on to the sink, up over its edge, and down into it */
const HANDED: ReadonlySet<string> = new Set(['toTaste', 'tasted', 'toLeave', 'left']), OFFERED = { up: 0.03, out: 0.06, s: 0.4 }, SUNK = { over: 0.05, down: 0.16, out: 0.12, s: 0.45 }
function handing(pl: PlaterRun, j: PlaterJob, ware: Cookware, shop: PlaterShop) {
  const { phase, t } = pl, last = pl.len / SERVER_SPEED - t
  let high = CARRY.y, out = 0
  if (phase === 'toTaste') high += (OVER_TOP - CARRY.y) * lowering(pl)
  else if (phase === 'tasted') { const k = soft(t / OFFERED.s); high += OFFERED.up * k; out = OFFERED.out * k }
  else {
    const rim = F.set(0, shop.sinkTop(), 0).applyMatrix4(OF_BAR).y + SUNK.over, over = Math.max(0, rim - CARRY.y)
    if (phase === 'toLeave') { const back = 1 - soft(t / OFFERED.s); high += Math.max(OFFERED.up * back, over * soft(1 - last / 0.6)); out = OFFERED.out * back }
    else { const k = soft(t / SUNK.s); high += over - (SUNK.over + SUNK.down) * k; out = SUNK.out * soft(t / (SUNK.s * 0.6)) }
  }
  held(high, 1)
  PORTIONS[0].at.z += out
  under(ware, 1)
  R.copy(UNDER_R); L.copy(UNDER_L)
  draw(j, pl.yaw)
}
/** where they are held, `high` up (his own frame), the pot's second so far over from his right arm into his left hand (`apart`) */
function held(high: number, apart: number) {
  for (let i = 0; i < portions; i++) {
    const s = SPREAD[portions - 1][i], p = PORTIONS[i]
    p.at.set(s[0], high + s[1], CARRY.z + s[2])
    if (i === 1 && apart < 1) {
      p.at.set(RIGHT_ARM[0] + (s[0] - RIGHT_ARM[0]) * apart, high + RIGHT_ARM[1] + (s[1] - RIGHT_ARM[1]) * apart + 0.24 * apart * (1 - apart), CARRY.z + RIGHT_ARM[2] + (s[2] - RIGHT_ARM[2]) * apart)
    }
  }
}
/** where they are as they're made and taken up, `t` s into `of` (and on past its end), and his hands under them */
function underDishes(ware: Cookware, t: number, of: number) {
  held(OVER_TOP, dishApart(ware, t - of))
  const u = dishUp(ware, t, of)
  for (let i = 0; i < portions; i++) {
    const p = PORTIONS[i]
    if (u >= 1) continue
    if (ware === 'board') W.copy(portions > 1 && !i ? ON_BOARD.right : ON_BOARD.left)
    else {
      W.copy(MADE[ware])
      // (side by side on the rack)
      if (ware === 'basket') W.z += (i - (portions - 1) / 2) * 0.09
      W.applyMatrix4(AT)
      if (ware === 'pot' && i) W.add(V.set(p.at.x - SPREAD[portions - 1][0][0], p.at.y - OVER_TOP, p.at.z - CARRY.z))
    }
    p.at.lerpVectors(W, p.at, Math.max(0, u))
  }
  under(ware, ware === 'board' ? 1 : LEFT.at === 'dish' ? soft(LEFT.k) : 0)
}
/** his hands under them, both under one (`both` so far: his left come to it), or one under each */
function under(ware: Cookware, both: number) {
  const a = PORTIONS[0].at
  if (portions === 1) {
    const w = Math.max(PALM, 0.86 * HALF[ware])
    UNDER_R.set(a.x - 0.017 - (w - 0.017) * both, a.y - 0.058, a.z - 0.058 + 0.053 * both)
    UNDER_L.set(a.x + w, a.y - 0.058, a.z - 0.005)
  } else {
    UNDER_R.copy(a); UNDER_R.y -= 0.058; UNDER_R.z -= 0.01
    UNDER_L.copy(PORTIONS[1].at); UNDER_L.y -= 0.058; UNDER_L.z -= 0.01
  }
}
/** all of them to be drawn this frame, or `only` one */
function draw(j: PlaterJob, yaw: number, shop: PlaterShop | null = null, only = -1) {
  shown = 0
  for (let i = 0; i < portions; i++) {
    const p = PORTIONS[i]
    if (!p.on || (only >= 0 && i !== only)) continue
    const d = DISHES[shown++]
    d.id = j.id
    d.at.copy(p.at).applyMatrix4(TO_BAR)
    d.yaw = shop && p.k > 0 ? turnBy(yaw, shop.lies(p.guest === j.guest ? j.seat : seatOf(j, p.guest)), soft(p.k)) : yaw
  }
}
const seatOf = (j: PlaterJob, guest: number) => { for (let k = 0; k < j.more.length; k++) if (j.more[k].guest === guest) return j.more[k].seat; return j.seat }

/** what's carried by a counter lifted over its top (skewersGo's LIFT) */
const gone = (pl: PlaterRun) => Math.min(pl.len, pl.t * SERVER_SPEED)
const rising = (pl: PlaterRun) => soft((LIFT.up - (pl.len - gone(pl) - LIFT.end)) / LIFT.up)
const lowering = (pl: PlaterRun) => soft((LIFT.down - (gone(pl) - LIFT.hold)) / LIFT.down)

/** on the way to the counter with it */
function carrying(pl: PlaterRun, j: PlaterJob, ware: Cookware, shop: PlaterShop) {
  const top = shop.pass(0, F).applyMatrix4(OF_BAR).y + CLEAR
  const high = CARRY.y + Math.max((OVER_TOP - CARRY.y) * lowering(pl), (top - CARRY.y) * rising(pl))
  held(high, dishApart(ware, pl.t))
  under(ware, 1)
  R.copy(UNDER_R); L.copy(UNDER_L)
  draw(j, pl.yaw)
}
/** a hand off a portion it's put down: from under it to its near rim (or, both on the one, to either side of it), up over the counter's top */
function offIt(p: Portion, ware: Cookware, side: 1 | -1, out: THREE.Vector3) {
  const e = soft(p.k), one = portions === 1, w = HALF[ware]
  const x = one ? -side * (Math.max(PALM, 0.86 * w) * (1 - e) + (w + 0.04) * e) : 0
  out.set(p.at.x + x, p.at.y - 0.058 + (PALM + 0.058) * e, p.at.z + (one ? -0.005 - 0.015 * e : -0.01 - (w + 0.02) * e))
}
/** stood at the counter, down on it: each at a spot of its own as there's one free, the one in his right hand first */
function setting(pl: PlaterRun, j: PlaterJob, ware: Cookware, dt: number, shop: PlaterShop) {
  const top = shop.pass(0, F).applyMatrix4(OF_BAR).y
  held(top + CLEAR, 1)
  let right: Portion | null = null, left: Portion | null = null, last = 1
  for (let i = 0; i < portions; i++) {
    const p = PORTIONS[i]
    if (!p.on) continue
    // (the one on his arm taken in his right hand once that's free)
    if (p.hand === 2 && !right && !(PORTIONS[0].on && PORTIONS[0].hand === 0)) { p.hand = 0; p.had = 0 }
    p.had += dt
    // (item 1965: a round plate beside another in a row, the omurice's oval the whole of one)
    if (p.row < 0 && p.had > SHIFT_S && last > DISH_NEXT_S / DISH_DOWN_S) p.row = passFree(passWide(j.id), (r) => shop.free(r) && !platerHas(r))
    if (p.row >= 0) {
      p.k = Math.min(1, p.k + dt / DISH_DOWN_S)
      const e = soft(p.k)
      p.at.lerp(shop.pass(p.row, F).applyMatrix4(OF_BAR), e)
      p.at.y += 0.12 * e * (1 - e)
    }
    last = p.row >= 0 ? p.k : 1
    if (p.hand === 0) right = p; else if (p.hand === 1) left = p
  }
  // (a hand with nothing left in it on the counter's edge)
  if (portions === 1 && right) { offIt(right, ware, 1, R); offIt(right, ware, -1, L) } else {
    if (right) offIt(right, ware, 1, R); else R.set(-0.2, top + PALM, 0.38)
    if (left) offIt(left, ware, -1, L); else L.set(0.2, top + PALM, 0.38)
  }
  draw(j, pl.yaw, shop)
  return right !== null || left !== null
}

// ---- what he makes ready at the board before the fryer (game/staff/prepWork)

/** what's on the board and in his hands this frame; what he's made there, for which job (his till it's in the basket) */
const PREP = newPrep(), KNIFE = { k: 0, down: 0, yaw: 0, roll: 0, low: 0 }
let made: { job: PlaterJob; kind: PrepKind; n: number; plan: PrepPart[] } | null = null
/** the frame he stands in square to the board (prepWork's), in the frame of the place he stands at (Decor's prep-front: +z out from the counter) */
const SQUARE = new THREE.Matrix4().makeRotationY(Math.PI).scale(V.setScalar(2 * STAFF_SCALE))
/** a place of PREP's out of that frame (AT) into his own */
const turned = (p: { x: number; y: number; z: number }) => { V.set(p.x, p.y, p.z).applyMatrix4(AT); p.x = V.x; p.y = V.y; p.z = V.z }
/** his hands where PREP has them, and what's in them and on the board */
function atIt(ud: Record<string, unknown>, lying: THREE.Object3D | null | undefined) {
  const { knife, sticks } = PREP
  R.copy(PREP.right); L.copy(PREP.left)
  ud.board = PREP.piece
  if (knife.k > 0) {
    KNIFE.k = knife.k; KNIFE.yaw = knife.yaw; KNIFE.roll = knife.roll; KNIFE.low = knife.low; KNIFE.down = (knife.tip - KNIFE_PITCH) / (Math.PI / 2 - KNIFE_PITCH)
    ud.knife = KNIFE
  }
  if (sticks.k > 0) { STICKS.k = sticks.k; STICKS.tip.copy(sticks.tip).applyMatrix4(TO_WORLD); ud.sticks = STICKS }
  // (the counter's own knife while it's in his hand)
  if (lying) lying.visible = PREP.lies
  ud.look = SEEN.copy(PREP.look).applyMatrix4(TO_WORLD)
}
/** at the board with it, `t` s in. False with none of it to be seen (the owner's figure), or not turned to the board yet */
function preparing(j: PlaterJob, t: number, shop: PlaterShop, ud: Record<string, unknown>, lying: THREE.Object3D | null | undefined): boolean {
  const kind = PREP_OF[j.id], m = shop.mark('prep-front')
  if (!kind || !m || !shop.board) return false
  if (made?.job !== j) { const n = 1 + j.more.length; made = { job: j, kind, n, plan: planPrep(kind, n, prepSeconds(j.id, n)) } }
  AT.multiplyMatrices(OWN, m.matrixWorld).multiply(SQUARE)
  if (!before(V.set(0, 0, 0.4).applyMatrix4(AT))) return false
  prepAt(kind, made.n, made.plan, t, PREP)
  // (still turning square to it)
  const e = AT.elements, by = Math.atan2(e[8], e[10])
  if (Math.abs(by) + Math.abs(e[12]) + Math.abs(e[14]) > 1e-4) {
    for (let i = 0; i < PREP.piece.length; i++) { const p = PREP.piece[i]; if (p.k > 0) { turned(p); p.turn += by } }
    turned(PREP.right); turned(PREP.left); turned(PREP.look); turned(PREP.sticks.tip)
    PREP.knife.yaw += by
  }
  atIt(ud, lying)
  ud.prep = undefined
  NOW.prep = PREP
  return true
}
/** a basket's floor over its own middle, along its upright (the fryer's own frame) */
const BASKET_FLOOR = 0.002
/** at the fryer with it, `t` s in: into the basket out of his left hand (his right on the basket's grip, if he's turned to it: `there`) */
function tipping(t: number, there: boolean, ud: Record<string, unknown>) {
  if (!made) return
  if (there) {
    basketPlace(BASKET, P, Q, H)
    P.addScaledVector(V.set(0, 1, 0).applyQuaternion(Q), BASKET_FLOOR).applyMatrix4(AT)
    prepTipped(made.kind, made.n, t, P, L, PREP)
    PREP.right.x = R.x; PREP.right.y = R.y; PREP.right.z = R.z
  } else prepCarried(made.kind, made.n, PREP)
  atIt(ud, null)
}

// ---- a rice ball for the counter's case (game/staff/riceBall)

/** the case's three places, how one stands there (kitchen/PrepCounter: it draws as many as there are in it); a thing's way toward the back of the counter; the counter's frame
 * in the bar's */
const TRAY = ['prep-tray0', 'prep-tray1', 'prep-tray2'] as const, BACKWARD = new THREE.Vector3(0, 0, -1), COUNTER = new THREE.Matrix4(), TURN = new THREE.Matrix4()
/** the one in his hands (heldRice's): which of the case's it's to be; for how many frames yet it's left there once it's down (the case draws its own a frame after its count's up) */
const BALL = newBall(), HELD = { nth: -1, left: 0 }, LEFT_THERE = 2
/** whether the one he's just set down is still to be left where it is */
const lingers = () => HELD.nth >= 0 && HELD.nth < ONIGIRI_TRAY.n && HELD.left-- > 0
/** none in his hands */
function letGo(b: THREE.Object3D | null) {
  if (HELD.nth < 0 || lingers()) return
  HELD.nth = -1
  if (b) b.visible = false
}
/** (item 1972) the case's glass side lifted over onto its roof by his right hand, before the first of them, or let down again after the last, `t` s into it; his other as he has it to begin on one.
 * False with no case there, or not turned to the counter yet */
const LID_AT = [0, 0, 0]
function casing(t: number, opens: boolean, shop: PlaterShop, ud: Record<string, unknown>): boolean {
  const m = shop.mark('prep-front'), g = shop.mark('prep-board')?.parent, to = shop.mark(TRAY[0])
  if (!m || !g || !to) return false
  AT.multiplyMatrices(OWN, m.matrixWorld).multiply(SQUARE)
  if (!before(V.set(0, 0, 0.4).applyMatrix4(AT))) return false
  ballAt(opens ? 0 : 1, V.setFromMatrixPosition(to.matrixWorld).applyMatrix4(TURN.copy(m.matrixWorld).multiply(SQUARE).invert()), BALL)
  R.copy(BALL.right).applyMatrix4(AT)
  L.copy(BALL.left).applyMatrix4(AT)
  holdsLid(caseLid(t, opens, LID_AT))
  H.fromArray(LID_AT).applyMatrix4(AT.multiplyMatrices(OWN, g.matrixWorld))
  R.lerp(H, caseGrip(t, opens))
  ud.look = SEEN.copy(H).applyMatrix4(TO_WORLD)
  return true
}
/** shaping one at the board, `t` s in. False with no place for it, or not turned to the counter yet */
function shaping(t: number, shop: PlaterShop, ud: Record<string, unknown>): boolean {
  const b = shop.ball, m = shop.mark('prep-front'), u = t / SHAPE_EACH
  // (item 1972: the case left open beside him till the last of them's in)
  holdsLid(1)
  // (which: the next there's a place for, the count gone down since he began (the second cook's been at them); the one he has once he's off to the case with it)
  const nth = HELD.nth >= 0 && u > BALL_AT.off ? HELD.nth : ONIGIRI_TRAY.n, to = nth < TRAY.length ? shop.mark(TRAY[nth]) : null
  if (!b || !m || !to) return false
  AT.multiplyMatrices(OWN, m.matrixWorld).multiply(SQUARE)
  if (!before(V.set(0, 0, 0.4).applyMatrix4(AT))) return false
  ballAt(u, V.setFromMatrixPosition(to.matrixWorld).applyMatrix4(TURN.copy(m.matrixWorld).multiply(SQUARE).invert()), BALL)
  if (HELD.nth === nth || !lingers()) {
    HELD.nth = nth; HELD.left = LEFT_THERE
    // (square to the counter, given a little between his palms; within that rolled over before him, his front to the counter's back, and turned as it's to stand)
    COUNTER.multiplyMatrices(TO_BAR, OWN).multiply(m.matrixWorld)
    b.quaternion.setFromRotationMatrix(TURN.extractRotation(COUNTER))
    b.position.copy(BALL.ball).applyMatrix4(AT).applyMatrix4(TO_BAR)
    b.scale.set(1 - 0.1 * BALL.press, 1 + 0.05 * BALL.press, 1 + 0.05 * BALL.press).multiplyScalar(Math.max(BALL.k, 1e-3))
    b.visible = BALL.k > 0.01
    const ball = b.children[0]
    ball.quaternion.setFromAxisAngle(BACKWARD, BALL.roll).multiply(to.quaternion)
    ball.children[0].visible = !BALL.nori
    ball.children[1].visible = BALL.nori
  }
  R.copy(BALL.right).applyMatrix4(AT)
  L.copy(BALL.left).applyMatrix4(AT)
  ud.look = SEEN.copy(BALL.ball).applyMatrix4(AT).applyMatrix4(TO_WORLD)
  return true
}

// ---- what he makes at the board: put together there, onto its plate in his left hand

/** his two hands on the board, clear of the rice balls and the knife at its back (the counter's own frame: Decor's PrepCounter) */
const STRIP = { x: 0.47, y: 1.144, z: 0.27 }
function atBoard(j: PlaterJob, t: number, shop: PlaterShop): boolean {
  const m = shop.mark('prep-board')?.parent
  if (!m) return false
  AT.multiplyMatrices(OWN, m.matrixWorld)
  if (!before(V.set(STRIP.x, STRIP.y, STRIP.z).applyMatrix4(AT))) return false
  const of = j.of, round = Math.max(0, boardRound(t)), u = round - Math.floor(round), closed = easeOf('hit', clamp01(u / 0.42)) * (1 - soft((u - 0.58) / 0.42))
  R.set(STRIP.x + 0.12 - 0.042 * closed, STRIP.y + 0.012 * (1 - closed), STRIP.z).applyMatrix4(AT)
  L.set(STRIP.x - 0.12 + 0.042 * closed, STRIP.y + 0.012 * (1 - closed), STRIP.z).applyMatrix4(AT)
  const out0 = boardOut(0, of), out1 = portions > 1 ? boardOut(1, of) : Infinity
  underDishes('board', t, of)
  const first = portions - 1 > 0 ? 1 : 0
  if (t > out0) {
    // (the first in his left hand as they part; his right on with it: from the board up over the plate and back)
    const e = soft((t - out0) / SHIFT_S), end = portions > 1 ? out1 : of - 0.62
    H.copy(PORTIONS[first].at); H.y -= 0.058; H.z -= 0.01
    L.lerp(H, e)
    if (portions === 1) {
      H.copy(PORTIONS[0].at); H.x -= 0.06; H.y += 0.1; H.z -= 0.03
      R.lerp(H, closed * e * (1 - soft((t - end) / 0.2)))
    }
    const last = soft((t - end) / SHIFT_S)
    if (portions > 1) { H.copy(PORTIONS[0].at); H.y -= 0.058; H.z -= 0.01 } else H.copy(UNDER_R)
    R.lerp(H, last)
    // (both under it, as it's taken up into his arms)
    const both = soft((t - of + 0.45) / 0.3)
    if (portions === 1) L.lerp(UNDER_L, both)
  }
  if (t > out0) draw(j, NOW.yaw, null, t > out1 ? -1 : first)
  return true
}

// ---- the plates: off a pile into his arms, and down onto another

/** his hands by a stack's foot in his arms (under it), and round it by its rims on a pile (up from its foot, back toward him), his own units */
// (item 2012: under the near half of it, as far out as his arms go)
const UNDER = { x: 0.13, y: -0.064, z: -0.12 }, RIM = { x: 0.03, y: 0.02, z: -0.09 }
const IN_ARMS = new THREE.Vector3(0, 0.4243, 0.4)
/** a round plate he carries, its radius (his own units) */
const HELD_R = PLATE_DIMS.round.w / 2 / STAFF_SCALE
/** (item 1890) where his hands are on a pile he takes up or puts down, across and toward him from its middle, and how far its edge is from its middle that way (his own
 * units): round a round one's sides; at the near edge of one with corners, which lies its length across before him, and that much further from him in his arms */
const GRIP = { x: HELD_R + RIM.x, z: RIM.z, deep: HELD_R }
function gripOn(kind: PlateKind) {
  const flat = cornered(kind)
  GRIP.deep = flat ? PLATE_DIMS[kind].w / 2 / STAFF_SCALE : HELD_R
  GRIP.x = flat ? UNDER.x : HELD_R + RIM.x
  GRIP.z = flat ? -GRIP.deep - 0.012 : RIM.z
  IN_ARMS.z = 0.4 + GRIP.deep - HELD_R
}
/** a pile on a rack: where the lowest of those he takes off it, or puts on it, lies (the bar's frame), how high over its shelf (his own units); under another shelf, and that
 * one's front edge (the bar's frame). (Item 1890: its plates the size of those he carries: they were half as large again) */
type Pile = { at: THREE.Vector3; over: number; roofed: boolean; edge: THREE.Vector3 }
const newPile = (): Pile => ({ at: new THREE.Vector3(), over: 0, roofed: false, edge: new THREE.Vector3() })
/** how high each plate in his hands stands over the bottom one, and the top of the plating place's stack (the bar's metres) */
const HEIGHTS: number[] = [], STACKED: number[] = [], NO_KINDS: PlateKind[] = []
const PILE = newPile(), ONTO = newPile()
/** where the stack was in his arms as he was off with it (his own frame); how long it's still drawn once it's down on the low rack (s: the rack's own count of them comes
 * a frame or two after) */
const OFF = new THREE.Vector3().copy(IN_ARMS), ROUND = { out: 0, up: 0, on: 0 }
let linger = 0

/** the pile of `take` of them on a rack (the low one by the table, or the two against the wall), `with_` those in his hands on it too, into `p`; whether there's one */
function pile(low: boolean, take: number, shop: PlaterShop, p: Pile, with_: readonly PlateKind[] = NO_KINDS): boolean {
  const there = { ...(low ? LOW_RACK : PLATE_RACK).kinds }
  for (const k of with_) there[k]++
  const part = !low && PLATE_RACK.n > PER_RACK ? 1 : 0, m = shop.mark(low ? 'lowrack-top' : part ? 'rack-top-1' : 'rack-top-0')?.parent
  if (!m) return false
  AT.multiplyMatrices(TO_BAR, OWN).multiply(m.matrixWorld)
  const shelf = low ? lowPileOf(there, Math.max(1, take), p.at) : pileOf(part, there, Math.max(1, take), p.at), size = AT.getMaxScaleOnAxis() / STAFF_SCALE
  p.over = (p.at.y - shelf) * size
  p.roofed = low && shelf < LOW_EDGE.y
  if (p.roofed) p.edge.set(p.at.x, LOW_EDGE.y, LOW_EDGE.z).applyMatrix4(AT)
  p.at.applyMatrix4(AT)
  return true
}
/** his hands round a stack whose foot's at `f`, `rim` of the way from under it to its sides, over whatever's `floor` under it, `by` further on
 * along its sides from him */
function roundIt(f: THREE.Vector3, rim: number, floor: number, by = 0) {
  const x = UNDER.x + (GRIP.x - UNDER.x) * rim, y = Math.max(floor + PALM, f.y + UNDER.y + (RIM.y - UNDER.y) * rim), z = f.z + UNDER.z + (GRIP.z + by - UNDER.z) * rim
  R.set(f.x - x, y, z); L.set(f.x + x, y, z)
}
/** a stack `k` of the way from where it lies on a shelf under another to `f`, or back (his own frame, `f` changed to where it is): round that one's edge. How much further on by its
 * sides his hands are, as it's drawn in against him */
function roundEdge(p: Pile, lies: THREE.Vector3, f: THREE.Vector3, k: number): number {
  roundShelf(k, ROUND)
  const out = H.copy(p.edge).applyMatrix4(OF_BAR).z - GRIP.deep - 0.005
  f.set(lies.x + (f.x - lies.x) * ROUND.out, lies.y + (f.y - lies.y) * ROUND.up, lies.z + (out - lies.z) * ROUND.out + (f.z - out) * ROUND.on)
  return 0.07 * (ROUND.out - ROUND.on)
}
/** his hands in at a pile under another shelf (1), or down out in front of that one's edge, on their way in or out (0) */
function inUnder(p: Pile, k: number) {
  const out = H.copy(p.edge).applyMatrix4(OF_BAR).z - PALM - 0.01
  R.z += Math.min(0, out - R.z) * (1 - k); L.z += Math.min(0, out - L.z) * (1 - k)
}
/** one of a stack of clean plates in the hands or on a tray, the `i`th: its kind, how high, those with corners all the same way round, the round ones any way; `on`: the kind of the one on it, if any */
export function layPlateAt(c: THREE.Object3D, kind: PlateKind, up: number, i: number, on?: PlateKind) {
  showKind(c, kind)
  coverPlate(c, !!on && plateHides(kind, on), i)
  c.position.y = up
  c.rotation.y = cornered(kind) ? 0 : i * 1.1
}
/** his hands at the plates this frame; the stack in them drawn (`shop.stack`, the bar's frame). False with his hands not at any */
function plates(pl: PlaterRun, dt: number, shop: PlaterShop): boolean {
  const { phase, t } = pl, s = shop.stack
  const from = phase === 'take' || phase === 'takeLow', to = phase === 'toRack' || phase === 'toRackLow', on = phase === 'toPass' || phase === 'toLow', down = phase === 'put' || phase === 'putLow'
  if (s) s.visible = false
  let hands = false
  if ((to && NOW.near < PLATES.lead) || (from && !pl.n)) {
    // (his hands out round it, the pile as it is)
    const low = (phase === 'toRack' || phase === 'take') && pl.src === 'low', n = low ? LOW_RACK.n : PLATE_RACK.n
    // (off the platters' pile, or the low rack's top one)
    gripOn(low && !LOW_RACK.kinds.wide ? (LOW_RACK.kinds.long ? 'long' : 'round') : 'wide')
    if (pile(low, phase === 'toRackLow' || phase === 'takeLow' ? lowToBring(LOW_RACK.n, n) : platesToBring(PLATING.stock, n), shop, PILE)) {
      F.copy(PILE.at).applyMatrix4(OF_BAR)
      // (the other rack's, its count gone over since he set off: out of his reach)
      hands = Math.hypot(F.x, F.z) < 0.9 && before(F)
      if (hands) roundIt(F, 1, F.y - PILE.over); else PILE.at.copy(IN_ARMS).applyMatrix4(TO_BAR)
      if (hands && PILE.roofed) inUnder(PILE, from ? soft((t - 0.08) / (PLATES.hold - 0.08)) : 0)
    }
  } else if (pl.n > 0) {
    hands = true
    const kinds = pl.kinds ?? NO_KINDS
    gripOn(kinds[0] ?? 'round')
    let by = 0
    if (from) {
      // (up off the pile, over the shelf's lip, and in to him)
      const u = upWith(t), low = pl.src === 'low' && phase === 'take'
      V.copy(PILE.at).applyMatrix4(OF_BAR)
      if (low) F.copy(IN_ARMS); else F.set(0, V.y + Math.max(0.012, 0.03 - PILE.over), IN_ARMS.z + 0.02)
      if (low && PILE.roofed) {
        // (the rest of the way as he's off with them)
        F.y -= 0.06
        by = roundEdge(PILE, V, F, u)
      } else {
        const y = V.y + (F.y - V.y) * soft(u / (low ? 0.85 : 0.35)), in1 = soft((u - 0.12) / 0.88)
        F.set(V.x + (F.x - V.x) * in1, y, V.z + (F.z - V.z) * in1)
      }
      roundIt(F, 1, V.y - PILE.over, by)
      OFF.copy(F)
    } else if (on || down) {
      // (let down into his arms as he goes; up again over what they go down on, his hands under them clear of it, and onto it)
      const low = phase === 'toLow' || phase === 'putLow', w = down || NOW.near < PLATES.early ? downWith(on ? -NOW.near : t) : 0, k = soft(w), c = on ? lowering(pl) : 0
      let v = 0
      if (!low) { TO.copy(shop.stackAt); TO.y += stackHeights(stackOf(PLATING.clean.kinds), STACKED).at(-1) ?? 0; TO.applyMatrix4(OF_BAR); v = k } else if (k > 0 && pile(true, pl.n, shop, ONTO, kinds)) { TO.copy(ONTO.at).applyMatrix4(OF_BAR); v = k }
      F.set(OFF.x * c, IN_ARMS.y + (OFF.y - IN_ARMS.y) * c, IN_ARMS.z + (OFF.z - IN_ARMS.z) * c)
      if (!low) F.y = Math.max(F.y, IN_ARMS.y + (Math.max(IN_ARMS.y, TO.y + CLEAR) - IN_ARMS.y) * (on ? rising(pl) : 1))
      const under = low && v > 0 && ONTO.roofed, off = down ? t - PLATES.down - 0.04 : 0
      if (under) by = roundEdge(ONTO, TO, F, 1 - w); else if (v > 0) F.lerp(TO, v)
      roundIt(F, Math.max(on ? 1 - soft(t / 0.25) : 0, v), v > 0 ? TO.y - (low ? ONTO.over : 0) : -1, by)
      if (off > 0) { hands = under && off < 0.1; if (hands) inUnder(ONTO, 1 - soft(off / 0.1)) }
    } else { F.copy(IN_ARMS); roundIt(F, 0, -1) }
    if (s) {
      s.visible = true
      s.position.copy(F).applyMatrix4(TO_BAR)
      s.rotation.y = pl.yaw
      stackHeights(kinds, HEIGHTS)
      for (let i = 0; i < s.children.length; i++) { const c = s.children[i]; c.visible = i < pl.n; if (c.visible) layPlateAt(c, kinds[i] ?? 'round', HEIGHTS[i] ?? 0, i, i + 1 < pl.n ? kinds[i + 1] ?? 'round' : undefined) }
    }
    linger = phase === 'putLow' ? 0.06 : 0
  } else if (linger > 0 && s) { linger -= dt; s.visible = true }
  return hands
}

/** he's off in the middle of whatever he was at (the shop shut on him, his figure taken off): nothing in his hands or put down out of them, the counter's own knife back on it, the
 * cooker's lid on. All of it was put right by the next frame of him alone, and there was none till the next day's getting ready: the night over with the window put away, a dish
 * hung where he'd last stood, over a shut kitchen */
export function platerStops(shop: PlaterShop) {
  shown = portions = linger = bent = 0
  bentAt = platerBendsAt('')
  of1 = made = null
  NOW.prep = null
  HELD.nth = -1; HELD.left = 0
  riceBowlOff(shop.bowl)
  pourOver('plater')
  if (shop.stack) shop.stack.visible = false
  if (shop.ball) shop.ball.visible = false
  if (shop.bunch) shop.bunch.visible = false
  const lying = shop.mark('prep-knife')
  if (lying) lying.visible = true
}

/** the skewers he washes, by what he's at */
const SKEWERS_AT: Readonly<Record<string, BunchPhase>> = { toSkTray: 'toTray', takeSk: 'take', toSkSink: 'toSink', washSk: 'wash', toHolder: 'toHolder', putSk: 'put' }

/**
 * A frame of him at whatever he's at (`o` his walker, stood where he is; `bar` the frame what's in his hands is drawn in): how his body goes over it, where his
 * hands are, the plates and the dishes in them. After the coal's own (coalAct's poseCoal), which has him to itself
 */
export function platerActs(o: THREE.Object3D, bar: THREE.Object3D, pl: PlaterRun, j: PlaterJob | null, dt: number, shop: PlaterShop) {
  const ud = o.userData, { phase, t } = pl, walking = phase.startsWith('to') || phase === 'home', lying = shop.mark('prep-knife'), sk = SKEWERS_AT[phase]
  shown = 0
  NOW.prep = null
  if (lying) lying.visible = true
  if (phase !== 'shape') letGo(shop.ball)
  if (!j) { of1 = made = null; portions = 0 }
  if (shop.bunch && !sk) shop.bunch.visible = false
  const rice = !!shop.bowl && riceBowlGoes(o, bar, shop.bowl, phase, t, gone(pl), pl.len, shop.sinkTop, shop.mark, R, L)
  if (phase === 'idle' || phase === 'coal' || ud.pin) { if (shop.stack) shop.stack.visible = false; return }
  o.updateWorldMatrix(true, false)
  TO_WORLD.copy(o.matrixWorld)
  OWN.copy(TO_WORLD).invert()
  OF_BAR.multiplyMatrices(OWN, bar.matrixWorld)
  TO_BAR.copy(OF_BAR).invert()
  const ware = j ? wareOf(j.id) : null
  NOW.phase = phase; NOW.t = t; NOW.of = j?.of ?? 0; NOW.ware = ware; NOW.yaw = pl.yaw
  NOW.near = walking ? pl.len / SERVER_SPEED - t : 0
  let hands = rice || plates(pl, dt, shop)
  if (hands) ud.carry = rice || pl.n > 0
  else if (sk && shop.bunch) {
    hands = skewersGo(o, bar, shop.bunch, sk, t, gone(pl), pl.len, shop.sinkTop(), shop.mark, dt, R, L)
    ud.carry = shop.bunch.visible
  }
  else if (j && ware) {
    whose(j)
    if (phase === 'prepCut') hands = preparing(j, t, shop, ud, lying)
    else if (phase === 'toStation' && made?.job === j) { prepCarried(made.kind, made.n, PREP); atIt(ud, null); hands = ud.carry = true }
    else if (phase === 'cookStation') {
      hands = ware === 'board' ? atBoard(j, t, shop) : atPans(ware, t, j.of, shop, ud)
      if (made?.job === j && t < TIPPED.rest) { tipping(t, hands, ud); hands = true }
      if (hands && ware !== 'board' && dishUp(ware, t, j.of) >= 0) draw(j, pl.yaw)
    } else if (phase === 'toDishPass' || phase === 'toPulp') {
      // (his left still on its way from the pot for the first of it)
      if (ware === 'pot' && t < 0.12) { hands = atPans(ware, j.of + t, j.of, shop, ud); H.copy(L) }
      carrying(pl, j, ware, shop)
      if (hands) L.copy(H)
      hands = ud.carry = true
    } else if (phase === 'dishPut') hands = setting(pl, j, ware, dt, shop)
    // (item 2028: one tried out: to the owner, held out to him, and what's left of it to the sink)
    else if (HANDED.has(phase)) { handing(pl, j, ware, shop); hands = ud.carry = true }
  } else if (phase === 'shape') hands = shaping(t, shop, ud)
  else if (phase === 'caseUp' || phase === 'caseShut') hands = casing(t, phase === 'caseUp', shop, ud)
  // (his hands out as he comes up to it)
  else if (phase === 'toShape' && NOW.near < PLATES.lead) hands = casing(0, true, shop, ud)
  if (hands) {
    HANDS_AT.left.copy(R).applyMatrix4(TO_WORLD)
    HANDS_AT.right.copy(L).applyMatrix4(TO_WORLD)
    ud.handsAt = HANDS_AT
    ud.handsKeep = true
  }
  ud.act = platerSays(NOW, SAID) ?? undefined
}
