// (item 1970) The gas meter's liquid crystal: a figure's seven bars, as outlines (an SVG's, a canvas's Path2D), for the one on the wall (decor/gasMeter) and the one in its panel (decor/MeterPanel).

/** which bars are dark for each of the ten figures: top, right upper, right lower, foot, left lower, left upper, middle */
export const BARS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f]
/** the seven bars of a figure `w` by `h` with its corner at (x, y), each `t` thick, its ends cut to points */
export function barPaths(x: number, y: number, w: number, h: number, t: number): string[] {
  const n = (v: number) => v.toFixed(2)
  const across = (yy: number) => `M${n(x + t * 0.6)} ${n(yy)}L${n(x + t)} ${n(yy - t / 2)}H${n(x + w - t)}L${n(x + w - t * 0.6)} ${n(yy)}L${n(x + w - t)} ${n(yy + t / 2)}H${n(x + t)}Z`
  const down = (xx: number, y0: number, y1: number) => `M${n(xx)} ${n(y0 + t * 0.6)}L${n(xx + t / 2)} ${n(y0 + t)}V${n(y1 - t)}L${n(xx)} ${n(y1 - t * 0.6)}L${n(xx - t / 2)} ${n(y1 - t)}V${n(y0 + t)}Z`
  const l = x + t / 2, r = x + w - t / 2, a = y + t / 2, m = y + h / 2, b = y + h - t / 2
  return [across(a), down(r, a, m), down(r, m, b), across(b), down(l, m, b), down(l, a, m), across(m)]
}
/** the readout's figures laid out in a window `w` wide with its foot line at `foot`: the m³'s five, the point, the litres' three a little smaller; and where 'm³' is written after them */
export function lcdLayout(x0: number, foot: number, big: { w: number; h: number; t: number }, small: { w: number; h: number; t: number }, gap: number) {
  const cells: { paths: string[] }[] = []
  let x = x0
  for (let i = 0; i < 5; i++) { cells.push({ paths: barPaths(x, foot - big.h, big.w, big.h, big.t) }); x += big.w + gap }
  const point = { x: x - gap * 0.4, y: foot - big.t, s: big.t }
  x += big.t + gap * 0.4
  for (let i = 0; i < 3; i++) { cells.push({ paths: barPaths(x, foot - small.h, small.w, small.h, small.t) }); x += small.w + gap }
  return { cells, point, unit: x }
}
