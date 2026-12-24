// The shapes of what hangs on the wall by the way in (item 295's signs, item 1880's photographs), each face its place on a picture: the faces' own
// frame has the wall at x 0 and the room toward -x, y up, z along the wall (its left toward the wall's far end).
import * as THREE from 'three'

export type Face = { p: number[][]; uv: number[][] }
/** a geometry of the given faces (four corners each, counter-clockwise seen from the side it faces, with their picture's corners) and
 * triangles (three) */
export function facesGeometry(quads: Face[], tris: Face[] = []) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  for (const f of quads) { const b = pos.length / 3; f.p.forEach((q) => pos.push(...q)); f.uv.forEach((q) => uv.push(...q)); idx.push(b, b + 1, b + 2, b, b + 2, b + 3) }
  for (const f of tris) { const b = pos.length / 3; f.p.forEach((q) => pos.push(...q)); f.uv.forEach((q) => uv.push(...q)); idx.push(b, b + 1, b + 2) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** how far out the frame's face is over its rail (a share of the rail in from its outer edge, a share of the frame's thickness), and how deep its
 * picture's set in it */
const RAIL = [[0, 0.74], [0.32, 1], [0.86, 0.86], [1, 0.78]] as const, SET_IN = 0.42
/**
 * (item 1880, the owner's 「更細緻、自然、真實些」: a framed photograph was a flat board, its frame a picture of one) A photograph in its frame, `w` by
 * `h` about its middle, `t` thick: the frame's four rails in their own round, mitred at the corners, the mount and the print set back inside
 * them; all of its face laid on its one picture square on (`uv`: u0, v0, u1, v1). 17 faces; `sides` its four outer sides (nothing of the
 * picture's), `inset` how far out from the wall its print is
 */
export function framedFaces(w: number, h: number, t: number, rail: number, uv: readonly number[]) {
  const [u0, v0, u1, v1] = uv, S = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const
  const at = (k: number, off: number, out: number) => [-out, S[k][1] * (h / 2 - off), S[k][0] * (w / 2 - off)]
  const pic = (p: number[]) => [u0 + (p[2] / w + 0.5) * (u1 - u0), v0 + (p[1] / h + 0.5) * (v1 - v0)]
  const rings = [...RAIL.map(([o, x]) => [o * rail, x * t]), [rail, SET_IN * t]]
  const face: Face[] = [], sides: Face[] = []
  for (let k = 0; k < 4; k++) {
    const j = (k + 1) % 4
    sides.push({ p: [at(k, 0, 0), at(j, 0, 0), at(j, 0, rings[0][1]), at(k, 0, rings[0][1])], uv: [[0, 0], [1, 0], [1, 1], [0, 1]] })
    for (let i = 0; i < rings.length - 1; i++) {
      const p = [at(k, rings[i][0], rings[i][1]), at(j, rings[i][0], rings[i][1]), at(j, rings[i + 1][0], rings[i + 1][1]), at(k, rings[i + 1][0], rings[i + 1][1])]
      face.push({ p, uv: p.map(pic) })
    }
  }
  const p = S.map((_, k) => at(k, rail, SET_IN * t))
  face.push({ p, uv: p.map(pic) })
  return { face, sides, inset: SET_IN * t }
}
/** the cord a picture hangs by: from its nail (`up` over the picture's top edge, its middle) down to either side of it (`half`), `thick` across,
 * `out` off the wall; `uv` a swatch of its colour */
export function cordFaces(half: number, up: number, thick: number, out: number, uv: number[][]): Face[] {
  const L = Math.hypot(half, up), ny = (half / L) * (thick / 2), nz = (up / L) * (thick / 2)
  return [-1, 1].map((s) => {
    const a = [-out, -0.001, s * half], b = [-out, up, 0]
    // (the strip's two edges, either side of its line)
    const lo = (p: number[]) => [p[0], p[1] - ny, p[2] - s * nz], hi = (p: number[]) => [p[0], p[1] + ny, p[2] + s * nz]
    return { p: s > 0 ? [lo(a), hi(a), hi(b), lo(b)] : [hi(a), lo(a), lo(b), hi(b)], uv }
  })
}
