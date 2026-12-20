/**
 * (items 1696, 1697, 1698: the item-1687 window measured them) One going by another stood still, drawn round them, not through them: the
 * owner stood still (before the shrine, at the till, waiting his turn just inside the first gate) and the staff and customers walking by him
 * went through him (up to 0.84 into him outside the gate, 0.36 inside it); and he, walking out by the first gate, went 0.23 to 0.25 into the
 * server stood aside for him as far off his way as the floor let them, side on.
 *
 * The one going by keeps to their own way; only where they're drawn is moved, sideways to the way they're facing (`x` along it from the one
 * stood, ahead of them more than nothing, `y` across it), out onto a bump about the one stood: `bumpOf`, as wide as `clear` (between their
 * middles, both as they stand: squeezeBy's SQUEEZE.clear) beside them and none 2 × `clear` before or after, eased in and out (no corner in
 * their walk, nor a step as they come on it); never nearer than `clear` within `clear` of them along it. The side they go round on is the one
 * they were on as they came up (`sideOf`), kept till they're past (a way straight through them handed the bump from one side to the other
 * as it went by the middle); one coming straight at them goes round on `lean`'s side (where there's room). Where there's floor for only part
 * of it (`roundFit`), they go as far as there is, and squeeze by the rest (squeezeBy's squeezeOf: side on, the breath in).
 */

/** how far round the bump's widest goes past `clear`: the bump's cos² is under the circle `clear` about the one stood between 0.4 and 0.6 of
 * it along (a hundredth short at most), and 6 % over it everywhere else up to it */
export const BUMP_OVER = 1.06

/** how far (across the way they're facing) one `x` along it from the one stood is to be off them: BUMP_OVER × `clear` beside them, eased
 * (cos²) to none 2 × `clear` before or after */
export function bumpOf(x: number, clear: number) {
  const L = 2 * clear
  if (!(Math.abs(x) < L)) return 0
  const c = Math.cos((Math.PI / 2) * (x / L))
  return BUMP_OVER * clear * c * c
}

/** the side (1, -1) one going by goes round on: as they were (`y`, across their way) as they came onto the bump, `was` once chosen; straight
 * at them (within `near` of their middle across), `lean`'s */
export function sideOf(y: number, was: number, lean: number, near = 0.02) {
  if (was === 1 || was === -1) return was
  if (Math.abs(y) < near) return lean < 0 ? -1 : 1
  return y < 0 ? -1 : 1
}

/** how far across (more than nothing to `side`) one `x` along, `y` across from the one stood is drawn moved: out onto the bump on their side,
 * none if they're off it already. Most `most` (the floor's): 0 none */
export function roundBy(x: number, y: number, side: number, clear: number, most = Infinity) {
  const want = bumpOf(x, clear)
  const off = side * y
  if (!(want > off)) return 0
  return side * Math.min(want - off, Math.max(0, most))
}

/** of the steps `n` (each a share of the whole) toward the bump's place, the most there's floor for (`fits(k)`, k the share): k of 1, 0.75,
 * 0.5, 0.25; 0 none */
export function roundFit(fits: (k: number) => boolean, n = 4) {
  for (let i = n; i > 0; i--) if (fits(i / n)) return i / n
  return 0
}
