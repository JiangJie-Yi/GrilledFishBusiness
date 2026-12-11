// The way out past the shoe cupboard (item 1501, the main window's, measuring item 1462 at closing: those going out walked up to the sliding
// door's inner stop, stood there a moment, then slid back 0.3 to 0.75 to the genkan's step in 0.1 to 0.3 s, and only then queued for the
// till). It was their shoes: each seat has its own of the cupboard's eight cubbies down the genkan's side, from the step out to the door, and
// at the step on their way out they were drawn over to theirs and back (item 1496 had them walk it); six of the eight are stood to by the
// door (0.14 to 0.39 from its inner stop), so they went to the door before they'd paid and came back for the till. Now one whose cubby's
// nearer the door than the step pays first and takes their shoes out on their way to the door, from the point of the way out after the till
// that comes nearest it; one whose cubby's by the step changes there as before. Pure: the shop gives the way (its points from the door end,
// as its walks are laid out, walked from the far end back), where on it the till's and the door's stops are, and where one stands to their cubby.

export type Pt = { readonly x: number; readonly z: number }
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z)

/** whether one going out takes their shoes out after the till, on their way to the door: where they stand to their cubby is nearer the stop
 * just in from the sliding door than the genkan's step */
export const shoesAfterTill = (stand: Pt, step: Pt, door: Pt) => dist(stand, door) < dist(stand, step)

/** where one going out is `d` along their way (its points from the door end, `len` its length, walked from the far end back) */
export function outAt(path: readonly Pt[], len: number, d: number): { x: number; z: number } {
  let s = Math.max(0, len - d)
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], l = dist(a, b)
    if (s <= l || i === path.length - 1) {
      const k = l > 1e-9 ? Math.min(1, s / l) : 1
      return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }
    }
    s -= l
  }
  return path.length ? { x: path[0].x, z: path[0].z } : { x: 0, z: 0 }
}

/** how far along a way out (as outAt's) the point is, from `from` to `to` along it, that comes nearest `p` (to within a centimetre) */
export function nearestOut(path: readonly Pt[], len: number, from: number, to: number, p: Pt) {
  let best = from, near = Infinity
  for (let d = from; d <= to + 1e-9; d += 0.01) {
    const q = outAt(path, len, d), e = dist(q, p)
    if (e < near - 1e-9) { near = e; best = d }
  }
  return best
}

/**
 * Where along one's way out (as outAt's) they stop for their shoes, settled as they set off: their cubby nearer the stop just in from the
 * sliding door (`doorAt` along the way) than the genkan's step (`stepAt`), the point of the way that comes nearest where they stand to it
 * (`stand`), from half a body's length (`gap`) past the till (`payAt`) on to just short of the door's stop; 0, at the step as before (their
 * cubby by it, or no room between the till and the door for a stop)
 */
export function shoesOutAt(path: readonly Pt[], len: number, stepAt: number, payAt: number, doorAt: number, stand: Pt, gap: number) {
  const from = payAt + gap / 2, to = doorAt - 0.05
  if (to <= from || !shoesAfterTill(stand, outAt(path, len, stepAt), outAt(path, len, doorAt))) return 0
  return nearestOut(path, len, from, to, stand)
}

/**
 * Whether one whose shoes come out after the till, `raw` along their walk (the time stood at its stops counted in as so much of it), waits on
 * the genkan step's turn (one at a time there, item 414) to cross it on their way to the till: `stepAt` along it, the till `payAt`. On their
 * way up to it; across it and on to the till with it theirs (`has`), as those who change their shoes there have it (item 1495); not once
 * they're past it without it (stood in line for the till past it while someone else had it: they'd have waited for a step behind them)
 */
export const crossesStep = (raw: number, stepAt: number, payAt: number, has: boolean) => raw < payAt && (raw <= stepAt || has)

/** far off along one's way: not yet up to anything there */
const FAR = -1e9

/**
 * (the genkan's one-at-a-time turn, genkanStep's waitsForStep: the cupboard's theirs as the step is anyone's changing there) where one taking
 * their shoes out after paying counts as being on their way to their stop at the cupboard, `shoeAt` along it: far off till they've paid and
 * turned from the till (`raw` their walk's own clock, `paid` where on it that is: paying, they're not in line for it); a body's length
 * (`gap`) short of it as they turn from it (if it's someone else's, they wait there, at the till, not walked on into whoever's at it); as far
 * on as they've come of the rest of the way to it (`d`, how far along their way their walk has them, the till's stop at `payAt` taken out);
 * past it, as they are.
 */
export function cupboardD(raw: number, paid: number, d: number, payAt: number, shoeAt: number, gap: number) {
  if (raw < paid) return FAR
  if (d >= shoeAt) return d
  return shoeAt - gap + gap * Math.min(1, Math.max(0, (d - payAt) / Math.max(1e-6, shoeAt - payAt)))
}
