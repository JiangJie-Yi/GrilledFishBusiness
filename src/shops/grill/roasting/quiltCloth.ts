/**
 * (item 2030, the owner's 「棉被會蓋到鬍子以上一點」「應該會看到身體」「棉被被拉動的樣子很怪」) The quilt as it's drawn: blender/futon.py's, cut, printed and
 * puffed up laid out flat (FutonKake), bent over the one under it by game/staff/sleepQuilt's rules: its points moved, each to where its place on the
 * cloth is just now; never the whole of it squeezed or drawn out, nor its picture slid along it.
 *
 * Its rows slide along the cloth to where it's folded or creased (sleepQuilt's quiltRows), each reading its thickness and its picture off where on the
 * cloth it's come to: so few of them do for a third of it folded away, turned back at his lap, or a crease running down it.
 */
import * as THREE from 'three'
import { FOLD, QUILT, SHAKE, foldsOf, layQuilt, letOut, quiltRows, type QuiltOver, type QuiltPose } from '@/game/staff/sleepQuilt'

/** folded away its layers are pressed down to so much of how thick it is */
const PRESSED = 0.7
/** what's told apart of how it lies (radians and the futon's units): less than that, it's left as it was last bent */
const TOLD = 4e-4
/** how much of the cloth its picture covers, across it and along (blender/futon.py's KUW, KVH) */
export const PICTURE = [0.74, 1.12] as const

export type QuiltCloth = ReturnType<typeof makeQuiltCloth>
/** the loaded quilt's own shape (`flat`, left as it is) as a cloth of its own to be bent (its geometry `g`); `theirs`: its picture's one of those of the
 * staff's, cut narrower than the owner's (the model's third layer of where its picture's at) */
export function makeQuiltCloth(flat: THREE.BufferGeometry, theirs = false) {
  const g = flat.clone(), p = g.attributes.position, uv = (theirs && g.attributes.uv2) || g.attributes.uv, on = g.attributes.uv1, n = p.count
  // (where on the cloth each point is: across (-1 .. 1; 2 more on its layer for its lining's), along (0 its foot .. 1 its edge; glTF's up is down))
  const lining = (i: number) => on.getX(i) > 1.5, across = (i: number) => (on.getX(i) - (lining(i) ? 2 : 0)) * 2 - 1, along = (i: number) => 1 - on.getY(i)
  const kept = (of: (i: number) => number) => {
    const all: number[] = []
    for (let i = 0; i < n; i++) if (!all.some((v) => Math.abs(v - of(i)) < 1e-3)) all.push(of(i))
    return Float64Array.from(all.sort((a, b) => a - b))
  }
  const A = kept(across), S = kept(along), C = A.length, R = S.length, many = R * C
  const nearest = (list: Float64Array, v: number) => { let k = 0; for (let i = 1; i < list.length; i++) if (Math.abs(list[i] - v) < Math.abs(list[k] - v)) k = i; return k }
  // (each point's place in the grid, its lining's after its top's; how thick it is at each, and where its picture's at, on its top and under it. A place on
  // its very edge is both's, one point of it with the lining's picture as well as one with its top's)
  const at = new Uint16Array(n), half = new Float64Array(many), pic = new Float64Array(many * 4)
  for (let i = 0; i < n; i++) {
    const k = nearest(S, along(i)) * C + nearest(A, across(i)), under = lining(i)
    at[i] = k + (under ? many : 0)
    if (!under) half[k] = Math.abs(p.getY(i))
    pic[k * 4 + (under ? 2 : 0)] = uv.getX(i); pic[k * 4 + (under ? 3 : 1)] = uv.getY(i)
  }
  for (const name of ['position', 'normal', 'uv']) (g.attributes[name] as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage)
  g.deleteAttribute('uv1'); g.deleteAttribute('uv2')
  g.boundingBox = new THREE.Box3(); g.boundingSphere = new THREE.Sphere()
  return { g, A, S, C, R, at, half, pic, V: new Float64Array(R), mid: new Float64Array(many * 3), way: new Float64Array(many * 3), pts: new Float64Array(many * 6), nor: new Float64Array(many * 6),
    uv: new Float64Array(many * 4), was: new Float64Array(TELLS).fill(NaN), over: null as QuiltOver | null }
}
/** has how it lies changed from what it was last bent to (told down as it is now, if so)? */
function changed(c: QuiltCloth, p: QuiltPose, over: QuiltOver, wide: number) {
  const w = c.was, now = NOW, old = c.over !== over
  now[11] = wide
  now[0] = p.up; now[1] = p.turned; now[2] = p.sit; now[3] = p.heave; now[4] = p.face; now[5] = p.roll; now[6] = p.slip; now[10] = p.short
  for (let i = 0; i < 3; i++) now[7 + i] = p.shakes[i] < SHAKE.over ? p.shakes[i] : SHAKE.over
  let far = old
  for (let i = 0; i < TELLS && !far; i++) far = !(Math.abs(now[i] - w[i]) < TOLD)
  if (far) { w.set(now); c.over = over }
  return far
}
/** how many numbers how it lies is told by */
const TELLS = 12, NOW = new Float64Array(TELLS)
/** how many of its places either side of its middle its print's put right on, let out over two: the flat of its top, drawn out the most (1.7 to 1.8 times; 1.2 down its sides), its rows laid
 * flat straight there; past them its white edges stay where they are, straight */
const FLAT_TOP = 2
const LX = new Float64Array(FLAT_TOP + 1), LZ = new Float64Array(FLAT_TOP + 1), LBY = new Float64Array(FLAT_TOP), TX = new Float64Array(FLAT_TOP + 1), TZ = new Float64Array(FLAT_TOP + 1)
/** its print on row `j` as big as ever there, the cloth drawn `wide` times as wide as it's cut (sleepQuilt's letOut; the same on its two halves, whose middle's one line of points) */
function letOutRow(c: QuiltCloth, j: number, wide: number) {
  const m = j * c.C + (c.C - 1) / 2, n = FLAT_TOP + 1, P = c.mid
  for (let i = 0; i < n; i++) { LX[i] = c.uv[(m + i) * 4] * PICTURE[0]; LZ[i] = c.uv[(m + i) * 4 + 1] * PICTURE[1] }
  for (let i = 0; i + 1 < n; i++) {
    let cut = 0, drawn = 0
    for (let s = 1; s > -2; s -= 2) {
      const a = (m + s * i) * 3, b = a + s * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2]
      cut += Math.hypot(x, y, z); drawn += Math.hypot(x * wide, y, z)
    }
    LBY[i] = drawn / (cut || 1)
  }
  letOut(n, LX, LZ, LBY, TX, TZ)
  for (let i = 0; i < n; i++) for (let s = 1; s > -2; s -= 2) { const u = (m + s * i) * 4; c.uv[u] = TX[i] / PICTURE[0]; c.uv[u + 1] = TZ[i] / PICTURE[1] }
}
/** the way out of a grid of points `P` (from its `o`th on) at row j, column i: across its two neighbours' ways, into N there, `s` 1 or -1 */
function outOf(P: Float64Array, N: Float64Array, o: number, C: number, R: number, j: number, i: number, s: number) {
  const m = o + (j * C + i) * 3, a = o + (j * C + Math.min(C - 1, i + 1)) * 3, b = o + (j * C + Math.max(0, i - 1)) * 3, c = o + (Math.min(R - 1, j + 1) * C + i) * 3, d = o + (Math.max(0, j - 1) * C + i) * 3
  const ux = P[a] - P[b], uy = P[a + 1] - P[b + 1], uz = P[a + 2] - P[b + 2], wx = P[c] - P[d], wy = P[c + 1] - P[d + 1], wz = P[c + 2] - P[d + 2]
  const x = wy * uz - wz * uy, y = wz * ux - wx * uz, z = wx * uy - wy * ux, l = (s * 1) / (Math.hypot(x, y, z) || 1)
  N[m] = x * l; N[m + 1] = y * l; N[m + 2] = z * l
}
/** bent to lie as `p` says over `over` (nothing done, if it lies so already); drawn by its frame `wide` times as wide as that (let out over two), its print isn't */
export function bendQuilt(c: QuiltCloth, p: QuiltPose, over: QuiltOver, wide = 1) {
  if (!changed(c, p, over, wide)) return
  const { A, S, C, R, V, mid, way, pts, nor, half, pic, at, g } = c, many = R * C, L = QUILT.long
  foldsOf(p); quiltRows(R, V, p.shakes)
  layQuilt(p, over, V, A, mid)
  const thick = PRESSED + (1 - PRESSED) * FOLD.open
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) outOf(mid, way, 0, C, R, j, i, 1)
  for (let j = 0, r = 0; j < R; j++) {
    const s = V[j] / L
    while (r < R - 2 && S[r + 1] < s) r++
    const f = Math.min(1, Math.max(0, (s - S[r]) / (S[r + 1] - S[r])))
    for (let i = 0; i < C; i++) {
      const k = j * C + i, a = r * C + i, b = a + C, h = (half[a] + (half[b] - half[a]) * f) * thick
      for (let q = 0; q < 3; q++) { pts[k * 3 + q] = mid[k * 3 + q] + h * way[k * 3 + q]; pts[(many + k) * 3 + q] = mid[k * 3 + q] - h * way[k * 3 + q] }
      for (let q = 0; q < 4; q++) c.uv[k * 4 + q] = pic[a * 4 + q] + (pic[b * 4 + q] - pic[a * 4 + q]) * f
    }
    if (wide !== 1) letOutRow(c, j, wide)
  }
  // (each side's way out as it's puffed up; round its very edge, one line of points both sides': out past it, between the two)
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
    outOf(pts, nor, 0, C, R, j, i, 1); outOf(pts, nor, many * 3, C, R, j, i, -1)
    if (i > 0 && i < C - 1 && j > 0 && j < R - 1) continue
    const m = (j * C + i) * 3, to = (many + j * C + i) * 3, a = (j * C + (i === 0 ? 1 : i === C - 1 ? C - 2 : i)) * 3, b = ((j === 0 ? 1 : j === R - 1 ? R - 2 : j) * C + i) * 3
    let x = 0, y = 0, z = 0
    if (a !== m) { const dx = mid[m] - mid[a], dy = mid[m + 1] - mid[a + 1], dz = mid[m + 2] - mid[a + 2], l = Math.hypot(dx, dy, dz) || 1; x += dx / l; y += dy / l; z += dz / l }
    if (b !== m) { const dx = mid[m] - mid[b], dy = mid[m + 1] - mid[b + 1], dz = mid[m + 2] - mid[b + 2], l = Math.hypot(dx, dy, dz) || 1; x += dx / l; y += dy / l; z += dz / l }
    const l = Math.hypot(x, y, z) || 1
    nor[m] = nor[to] = x / l; nor[m + 1] = nor[to + 1] = y / l; nor[m + 2] = nor[to + 2] = z / l
  }
  const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, T = g.attributes.uv as THREE.BufferAttribute, pa = P.array, na = N.array, ta = T.array
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity
  for (let i = 0; i < at.length; i++) {
    const k = at[i], m = k * 3, u = k < many ? k * 4 : (k - many) * 4 + 2, x = pts[m], y = pts[m + 1], z = pts[m + 2]
    pa[i * 3] = x; pa[i * 3 + 1] = y; pa[i * 3 + 2] = z
    na[i * 3] = nor[m]; na[i * 3 + 1] = nor[m + 1]; na[i * 3 + 2] = nor[m + 2]
    ta[i * 2] = c.uv[u]; ta[i * 2 + 1] = c.uv[u + 1]
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z
  }
  P.needsUpdate = N.needsUpdate = T.needsUpdate = true
  g.boundingBox!.min.set(x0, y0, z0); g.boundingBox!.max.set(x1, y1, z1); g.boundingBox!.getBoundingSphere(g.boundingSphere!)
}
