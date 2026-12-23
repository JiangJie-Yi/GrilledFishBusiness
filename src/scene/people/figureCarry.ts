import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CARRY, carryLeft, carryTime, keptBack } from '@/game/staff/carryOver'
import { keep } from '@/game/system/hotKeep'
import { blobsAgain } from '@/scene/effects/BlobShadow'
import { whileAway } from '@/scene/kit/away'
import { hookRender } from '@/scene/kit/sceneHook'
import { GAME_SPEED } from '@/scene/kit/speed'

/**
 * (item 1843) One of the shop's people drawn by several figures, one of them shown at a time (their own at their place, the one that walks the floor for
 * them, ...: joinFigures says which are whose). Every way they hold themselves is worked out by each figure for itself, every frame, from nothing: as
 * one took over from another they were cut from one pose to the next. Rather than have each of them told how all the others stood, at each of the dozen
 * places one's put away for another, it's done once here, to what's drawn: the last thing before the scene is, each part of whoever's just changed figure
 * (their bones: body, head, hands, sleeves, what they hold) is put where it was drawn last, from their own feet, and comes from there to where its own
 * figure has it (game/staff/carryOver: how long, how much). Where they stand and how they're turned are the new one's, but for what's over a frame's own
 * walk and turn. Whatever changes them (a job of the floor's, the plates' round, the charcoal's), and whoever's to add another, nothing's to be done there.
 *
 * Three things it has to keep to:
 * - only the matrices they're drawn by are written (matrixWorld), and every one is put back once the scene's drawn: nothing in the game sees it (their
 *   places, their hands' reach, what's clicked), and what hasn't moved isn't worked out again by the next frame (scene/render/hiddenMatrices), so one left as
 *   it was here would stay so;
 * - the scene's drawn more than once a frame (a mirror's picture in the middle of the view's, the door's screen): it goes on only as the game's clock does,
 *   and what a picture within another undid is done again for the rest of the outer one;
 * - it's after the hearth's guard and those who step aside (roasting/hearthGuard: they move people), and the shadows on the floor are laid after it
 *   (blobsAgain).
 */
type Figure = {
  /** what the game moves them by (their place's group, their walker's): where their feet are and which way they face */
  root: () => THREE.Object3D | null
  mesh: THREE.SkinnedMesh; bones: THREE.Object3D[]; nth: Map<THREE.Object3D, number>
  /** the middles of their head and their hands as drawn: whose bone, and where in its frame (a bone's origin isn't in the hand it moves, the owner's) */
  marks: { bone: number; at: THREE.Vector3; hand: boolean }[]
}
type Person = {
  figures: Figure[]; last: Figure | null
  /** frames none of them has been shown */
  gone: number
  /** where their feet were and how they were turned as drawn last, and each bone's world matrix then */
  x: number; y: number; z: number; yaw: number; was: Float64Array
  /** carried over: each part's place, turn and shape from their feet as drawn before they changed (PART numbers each); what of their feet's place and
   * their turn is kept back; how far through it, how long it takes (0: nothing carried) */
  from: Float64Array; dx: number; dy: number; dz: number; dyaw: number; t: number; T: number
}
/** a part's place (3), its turn (4) and its shape (9: what's left of it turned back straight, its size and however it's stretched) */
const PART = 16
/** not one of them shown for this many frames: gone off somewhere, not changing figure (come back, nothing's carried over) */
const GONE = 3
/** a part this small is folded away: scaled to nothing, what they don't hold; the owner's head through his own eyes */
const FOLDED = 1e-3

const PEOPLE: Map<string, Person> = keep(import.meta.hot, 'PEOPLE', new Map())
/** (in development: whom each was drawn by last, how many changes, and what it takes a frame (ms), for the probes) */
const DEV = { drawnBy: new Map<string, THREE.SkinnedMesh>(), changes: 0, frames: 0, ms: 0, worst: 0 }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __figureCarry: DEV })

/** where the middle of what a bone moves is, in its own frame */
function middleOf(mesh: THREE.SkinnedMesh, bone: number) {
  const at = new THREE.Vector3(), p = new THREE.Vector3(), g = mesh.geometry.attributes
  const to = new THREE.Matrix4().multiplyMatrices(mesh.skeleton.boneInverses[bone], mesh.bindMatrix)
  let n = 0
  for (let i = 0; i < g.position.count; i++) if (g.skinIndex.getX(i) === bone && g.skinWeight.getX(i) > 0.5) { at.add(p.fromBufferAttribute(g.position, i).applyMatrix4(to)); n++ }
  return n ? at.divideScalar(n) : at
}

/** one of the figures `who` is drawn by (`fig`, its one skinned mesh in it), moved by `root`; what's returned takes it off again, as it goes */
export function joinFigures(who: string, fig: THREE.Object3D, root: () => THREE.Object3D | null): () => void {
  let mesh: THREE.SkinnedMesh | null = null
  fig.traverse((o) => { if (!mesh && (o as THREE.SkinnedMesh).isSkinnedMesh) mesh = o as THREE.SkinnedMesh })
  if (!mesh) return () => {}
  // (item 1829: the parts only one of them has, put after the rest (rigidSkin's moreParts: what the third cook cuts at the board), are no part of his: they stay with his feet)
  const m = mesh as THREE.SkinnedMesh, bones = m.skeleton.bones.filter((b) => !b.userData.more) as THREE.Object3D[], marks: Figure['marks'] = []
  for (const [name, hand] of [['head', false], ['BossHeadBone', false], ['handL', true], ['handR', true], ['BossHandL', true], ['BossHandR', true]] as const) {
    const bone = bones.findIndex((b) => b.name === name)
    if (bone >= 0) marks.push({ bone, at: middleOf(m, bone), hand })
  }
  // (a bone that stands for two of them (none of theirs its own: the body's again) by the first)
  const nth = new Map<THREE.Object3D, number>()
  bones.forEach((b, i) => { if (!nth.has(b)) nth.set(b, i) })
  const f: Figure = { root, mesh: m, bones, nth, marks }
  let p = PEOPLE.get(who)
  if (!p) PEOPLE.set(who, (p = { figures: [], last: null, gone: 0, x: 0, y: 0, z: 0, yaw: 0, was: new Float64Array(0), from: new Float64Array(0), dx: 0, dy: 0, dz: 0, dyaw: 0, t: 0, T: 0 }))
  const own = p
  own.figures.push(f)
  // (`last` stays, how they were drawn with it: the one put up in its place goes on from that)
  return () => { const i = own.figures.indexOf(f); if (i >= 0) own.figures.splice(i, 1); if (!own.figures.length && PEOPLE.get(who) === own) PEOPLE.delete(who) }
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
/** whether it's drawn: it and everything it's in shown, up to the scene */
function shown(o: THREE.Object3D, scene: THREE.Object3D) {
  for (let q: THREE.Object3D | null = o; q; q = q.parent) { if (q === scene) return true; if (!q.visible) return false }
  return false
}

// ---- what's written, kept to be put back: as many as were ever wanted at once, made once
const NOTHING = new THREE.Object3D()
const WRITTEN: { o: THREE.Object3D; m: THREE.Matrix4 }[] = []
let written = 0
function write(o: THREE.Object3D, m: THREE.Matrix4) {
  const w = WRITTEN[written] ?? (WRITTEN[written] = { o, m: new THREE.Matrix4() })
  written++
  w.o = o
  w.m.copy(o.matrixWorld)
  o.matrixWorld.copy(m)
}
function putBack() {
  for (let i = written - 1; i >= 0; i--) { const w = WRITTEN[i]; w.o.matrixWorld.copy(w.m); w.o = NOTHING }
  written = 0
}

// (scratch: nothing's made as it goes)
const FEET = new THREE.Matrix4(), FEET_INV = new THREE.Matrix4(), DRAWN = new THREE.Matrix4(), SHIFT = new THREE.Matrix4(), M = new THREE.Matrix4(), TURN = new THREE.Matrix4(), WAS = new THREE.Matrix4()
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Q_WAS = new THREE.Quaternion(), HERE = new THREE.Vector3(), THERE = new THREE.Vector3()

/** a part's place and turn out of its matrix `m` into P and Q, its shape left in `m`. (A bone within one squashed and turned another way is sheared, not only
 * sized: as its shape's kept whole, the three put together again are just what `m` was) */
function apartOf(m: THREE.Matrix4) {
  m.decompose(P, Q, S)
  m.setPosition(0, 0, 0).premultiply(TURN.makeRotationFromQuaternion(Q_WAS.copy(Q.normalize()).invert()))
}

/** `m`, a part from its own feet, brought `k` of the way back to how it was drawn before they changed figure (`from`, its numbers from `j` on): its place,
 * its turn the short way round, its shape */
function partBack(m: THREE.Matrix4, from: Float64Array, j: number, k: number) {
  apartOf(m)
  const e = m.elements
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) { const i = c * 4 + r; e[i] += (from[j + 7 + c * 3 + r] - e[i]) * k }
  Q_WAS.set(from[j + 3], from[j + 4], from[j + 5], from[j + 6])
  m.premultiply(TURN.makeRotationFromQuaternion(Q.slerp(Q_WAS, k)))
    .setPosition(P.x + (from[j] - P.x) * k, P.y + (from[j + 1] - P.y) * k, P.z + (from[j + 2] - P.z) * k)
}
/** whether a part's folded away: as it was drawn before (its shape's numbers, from `j` on), or in its own figure now */
const foldedThen = (from: Float64Array, j: number) => Math.hypot(from[j], from[j + 1], from[j + 2]) < FOLDED
const foldedNow = (m: THREE.Matrix4) => Math.hypot(m.elements[0], m.elements[1], m.elements[2]) < FOLDED

/** everything under `o` of theirs put where it's drawn: their bones `k` of the way back, what hangs from them with them (what's only now in their hand, folded
 * away before they changed, too: it's nowhere to come from), the rest (their shadow, a tray before them) with their feet. Their skin itself is drawn by its
 * bones, not by where it is, and what their body hangs in moves nothing else: both left */
function lay(o: THREE.Object3D, f: Figure, p: Person, k: number, held: boolean, body: THREE.Object3D) {
  const kids = o.children
  for (let i = 0; i < kids.length; i++) {
    const c = kids[i]
    if ((c as THREE.SkinnedMesh).isSkinnedMesh) continue
    const n = f.nth.get(c)
    if (n !== undefined && !foldedThen(p.from, n * PART + 7) && !foldedNow(c.matrixWorld)) {
      M.multiplyMatrices(FEET_INV, c.matrixWorld)
      partBack(M, p.from, n * PART, k)
      write(c, M.premultiply(DRAWN))
      lay(c, f, p, k, true, body)
    } else if (held) { write(c, M.multiplyMatrices(o.matrixWorld, c.matrix)); lay(c, f, p, k, true, body) }
    else {
      let over = false
      for (let q: THREE.Object3D | null = body.parent; q && !over; q = q.parent) over = q === c
      if (!over) write(c, M.multiplyMatrices(SHIFT, c.matrixWorld))
      lay(c, f, p, k, false, body)
    }
  }
}

/** they've gone over to `f` this frame (`step` s of the game's): how each part was drawn last, from their feet then, and how long it's to take from there */
function begin(p: Person, f: Figure, x: number, y: number, z: number, yaw: number, step: number) {
  p.T = p.t = 0
  const dx = p.x - x, dz = p.z - z, apart = Math.hypot(dx, dz), n = f.bones.length
  if (apart > CARRY.far || p.was.length !== n * 16) return
  if (p.from.length !== n * PART) p.from = new Float64Array(n * PART)
  const over = apart > 0 ? keptBack(apart, CARRY.walk * step) / apart : 0
  p.dx = dx * over; p.dz = dz * over; p.dy = p.y - y
  p.dyaw = keptBack(wrap(p.yaw - yaw), CARRY.spin * step)
  M.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z).invert()
  let body = Math.max(Math.hypot(p.dx, p.dz), Math.abs(p.dy)), hand = 0
  for (const mark of f.marks) {
    HERE.copy(mark.at).applyMatrix4(f.bones[mark.bone].matrixWorld).applyMatrix4(FEET_INV)
    THERE.copy(mark.at).applyMatrix4(TURN.fromArray(p.was, mark.bone * 16)).applyMatrix4(M)
    const far = HERE.distanceTo(THERE)
    if (mark.hand) hand = Math.max(hand, far); else body = Math.max(body, far)
  }
  for (let i = 0; i < n; i++) {
    apartOf(WAS.fromArray(p.was, i * 16).premultiply(M))
    P.toArray(p.from, i * PART); Q.toArray(p.from, i * PART + 3)
    for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) p.from[i * PART + 7 + c * 3 + r] = WAS.elements[c * 4 + r]
  }
  p.T = carryTime(body, hand, p.dyaw)
  if (import.meta.env.DEV) DEV.changes++
}

let carried = false
/** one of them, as they're about to be drawn: `news`, the game's clock's gone on `step` since; `first`, not within another picture (what's drawn kept) */
function carryOne(p: Person, who: string, scene: THREE.Object3D, news: boolean, first: boolean, step: number) {
  // (one figure alone, and always has been: nothing to go over to)
  if (p.figures.length < 2 && p.T === 0 && (!p.last || p.last === p.figures[0])) { p.last = null; return }
  let f: Figure | null = null
  for (let i = 0; i < p.figures.length; i++) {
    const x = p.figures[i]
    if (!shown(x.mesh, scene)) continue
    if (x === p.last) { f = x; break }
    f ??= x
  }
  const root = f?.root()
  if (!f || !root) {
    if (news && ++p.gone > GONE) { p.last = null; p.T = 0 }
    return
  }
  p.gone = 0
  const e = root.matrixWorld.elements
  let x = e[12], y = e[13], z = e[14], yaw = Math.atan2(e[8], e[10])
  FEET_INV.copy(FEET.makeRotationY(yaw).setPosition(x, y, z)).invert()
  if (p.last && p.last !== f) begin(p, f, x, y, z, yaw, step)
  else if (news && p.T > 0) { p.t += step; if (p.t >= p.T) p.T = 0 }
  p.last = f
  if (p.T > 0) {
    const k = carryLeft(p.t / p.T)
    x += p.dx * k; y += p.dy * k; z += p.dz * k; yaw += p.dyaw * k
    DRAWN.makeRotationY(yaw).setPosition(x, y, z)
    SHIFT.multiplyMatrices(DRAWN, FEET_INV)
    lay(root, f, p, k, false, f.bones[0])
    carried = true
  }
  if (!first) return
  // (as they're drawn, for the one they go over to next)
  p.x = x; p.y = y; p.z = z; p.yaw = yaw
  if (p.was.length !== f.bones.length * 16) p.was = new Float64Array(f.bones.length * 16)
  for (let i = 0; i < f.bones.length; i++) f.bones[i].matrixWorld.toArray(p.was, i * 16)
  if (import.meta.env.DEV) DEV.drawnBy.set(who, f.mesh)
}

/** a scene's pictures: `begin`, a frame before any of its; `before` one's about to be drawn, the game's clock at `now`, and `after` it's been drawn */
export function carrier(scene: THREE.Object3D) {
  // (`within`: how many pictures of the scene are being drawn, one in another)
  let at = -1, step = 0, within = 0, news = false
  const one = (p: Person, who: string) => carryOne(p, who, scene, news, within === 1, step)
  const all = () => {
    carried = false
    PEOPLE.forEach(one)
    // (their shadows on the floor under where they're drawn, wherever in the frame those were laid)
    if (carried) blobsAgain()
  }
  return {
    /** a frame begun, nothing of it drawn yet: one broken off half drawn (an error in it), what it wrote is put back, and it's not counted for ever. (Told by the
     * clock alone, one broken off with the game paused was written over everything after it till it went on again) */
    begin() { putBack(); within = 0 },
    before(now: number) {
      const t0 = import.meta.env.DEV ? performance.now() : 0
      putBack()
      news = now !== at
      if (news) {
        step = at < 0 ? 0 : Math.max(0, Math.min(now - at, 0.1 * Math.max(1, GAME_SPEED.value)))
        at = now
      }
      within++
      all()
      if (import.meta.env.DEV) { const ms = performance.now() - t0; DEV.frames++; DEV.ms += ms; DEV.worst = Math.max(DEV.worst, ms) }
    },
    after() {
      putBack()
      if (--within > 0) { news = false; all() }
    },
  }
}

/** Mounted once, right after what else moves people as a frame's drawn (roasting/cookTable, beside its HearthGuard) */
export function FigureCarry() {
  const scene = useThree((s) => s.scene), clock = useThree((s) => s.clock), pass = useMemo(() => carrier(scene), [scene])
  useFrame(() => pass.begin())
  useEffect(() => {
    const offBefore = hookRender(scene, 'onBeforeRender', () => pass.before(clock.elapsedTime))
    // (undone before the others undo theirs (`first`): the owner's head, folded before this for his own eyes, unfolded after it)
    const offAfter = hookRender(scene, 'onAfterRender', () => pass.after(), true)
    // (item 1872: put away, none of it's drawn: back on the page, whoever draws them then isn't come over to from how they stood as it was left)
    const offAway = whileAway({ back: () => PEOPLE.forEach((p) => { p.last = null; p.T = 0 }) })
    return () => { offBefore(); offAfter(); offAway(); putBack() }
  }, [scene, clock, pass])
  return null
}
