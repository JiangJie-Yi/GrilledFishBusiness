// Item 1669, the owner's, again: 「那下來還是有一串的感覺，應修正」. What's grilled on a stick, served on its plate, laid out off the stick as a cook
// lays it (game/service/offSkewer: whole shishamo side by side, a cluster of chicken and leek, a bundle of leek lengths), not left in the
// stick's straight line once the rod's drawn out of it.
//
// Each of a piece's food meshes is drawn, while it's laid out, from a copy of its geometry of its own (made the first time it's served, kept
// for the next): the same index, uvs and colours, its positions and normals moved chunk by chunk (offSkewer's moves, brought back into the
// mesh's own frame), eased in as it's set on the plate. Its outline (the mesh's own hull, or the piece's one ink line) is drawn from the same
// moved copy. Taken off its plate (eaten and put back on the order, binned, kept warm in the bowl), it's drawn from the model's own geometry
// again, as every other portion is. No new material, so no new shader program (the copy has the very attributes the model's has).
import * as THREE from 'three'
import { SERVED_SHAPES } from '@/data/servedShapes'
import { chunkLabels, layOff, scaleRoom, type Chunk, type LayRoom } from '@/game/service/offSkewer'
import { TEETH, type Bites } from './foodLook'
import type { Piece } from './piece'

/** how long its chunks take to settle into their places as it's set on its plate (s): the tongs' lift onto it, about */
export const LAY_S = 0.35

type Part = {
  mesh: THREE.Mesh
  /** its hull (Dish's outline), drawn from the same geometry */
  hulls: THREE.Mesh[]
  orig: THREE.BufferGeometry
  geo: THREE.BufferGeometry
  /** its positions and normals (and tangents) as the model has them, and laid out */
  from: Float32Array; to: Float32Array
  fromN: Float32Array | null; toN: Float32Array | null
  fromT: Float32Array | null; toT: Float32Array | null
}
type Lay = {
  /** how far it's settled into its laid-out places (0 to 1), and whether it's drawn from the moved copies now */
  t: number; shown: boolean; planned: boolean
  parts: Part[]
  /** its one ink line (pieceLook's inkOneLine), its parts' hulls in one: from its own moved copy too; which chunk each of its points is on */
  ink: { mesh: THREE.Mesh; orig: THREE.BufferGeometry; geo: THREE.BufferGeometry; from: Float32Array; to: Float32Array; fromN: Float32Array | null; toN: Float32Array | null; labels: Uint8Array } | null
  /** which chunk each part's points are on (chunkLabels), and each chunk as it was made (its box, its first part's frame) and moved */
  labels: Uint8Array[]
  chunks: { box: THREE.Box3; move: THREE.Matrix4 }[]
  /** (item 1947) how many of them are still on the plate, from the first */
  left: number
}
const LAYS = new WeakMap<Piece, Lay>()
/** each kind's chunks (offSkewer's chunkLabels), by its first food mesh's geometry (every portion of it shares the model's): null, one piece */
const LABELS = new WeakMap<THREE.BufferGeometry, { n: number; labels: Uint8Array[] } | null>()

const hullsOf = (m: THREE.Mesh) => m.children.filter((c): c is THREE.Mesh => c instanceof THREE.Mesh && c.name.endsWith('_outline'))
const arrayOf = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined, size: number) => {
  if (!a) return null
  const out = new Float32Array(a.count * size)
  for (let i = 0; i < a.count; i++) for (let k = 0; k < size; k++) out[i * size + k] = a.getComponent(i, k)
  return out
}

/** a copy of a mesh's geometry it's drawn from while it's laid out: its own positions, normals and tangents, and its own triangles (what's
 * eaten of it is taken out of them: eatLaid), everything else the model's */
function laidCopy(orig: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry()
  for (const [name, a] of Object.entries(orig.attributes)) {
    const own = name === 'position' || name === 'normal' || name === 'tangent'
    g.setAttribute(name, own ? new THREE.BufferAttribute(arrayOf(a as THREE.BufferAttribute, a.itemSize)!, a.itemSize) : a)
  }
  // (where each point of it was made, by the name foodLook's shaders know it: an ink line's own geometry has none)
  if (!g.attributes.aRest) g.setAttribute('aRest', orig.attributes.position)
  if (orig.index) g.setIndex(orig.index.clone())
  for (const gr of orig.groups) g.addGroup(gr.start, gr.count, gr.materialIndex)
  g.morphAttributes = orig.morphAttributes
  g.userData.layOrig = orig
  g.name = `${orig.name}_laid`
  return g
}

/**
 * (bindMaterials's) A portion Dish copied from another that was laid out on its plate at the time: its meshes (and their hulls) drawn from
 * the model's own geometry, not that one's moved copy (it came out on the fire in the other's places)
 */
export function unlayCopy(node: THREE.Object3D) {
  node.traverse((o) => {
    const m = o as THREE.Mesh
    const orig = m.isMesh ? (m.geometry?.userData.layOrig as THREE.BufferGeometry | undefined) : undefined
    if (orig) m.geometry = orig
  })
}

/** a piece's chunks, as the model has them (one kind's, worked out once): null where it's one piece of food (item 2024: or laid as one, the menu's `asOne`), or has no stick */
function labelsOf(p: Piece) {
  if (!p.sticks.length || p.loose || !p.food.length || p.puffs.length || SERVED_SHAPES[p.id]?.chunks === 1) return null
  const first = p.food[0].geometry
  if (LABELS.has(first)) return LABELS.get(first) ?? null
  p.node.updateWorldMatrix(true, true)
  const inv = new THREE.Matrix4().copy(p.node.matrixWorld).invert(), m = new THREE.Matrix4(), v = new THREE.Vector3()
  const meshes = p.food.map((f) => {
    const a = f.geometry.attributes.position
    m.multiplyMatrices(inv, f.matrixWorld)
    const pos = new Float32Array(a.count * 3)
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); pos[3 * i] = v.x; pos[3 * i + 1] = v.y; pos[3 * i + 2] = v.z }
    return { pos, index: f.geometry.index ? (f.geometry.index.array as ArrayLike<number>) : null }
  })
  // (along its stick: the way its rod's drawn out of it, in its own frame)
  const out = p.sticks[0].userData.rodOut as THREE.Vector3 | undefined
  const got = chunkLabels(meshes, out ? [out.x, out.y, out.z] : [1, 0, 0])
  const res = got.n >= 2 ? got : null
  LABELS.set(first, res)
  return res
}

const B = new THREE.Matrix4(), F = new THREE.Matrix4(), E = new THREE.Matrix4(), EI = new THREE.Matrix4(), A = new THREE.Matrix4(), G = new THREE.Matrix4()
const NOUGHT = new THREE.Matrix4().multiplyScalar(0)
const NM = new THREE.Matrix3(), NODE_INV = new THREE.Matrix4(), MN = new THREE.Matrix4(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0)

/** each of its food meshes' frame to the plate's (x along it, y up, z across), as it lies turned `q` and sized `s` (its own, Dish's jitter) */
function plateFrames(p: Piece, q: THREE.Quaternion, s: THREE.Vector3 | undefined, dir: THREE.Vector3) {
  B.makeBasis(dir, UP, V.crossVectors(dir, UP).normalize()).transpose()
  F.makeRotationFromQuaternion(q).premultiply(B)
  if (s) F.multiply(A.makeScale(s.x, s.y, s.z))
  p.node.updateWorldMatrix(true, true)
  NODE_INV.copy(p.node.matrixWorld).invert()
  return p.food.map((f) => new THREE.Matrix4().multiplyMatrices(F, MN.multiplyMatrices(NODE_INV, f.matrixWorld)))
}

/** its chunks as they lie on the plate (offSkewer's Chunk), each mesh's frame to the plate's in `frames` */
function chunksOf(p: Piece, labels: Uint8Array[], n: number, frames: THREE.Matrix4[]): Chunk[] {
  const pts: number[][] = Array.from({ length: n }, () => []), tris: number[][] = Array.from({ length: n }, () => [])
  p.food.forEach((f, mi) => {
    const a = f.geometry.attributes.position, L = labels[mi], at: number[] = []
    for (let i = 0; i < a.count; i++) {
      V.fromBufferAttribute(a, i).applyMatrix4(frames[mi])
      at.push(V.x, V.y, V.z)
      pts[L[i]].push(V.x, V.y, V.z)
    }
    const idx = f.geometry.index
    const nt = Math.floor((idx ? idx.count : a.count) / 3)
    for (let t = 0; t < nt; t++) {
      const i0 = idx ? idx.getX(3 * t) : 3 * t, i1 = idx ? idx.getX(3 * t + 1) : 3 * t + 1, i2 = idx ? idx.getX(3 * t + 2) : 3 * t + 2
      tris[L[i0]].push(at[3 * i0], at[3 * i0 + 1], at[3 * i0 + 2], at[3 * i1], at[3 * i1 + 1], at[3 * i1 + 2], at[3 * i2], at[3 * i2 + 1], at[3 * i2 + 2])
    }
  })
  return pts.map((p, i) => ({ pts: p, tris: tris[i] }))
}

/**
 * (serveTo's) Plan how a piece is laid out on its plate this serving (`seed`: the same plate laid the same way each time it's drawn): `q` how
 * it lies on its plate, `s` its own size, `unit` the bar's metres to its own units as it's served there, `room` its room on the plate, in the
 * bar's metres (item 1831: game/plateSize's plan of the whole order gives it one, round what else is on the plate). Its moved copies made (the
 * first time) and filled; drawn from them only as it's set on its plate (stepLay). Null where it isn't laid out (one piece of food, no stick,
 * no way found within its room): it lies as it is. Else where the lot's middle goes from its room's, along the plate and across it (z: the
 * way that's `dir` turned a quarter to the right), in the bar's metres
 */
export function planLay(p: Piece, q: THREE.Quaternion, s: THREE.Vector3 | undefined, dir: THREE.Vector3, unit: number, seed: string, room: LayRoom): readonly [number, number] | null {
  const was = LAYS.get(p)
  // (as the model has it first, its chunks told from that: one left on the counter by a customer gone and given to the next is laid again while it's still drawn laid out (serveTo's `stray`),
  // and told from its moved copy, some of it eaten, it was in fewer chunks than its points were marked with: the next customer's first bite of it threw, every frame, and the shop stood still)
  if (was?.shown) showLay(p, was, false)
  const lab = labelsOf(p)
  if (was) { was.planned = false; was.t = 0 }
  if (!lab || !(unit > 0)) return null
  const frames = plateFrames(p, q, s, dir)
  const laid = layOff(chunksOf(p, lab.labels, lab.n, frames), seed, scaleRoom(room, 1 / unit), { kind: p.id, own: s?.x ?? 1 })
  if (!laid) return null
  let lay = was
  if (!lay || lay.parts.length !== p.food.length || lay.parts.some((pt, i) => pt.mesh !== p.food[i])) {
    lay = {
      t: 0, shown: false, planned: false, ink: null, labels: lab.labels, chunks: [], left: lab.n,
      parts: p.food.map((mesh) => {
        const orig = (mesh.geometry.userData.layOrig as THREE.BufferGeometry | undefined) ?? mesh.geometry
        const geo = laidCopy(orig)
        const from = arrayOf(orig.attributes.position as THREE.BufferAttribute, 3)!
        return { mesh, hulls: hullsOf(mesh), orig, geo, from, to: new Float32Array(from.length), fromN: arrayOf(orig.attributes.normal as THREE.BufferAttribute, 3),
          toN: orig.attributes.normal ? new Float32Array(from.length) : null, fromT: arrayOf(orig.attributes.tangent as THREE.BufferAttribute, 4),
          toT: orig.attributes.tangent ? new Float32Array((from.length / 3) * 4) : null }
      }),
    }
    LAYS.set(p, lay)
  }
  // (whole again, if it was eaten the last time)
  for (const pt of lay.parts) allThere(pt.geo, pt.orig)
  lay.left = lab.n
  // (each chunk's move, in each mesh's own frame: from the mesh's frame to the plate's, moved there, and back)
  const m = laid.m
  lay.parts.forEach((pt, mi) => {
    E.copy(frames[mi])
    EI.copy(E).invert()
    const L = lab.labels[mi], mats: THREE.Matrix4[] = [], nms: THREE.Matrix3[] = []
    for (let c = 0; c < lab.n; c++) {
      const k = 12 * c
      A.set(m[k], m[k + 1], m[k + 2], m[k + 3], m[k + 4], m[k + 5], m[k + 6], m[k + 7], m[k + 8], m[k + 9], m[k + 10], m[k + 11], 0, 0, 0, 1)
      G.multiplyMatrices(EI, A).multiply(E)
      mats.push(G.clone())
      nms.push(NM.getNormalMatrix(G).clone())
    }
    if (mi === 0) {
      lay!.chunks = mats.map((move) => ({ box: new THREE.Box3(), move }))
      for (let i = 0; i < L.length; i++) lay!.chunks[L[i]].box.expandByPoint(V.set(pt.from[3 * i], pt.from[3 * i + 1], pt.from[3 * i + 2]))
    }
    for (let i = 0; i < L.length; i++) {
      const e = mats[L[i]].elements
      const x = pt.from[3 * i], y = pt.from[3 * i + 1], z = pt.from[3 * i + 2]
      pt.to[3 * i] = e[0] * x + e[4] * y + e[8] * z + e[12]
      pt.to[3 * i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]
      pt.to[3 * i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]
      const n = nms[L[i]].elements
      if (pt.fromN && pt.toN) {
        const a = pt.fromN[3 * i], b = pt.fromN[3 * i + 1], c = pt.fromN[3 * i + 2]
        let nx = n[0] * a + n[3] * b + n[6] * c, ny = n[1] * a + n[4] * b + n[7] * c, nz = n[2] * a + n[5] * b + n[8] * c
        const l = Math.hypot(nx, ny, nz) || 1
        nx /= l; ny /= l; nz /= l
        pt.toN[3 * i] = nx; pt.toN[3 * i + 1] = ny; pt.toN[3 * i + 2] = nz
      }
      if (pt.fromT && pt.toT) {
        const a = pt.fromT[4 * i], b = pt.fromT[4 * i + 1], c = pt.fromT[4 * i + 2]
        let tx = e[0] * a + e[4] * b + e[8] * c, ty = e[1] * a + e[5] * b + e[9] * c, tz = e[2] * a + e[6] * b + e[10] * c
        const l = Math.hypot(tx, ty, tz) || 1
        tx /= l; ty /= l; tz /= l
        pt.toT[4 * i] = tx; pt.toT[4 * i + 1] = ty; pt.toT[4 * i + 2] = tz; pt.toT[4 * i + 3] = pt.fromT[4 * i + 3]
      }
    }
  })
  // (its one ink line: its parts' moved copies one after another, as inkOneLine put them together)
  const ink = p.ink && p.inkOf && p.inkOf.every((mm) => lay!.parts.some((pt) => pt.mesh === mm)) ? p.ink : null
  if (ink) {
    const inkOrig = (ink.geometry.userData.layOrig as THREE.BufferGeometry | undefined) ?? ink.geometry
    if (!lay.ink || lay.ink.mesh !== ink) {
      const geo = laidCopy(inkOrig), from = arrayOf(inkOrig.attributes.position as THREE.BufferAttribute, 3)!
      lay.ink = { mesh: ink, orig: inkOrig, geo, from, to: new Float32Array(from.length), fromN: arrayOf(inkOrig.attributes.normal as THREE.BufferAttribute, 3), toN: inkOrig.attributes.normal ? new Float32Array(from.length) : null, labels: new Uint8Array(from.length / 3) }
    }
    allThere(lay.ink.geo, inkOrig)
    let at = 0
    for (const mm of p.inkOf!) {
      const pt = lay.parts.find((x) => x.mesh === mm)!
      lay.ink.to.set(pt.to.subarray(0, Math.min(pt.to.length, lay.ink.to.length - at)), at)
      if (lay.ink.toN && pt.toN) lay.ink.toN.set(pt.toN.subarray(0, Math.min(pt.toN.length, lay.ink.toN.length - at)), at)
      const L = lab.labels[lay.parts.indexOf(pt)]
      lay.ink.labels.set(L.subarray(0, Math.min(L.length, lay.ink.labels.length - at / 3)), at / 3)
      at += pt.to.length
    }
    if (at !== lay.ink.to.length) lay.ink = null
  } else lay.ink = null
  lay.planned = true
  lay.t = 0
  return [laid.mid[0] * unit, laid.mid[1] * unit]
}

/** a laid copy's triangles as the model has them, all of them */
function allThere(geo: THREE.BufferGeometry, orig: THREE.BufferGeometry) {
  if (!geo.index || !orig.index) return
  ;(geo.index.array as Uint16Array).set(orig.index.array as Uint16Array)
  geo.index.needsUpdate = true
}

/** its triangles on the chunks from `from` up taken out of it (drawn in to a point each: nothing drawn, nothing for a ray to meet) */
function without(geo: THREE.BufferGeometry, labels: Uint8Array, from: number) {
  const ix = geo.index
  if (!ix) return
  const a = ix.array as Uint16Array
  for (let i = 0; i + 2 < a.length; i += 3) if (labels[a[i]] >= from) a[i + 1] = a[i + 2] = a[i]
  ix.needsUpdate = true
}

/** (item 1947) a piece as it's laid out on its plate now (roasting/morsel: what's picked up off it): null, all in one piece, or not laid out yet */
export function laidOut(p: Piece): Readonly<Pick<Lay, 'parts' | 'labels' | 'chunks' | 'ink'>> | null {
  const lay = LAYS.get(p)
  return lay?.shown && lay.chunks.length ? lay : null
}
/** whether it's still settling into its places there (planned, and not there yet) */
export const laySettles = (p: Piece) => { const l = LAYS.get(p); return !!l?.planned && (!l.shown || l.t < 1) }
/** only the first `left` of its chunks on the plate: the others eaten, or up in the tips (those laid last, on top, are taken first) */
export function leaveLaid(p: Piece, left: number) {
  const lay = LAYS.get(p)
  if (!lay?.shown || lay.left === left) return
  const back = left > lay.left
  lay.parts.forEach((pt, i) => { if (back) allThere(pt.geo, pt.orig); without(pt.geo, lay.labels[i], left) })
  if (lay.ink) { if (back) allThere(lay.ink.geo, lay.ink.orig); without(lay.ink.geo, lay.ink.labels, left) }
  lay.left = left
}

const END = new THREE.Vector3(), MID = new THREE.Vector3(), HALF = new THREE.Vector3(), OFF = new THREE.Vector3(), OUT = new THREE.Vector3()
/**
 * (takeBite's) A piece laid out on its plate eaten as anyone eats a heap: a chunk at a time, those on top first (they came off the stick last:
 * layOff's order), `share` of the lot gone by this bite. What's eaten whole is out of its triangles, its ink's too; the one they've begun has a
 * mouthful out of its freest end: the first of `bites`' balls, in that chunk's own box only (uBiteIn: as it was made, on the stick, where no
 * two of them share a box). One scoop as wide as the lot, as a whole fish is bitten, left slivers of five chunks lying about. False: not laid out
 */
export function eatLaid(p: Piece, share: number, bites: Bites): boolean {
  const lay = LAYS.get(p), ball = bites.uBites.value[0], within = bites.uBiteIn.value
  if (!lay?.shown || !lay.chunks.length) { within.copy(NOUGHT); return false }
  const n = lay.chunks.length, eaten = Math.min(n, n * share + 1e-6), gone = Math.floor(eaten), part = eaten - gone
  if (gone > 0) {
    lay.parts.forEach((pt, i) => without(pt.geo, lay.labels[i], n - gone))
    if (lay.ink) without(lay.ink.geo, lay.ink.labels, n - gone)
  }
  for (const b of bites.uBites.value) b.set(0, 0, 0, 0)
  bites.uBiteTo.value[0].w = 0
  const next = lay.chunks[n - 1 - gone]
  if (!next || part < 0.12) return true
  // (its ends: along each way it's near its longest, the one farthest off the chunks still there)
  next.box.getCenter(MID)
  next.box.getSize(HALF).multiplyScalar(0.5)
  within.makeScale(1 / HALF.x, 1 / HALF.y, 1 / HALF.z).multiply(G.makeTranslation(-MID.x, -MID.y, -MID.z))
  const long = Math.max(HALF.x, HALF.y, HALF.z)
  let best = -Infinity, reach = 0, wide = 0
  for (let k = 0; k < 3; k++) for (const s of [1, -1]) {
    const h = HALF.getComponent(k)
    if (h < 0.7 * long) continue
    END.copy(MID).setComponent(k, MID.getComponent(k) + s * h).applyMatrix4(next.move)
    let near = 1e9
    for (let c = 0; c < n - 1 - gone; c++) near = Math.min(near, lay.chunks[c].box.getCenter(OFF).applyMatrix4(lay.chunks[c].move).distanceTo(END))
    if (near <= best) continue
    best = near
    OUT.copy(END).sub(OFF.copy(MID).applyMatrix4(next.move)).normalize()
    reach = 2 * h * part
    wide = Math.max(...[0, 1, 2].filter((q) => q !== k).map((q) => HALF.getComponent(q)))
    ball.set(END.x, END.y, END.z, 0)
  }
  // (as broad as takes all of its end, the teeth's dips too, and so far in that `part` of it is gone)
  const r = Math.max(wide * 1.9, reach * 0.72)
  ball.x += OUT.x * (r - reach); ball.y += OUT.y * (r - reach); ball.z += OUT.z * (r - reach); ball.w = r
  // (item 1947: the way the teeth went in, in from its end, and the upper row's side of it)
  bites.uBiteTo.value[0].set(-OUT.x, -OUT.y, -OUT.z, TEETH)
  thinnest(HALF, OFF).addScaledVector(OUT, -OFF.dot(OUT)).normalize()
  bites.uBiteUp.value[0].set(OFF.x, OFF.y, OFF.z, 0)
  return true
}

/** the way something's thinnest (its half-sizes `half`), into `out` */
const thinnest = (half: THREE.Vector3, out: THREE.Vector3) => half.x <= half.y && half.x <= half.z ? out.set(1, 0, 0) : half.y <= half.z ? out.set(0, 1, 0) : out.set(0, 0, 1)

/** where a laid-out mesh's vertices are once it's settled (its moved copy's own frame, the mesh's): for how it lies on its plate (servedLie) */
export function laidPositions(p: Piece, m: THREE.Mesh): Float32Array | null {
  const lay = LAYS.get(p)
  return lay?.planned ? lay.parts.find((pt) => pt.mesh === m)?.to ?? null : null
}

/** draw a piece from its moved copies, or from the model's own geometry again */
function showLay(p: Piece, lay: Lay, on: boolean) {
  for (const pt of lay.parts) {
    const g = on ? pt.geo : pt.orig
    pt.mesh.geometry = g
    for (const h of pt.hulls) h.geometry = g
  }
  if (lay.ink) lay.ink.mesh.geometry = on ? lay.ink.geo : lay.ink.orig
  lay.shown = on
  p.restDrop = undefined
}

const ease = (t: number) => t * t * (3 - 2 * t)
const mix = (out: Float32Array, a: Float32Array, b: Float32Array, k: number) => { for (let i = 0; i < out.length; i++) out[i] = a[i] + (b[i] - a[i]) * k }

/**
 * Each frame: a planned piece set on its plate (`on`) settles into its laid-out places over LAY_S (`dt` the frame's seconds), drawn from its
 * moved copies; anywhere else it's drawn from the model's own geometry at once (taken off its plate, it's on its way to being eaten away or
 * put back on the order). Nothing done for a piece that isn't laid out, or that's settled
 */
export function stepLay(p: Piece, on: boolean, dt: number) {
  const lay = LAYS.get(p)
  if (!lay) return
  if (!on || !lay.planned) { if (lay.shown) showLay(p, lay, false); lay.t = 0; return }
  if (lay.shown && lay.t >= 1) return
  lay.t = Math.min(1, lay.t + dt / LAY_S)
  const k = ease(lay.t)
  for (const pt of lay.parts) {
    const pos = pt.geo.attributes.position as THREE.BufferAttribute
    mix(pos.array as Float32Array, pt.from, pt.to, k)
    pos.needsUpdate = true
    const nor = pt.geo.attributes.normal as THREE.BufferAttribute | undefined
    if (nor && pt.fromN && pt.toN) { mix(nor.array as Float32Array, pt.fromN, pt.toN, k); nor.needsUpdate = true }
    const tan = pt.geo.attributes.tangent as THREE.BufferAttribute | undefined
    if (tan && pt.fromT && pt.toT) { mix(tan.array as Float32Array, pt.fromT, pt.toT, k); tan.needsUpdate = true }
    pt.geo.computeBoundingSphere()
    pt.geo.computeBoundingBox()
  }
  if (lay.ink) {
    const pos = lay.ink.geo.attributes.position as THREE.BufferAttribute
    mix(pos.array as Float32Array, lay.ink.from, lay.ink.to, k)
    pos.needsUpdate = true
    const nor = lay.ink.geo.attributes.normal as THREE.BufferAttribute | undefined
    if (nor && lay.ink.fromN && lay.ink.toN) { mix(nor.array as Float32Array, lay.ink.fromN, lay.ink.toN, k); nor.needsUpdate = true }
    lay.ink.geo.computeBoundingSphere()
    lay.ink.geo.computeBoundingBox()
  }
  if (!lay.shown) showLay(p, lay, true)
  // (its lowest point measured again as it settles: what it rests on its plate by)
  p.restDrop = undefined
}

/** (taken off the order, or a takeaway's) not laid out: drawn from the model's own geometry, its plan dropped */
export function clearLay(p: Piece) {
  const lay = LAYS.get(p)
  if (!lay) return
  if (lay.shown) showLay(p, lay, false)
  lay.planned = false
  lay.t = 0
}

/** (dev, the probes) how a piece is laid out now: how far settled, whether it's drawn from its moved copies */
export const layState = (p: Piece) => { const l = LAYS.get(p); return l ? { t: l.t, shown: l.shown, planned: l.planned } : null }
