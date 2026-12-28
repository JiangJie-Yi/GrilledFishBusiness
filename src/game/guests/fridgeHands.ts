// (item 1931, the owner's 「我剛剛看一下人物並沒有用手來開飲料櫃門」) Helping oneself at a glass-doored drinks fridge, beat by beat: a hand out to the
// handle of the leaf the drink's behind, that leaf drawn open by it, a step over before the opening, the hand going round the leaf's edge to keep it open, the
// other hand in to the very bottle and out with it, a step back, the leaf let go of and swinging to by itself, as a shop's fridge door does. Both leaves had
// swung open by themselves as anyone came near, their hands at their sides, and the drink was there in them after a while.
// Pure: GuestBar3D stands them and moves the leaf by it, FolkFigure's hands follow it. Lengths in the fridge's own measure: x across (their right as they
// face it), z out from its front.

import { DIP_S } from './fridgeHop'

/** the leaf it's behind: the one on their left as they face it, or on their right (each hinged on its outer edge, its handle by the middle) */
export type Leaf = 0 | 1
export const leafOf = (x: number): Leaf => (x < 0 ? 0 : 1)

/** when each beat's done (s): turned to it; the hand on the handle; the leaf open; stepped over before the opening; the other hand on the drink; and from
 * `back`, stepping back again, the leaf let go of and the drink out from in front of it (`off`); the hands back at their sides */
export const FRIDGE_T = { turn: 0.32, on: 0.42, wide: 1.06, stepFrom: 0.66, inBy: 1.1, grab: 1.5, back: 1.58, off: 2.05, end: 2.24 } as const
/** (item 1991) one jumped for (fridgeHop), `up` seconds up: when they're at the top of it, the drink taken hold of there; and how much later all that follows is */
export const hopTop = (up: number) => FRIDGE_T.inBy + DIP_S + up
export const hopLate = (up: number) => (up > 0 ? hopTop(up) + up + 0.1 - FRIDGE_T.back : 0)
/** (from when they step back: the leaf let go of; the step done; the hand back at their side) */
export const LEAF_LET = 0.24, LEAF_OFF = FRIDGE_T.off - FRIDGE_T.back, HAND_BACK = 0.36
/** (taken in their left hand (the right leaf's: the right has the leaf), across to the right before them, as it's carried: from when, and how long) */
export const PASS_AT = 2.08, PASS_S = 0.46
/** how long it takes (s) */
export const fridgeStay = (leaf: Leaf, up = 0) => (leaf === 0 ? FRIDGE_T.end : PASS_AT + PASS_S) + hopLate(up)
/** how far a leaf's drawn open by hand, of square out from the front (1): a little past it, out of the way of one stood before the opening */
export const LEAF_BY_HAND = 1.08
/** how long a leaf takes to swing to by itself once it's let go of (or open, the pair swung wide by a click) (s) */
export const LEAF_S = 0.45

const ease = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
/** how far open a leaf let go of (or swung wide) is, `t` seconds on, `from` how far it was, `to` where it's going */
export const leafSwung = (from: number, to: number, t: number) => from + (to - from) * ease(t / LEAF_S)
const span = (t: number, a: number, b: number) => ease((t - a) / (b - a))

/** one hand at a leaf: `pull` out to it (1: on it), `leaf` how far open it has it (of square out; null, not in its hand: it swings to by itself), `round` how
 * far round the leaf's edge to its inner face it's gone, `step` how far over before the opening they've stepped */
export type LeafHold = { pull: number; leaf: number | null; round: number; step: number }
export const newLeafHold = (): LeafHold => ({ pull: 0, leaf: null, round: 0, step: 0 })
/** `t` seconds since they came to it, `u` since they stepped back from it (null: not yet; called off halfway, `t` stays as it was) */
export function leafHold<T extends LeafHold>(t: number, u: number | null, out: T): T {
  const T = FRIDGE_T
  out.pull = span(t, 0.08, T.on) * (u === null || u < LEAF_LET ? 1 : 1 - span(u, LEAF_LET, LEAF_LET + HAND_BACK))
  out.leaf = t < T.on || (u !== null && u >= LEAF_LET) ? null : LEAF_BY_HAND * span(t, T.on, T.wide)
  out.round = span(t, T.stepFrom + 0.2, T.inBy + 0.06)
  out.step = span(t, T.stepFrom, T.inBy) * (u === null ? 1 : 1 - span(u, 0, LEAF_OFF))
  return out
}

/** a customer at it: `turn` how far round to it they've turned (0..1), their hand on the leaf (LeafHold), `take` the other hand out to the drink (1: on it),
 * `has` it's in that hand, `lift` it's off its shelf, `pass` how far across to their right hand one taken in the left is (0..1) */
export type FridgeBeat = LeafHold & { turn: number; take: number; has: boolean; lift: number; pass: number }
export const newFridgeBeat = (): FridgeBeat => ({ ...newLeafHold(), turn: 0, take: 0, has: false, lift: 0, pass: 0 })
export function fridgeBeat(t: number, leaf: Leaf, out: FridgeBeat = newFridgeBeat(), up = 0): FridgeBeat {
  const T = FRIDGE_T, late = hopLate(up), back = T.back + late, grab = up > 0 ? hopTop(up) : T.grab
  leafHold(t, t < back ? null : t - back, out)
  out.turn = span(t, 0, T.turn)
  // (item 1991: jumped for, the hand up as they go up, and out over its shelf's edge with it before it comes down with them)
  out.take = t < grab ? span(t, up > 0 ? grab - up - 0.05 : T.wide, grab - 0.03) : 1 - span(t, grab + 0.04, up > 0 ? grab + up + 0.18 : T.off)
  out.has = t >= grab
  out.lift = span(t, grab, grab + 0.12)
  out.pass = leaf === 0 ? 0 : Math.min(1, Math.max(0, (t - PASS_AT - late) / PASS_S))
  return out
}

// The shop's own. A drink off the floor put back: the one leaf it's behind, by the hand that's free, among the customers: a hand on it and kept open beside them as a
// customer does (leafHold). A drink of their own, the shop shut and nobody behind them: the pair of leaves, a hand on each, drawn open as they step back out of
// their way, let go of to run on open by themselves; and in between them.

/** the pair: the hands on the handles by `on` (s), the leaves let go of at `let`, `k` of square out open; in between them from `in`, that taking `step` */
export const PAIR = { on: 0.34, let: 0.8, k: 0.65, in: 1.04, step: 0.7 } as const
/** how long a leaf runs on open once it's let go of as it's drawn (s): off as fast as the hand had it */
export const FLING_S = 0.3
/** how far open a leaf let go of `from` open is, `t` seconds on */
export const leafFlung = (from: number, t: number) => { const k = 1 - Math.min(1, Math.max(0, t / FLING_S)); return 1 - (1 - from) * k * k }
/** `pull` both hands out to their leaves (1: on them), `leaf` how far open they have them (null: not in them), `back` how far back out of their way they've stepped, `into` how far
 * in between them after */
export type PairBeat = { pull: number; leaf: number | null; back: number; into: number }
export const newPairBeat = (): PairBeat => ({ pull: 0, leaf: null, back: 0, into: 0 })
export function pairBeat(t: number, out: PairBeat = newPairBeat()): PairBeat {
  const u = Math.min(1, Math.max(0, (t - PAIR.on) / (PAIR.let - PAIR.on)))
  out.pull = t < PAIR.let ? span(t, 0.04, PAIR.on) : 1 - span(t, PAIR.let, PAIR.let + 0.3)
  out.leaf = t < PAIR.on || t >= PAIR.let ? null : PAIR.k * u * u
  out.back = ease(u)
  out.into = span(t, PAIR.in, PAIR.in + PAIR.step)
  return out
}
/** where they stand to the pair, out from the front before its middle: right up to it, and stepped back out of its way */
export const PAIR_Z = { folk: { near: 0.43, far: 0.7 }, owner: { near: 0.49, far: 0.775 } } as const

/** how wide a head is from its middle, its hair with it (a customer's or the staff's; the owner's), how far it's to the leaf's side of their feet as they're
 * at it, and how far `on` of them (the fridge's measure): the widest of them, more than half an opening's width. (Item 2012: `in`, how much further on as a customer reaches in: a step nearer,
 * upright, side-on, the way game/staff/shortArm's FETCHING has them do it) */
export const HEAD = { folk: { r: 0.25, side: 0, in: 0.055 }, owner: { r: 0.31, side: 0.01, in: 0 }, on: 0.06 } as const
export type Who = 'folk' | 'owner'
/** where they stand to pull a leaf open: `x` from the front's middle, before the other one, their head out of the way of its swing; `z` out from it, their
 * back clear of whoever's sat at the bar behind them; and stepped over before the opening, between the leaf stood open and the shut one's edge (`in`). (The
 * first go was measured by the belly alone: the head went a hand's breadth through the open leaf as they reached in) */
// (item 2012: and closer in with the step, `near`, their head just clear of the shut leaf's front: an arm as short as theirs is in there with their shoulder)
export const STAND = { folk: { x: 0.3, z: 0.41, in: -0.11, near: 0.41 }, owner: { x: 0.28, z: 0.46, in: -0.04, near: 0.45 } } as const
/** how much nearer one `size` of a grown-up's in (their head's smaller, their arm shorter) */
export const nearIn = (who: Who, size = 0.82) => STAND[who].near - Math.max(0, 0.82 - size) * 0.3
export const standAt = (leaf: Leaf, step = 0, who: Who = 'folk', size = 0.82): [number, number] => {
  const P = STAND[who]
  return [(leaf === 0 ? 1 : -1) * (P.x + (P.in - P.x) * step), P.z + (nearIn(who, size) - P.z) * step]
}
/** and their head's middle there (reaching in once they've stepped over) */
export const headAt = (leaf: Leaf, step = 0, who: Who = 'folk'): [number, number] => {
  const [x, z] = standAt(leaf, step, who)
  return [x - (leaf === 0 ? 1 : -1) * HEAD[who].side, z - HEAD.on - HEAD[who].in * Math.max(0, 20 * step - 19)]
}

/** a leaf as it's hung (blender/drinkfridge.py, fridge.tsx's pivots): its hinge from the middle and out from the front, how wide it is; and in its own frame,
 * from its hinge: its handle's bar (`x` toward its free edge, `z` out), and its thickness, front and back */
export const HINGE_X = 0.422, HINGE_Z = 0.074, LEAF_W = 0.42
export const HANDLE = { x: 0.398, z: -0.011 }, FACE_Z = -0.049, BACK_Z = -0.079
/** someone going by as they've the handle in their hand: they wait till they're past, this long at the most (s): how far off its hinge one's middle must be for the leaf
 * to swing clear of them (half a body and a little on its width); the backs of those sat at the bar are out past it. (A glass door drawn through the face of
 * whoever was on their way back from the fridge beside it) */
export const LEAF_ROOM = LEAF_W + 0.17, LEAF_WAIT_S = 2.2
/** whether one stood at (x, z), across from the front's middle and out from it, is where `leaf` would swing */
export function inLeafsWay(leaf: Leaf, x: number, z: number): boolean {
  return Math.hypot((leaf === 0 ? x : -x) + HINGE_X, z - HINGE_Z) < LEAF_ROOM
}
/** where the hand has it, in the leaf's own frame (its `x` toward the free edge): on the handle's bar, round it from the front; and as they step over before
 * the opening (`round`), gone round the leaf's edge to its inner face, the palm on it, keeping it open beside them (kept by its handle all the while, the
 * arm was drawn out straight past the leaf's edge) */
export function gripAt(round: number): [number, number] {
  const k = Math.min(1, Math.max(0, round)), o = LEAF_W + 0.08
  const a = [HANDLE.x, HANDLE.z + 0.03], b = [o, HANDLE.z + 0.04], c = [o, BACK_Z - 0.06], d = [0.27, BACK_Z - 0.03]
  const p = (1 - k) ** 3, q = 3 * k * (1 - k) ** 2, r = 3 * k * k * (1 - k), s = k ** 3
  return [p * a[0] + q * b[0] + r * c[0] + s * d[0], p * a[1] + q * b[1] + r * c[1] + s * d[1]]
}
/** where a place on `leaf`, (x, z) in its own frame, is from the front's middle with it `k` of square out open */
export function onLeaf(leaf: Leaf, k: number, [x, z]: [number, number]): [number, number] {
  const a = (k * Math.PI) / 2, s = leaf === 0 ? 1 : -1
  return [s * (-HINGE_X + x * Math.cos(a) - z * Math.sin(a)), HINGE_Z + x * Math.sin(a) + z * Math.cos(a)]
}

/** (item 2040, the owner's 「跳躍的部份先取消」) how much of the way from its place on the shelf to the hand that's had it a drink has still to go, `out` over its shelf's edge and `down` (1..0), that hand on its way
 * out with `take` (1..0) of it still to come: one in reach comes along right behind the hand; one over their reach (`far`, how far off the hand is, in their own measure) slides out over its edge first, then
 * drops into it as things fall, quicker and quicker. All of it had gone in the first tenth of a second: off the top shelf it was simply in their hand */
export function offShelf(far: number, take: number, o: { out: number; down: number }) {
  const gone = 1 - take, near = 1 - ease(gone / 0.2), k = ease((far - 0.18) / 0.14), fell = Math.min(1, Math.max(0, (gone - 0.1) / 0.62))
  o.out = near + (1 - ease(gone / 0.32) - near) * k
  o.down = near + (1 - fell * fell - near) * k
  return o
}
