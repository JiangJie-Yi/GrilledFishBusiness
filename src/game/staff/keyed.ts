// (item 2025) Something's way through a few places it's to be at, and when: on through each without a stop (as fast there as it takes to go from the one before to the one after), or come to rest
// at those marked so. What a hand does on a thing it's marked to stop at, a stroke through the air it isn't. Pure numbers; nothing made as it's asked.

/** when (s), where (each of its numbers), and 1: it stops there */
export type Key = readonly [number, readonly number[], 1?]

/** where it is at `t` (into `out`): before the first key it's at the first, past the last at the last, and it's at rest at both */
export function keyed(keys: readonly Key[], t: number, out: number[]): number[] {
  const n = keys.length, w = keys[0][1].length
  let i = 0
  while (i < n - 1 && t >= keys[i + 1][0]) i++
  const a = keys[i]
  if (i === n - 1 || t <= a[0]) { for (let c = 0; c < w; c++) out[c] = a[1][c]; return out }
  const b = keys[i + 1], h = b[0] - a[0], k = (t - a[0]) / h, k2 = k * k, k3 = k2 * k
  const p = i > 0 && !a[2] ? keys[i - 1] : null, q = i + 2 < n && !b[2] ? keys[i + 2] : null
  for (let c = 0; c < w; c++) {
    const v0 = p ? (b[1][c] - p[1][c]) / (b[0] - p[0]) : 0, v1 = q ? (q[1][c] - a[1][c]) / (q[0] - a[0]) : 0
    out[c] = (2 * k3 - 3 * k2 + 1) * a[1][c] + (k3 - 2 * k2 + k) * h * v0 + (3 * k2 - 2 * k3) * b[1][c] + (k3 - k2) * h * v1
  }
  return out
}

// ---- small sums the acting's worked out with
export type V3 = [number, number, number]
export type Q4 = [number, number, number, number]
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x)
/** 0 to 1 and at rest at both ends; from `a` to `b` */
export const ease = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }
export const span = (a: number, b: number, t: number) => ease((t - a) / (b - a))
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
export const mix3 = (a: Readonly<V3>, b: Readonly<V3>, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]
export const add3 = (a: Readonly<V3>, b: Readonly<V3>, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const unit = (a: Readonly<V3>): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
export const cross = (a: Readonly<V3>, b: Readonly<V3>): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
/** as near `v`'s way as goes square to `to` (a way, 1 long) */
export const squared = (v: Readonly<V3>, to: Readonly<V3>): V3 => unit(add3(v, to, -(v[0] * to[0] + v[1] * to[1] + v[2] * to[2])))
/** the turn (x, y, z, w) that has a thing's own up (its y) point along `up`, and its x as near along `side` as it can */
export function turned(up: Readonly<V3>, side: Readonly<V3>): Q4 {
  const y = unit(up), z = unit(cross(side, y)), x = cross(y, z)
  const m00 = x[0], m11 = y[1], m22 = z[2], tr = m00 + m11 + m22
  if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); return [(y[2] - z[1]) * s, (z[0] - x[2]) * s, (x[1] - y[0]) * s, 0.25 / s] }
  if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); return [0.25 * s, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s] }
  if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); return [(y[0] + x[1]) / s, 0.25 * s, (z[1] + y[2]) / s, (z[0] - x[2]) / s] }
  const s = 2 * Math.sqrt(1 + m22 - m00 - m11)
  return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, 0.25 * s, (x[1] - y[0]) / s]
}
/** from one turn to another, the short way round */
export function slerp(a: Readonly<Q4>, b: Readonly<Q4>, k: number): Q4 {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]
  const s = d < 0 ? -1 : 1
  d *= s
  let p = 1 - k, q = k
  if (d < 0.9995) { const w = Math.acos(d), n = Math.sin(w); p = Math.sin(p * w) / n; q = Math.sin(q * w) / n }
  q *= s
  const r: Q4 = [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q, a[3] * p + b[3] * q], l = Math.hypot(r[0], r[1], r[2], r[3])
  return [r[0] / l, r[1] / l, r[2] / l, r[3] / l]
}
/** a point of a thing so turned */
export function turn3(q: Readonly<Q4>, v: Readonly<V3>): V3 {
  const t = cross([q[0], q[1], q[2]], v).map((x) => x * 2) as V3, c = cross([q[0], q[1], q[2]], t)
  return [v[0] + q[3] * t[0] + c[0], v[1] + q[3] * t[1] + c[1], v[2] + q[3] * t[2] + c[2]]
}
