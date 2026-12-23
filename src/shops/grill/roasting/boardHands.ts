// The second cook's hands at the chopping board (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是正在燒烤的時候」): what he's brought put down on it, got
// ready its own way (the knife, out of the holder at the table's front where the clean rods stand, through vegetables; a fish stroked straight;
// meat pushed up together), then the rods out of it, each pushed through its food by its loop, one after another, his other hand on the food. When he does what is
// game/staff/boardWork's; where, worked out here every frame from where the food and the rods lie, all of it at rest but for the rods, those by
// the clock Roasting draws them by (rod.ts). (His hands were at his belly, 29 cm under the table's top, the rods growing out of the food by themselves)
import * as THREE from 'three'
import { easeOf } from '@/game/staff/acting'
import { atItFor, boardBeat, BRING_NEXT, bringBy, broughtOf, HAND_S, pushesOf, readyFor, shoved, skewerAt, strokesOf, WAY_OF, wayIn, type BoardBeat, type Pushes, type Way } from '@/game/staff/boardWork'
import type { Said } from '@/game/staff/crewActs'
import { LAY_DOWN } from '@/game/kitchen/armful'
import { PUSH_S, rodDue } from '@/game/kitchen/chefFlow'
import { menuKindOf } from '@/game/kitchen/menuMix'
import { DISHES } from '@/data/menu'
import { ALONG, COOK_NOTCH, FIRE_SHIFT, SKEWERS } from '@/shops/grill/bar'
import { skewerHolderAt } from './barPlaces'
import { CHEF_TRIP, prepOf } from './crew'
import type { Piece } from './piece'
import { pushAt, pushed, PUSH_OUT, spanOf } from './rod'

const clamp01 = (k: number) => Math.min(1, Math.max(0, k))
const soft = (k: number) => { const x = clamp01(k); return x * x * (3 - 2 * x) }
/** the board's top over where the board's put (the world's lengths); a hand's middle over what it's on (his own units) */
export const BOARD_TOP = 0.045
const PALM = 0.07
/** what he's carrying as it's brought up over the table's edge (his own units: over the sacks' rims too, turning round from them with it), and his hands either
 * side under it; how long that takes him at the least (s: from the fridge under the table and the sacks he's only to turn round to it) */
const OVER_BOARD = new THREE.Vector3(0.1, 0.7, 0.46), HELD = { x: 0.13, y: 0.04, z: 0.02 }, UP_S = 0.22
/** how long he's putting it down off his hands, over the first of his time at it (s, as seen); and with it in his left alone, when that begins (done as it lies) */
const SET_DOWN = 0.16, HELD_ON = LAY_DOWN.s - SET_DOWN
/** ... how much of the way his left's gone from under it to its end by then, `t` s since he began to lay it */
export const toItsEnd = (t: number) => soft((t - HELD_ON) / SET_DOWN)
/** what's to be cut is on his left hand alone as he gets there, his right off to the knife: how long it takes to it (s), and how near the holder has to be (his own units) */
const LEAD_S = 0.2, LEAD_IN = 0.55
/** how far ahead of the hand the middle of the blade is (his own units; the knife's shape is StaffFigure's) */
const BLADE = 0.17
/** the hand over a rod's loop, not down in the board with it (his own units) */
const OVER_LOOP = 0.045
/** a rod as it stands in the holder: the way from its point to its loop, leant out a little toward him; how much of it's to be seen over its mouth */
const IN_HOLDER = new THREE.Vector3(0, 0.97, -0.24), HOLDER_SIZE = 0.12
/** how far short of the owner's notch beside the board a rod's loop may be brought (the world's lengths, along the table) */
const CLEAR_OF_HIM = COOK_NOTCH.along[0] - FIRE_SHIFT.dot(ALONG) + 0.05
/** no further off than this from him is it his to get ready there (his own units, on the floor): a potato in its foil's gone into the basket beside the fire */
const IN_REACH = 0.95
/** how far he bends to the board's near edge and to its far one (radians), and how far off those are (his own units) */
const BEND = [0.05, 0.17] as const, NEAR = 0.41, FAR = 0.75

const V = new THREE.Vector3(), W = new THREE.Vector3(), R = new THREE.Vector3(), L = new THREE.Vector3(), FROM = new THREE.Vector3(), TO = new THREE.Vector3(), HOLDER = new THREE.Vector3()
/** from the kitchen's frame into his own, and from his own out into the world; the kitchen's turn in it */
const OWN = new THREE.Matrix4(), TO_WORLD = new THREE.Matrix4(), WORLD_Q = new THREE.Quaternion()
const BEAT: BoardBeat = { step: 'knife', k: 0 }, PLAN: Pushes = { from: 0, each: 0 }, IN = { off: 0, size: 1 }
const HANDS = { left: new THREE.Vector3(), right: new THREE.Vector3() }, SEEN_AT = new THREE.Vector3(), SAID: Said = { id: 'chop', t: 0, amp: 1, free: 0, freeL: 0, side: 1 }
/** where his two hands had what he was carrying, last (his own frame): it's put down from there */
const HAD = { R: new THREE.Vector3(), L: new THREE.Vector3() }
let holderAt: THREE.Vector3 | null = null
/** ... where his hand goes to it for the rods and the knife (the kitchen's frame): at the rods' tops, a hand over the table's */
const holderHand = () => (holderAt ??= skewerHolderAt().setY(BOARD_TOP - 0.008))
const IN_FOIL = new Set(DISHES.flatMap((d) => d.roast?.basketItems ?? []))
/** whether what he's bringing is likely to be cut: one of the vegetables by itself, with time for it (not a potato in its foil: into the basket with that) */
const cuts = () => CHEF_TRIP.ids.length === 1 && CHEF_TRIP.rate < 1.5 && WAY_OF[menuKindOf(CHEF_TRIP.ids[0])] === 'chop' && !IN_FOIL.has(CHEF_TRIP.ids[0])
/** (item 1831's laying down, by his left hand alone) his right's at the holder by then: he's at it from the moment he begins to lay it down, not from when it lies */
export const atHolder = () => CHEF_TRIP.lead > 0.9 && cuts()
/** the knife in his right hand (StaffFigure draws it there): how much of it's to be seen (0: down in the holder among the rods, his fist round what stands
 * out of it), and how far it points straight down (1: as it stands in there; 0: as it cuts) */
export const BOARD_KNIFE = { k: 0, down: 1 }
/** ... `k` of the way from the holder to the food with it */
const drawn = (k: number) => { BOARD_KNIFE.k = soft(k / 0.4); BOARD_KNIFE.down = 1 - soft((k - 0.1) / 0.4) }
/** how high it's lifted on its way there and back, clear of the table's edge (his own units) */
const KNIFE_UP = 0.16

/** how far out of a piece on the board its rod's loop may be held as it's pushed in: short of the owner in his notch beside it */
export function pushRoomOf(p: Piece): number {
  const s = spanOf(p)
  const along = V.copy(s.mid).addScaledVector(s.u, s.loop).applyQuaternion(p.node.quaternion).add(p.node.position).dot(ALONG)
  return Math.min(PUSH_OUT, Math.max(0.06, CLEAR_OF_HIM - along))
}
/** a piece with a rod to go through it on the board */
const toRod = (p: Piece) => p.sticks.length > 0 && !p.loose
/** what he's brought, his as he gets to the board with it (`pieces`, Roasting's; `board`, where the board is): off his hands, to be got ready in the order
 * it lies there, how many of it on rods */
export function toTheBoard(pieces: readonly Piece[], board: THREE.Vector3) {
  const T = CHEF_TRIP
  T.work.length = 0
  T.rods = 0
  for (const p of pieces) {
    if (!p.fetching || !T.keys.includes(p.key)) continue
    p.fetching = false
    p.fresh = false
    p.node.userData.shrink = undefined
    p.prepUntil = Infinity
    T.work.push(p)
    if (toRod(p)) T.rods++
  }
  T.work.sort((a, b) => a.stagedAt - b.stagedAt)
  T.keys = []
  T.board.copy(board)
  T.inBy = 0
}
/** its rods begun with, `now` (performance.now()), once it's time: in by hand one after another, the last of them just when the one was with one to do
 * (all of them went in in the same moment, by themselves) */
export function pushInTurn(now: number) {
  const T = CHEF_TRIP
  if (!T.rods || T.inBy) return
  const { from, each } = pushesOf(prepOf(T.store), T.rate, T.rods, Math.max(0, T.began), PLAN)
  if (T.t < from) return
  let n = 0
  for (const p of T.work) {
    if (!toRod(p) || p.prepUntil !== Infinity) continue
    p.pushMs = each * 1000
    p.pushOf = T.rods
    p.pushNth = n
    p.pushRoom = pushRoomOf(p)
    p.prepUntil = now + ++n * p.pushMs
  }
  T.inBy = now + T.rods * each * 1000
}
/** the ones with no rod for him to push in (laid on the net as they are) got ready by the end of his time at the board, and every one of them with nobody
 * at it (`live`: there is), its rod in by itself */
export function readyByThemselves(pieces: readonly Piece[], live: boolean, now: number) {
  const T = CHEF_TRIP, at = live && T.phase === 'prepping'
  if (at && !rodDue(T.t, prepOf(T.store))) return
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i]
    if (p.prepUntil === Infinity && !(at && T.rods && toRod(p))) p.prepUntil = now + Math.min(prepOf(T.store), PUSH_S) * 1000
  }
}
/** whether it's there to be seen (more than the board holds wait in the fridge) */
const shows = (p: Piece) => p.node.visible && ((p.node.userData.shrink as number | undefined) ?? 1) > 0.01 && !p.carried

/** a point of a piece, `along` its rod toward the loop and `high` over it (the world's lengths), in his own frame */
function on(p: Piece, along: number, high: number, out: THREE.Vector3) {
  const s = spanOf(p)
  out.copy(s.mid).addScaledVector(s.u, along).applyQuaternion(p.node.quaternion).add(p.node.position)
  out.y += high
  return out.applyMatrix4(OWN)
}
/** from one place to another, up over what's between, `k` (0..1) of the way */
const over = (a: THREE.Vector3, b: THREE.Vector3, k: number, up: number, out: THREE.Vector3) => { const e = soft(k); out.lerpVectors(a, b, e); out.y += up * 4 * e * (1 - e); return out }
/** ... to the holder: over to its side first, then back to it past the table's edge and down (straight over, his hand went in by his cheek and through the edge);
 * from it the same way back: up, out over the table, and across. `up` over the higher of the two on its way */
const toHolder = (a: THREE.Vector3, k: number, up: number, out: THREE.Vector3) =>
  out.set(a.x + (HOLDER.x - a.x) * soft(k / 0.8), a.y + (HOLDER.y - a.y) * soft((k - 0.5) / 0.5) + up * Math.sin(Math.PI * soft(k / 0.85)), a.z + (HOLDER.z - a.z) * soft((k - 0.16) / 0.8))
const fromHolder = (b: THREE.Vector3, k: number, up: number, out: THREE.Vector3) => toHolder(b, 1 - k, up, out)

/** what lies on the board before him, side by side (his own frame): how many, its end to his right and the one to his left, how far off its middle, how high
 * it comes; how far he can get his two hands out to either side */
const G = { n: 0, right: 0, left: 0, mid: 0, wide: 0, z: 0, top: 0 }, SIDE = { right: -0.38, left: 0.5 }
function together(work: readonly Piece[]): Piece | null {
  let first: Piece | null = null, x0 = 0
  G.n = 0; G.right = Infinity; G.left = -Infinity; G.z = 0; G.top = -Infinity
  for (let i = 0; i < work.length; i++) {
    const p = work[i]
    if (!shows(p)) continue
    const s = spanOf(p), a = on(p, s.hi, 0, V), b = on(p, s.lo, s.top, W), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2
    // (one of the board's other column's got ready with its own go of rods; what's out of his reach isn't)
    if (Math.hypot(x, z) > IN_REACH || (first && Math.abs(x - x0) > 0.2)) continue
    if (!first) { first = p; x0 = x }
    G.n++
    G.right = Math.min(G.right, a.x, b.x)
    G.left = Math.max(G.left, a.x, b.x)
    G.z += z
    G.top = Math.max(G.top, b.y)
  }
  if (!first) return null
  G.z /= G.n
  G.right = Math.max(SIDE.right, G.right)
  G.left = Math.min(SIDE.left, G.left)
  G.wide = G.left - G.right
  G.mid = (G.left + G.right) / 2
  return first
}
/** this frame's: the board's top and the size he's drawn at, how they're got ready, in how many strokes */
const NOW = { top: 0, size: 1, way: 'press' as Way, strokes: 1 }

/** his right hand with the knife over the `n`th stroke's place: the edge down on the board there, across all that lie side by side, from their right on */
const cutAt = (n: number, out: THREE.Vector3) =>
  out.set(G.right + G.wide * (0.1 + (0.42 * (Math.min(NOW.strokes - 1, Math.max(0, n)) + 0.5)) / NOW.strokes), NOW.top + PALM, G.z - BLADE)
/** his left on a piece, by its end that side, clear of the blade */
function holdAt(p: Piece, out: THREE.Vector3) {
  const s = spanOf(p)
  on(p, s.lo + 0.06 * (s.hi - s.lo), s.top, out)
  out.x = Math.min(SIDE.left, out.x)
  out.y += 0.9 * PALM
  return out
}
/** his right over the loop end of a piece's rod, `off` out of its place */
function loopAt(p: Piece, off: number, out: THREE.Vector3) { on(p, spanOf(p).loop + off, 0, out); out.y += OVER_LOOP; return out }
/** the two of them at it with no knife, `n` strokes and a part on (R, L), each kind its own way: from its middle out to its ends (`straighten`), in from its
 * ends (`gather`), pressed down on it (`press`) */
function byHand(n: number) {
  const u = n - Math.floor(n), on1 = G.top + 0.9 * PALM
  if (NOW.way === 'straighten') {
    const back = soft((u - 0.68) / 0.32), k = soft(u / 0.62) * (1 - back), y = on1 + 0.04 * Math.sin(Math.PI * back)
    R.set(G.mid - 0.05 + (G.right + 0.03 - (G.mid - 0.05)) * k, y, G.z)
    L.set(G.mid + 0.05 + (G.left - 0.03 - (G.mid + 0.05)) * k, y, G.z)
  } else if (NOW.way === 'gather') {
    const k = easeOf('hit', clamp01(u / 0.42)) * (1 - soft((u - 0.58) / 0.42)), y = NOW.top + PALM + 0.004
    R.set(G.right - 0.95 * PALM + 0.05 * k, y, G.z)
    L.set(G.left + 0.95 * PALM - 0.05 * k, y, G.z)
  } else {
    const k = easeOf('hit', clamp01(u / 0.36)) * (1 - soft((u - 0.5) / 0.5)), y = on1 + 0.04 * (1 - k), out = Math.max(0.075, 0.24 * G.wide)
    R.set(G.mid - out, y, G.z)
    L.set(G.mid + out, y, G.z)
  }
}
/** the rod of `p` in his right hand (R) on its way over to it, `k` of it: from the way it was (`up`, the world; none: as it lies in its food) round to lie along
 * its food; no more of it drawn than there's room for under his hand, over the table; none with no clean one in the holder */
function bring(p: Piece, k: number, size: number, up: THREE.Vector3 | null) {
  const T = CHEF_TRIP, s = spanOf(p)
  T.way.copy(s.u).applyQuaternion(p.node.quaternion).applyQuaternion(WORLD_Q)
  if (up) T.way.lerpVectors(up, V.copy(T.way), soft(k / 0.7)).normalize()
  const hangs = Math.abs(T.way.y) * s.long, room = (R.y - OVER_LOOP - NOW.top) * NOW.size
  T.size = Math.min(HOLDER_SIZE + (size - HOLDER_SIZE) * soft(k), hangs > 0.02 ? Math.max(HOLDER_SIZE, room / hangs) : 1)
  T.end.copy(R)
  T.end.y -= OVER_LOOP
  T.end.applyMatrix4(TO_WORLD)
  T.rod = p.skewerAt !== undefined || SKEWERS.s.clean > 0 ? p : null
}

/** where what he's carrying is, from where he stands: up from where he had it (CHEF_TRIP.held), as far as he's brought it */
const heldAt = (out: THREE.Vector3) => out.copy(CHEF_TRIP.held).lerp(OVER_BOARD, soft(CHEF_TRIP.up))
/**
 * What he's carrying as he comes up to the board (`o` his walker), `to` of the way up over the table's edge with it by now, or as far as he can have
 * it in `dt` s of his own (CHEF_TRIP.up): where it is then into CHEF_TRIP.hand (the world), his hands either side under it. (Carried in at his belly as
 * he walks, and his place so close to the table that what was in his hands went in through its edge, and out through its top onto the board)
 */
export function comeOver(o: THREE.Group, to: number, dt: number) {
  const T = CHEF_TRIP
  // (at double speed not all of twice as quick)
  T.up = Math.max(T.up, Math.min(clamp01(to), T.up + dt / (UP_S * Math.sqrt(Math.max(1, T.rate)))))
  if (T.up <= 0 || !o.parent) return
  o.updateWorldMatrix(true, false)
  heldAt(V)
  HAD.R.set(V.x - HELD.x, V.y - HELD.y, V.z - HELD.z)
  HAD.L.set(V.x + HELD.x, V.y - HELD.y, V.z - HELD.z)
  if (T.up > 0.3 && cuts()) {
    HOLDER.copy(holderHand()).applyMatrix4(OWN.copy(o.matrixWorld).invert().multiply(o.parent.matrixWorld))
    if (HOLDER.z > 0 && Math.hypot(HOLDER.x, HOLDER.z) < LEAD_IN) T.lead = Math.min(1, T.lead + dt / LEAD_S)
    if (T.lead > 0) { toHolder(FROM.copy(HAD.R), T.lead, 0.02, HAD.R); HAD.L.x = V.x + HELD.x * (1 - 0.8 * soft(T.lead)) }
  }
  HANDS.left.copy(HAD.R).applyMatrix4(o.matrixWorld)
  HANDS.right.copy(HAD.L).applyMatrix4(o.matrixWorld)
  T.hand.copy(V).applyMatrix4(o.matrixWorld)
  o.userData.handsAt = HANDS
  o.userData.handsKeep = true
}

/** (item 1831) his right hand, where it has hold of what he's bringing (`at`, the world), `k` (0..1) of the way from there to the knife */
export function toKnife(o: THREE.Object3D, at: THREE.Vector3, k: number) {
  if (!o.parent) return
  o.updateWorldMatrix(true, false)
  HOLDER.copy(holderHand()).applyMatrix4(OWN.copy(o.matrixWorld).invert().multiply(o.parent.matrixWorld))
  toHolder(o.worldToLocal(FROM.copy(at)), k, 0.02, at).applyMatrix4(o.matrixWorld)
}
/** (item 1831) where his hands are as what he's brought is laid down (the world; inArms has them till it lies): he goes on from there */
export function goesOnFrom(o: THREE.Object3D, right: THREE.Vector3, left: THREE.Vector3) {
  o.worldToLocal(HAD.R.copy(right))
  o.worldToLocal(HAD.L.copy(left))
}

/** whether he has it up over the table's edge, and his hand on the knife if he's to have that: then he sets to it */
export const heldUp = () => CHEF_TRIP.up > 0.85 && (CHEF_TRIP.lead > 0.9 || !cuts())
/**
 * A frame of him at it (`o` his walker, at his place at the board; `now` performance.now()): where his hands are (his walker's handsAt, his own right one
 * first), what he acts over it, what he looks at, how far he's to bend to it (CHEF_TRIP.bendTo), the rod in his hand. False with nothing there for him
 */
export function boardHands(o: THREE.Group, now: number): boolean {
  const T = CHEF_TRIP, work = T.work, from = work[0]?.node.parent
  T.rod = null
  drawn(0)
  if (!from) return false
  o.updateWorldMatrix(true, false)
  TO_WORLD.copy(o.matrixWorld)
  OWN.copy(TO_WORLD).invert().multiply(from.matrixWorld)
  WORLD_Q.setFromRotationMatrix(from.matrixWorld)
  const first = together(work)
  if (!first) return false
  NOW.size = TO_WORLD.getMaxScaleOnAxis()
  NOW.top = V.copy(T.board).setY(T.board.y + BOARD_TOP).applyMatrix4(OWN).y
  HOLDER.copy(holderHand()).applyMatrix4(OWN)
  // (what they're got ready as: the first's; no two kinds that differ are fetched from one place in one go but by chance)
  const began = Math.max(0, T.began), at0 = (T.t - began) / T.rate, plan = pushesOf(prepOf(T.store), T.rate, T.rods, began, PLAN), ready = readyFor(plan, T.rate, began), held = atHolder()
  const way = (NOW.way = wayIn(WAY_OF[menuKindOf(first.id)], T.rods, ready, held)), { step, k } = boardBeat(at0, ready, T.rods, way, BEAT, held)
  const strokes = (NOW.strokes = strokesOf(way, atItFor(way, ready, T.rods, held)))

  let at = first
  SAID.side = 1; SAID.free = 0; SAID.freeL = 0
  if (step === 'push' || step === 'holder' || step === 'bring') {
    // the rods: out of the holder, over to the first, and in one after another; the first that's not in yet, the last that is
    let n = 0, p: Piece | null = null, last: Piece | null = null
    for (let i = 0; i < work.length; i++) {
      const q = work[i]
      if (!toRod(q) || !shows(q)) continue
      if (q.skewerAt === undefined || pushAt(q, now) < 1) { p = q; break }
      last = q; n++
    }
    at = p ?? last ?? first
    const room = at.pushRoom ?? pushRoomOf(at), u = p ? pushAt(p, now) : 1
    pushed(spanOf(at), room, 0, IN)
    SAID.id = 'skewer'; SAID.side = -1; SAID.t = 0
    // (the first one's on its way from the holder still as it starts going in, till the first shove of it)
    const brought = broughtOf(way, ready, T.rods, plan.each, held), first1 = step === 'push' && !!p && !last && u < bringBy(T.rods)
    if (step === 'holder') {
      // (the knife back into it; or straight from what they were at, or had it in)
      if (way === 'chop') { toHolder(cutAt(strokes - 1, FROM), k, KNIFE_UP, R); drawn(1 - k); holdAt(at, L) }
      else if (held || ready < HAND_S) { toHolder(FROM.copy(HAD.R), held ? 1 : k, 0.03, R); holdAt(at, L) }
      else { byHand(strokes - 1e-6); toHolder(FROM.copy(R), k, 0.03, R); over(FROM.copy(L), holdAt(at, TO), k, 0.02, L) }
    } else if (step === 'bring' || first1) {
      // (on by the clock, not by how far in it is: that's a frame behind)
      const by = first1 ? Math.min(1, brought + (1 - brought) * ((at0 - ready) / (bringBy(T.rods) * plan.each))) : brought * k
      SAID.t = first1 ? skewerAt(u, n, T.rods) : 0
      fromHolder(loopAt(at, room, TO), by, 0.07, R)
      bring(at, by, IN.size, W.copy(IN_HOLDER).transformDirection(TO_WORLD))
      holdAt(at, L)
    } else {
      SAID.t = p ? skewerAt(u, n, T.rods) : 1
      if (p && last && u < BRING_NEXT) {
        over(loopAt(last, 0, FROM), loopAt(p, room, TO), u / BRING_NEXT, 0.05, R)
        bring(p, u / BRING_NEXT, IN.size, null)
        over(holdAt(last, FROM), holdAt(p, TO), u / BRING_NEXT, 0.05, L)
      } else { loopAt(at, p ? room * (1 - shoved(u, n, T.rods)) : 0, R); holdAt(at, L) }
    }
  } else if (way === 'chop') {
    // the knife
    const n = step === 'cut' ? Math.min(strokes - 1e-6, k * strokes) : step === 'down' || step === 'done' ? strokes : 0
    SAID.id = 'chop'; SAID.t = n; SAID.freeL = 1
    if (step === 'knife') toHolder(FROM.copy(HAD.R), k + (1 - k) * T.lead, 0.02, R)
    else if (step === 'over') { fromHolder(cutAt(0, TO), k, KNIFE_UP, R); drawn(k) }
    else if (step === 'cut') {
      // (over to the next stroke's place as the blade's up: the first part of each)
      const j = Math.floor(n), f = n - j
      cutAt(j, R)
      if (j > 0 && f < 0.4) { const x = cutAt(j - 1, FROM).x; R.x = x + (R.x - x) * soft(f / 0.4) }
      drawn(1)
    } else { toHolder(cutAt(strokes - 1, FROM), k, KNIFE_UP, R); drawn(1 - k) }
    holdAt(first, L)
  } else {
    const n = step === 'work' ? Math.min(strokes - 1e-6, k * strokes) : step === 'done' ? strokes - 1e-6 : 0
    SAID.id = way; SAID.t = n
    byHand(n)
  }
  // (let down off his hands over the first of it, from where he had it; his right off to the knife or the rods from there by itself)
  // (one thing laid down by his left alone: with it till it all but lies, then by its end)
  const e = 1 - (held ? toItsEnd(at0) : soft(at0 / SET_DOWN))
  if (e > 0) {
    if (way !== 'chop' && step !== 'holder') R.lerp(HAD.R, e)
    L.lerp(HAD.L, e)
  }
  HANDS.left.copy(R).applyMatrix4(TO_WORLD)
  HANDS.right.copy(L).applyMatrix4(TO_WORLD)
  const s = spanOf(at), ud = o.userData
  on(at, (s.lo + s.hi) / 2, s.top, SEEN_AT)
  ud.turnTo = Math.min(0.4, Math.max(-0.4, Math.atan2(SEEN_AT.x, SEEN_AT.z) * 0.6))
  T.bendTo = BEND[0] + (BEND[1] - BEND[0]) * clamp01((SEEN_AT.z - NEAR) / (FAR - NEAR))
  ud.look = SEEN_AT.applyMatrix4(TO_WORLD)
  ud.handsAt = HANDS
  ud.handsKeep = true
  ud.act = SAID
  ud.knife = way === 'chop' ? BOARD_KNIFE : undefined
  return true
}
