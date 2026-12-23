// (item 1831) The second cook with what he brings to the board (CHEF_TRIP), frame by frame: the pieces lying over his two hands as one armful
// (game/kitchen/armful), before his belly and turned with him as he walks; up over the table's top before he's at its edge; round that edge out
// of the fridge under it; and laid down one after another from his hands to their places, his hands with them till they lie. Roasting moves the
// pieces (it has what they're made of), this says where; CrewWalk walks him and takes things out, and is a frame ahead of nobody: Roasting runs
// before it, so where he'll be this frame is taken on from how he went the last (what he held trailed 0.3 behind his hands, in his belly).
import * as THREE from 'three'
import { armful, FACE_GAP, keptOff, nearSide, offHead, overTable, roundEdge, allDown, laidBy, type Armful, type Edge } from '@/game/kitchen/armful'
import { cubbyReachAt } from '@/game/kitchen/cubbyTake'
import { clearOf, comingUp, HAND_HALF, READY_APART, READY_OUT } from '@/game/kitchen/sackTake'
import { TRAY_AT } from '@/scene/people/StaffFigure'
import { ALONG, FIGURES, KITCHEN_SLID, LAY } from '@/shops/grill/bar'
import { atHolder, goesOnFrom, toItsEnd, toKnife } from './boardHands'
import { CHEF_TRIP, CUBBY_REACH, inHandFrom, SACK_ACROSS, SACK_HAND_GAP, SACK_HEAP, SACK_LIFT_MOST, SACK_MOUTH, SACK_MOUTHS, SACK_OVER } from './crew'
import { BOARD_COOK_AT, COOK_TABLE } from './kitchen'
import { TABLE_T } from './common'
import { UP } from './tuning'
import type { Piece } from './piece'

/** a piece's food laid flat along the table, about its own origin: from his side out toward the fire, up, and along (his right, at the board) */
export interface HeldBox { out: [number, number]; up: [number, number]; right: [number, number] }
/** the table's front edge, its top at the world's 0 */
const EDGE: Edge = { at: COOK_TABLE.lay[1], top: 0, under: -TABLE_T }
/** how much of his hand's between its middle and what lies on it (it gives a little under it) */
const PALM = 0.045
/** carried at his waist (StaffFigure's carry): how far out from his feet, and how far under what CrewWalk calls his hand (TRAY_AT) his hands'
 * middles are; the armful's near side this far out at the least: his belly's front */
const WAIST_OUT = 0.658, WAIST_DOWN = 0.066, BELLY = 0.48
/** out of a sack, held before his chest, over the sack: its near side no nearer him than this */
const CHEST = 0.4
/** how far either side of its middle his hands are under it, at the most; and how high over the table he has it, clear of the board, his hands under it */
const HANDS_APART = 0.2
export const OVER_TABLE = 0.165
/** how quickly it goes from one hold to the next (of what's left, a second); up out of a sack, over what's in its way */
const SETTLE = 11, LIFTS = 18

const A = {
  keys: null as string[] | null, held: [] as Piece[], boxes: [] as HeldBox[], arm: armful([]) as Armful, measured: false, on: false,
  fig: null as THREE.Object3D | null,
  /** the trip his way to a sack has been worked out for (its first frame gone by) */
  setOff: null as string[] | null,
  /** where he is and how he's turned, as last drawn; how he went that frame, and how long it was */
  pos: new THREE.Vector3(), yaw: 0, step: new THREE.Vector3(), turn: 0, dt: 0,
  /** the armful's middle before him and to his right, and its underside (the world's height) */
  ahead: 0, right: 0, low: 0,
  /** how much further out than that it is, off his face; and his head */
  face: 0, head: null as THREE.Object3D | null,
  /** his hands: under it (0) .. over it (1), by way of his side of it; at its two ends (1) or under it */
  over: 0, ends: 0,
}
/** where the armful is this frame: its middle over the floor, its underside; which way it lies, and which way is out from him */
const MID = new THREE.Vector3(), DIR = new THREE.Vector3(), OUT = new THREE.Vector3()
const FWD = new THREE.Vector3(), SIDE = new THREE.Vector3(), P = new THREE.Vector3(), V = new THREE.Vector3()
/** where he'd have it by CrewWalk; and what that is at his waist (his own units) */
const AT_HAND = new THREE.Vector3(), AT_WAIST = new THREE.Vector3(...TRAY_AT)
const HANDS = { left: new THREE.Vector3(), right: new THREE.Vector3() }

/** which way he faces, and his right, turned `yaw` */
const faces = (yaw: number) => { FWD.set(Math.sin(yaw), 0, Math.cos(yaw)); SIDE.set(-FWD.z, 0, FWD.x) }
/** a place by him as he'll be this frame (`P`, `faces`), as it is by him where he's drawn yet (StaffFigure takes a hand's place in the world into
 * his own frame before CrewWalk moves him on) */
function asDrawn(v: THREE.Vector3) {
  v.sub(P)
  const a = v.dot(FWD), s = v.dot(SIDE), y = v.y
  return v.set(A.pos.x + Math.sin(A.yaw) * a - Math.cos(A.yaw) * s, A.pos.y + y, A.pos.z + Math.cos(A.yaw) * a + Math.sin(A.yaw) * s)
}
const ease = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }

/** his figure: the one whose hands CrewWalk has at CHEF_TRIP.hand */
function hisFigure(): THREE.Object3D | null {
  let best: THREE.Object3D | null = null, near = 4
  for (const o of FIGURES.keys()) {
    if (o.userData.fetcher !== true || !o.parent || !o.visible) continue
    const d = o.getWorldPosition(V).distanceTo(CHEF_TRIP.hand)
    if (d < near) { near = d; best = o }
  }
  return best
}

/** (item 1834) coming up to a sack, a crate or the basket he's to take something out of: his hands up before his chest, out over it as he's turned to it,
 * and on it as he's there, till he has it in hand */
function comesUp(fig: THREE.Object3D, yaw: number) {
  const T = CHEF_TRIP
  // (the first frame of his way there, where he's going isn't worked out yet: CrewWalk's)
  const first = A.setOff !== T.keys, taking = T.phase === 'taking'
  A.setOff = T.phase === 'toStore' || taking ? T.keys : null
  if (first || !A.setOff || !fig.parent || !SACK_HEAP.length) return
  const off = V.copy(SACK_MOUTH).sub(fig.position).setY(0).length()
  if (off < 1e-4) return
  V.divideScalar(off)
  const at = comingUp(taking ? 0 : Math.hypot(T.spot.x - fig.position.x, T.spot.z - fig.position.z), V.x * Math.sin(yaw) + V.z * Math.cos(yaw))
  if (!at) return
  let apart = SACK_HAND_GAP
  ACROSS.copy(SACK_ACROSS)
  if (at === 'ready') {
    // (turned with him: no nearer anything than he is)
    V.set(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(READY_OUT).add(fig.position).setY(Math.min(SACK_OVER.y, fig.position.y + SACK_LIFT_MOST))
    ACROSS.set(Math.cos(yaw), 0, -Math.sin(yaw))
    apart = READY_APART
  } else if (taking) V.copy(SACK_MOUTH)
  else V.multiplyScalar(Math.min(off, Math.hypot(SACK_MOUTH.x - T.spot.x, SACK_MOUTH.z - T.spot.z))).add(fig.position).setY(SACK_OVER.y)
  HANDS.left.copy(V).addScaledVector(ACROSS, apart)
  HANDS.right.copy(V).addScaledVector(ACROSS, -apart)
  fig.parent.localToWorld(HANDS.left)
  fig.parent.localToWorld(HANDS.right)
  fig.userData.handsAt = HANDS
}
const ACROSS = new THREE.Vector3()

/** (item 1834) how low the underside of what he has may be, `f` of the way from where it is to where he'll hold it (`ahead`, `right`), over the open sacks'
 * and the crates' rims as well or over what's heaped there only (`P`, `faces`, `DIR` as they are this frame) */
function leastLow(frame: THREE.Object3D, arm: Armful, ahead: number, right: number, f: number, rims: boolean): number {
  // (no nearer him than his face lets it)
  const out = THREE.MathUtils.lerp(A.ahead, ahead, f)
  V.copy(P).addScaledVector(FWD, A.face > 0 ? Math.max(out, A.ahead + A.face) : out).addScaledVector(SIDE, THREE.MathUtils.lerp(A.right, right, f)).setY(0)
  frame.worldToLocal(V)
  return clearOf(SACK_HEAP, V.x, V.z, DIR, arm.right / 2 + 0.025, arm.up, rims ? SACK_MOUTHS : undefined) - V.y
}
/** out of a sack, a crate or the basket: up first over its rim and what's left in it, then in to him over them: `ahead`, `right` and `low` where he'll
 * hold it */
function drawIn(frame: THREE.Object3D, arm: Armful, ahead: number, right: number, low: number, dt: number) {
  let over = low
  for (let i = 0; i <= 4; i++) over = Math.max(over, leastLow(frame, arm, ahead, right, i / 4, true))
  A.low += (over - A.low) * (1 - Math.exp(-(over > A.low ? LIFTS : SETTLE) * dt))
  // (in as far as it's up for)
  let f = 1 - Math.exp(-SETTLE * dt)
  while (f > 0.02 && leastLow(frame, arm, ahead, right, f, true) > A.low + 0.015) f /= 2
  if (f > 0.02) { A.ahead += (ahead - A.ahead) * f; A.right += (right - A.right) * f }
  // (him turned and gone on with it: never through the rest)
  A.low = Math.max(A.low, leastLow(frame, arm, ahead, right, 0, false))
  // (well away from them)
  frame.worldToLocal(V.copy(P))
  if (SACK_MOUTHS.every((m) => Math.hypot(V.x - m.x, V.z - m.z) > m.r + GONE)) { SACK_HEAP.length = 0; SACK_MOUTHS.length = 0 }
}
/** past this far off the last of them, what's heaped there is no longer in his way */
const GONE = 1.2

const HEAD_IN = new THREE.Matrix4(), TO_HEAD = new THREE.Matrix3(), AWAY = new THREE.Vector3(), NEAR = new THREE.Vector3()
/** (item 1834) how much further out before him what he has must be, its middle over the floor at MID and its underside at `low` (he and it as they'll be this
 * frame), for it and his hands at its ends to be off his face as he leans and nods. Lifted over a heap higher than his chin, or an armful brought up over the
 * table's edge as he leans in with it, it went up to 11 cm into his face */
function offFace(fig: THREE.Object3D, arm: Armful, low: number): number {
  let q = A.head
  while (q && q !== fig) q = q.parent
  if (!q) A.head = fig.getObjectByName('head') ?? null
  if (!A.head) return 0
  HEAD_IN.copy(A.head.matrixWorld).invert()
  AWAY.set(Math.sin(A.yaw), 0, Math.cos(A.yaw)).applyMatrix3(TO_HEAD.setFromMatrix4(HEAD_IN))
  const by = FACE_GAP * AWAY.length()
  let far = 0
  for (let k = 0; k <= 1; k += 0.25) for (let s = -0.5; s <= 0.5; s += 0.5) {
    NEAR.copy(MID).addScaledVector(DIR, s * arm.right).addScaledVector(OUT, -nearSide(arm.out, k)).setY(low + arm.up * k)
    far = Math.max(far, offHead(asDrawn(NEAR).applyMatrix4(HEAD_IN), AWAY, by))
  }
  if (A.ends > 0.5) for (let k = -1; k <= 1; k += 2) for (let s = -1; s <= 1; s += 2) {
    NEAR.copy(MID).addScaledVector(DIR, s * (arm.right / 2 + 0.025)).addScaledVector(OUT, -HAND_HALF).setY(low + arm.up / 2 + k * HAND_HALF)
    far = Math.max(far, offHead(asDrawn(NEAR).applyMatrix4(HEAD_IN), AWAY, by))
  }
  return far
}

/**
 * What he has in his hands this frame, if anything: `find` the piece of a key, `boxOf` how one lies (false: not there to be measured yet),
 * `lying` the highest of what's on the board where the armful will be over it, `further` in than it would be at his waist. True with it in hand (heldAt has
 * each piece's place).
 */
export function bringArms(dt: number, find: (key: string) => Piece | undefined, boxOf: (p: Piece) => HeldBox | null, lying: (out: number, right: number, further: number) => number): boolean {
  const T = CHEF_TRIP
  // (item 1829: at his place, till he's turned round to the board with it)
  const inHand = T.keys.length > 0 && (T.phase === 'toBoard' || T.phase === 'prepping' || (T.phase === 'taking' && T.t > inHandFrom(T.store, T.lidUp)))
  if (T.phase === 'idle' || (T.phase === 'prepping' && !inHand)) { A.on = false; A.fig = null; return false }
  // where he is, and how he goes
  const was = A.fig
  if (!A.fig || !A.fig.parent || !inHand) A.fig = hisFigure()
  const fig = A.fig
  if (!fig) { A.on = false; return false }
  fig.getWorldPosition(P)
  const yaw = fig.rotation.y
  if (was === fig) { A.step.subVectors(P, A.pos); A.turn = Math.atan2(Math.sin(yaw - A.yaw), Math.cos(yaw - A.yaw)) } else { A.step.set(0, 0, 0); A.turn = 0 }
  A.pos.copy(P)
  A.yaw = yaw
  const on = A.dt > 1e-5 ? Math.min(2, dt / A.dt) : 0
  A.dt = dt
  if (A.keys !== T.keys) { A.keys = T.keys; A.measured = false; A.on = false }
  if (!inHand) { A.on = false; if (T.store === 'sacks') comesUp(fig, yaw); return false }
  if (!A.measured) {
    A.held = T.keys.map(find).filter((p): p is Piece => !!p)
    const boxes = A.held.map(boxOf)
    A.measured = boxes.every(Boolean)
    A.boxes = boxes.map((b) => b ?? { out: [-0.1, 0.1], up: [-0.05, 0.05], right: [-0.2, 0.2] })
    A.arm = armful(A.boxes.map((b) => ({ out: b.out[1] - b.out[0], right: b.right[1] - b.right[0], up: b.up[1] - b.up[0] })))
  }
  const arm = A.arm, cubby = T.store === 'cubby', sacks = T.store === 'sacks', taking = T.phase === 'taking'
  /** coming out of the fridge under the table by his hand */
  const outOf = cubby && taking && CUBBY_REACH.leaf >= 0
  /** (item 1829) how far up over the table's edge he's to have it by now (boardHands' comeOver: his hand's there, `held` where it'd be without) */
  const lift = taking ? 0 : T.up
  if (lift > 0) AT_HAND.copy(T.held).applyMatrix4(fig.matrixWorld); else AT_HAND.copy(T.hand)
  /** CrewWalk has his hands somewhere of its own just now: lifting it out of a sack, holding it in off the freezer, taking it */
  const own = lift > 0 ? T.held.distanceTo(AT_WAIST) > 0.02 : !!fig.userData.handsAt && fig.userData.handsAt !== HANDS
  const over = Math.max(OVER_TABLE, lying(arm.out, arm.right, A.on ? A.face : 0) + 0.02)
  faces(yaw)
  V.subVectors(AT_HAND, P)
  const handAhead = V.dot(FWD), handRight = V.dot(SIDE)
  // ---- where he'd have it now, in his own frame
  let ahead = Math.max(WAIST_OUT, BELLY + arm.out / 2), right = 0, low = AT_HAND.y - WAIST_DOWN + PALM, over1 = 0, ends = 0
  if (own || taking) {
    if (sacks) {
      // (held by its ends before his chest, over the sack)
      ahead = Math.max(handAhead, CHEST + arm.out / 2); right = handRight; low = AT_HAND.y - arm.up / 2; ends = 1
    } else if (outOf) {
      // (hanging from the hand that took it as far as the fridge's mouth, then up round the table's edge onto his palm)
      const r = cubbyReachAt(T.t), up = ease(1 - r)
      over1 = 1 - up
      const hang = r >= 1 ? T.hand.y : CUBBY_REACH.mouth.y
      low = THREE.MathUtils.lerp(hang - PALM - arm.up, over, up)
      ahead = THREE.MathUtils.lerp(handAhead, ahead, up)
      right = handRight * (1 - up)
    } else if (own) {
      ahead = Math.max(handAhead, BELLY + arm.out / 2); right = handRight; low = AT_HAND.y + PALM
    }
  }
  low = Math.max(low, THREE.MathUtils.lerp(low, over, ease(lift)))
  if (!A.on) {
    // (just taken: where his hand has it; out of a sack, from in among the others)
    A.on = true
    A.ahead = ahead; A.right = right; A.low = low; A.over = over1; A.ends = ends; A.face = 0
    if (sacks && fig.parent) {
      fig.parent.localToWorld(V.copy(SACK_MOUTH)).sub(P)
      A.ahead = V.dot(FWD); A.right = V.dot(SIDE); A.low = P.y + V.y - arm.up / 2
    }
  } else {
    const k = taking && !sacks ? 1 : 1 - Math.exp(-SETTLE * dt)
    // (out of a sack: drawIn, below)
    if (!sacks) {
      A.ahead += (ahead - A.ahead) * k
      A.right += (right - A.right) * k
      A.low += (low - A.low) * k
    }
    A.over += (over1 - A.over) * k
    A.ends += (ends - A.ends) * k
  }
  // ---- where that is this frame, him gone on as he was going (no further than his place at the board)
  P.copy(A.pos).addScaledVector(A.step, on)
  if (!taking && fig.parent) {
    fig.parent.localToWorld(V.copy(BOARD_COOK_AT))
    if (Math.hypot(V.x - A.pos.x, V.z - A.pos.z) <= A.step.length() * on) P.set(V.x, P.y, V.z)
  }
  faces(yaw + A.turn * on)
  // (square across him; what comes out of the fridge along the table's edge all the way, the way he turns to be at the board)
  if (cubby) DIR.copy(ALONG); else DIR.copy(SIDE)
  OUT.crossVectors(UP, DIR)
  if (sacks && fig.parent) drawIn(fig.parent, arm, ahead, right, low, dt)
  MID.copy(P).addScaledVector(FWD, A.ahead).addScaledVector(SIDE, A.right)
  // (up over the table before its leading side's at the edge; and out of the fridge, before the edge while it's level with it)
  let height = A.low
  if (outOf) {
    const lay = MID.dot(LAY), least = roundEdge(EDGE, arm.out, height, height + arm.up)
    if (cubbyReachAt(T.t) < 1 && lay < least) MID.addScaledVector(LAY, least - lay)
    // (off his face as it comes up over the table: not while it's level with the edge, before it)
    A.face = keptOff(A.face, offFace(fig, arm, height) * THREE.MathUtils.clamp(height / OVER_TABLE, 0, 1), dt)
    MID.addScaledVector(FWD, A.face)
  } else {
    A.face = keptOff(A.face, offFace(fig, arm, height), dt)
    MID.addScaledVector(FWD, A.face)
    // (how far its nearest side's out from over the table: before its edge, or past its end; in his hands before the fridge, when he can't
    // get at its doors and has it at his waist there, as well as on the way)
    const front = (arm.out * Math.abs(OUT.dot(LAY)) + arm.right * Math.abs(DIR.dot(LAY))) / 2
    const end = (arm.out * Math.abs(OUT.dot(ALONG)) + arm.right * Math.abs(DIR.dot(ALONG))) / 2
    const out = Math.max(MID.dot(LAY) - front - EDGE.at, MID.dot(ALONG) - KITCHEN_SLID.dot(ALONG) - end - COOK_TABLE.along[1])
    height += (Math.max(over, height) - height) * overTable(out)
    // (up there it's before his face again)
    const more = offFace(fig, arm, height)
    A.face += more
    MID.addScaledVector(FWD, more)
  }
  MID.y = height
  // ---- his hands with it: at its ends, or under it (where he's drawn now: his figure's moved on after)
  if (!taking || sacks || (outOf && own)) {
    const e = A.ends, turn = A.over * Math.PI
    const back = Math.sin(turn) * (arm.out / 2 + PALM), up = THREE.MathUtils.lerp(-Math.cos(turn) * (arm.up / 2 + PALM), 0, e)
    const apart = THREE.MathUtils.lerp(Math.min(HANDS_APART, Math.max(0.09, arm.right / 2 - 0.07)), arm.right / 2 + 0.025, e)
    V.copy(MID).addScaledVector(OUT, -back)
    V.y = MID.y + arm.up / 2 + up
    if (outOf) {
      // (the other hand's at the door)
      const h = fig.userData.handsAt as { left: THREE.Vector3; right: THREE.Vector3 }
      const mine = h.left.distanceToSquared(T.hand) < h.right.distanceToSquared(T.hand) ? h.left : h.right
      if (cubbyReachAt(T.t) < 1) mine.copy(asDrawn(V))
    } else {
      asDrawn(HANDS.left.copy(V).addScaledVector(DIR, -apart * oneHand()))
      asDrawn(HANDS.right.copy(V).addScaledVector(DIR, apart))
      his(fig)
    }
  }
  return true
}

/** what's to be cut is on his left hand alone, by its middle, as his right goes to the knife (item 1829's `lead`): how far out his left still is */
const oneHand = () => 1 - 0.8 * ease(CHEF_TRIP.phase === 'taking' ? 0 : CHEF_TRIP.lead)
/** his hands (HANDS) told his figure this frame, his right one on its way to the knife by then */
function his(fig: THREE.Object3D) {
  if (CHEF_TRIP.phase !== 'taking' && CHEF_TRIP.lead > 0) toKnife(fig, HANDS.right, CHEF_TRIP.lead)
  fig.userData.handsAt = HANDS
  fig.userData.handsKeep = false
}
/** which way what he holds lies this frame (Roasting's flatQ takes it) */
export const heldDir = () => DIR
/** where the piece of `key` goes this frame, its node's place in `frame`; false: not one he has */
export function heldAt(p: Piece, frame: THREE.Object3D, out: THREE.Vector3): boolean {
  const i = A.held.indexOf(p)
  if (i < 0) return false
  const at = A.arm.at[i], b = A.boxes[i]
  out.copy(MID).addScaledVector(OUT, at.out - (b.out[0] + b.out[1]) / 2).addScaledVector(DIR, at.right - (b.right[0] + b.right[1]) / 2)
  out.y = MID.y + at.up - b.up[0]
  frame.worldToLocal(out)
  return true
}

// ---- laying them down on the board, his place at it reached

/** each piece being laid: from where and how it was in his hands, to where, how long since he began, which one in turn it is */
interface Laid { from: THREE.Vector3; to: THREE.Vector3; q: THREE.Quaternion; t: number; n: number; box: HeldBox }
const LAID = new WeakMap<Piece, Laid>()
const DOWN = { fig: null as THREE.Object3D | null, pieces: [] as Piece[], a: null as Piece | null, b: null as Piece | null, t: 0, left: new THREE.Vector3(), right: new THREE.Vector3() }
/** (item 1829) from where he had hold of it to where he lays it from (s): in one frame his hands went from the two ends of a burdock to its middle */
const REGRIP_S = 0.14
/** he's there with them: each laid from his hands, the one on top first */
export function layFrom(pieces: Piece[]) {
  const order = [...pieces].sort((a, b) => (A.arm.at[A.held.indexOf(b)]?.up ?? 0) - (A.arm.at[A.held.indexOf(a)]?.up ?? 0))
  order.forEach((p, n) => {
    const box = A.boxes[A.held.indexOf(p)]
    if (box) LAID.set(p, { from: p.node.position.clone(), to: p.node.position.clone(), q: p.node.quaternion.clone(), t: 0, n, box })
  })
  DOWN.fig = hisFigure()
  DOWN.pieces = order.filter((p) => LAID.has(p))
  DOWN.a = DOWN.b = null
  DOWN.t = 0
  DOWN.left.copy(HANDS.left)
  DOWN.right.copy(HANDS.right)
}
/** how far down a piece is this frame (0 in his hands .. 1 lying), its place in between put on its node given where it's to lie (`at`, `q`, its
 * node's frame's; `arc` higher on the way); 1 when it isn't being laid */
export function layDown(p: Piece, dt: number, at: THREE.Vector3, q: THREE.Quaternion, arc: (k: number) => number): number {
  const L = LAID.get(p)
  if (!L) return 1
  L.t += dt
  L.to.copy(at)
  const k = laidBy(L.t, L.n)
  p.node.position.lerpVectors(L.from, at, k)
  p.node.position.y += arc(k)
  p.node.quaternion.slerpQuaternions(L.q, q, k)
  if (k >= 1) LAID.delete(p)
  return k
}

const C0 = new THREE.Vector3()
/** how low his hands go over the board: its wood, and the hand's own half */
const OVER_WOOD = 0.047 + HAND_HALF + 0.003
/** (item 1829) which of them each of his hands goes with: of those going furthest to its side the one laid last (picked afresh every frame by where they were
 * just then, a hand went from one to another as they came to lie side by side, 21 cm in a frame) */
function whichTwo() {
  let lo = Infinity, hi = -Infinity
  for (const p of DOWN.pieces) { const at = goesTo(p); lo = Math.min(lo, at); hi = Math.max(hi, at) }
  for (const p of DOWN.pieces) { const at = goesTo(p); if (at < lo + 0.05) DOWN.a = p; if (at > hi - 0.05) DOWN.b = p }
}
const goesTo = (p: Piece) => { const L = LAID.get(p); return L ? L.to.dot(ALONG) + (L.box.right[0] + L.box.right[1]) / 2 : p.node.position.dot(ALONG) }
/** his hands with what he's laying (the pieces moved for this frame already): under it to begin with, out from under it on his side as it comes down;
 * on one piece's two ends, or each on one of two going to either side; let go once they all lie */
export function layHands(dt: number) {
  const fig = DOWN.fig
  if (!fig) return
  DOWN.t += dt
  if (!fig.parent || DOWN.t > allDown(DOWN.pieces.length) || CHEF_TRIP.phase !== 'prepping') { DOWN.fig = null; DOWN.pieces = []; return }
  fig.getWorldPosition(P)
  if (!DOWN.a) whichTwo()
  let far = 0
  const middle = (p: Piece, out: THREE.Vector3) => {
    // (its box's middle, laid flat along the table: turned as it's turned now)
    const L = LAID.get(p), box = L?.box ?? A.boxes[A.held.indexOf(p)]
    out.set(0, 0, 0)
    if (box) {
      out.addScaledVector(DIR, (box.right[0] + box.right[1]) / 2).addScaledVector(OUT, (box.out[0] + box.out[1]) / 2)
      out.y += (box.up[0] + box.up[1]) / 2
    }
    out.add(p.node.position)
    p.node.parent?.localToWorld(out)
    return out
  }
  const { a, b } = DOWN
  if (!a || !b) return
  const spread = THREE.MathUtils.clamp((middle(b, C0).dot(ALONG) - middle(a, C0).dot(ALONG)) / 0.4, 0, 1)
  for (const [h, p, s] of [[HANDS.left, a, -1], [HANDS.right, b, 1]] as const) {
    const L = LAID.get(p), k = L ? laidBy(L.t, L.n) : 1, box = L?.box ?? A.boxes[A.held.indexOf(p)]
    const deep = box ? box.out[1] - box.out[0] : 0.1, tall = box ? box.up[1] - box.up[0] : 0.1, long = box ? box.right[1] - box.right[0] : 0.2
    middle(p, h).addScaledVector(ALONG, s * Math.min(HANDS_APART, Math.max(0.09, long / 2 - 0.07)) * (1 - spread) * (s < 0 ? oneHand() : 1)).addScaledVector(LAY, (deep / 2 + PALM) * ease(k * 1.6))
    h.y += THREE.MathUtils.lerp(-tall / 2 - PALM, 0.01, ease(k * 1.6))
    if (h.y < OVER_WOOD) h.y = OVER_WOOD
    far = Math.max(far, P.dot(LAY) - h.dot(LAY))
  }
  if (DOWN.t < REGRIP_S) { const k = 1 - ease(DOWN.t / REGRIP_S); HANDS.left.lerp(DOWN.left, k); HANDS.right.lerp(DOWN.right, k) }
  // (item 1829: what he does with it goes on from there; with the knife in his right by then, that's boardHands' already, his left on its way to the thing's
  // end as it all but lies)
  const board = fig.userData.handsAt as typeof HANDS | undefined, withKnife = atHolder() && !!board && board !== HANDS
  if (!withKnife) his(fig)
  goesOnFrom(fig, HANDS.right, HANDS.left)
  if (withKnife) { HANDS.right.copy(board.left); HANDS.left.lerp(board.right, toItsEnd(DOWN.t)); fig.userData.handsAt = HANDS; fig.userData.handsKeep = false }
  // (leaning in to what's further over the board, no less than he's bent to it already)
  fig.userData.lean = Math.max((fig.userData.lean as number | undefined) ?? 0, 0.24 * Math.min(1, Math.max(0, (far - 0.7) / 0.7)) * Math.sin(Math.PI * Math.min(1, DOWN.t / allDown(DOWN.pieces.length))))
}
