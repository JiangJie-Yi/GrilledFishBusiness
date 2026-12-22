// (item 1834) The second cook taking potatoes, sweet potatoes, onions or vegetables up out of their sack, crate or basket: which of those on top he
// puts his two hands on, how high his hands are then, and how low what he's taken may come over the rest of them on its way back to him. His hands
// went to the sack's rim whatever was in it: a finger's breadth over a full heap, touching nothing; nearly out, down through the cloth beside the
// last two. Pure numbers, the scene's lengths: `x` and `z` over the floor, `y` up.

/** one of them as it lies there (a long one, several in a row along it): its middle, half its width, half its height */
export interface Lump { x: number; y: number; z: number; wide: number; tall: number }
export interface Spot { x: number; z: number }

/** his hand's half height, and how far it gives into what he takes hold of */
export const HAND_HALF = 0.064, GRIP_IN = 0.008
/** how much higher one lies to be worth reaching further for (of how much further it is), how much his two hands at different heights count against
 * one, and how far out from where he stands he gets his hands (the nearest, with none within that) */
const FURTHER = 0.6, UNEVEN = 1.5, IN_REACH = 1.3

/** one thing by its points (x, y, z, one after another): round, one lump; longer than it's wide, as many in a row as it's as wide long */
export function lumpsOf(pts: readonly number[]): Lump[] {
  const n = pts.length / 3
  if (n < 3) return []
  let cx = 0, cz = 0
  for (let i = 0; i < pts.length; i += 3) { cx += pts[i] / n; cz += pts[i + 2] / n }
  let xx = 0, zz = 0, xz = 0
  for (let i = 0; i < pts.length; i += 3) { const x = pts[i] - cx, z = pts[i + 2] - cz; xx += x * x; zz += z * z; xz += x * z }
  // (its long way over the floor, and how far it goes along that and across it)
  const a = 0.5 * Math.atan2(2 * xz, xx - zz), ux = Math.cos(a), uz = Math.sin(a)
  let lo = Infinity, hi = -Infinity, l = Infinity, h = -Infinity
  for (let i = 0; i < pts.length; i += 3) {
    const x = pts[i] - cx, z = pts[i + 2] - cz, u = x * ux + z * uz, v = z * ux - x * uz
    lo = Math.min(lo, u); hi = Math.max(hi, u); l = Math.min(l, v); h = Math.max(h, v)
  }
  const half = Math.max((h - l) / 2, 1e-4), many = Math.min(12, Math.max(1, Math.round((hi - lo) / 2 / half))), step = many > 1 ? (hi - lo - 2 * half) / (many - 1) : 0
  const out: Lump[] = []
  for (let k = 0; k < many; k++) {
    const at = many > 1 ? lo + half + k * step : (lo + hi) / 2, by = many > 1 ? half : (half + (hi - lo) / 2) / 2
    let b = Infinity, t = -Infinity
    for (let i = 0; i < pts.length; i += 3) if (Math.abs((pts[i] - cx) * ux + (pts[i + 2] - cz) * uz - at) <= by * 1.05) { b = Math.min(b, pts[i + 1]); t = Math.max(t, pts[i + 1]) }
    if (b > t) continue
    const v = (l + h) / 2
    out.push({ x: cx + ux * at - uz * v, y: (b + t) / 2, z: cz + uz * at + ux * v, wide: by, tall: (t - b) / 2 })
  }
  return out
}

/** how high the middle of something round, `half` thick each way, is at (x, z) resting on what's heaped (-Infinity: with nothing under it) */
export function restsAt(heap: readonly Lump[], x: number, z: number, half: number): number {
  let y = -Infinity
  for (const l of heap) {
    const w = l.wide + half, d2 = ((x - l.x) ** 2 + (z - l.z) ** 2) / (w * w)
    if (d2 < 1) y = Math.max(y, l.y + (l.tall + half) * Math.sqrt(1 - d2))
  }
  return y
}

/** where his two hands go, `gap` either side of it `across` him, stood at `me`: on the one of those he's after (`want`, of all that's heaped) that lies
 * highest, a near one before one a little higher further in; null with none of it there */
export function takeHold(heap: readonly Lump[], want: readonly Lump[], me: Spot, across: Spot, gap: number): { x: number; y: number; z: number } | null {
  let got: { x: number; y: number; z: number } | null = null, most = -Infinity
  for (const l of want) {
    const a = restsAt(heap, l.x + across.x * gap, l.z + across.z * gap, HAND_HALF), b = restsAt(heap, l.x - across.x * gap, l.z - across.z * gap, HAND_HALF)
    if (a === -Infinity || b === -Infinity) continue
    const y = (a + b) / 2, far = Math.hypot(l.x - me.x, l.z - me.z)
    const worth = y - FURTHER * far - UNEVEN * Math.abs(a - b) - (far > IN_REACH ? 10 : 0)
    if (worth > most) { most = worth; got = { x: l.x, y: y - GRIP_IN, z: l.z } }
  }
  return got
}

/** how low the underside of what he's drawing in to him may be, `tall` high and his hands `half` its length either side of its middle (at `x`, `z`,
 * along `across`), held by its two ends: clear of what's left under it and under his hands (-Infinity: past the heap) */
export function clearOf(heap: readonly Lump[], x: number, z: number, across: Spot, half: number, tall: number): number {
  let low = -Infinity
  for (const k of [-0.5, 0, 0.5]) low = Math.max(low, restsAt(heap, x + across.x * half * k, z + across.z * half * k, tall / 2) - tall / 2)
  for (const k of [-1, 1]) low = Math.max(low, restsAt(heap, x + across.x * half * k, z + across.z * half * k, HAND_HALF) - tall / 2)
  return low
}

/** as he comes up to it his hands go out before him, this far short of where he'll stand to it (the scene's lengths), when he's turned to it so far (the
 * cosine between the way he faces and the way to it): begun only once he stood there, they were still on their way down into a sack
 * nearly out as he straightened up with it */
export const COMES_FROM = 1.3, COMES_TURNED = 0.5
/** how far before him they are then, `off` how far he's from what he'll take and `far` how far he will be as he stands there: no further than that */
export const comesOut = (off: number, far: number) => Math.min(off, far)
