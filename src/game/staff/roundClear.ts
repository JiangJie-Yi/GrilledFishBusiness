/**
 * (item 1476) Whether a round body stands clear on a floor map that's asked by rectangles: what's taken in one, its edges across the map
 * (`u0`..`u1`) and along it (`v0`..`v1`), the world's measure (the shop's map: roasting/bossBed's floorMap, all that stands there up to his
 * height). The disc `r` round (`u`, `v`) is covered by `bands` bands across it (an odd number: one through its middle, the rest either side),
 * each as wide as the disc is at the band's edge nearest its middle, so all of the disc is inside them and a little round its edge besides
 * (with 5 bands, at most about a fifth of `r` beyond it, at the bands' outer corners).
 *
 * The owner stepping aside for one coming by (item 659 d) was let step where a body turned sideways stood clear, a square 0.14 m each way: he's
 * round, near half a metre each way, and stepped aside by the first gate his hand, the cat's plate and his body went into the till counter's end.
 */
export type TakenRect = (u0: number, u1: number, v0: number, v1: number) => boolean

export function roundClear(taken: TakenRect, u: number, v: number, r: number, bands = 5): boolean {
  if (!(r > 0)) return !taken(u, u, v, v)
  const n = Math.max(1, Math.floor(bands) | 1), h = (2 * r) / n
  for (let k = 0; k < n; k++) {
    const v0 = -r + k * h, v1 = v0 + h
    // (as wide as the disc is at the band's edge nearest its middle: the middle band, the whole of it)
    const near = v0 <= 0 && v1 >= 0 ? 0 : Math.min(Math.abs(v0), Math.abs(v1))
    const half = Math.sqrt(Math.max(0, r * r - near * near))
    if (taken(u - half, u + half, v + v0, v + v1)) return false
  }
  return true
}
