// The shop's outline as a barrier in the developer mode (item 1313, the owner's 「注意不讓家具超過外面，開發模式移動時須設置屏障」, a shot of
// the kitchen's back from above: the sink and the wooden bin by it reaching out past the floor's edge over the plinth and the earth): the
// building's footprint on the ground (its base's rects, in the floor's own frame), a piece's box over it, and how far a move may take it.
// A piece may go anywhere in the building, through its inner walls from room to room, but no part of it out past the outline: dragged
// against it, it stops there and slides along it. Pure: no React, no three.

/** a rect on the ground, in the shell's frame: [x0, z0, x1, z1], x0 <= x1, z0 <= z1 */
export type Rect = [number, number, number, number]

/** a rect grown on every side by `d` (the outline taken a little wider: its rects' hairline seams closed, a wall-hung piece let into its wall) */
export const grown = (r: Rect, d: number): Rect => [r[0] - d, r[1] - d, r[2] + d, r[3] + d]

/** whether a point is in the building: in any of its rects */
export const inShell = (shell: readonly Rect[], x: number, z: number) => shell.some((r) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3])

/** whether a box's middle is in the building: what's out there (the dumpster, the lanterns at the door) isn't held in by it */
export const indoors = (shell: readonly Rect[], b: Rect) => inShell(shell, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2)

/** how much of a box lies out past the outline, as an area: the box cut along the rects' edges that cross it, each cell in or out whole */
export function outside(shell: readonly Rect[], b: Rect): number {
  const xs = [b[0], b[2]], zs = [b[1], b[3]]
  for (const r of shell) {
    if (r[0] > b[0] && r[0] < b[2]) xs.push(r[0])
    if (r[2] > b[0] && r[2] < b[2]) xs.push(r[2])
    if (r[1] > b[1] && r[1] < b[3]) zs.push(r[1])
    if (r[3] > b[1] && r[3] < b[3]) zs.push(r[3])
  }
  xs.sort((p, q) => p - q)
  zs.sort((p, q) => p - q)
  let out = 0
  for (let i = 0; i + 1 < xs.length; i++) {
    const w = xs[i + 1] - xs[i]
    if (w <= 1e-9) continue
    const cx = (xs[i] + xs[i + 1]) / 2
    for (let j = 0; j + 1 < zs.length; j++) {
      const h = zs[j + 1] - zs[j]
      if (h > 1e-9 && !inShell(shell, cx, (zs[j] + zs[j + 1]) / 2)) out += w * h
    }
  }
  return out
}

/** a box moved by (dx, dz) */
export const shifted = (b: Rect, dx: number, dz: number): Rect => [b[0] + dx, b[1] + dz, b[2] + dx, b[3] + dz]

/** how much more may be out than `limit` before it counts (the cells' sums' rounding) */
const SLACK_AREA = 1e-6
/** the march's step: no notch in the outline is narrower */
const STEP = 0.02

/**
 * How far of `d` a box may go one way (`k` 0 across, 1 along), before more of it would be out past the outline than `limit` (what was out
 * as the move began: none for a piece inside), to half a millimetre: marched in short steps (no notch in the outline is narrower), the
 * edge then halved down to in the last
 */
export function reach(shell: readonly Rect[], b: Rect, d: number, k: 0 | 1, limit = outside(shell, b)): number {
  if (Math.abs(d) < 1e-9) return 0
  const ok = (s: number) => outside(shell, k === 0 ? shifted(b, s, 0) : shifted(b, 0, s)) <= limit + SLACK_AREA
  const n = Math.max(1, Math.ceil(Math.abs(d) / STEP))
  let good = 0
  for (let i = 1; i <= n; i++) {
    const s = (d * i) / n
    if (ok(s)) { good = s; continue }
    let lo = good, hi = s
    while (Math.abs(hi - lo) > 5e-4) {
      const m = (lo + hi) / 2
      if (ok(m)) lo = m
      else hi = m
    }
    return lo
  }
  return d
}

/** one piece a drag carries: its box as the drag began, the outline it's kept in, and how much of it was out then (none for one inside) */
export type Hold = { b: Rect; rects: readonly Rect[]; limit: number }

/**
 * A drag's next step, held at the outline: from where its last step was held to (`gone`, a shift from where the drag began) toward `to`
 * (likewise), as far as every piece it carries can go (the nearest a wall stops them all), across first and then along, each as far as it
 * goes (`reach`). Taken step by step, as the pointer goes: a piece dragged slantwise into the outline slides along it, one dragged along a
 * wall and then into a narrower room turns the corner in the same drag, and one stopped at a wall comes back with the pointer at once
 */
export function dragStep(held: readonly Hold[], gone: readonly [number, number], to: readonly [number, number]): [number, number] {
  const most = (k: 0 | 1, want: number, across: number) => held.reduce((a, h) => {
    const r = reach(h.rects, shifted(h.b, gone[0] + across, gone[1]), want, k, h.limit)
    return Math.abs(r) < Math.abs(a) ? r : a
  }, want)
  const ax = most(0, to[0] - gone[0], 0)
  return [gone[0] + ax, gone[1] + most(1, to[1] - gone[1], ax)]
}

/**
 * How far of (dx, dz) a box may go in one step: across first, then along, each as far as it goes. Dragged into the outline it stops against
 * it; dragged slantwise, it slides along it. One partly out already (laid so before the barrier) can be drawn in, or along, not further out
 */
export const fenced = (shell: readonly Rect[], b: Rect, dx: number, dz: number, limit = outside(shell, b)): [number, number] =>
  dragStep([{ b, rects: shell, limit }], [0, 0], [dx, dz])

/**
 * The least shift (across, along, or both) that brings a box back to no more out past the outline than `limit`, looked for up to `reach`
 * either way; null if none does. What a turn or a resize that took a piece out through a wall is made up with: it's pushed back in
 */
export function pushIn(shell: readonly Rect[], b: Rect, limit: number, reach = 3): [number, number] | null {
  const ok = (x: Rect) => outside(shell, x) <= limit + SLACK_AREA
  if (ok(b)) return [0, 0]
  let best: [number, number] | null = null, cost = Infinity
  const n = Math.ceil(reach / STEP)
  // (outward in rings: the first ring with a way in holds the nearest; each found then trimmed back toward the box to half a millimetre)
  for (let i = 1; i <= n && !best; i++) {
    const r = i * STEP
    for (let j = -i; j <= i; j++) {
      for (const [sx, sz] of [[j * STEP, -r], [j * STEP, r], [-r, j * STEP], [r, j * STEP]] as [number, number][]) {
        if (!ok(shifted(b, sx, sz))) continue
        let lo = 0, hi = 1
        while ((hi - lo) * Math.max(Math.abs(sx), Math.abs(sz)) > 5e-4) {
          const m = (lo + hi) / 2
          if (ok(shifted(b, sx * m, sz * m))) hi = m
          else lo = m
        }
        const c = Math.hypot(sx * hi, sz * hi)
        if (c < cost) { cost = c; best = [sx * hi, sz * hi] }
      }
    }
  }
  return best
}
