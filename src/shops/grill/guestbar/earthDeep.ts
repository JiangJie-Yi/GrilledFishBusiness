import type { Rect } from '@/game/world/groundLayout'

/**
 * How far in from the earth's outline each point of its picture is (outside: less than 0): the most, over its shapes (boxes, their corners
 * rounded `round`, put together smoothly), of how far in it is in one. `cw` by `ch` points from (X0, Z0), `sx` and `sz` of them a unit.
 *
 * (item 1833, the owner's 「希望在各個平台的 PC 或筆電上都可以跑得很流暢」: a million points, each a call for every shape working the box's middle
 * and half sizes out again and a Math.hypot, 0.2 s of the page's loading on a fast desktop. The box's own numbers worked out once and its
 * row's once a row; a length only where a point's off a rounded corner both ways, elsewhere it's the one way's as it is)
 */
export function earthDeep(shapes: readonly Rect[], X0: number, Z0: number, sx: number, sz: number, cw: number, ch: number, round: number): Float32Array {
  const deep = new Float32Array(cw * ch), n = shapes.length
  const box = shapes.map((r) => {
    const hw = (r[2] - r[0]) / 2, hd = (r[3] - r[1]) / 2, rr = Math.min(round, hw, hd)
    return { cx: (r[0] + r[2]) / 2, cz: (r[1] + r[3]) / 2, hw, hd, rr }
  })
  const row = new Float64Array(n)
  for (let y = 0; y < ch; y++) {
    const z = Z0 + (y + 0.5) / sz
    for (let k = 0; k < n; k++) row[k] = Math.abs(z - box[k].cz) - box[k].hd + box[k].rr
    for (let x = 0; x < cw; x++) {
      const wx = X0 + (x + 0.5) / sx
      let d = 1e9
      for (let k = 0; k < n; k++) {
        const { cx, hw, rr } = box[k], qx = Math.abs(wx - cx) - hw + rr, qz = row[k]
        const b = (qx > 0 && qz > 0 ? Math.sqrt(qx * qx + qz * qz) : qx > qz ? qx : qz) - rr
        // (a smooth union: the least of the two, eased together within `round` of where they meet)
        if (d > 1e8) d = b
        else {
          const h = Math.min(1, Math.max(0, 0.5 + 0.5 * (b - d) / round))
          d = b + (d - b) * h - round * h * (1 - h)
        }
      }
      deep[y * cw + x] = -d
    }
  }
  return deep
}
