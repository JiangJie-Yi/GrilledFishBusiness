/**
 * (item 1705, the owner's 「貓咪打架的樣子很怪，可以有一團一團的煙霧，像是卡通打鬥的那種感覺。」) A cat fight's scuffle drawn as a cartoon's
 * brawl (game/world/catBrawl's plan and beats; guestbar/catFight puts it where the two met): a cloud of round puffs, cream and grey with an
 * ink line round each (its lumps), churning and rolling about, now and then bounding up; the two in it curled small and tumbling, one of them
 * now and then stuck out of it (a paw lashing, a bottle-brush tail, a yowling head); stars where blows land, a bang, tufts of fur flung off;
 * its shadow on the ground under it. Made as the shop loads and kept in the scene (none drawn when there's no fight: its counts 0), its
 * programs made with the rest: the puffs scene/effects/DustPuffs's own (its shape and its toon program), the marks one flat colour each
 * vertex. Nothing made each frame.
 */
import * as THREE from 'three'
import { BRAWL, CLOUD_R, POKE, PUFF_COUNT, markAt, puffAt, type BrawlPlan, type Cloud, type MarkKind, type MarkNow, type Poke, type Puff } from '@/game/world/catBrawl'
import { GEO as PUFF_GEO, MAT as PUFF_MAT } from '@/scene/effects/DustPuffs'
import { CAT_SCALE, type Figure } from './strayCat'

/** the ink round the puffs and the marks (guestbar/part's), the grey puffs' colour, the marks' colours */
const INK = '#3b2a20', GREY = '#cbc4b8', STAR = '#ffd23a', BANG = '#e8462e', FUR = '#f1e6d2'
/** how much bigger the ink's puff is than its own (its line's width) */
const INK_W = 1.13
/** which puffs are grey (the rest cream) */
const greyPuff = (i: number) => i % 3 === 1
/** how big each mark is (the street's units): a star's points across, the bang's height, a tuft's length */
const MARK_SIZE: Record<MarkKind, number> = { star: 0.085, bang: 0.1, tuft: 0.07 }
const MARK_MAX: Record<MarkKind, number> = { star: 10, bang: 4, tuft: 4 }

/** a flat shape (its outline's points, x right, y up) as triangles, in a colour, at a depth (toward the view): into `pos`, `col` */
function flat(pts: [number, number][], colour: string, z: number, pos: number[], col: number[]) {
  const c = new THREE.Color(colour)
  const tris = THREE.ShapeUtils.triangulateShape(pts.map(([x, y]) => new THREE.Vector2(x, y)), [])
  for (const t of tris) for (const k of t) { pos.push(pts[k][0], pts[k][1], z); col.push(c.r, c.g, c.b) }
}
const grow = (pts: [number, number][], by: number, cx = 0, cy = 0): [number, number][] =>
  pts.map(([x, y]) => { const d = Math.hypot(x - cx, y - cy) || 1; return [x + ((x - cx) / d) * by, y + ((y - cy) / d) * by] })
function geoOf(pos: number[], col: number[]) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.computeBoundingSphere()
  return g
}
/** a five-pointed star 1 across, its ink round it */
function starGeo() {
  const pts: [number, number][] = []
  for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5, r = k % 2 ? 0.21 : 0.5; pts.push([Math.sin(a) * r, Math.cos(a) * r]) }
  const pos: number[] = [], col: number[] = []
  flat(grow(pts, 0.09), INK, 0, pos, col)
  flat(pts, STAR, 0.01, pos, col)
  return geoOf(pos, col)
}
/** the bang (a "!"), 1 high: its stroke, tapering, and its dot, its ink round them */
function bangGeo() {
  const bar: [number, number][] = [[-0.13, 0.5], [0.13, 0.5], [0.06, -0.12], [-0.06, -0.12]]
  const dot: [number, number][] = []
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; dot.push([Math.cos(a) * 0.09, -0.36 + Math.sin(a) * 0.09]) }
  const pos: number[] = [], col: number[] = []
  flat(grow(bar, 0.07, 0, 0.19), INK, 0, pos, col); flat(grow(dot, 0.07, 0, -0.36), INK, 0, pos, col)
  flat(bar, BANG, 0.01, pos, col); flat(dot, BANG, 0.01, pos, col)
  return geoOf(pos, col)
}
/** a tuft of fur, 1 long: three wisps from its root, its ink round them */
function tuftGeo() {
  const pos: number[] = [], col: number[] = []
  const wisp = (turn: number, len: number): [number, number][] => {
    const p: [number, number][] = [[-0.06, -0.45], [0.06, -0.45], [0.05, -0.45 + len * 0.5], [0, -0.45 + len], [-0.05, -0.45 + len * 0.5]]
    const c = Math.cos(turn), s = Math.sin(turn)
    return p.map(([x, y]) => [x * c - (y + 0.45) * s, x * s + (y + 0.45) * c - 0.45])
  }
  const ws = [wisp(0.45, 0.8), wisp(0, 1), wisp(-0.5, 0.75)]
  for (const w of ws) flat(grow(w, 0.06, 0, -0.1), INK, 0, pos, col)
  ws.forEach((w, i) => flat(w, FUR, 0.01 + i * 0.002, pos, col))
  return geoOf(pos, col)
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3()
const A = new THREE.Vector3(), D = new THREE.Vector3(), E = new THREE.Euler()
const PF: Puff = { x: 0, y: 0, z: 0, r: 0 }, MK: MarkNow = { x: 0, y: 0, s: 0, turn: 0, on: false }
const Z_AXIS = new THREE.Vector3(0, 0, 1)
/** the axes it's drawn on, in the floor's frame: along the view's right, up, toward the view (level) */
export type Basis = { right: THREE.Vector3; up: THREE.Vector3; fwd: THREE.Vector3 }

/** the brawl's meshes: its puffs (cream, grey), their ink, its marks; its shadow's anchor */
export type BrawlDraw = { group: THREE.Group; shadow: THREE.Group; light: THREE.InstancedMesh; grey: THREE.InstancedMesh; ink: THREE.InstancedMesh
  marks: Record<MarkKind, THREE.InstancedMesh>; dispose: () => void }
export function makeBrawlDraw(): BrawlDraw {
  const group = new THREE.Group()
  group.name = 'cat-brawl'
  const greyMat = new THREE.MeshToonMaterial({ color: GREY })
  const inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })
  const markMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, name: string) => {
    const m = new THREE.InstancedMesh(geo, mat, n)
    m.name = name; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.raycast = () => {}
    M.makeScale(0, 0, 0)
    for (let i = 0; i < n; i++) m.setMatrixAt(i, M)
    m.count = 0
    group.add(m)
    return m
  }
  const nGrey = Array.from({ length: PUFF_COUNT }, (_, i) => i).filter(greyPuff).length
  const ink = inst(PUFF_GEO, inkMat, PUFF_COUNT, 'cat-brawl-ink')
  const light = inst(PUFF_GEO, PUFF_MAT, PUFF_COUNT - nGrey, 'cat-brawl-puffs')
  const grey = inst(PUFF_GEO, greyMat, nGrey, 'cat-brawl-puffs-grey')
  const geos = { star: starGeo(), bang: bangGeo(), tuft: tuftGeo() }
  const marks = {
    star: inst(geos.star, markMat, MARK_MAX.star, 'cat-brawl-stars'),
    bang: inst(geos.bang, markMat, MARK_MAX.bang, 'cat-brawl-bangs'),
    tuft: inst(geos.tuft, markMat, MARK_MAX.tuft, 'cat-brawl-tufts'),
  }
  const shadow = new THREE.Group()
  shadow.name = 'cat-brawl-shadow'
  shadow.scale.setScalar(0)
  return { group, shadow, light, grey, ink, marks, dispose: () => {
    greyMat.dispose(); inkMat.dispose(); markMat.dispose(); for (const g of Object.values(geos)) g.dispose()
    for (const m of [ink, light, grey, ...Object.values(marks)]) m.dispose()
  } }
}

/** none of it drawn (no fight, or none come to blows) */
export function hideBrawl(d: BrawlDraw) {
  for (const m of [d.ink, d.light, d.grey, d.marks.star, d.marks.bang, d.marks.tuft]) m.count = 0
  d.shadow.scale.setScalar(0)
}

/**
 * The cloud as it is `u` s into the scuffle (`c`: catBrawl's brawlCloud), its middle at `at` (the floor's frame), on the axes `b`; turned to
 * face the view (`face`: the view's turn in the floor's frame) for the marks; its shadow on the ground (`ground`)
 */
export function drawBrawl(d: BrawlDraw, p: BrawlPlan, u: number, c: Cloud, at: THREE.Vector3, b: Basis, face: THREE.Quaternion, ground: number) {
  if (!c.on) { hideBrawl(d); return }
  let nl = 0, ng = 0
  for (let i = 0; i < PUFF_COUNT; i++) {
    puffAt(i, u, c, PF)
    P.copy(at).addScaledVector(b.right, PF.x).addScaledVector(b.up, PF.y).addScaledVector(b.fwd, PF.z)
    const r = Math.max(0, PF.r) * 2
    M.compose(P, Q.identity(), S.set(r, r, r))
    if (greyPuff(i)) d.grey.setMatrixAt(ng++, M); else d.light.setMatrixAt(nl++, M)
    M.compose(P, Q, S.multiplyScalar(INK_W))
    d.ink.setMatrixAt(i, M)
  }
  d.light.count = nl; d.grey.count = ng; d.ink.count = PUFF_COUNT
  d.light.instanceMatrix.needsUpdate = d.grey.instanceMatrix.needsUpdate = d.ink.instanceMatrix.needsUpdate = true
  // (its marks: out of its edge as it is, in front of it, facing the view, each turned in its own plane)
  const R = CLOUD_R * c.size
  const n: Record<MarkKind, number> = { star: 0, bang: 0, tuft: 0 }
  for (const m of p.marks) {
    markAt(m, u - m.at, R, MK)
    if (!MK.on || MK.s <= 0 || n[m.kind] >= MARK_MAX[m.kind]) continue
    P.copy(at).addScaledVector(b.right, MK.x).addScaledVector(b.up, MK.y).addScaledVector(b.fwd, R)
    Q2.setFromAxisAngle(Z_AXIS, MK.turn)
    Q.copy(face).multiply(Q2)
    const s = MARK_SIZE[m.kind] * MK.s
    M.compose(P, Q, S.set(s, s, s))
    d.marks[m.kind].setMatrixAt(n[m.kind]++, M)
  }
  for (const k of ['star', 'bang', 'tuft'] as const) { d.marks[k].count = n[k]; d.marks[k].instanceMatrix.needsUpdate = true }
  Q.identity()
  // (its shadow: under it on the ground, as big as it is, smaller as it bounds up)
  d.shadow.position.set(at.x, ground, at.z)
  d.shadow.scale.setScalar(Math.max(0, c.size * (1 - c.broken) * (1 - 4 * c.up)))
}

/**
 * One of the two (`fig`, `i` 0 or 1) in the cloud: curled small and tumbling about in it, hidden; or what's sticking out of it now (`poke`,
 * `k` how far out) theirs, put so that part's out past the cloud's edge, the way it points: its head (its nose that way), its tail (its rump
 * that way), its paws (its legs that way, seen side-on). Its middle and size from its figure (its hit box: its middle, its length and
 * height); `at` the cloud's middle, on the axes `b`
 */
export function placeInBrawl(fig: Figure, i: number, poke: Poke | null, k: number, u: number, c: Cloud, at: THREE.Vector3, b: Basis) {
  const root = fig.root, box = fig.hit.geometry as THREE.BoxGeometry, mid = fig.hit.position
  if (poke && poke.who === i && k > 0) {
    // (the way it points, in the view's plane)
    D.copy(b.right).multiplyScalar(Math.sin(poke.ang)).addScaledVector(b.up, Math.cos(poke.ang)).normalize()
    const along = poke.kind === 'head' ? A.set(0, 0, 1) : poke.kind === 'tail' ? A.set(0, 0, -1) : A.set(0, -1, 0)
    // (how far that part's end is from its middle: its length's half (a tail stretched out behind, a little more), or its middle's height)
    // (its hit box is its body's: its nose a little past it; measured in tests/e2e/_brawl1705.mjs's shots, its chest and a foreleg came out
    // with its head)
    const reach = poke.kind === 'paw' ? mid.y : box.parameters.depth / 2 + (poke.kind === 'tail' ? 0.06 : 0.04) / CAT_SCALE
    Q.setFromUnitVectors(along, D)
    if (poke.twist) Q.multiply(Q2.setFromAxisAngle(along, poke.twist))
    // (a little smaller than itself (the cloud 0.38 across, it 0.31 nose to rump), coming up to it as it comes out)
    const s = CAT_SCALE * (0.55 + 0.25 * Math.min(1, k * 2))
    const edge = CLOUD_R * c.size * 0.95
    const tip = edge - 0.06 + (POKE.out + 0.06) * k
    root.quaternion.copy(Q)
    root.scale.setScalar(s)
    // (its middle where its end comes out at the tip: back along that way by its reach, less its middle turned and sized)
    P.copy(mid).multiplyScalar(s).applyQuaternion(Q)
    root.position.copy(at).addScaledVector(D, tip - reach * s).sub(P)
  } else {
    // (curled small, tumbling about, a little to its own side of the middle)
    E.set(u * 7.3 + i * 2.1, u * 4.1 + i * 1.3, u * 5.7 - i)
    root.quaternion.setFromEuler(E)
    const s = CAT_SCALE * 0.5
    root.scale.setScalar(s)
    P.copy(mid).multiplyScalar(s).applyQuaternion(root.quaternion)
    root.position.copy(at).addScaledVector(b.right, (i === 0 ? -1 : 1) * 0.025 * c.size + 0.015 * Math.sin(u * 11 + i)).addScaledVector(b.up, 0.015 * Math.cos(u * 9 + i)).sub(P)
  }
  fig.blob.scale.setScalar(0)
}
/** how long into the scuffle the two are in its cloud (from its burst to the scuffle's end: they come out of it bolting as it breaks up) */
export const inBrawl = (p: BrawlPlan, u: number) => u >= BRAWL.burst + 0.03 && u < p.len
