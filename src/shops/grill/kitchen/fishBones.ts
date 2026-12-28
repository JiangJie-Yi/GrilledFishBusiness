// A grilled fish's bones, as left after it's eaten (the owner's): on a customer's plate (GuestBar3D) and in the tasting bowl after the owner's
// had a whole fish (Roasting); item 1947: and showing as a customer picks the last of it off them (roasting/morsel)
import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'

/**
 * A grilled fish's bones as they're left on the plate (the owner's): the spine, a comb of ribs either side of it, the tail fin; and the
 * head, browned. One geometry each (shared by every plate), lying along x, about 15 cm.
 * (Item 1947, the owner's 「被咬的感覺可以更真實、自然」: a fish's own head left on them, its mouth open, its eye gone white, its gill cover's edge browned: it was a plain
 * brown egg, there in the frame the last of the fish was gone. The ribs lie back toward the tail on both sides of the spine, as a fish's do (they ran straight across it, slanted), and
 * a line's drawn round it all as round everything else on the plate: a dark edge under it, just wider. In vertex colours, both in the one material.)
 */
const INK = '#2a1c12', EDGE = 0.0011, FOOT = -0.0021, DOWN = -0.0019
type P = readonly [number, number, number]
class Shape {
  pos: number[] = []
  nrm: number[] = []
  col: number[] = []
  /** a face, counter-clockwise seen from the side it faces, its corners' colours */
  tri(a: P, b: P, c: P, ca: THREE.Color, cb = ca, cc = ca) {
    const n = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize()
    for (const [p, k] of [[a, ca], [b, cb], [c, cc]] as const) { this.pos.push(...p); this.nrm.push(n.x, n.y, n.z); this.col.push(k.r, k.g, k.b) }
  }
  quad(a: P, b: P, c: P, d: P, ca: THREE.Color, cb = ca, cc = ca, cd = ca) { this.tri(a, b, c, ca, cb, cc); this.tri(a, c, d, ca, cc, cd) }
  geo() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3))
    return g
  }
}
const colour = (c: string) => new THREE.Color(c)
/** a rod lying from (x0, z0) to (x1, z1), `r0` thick at one end and `r1` at the other, `n` sides; and its dark edge under it */
function rod(s: Shape, x0: number, z0: number, x1: number, z1: number, r0: number, r1: number, n: number, c0: THREE.Color, c1: THREE.Color) {
  const l = Math.hypot(x1 - x0, z1 - z0), ux = (z1 - z0) / l, uz = -(x1 - x0) / l
  const at = (k: number, x: number, z: number, r: number): P => { const a = Math.PI / 2 + (k / n) * Math.PI * 2; return [x + ux * r * Math.cos(a), DOWN + r + r * Math.sin(a), z + uz * r * Math.cos(a)] }
  for (let k = 0; k < n; k++) s.quad(at(k, x0, z0, r0), at(k, x1, z1, r1), at(k + 1, x1, z1, r1), at(k + 1, x0, z0, r0), c0, c1, c1, c0)
  const ink = colour(INK), e = EDGE, dx = ((x1 - x0) / l) * e, dz = ((z1 - z0) / l) * e
  const out = (x: number, z: number, r: number, side: number, on: number): P => [x + ux * (r + e) * side + dx * on, FOOT, z + uz * (r + e) * side + dz * on]
  s.quad(out(x0, z0, r0, -1, -1), out(x1, z1, r1, -1, 1), out(x1, z1, r1, 1, 1), out(x0, z0, r0, 1, -1), ink)
}
/** the dark edge round a flat outline (`p`: x, z in turn, its corners, clockwise as seen from over it), its top at `top`: `e` wide on the plate this side of it, and standing up behind it on the other (its
 * faces turned in, so only the far ones are seen, over its edge) */
function edge(s: Shape, p: readonly (readonly [number, number])[], top: number, e = EDGE) {
  const n = p.length, ink = colour(INK)
  const at = (out: number) => p.map((q, i) => {
    const a = p[(i + n - 1) % n], b = p[(i + 1) % n]
    let nx = b[1] - a[1], nz = a[0] - b[0]
    const l = Math.hypot(nx, nz); nx /= l; nz /= l
    return [q[0] + nx * out, q[1] + nz * out] as const
  })
  const off = at(e), on = at(-0.4 * e), up = top + e
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    s.quad([on[i][0], FOOT, on[i][1]], [on[j][0], FOOT, on[j][1]], [off[j][0], FOOT, off[j][1]], [off[i][0], FOOT, off[i][1]], ink)
    s.quad([off[i][0], FOOT, off[i][1]], [off[j][0], FOOT, off[j][1]], [off[j][0], up, off[j][1]], [off[i][0], up, off[i][1]], ink)
  }
}

export const BONES_GEO = (() => {
  const s = new Shape(), pale = colour('#efe6cf'), brown = colour('#d2ab74'), tip = colour('#f6efdc')
  rod(s, -0.062, 0, 0.06, 0, 0.0029, 0.0021, 5, brown, pale)
  // (the ribs: laid back toward the tail, the longest a third of the way along)
  for (let i = 0; i < 7; i++) for (const side of [-1, 1]) {
    const len = 0.03 - Math.abs(i - 2.2) * 0.0036, x = -0.048 + i * 0.0145
    rod(s, x, side * 0.0015, x + len * 0.52, side * len * 0.86, 0.0012, 0.0006, 3, i < 2 ? brown : pale, tip)
  }
  // (the tail fin: forked, browned at its ends)
  const T: (readonly [number, number])[] = [[0.057, -0.0022], [0.057, 0.0022], [0.071, 0.0098], [0.088, 0.0165], [0.0775, 0], [0.088, -0.0165], [0.071, -0.0098]]
  const y = 0.0012, t = (i: number): P => [T[i][0], y, T[i][1]], c = (i: number) => (i < 2 ? pale : i === 3 || i === 5 ? colour('#7a4e28') : colour('#c79a62'))
  for (const [a, b, d] of [[0, 1, 4], [1, 2, 4], [2, 3, 4], [4, 5, 6], [4, 6, 0]] as const) s.tri(t(a), t(b), t(d), c(a), c(b), c(d))
  edge(s, [...T].reverse(), y)
  return s.geo()
})()
export const HEAD_GEO = (() => {
  const s = new Shape()
  // (seen from over it, the back (-z) dark, the belly pale: round from the snout's tip over the forehead to the nape, down the gill cover, and along the throat to the jaw; its mouth open. As slim and in the
  // same skin as the fish's own (the back blue-black and charred, silver down its cheek): the last of the flesh lifted off, the head that lay there stayed as it was)
  const A: (readonly [number, number, string])[] = [[-0.1035, 0.0004, '#241a16'], [-0.096, -0.0046, '#2f2520'], [-0.0855, -0.0082, '#372c27'], [-0.0735, -0.0111, '#3c302a'], [-0.061, -0.0127, '#49382c'],
    [-0.0535, -0.0086, '#3a261a'], [-0.0508, -0.0006, '#55382a'], [-0.0532, 0.0074, '#6b482e'], [-0.0605, 0.0119, '#a98c69'], [-0.0735, 0.0107, '#cbbb9e'], [-0.086, 0.008, '#b7a585'], [-0.0985, 0.0058, '#5a4434'],
    [-0.0905, 0.0028, '#24140f']]
  const B: (readonly [number, number, number, string])[] = [[-0.0888, 0.0068, -0.0032, '#4f443c'], [-0.0762, 0.0083, -0.005, '#5f5248'], [-0.0645, 0.0078, -0.0053, '#6f5a47'],
    [-0.0628, 0.0076, 0.0039, '#a08a6e'], [-0.0742, 0.008, 0.0048, '#c3b498'], [-0.0862, 0.0056, 0.0039, '#a39479']]
  const RIM = 0.0022, a = (i: number): P => [A[i][0], RIM, A[i][1]], b = (i: number): P => [B[i][0], B[i][1], B[i][2]], ca = (i: number) => colour(A[i][2]), cb = (i: number) => colour(B[i][3])
  const top: (readonly [number | string, number | string, number | string])[] = [[0, 'b0', 1], [1, 'b0', 2], [2, 'b0', 'b1'], [2, 'b1', 3], [3, 'b1', 'b2'], [3, 'b2', 4], [4, 'b2', 5], [5, 'b2', 6], [6, 'b2', 'b3'], [6, 'b3', 7],
    [7, 'b3', 8], [8, 'b3', 'b4'], [8, 'b4', 9], [9, 'b4', 'b5'], [9, 'b5', 10], [10, 'b5', 12], [10, 12, 11], [12, 'b5', 0], [0, 'b5', 'b0'], ['b0', 'b5', 'b1'], ['b1', 'b5', 'b4'], ['b1', 'b4', 'b2'], ['b2', 'b4', 'b3']]
  const at = (q: number | string) => (typeof q === 'number' ? a(q) : b(Number(q.slice(1)))), col = (q: number | string) => (typeof q === 'number' ? ca(q) : cb(Number(q.slice(1))))
  for (const [p, q, r] of top) s.tri(at(p), at(q), at(r), col(p), col(q), col(r))
  // (its sides down to the plate)
  for (let i = 0; i < A.length; i++) {
    const j = (i + 1) % A.length, lo = (k: number): P => [A[k][0], DOWN, A[k][1]], dark = (k: number) => ca(k).multiplyScalar(0.7)
    s.quad(a(i), a(j), lo(j), lo(i), ca(i), ca(j), dark(j), dark(i))
  }
  // (its eye gone white in the heat, a dark ring round it)
  for (const [r, y, c] of [[0.0038, 0.0083, '#1f1511'], [0.0028, 0.0087, '#f2ecdc'], [0.0012, 0.0091, '#1f1511']] as const) {
    const n = 8, p = (k: number): P => { const t = (k / n) * Math.PI * 2; return [-0.0868 + r * Math.cos(t), y, -0.0012 - r * Math.sin(t)] }, k = colour(c)
    // (a ladder of it, not a fan from its middle)
    s.tri(p(0), p(1), p(7), k); s.quad(p(1), p(2), p(6), p(7), k); s.quad(p(2), p(3), p(5), p(6), k); s.tri(p(3), p(4), p(5), k)
  }
  edge(s, A.map(([x, z]) => [x, z] as const), RIM)
  return s.geo()
})()
/** their one material (their colours are their own corners') */
export const BONE_MAT = new THREE.MeshToonMaterial({ vertexColors: true })
/**
 * (item 1947) Each kind's own head on its bones: the end of its own model the chopsticks left before its last mouthful, in its own skin and its own line, made the first time one of them's
 * eaten (roasting/morsel). With the one plain head for them all, a saury's striped and salted face was a brown egg in the frame its last flake was gone. `on`: where each
 * part lies on the bones (their own frame)
 */
export type HeadPart = { geo: THREE.BufferGeometry; mat: THREE.Material; on: THREE.Matrix4 }
export const FISH_HEADS = keep(import.meta.hot, 'FISH_HEADS', new Map<string, HeadPart[]>())
/** (item 2024) where the spines lie of what isn't one fish down its middle (x along it, its head to -x, z across: the bones' own frame), how far round each is and how big: two ayu side by
 * side, the far one a head further on; none under a lobster, what's left of it all its shell (FISH_HEADS' own, for its) */
const SPINES: Readonly<Record<string, readonly (readonly [number, number, number, number])[]>> = { IseEbi: [], OdoriAyu: [[-0.0146, 0.0218, -0.12, 0.83], [0.0266, -0.0295, -0.12, 0.8]] }
const ONE_SPINE = [[0, 0, 0, 1]] as const
/** a kind's bones without its head */
export function spinesOf(id: string | undefined): THREE.Group {
  const g = new THREE.Group()
  for (const [x, z, yaw, size] of (id === undefined ? undefined : SPINES[id]) ?? ONE_SPINE) {
    const m = new THREE.Mesh(BONES_GEO, BONE_MAT)
    m.position.set(x, 0, z); m.rotation.y = yaw; m.scale.setScalar(size)
    m.raycast = () => {}
    g.add(m)
  }
  g.name = 'fish-spine'
  return g
}
/** a head to lay on a kind's bones: its own, or, with none of them eaten yet (small fish; a page just loaded), the plain one */
export function headOn(id: string | undefined): THREE.Group {
  const g = new THREE.Group(), own = id === undefined ? undefined : FISH_HEADS.get(id)
  if (!own) g.add(new THREE.Mesh(HEAD_GEO, BONE_MAT))
  else for (const h of own) {
    const m = new THREE.Mesh(h.geo, h.mat)
    m.matrixAutoUpdate = false
    m.matrix.copy(h.on)
    g.add(m)
  }
  for (const m of g.children) m.raycast = () => {}
  g.name = 'fish-head'
  return g
}
