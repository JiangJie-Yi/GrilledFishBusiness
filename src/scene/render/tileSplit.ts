/**
 * A tiled picture's faces cut where its tiles meet, for packing the picture in an atlas as it was drawn (items 574, 850: a region's still
 * pieces in one material, so the room's merge draws them as one): each face's picture coordinates (its UVs after the picture's own repeat
 * and offset) cut along every whole number they cross, each piece moved back into 0..1 by the whole numbers it lay past, so a piece of a
 * face draws its patch of the atlas exactly as the face drew its tile of the picture (no picture stretched over a whole face: the grain
 * as fine as it was, blender/common.py's slot_atlas did the same for the shrine's pictures). Pure: arrays in, arrays out.
 *
 * Triangles come unindexed, three points a face; `attrs` the per-point values to carry (each with its size: position 3, normal 3, colour
 * 3...), interpolated along each cut edge as the UV is. Out: the pieces, fanned from convex polygons (a triangle cut by straight lines stays
 * convex), their UVs in 0..1.
 */
export type Attr = { size: number; data: ArrayLike<number> }
type Poly = { uv: number[]; at: number[][] }

const EPS = 1e-6

/** a polygon cut along `axis` (0 u, 1 v) at `k`: the side below it and the side above it (either may be empty) */
function cut(p: Poly, axis: 0 | 1, k: number): [Poly, Poly] {
  const lo: Poly = { uv: [], at: p.at.map(() => []) }, hi: Poly = { uv: [], at: p.at.map(() => []) }
  const n = p.uv.length / 2
  const put = (q: Poly, i: number, j: number, t: number) => {
    // (the point t of the way from point i to point j)
    q.uv.push(p.uv[i * 2] + (p.uv[j * 2] - p.uv[i * 2]) * t, p.uv[i * 2 + 1] + (p.uv[j * 2 + 1] - p.uv[i * 2 + 1]) * t)
    p.at.forEach((a, s) => {
      const size = a.length / n
      for (let c = 0; c < size; c++) q.at[s].push(a[i * size + c] + (a[j * size + c] - a[i * size + c]) * t)
    })
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const a = p.uv[i * 2 + axis] - k, b = p.uv[j * 2 + axis] - k
    // (a point on the line goes to both sides)
    if (a <= EPS) put(lo, i, i, 0)
    if (a >= -EPS) put(hi, i, i, 0)
    // (an edge crossing it: the crossing to both)
    if ((a < -EPS && b > EPS) || (a > EPS && b < -EPS)) {
      const t = a / (a - b)
      put(lo, i, j, t)
      put(hi, i, j, t)
    }
  }
  return [lo, hi]
}

/** twice a polygon's area in UV (its sign the winding) */
function area2(uv: number[]) {
  let s = 0
  const n = uv.length / 2
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    s += uv[i * 2] * uv[j * 2 + 1] - uv[j * 2] * uv[i * 2 + 1]
  }
  return s
}

/**
 * Every triangle (`uv`, two a point, three points a face) cut into pieces each within one tile, each piece's UVs moved into 0..1; `attrs`
 * carried along. Returns the new UVs and attributes, three points a face, in the same winding.
 */
export function tileSplit(uv: ArrayLike<number>, attrs: Attr[]): { uv: Float32Array; attrs: Float32Array[]; faces: number } {
  const outUv: number[] = [], outAt: number[][] = attrs.map(() => [])
  const faces = Math.floor(uv.length / 6)
  const emit = (q: Poly) => {
    const n = q.uv.length / 2
    if (n < 3) return
    // (a sliver left by a cut along an edge: nothing to draw)
    if (Math.abs(area2(q.uv)) < 1e-10) return
    // (the tile it's in, from its middle: its points may sit on the tile's edges)
    let cu = 0, cv = 0
    for (let i = 0; i < n; i++) { cu += q.uv[i * 2]; cv += q.uv[i * 2 + 1] }
    const tu = Math.floor(cu / n), tv = Math.floor(cv / n)
    for (let i = 1; i + 1 < n; i++) {
      for (const v of [0, i, i + 1]) {
        outUv.push(Math.min(1, Math.max(0, q.uv[v * 2] - tu)), Math.min(1, Math.max(0, q.uv[v * 2 + 1] - tv)))
        q.at.forEach((a, s) => { const size = attrs[s].size; for (let c = 0; c < size; c++) outAt[s].push(a[v * size + c]) })
      }
    }
  }
  for (let f = 0; f < faces; f++) {
    const p: Poly = { uv: [], at: attrs.map(() => []) }
    for (let v = 0; v < 3; v++) {
      const i = f * 3 + v
      p.uv.push(uv[i * 2], uv[i * 2 + 1])
      attrs.forEach((a, s) => { for (let c = 0; c < a.size; c++) p.at[s].push(a.data[i * a.size + c]) })
    }
    // (the whole numbers it crosses, each way)
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity
    for (let v = 0; v < 3; v++) {
      u0 = Math.min(u0, p.uv[v * 2]); u1 = Math.max(u1, p.uv[v * 2])
      v0 = Math.min(v0, p.uv[v * 2 + 1]); v1 = Math.max(v1, p.uv[v * 2 + 1])
    }
    // (in strips along u, then each strip in cells along v)
    let strips: Poly[] = [p]
    for (let k = Math.floor(u0 + EPS) + 1; k < u1 - EPS; k++) {
      const last = strips.pop()!
      const [lo, hi] = cut(last, 0, k)
      if (lo.uv.length >= 6) strips.push(lo)
      if (hi.uv.length >= 6) strips.push(hi)
    }
    for (const s of strips) {
      let cells: Poly[] = [s]
      for (let k = Math.floor(v0 + EPS) + 1; k < v1 - EPS; k++) {
        const last = cells.pop()!
        const [lo, hi] = cut(last, 1, k)
        if (lo.uv.length >= 6) cells.push(lo)
        if (hi.uv.length >= 6) cells.push(hi)
      }
      for (const c of cells) emit(c)
    }
  }
  return { uv: Float32Array.from(outUv), attrs: outAt.map((a) => Float32Array.from(a)), faces: outUv.length / 6 }
}

/**
 * A point of a picture (`u`, `v` in 0..1, as the picture is drawn: v up from its foot) put on its patch of an atlas: the patch at `x`, `y`
 * (pixels from the atlas's top left), `w` by `h`, the atlas `W` by `H`, uploaded as the pictures were, its foot at v 0 (three's flipY).
 */
export function onPatch(u: number, v: number, p: { x: number; y: number; w: number; h: number }, W: number, H: number): [number, number] {
  return [(p.x + u * p.w) / W, 1 - (p.y + (1 - v) * p.h) / H]
}
