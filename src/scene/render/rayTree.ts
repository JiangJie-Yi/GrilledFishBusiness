// A box tree over a still mesh's triangles, for the pointer's rays (item 579, from the Tester's 578: every pointer event ray-tested the merged
// batches' hidden originals one triangle at a time, with nothing to skip by: over the shrine 1.29 ms, the whole room 2.6 to 3.0 ms, a click
// some four of them). Built the first time a ray comes near a geometry, kept with it; the ray tries boxes first and only the few triangles
// in the boxes it goes through. The answer is three's own (the same triangles, the same sides, the same distances and points); a mesh that
// isn't plain (a material per group, a drawn part only, morphs, bones) is left to three
import * as THREE from 'three'

/** triangles in a box at most before it's split */
const LEAF = 8
/** fewer triangles than this: three's own test is as quick */
const SMALL = 96

type Tree = {
  /** each node's box: min x, y, z, max x, y, z */
  box: Float32Array
  /** a node's first child (the second follows it), or -1 for a leaf */
  kid: Int32Array
  /** a leaf's triangles: from `first`, `count` of them, in `tris` */
  first: Int32Array
  count: Int32Array
  tris: Uint32Array
  /** the positions' version it was made from: moved since, it's not used */
  version: number
}
const trees = new WeakMap<THREE.BufferGeometry, Tree | null>()
/** three's own, as it was when this was loaded (what everything falls back to: never this, whatever is put on the prototype after) */
export const ownRaycast = THREE.Mesh.prototype.raycast
/** on: the trees used (dev: `__rayTree.on = false` to measure three's own in the same page) */
export const RAY_TREE = { on: true }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __rayTree: RAY_TREE })

/** the k-th of tris[lo..hi] by their middles along `axis` put at k, those before it no larger, those after no smaller (Hoare's selection) */
function select(tris: Uint32Array, mid: Float32Array, axis: number, lo: number, hi: number, k: number) {
  while (hi > lo) {
    const pivot = mid[3 * tris[(lo + hi) >> 1] + axis]
    let i = lo, j = hi
    while (i <= j) {
      while (mid[3 * tris[i] + axis] < pivot) i++
      while (mid[3 * tris[j] + axis] > pivot) j--
      if (i <= j) { const x = tris[i]; tris[i] = tris[j]; tris[j] = x; i++; j-- }
    }
    if (k <= j) hi = j
    else if (k >= i) lo = i
    else return
  }
}

/** a geometry's triangles */
const trisOf = (geo: THREE.BufferGeometry) => Math.floor((geo.index ? geo.index.count : geo.attributes.position?.count ?? 0) / 3)

function build(geo: THREE.BufferGeometry): Tree | null {
  const pos = geo.attributes.position as THREE.BufferAttribute | undefined
  if (!pos) return null
  const idx = geo.index
  const n = trisOf(geo)
  if (n < SMALL) return null
  // (each triangle's middle and box; item 767: nothing made for each corner or each box (a list of a corner's three numbers, two of a
  // box's six, a list for each run to split): the same tree, a tenth quicker warmed up, and no garbage while it's not)
  const mid = new Float32Array(3 * n), lo = new Float32Array(3 * n), hi = new Float32Array(3 * n)
  for (let t = 0; t < n; t++) {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity
    for (let k = 0; k < 3; k++) {
      const v = idx ? idx.getX(3 * t + k) : 3 * t + k
      const x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v)
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); z0 = Math.min(z0, z)
      x1 = Math.max(x1, x); y1 = Math.max(y1, y); z1 = Math.max(z1, z)
    }
    const i = 3 * t
    lo[i] = x0; lo[i + 1] = y0; lo[i + 2] = z0
    hi[i] = x1; hi[i + 1] = y1; hi[i + 2] = z1
    mid[i] = (lo[i] + hi[i]) / 2; mid[i + 1] = (lo[i + 1] + hi[i + 1]) / 2; mid[i + 2] = (lo[i + 2] + hi[i + 2]) / 2
  }
  const tris = new Uint32Array(n)
  for (let t = 0; t < n; t++) tris[t] = t
  const cap = 2 * Math.ceil(n / LEAF) * 2 + 1
  const box = new Float32Array(6 * cap), kid = new Int32Array(cap).fill(-1), first = new Int32Array(cap), count = new Int32Array(cap)
  let nodes = 1
  // (the runs still to split, three numbers each: the node, its first triangle, how many)
  const stack: number[] = [0, 0, n]
  while (stack.length) {
    const len = stack.pop()!, from = stack.pop()!, node = stack.pop()!
    let bx0 = Infinity, by0 = Infinity, bz0 = Infinity, bx1 = -Infinity, by1 = -Infinity, bz1 = -Infinity
    let cx0 = Infinity, cy0 = Infinity, cz0 = Infinity, cx1 = -Infinity, cy1 = -Infinity, cz1 = -Infinity
    for (let i = from; i < from + len; i++) {
      const t = 3 * tris[i]
      bx0 = Math.min(bx0, lo[t]); by0 = Math.min(by0, lo[t + 1]); bz0 = Math.min(bz0, lo[t + 2])
      bx1 = Math.max(bx1, hi[t]); by1 = Math.max(by1, hi[t + 1]); bz1 = Math.max(bz1, hi[t + 2])
      cx0 = Math.min(cx0, mid[t]); cy0 = Math.min(cy0, mid[t + 1]); cz0 = Math.min(cz0, mid[t + 2])
      cx1 = Math.max(cx1, mid[t]); cy1 = Math.max(cy1, mid[t + 1]); cz1 = Math.max(cz1, mid[t + 2])
    }
    const b = 6 * node
    box[b] = bx0; box[b + 1] = by0; box[b + 2] = bz0; box[b + 3] = bx1; box[b + 4] = by1; box[b + 5] = bz1
    const ex = cx1 - cx0, ey = cy1 - cy0, ez = cz1 - cz0
    const axis = ex >= ey && ex >= ez ? 0 : ey >= ez ? 1 : 2
    if (len <= LEAF || (axis === 0 ? ex : axis === 1 ? ey : ez) <= 0 || nodes + 2 > cap) { first[node] = from; count[node] = len; continue }
    // (split at the middle of the triangles' middles along the box's longest side: the median put in its place, the smaller before it
    // and the larger after, not the whole run sorted)
    const half = len >> 1
    select(tris, mid, axis, from, from + len - 1, from + half)
    kid[node] = nodes
    stack.push(nodes, from, half, nodes + 1, from + half, len - half)
    nodes += 2
  }
  return { box: box.subarray(0, 6 * nodes), kid: kid.subarray(0, nodes), first: first.subarray(0, nodes), count: count.subarray(0, nodes), tris, version: pos.version }
}

const inv = new THREE.Matrix4(), ray = new THREE.Ray(), sphere = new THREE.Sphere()
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), P = new THREE.Vector3(), W = new THREE.Vector3()
/** (the ray's direction turned over, and the nodes still to try: one of each for every ray, none made for each) */
const INV_DIR = new THREE.Vector3(), STACK: number[] = []

/** whether the ray (origin o, the inverse of its direction d) goes through a box before `far` */
function slab(b: Float32Array, i: number, o: THREE.Vector3, d: THREE.Vector3, far: number) {
  let t0 = 0, t1 = far
  for (let a = 0; a < 3; a++) {
    const oa = a === 0 ? o.x : a === 1 ? o.y : o.z, da = a === 0 ? d.x : a === 1 ? d.y : d.z
    let u = (b[6 * i + a] - oa) * da, v = (b[6 * i + 3 + a] - oa) * da
    if (u > v) { const x = u; u = v; v = x }
    if (u > t0) t0 = u
    if (v < t1) t1 = v
    if (t0 > t1) return false
  }
  return true
}

/** a still mesh's raycast through its box tree (use as `mesh.raycast = treeRaycast`) */
export function treeRaycast(this: THREE.Mesh, raycaster: THREE.Raycaster, intersects: THREE.Intersection[]) {
  const geo = this.geometry, mat = this.material
  if (mat === undefined) return
  if (!RAY_TREE.on) return ownRaycast.call(this, raycaster, intersects)
  // (anything but a plain mesh: three's own. Item 767: a shape's groups count only with a material for each (with one, three tests the
  // whole shape with it, as the tree does: the kitchen's two of 3,772 triangles under the boss, two groups and one material, were left to
  // three's own, the most of the garbage his look down makes); a drawn part that's all of it is the whole. A small one (no tree is made
  // for it): three's own straight away, its first tests not made twice)
  const pos = geo.attributes.position as THREE.BufferAttribute | undefined, idx = geo.index, corners = idx ? idx.count : pos?.count ?? 0
  if (Array.isArray(mat) || !pos || corners < 3 * SMALL || geo.drawRange.start !== 0 || geo.drawRange.count < corners
    || this.morphTargetInfluences?.length || (this as unknown as { isSkinnedMesh?: boolean }).isSkinnedMesh) return ownRaycast.call(this, raycaster, intersects)
  // (three's own first tests: the bounding sphere in the world, then the box in its own frame)
  if (geo.boundingSphere === null) geo.computeBoundingSphere()
  sphere.copy(geo.boundingSphere!).applyMatrix4(this.matrixWorld)
  if (!raycaster.ray.intersectsSphere(sphere)) return
  inv.copy(this.matrixWorld).invert()
  ray.copy(raycaster.ray).applyMatrix4(inv)
  if (geo.boundingBox === null) geo.computeBoundingBox()
  if (!ray.intersectsBox(geo.boundingBox!)) return
  // (no tree yet (it's made when the page is idle, treeLater), or the positions changed since: three's own, the same answer; made again
  // only in an idle moment it fits in, never as one that's waited long: a shape that moves would be made again and again)
  const tree = trees.get(geo)
  if (!tree || tree.version !== pos.version) {
    if (tree) { trees.delete(geo); enqueue(geo, Infinity) }
    return ownRaycast.call(this, raycaster, intersects)
  }
  const uv = geo.attributes.uv, uv1 = geo.attributes.uv1, nrm = geo.attributes.normal
  const at = (t: number, k: number) => (idx ? idx.getX(3 * t + k) : 3 * t + k)
  const d = INV_DIR.set(1 / ray.direction.x, 1 / ray.direction.y, 1 / ray.direction.z)
  const far = Infinity
  const stack = STACK
  stack.length = 0
  stack.push(0)
  while (stack.length) {
    const i = stack.pop()!
    if (!slab(tree.box, i, ray.origin, d, far)) continue
    if (tree.kid[i] >= 0) { stack.push(tree.kid[i], tree.kid[i] + 1); continue }
    for (let k = tree.first[i]; k < tree.first[i] + tree.count[i]; k++) {
      const t = tree.tris[k], a = at(t, 0), b = at(t, 1), c = at(t, 2)
      A.fromBufferAttribute(pos, a); B.fromBufferAttribute(pos, b); C.fromBufferAttribute(pos, c)
      // (the sides as three tests them)
      const side = (mat as THREE.Material).side
      const hit = side === THREE.BackSide ? ray.intersectTriangle(C, B, A, true, P) : ray.intersectTriangle(A, B, C, side === THREE.FrontSide, P)
      if (!hit) continue
      W.copy(P).applyMatrix4(this.matrixWorld)
      const distance = raycaster.ray.origin.distanceTo(W)
      if (distance < raycaster.near || distance > raycaster.far) continue
      // (the rest as three's checkGeometryIntersection makes it: barycentric, uv, uv1, the normal turned to face the ray, the face)
      const out: THREE.Intersection = { distance, point: W.clone(), object: this }
      const barycoord = new THREE.Vector3()
      THREE.Triangle.getBarycoord(P, A, B, C, barycoord)
      if (uv) out.uv = THREE.Triangle.getInterpolatedAttribute(uv as THREE.BufferAttribute, a, b, c, barycoord, new THREE.Vector2()) as THREE.Vector2
      if (uv1) out.uv1 = THREE.Triangle.getInterpolatedAttribute(uv1 as THREE.BufferAttribute, a, b, c, barycoord, new THREE.Vector2()) as THREE.Vector2
      if (nrm) {
        out.normal = THREE.Triangle.getInterpolatedAttribute(nrm as THREE.BufferAttribute, a, b, c, barycoord, new THREE.Vector3()) as THREE.Vector3
        if (out.normal.dot(ray.direction) > 0) out.normal.multiplyScalar(-1)
      }
      const face = { a, b, c, normal: new THREE.Vector3(), materialIndex: 0 }
      THREE.Triangle.getNormal(A, B, C, face.normal)
      out.face = face
      out.barycoord = barycoord
      out.faceIndex = t
      intersects.push(out)
    }
  }
}

// ---- made while the page is idle, a geometry at a time (the biggest, some 40,000 triangles, about 30 ms), so a pointer's first pass
// over a piece never waits for one: till then its rays are three's own
/** a geometry's tree made and kept with it (and, in development, counted) */
function keep(g: THREE.BufferGeometry) {
  const tree = build(g)
  trees.set(g, tree)
  // (each counted once: one made again as its shape moved was counted twice)
  if (tree && import.meta.env?.DEV && !counted.has(g)) { counted.add(g); made.add(new WeakRef(g)) }
}
const queue: THREE.BufferGeometry[] = []
/** when each in the queue was put in it */
const since: number[] = []
let waiting = false
/**
 * (item 767) A tree's made in an idle moment it fits in (its triangles times what a triangle's taken, PER_TRI, learnt as they're made), or
 * one that's waited WAIT in the next idle moment anyway: the builder waited for 4 ms of one, and a shop busy at x2 with a crowd gives 1.4
 * to 3 ms (tests/e2e/_treewait767.mjs outside git), so what the boss first stood over then waited for its tree all through business, its
 * rays three's own (a tree of 3,776 triangles is made in 1 ms, of 40,000 in 12)
 */
const WAIT = 2000
const PER_TRI = { ms: 0.0005 }
type Idle = (f: (d: { timeRemaining: () => number }) => void, o?: { timeout: number }) => number
const idle: Idle = typeof window !== 'undefined' && 'requestIdleCallback' in window
  ? (f, o) => (window as unknown as { requestIdleCallback: Idle }).requestIdleCallback(f, o)
  : (f) => window.setTimeout(() => f({ timeRemaining: () => 8 }), 200)
const step = (d: { timeRemaining: () => number }) => {
  waiting = false
  let forced = false
  // (through the queue in order: one that doesn't fit doesn't hold back one after it that does)
  for (let i = 0; i < queue.length;) {
    const g = queue[i], n = trisOf(g)
    if (!trees.has(g)) {
      const fits = n < SMALL || n * PER_TRI.ms <= d.timeRemaining() - 0.5
      // (it doesn't fit: made anyway if it's waited long enough, one such an idle moment)
      if (!fits && (forced || performance.now() - since[i] < WAIT)) { i++; continue }
      if (!fits) forced = true
      const t0 = performance.now()
      keep(g)
      // (what a triangle's taken, from the bigger ones only: a small one's mostly the setting up)
      if (n >= 1000) PER_TRI.ms += ((performance.now() - t0) / n - PER_TRI.ms) * 0.3
    }
    queue.splice(i, 1); since.splice(i, 1)
  }
  if (queue.length) later()
}
const later = () => { if (waiting || typeof window === 'undefined') return; waiting = true; idle(step, { timeout: 4000 }) }
/** a geometry put in the queue, `at` the time it waited from (Infinity: never as long as WAIT) */
function enqueue(geo: THREE.BufferGeometry, at: number) {
  if (trees.has(geo) || queue.includes(geo)) return
  queue.push(geo)
  since.push(at)
  later()
}
/** a geometry's tree to be made when the page is idle (once; again if its positions change) */
export function treeLater(geo: THREE.BufferGeometry) {
  enqueue(geo, performance.now())
}
/** (dev) how many trees are made and how much memory they take, all told: the geometries held weakly (a tree goes with its geometry) */
const made = new Set<WeakRef<THREE.BufferGeometry>>(), counted = new WeakSet<THREE.BufferGeometry>()
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(RAY_TREE, {
  bytes: () => {
    let n = 0, b = 0, tris = 0
    for (const r of made) {
      const g = r.deref(), t = g && trees.get(g)
      if (!t) continue
      n++
      tris += t.tris.length
      b += t.box.byteLength + t.kid.byteLength + t.first.byteLength + t.count.byteLength + t.tris.byteLength
    }
    return { trees: n, triangles: tris, bytes: b, waiting: queue.length, waitingTris: queue.map(trisOf), perTri: PER_TRI.ms }
  },
})
/** a geometry's tree made now (the checks, and anything that can't wait) */
export function treeNow(geo: THREE.BufferGeometry) {
  keep(geo)
}
