import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { CELLS, growCell } from './cellRuns'
import { DRAW_HIDDEN, MERGE_DRAWN, ROOTS_DRAWN } from './hiddenMatrices'

/**
 * The room's meshes merged across it (item 367, the owner's perf brief: draw calls; scene/WorldBatch makes it): every piece of the room is
 * drawn by its own meshes, one a material, and the room's pieces share most of their materials in look (the plain colours' one toon
 * material, the ink lines', the white picture every untextured material is given): the room drew 1,072 opaque meshes in 382 looks. What's
 * kept still is merged across the room, a mesh a look; anything in it that then moves, hides, changes its look or goes is taken out of it on
 * the spot (its stretch of the merged mesh drawn in to a point, the mesh itself drawn again), never the whole put back for it.
 */
const FRESH = {
  /** how many times it's been made (a dev's count: once or twice a session), and taken out of since; how many times what's come in and kept
   * still since has been merged on its own and added to it (item 374) */
  builds: 0,
  out: 0,
  adds: 0,
  /** (item 804) how many taken out have been put back since, back where and as they were merged; (dev) the time spent looking them over */
  backs: 0,
  backMs: 0,
  /** (dev, item 767) the roots found again (findRoots): how many times, and their time all told */
  rootsN: 0,
  rootsMs: 0,
  /** (dev) the last pieces taken out and why: what a piece's own code does to it that the merge can't keep (item 374) */
  outs: [] as string[],
  /** made again soon (the editor left, many taken out) */
  dirty: true,
  changedAt: 0,
  /** (item 767) the loading veil lifting (ui/LoadingScreen, the moment it's all in, veilLifting): the room's first making done at once, on the
   * next frame, while the veil's still all but opaque over it (its fade is the compositor's and goes on), not a second or so after it's gone
   * (a frame of some 90 ms just as the player starts); one look forced (WorldBatch), then as before */
  lifting: false,
  /** (item 804) how deep in the renderer's drawing, or in a walk that asks what's drawn by itself, it is just now (asDrawn): only then does a
   * merged-away mesh read hidden */
  drawing: 0,
  /** (item 767) the roots (groups all merged away below) to be found again through the whole room (findRoots): new merges made since */
  rootsAll: true,
}
// (this file's state kept through a hot update of it in dev (import.meta.hot.data), the merge's and the merged-away meshes' (STATE below):
// made anew, the meshes the old copy had merged away were left hidden by its getter, unknown to the new one's STATE and never given back;
// tried, 57 of them stayed hidden for good and the room was drawn unmerged at 1 FPS (the owner's black room looked into, 11-28))
export const WORLD: typeof FRESH = (import.meta.hot?.data.world as typeof FRESH | undefined) ?? FRESH
if (import.meta.hot) import.meta.hot.data.world = WORLD
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __world: WORLD, __mergeState: (m: THREE.Object3D) => mergeState(m) })
/** (item 1626, the owner's 「影子室內、室外要分開」) the merged-away meshes let out to be drawn by themselves since the shadow pacer last read this
 * (taken out: the gate's leaf swung; lifted for the pointer's glow): app/sceneParts' ShadowPacer has them judged for the sun's map at once.
 * Its own list of what casts is made again only every second and a half; meanwhile the sun's map drew the gate's leaf, 0.6 in from the room's
 * open side, and its shadow fell out over the earth past it (14 of 401 of the sun's draws, tests/e2e/_final1581.mjs, outside git). One list,
 * emptied (`length = 0`) as the pacer reads it and as it looks the room over; one taken back into the merge before that taken off it; no more
 * than OUT_NOW_MAX kept, should nothing read it */
export const OUT_NOW = keep<THREE.Mesh[]>(import.meta.hot, 'OUT_NOW', [])
const OUT_NOW_MAX = 256
/** (taken back into the merge before the pacer read it: off the list, the last one put in its place) */
function backIn(m: THREE.Mesh) {
  const i = OUT_NOW.indexOf(m)
  if (i < 0) return
  OUT_NOW[i] = OUT_NOW[OUT_NOW.length - 1]
  OUT_NOW.length--
}
/** the loading veil's lifting, told the room's merge (ui/LoadingScreen; WORLD.lifting) */
export function veilLifting() { WORLD.lifting = true }

/**
 * (item 804) `fn` run seeing the merged-away meshes hidden, as the renderer must (the merge draws them): the renderer's own drawing
 * (watchDrawing) and the walks that ask what's drawn by itself (the merge's own looks, the shadow pacer, the occluder fade, the GPU's idle
 * release). Anywhere else a merged-away mesh reads as its own code set it. Read as hidden everywhere, what read it back took it for hidden:
 * a rice sack never hid as the rice ran low (`if (o.visible !== v)`: hidden already), a dish's ink line was put away with its parts merged,
 * a hidden-looking plate's name never came up under the pointer, a piece standing in the pointer's way let it through, the produce's emptied
 * sack rolled down again each time it was merged
 */
// (item 767) hidden by their own `visible` set false for the while and set back after (the outermost drawing or walk only), not by an
// accessor of their own on each as before: `visible` is a property three's constructor makes, and turned into an accessor on the object
// itself V8 put every merged-away mesh in dictionary mode (all 968 of them, tests/e2e/_fastprops767.mjs, outside git), each read of any
// of its properties a hash lookup after it: the merge's own watch every frame, three's matrix and render walks
export function asDrawn<T>(fn: () => T): T {
  if ((WORLD.drawing = (WORLD.drawing || 0) + 1) === 1) HOOKS.hide()
  try { return fn() } finally { if (--WORLD.drawing === 0) HOOKS.show() }
}
/** (item 804) the renderer's drawing seen through asDrawn: its render wrapped, once for each renderer (marked on it, so a hot update of this
 * file doesn't wrap it again) */
// (item 767: a mark of its own, so a page wrapped by the copy from before (which only counted) is wrapped again, over it, by this one, which
// hides what's merged away as it draws; theirs still hidden by their own accessors, as the count reaches them through both)
const WATCHED = Symbol.for('jgs-world-drawing-2')
export function watchDrawing(gl: { render: (scene: THREE.Object3D, camera: THREE.Camera) => void }) {
  const g = gl as typeof gl & { [WATCHED]?: true }
  if (g[WATCHED]) return
  g[WATCHED] = true
  const own = gl.render
  gl.render = function (this: unknown, scene: THREE.Object3D, camera: THREE.Camera) {
    if ((WORLD.drawing = (WORLD.drawing || 0) + 1) === 1) HOOKS.hide()
    try { own.call(this, scene, camera) } finally { if (--WORLD.drawing === 0) HOOKS.show() }
  }
}
/** (item 767) the merged-away meshes the merge draws just now (merged away, not lifted for the pointer's glow), hidden while it's drawing;
 * those hidden this time, shown again after (both kept through a hot update of this file, as STATE is) */
// (item 767: one set the browser keeps (hiddenMatrices' MERGE_DRAWN): the matrix pass tells these, hidden while drawn, from those hidden by
// their code)
const HIDDEN = MERGE_DRAWN as Set<THREE.Mesh>
const HIDING: THREE.Mesh[] = (import.meta.hot?.data.hiding as THREE.Mesh[] | undefined) ?? []
if (import.meta.hot) { import.meta.hot.data.hidden = HIDDEN; import.meta.hot.data.hiding = HIDING }
/** (item 767: how many of HIDING are this draw's. The list is kept as long as it's grown and filled again from its start each draw, not
 * emptied: emptied, it let its room go and was given it again bit by bit as it was filled, thousands of meshes a frame, some 0.65 MB of garbage
 * a second open with a crowd (tests/e2e/_alloc767.mjs); cut back only when it's far longer than a draw's, so it holds on to few let go) */
let hidingN = 0
function hideMerged() {
  for (const m of HIDDEN) {
    // (hidden by its own code since it was last drawn: out of the merge for good, as setting it hidden took it out at once before)
    if (!m.visible) { takeOut(m); continue }
    m.visible = false
    HIDING[hidingN++] = m
  }
  // (item 767) and the roots, groups all merged away below, shown by their code (one hidden by its code hidden as ever)
  for (const g of ROOTS) {
    if (!g.visible) continue
    g.visible = false
    ROOTS_HID.add(g)
  }
}
function showMerged() {
  for (let i = 0; i < hidingN; i++) HIDING[i].visible = true
  if (HIDING.length > hidingN + 64) HIDING.length = hidingN
  hidingN = 0
  for (const g of ROOTS_HID) g.visible = true
  ROOTS_HID.clear()
}
/** (the renderer's wrapper, made once for good, reaches this file's newest copy through here after a hot update) */
type Hooks = { hide: () => void; show: () => void }
const HOOKS: Hooks = (import.meta.hot?.data.hooks as Hooks | undefined) ?? { hide: hideMerged, show: showMerged }
HOOKS.hide = hideMerged
HOOKS.show = showMerged
if (import.meta.hot) import.meta.hot.data.hooks = HOOKS
/** shown as its own code has it: a merged-away mesh reads hidden only while it's drawn by the merge (the renderer's drawing, a walk asDrawn
 * runs), and its code had it shown then */
export const shownByCode = (o: THREE.Object3D) => o.visible || (WORLD.drawing > 0 && (HIDDEN.has(o as THREE.Mesh) || ROOTS_HID.has(o)))
/** shown, it and all it's under up to its root (the root's own hiding hides its merge with it), and in the room */
// (item 804) what it's under shown as its code has it: one drawn by the merge itself reads hidden (worldMerge's getter), and every mesh under
// one (an ink line round its part, a knob on a lid) was taken out as hidden a few frames after the merge was made, its stretch drawn in and
// itself under a hidden parent, drawn by nothing: 95 of them shut (89 ink lines round 38 pieces, the restrooms' andon papers and switch
// lamps, the electric pot's knob, the food bin's handle), gone from the room since the merge was made the default (item 523)
export function inRoom(o: THREE.Object3D, scene: THREE.Object3D) {
  let q: THREE.Object3D | null = o.parent
  for (; q; q = q.parent) {
    if (q === scene) return true
    if (q.userData.hideRoot) { for (let r = q.parent; r; r = r.parent) if (r === scene) return true; return false }
    if (!shownByCode(q)) return false
  }
  return false
}
/** (item 767) a watched mesh and what's above it as inRoomOf last found it (WorldBatch's watch) */
export type Above = { readonly m: THREE.Object3D; up: THREE.Object3D[] | null; upEnd: THREE.Object3D | null }
/**
 * (item 767) inRoom for a watched mesh, through what's above it as it was last found (w.up), each link set against its parents as they are
 * now and found again when one's changed (put under another, taken away): not each one walked up to through its userData every time
 * (`userData.hideRoot`, looked up on each, missing on all but a few: the watch's biggest part, 0.78% of a busy frame's work against its own
 * lines' 0.55%, tests/e2e/_crowdprof767.mjs outside git). The same answer as inRoom's: hidden by its code above it, out; its end the room,
 * in; its end a hideRoot, in if that's in the room, shown or not (its hiding hides its merge with it)
 */
export function inRoomOf(w: Above, scene: THREE.Object3D) {
  for (let pass = 0; pass < 2; pass++) {
    const up = w.up
    if (up !== null) {
      let q: THREE.Object3D | null = w.m.parent, shown = true, i = 0
      for (; i < up.length; i++) {
        if (q !== up[i]) break
        if (shown && !shownByCode(q)) shown = false
        q = q.parent
      }
      if (i === up.length && q !== null && q === w.upEnd) {
        if (!shown) return false
        if (q === scene) return true
        for (let r = q.parent; r; r = r.parent) if (r === scene) return true
        return false
      }
    }
    // (found again: what it's under up to the room or its hideRoot)
    const list: THREE.Object3D[] = []
    let end: THREE.Object3D | null = null
    for (let q = w.m.parent; q; q = q.parent) { if (q === scene || q.userData.hideRoot) { end = q; break } list.push(q) }
    if (end === null) { w.up = null; w.upEnd = null; return false }
    w.up = list
    w.upEnd = end
  }
  return false
}

/**
 * (item 767) The roots: groups every drawn thing below which is merged away (and nothing else the renderer's walk must find: no light,
 * camera, level of detail or bone, and nothing hidden by its code that it may show again), the biggest such, hidden as the merged-away
 * meshes are while the renderer draws (and in the walks that ask what's drawn by itself): its walk over the room (projectObject, and the
 * shadows' maps') went into every one of them for nothing (shut, 2,272 of its 5,883 visits a frame, in 192 groups: tests/e2e/
 * _walkcount767.mjs outside git). The matrix pass goes in as ever (hiddenMatrices' DRAW_HIDDEN, this set). One stops being a root the moment
 * anything under it does (a mesh taken out of the merge, takeOut; lifted for the pointer's glow; anything put under it, materialNormalize's
 * 'added': unroot), and is looked at again at a merge's look (findRoots), its own below only (RECHECK), as anything under it is merged
 * again (put back, let down from the glow: DUE), till it's a root again. Found through the whole room at every look, it was 6.1 ms a look
 * with a crowd, 74 in a minute and a half (tests/e2e/_roots767.mjs); each one that had stopped being a root looked at again at every look,
 * 2.7: the whole room only after new merges are made (WORLD.rootsAll), and one stopped only when something under it may let it be one again
 */
const ROOTS = DRAW_HIDDEN
/** the roots hidden for this drawing, shown again after it (one set the browser keeps, hiddenMatrices' ROOTS_DRAWN: the matrix pass tells
 * these, hidden while drawn, from one its code hid) */
const ROOTS_HID = ROOTS_DRAWN
const drawnThing = (o: THREE.Object3D) => (o as THREE.Mesh).isMesh || (o as THREE.Sprite).isSprite || (o as THREE.Line).isLine || (o as THREE.Points).isPoints
/** what may be under a root: a mesh merged away and drawn by the merge, or a shown group or holder that's nothing the walk must find */
function rootable(o: THREE.Object3D) {
  if (!o.visible) return false
  const x = o as THREE.Object3D & { isLight?: boolean; isCamera?: boolean; isLOD?: boolean; isBone?: boolean }
  if (x.isLight || x.isCamera || x.isLOD || x.isBone) return false
  // (item 1647, the owner's: no soft shadow under the menu board, the stone lantern or the bamboo by the door. A soft shadow's anchor
  // (BlobShadow) is an empty group, so all it stood in with merged-away meshes was made a root and hidden while the room's drawn, and the
  // shadows (BlobShadows' underOf) take a hidden one above an anchor for one not shown: never drawn. What's merged beside it still goes
  // into a root of its own, below)
  if (o.userData.blob) return false
  if (!drawnThing(o)) return true
  const st = STATE.get(o)
  return !!st && st.hidden && !st.lifted && HIDDEN.has(o as THREE.Mesh)
}
/** the roots that stopped being roots, each looked at again at the merge's looks (its own below only) till it's one again (kept through a
 * hot update of this file, as STATE is) */
const RECHECK: Set<THREE.Object3D> = (import.meta.hot?.data.recheck as Set<THREE.Object3D> | undefined) ?? new Set()
/** those of them to be looked at again at the next look: just stopped, or something under them merged again since */
const DUE: Set<THREE.Object3D> = (import.meta.hot?.data.due as Set<THREE.Object3D> | undefined) ?? new Set()
if (import.meta.hot) { import.meta.hot.data.recheck = RECHECK; import.meta.hot.data.due = DUE }
/** something under these merged again (a mesh put back, let down from the glow): the ones that stopped being roots above it to be looked at again */
function dueAbove(m: THREE.Object3D) {
  if (!RECHECK.size) return
  for (let p = m.parent; p; p = p.parent) if (RECHECK.has(p)) DUE.add(p)
}
const ALL_IN = new Set<THREE.Object3D>()
/** whether `o` and all below it are rootable (the room itself never: what's directly in it all merged away below, each of those a root);
 * each such put in ALL_IN */
function allIn(o: THREE.Object3D, scene: THREE.Object3D): boolean {
  let all = rootable(o)
  const kids = o.children
  for (let i = 0; i < kids.length; i++) if (!allIn(kids[i], scene)) all = false
  if (all && o !== scene) ALL_IN.add(o)
  return all
}
/** whether one of ALL_IN's is to be a root: a group with something in it, the biggest such (what it's under isn't), under no root already */
function rootHere(o: THREE.Object3D) {
  if (drawnThing(o) || !o.children.length || !o.parent || ALL_IN.has(o.parent)) return false
  for (let q: THREE.Object3D | null = o.parent; q; q = q.parent) if (ROOTS.has(q)) return false
  return true
}
/** whether `r` is somewhere below `q` */
function below(r: THREE.Object3D, q: THREE.Object3D) {
  for (let p = r.parent; p; p = p.parent) if (p === q) return true
  return false
}
/** whether there's something to find (findRoots), at a look */
export const rootsToFind = () => WORLD.rootsAll || DUE.size > 0
/** the roots found: through the whole room after new merges (WORLD.rootsAll); else what's stopped being a root looked at again, its own below */
export function findRoots(scene: THREE.Object3D) {
  if (WORLD.rootsAll) {
    WORLD.rootsAll = false
    RECHECK.clear()
    DUE.clear()
    ROOTS.clear()
    allIn(scene, scene)
    for (const o of ALL_IN) if (rootHere(o)) ROOTS.add(o)
    ALL_IN.clear()
    return
  }
  for (const q of DUE) {
    DUE.delete(q)
    // (out of the room since: let go of)
    if (!below(q, scene)) { RECHECK.delete(q); continue }
    if (allIn(q, scene)) {
      // (all merged away below it again: a root again, the biggest, any found below it since let go of)
      for (const r of ROOTS) if (below(r, q)) ROOTS.delete(r)
      ROOTS.add(q)
      RECHECK.delete(q)
    } else for (const o of ALL_IN) if (rootHere(o)) ROOTS.add(o)
    ALL_IN.clear()
  }
}
/** no roots at all (the room's merge given back whole: the editor on) */
export function clearRoots() {
  for (const g of ROOTS_HID) g.visible = true
  ROOTS_HID.clear()
  ROOTS.clear()
  RECHECK.clear()
  DUE.clear()
  WORLD.rootsAll = true
}
/** a root no more: the one `o` is under (or is), something under it having changed (looked at again at the merge's next look); shown
 * again at once if it's hidden for this drawing */
export function unroot(o: THREE.Object3D) {
  if (!ROOTS.size) return
  for (let q: THREE.Object3D | null = o; q; q = q.parent) {
    if (!ROOTS.delete(q)) continue
    RECHECK.add(q)
    DUE.add(q)
    if (ROOTS_HID.delete(q)) q.visible = true
    return
  }
}
/** (dev, a hot update from before item 767: one merged away then is hidden by an accessor of its own still) */
const legacy = (m: THREE.Object3D) => !!Object.getOwnPropertyDescriptor(m, 'visible')?.get

/** each merged-away mesh's place in the room's merge: the merged mesh, its first vertex there, how many; and its own mesh and the frame it
 * was merged in (its root's: null, the room's own; a wall's), its positions written again from them as it's put back (none kept aside: a copy
 * of every merged piece's positions was the most of the heap the merge took, item 374) */
export type WorldSpan = { mesh: THREE.Mesh; from: number; n: number; src: THREE.Mesh; toRoot: THREE.Matrix4 | null
  /** an ink hull's: how far it was pushed out along its normals as it was merged (WorldBatch's pushedOut), 0 for anything else */
  push: number
  /** (item 767) the stretch of the room its look's mesh has it in (scene/render/cellRuns), -1 or none: the mesh has no stretches */
  cell?: number
  /** (item 1833) its place in a pool of pictures (scene/render/picturePool), which counts its pieces drawn; none: not a pool's */
  slot?: { drawn: number } }

const M = new THREE.Matrix4()
const V = new THREE.Vector3()
const N = new THREE.Vector3()
/** its stretch's positions as they were merged (StaticBatch's bakeable: its triangles one by one in their order, a mirrored one wound back),
 * from its own mesh where it is (it hasn't moved: moved, it's taken out); into `arr` from its point `base` on (the merge's own array: where
 * the stretch starts in it) */
function bakeInto(s: WorldSpan, arr: Float32Array, base = s.from) {
  const g = s.src.geometry, pos = g.attributes.position as THREE.BufferAttribute, idx = g.index
  const nrm = s.push ? (g.attributes.normal as THREE.BufferAttribute | undefined) : undefined
  M.copy(s.src.matrixWorld)
  if (s.toRoot) M.premultiply(s.toRoot)
  const flip = M.determinant() < 0
  for (let k = 0; k < s.n; k++) {
    const j = k % 3
    const at = flip && j ? k + (j === 1 ? 1 : -1) : k
    const i = idx ? idx.getX(at) : at
    V.fromBufferAttribute(pos, i)
    // (an ink hull's pushed out along its normal as it was merged)
    if (nrm) { N.fromBufferAttribute(nrm, i); const l = N.length() || 1; V.addScaledVector(N, s.push / l) }
    V.applyMatrix4(M)
    const o = (base + k) * 3
    arr[o] = V.x
    arr[o + 1] = V.y
    arr[o + 2] = V.z
  }
}
const S = new THREE.Sphere()
const B = new THREE.Box3()
/** (item 767) the merge's bounds (its sphere, what the renderer culls it by, and (item 1520) its box) grown to take in a piece where it stands
 * now, moved along since it was merged; not worked out yet, they will be from its positions as they are then */
function growTo(s: WorldSpan) {
  const b = s.mesh.geometry.boundingSphere, g = s.src.geometry
  if (!b) return
  if (!g.boundingSphere) g.computeBoundingSphere()
  M.copy(s.src.matrixWorld)
  if (s.toRoot) M.premultiply(s.toRoot)
  S.copy(g.boundingSphere!)
  // (an ink hull's pushed out along its normals, in its own units)
  S.radius += s.push
  b.union(S.applyMatrix4(M))
  s.mesh.geometry.boundingBox?.union(S.getBoundingBox(B))
  // (and its stretch's box, which the drawing leaves the stretch out by)
  const runs = CELLS.get(s.mesh)
  if (runs && s.cell !== undefined && s.cell >= 0) growCell(runs, s.cell, S)
}
/** (item 1833) for scene/render/behindRoom, which leaves out of the picture what's behind the room, and empties this as it reads it: the
 * pieces taken out of the merge since, each two entries, the mesh it was in and its stretch of the room there (`many`: more than are kept
 * here); whether one was put back */
export const ROOM_TURNS: { taken: (THREE.Mesh | number)[]; many: boolean; filled: boolean } = keep(import.meta.hot, 'ROOM_TURNS', { taken: [], many: false, filled: false })
const TAKEN_MAX = 128
/** (item 1833) for scene/render/keptRoom, which keeps the room's shapes in a list of its own, and empties this as it reads it: the stretches
 * drawn in to a point or put back since (`many`: more than are kept here) */
export const MERGE_TURNS: { spans: WorldSpan[]; many: boolean } = keep(import.meta.hot, 'MERGE_TURNS', { spans: [], many: false })
/** its stretch of the room's mesh drawn in to one point, its first (covering nothing, casting nothing), or put back */
function collapse(s: WorldSpan, on: boolean) {
  if (!on) ROOM_TURNS.filled = true
  else if (ROOM_TURNS.taken.length < TAKEN_MAX) ROOM_TURNS.taken.push(s.mesh, s.cell ?? -1)
  else ROOM_TURNS.many = true
  if (MERGE_TURNS.spans.length < TAKEN_MAX) MERGE_TURNS.spans.push(s)
  else MERGE_TURNS.many = true
  if (s.slot) s.slot.drawn += on ? -1 : 1
  const pos = s.mesh.geometry.attributes.position as THREE.BufferAttribute
  const arr = pos.array as Float32Array | null
  if (!arr) { sendStretch(s, pos, on); return }
  if (on) {
    const o = s.from * 3, x = arr[o], y = arr[o + 1], z = arr[o + 2]
    for (let i = o; i < (s.from + s.n) * 3; i += 3) { arr[i] = x; arr[i + 1] = y; arr[i + 2] = z }
  } else bakeInto(s, arr)
  pos.addUpdateRange(s.from * 3, s.n * 3)
  pos.needsUpdate = true
}

/**
 * (item 1520) The room's merge's positions on the graphics card only: let go of in memory once three has sent them (WorldBatch asks it of
 * each look's mesh as it's made), the buffer they're in noted, so a stretch drawn in or put back is written straight into it (sendStretch).
 * Its normals, UVs and colours were let go of so already (item 1483); its positions were kept for these writes alone, a copy of every
 * merged triangle's corners. Never sent again by three (their version's left as it was): it would look for the array to send from.
 */
type OnGpu = { gl: WebGL2RenderingContext; buf: WebGLBuffer }
// (kept through a hot update of this file, as STATE is)
const ON_GPU: WeakMap<THREE.BufferAttribute, OnGpu> = (import.meta.hot?.data.onGpu as WeakMap<THREE.BufferAttribute, OnGpu> | undefined) ?? new WeakMap()
if (import.meta.hot) import.meta.hot.data.onGpu = ON_GPU
const LET_GO = new WeakMap<WebGL2RenderingContext, (this: THREE.BufferAttribute) => void>()
/** what three's to call as it sends a look's positions to the graphics card (BufferAttribute's onUpload): one for each context, made once
 * (one made in the merge's loop kept the loop's scope alive with the mesh, every piece's baked copy in it: item 1483) */
export function positionsOnGpu(gl: WebGL2RenderingContext) {
  let fn = LET_GO.get(gl)
  if (!fn) {
    // (called just after they're sent, their buffer still bound: three's WebGLAttributes' createBuffer)
    fn = function (this: THREE.BufferAttribute) {
      const buf = gl.getParameter(gl.ARRAY_BUFFER_BINDING) as WebGLBuffer | null
      if (!buf) return
      ON_GPU.set(this, { gl, buf })
      this.clearUpdateRanges()
      ;(this as unknown as { array: unknown }).array = null
    }
    LET_GO.set(gl, fn)
  }
  return fn
}
/** (item 1520) the most numbers a stretch is worked out in without a list of its own (a stool's, a door's, a bottle's: a few thousand) */
const SCRATCH_MAX = 1 << 16
let scratch = new Float32Array(0)
/** (item 1520) a stretch drawn in or put back, the merge's positions on the graphics card only: worked out into a list and written into its
 * buffer there; drawn in to the middle of the merge's bounds (its first point, as before, is in memory no more) */
function sendStretch(s: WorldSpan, pos: THREE.BufferAttribute, on: boolean) {
  const at = ON_GPU.get(pos)
  // (a piece with no points in it writes nothing: to WebGL2 a length of 0 is all of the list, written over the pieces after it or past the end)
  if (!at || !s.n) return
  const len = s.n * 3
  if (len > scratch.length && len <= SCRATCH_MAX) scratch = new Float32Array(Math.min(SCRATCH_MAX, Math.max(len, scratch.length * 2)))
  const out = len <= scratch.length ? scratch : new Float32Array(len)
  if (on) {
    const c = s.mesh.geometry.boundingSphere?.center
    const x = c?.x ?? 0, y = c?.y ?? 0, z = c?.z ?? 0
    for (let i = 0; i < len; i += 3) { out[i] = x; out[i + 1] = y; out[i + 2] = z }
  } else bakeInto(s, out, 0)
  at.gl.bindBuffer(at.gl.ARRAY_BUFFER, at.buf)
  at.gl.bufferSubData(at.gl.ARRAY_BUFFER, s.from * 3 * Float32Array.BYTES_PER_ELEMENT, out, 0, len)
}

/** a merged-away mesh's part in the merge (beside it, not in its userData, which a clone copies as JSON): its span; whether it's drawn by
 * the merge just now (`hidden`: its own drawing hidden), or by itself a moment for the pointer's glow (`lifted`) */
export type MergeState = { span: WorldSpan; hidden: boolean; lifted: boolean
  /** (item 804) how many looks running it must be back where and as it was merged before it's put back: HOME_LOOKS at first, twice that each
   * time it's taken out again soon after it was put back (it comes and goes), up to WAIT_MAX (kept out for good at that, the stools, doors,
   * fridges and food bin used all evening were all still drawn by themselves once the shop was shut and quiet: some 60 draws) */
  wait: number
  /** when it was last put back (performance.now()) */
  backAt: number }
// (kept through a hot update of this file, as WORLD is)
const STATE: WeakMap<THREE.Object3D, MergeState> = (import.meta.hot?.data.state as WeakMap<THREE.Object3D, MergeState> | undefined) ?? new WeakMap()
if (import.meta.hot) import.meta.hot.data.state = STATE
/** its part in the merge, if it's been taken into it (merged away, or taken out since): none once it's given back */
export const mergeState = (m: THREE.Object3D) => STATE.get(m)
/** whether it's drawn by the room's merge just now */
export const mergedAway = (m: THREE.Object3D) => !!STATE.get(m)?.hidden
/**
 * Taken into the room's merge: hidden to the renderer (and the walks that ask what's drawn by itself: asDrawn, which set its `visible` false
 * for the while), its `visible` its code's to set and read anywhere else (hidden by its code, it's taken out of the merge for good the next
 * time it'd be drawn, before it is: the merge mustn't go on drawing what its code has hidden); cloned, the copy as its code has it
 */
export function mergeAway(m: THREE.Mesh, span: WorldSpan) {
  const st: MergeState = { span, hidden: true, lifted: false, wait: HOME_LOOKS, backAt: -1e9 }
  STATE.set(m, st)
  HIDDEN.add(m)
  WORLD.rootsAll = true
}
/** taken out of the room's merge for good: its stretch drawn in, it drawn by itself (as its code wants it); `why` for the dev's list */
export function takeOut(m: THREE.Mesh, why = 'hidden') {
  const st = STATE.get(m)
  if (!st || !st.hidden) return
  // (item 767: the root it's under, if any, a root no more: drawn by itself now, it's for the renderer's walk to find)
  unroot(m)
  const s = st.span
  if (import.meta.env?.DEV) {
    // (named by the nearest piece it's part of (its edit id) and the first hidden group above it)
    let piece = '', hid = ''
    for (let q: THREE.Object3D | null = m; q; q = q.parent) {
      if (!piece && q.userData.editId) piece = String(q.userData.editId)
      if (!hid && q !== m && !q.visible) hid = q.name || q.type
    }
    WORLD.outs.push(`${why}: ${piece || '?'} (${m.name || '?'}) under ${hid || '-'}`)
    if (WORLD.outs.length > 200) WORLD.outs.shift()
  }
  if (!st.lifted) collapse(s, true)
  st.hidden = false
  st.lifted = false
  HIDDEN.delete(m)
  if (OUT_NOW.length < OUT_NOW_MAX) OUT_NOW.push(m)
  WORLD.out++
  // (taken out again soon after it was put back: it comes and goes, so it waits twice as long before it's put back the next time)
  if (performance.now() - st.backAt < BACK_SETTLE_MS) st.wait = Math.min(WAIT_MAX, (st.wait || HOME_LOOKS) * 2)
}
/** (item 804) taken out again within this long (ms) of being put back, it waits longer before the next time (at 5 s, what's used all evening,
 * the food bin's lids, the fridges' bottles, the door at the entrance, the rice pot's lid, was put back once and then left out, used again
 * within 5 s of it) */
const BACK_SETTLE_MS = 1500
/** (item 804) how many looks running (WorldBatch's, 1.2 s apart) one taken out must be back where and as it was merged before it's put back,
 * at first, and at most (a minute: one that comes and goes waits twice as long each time, then this) */
export const HOME_LOOKS = 3
export const WAIT_MAX = 50
/**
 * (item 804) one taken out drawn by the merge again: its stretch written back from where it is and it hidden, as it was merged. Only for one
 * back where and as it was merged (WorldBatch's bringBack: the same place, material, shape, colour and glow, shown, and all under it merged,
 * through as many looks as it must wait), or (item 767, `moved`) moved along only, turned and sized as it was merged: the merge's bounds
 * grown to take it in where it stands
 */
export function putBack(m: THREE.Mesh, moved = false) {
  const st = STATE.get(m)
  if (!st || st.hidden || !m.visible) return
  if (moved) growTo(st.span)
  collapse(st.span, false)
  st.hidden = true
  st.lifted = false
  if (!legacy(m)) HIDDEN.add(m)
  backIn(m)
  dueAbove(m)
  st.backAt = performance.now()
  WORLD.out = Math.max(0, WORLD.out - 1)
  WORLD.backs = (WORLD.backs ?? 0) + 1
  if (import.meta.env?.DEV) {
    let piece = ''
    for (let q: THREE.Object3D | null = m; q && !piece; q = q.parent) if (q.userData.editId) piece = String(q.userData.editId)
    WORLD.outs.push(`back: ${piece || '?'} (${m.name || '?'})`)
    if (WORLD.outs.length > 200) WORLD.outs.shift()
  }
}
/** given back (the room's merge undone): drawn by itself again, its `visible` as its code last set it. (item 1833: MERGE_TURNS told that nothing's where it was in it:
 * merged again somewhere else, it was still where it had been to what keeps the room's picture, and left there once carried off) */
export function giveBack(m: THREE.Mesh) {
  const st = STATE.get(m)
  if (!st) return
  MERGE_TURNS.many = true
  unroot(m)
  HIDDEN.delete(m)
  // (one merged away before a hot update of this file: its own accessor and clone let go of, its `visible` a plain property again)
  if (legacy(m)) {
    const v = m.visible
    delete (m as { visible?: boolean }).visible
    delete (m as { clone?: unknown }).clone
    m.visible = v
  }
  STATE.delete(m)
}

/**
 * One of the room's merged-away meshes drawn by itself a while (`on`) or given back to the room's merge: for the pointer's glow
 * (scene/hoverGlow): what it lights is drawn in its glowing copy of its material, not the room's
 */
export function lift(m: THREE.Mesh, on: boolean) {
  const st = STATE.get(m)
  if (!st || !st.hidden || st.lifted === on) return
  st.lifted = on
  // (item 767: lifted, drawn by itself for the glow: the root it's under a root no more; let down, the roots found again)
  if (on) { HIDDEN.delete(m); unroot(m); if (OUT_NOW.length < OUT_NOW_MAX) OUT_NOW.push(m) } else { if (!legacy(m)) HIDDEN.add(m); backIn(m); dueAbove(m) }
  collapse(st.span, on)
}

/** (item 1570) how many merges added to the room's merge since it was made see it made again whole while the game stands still (or a fifth of
 * what it was made with, if that's fewer): remakeWhole */
export const STILL_ADDED = 12
/**
 * (items 598, 1570) whether the room's merge is to be made again whole: what's been added to it since it was made (merges of their own, each
 * drawn by itself) come to half of what it was made with; or, while the game stands still (the day's summary up, the game paused: the hitch
 * of it unseen), STILL_ADDED of them or a fifth, whichever is fewer, or a quarter of what it watches taken out. With a fifth alone, a day's
 * business (x2, the shop full) added 37 to the 188 it was made with, a fifth being 38: it wasn't made again at the summary, and the closed
 * room was drawn with 34 more than a fresh page's (tests/e2e/_close1570.mjs)
 */
export const remakeWhole = (added: number, base: number, out: number, watched: number, still: boolean) =>
  added >= base * 0.5 || (still && (added >= Math.min(base * 0.2, STILL_ADDED) || out >= watched * 0.25))
