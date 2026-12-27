// (item 1947, the owner's 「明明是在喝飲品，但食物卻在減少; 被咬的感覺可以更真實、自然。」) What a customer has of their portion off the fire, a mouthful at a time, by their
// meal's own clock (game/guests/meal): the very piece they're after up off the plate as the tips close on it, in the tips to their mouth, bitten there
// as the teeth meet (the marks of them on it, what it's like inside showing), the other half in after it, or held over the plate till the next. What's
// all in one piece (a fish, a fillet, a slice of radish) is taken apart with the chopsticks, a flake at a time, a ragged hollow left where each
// came off; a rice ball's eaten out of the hand, its bites in it. All of it was a portion getting smaller by itself on its plate.
//
// What's in the tips hangs on the figure's own chopsticks (scene/people/tips: a part of its one mesh, so it goes with them to the frame), drawn from the
// piece's own shape and in its own look (its colour, its char, what's brushed on it: foodLook's program, no other), a mesh and its line for each chunk.
import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { MEALS, PICK_K, TEETH_K, beginPiece, cutsOf, endPiece, pieceDone, pieceEaten, stopsAt, tipsOf, type Meal } from '@/game/guests/meal'
import { TIPS, TIP_Y, type Tips } from '@/scene/people/tips'
import { nowAndThen } from '@/scene/render/steadyLoop'
import { EYE_LOOKS, MAX_BITES, SHELLED, TEETH, addCharring, newBites, staysStill, type Bites, type Looks } from './foodLook'
import { laidOut, laySettles, leaveLaid } from './plateLay'
import type { Piece } from './piece'
import { FISH_HEADS, headOn, spinesOf, type HeadPart } from '@/shops/grill/kitchen/fishBones'

/** eaten out of the hand, not with chopsticks */
const HANDY = new Set(['Onigiri'])
/** how far the sticks reach along what's in them, at most (the food's own measure), and how much of a mouthful the way into the tips takes from where it lay */
const GRASP = 0.075, INTO = 0.1
const ss = THREE.MathUtils.smoothstep

type Bit = { hold: THREE.Group; food: THREE.Mesh; ink: THREE.Mesh; c0: THREE.Vector3; q0: THREE.Quaternion; at: THREE.Vector3 }
/** what one customer has in their tips: a chunk or two; which mouthful it is, how big it's drawn there, and how it's held (its frame's turn, where the middle of it is) */
type Held = { root: THREE.Group; bits: Bit[]; p: Piece | null; seen: boolean; as: string; s: number; q1: THREE.Quaternion; mid: THREE.Vector3; at1: THREE.Vector3; long: number; l: THREE.Vector3; t: THREE.Vector3; shares: number }
const HELD = keep(import.meta.hot, 'MORSELS', new Map<number, Held>())

const NONE = new THREE.BufferGeometry()
const bitOf = (): Bit => {
  const hold = new THREE.Group(), food = new THREE.Mesh(NONE), ink = new THREE.Mesh(NONE)
  for (const m of [food, ink]) { m.frustumCulled = false; m.raycast = () => {}; hold.add(m) }
  hold.visible = false
  return { hold, food, ink, c0: new THREE.Vector3(), q0: new THREE.Quaternion(), at: new THREE.Vector3() }
}
function heldOf(id: number): Held {
  let h = HELD.get(id)
  if (!h) {
    h = { root: new THREE.Group(), bits: [bitOf(), bitOf()], p: null, seen: true, as: '', s: 1, q1: new THREE.Quaternion(), mid: new THREE.Vector3(), at1: new THREE.Vector3(), long: 0, l: new THREE.Vector3(), t: new THREE.Vector3(), shares: -1 }
    h.root.userData.morsel = true
    h.root.name = 'morsel'
    for (const b of h.bits) h.root.add(b.hold)
    HELD.set(id, h)
  }
  return h
}
/** nothing in their tips; (`gone`) nor will there be, they've left */
export function dropMorsel(id: number, gone = false) {
  const h = HELD.get(id)
  if (!h) return
  if (h.p) { lift(h.p, false); h.p = null }
  if (h.as) { h.as = ''; h.shares = -1; for (const b of h.bits) b.hold.visible = false }
  if (gone) { h.root.removeFromParent(); HELD.delete(id) }
}
/** once a frame, before the portions: what's in the tips of any whose portion was taken away in the middle of it let go of, and of those gone from the shop */
export function sweepMorsels() {
  for (const [id, h] of HELD) {
    if (!MEALS.has(id)) dropMorsel(id, true)
    else if (!h.seen && h.as) dropMorsel(id)
    h.seen = false
  }
  for (const id of BONES.keys()) if (!MEALS.has(id)) clearBones(id)
}
/** the portions with nothing of them left on their plate (the last of it, or a rice ball, up in the hand): not drawn there */
const OFF = new WeakSet<Piece>()
export const offPlate = (p: Piece) => OFF.has(p)
const lift = (p: Piece, off: boolean) => {
  if (off === OFF.has(p)) return
  if (off) OFF.add(p); else OFF.delete(p)
  // (one with its foil round it: the foil stays; one that's a single mesh is Roasting's to hide (offPlate))
  for (const m of p.food) if (m !== p.node) m.visible = !off
}

// ---- a fish's bones, there as the last of it's lifted off them

const BONES = keep(import.meta.hot, 'FISH_BONES', new Map<number, THREE.Group[]>())
/** as big as they lie on the plate once it's left (guestbar/service's BONES_ON), in the fire's own measure */
const BONES_SIZE = 3.9
/** from which of its mouthfuls on the spine's bare */
const SPINE_AT = 4
function leaveBones(p: Piece, id: number, head: boolean, w: Whole) {
  const on = p.node.parent
  if (!on) return
  let all = BONES.get(id)
  if (!all) BONES.set(id, (all = []))
  for (const g of all) if (g.userData.of === p.key) {
    if (head && g.children.length < 2) { ownHead(p, w, g); g.add(headOn(p.id)) }
    if (g.children.length > 1 && g.children[1].visible !== head) g.children[1].visible = head
    return
  }
  const g = new THREE.Group()
  g.add(spinesOf(p.id))
  g.name = 'plate-bones'
  g.userData.of = p.key
  g.userData.fish = p.id
  // (along the fish, its head (-x) where the fish's was, down on the plate it lay on)
  V.set(1, 0, 0).applyQuaternion(p.node.quaternion)
  g.rotation.y = Math.atan2(-V.z, V.x)
  g.position.copy(p.node.position)
  g.position.y += 0.014 - (p.restDrop?.drop ?? 0.06)
  g.scale.setScalar(BONES_SIZE * Math.min(1, p.crowd ?? 1))
  on.add(g)
  all.push(g)
  // (item 2024: its shell, there in the frame the last of what was in it is up: nothing under it before then)
  if (head) { ownHead(p, w, g); g.add(headOn(p.id)) }
}
/** its own head for the bones of its kind (kitchen/fishBones), of the first of them eaten: what the chopsticks left of it before its last mouthful, as brown and as salted as it is */
function ownHead(p: Piece, w: Whole, bones: THREE.Object3D) {
  const shell = SHELLS.has(p.id), cut = w.left[w.left.length - 1]
  if (FISH_HEADS.has(p.id) || !cut || !(shell || cut.a)) return
  bones.updateWorldMatrix(true, false)
  const off = bones.matrixWorld.clone().invert(), parts: HeadPart[] = [], bites = newBites(), looks = {} as Record<string, unknown>
  within(bites, w.box)
  w.left.forEach((c, i) => ball(bites, i, c.at, c.r, c.a, 0, null, !!c.a))
  bites.uBiteCount.value = w.left.length
  for (const [k, u] of Object.entries(p.looks)) looks[k] = { value: u.value instanceof THREE.Vector3 ? u.value.clone() : u.value }
  for (const m of p.food) {
    m.updateWorldMatrix(true, false)
    const geo = shell ? shellOf(m.geometry) : endOf(m.geometry, cut), on = off.clone().multiply(m.matrixWorld)
    if (!geo) continue
    const mat = (matOf(m) as THREE.MeshToonMaterial).clone(), eye = /^Fish(Eye|Pupil)/.test(mat.name)
    addCharring(mat, eye ? EYE_LOOKS : (looks as unknown as Looks), eye ? newBites() : bites)
    parts.push({ geo, mat, on })
    const ink = eye ? undefined : inkOf(p, m)
    if (ink instanceof THREE.ShaderMaterial) {
      const line = ink.clone()
      Object.assign(line.uniforms, bites)
      parts.push({ geo, mat: line, on })
    }
  }
  if (parts.length) FISH_HEADS.set(p.id, parts)
}
/** the triangles of a food's shape that reach to this side of where it was broken off (`cut`; a little past it, its edge being ragged): its own points, a list of its own */
function endOf(orig: THREE.BufferGeometry, cut: Cut) {
  const pos = orig.attributes.position as THREE.BufferAttribute, near = (i: number) => V.fromBufferAttribute(pos, i).sub(cut.at).dot(cut.a!) > cut.r * 0.6
  return some(orig, (a, b, c) => near(a) || near(b) || near(c))
}
/** (item 2024) and a lobster's, but for its meat; a few scraps scraped at in it (`left`), so where it was made is told as it is again */
function shellOf(orig: THREE.BufferGeometry) {
  const still = staysStill(orig), geo = some(orig, (a, b, c) => still(a) && still(b) && still(c))
  geo?.setAttribute('aRest', orig.attributes.position)
  return geo
}
function some(orig: THREE.BufferGeometry, keeps: (a: number, b: number, c: number) => boolean): THREE.BufferGeometry | null {
  const pos = orig.attributes.position, idx = orig.index, at: number[] = []
  for (let i = 0; i + 2 < (idx ? idx.count : pos.count); i += 3) {
    const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2
    if (keeps(a, b, c)) at.push(a, b, c)
  }
  if (!at.length) return null
  const geo = new THREE.BufferGeometry()
  for (const [k, a] of Object.entries(orig.attributes)) geo.setAttribute(k, a)
  geo.setIndex(at)
  return geo
}
/**
 * The bones of what a customer's finished, as they lie on their plate `on` (in its frame): the plate's own from when it's done with (guestbar/plates' LaidBones), each where it lay
 * and as big, `from` taken away in the same frame. (With its own set laid out by kind there were two of them, not quite over each other, all the while they sat wiping their mouth; then
 * the upper ribs went under the leaf as they left.)
 */
export type Laid = { fish: string; at: [number, number, number]; yaw: number; size: number; from: THREE.Object3D }
export function laidOn(id: number, on: THREE.Object3D | undefined): readonly Laid[] | undefined {
  const all = BONES.get(id)?.filter((g) => g.parent && g.children[1]?.visible)
  if (!on || !all?.length) return undefined
  on.updateWorldMatrix(true, false)
  const inv = on.matrixWorld.clone().invert(), m = new THREE.Matrix4(), at = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3()
  return all.map((g) => {
    g.updateWorldMatrix(true, false)
    m.multiplyMatrices(inv, g.matrixWorld).decompose(at, q, s)
    V.set(1, 0, 0).applyQuaternion(q)
    return { fish: g.userData.fish as string, at: at.toArray(), yaw: Math.atan2(-V.z, V.x), size: s.x, from: g }
  })
}
/** they've gone: what's left of a fish they didn't finish goes with it */
export function clearBones(id: number) {
  const all = BONES.get(id)
  if (!all) return
  for (const g of all) g.removeFromParent()
  BONES.delete(id)
}

// ---- a chunk's own shape, out of the model's

type Chunk = { geo: THREE.BufferGeometry; box: THREE.Box3 }
const CHUNKS = new WeakMap<THREE.BufferGeometry, Chunk[]>()
/** the `n` chunks a food's in (plateLay's labels), each its own triangles of the model's very points: made once a kind */
function chunksOf(orig: THREE.BufferGeometry, labels: Uint8Array, n: number): Chunk[] {
  let all = CHUNKS.get(orig)
  if (all) return all
  const pos = orig.attributes.position, idx = orig.index, tris: number[][] = Array.from({ length: n }, () => [])
  for (let i = 0; i + 2 < (idx ? idx.count : pos.count); i += 3) {
    const a = idx ? idx.getX(i) : i
    tris[labels[a]].push(a, idx ? idx.getX(i + 1) : i + 1, idx ? idx.getX(i + 2) : i + 2)
  }
  all = tris.map((t) => {
    const geo = new THREE.BufferGeometry(), box = new THREE.Box3()
    for (const [k, a] of Object.entries(orig.attributes)) geo.setAttribute(k, a)
    geo.setIndex(t)
    for (const i of t) box.expandByPoint(V.fromBufferAttribute(pos as THREE.BufferAttribute, i))
    return { geo, box }
  })
  CHUNKS.set(orig, all)
  return all
}

// ---- what's all in one piece, taken apart

/** one mouthful out of it: the hollow it leaves (a ball; `a`, the way in: everything beyond it gone too, off an end) */
type Cut = { at: THREE.Vector3; r: number; a: THREE.Vector3 | null }
/** all of them, the last (what's left then) having none; where on its skin each is picked at, and what's in the tips of it; and how what's left on the plate of it once the last is had
 * is cut (a fish's head; a lobster's shell). (item 2024) `so`, what's gone after each mouthful and where, if that isn't each one's hollow on top of those before it */
type Whole = { box: THREE.Box3; cuts: Cut[]; tops: THREE.Vector3[]; lumps: THREE.BufferGeometry[]; left: Cut[]; so?: { box: THREE.Box3; cuts: Cut[] }[] }
const WHOLES = new WeakMap<THREE.BufferGeometry, Map<string, Whole>>()
const FISH = new Set(['Aji', 'ExtraFish', 'Hokke', 'Mackerel', 'Nodoguro', 'Saury', 'Kinki'])
/** (item 2024) what leaves bones, a fish or the two ayu on their skewers; and what leaves its shell, empty, only as the last of it goes */
const BONY = new Set([...FISH, 'OdoriAyu']), SHELLS = SHELLED

/** the skin of a food where a straight line down through it (`x`, `z` across `u` and `v` from its middle) meets it from above, and from below */
const RAY = new THREE.Raycaster(), PROBE = new THREE.Mesh(NONE, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))
PROBE.raycast = THREE.Mesh.prototype.raycast
const HITS: THREE.Intersection[] = []
type Skin = { p: THREE.Vector3; low: THREE.Vector3; uv: THREE.Vector2; raw: [number, number, number] }
function skinAt(geo: THREE.BufferGeometry, from: THREE.Vector3, up: THREE.Vector3): Skin | null {
  PROBE.geometry = geo
  RAY.set(V.copy(from).addScaledVector(up, 2), W.copy(up).negate())
  HITS.length = 0
  PROBE.raycast(RAY, HITS)
  if (!HITS.length) return null
  HITS.sort((a, b) => a.distance - b.distance)
  const top = HITS[0], raw = geo.attributes.aRaw, f = top.face!
  return { p: top.point.clone(), low: HITS[HITS.length - 1].point.clone(), uv: top.uv?.clone() ?? new THREE.Vector2(), raw: raw ? [raw.getX(f.a), raw.getY(f.a), raw.getZ(f.a)] : [0, 0, 0] }
}

/** how a food in one piece comes apart in `cuts` mouthfuls, `up` the way it's looked down on on its plate (its own frame): where each but the last comes off
 * (the last is all that's left), and where each one's picked at, and its lump, up in the tips */
function wholeOf(id: string, geo: THREE.BufferGeometry, up: THREE.Vector3, cuts: number): Whole {
  let kinds = WHOLES.get(geo)
  if (!kinds) WHOLES.set(geo, (kinds = new Map()))
  const key = `${Math.round(up.x)}${Math.round(up.y)}${Math.round(up.z)}:${cuts}`
  let w = kinds.get(key)
  if (w) return w
  if (!geo.boundingBox) geo.computeBoundingBox()
  const box = geo.boundingBox!.clone(), mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3())
  // (along it, X, and across it as it lies, Z)
  const X = new THREE.Vector3(1, 0, 0), Z = Math.abs(up.y) > 0.5 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0)
  const lx = size.x, lz = Math.abs(size.dot(Z)), high = Math.abs(size.dot(V.set(Math.abs(up.x), Math.abs(up.y), Math.abs(up.z))))
  const on = (x: number, z: number) => new THREE.Vector3().copy(mid).addScaledVector(X, x).addScaledVector(Z, z)
  const pos = geo.attributes.position as THREE.BufferAttribute
  /** how far it goes either way across, by where along it */
  const across = (x: number, reach: number): [number, number] => {
    let a = 9, b = -9
    for (let i = 0; i < pos.count; i++) { V.fromBufferAttribute(pos, i).sub(mid); if (Math.abs(V.dot(X) - x) > reach) continue; const q = V.dot(Z); a = Math.min(a, q); b = Math.max(b, q) }
    return a < b ? [a, b] : [-lz / 2, lz / 2]
  }
  const out: Cut[] = [], tops: THREE.Vector3[] = []
  /** its skin over (x, z), from above: a little nearer its middle if there's nothing of it there */
  const skin = (x: number, z: number) => { for (let k = 1; k > 0.1; k -= 0.2) { const s = skinAt(geo, on(x * k, z * k), up); if (s) return s } return null }
  const topAt = (x: number, z: number) => skin(x, z)?.p ?? on(x, z).addScaledVector(up, high / 2)
  /** a flake out of the top of it at (x, z), `deep` of the way through it there, `half` as wide */
  const hollow = (x: number, z: number, deep: number, half: number) => {
    const s = skin(x, z), top = s ? s.p : on(x, z).addScaledVector(up, high / 2), d = Math.max(0.02, (s ? s.p.distanceTo(s.low) : high) * deep)
    // (the ball through its rim and its floor; the ragged edge takes a tenth off it)
    const r = Math.max(((half * half + d * d) / (2 * d)) * 1.08, half * 0.9)
    out.push({ at: top.clone().addScaledVector(up, r / 1.08 - d), r, a: null }); tops.push(top)
  }
  /** all of it past `x` along it (its middle there at `z`), broken off a little aslant (`turn`), what's there picked at `from` further on */
  const offPast = (x: number, turn: number, r = 0.2, z = 0): Cut => {
    const a = new THREE.Vector3().copy(X).multiplyScalar(-Math.cos(turn)).addScaledVector(Z, Math.sin(turn))
    return { at: on(x, z).addScaledVector(a, -r * 0.9), r, a }
  }
  const past = (x: number, turn: number, from: number) => { out.push(offPast(x, turn)); tops.push(topAt(x + from, 0)) }
  const h = lx / 2, n = cuts - 1
  let left: Cut[] = [], so: Whole['so']
  if (FISH.has(id)) {
    // (three flakes off the fillet uppermost, from behind the head on; then the tail's half off its bones, and the belly's, the head left to last)
    for (const x of [-0.18, -0.03, 0.12]) { const [p, q] = across(x * lx, 0.03); hollow(x * lx, (p + q) / 2, 0.55, Math.min(0.37 * (q - p), 0.1) + 0.012) }
    past(0.03 * lx, 0.12, 0.1 * lx)
    past(-0.27 * lx, -0.1, 0.14 * lx)
    tops.push(topAt(-0.36 * lx, 0))
    left = [out[out.length - 1]]
  } else if (id === 'OdoriAyu') {
    // (item 2024: three flakes off the one nearer them, then three off the other, along each from behind its head (blender/foodhouse.py's places); the last their tails, their heads and bones
    // left: broken off aslant, the far one lying half a head further on)
    for (const [x, z, half] of [[-0.165, 0.066, 0.078], [-0.06, 0.09, 0.074], [0.04, 0.128, 0.056], [0, -0.135, 0.078], [0.105, -0.108, 0.074], [0.2, -0.073, 0.056]]) hollow(x - mid.x, z - mid.dot(Z), 0.6, half)
    tops.push(topAt(0.17 - mid.x, 0.095 - mid.dot(Z)))
    left = [offPast(-0.17, -0.695)]
  } else if (id === 'ToroIwashi') {
    // (and the opened sardines, their bones out already: three flakes off the one lying uppermost, three off the other, down each from its shoulders; the last what's left of them, their tails)
    for (const [x, z, half] of [[0, -0.043, 0.072], [0.1, -0.032, 0.072], [0.195, -0.017, 0.06], [-0.315, 0, 0.072], [-0.215, 0.012, 0.072], [-0.12, 0.027, 0.06]]) hollow(x - mid.x, z - mid.dot(Z), 0.8, half)
    tops.push(topAt(0.29 - mid.x, 0.02 - mid.dot(Z)))
  } else if (id === 'IseEbi') {
    // (item 2024: the lobster's tail meat out of its shell, three mouthfuls from each half, from its fan's end up; the last its miso out of its head. What's left of the meat is broken off
    // straight across, a third of it at a time: hollows in it one by one left thorns of it standing between them along its back)
    for (const sd of [1, -1]) for (const [x, z, half] of [[0.216, 0.051, 0.056], [0.119, 0.06, 0.063], [0.022, 0.067, 0.067]]) hollow(x - mid.x, sd * z - mid.dot(Z), 0.6, half)
    tops.push(topAt(-0.184 - mid.x, 0.081 - mid.dot(Z)))
    left = [...out]
    const whole = box.clone().expandByScalar(0.06), near = whole.clone(), at = [0.152, 0.05, -0.2]
    near.min.addScaledVector(Z, -near.min.dot(Z))
    // (the half nearer them, by itself; then all of that gone, to the plane between the two (a ball as good as none), and the other)
    const gone: Cut = { at: on(0, -mid.dot(Z)), r: 0.004, a: Z.clone().negate() }
    const broken = (x: number, turn: number, sd: number) => offPast(x - mid.x, turn, 0.2, sd * 0.055 - mid.dot(Z))
    so = [...at.map((x, i) => ({ box: near, cuts: [broken(x, i ? -0.14 : 0.18, 1)] })), ...at.map((x, i) => ({ box: whole, cuts: [gone, broken(x, i ? 0.16 : -0.12, -1)] }))]
  } else if (id === 'NetMochi') {
    // (one rice cake, the half of it nearer them and the rest, then the other)
    const half = (sd: number) => { out.push({ at: on(sd * h * 0.56, lz * 0.42), r: 0.07, a: null }); tops.push(topAt(sd * h * 0.52, lz * 0.26)) }
    half(-1)
    out.push({ at: on(-0.19, 0), r: 0.2, a: X.clone() }); tops.push(topAt(-h * 0.52, -lz * 0.26))
    half(1)
    tops.push(topAt(h * 0.52, -lz * 0.26))
  } else {
    // (off its end, a mouthful after a mouthful, each a little aslant the other way from the last: a squid from its point, its legs last)
    const step = (id === 'Squid' ? 0.64 : 1) * lx / cuts
    for (let i = 0; i < n; i++) past(h - step * (i + 1), (i % 2 ? -1 : 1) * 0.2, step * 0.5)
    tops.push(topAt((-h + (h - step * n)) / 2, 0))
  }
  w = { box: box.clone().expandByScalar(0.06), cuts: out, left, so, tops, lumps: tops.map((c, i) => lumpAt(geo, c, up, i)) }
  kinds.set(key, w)
  return w
}

const LUMP_R = 0.056, LUMP_H = 0.05
/** a mouthful broken off at `top`: the skin that was on it there, its flesh under it, ragged (a point with a raw tint below nought is flesh: foodLook's CUT).
 * About its own middle; some ninety triangles */
function lumpAt(geo: THREE.BufferGeometry, top: THREE.Vector3, up: THREE.Vector3, seed: number): THREE.BufferGeometry {
  const u = new THREE.Vector3(Math.abs(up.x) > 0.5 ? 0 : 1, Math.abs(up.x) > 0.5 ? 1 : 0, 0), v = new THREE.Vector3().crossVectors(up, u).normalize()
  const N = 5, pos: number[] = [], uv: number[] = [], raw: number[] = [], tris: number[] = []
  const rough = (a: number, b: number) => { const s = Math.sin(a * 12.9 + b * 78.2 + seed * 37.7) * 43758.5; return s - Math.floor(s) - 0.5 }
  const skin: Skin[] = [], base = top.clone().addScaledVector(up, -LUMP_H * 0.45)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const s = (i / (N - 1)) * 2 - 1, t = (j / (N - 1)) * 2 - 1, edge = Math.max(Math.abs(s), Math.abs(t)) > 0.99
    const r = LUMP_R * (edge ? 1 + 0.42 * rough(i, j) : 1)
    let got: Skin | null = null
    const x = s * Math.sqrt(1 - (t * t) / 2) * r, y = t * Math.sqrt(1 - (s * s) / 2) * r * 0.86
    for (let k = 1; !got && k > 0.1; k -= 0.18) got = skinAt(geo, W2.copy(top).addScaledVector(u, x * k).addScaledVector(v, y * k), up)
    got ??= { p: top.clone(), low: top.clone(), uv: new THREE.Vector2(), raw: [0, 0, 0] }
    // (no further down over its edge than it's thick: its skin, not the plate's side of it)
    const drop = V.copy(got.p).sub(top).dot(up)
    if (drop < -LUMP_H * 0.6) got.p.addScaledVector(up, -LUMP_H * 0.6 - drop)
    skin.push(got)
  }
  const put = (p: THREE.Vector3, k: Skin, flesh: boolean) => { pos.push(p.x - base.x, p.y - base.y, p.z - base.z); uv.push(k.uv.x, k.uv.y); if (flesh) raw.push(-1, -1, -1); else raw.push(...k.raw); return pos.length / 3 - 1 }
  const quads = (at: number[], flip: boolean) => {
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
      const a = at[j * N + i], b = at[j * N + i + 1], c = at[(j + 1) * N + i + 1], d = at[(j + 1) * N + i]
      if (flip) tris.push(a, c, b, a, d, c); else tris.push(a, b, c, a, c, d)
    }
  }
  const upper = skin.map((k) => put(k.p, k, false))
  const P = new THREE.Vector3(), under = skin.map((k, q) => {
    const i = q % N, j = Math.floor(q / N), s = (i / (N - 1)) * 2 - 1, t = (j / (N - 1)) * 2 - 1, e = Math.max(Math.abs(s), Math.abs(t))
    P.copy(k.p).sub(top)
    const h = P.dot(up)
    P.addScaledVector(up, -h).multiplyScalar(0.8 + 0.16 * rough(i + 3, j + 5)).add(top).addScaledVector(up, h * 0.5 - LUMP_H * (1 - 0.42 * e * e) * (1 + 0.5 * rough(j + 2, i + 7)))
    return put(P, k, true)
  })
  quads(upper, false)
  quads(under, true)
  // (its broken side, all round: its own points at the skin's edge, flesh)
  const ring: number[] = []
  for (let i = 0; i < N; i++) ring.push(i)
  for (let j = 1; j < N; j++) ring.push(j * N + N - 1)
  for (let i = N - 2; i >= 0; i--) ring.push((N - 1) * N + i)
  for (let j = N - 2; j >= 1; j--) ring.push(j * N)
  const lip = ring.map((q) => put(skin[q].p, skin[q], true))
  for (let q = 0; q < ring.length; q++) {
    const q1 = (q + 1) % ring.length
    tris.push(lip[q], under[ring[q]], under[ring[q1]], lip[q], under[ring[q1]], lip[q1])
  }
  const g = new THREE.BufferGeometry(), P3 = new THREE.Float32BufferAttribute(pos, 3)
  g.setAttribute('position', P3)
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('aRaw', new THREE.Float32BufferAttribute(raw, 3))
  // (its place in the piece told ten off: the hollows in the piece (Bites' uBiteIn, the piece's own box) aren't in it)
  g.setAttribute('aRest', new THREE.Float32BufferAttribute(pos.map((x) => x + 10), 3))
  g.setIndex(tris)
  g.computeVertexNormals()
  // (wound the way its skin looks up, whichever way `u` and `v` turn)
  const nm = g.attributes.normal
  if (V.fromBufferAttribute(nm as THREE.BufferAttribute, upper[12]).dot(up) < 0) {
    for (let i = 0; i < tris.length; i += 3) { const a = tris[i + 1]; tris[i + 1] = tris[i + 2]; tris[i + 2] = a }
    g.setIndex(tris)
    g.computeVertexNormals()
  }
  return g
}

// ---- its bites

/** the box bitten into, for the shader: its sides at 1 */
export function within(b: Bites, box: THREE.Box3) {
  box.getCenter(V); box.getSize(W).multiplyScalar(0.5)
  b.uBiteIn.value.makeScale(1 / W.x, 1 / W.y, 1 / W.z).multiply(M1.makeTranslation(-V.x, -V.y, -V.z))
}
/** the first bite of a piece drawn from both its sides from then on, its inside behind it (warmCharring has both programs ready) */
function openUp(p: Piece) {
  for (const { mat, foil } of p.mats) if (!foil && mat.side !== THREE.DoubleSide) { mat.side = THREE.DoubleSide; mat.needsUpdate = true }
}
/** its `i`th ball: at `at`, `r` big, the teeth in along `a` (`n` to a radian of it; 0: broken off), the upper row on `up`'s side; `off`: all beyond it gone too */
function ball(b: Bites, i: number, at: THREE.Vector3, r: number, a: THREE.Vector3 | null, n: number, up: THREE.Vector3 | null, off: boolean) {
  b.uBites.value[i].set(at.x, at.y, at.z, r)
  b.uBiteTo.value[i].set(a?.x ?? 0, a?.y ?? 0, a?.z ?? 0, n)
  b.uBiteUp.value[i].set(up?.x ?? 0, up?.y ?? 0, up?.z ?? 0, off ? 1 : 0)
}

// ---- in the tips

const V = new THREE.Vector3(), W = new THREE.Vector3(), W2 = new THREE.Vector3(), S = new THREE.Vector3()
const M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = new THREE.Vector3()
const AX = new THREE.Vector3(), AY = new THREE.Vector3(), AZ = new THREE.Vector3(), BOX = new THREE.Box3(), UPL = new THREE.Vector3(), AT = new THREE.Vector3(), IN = new THREE.Vector3()

/** a piece's food, its material and its line's */
const foodOf = (p: Piece) => p.food[0]
const matOf = (m: THREE.Mesh) => m.material as THREE.Material
const inkOf = (p: Piece, m: THREE.Mesh) => (p.ink && p.inkOf?.includes(m) ? p.ink.material : (m.children.find((c) => c instanceof THREE.Mesh && c.name.endsWith('_outline')) as THREE.Mesh | undefined)?.material) as THREE.Material | undefined

/** the way it's looked down on on its plate, in its own frame, squared to it */
function upIn(m: THREE.Mesh) {
  m.getWorldQuaternion(Q).invert()
  UPL.set(0, 1, 0).applyQuaternion(Q)
  const x = Math.abs(UPL.x), y = Math.abs(UPL.y), z = Math.abs(UPL.z)
  return x > y && x > z ? UPL.set(Math.sign(UPL.x), 0, 0) : y >= z ? UPL.set(0, Math.sign(UPL.y), 0) : UPL.set(0, 0, Math.sign(UPL.z))
}

/** hang `b` on their chopsticks (or their hand, `on`) drawn as `geo` of the piece's food `m`, `s` its size there */
function hang(h: Held, b: Bit, p: Piece, m: THREE.Mesh, geo: THREE.BufferGeometry) {
  b.food.geometry = geo
  b.food.material = matOf(m)
  const ink = inkOf(p, m)
  b.ink.geometry = geo
  if (ink) b.ink.material = ink
  b.ink.visible = !!ink
  b.hold.scale.setScalar(h.s)
  b.hold.visible = true
}
/** where something with its middle at `mid` (its own frame) is as `from` (its frame to the world's) has it, from `on`: into `c`, `q`; its size there against `on`'s, given back */
function lies(on: THREE.Object3D, from: THREE.Matrix4, mid: THREE.Vector3, c: THREE.Vector3, q: THREE.Quaternion) {
  M3.copy(on.matrixWorld).invert().multiply(from)
  M3.decompose(P, q, S)
  c.copy(mid).applyMatrix4(M3)
  return S.x
}
/** put `b` `e` of the way from where it lay to where it's held: about `mid`, the middle of all that's held, `at` its own middle (both its own frame) */
function carry(h: Held, b: Bit, e: number) {
  Q.copy(b.q0).slerp(h.q1, e)
  V.copy(b.at).sub(h.mid).multiplyScalar(h.s).applyQuaternion(h.q1).add(h.at1)
  V.lerp(b.c0, 1 - e)
  b.hold.quaternion.copy(Q)
  b.hold.position.copy(V).sub(W.copy(b.at).multiplyScalar(h.s).applyQuaternion(Q))
}

/** the ways it could be held (`l` its long way to the mouth, `t` its thin way between the sticks: their own frame's y and x), the one nearest how it lies: `h.q1`, and which way
 * round (`l`, `t` turned the same) */
function turnFor(h: Held, l: THREE.Vector3, t: THREE.Vector3, q0: THREE.Quaternion, first = false) {
  let best = -1, sl = 1, st = 1
  for (const a of [1, -1]) for (const b of [1, -1]) {
    if (first && a < 0) continue
    AX.copy(t).multiplyScalar(b); AY.copy(l).multiplyScalar(a); AZ.crossVectors(AX, AY)
    // (from its frame to theirs: the rows of it)
    Q2.setFromRotationMatrix(M1.makeBasis(AX, AY, AZ).transpose())
    const near = Math.abs(Q2.dot(q0))
    if (near > best) { best = near; sl = a; st = b; h.q1.copy(Q2) }
  }
  l.multiplyScalar(sl); t.multiplyScalar(st)
}
const unit = (i: number, out: THREE.Vector3) => out.set(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0)
const L = new THREE.Vector3(), T = new THREE.Vector3()
/** what has an end that goes in first, in its own frame: the way there (`l`), the way it's thinnest, and how long it is along the first. A prawn on its skewer
 * curls round on itself: its head and its back's front half, its tail's fan left for last */
const ENDS: Record<string, { l: THREE.Vector3; t: THREE.Vector3; long: number }> = { ShrimpSkewer: { l: new THREE.Vector3(-0.944, 0.33, 0), t: new THREE.Vector3(0, 0, 1), long: 0.25 } }

/** how a portion's to be eaten, as it's begun: how many pieces it lies in, or (one) in how many mouthfuls; out of the hand */
export function beginMeal(p: Piece, m: Meal): boolean {
  // (not till it's settled on its plate, and nothing off the fire under way)
  if (m.piece !== '' || m.of === 'grill' || laySettles(p) || !p.mats.length) return false
  openUp(p)
  const lay = laidOut(p)
  beginPiece(m, p.key, lay ? lay.chunks.length : 1, p.eat, !lay && HANDY.has(p.id), cutsOf(p.id))
  if (p.stopAt !== undefined) p.stopAt = stopsAt(m, p.stopAt)
  return true
}

/**
 * A frame of the portion `p` before customer `id`, their meal `m` at it: what's left of it on the plate, what's in their tips, its bites; and where the next
 * mouthful's to be picked up from, told their figure (scene/people/tips). `eat` of it gone given back (0..1); 1 as the last of it's had
 */
export function eatPiece(p: Piece, id: number, m: Meal): number {
  // (item 1990: something amiss with how it lies there: had all at once, and on with whatever's next (a skewer marked in more chunks than it lay in: they'd sat before it all night, and the shop with them))
  try { return mouthfuls(p, id, m) } catch (e) { amiss(e); dropMorsel(id); lift(p, false); endPiece(m); return 1 }
}
const amiss = nowAndThen()
function mouthfuls(p: Piece, id: number, m: Meal): number {
  const t = tipsOf(m), tips = TIPS.get(id), food = foodOf(p), lay = laidOut(p)
  if (pieceDone(m)) { lift(p, false); dropMorsel(id); endPiece(m); return 1 }
  const h = heldOf(id)
  h.p = p; h.seen = true
  if (food) {
    if (m.chunks > 1 && lay) chunky(p, id, m, food, lay, tips)
    else if (m.inHand) handy(p, id, m, food, tips)
    else flaky(p, id, m, food, tips)
  }
  return Math.min(0.9999, Math.max(0.0001, t.gone / m.chunks))
}
/** put down with some of it left, or taken away: nothing of it in their tips, what's left lying on its plate */
export function putDown(p: Piece, id: number, m: Meal) {
  m.held = false
  m.of = m.of === 'grill' ? null : m.of
  const at = pieceEaten(m)
  m.k = 0
  eatPiece(p, id, m)
  endPiece(m)
  dropMorsel(id)
  lift(p, false)
  return at
}

/** what lies in chunks: those had, and in the tips, off the plate */
function chunky(p: Piece, id: number, m: Meal, food: THREE.Mesh, lay: NonNullable<ReturnType<typeof laidOut>>, tips: Tips | undefined) {
  const t = tipsOf(m), n = m.chunks, up = t.to > t.from, orig = lay.parts[0].orig, all = chunksOf(orig, lay.labels[0], n)
  leaveLaid(p, n - (up ? t.to : Math.floor(t.gone + 1e-6)))
  // (the next mouthful's own, up in the tips or still on the plate: the one begun already first)
  const from = up ? t.from : Math.floor(t.gone + 1e-6), nth = Math.min(n - 1, from), first = n - 1 - nth
  const part = t.gone - from, h = heldOf(id)
  if (up && tips && tips.chop.scale.x > 0.5) {
    const key = `${p.key}:${from}-${t.to}`
    if (h.as !== key) {
      // (closed on it: from where it lies, over into the tips)
      h.as = key; h.shares = -1
      if (h.root.parent !== tips.chop) tips.chop.add(h.root)
      tips.chop.updateWorldMatrix(true, false); food.updateWorldMatrix(true, false)
      BOX.makeEmpty()
      for (let e = t.from; e < t.to && e - t.from < h.bits.length; e++) BOX.union(all[n - 1 - e].box)
      BOX.getCenter(h.mid)
      BOX.getSize(S)
      // (long ways to the mouth, the thinnest of the rest between the sticks; two at once side by side)
      const one = all[first].box.getSize(W), lx = one.x >= one.y && one.x >= one.z ? 0 : one.y >= one.z ? 1 : 2, tx = [0, 1, 2].filter((i) => i !== lx).sort((a, b) => S.getComponent(a) - S.getComponent(b))[0]
      const end = ENDS[p.id], longs = end?.long ?? S.getComponent(lx), wide = S.getComponent(tx)
      if (end) { L.copy(end.l); T.copy(end.t) } else { unit(lx, L); unit(tx, T) }
      for (let e = t.from, j = 0; e < t.to && j < h.bits.length; e++, j++) {
        const c = n - 1 - e, b = h.bits[j]
        all[c].box.getCenter(b.at)
        M2.multiplyMatrices(food.matrixWorld, lay.chunks[c].move)
        h.s = lies(tips.chop, M2, b.at, b.c0, b.q0)
      }
      turnFor(h, L, T, h.bits[0].q0, !!end)
      h.l.copy(L); h.t.copy(T)
      const over = Math.min(GRASP, longs * 0.46)
      h.at1.set(0, TIP_Y - over * h.s + (longs / 2) * h.s, 0)
      h.long = longs * h.s
      tips.wide = wide * h.s
      for (let j = 0; j < h.bits.length; j++) if (j < t.to - t.from) hang(h, h.bits[j], p, food, all[n - 1 - (t.from + j)].geo); else h.bits[j].hold.visible = false
      p.bites.uBiteCount.value = 0
      if (part > 1e-6) h.shares = -2
    }
    const share = (t.gone - t.from) / (t.to - t.from), e = m.of === 'grill' && t.gone - t.from < 1e-6 ? ss(m.k, PICK_K, PICK_K + INTO) : 1
    for (const b of h.bits) if (b.hold.visible) carry(h, b, e)
    // (the teeth: through the middle of it first, then the rest in after)
    if (share !== h.shares) {
      h.shares = share
      if (share > 1e-6 && share < 1 - 1e-6) { L.copy(h.l); T.copy(h.t); boxIn(all, n, t.from, t.to); bitten(p.bites, share) }
      else p.bites.uBiteCount.value = 0
    }
    if (share > 1 - 1e-6) for (const b of h.bits) b.hold.visible = false
    tips.past = share > 1e-6 ? Math.max(-0.012, h.at1.y - TIP_Y - 0.4 * h.long) : h.at1.y - TIP_Y
    // (pulled off as they bite through it: a tug, and let go)
    const tug = m.of === 'grill' && m.k > TEETH_K && m.k < TEETH_K + 0.09 ? Math.sin(((m.k - TEETH_K) / 0.09) * Math.PI) : 0
    h.root.rotation.x = 0.22 * tug
  } else {
    if (h.as) dropMorsel(id)
    // (one bitten and put back, on the plate: its bite on it there)
    const s = part > 1e-6 && !up ? part : 0
    if (s !== h.shares) {
      h.shares = s
      if (s > 0) {
        const c = all[first].box.getSize(W), lx = c.x >= c.y && c.x >= c.z ? 0 : c.y >= c.z ? 1 : 2, tx = [0, 1, 2].filter((i) => i !== lx).sort((a, b) => c.getComponent(a) - c.getComponent(b))[0]
        // (the end it was bitten at)
        if (h.l.lengthSq() > 0) { L.copy(h.l); T.copy(h.t) } else { unit(lx, L); unit(tx, T) }
        boxIn(all, n, nth, nth + 1)
        bitten(p.bites, s)
        const mv = lay.chunks[first].move, bb = p.bites
        V.set(bb.uBites.value[0].x, bb.uBites.value[0].y, bb.uBites.value[0].z).applyMatrix4(mv)
        bb.uBites.value[0].set(V.x, V.y, V.z, bb.uBites.value[0].w)
        for (const w of [bb.uBiteTo.value[0], bb.uBiteUp.value[0]]) { V.set(w.x, w.y, w.z).transformDirection(mv); w.set(V.x, V.y, V.z, w.w) }
      } else p.bites.uBiteCount.value = 0
    }
  }
  // (where the tips go for the next: its middle, as it lies; and how wide they come down round it)
  if (tips && !up) {
    all[first].box.getCenter(V).applyMatrix4(lay.chunks[first].move)
    food.localToWorld(tips.food.copy(V))
    tips.ok = true
    const c = all[first].box.getSize(W), thin = Math.min(Math.max(Math.min(c.x, c.y), Math.min(c.x, c.z)), Math.max(Math.min(c.x, c.y), Math.min(c.y, c.z)), Math.max(Math.min(c.x, c.z), Math.min(c.y, c.z)))
    tips.wide = m.of === 'grill' ? Math.min(c.x, c.y, c.z, thin) * against(food, tips.hand) : 0
  }
}
/** how big something's drawn against another */
const against = (a: THREE.Object3D, b: THREE.Object3D) => S.setFromMatrixScale(a.matrixWorld).x / (S.setFromMatrixScale(b.matrixWorld).x || 1)
function boxIn(all: Chunk[], n: number, from: number, to: number) {
  BOX.makeEmpty()
  for (let e = from; e < to; e++) BOX.union(all[n - 1 - e].box)
}
/** `share` of what's in BOX bitten clean off its far end (L), the upper row on T's side */
function bitten(b: Bites, share: number) {
  BOX.getCenter(AT); BOX.getSize(S)
  const lx = Math.abs(L.x) > 0.5 ? 0 : Math.abs(L.y) > 0.5 ? 1 : 2, tx = Math.abs(T.x) > 0.5 ? 0 : Math.abs(T.y) > 0.5 ? 1 : 2, wx = 3 - lx - tx
  const r = Math.max(0.085, S.getComponent(wx) * 0.68)
  // (from its far end in: as far as leaves `share` of it gone at its middle)
  AT.addScaledVector(L, S.getComponent(lx) * (0.5 - share) + r * 0.9)
  IN.copy(L).negate()
  within(b, W3.copy(BOX).expandByScalar(0.012))
  ball(b, 0, AT, r, IN, TEETH, T, true)
  b.uBiteCount.value = 1
}
const W3 = new THREE.Box3()

/** what's in one piece: a flake at a time off it */
function flaky(p: Piece, id: number, m: Meal, food: THREE.Mesh, tips: Tips | undefined) {
  const t = tipsOf(m), up = t.to > t.from, whole = wholeOf(p.id, food.geometry, upIn(food), m.cuts), h = heldOf(id)
  // (hollows: one for each mouthful had, and for the one in the tips)
  const off = Math.min(whole.cuts.length, MAX_BITES, m.done + (up ? 1 : 0)), b = p.bites, so = off > 0 ? whole.so?.[off - 1] : undefined, cuts = so?.cuts ?? whole.cuts, n = so ? cuts.length : off
  if (b.uBiteCount.value !== n || h.shares !== off) {
    h.shares = off
    if (off > 0) within(b, so?.box ?? whole.box)
    for (let i = 0; i < n; i++) { const c = cuts[i]; ball(b, i, c.at, c.r, c.a, 0, null, !!c.a) }
    b.uBiteCount.value = n
  }
  const last = m.done >= whole.cuts.length, top = whole.tops[Math.min(m.done, whole.tops.length - 1)]
  // (the last of it: all that was left up off the plate, bones and all but them)
  lift(p, last && up)
  // (a fish's bones: its spine bare once the tail's half is off it, its head with it as the last goes)
  if (BONY.has(p.id) ? off >= SPINE_AT : SHELLS.has(p.id) && last && up) leaveBones(p, id, last && up, whole)
  const eaten = m.of === 'grill' && m.k >= TEETH_K
  if (up && !eaten && tips && tips.chop.scale.x > 0.5) {
    const key = `${p.key}:${m.done}`, bit = h.bits[0]
    if (h.as !== key) {
      h.as = key
      if (h.root.parent !== tips.chop) tips.chop.add(h.root)
      h.root.rotation.x = 0
      tips.chop.updateWorldMatrix(true, false); food.updateWorldMatrix(true, false)
      const lump = whole.lumps[Math.min(m.done, whole.lumps.length - 1)]
      // (its lump's made about its own middle)
      M2.multiplyMatrices(food.matrixWorld, M1.makeTranslation(top.x, top.y, top.z))
      bit.at.set(0, 0, 0); h.mid.set(0, 0, 0)
      h.s = lies(tips.chop, M2, bit.at, bit.c0, bit.q0)
      // (as it came off, over between the tips)
      h.q1.copy(bit.q0)
      h.at1.set(0, TIP_Y - 0.012, 0)
      tips.wide = LUMP_R * 1.5 * h.s
      tips.past = -0.004
      hang(h, bit, p, food, lump)
      h.bits[1].hold.visible = false
    }
    carry(h, bit, ss(m.k, PICK_K, PICK_K + INTO))
  } else if (h.as) { h.as = ''; for (const x of h.bits) x.hold.visible = false }
  if (tips) {
    if (!up) { food.localToWorld(tips.food.copy(top)); tips.wide = m.of === 'grill' ? LUMP_R * 1.5 * against(food, tips.hand) : 0; tips.ok = true }
  }
}

/** a rice ball: up in the hand, bitten there */
const BALL_AT = new THREE.Vector3(0.004, 0.085, 0.012), BALL_Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0.34, 0.94).normalize(), new THREE.Vector3(0, -0.94, 0.34).normalize()))
/** its three bites (its own frame: its top's at -z): the top, one side of it, the other */
const BALL_BITES: readonly { at: [number, number, number]; r: number; a: [number, number, number] }[] = [
  { at: [0.004, 0, -0.142], r: 0.072, a: [0, 0, 1] },
  { at: [0.088, 0, -0.082], r: 0.076, a: [-0.72, 0, 0.7] },
  { at: [-0.082, 0, -0.07], r: 0.08, a: [0.74, 0, 0.67] },
]
const BALL_BOX = new THREE.Box3(new THREE.Vector3(-0.2, -0.2, -0.2), new THREE.Vector3(0.2, 0.2, 0.2))
function handy(p: Piece, id: number, m: Meal, food: THREE.Mesh, tips: Tips | undefined) {
  const h = heldOf(id), up = m.held || (m.of === 'grill' && m.k >= PICK_K), b = p.bites, had = Math.min(BALL_BITES.length, m.done + (m.of === 'grill' && m.k >= TEETH_K ? 1 : 0))
  if (b.uBiteCount.value !== had || h.shares !== had) {
    h.shares = had
    if (had > 0) within(b, BALL_BOX)
    for (let i = 0; i < had; i++) { const c = BALL_BITES[i]; ball(b, i, V.fromArray(c.at), c.r, W.fromArray(c.a).normalize(), TEETH, W2.set(0, 1, 0), false) }
    b.uBiteCount.value = had
  }
  lift(p, up && !!tips)
  const all = m.done + 1 >= m.cuts && m.of === 'grill' && m.k >= TEETH_K
  if (up && tips) {
    const key = `${p.key}:hand`, bit = h.bits[0]
    if (h.as !== key) {
      h.as = key
      if (h.root.parent !== tips.hand) tips.hand.add(h.root)
      h.root.rotation.x = 0
      tips.hand.updateWorldMatrix(true, false); food.updateWorldMatrix(true, false)
      bit.at.set(0, 0, 0); h.mid.set(0, 0, 0)
      h.s = lies(tips.hand, food.matrixWorld, bit.at, bit.c0, bit.q0)
      h.q1.copy(BALL_Q); h.at1.copy(BALL_AT)
      hang(h, bit, p, food, food.geometry)
      h.bits[1].hold.visible = false
    }
    bit.hold.visible = !all
    carry(h, bit, m.held ? 1 : ss(m.k, PICK_K, PICK_K + INTO))
    // (where the next bite comes, from the hand)
    const c = BALL_BITES[Math.min(m.done, BALL_BITES.length - 1)]
    tips.lip.set(c.at[0] + c.a[0] * c.r * 0.5, 0, c.at[2] + c.a[2] * c.r * 0.5).multiplyScalar(h.s).applyQuaternion(BALL_Q).add(BALL_AT)
    tips.wide = 0
  } else if (h.as) { h.as = ''; for (const x of h.bits) x.hold.visible = false }
  if (tips && !up) { food.getWorldPosition(tips.food); tips.wide = 0; tips.ok = true }
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __morsels: HELD })
