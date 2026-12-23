// (item 1831) What the second cook brings to the board, at most three pieces at once, as it lies over his two hands; how high he has it as he
// comes up to the table; its way round the table's edge out of the fridge under it; and how each piece is laid down from his hands. Before, all
// of what he brought hung in one place, one fish through the other two, at his waist: under the table's top, which it went through as he came
// up to the board, and slid from there through the table's edge to its place (the food's twice as big as it was). Pure numbers: Roasting moves
// the pieces and his hands by them. In his own frame: `out` before him, `right` to his right (what he holds lies along it), `up`.

/** a piece as it's held: how much of it's before him, to his right (its length) and up */
export interface HeldSize { out: number; right: number; up: number }
/** where the middle of a piece's box is from the middle of the armful, its underside `up` over the armful's */
export interface HeldAt { out: number; right: number; up: number }
export interface Armful { at: HeldAt[]; out: number; right: number; up: number }

/** how far apart two pieces lie side by side in his hands, and how deep one on top of two sinks into the dip between them (of their height) */
export const HELD_GAP = 0.012, HELD_NEST = 0.14
/** a piece taller than this many times its depth stands (a rice ball): nothing's laid on top of it, nor it on others */
const STANDS = 1.2

/**
 * How one, two or three pieces lie over his hands: one in the middle; two side by side, the bigger nearer him; three with the two biggest below
 * and the smallest on top of them, in the dip between (standing ones, rice balls, all in a row).
 */
export function armful(sizes: readonly HeldSize[]): Armful {
  const n = sizes.length
  if (!n) return { at: [], out: 0, right: 0, up: 0 }
  // (the biggest first; as they came where they're the same)
  const order = sizes.map((_, i) => i).sort((a, b) => sizes[b].out - sizes[a].out || a - b)
  const row = n < 3 || sizes.some((s) => s.up > STANDS * s.out) ? order : order.slice(0, 2)
  const at: HeldAt[] = sizes.map(() => ({ out: 0, right: 0, up: 0 }))
  const out = row.reduce((s, i) => s + sizes[i].out, 0) + HELD_GAP * (row.length - 1)
  let x = -out / 2
  for (const i of row) { at[i].out = x + sizes[i].out / 2; x += sizes[i].out + HELD_GAP }
  let up = Math.max(...row.map((i) => sizes[i].up))
  if (row.length < n) {
    const top = order[2]
    // (over where the two below meet, on the taller of them)
    at[top].out = -out / 2 + sizes[row[0]].out + HELD_GAP / 2
    at[top].up = up * (1 - HELD_NEST)
    up = Math.max(up, at[top].up + sizes[top].up)
  }
  return { at, out, right: Math.max(...sizes.map((s) => s.right)), up }
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const ease = (x: number) => { const k = clamp01(x); return k * k * (3 - 2 * k) }

/** he has it up over the table's top by the time its leading side is this far short of the edge, from this far before that on */
export const OVER_BY = 0.06, OVER_FROM = 0.62
/** how far up over the table he has it (0 at his waist .. 1 clear of it), its leading side `lead` short of the table's edge (less than nothing: over it) */
export const overTable = (lead: number) => 1 - ease((lead - OVER_BY) / (OVER_FROM - OVER_BY))

/** his head (scene/people/StaffFigure's bone 'head', in its own units): its middle this far up from the bone, half its width each way over the floor, half its height,
 * his cap and glasses with it; and how far off it what he holds is kept (the scene's units) */
export const HEAD = { up: 0.19, wide: 0.337, tall: 0.289 }
export const FACE_GAP = 0.03
interface P3 { x: number; y: number; z: number }
/** how many times `to` further on a point at `p` (both by that bone, in its units) is clear of his head by `by`: 0 when it is already, past it, over it or under it */
export function offHead(p: P3, to: P3, by: number): number {
  const w = HEAD.wide + by, t = HEAD.tall + by
  const px = p.x / w, py = (p.y - HEAD.up) / t, pz = p.z / w, dx = to.x / w, dy = to.y / t, dz = to.z / w
  const a = dx * dx + dy * dy + dz * dz, b = px * dx + py * dy + pz * dz, d = b * b - a * (px * px + py * py + pz * pz - 1)
  return d <= 0 ? 0 : Math.max(0, (Math.sqrt(d) - b) / a)
}
/** how far before its middle his side of what he holds is, `k` of the way up it (0 its underside .. 1 its top): round, or one lying on two, less so there */
export const nearSide = (deep: number, k: number) => (deep / 2) * (1 - 0.5 * (2 * k - 1) ** 4)
/** how far out it's held to be off his face, `need` this frame, `was` the last: out at once; in again slowly (his head nods and bobs as he walks: it
 * would be out and in with every step) */
const FACE_BACK = 3
export const keptOff = (was: number, need: number, dt: number) => (need >= was ? need : need + (was - need) * Math.exp(-FACE_BACK * dt))

/** the table's top as what's held goes by its edge: how far out the edge is, the top's upper face and its underside */
export interface Edge { at: number; top: number; under: number }
/** what's kept clear of the table's edge, all round it, and how much further in over it (or under it) it may be for each bit it's clear of it */
export const EDGE_GAP = 0.012, EDGE_SLANT = 2.5
/**
 * The nearest to the table the middle of something `deep` (from front to back) may be, its underside at `low` and its top at `high`: right before
 * the edge while it's level with the table's top; over it or under it, in past the edge by as much as it's clear of it (round the edge at a slant,
 * never through its corner).
 */
export const roundEdge = (e: Edge, deep: number, low: number, high: number) =>
  e.at + EDGE_GAP + deep / 2 + EDGE_SLANT * Math.min(0, Math.min(e.top - low, high - e.under) + EDGE_GAP)

/** each piece laid down from his hands to its place on the board takes this long (the game's seconds), the next one this much after it, up
 * over what's between by this much on the way */
export const LAY_DOWN = { s: 0.32, next: 0.09, arc: 0.05 }
/** how far the `n`th piece is on its way down, `t` since he began: 0 in his hands .. 1 on the board */
export const laidBy = (t: number, n: number) => ease((t - n * LAY_DOWN.next) / LAY_DOWN.s)
/** how much higher than the straight way it is there */
export const laidArc = (k: number) => LAY_DOWN.arc * Math.sin(Math.PI * clamp01(k))
/** when the last of `n` is down */
export const allDown = (n: number) => LAY_DOWN.s + Math.max(0, n - 1) * LAY_DOWN.next
