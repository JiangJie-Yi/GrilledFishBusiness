// The second cook's hands at the chopping board (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是正在燒烤的時候」): what he's brought put down on it, got
// ready its own way (the knife through vegetables, a fish stroked straight, meat pushed up together), then the rods out of the holder at the
// table's front, each pushed through its food by its loop, one after another, his other hand on the food. When he does what is
// game/staff/boardWork's; where, worked out here every frame from where the food and the rods lie, all of it at rest but for the rods, those by
// the clock Roasting draws them by (rod.ts). (His hands were at his belly, 29 cm under the table's top, the rods growing out of the food by themselves)
import * as THREE from 'three'
import { easeOf } from '@/game/staff/acting'
import { atItFor, boardBeat, BRING_NEXT, pushesOf, shoved, skewerAt, strokesOf, WAY_OF, type BoardBeat, type Pushes, type Way } from '@/game/staff/boardWork'
import type { Said } from '@/game/staff/crewActs'
import { menuKindOf } from '@/game/kitchen/menuMix'
import { ALONG, COOK_NOTCH, FIRE_SHIFT, LAY, SKEWERS } from '@/shops/grill/bar'
import { skewerHolderAt } from './barPlaces'
import { CHEF_TRIP, prepOf } from './crew'
import type { Piece } from './piece'
import { pushAt, pushed, PUSH_OUT, spanOf } from './rod'

const clamp01 = (k: number) => Math.min(1, Math.max(0, k))
const soft = (k: number) => { const x = clamp01(k); return x * x * (3 - 2 * x) }
/** the board's top over where the board's put (the world's lengths); a hand's middle over what it's on (his own units) */
const BOARD_TOP = 0.045, PALM = 0.07
/** the knife's place on the board, from the board's middle (the world's lengths): how far to his right, how near him; its blade along the board's near edge,
 * away to his left */
const KNIFE_AT = { along: 0.45, lay: 0.42, up: BOARD_TOP + 0.013 }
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

const V = new THREE.Vector3(), W = new THREE.Vector3(), R = new THREE.Vector3(), L = new THREE.Vector3(), FROM = new THREE.Vector3(), TO = new THREE.Vector3(), GRIP = new THREE.Vector3(), HOLDER = new THREE.Vector3()
/** from the kitchen's frame into his own, and from his own out into the world; the kitchen's turn in it */
const OWN = new THREE.Matrix4(), TO_WORLD = new THREE.Matrix4(), WORLD_Q = new THREE.Quaternion()
const BEAT: BoardBeat = { step: 'knife', k: 0 }, PLAN: Pushes = { from: 0, each: 0 }, IN = { off: 0, size: 1 }
const HANDS = { left: new THREE.Vector3(), right: new THREE.Vector3() }, SEEN_AT = new THREE.Vector3(), SAID: Said = { id: 'chop', t: 0, amp: 1, free: 0, freeL: 0, side: 1 }
let holderAt: THREE.Vector3 | null = null
/** the knife: how much it's in his hand (0..1), and where and how it lies when it's not (the world) */
export const BOARD_KNIFE = { k: 0, at: new THREE.Vector3(), turn: new THREE.Quaternion() }
const KNIFE_TURN = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
  // (on its side on the board, its edge away from him, its point to his left: the shape has its point along +z, its edge down)
  new THREE.Vector3(0, -1, 0), new THREE.Vector3().copy(LAY).normalize(), new THREE.Vector3().copy(ALONG).normalize().negate()))

/** how far out of a piece on the board its rod's loop may be held as it's pushed in: short of the owner in his notch beside it */
export function pushRoomOf(p: Piece): number {
  const s = spanOf(p)
  const along = V.copy(s.mid).addScaledVector(s.u, s.loop).applyQuaternion(p.node.quaternion).add(p.node.position).dot(ALONG)
  return Math.min(PUSH_OUT, Math.max(0.06, CLEAR_OF_HIM - along))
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
/** ... by way of a third, half way there: in one sweep */
function past(a: THREE.Vector3, by: THREE.Vector3, b: THREE.Vector3, k: number, out: THREE.Vector3) {
  const e = soft(k), x = (1 - e) * (1 - e), z = e * e, y = 2 * e * (1 - e)
  return out.set(0, 0, 0).addScaledVector(a, x - y / 2).addScaledVector(by, 2 * y).addScaledVector(b, z - y / 2)
}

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
/** each of his hands by its own end of them (`side` -1 his right), as they're put down */
const endAt = (side: 1 | -1, out: THREE.Vector3) => out.set(side < 0 ? G.right + 0.1 * G.wide : G.left - 0.1 * G.wide, G.top + 0.9 * PALM, G.z)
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

/** the knife where it lies, `o` the one whose board it is (his walker) */
export function knifeLies(o: THREE.Object3D) {
  if (!o.parent) return
  BOARD_KNIFE.at.copy(CHEF_TRIP.board).addScaledVector(ALONG, KNIFE_AT.along).addScaledVector(LAY, KNIFE_AT.lay)
  BOARD_KNIFE.at.y += KNIFE_AT.up
  BOARD_KNIFE.at.applyMatrix4(o.parent.matrixWorld)
  BOARD_KNIFE.turn.copy(KNIFE_TURN).premultiply(o.parent.getWorldQuaternion(WORLD_Q))
}

/**
 * A frame of him at it (`o` his walker, at his place at the board; `now` performance.now()): where his hands are (his walker's handsAt, his own right one
 * first), what he acts over it, what he looks at, how far he's to bend to it (CHEF_TRIP.bendTo), the rod in his hand. False with nothing there for him
 */
export function boardHands(o: THREE.Group, now: number): boolean {
  const T = CHEF_TRIP, work = T.work, from = work[0]?.node.parent
  T.rod = null
  BOARD_KNIFE.k = 0
  if (!from) return false
  o.updateWorldMatrix(true, false)
  TO_WORLD.copy(o.matrixWorld)
  OWN.copy(TO_WORLD).invert().multiply(from.matrixWorld)
  WORLD_Q.setFromRotationMatrix(from.matrixWorld)
  const first = together(work)
  if (!first) return false
  NOW.size = TO_WORLD.getMaxScaleOnAxis()
  NOW.top = V.copy(T.board).setY(T.board.y + BOARD_TOP).applyMatrix4(OWN).y
  GRIP.copy(T.board).addScaledVector(ALONG, KNIFE_AT.along).addScaledVector(LAY, KNIFE_AT.lay).applyMatrix4(OWN).setY(NOW.top + PALM)
  // (what they're got ready as: the first's; no two kinds that differ are fetched from one place in one go but by chance)
  const way = (NOW.way = WAY_OF[menuKindOf(first.id)]), plan = pushesOf(prepOf(T.store), T.rate, T.rods, PLAN), { step, k } = boardBeat(T.t, plan.from, T.rods, way, BEAT)
  const strokes = (NOW.strokes = strokesOf(way, atItFor(way, plan.from, T.rate, T.rods)))

  let at = first
  SAID.side = 1; SAID.free = 0; SAID.freeL = 0
  if (step === 'push' || step === 'holder' || step === 'bring') {
    // the rods: out of the holder, over to the first, and in one after another; the first that's not in yet, the last that is
    HOLDER.copy(holderAt ??= skewerHolderAt()).applyMatrix4(OWN).setY(NOW.top - 0.005)
    let n = 0, p: Piece | null = null, last: Piece | null = null
    for (let i = 0; i < work.length; i++) {
      const q = work[i]
      if (!q.sticks.length || !shows(q)) continue
      if (q.skewerAt === undefined || pushAt(q, now) < 1) { p = q; break }
      last = q; n++
    }
    at = p ?? last ?? first
    const room = at.pushRoom ?? pushRoomOf(at), u = p ? pushAt(p, now) : 1
    pushed(spanOf(at), room, 0, IN)
    SAID.id = 'skewer'; SAID.side = -1; SAID.t = 0
    if (step === 'holder') {
      // (the knife laid down in passing; or straight from what they were at)
      if (way === 'chop') { past(cutAt(strokes - 1, FROM), GRIP, HOLDER, k, R); BOARD_KNIFE.k = 1 - soft((k - 0.3) / 0.25); holdAt(at, L) }
      else { byHand(strokes - 1e-6); over(FROM.copy(R), HOLDER, k, 0.04, R); over(FROM.copy(L), holdAt(at, TO), k, 0.02, L) }
    } else if (step === 'bring') {
      SAID.t = 0.1 * k
      over(HOLDER, loopAt(at, room, TO), k, 0.1, R)
      bring(at, k, IN.size, W.copy(IN_HOLDER).transformDirection(TO_WORLD))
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
    if (step === 'knife') over(endAt(-1, FROM), GRIP, k, 0.03, R)
    else if (step === 'over') { over(GRIP, cutAt(0, TO), k, 0.07, R); BOARD_KNIFE.k = soft(k / 0.4) }
    else if (step === 'cut') {
      // (over to the next stroke's place as the blade's up: the first part of each)
      const j = Math.floor(n), f = n - j
      cutAt(j, R)
      if (j > 0 && f < 0.4) { const x = cutAt(j - 1, FROM).x; R.x = x + (R.x - x) * soft(f / 0.4) }
      BOARD_KNIFE.k = 1
    } else { over(cutAt(strokes - 1, FROM), GRIP, k, 0.05, R); BOARD_KNIFE.k = 1 - soft((k - 0.6) / 0.4) }
    holdAt(first, L)
  } else {
    const n = step === 'work' ? Math.min(strokes - 1e-6, k * strokes) : step === 'done' ? strokes - 1e-6 : 0
    SAID.id = way; SAID.t = n
    byHand(n)
    // (put down: a hand at each end of it as it comes down onto the board, then to where they set to it)
    if (step === 'set') { const e = 1 - soft(k); R.lerp(endAt(-1, FROM), e); L.lerp(endAt(1, FROM), e) }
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
  return true
}
