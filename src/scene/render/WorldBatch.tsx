import { memo, useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useProgress } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { bakeable, colourVertices, keepAttrsOf, keptExtras, keyOf, letGoOf, plainShared } from './StaticBatch'
import { laterPending, laterSeen, sceneDrawn } from './Later'
import { HOVER, anyLit } from '@/scene/interact/hoverGlow'
import { HOME_LOOKS, WORLD, asDrawn, clearRoots, findRoots, giveBack, inRoom, inRoomOf, mergeAway, mergeState, positionsOnGpu, putBack, remakeWhole, rootsToFind, takeOut, watchDrawing, type MergeState, type WorldSpan } from './worldMerge'
import { CELLS } from './cellRuns'
import { deal, dropPool, poolKind, poolMesh, poolReady, strayed } from './picturePool'
import { sunLeavesOutMesh } from './indoorSun'
import { STILL, markRecord, worldMark } from './hiddenMatrices'
import { paused } from '@/scene/kit/speed'
import { NO_RAY } from '@/scene/interact/pickable'

/** how often (ms) the room's meshes are looked over for what's kept still (the same place at two looks running) */
const LOOK_MS = 1200
/** (item 1833) and this often till it's first made, once the shop's all in behind the loading veil but for the warming-up (Prewarm's hold): what
 * came in last has been seen keeping still by the time the veil's ready to lift, a moment after (game/system/veilWait), and is merged with the rest */
const FIRST_LOOK_MS = 300
/** what's come in and kept still since it was made, ADD_MIN or more of it, merged on its own and added to it, ADD_MS apart (never made again
 * whole by itself: what's taken out is drawn by itself, as before the merge; made again whole only as the editor's shut) */
const ADD_MIN = 24
const ADD_MS = 3000
/** (item 598) how long a piece must have kept still to be added to what's merged once it's made: the plates, bowls and food set down for a
// while were merged after 2.4 s and taken out again as they were picked up, the merge growing all the while the shop was open */
const SETTLED_MS = 30_000
/** (item 767) the first making held till the shop's all in (the loading veil's own test, ui/LoadingScreen's: nothing loading, every staged
 * part in, the shop drawn) through two looks, so all of it's kept still; made at FIRST_BY_MS whatever (a file that never comes) */
const FIRST_BY_MS = 40_000
/** (item 523, the owner's 「先啟用整間合併」) by default the whole room merged, a look at a time, by stretches of the room (CELL 3, 6 since item 529): the
 * overview 1,587 draws to 1,119 (the ink lines alone merged, as before, about 1,400), the close views 20 to 30% fewer, their triangles about as
 * unmerged (one mesh a look for the whole room, `?world=1`, drew fewer still, 888, but two to three times the close views' triangles: the merge
 * isn't culled by piece), each view's picture the same as unmerged but for what moves (the clock's pendulum, the window's street, the cats'
 * paws); built, the frame rate the same on this machine (59.5 / 59.6), at x2 in a rush 4% more frames. `?world=ink`: the ink lines alone
 * (the default from item 374 to 523); `?world=0` none of it; `?world=1` one mesh a look for the whole room */
const WORLD_ASK = typeof location === 'undefined' ? '0' : new URLSearchParams(location.search).get('world')
const INK_ONLY = WORLD_ASK === 'ink'
const OFF = !INK_ONLY && WORLD_ASK !== '1' && WORLD_ASK !== null
/** the room's merge split by stretches of the room this many units across (x and z), a look's mesh a stretch (`?wcell=<units>`, item 374:
 * tried against a look's one mesh for all the room); 0: not split (only as `?world=1` asks) */
// (item 529, the owner's 「這遊戲玩到後面都很卡」: six across, not three: with the shop full the CPU's held up by how many things are drawn,
// not their triangles: busy, the overview 1,755 draws to 1,506 and 32.8 ms a frame to 26.9 (30 to 37 frames a second), shut 1,104 to 1,001,
// the triangles the same in every view, the worst 1% of the views' frames 25 to 36 a second; one for the whole room, 1,439 and 26.3 ms)
// (item 767: three across again with the stretches drawn as runs (RUNS): a look's one draw however many stretches it has, and the close
// views leave out more, 14 to 20% fewer triangles, the draws the same (tests/e2e/_cells767.mjs outside git); six without them)
const RUNS_OFF = typeof location !== 'undefined' && new URLSearchParams(location.search).get('wruns') === '0'
const CELL = typeof location === 'undefined' ? 0 : Number(new URLSearchParams(location.search).get('wcell')) || (WORLD_ASK === '1' ? 0 : RUNS_OFF ? 6 : 3)
/** (item 767) each look of the room's own one mesh, its stretches laid out one after another and drawn as they're in view (scene/render/
 * cellRuns): one draw for the look however much of the room is seen, and a close view still leaves out what it doesn't (`?wruns=0`: a mesh
 * for each stretch, as before) */
const RUNS = CELL > 0 && !RUNS_OFF
/** (item 767) the stretches the shadows' maps judge the room's merge by (whose sphere's too small to cast, or indoors for the sun's): six
 * across, the meshes the shadow pacer's rules were made on (item 724: the walls' and the floor's batches, 3.1 to 6.6 across, kept in the
 * sun's map, cast the building's shadow out of doors; judged a three-across stretch at a time, a wall by the room's open side would drop out
 * of it). A stretch is judged by the one of these it lies in (three across lie each in one) */
const SHADE_CELL = 6
const CENTRE = new THREE.Vector3()
/** (item 1483) an attribute's array let go of once it's on the graphics card: one function for them all, made once. One made in the merge's
 * loop, as it was, kept that loop's scope alive with the merged mesh, every piece's baked copy in it (its stretches' boxes are worked out in a
 * closure there too): 26 MB of the room's merges kept for nothing */
function letGoOnGpu(this: THREE.BufferAttribute) {
  (this as unknown as { array: unknown }).array = null
}
/** (item 1833) the pieces with pictures of their own drawn from pools of them, up to eight a draw (scene/render/picturePool); `?wpool=0`: each
 * look by itself, as before (to set the two side by side) */
const POOLED = typeof location !== 'undefined' && new URLSearchParams(location.search).get('wpool') !== '0'
/** whether a piece's points can go with any other's in a pool (none of its own asked for; no see-through in their colours) */
const poolable = (m: THREE.Mesh) => !keepAttrsOf(m).length && !((m.material as THREE.Material).vertexColors && m.geometry.attributes.color?.itemSize === 4)
/** a baked shape's numbers all plain ones of a kind (a model's may be packed, a colour's in bytes), so any goes with any */
function evenOut(g: THREE.BufferGeometry) {
  for (const [k, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) {
    if (a.array instanceof Float32Array && !a.normalized) continue
    const n = a.itemSize, x = new Float32Array(a.count * n)
    for (let i = 0; i < a.count; i++) for (let c = 0; c < n; c++) x[i * n + c] = a.getComponent(i, c)
    g.setAttribute(k, new THREE.BufferAttribute(x, n))
  }
}
/** a stretch's place in the order they're laid out: along the room's depth, then across */
const cellOrder = (a: string, b: string) => { const [ax, az] = a.split(',').map(Number), [bx, bz] = b.split(',').map(Number); return az - bz || ax - bx }

/** a mesh the room's merge can take: one material, opaque, drawn whole, nothing of its own done as it's drawn */
function mergeable(o: THREE.Object3D): o is THREE.Mesh {
  const m = o as THREE.Mesh
  if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || (m as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material)) return false
  if (m.userData.worldBatch || m.userData.noWorld || mergeState(m)) return false
  const g = m.geometry, mat = m.material as THREE.Material & { aoMap?: unknown; lightMap?: unknown }
  if (!g?.attributes.position || g.morphAttributes.position || g.drawRange.start !== 0 || g.drawRange.count !== Infinity) return false
  if (mat.transparent || mat.userData.noWorld || mat.aoMap || mat.lightMap || mat.visible === false) return false
  // (only what the eye's camera draws: on layer 0 (with the mirror's or not); a view's camera marker is on layer 5 but in the editor)
  if (!m.layers.isEnabled(0)) return false
  if (m.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender || mat.onBeforeRender !== THREE.Material.prototype.onBeforeRender) return false
  // (a hand-written shader only the ink lines' kind: drawn from inside out, its look all in its uniforms)
  if ((mat as THREE.ShaderMaterial).isShaderMaterial && mat.side !== THREE.BackSide) return false
  // (only the ink lines, asked so: drawn from inside out, a hand-written shader or a plain one)
  // (or what asks for it (userData.worldMerge: the signed wall's pieces, item 402: many small still pieces of one picture))
  if (INK_ONLY && !m.userData.worldMerge && !(mat.side === THREE.BackSide && ((mat as THREE.ShaderMaterial).isShaderMaterial || (mat as THREE.MeshBasicMaterial).isMeshBasicMaterial))) return false
  // (nor what fades as it comes between the camera and what's looked at (scene/OccluderFade: a lamp, the noren): its material's swapped for a
  // see-through copy then, and it was taken out of the merge each time, twice and left out; now never put in)
  for (let q = m.parent; q; q = q.parent) if (q.userData.fadeOccluder) return false
  return true
}
/** the group it's merged within: the nearest above it that's hidden as a whole now and then (userData.hideRoot: a wall hidden while the
 * camera's round behind it), its merge put under it and hidden with it; else the room */
function rootOf(o: THREE.Object3D, scene: THREE.Object3D) {
  for (let q = o.parent; q && q !== scene; q = q.parent) if (q.userData.hideRoot) return q
  return scene
}
/** what the renderer draws (hidden, a parent hides it with it) */
const drawable = (o: THREE.Object3D) => (o as THREE.Mesh).isMesh || (o as THREE.Sprite).isSprite || (o as THREE.Points).isPoints || (o as THREE.Line).isLine
const sameAt = (a: THREE.Matrix4, b: THREE.Matrix4) => { for (let i = 0; i < 16; i++) if (Math.abs(a.elements[i] - b.elements[i]) > 1e-6) return false; return true }
/** (item 767) turned and sized the same (a matrix's first three columns), wherever it is: moved along only, its normals in the merge (worked out
 * as it was merged, never written again) still right for it */
const sameTurn = (a: THREE.Matrix4, b: THREE.Matrix4) => {
  const x = a.elements, y = b.elements
  for (let c = 0; c < 12; c += 4) for (let i = c; i < c + 3; i++) if (Math.abs(x[i] - y[i]) > 1e-6) return false
  return true
}
/** (item 804) whether a merged-away mesh is still where it was merged: its world matrix not worked out again since it was last found so (its
 * mark the same), or set against where it was merged (some 970 a frame, every frame: each one's matrix set against it, a fifth of the
 * room's merge's own time a frame) */
const stillAt = (w: Watch) => {
  const mark = w.rec === null ? null : w.rec.mark
  if (mark !== null && mark === w.mark) return true
  if (!sameAt(w.m.matrixWorld, w.at)) return false
  w.mark = mark
  return true
}

/** an ink line's hull (scene/inkHull's: a shader drawn from inside out, each vertex pushed out along its normal by its width (uWidth) in the
 * piece's own units, before the piece's matrix) */
const isHull = (m: THREE.Material) => (m as THREE.ShaderMaterial).isShaderMaterial && m.side === THREE.BackSide && !!(m as THREE.ShaderMaterial).uniforms?.uWidth
/** how far a mesh's material pushes it out (a hull's width; 0 for anything else) */
const pushOf = (m: THREE.Material) => (isHull(m) ? ((m as THREE.ShaderMaterial).uniforms.uWidth.value as number) : 0)
/** a hull's shape pushed out as its shader pushes it (`w` along each vertex's normal, in its own units), to be merged so: its line in the
 * room's frame then exactly as wide as round the piece itself, however the piece is scaled */
function pushedOut(g: THREE.BufferGeometry, w: number) {
  const x = new THREE.BufferGeometry()
  for (const [k, a] of Object.entries(g.attributes)) x.setAttribute(k, a)
  if (g.index) x.setIndex(g.index)
  const pos = (g.attributes.position as THREE.BufferAttribute).clone(), nrm = g.attributes.normal as THREE.BufferAttribute | undefined
  if (nrm) for (let i = 0; i < pos.count; i++) {
    const nx = nrm.getX(i), ny = nrm.getY(i), nz = nrm.getZ(i), l = Math.hypot(nx, ny, nz) || 1
    pos.setXYZ(i, pos.getX(i) + (nx / l) * w, pos.getY(i) + (ny / l) * w, pos.getZ(i) + (nz / l) * w)
  }
  x.setAttribute('position', pos)
  return x
}
/** a hull's material with no width of its own (its shape's pushed out already, pushedOut): a copy of it (the same shader, so the same
 * program; its colour the same uniform), made once for each */
const FLAT_INK = new Map<THREE.Material, THREE.Material>()
function flatInk(mat: THREE.Material) {
  let c = FLAT_INK.get(mat)
  if (!c) {
    const sh = mat as THREE.ShaderMaterial
    const x = sh.clone()
    x.uniforms.uWidth = { value: 0 }
    if (sh.uniforms.uColor) x.uniforms.uColor = sh.uniforms.uColor
    FLAT_INK.set(mat, (c = x))
  }
  return c
}

/** what's watched of a merged mesh: where it was, its material and look as merged, its shape's version */
/** (`st`: its merge state, kept, as it's asked for each frame (the same object while it's in this build); `mark`: its world matrix's mark
 * when it was last found where it was merged (scene/render/hiddenMatrices' worldMark): the same, it hasn't been worked out again since, and
 * its matrix needn't be set against where it was merged) */
type Watch = { m: THREE.Mesh; at: THREE.Matrix4; mat: THREE.Material; colour: number; glow: number; geo: THREE.BufferGeometry; ver: number; layers: number
  st: MergeState | undefined; mark: number | null
  /** (item 767) its shape's points (the attribute, read each frame for its version without going through its shape's attributes, a shape of
   * their own for every kind of shape), and its record of its matrices (hiddenMatrices' markRecord: its mark read there, not on it) */
  pos: THREE.BufferAttribute; rec: { readonly mark: number } | null
  /** (item 767) where it stood at the last look while it was out of the merge (null: not looked at since it was taken out) */
  last: THREE.Matrix4 | null
  /** (item 767) what it's under as last found (inRoomOf): from its parent up to its end (the room, or the hideRoot it's merged within), not
   * with it; null: not found yet */
  up: THREE.Object3D[] | null; upEnd: THREE.Object3D | null
  /** (item 1833) the pool it's drawn from (its merged mesh; null: none, its look's own) and its place there; its shape's UVs' version */
  pool: THREE.Mesh | null; place: number; uv: number }
const uvOf = (g: THREE.BufferGeometry) => (g.attributes.uv as THREE.BufferAttribute | undefined)?.version ?? 0
/** (item 1833) how it's drawn no longer how it was merged: its colour or its glow, or, a pool's, whatever the pool doesn't follow */
const changed = (w: Watch) => (w.pool ? (strayed(w.mat, w.pool, w.place) || uvOf(w.geo) !== w.uv ? 'look' : '')
  : hexOf(w.mat, 'color') !== w.colour ? 'colour' : hexOf(w.mat, 'emissive') !== w.glow ? 'glow' : '')
// (item 767: its colour as it's kept, in the working space: three's own getHex turns it into sRGB first, a power for each of r, g and b, for
// each watched mesh every sixth frame (0.15% of a busy frame's work); a change shows as well in either)
const hexOf = (m: THREE.Material, k: 'color' | 'emissive') => ((m as THREE.MeshToonMaterial)[k] as THREE.Color | undefined)?.getHex(THREE.LinearSRGBColorSpace) ?? -1

/**
 * The room's meshes merged across it (item 367; scene/worldMerge): every LOOK_MS the room's meshes are looked over, and those in the same
 * place as at the last look (kept still), opaque and drawn whole, are merged, a mesh for each look they share (StaticBatch's keyOf: the
 * colour, pictures, finish, glow, depth's pull and shader's uniforms; and the shadows cast and taken, the draw order); theirs
 * hidden (worldMerge's mergeAway). Watched every frame after: one that moves, goes from the room, is hidden (by itself or what it's under), is
 * given another material or its colour or glow changes, or has its shape changed, is taken out of it on the spot (worldMerge's takeOut,
 * twice so and it's left out after); a quarter taken out, or the editor left, and it's made again. The editor on, it's all given back.
 * Nothing new to draw with (their own materials), nothing to point at (the originals are what the pointer finds), the same shadows.
 */
// (item 374: drawn again only as its own props change: it does its work in its frames and effects, and was drawn again with every redraw
// of the page or the scene, about three times a second, for nothing)
export const WorldBatch = memo(function WorldBatch() {
  const scene = useThree((s) => s.scene)
  // (item 804) what's merged away hidden to the renderer only (worldMerge's asDrawn): its drawing watched before anything's merged
  const gl = useThree((s) => s.gl)
  useEffect(() => { watchDrawing(gl) }, [gl])
  /** what's merged: its meshes (`base` of them as it was made, the rest added since) and what's watched */
  const built = useRef<{ meshes: THREE.Mesh[]; watch: Watch[]; base: number } | null>(null)
  const seen = useRef(new Map<THREE.Mesh, THREE.Matrix4>())
  /** since when each has kept still where it is */
  const since = useRef(new Map<THREE.Mesh, number>())
  const lastLook = useRef(0)
  const madeAt = useRef(0)
  const mountedAt = useRef(performance.now())
  const strikes = useRef(new WeakMap<THREE.Mesh, number>())
  /** (item 767) how many looks running the shop's been all in; what's been offered to be added already (a look of its own in its stretch,
   * nothing to merge it with, it was offered again every few seconds for nothing: 18 to 45 ms frames, 3.6 s apart, all day) */
  const loadedLooks = useRef(0)
  const tried = useRef(new WeakSet<THREE.Mesh>())
  /** (item 804) looks running each one taken out has been back where and as it was merged */
  const homeLooks = useRef(new WeakMap<THREE.Mesh, number>())
  const frame = useRef(0)
  const undo = useRef(() => {})
  undo.current = () => {
    const b = built.current
    if (!b) return
    built.current = null
    for (const m of b.meshes) { m.removeFromParent(); m.geometry.dispose(); dropPool(m) }
    for (const w of b.watch) giveBack(w.m)
    clearRoots()
    WORLD.dirty = true
    WORLD.changedAt = performance.now()
  }
  useEffect(() => () => undo.current(), [])
  /**
   * (item 804) what was taken out and is back where and as it was merged (a stool pushed home, a door or a fridge shut again, the till's drawer
   * in, a bottle back on its shelf), so through as many looks running as it must wait (worldMerge's `wait`: 3 at first, more for one that
   * comes and goes): drawn by its stretch of the merge again (worldMerge's putBack), as it was before it moved. Taken out for good, all that
   * came and went in an evening was drawn by itself from its first move on (busy, some 110 meshes, the stools, the doors and drawers, the
   * fridges' bottles); only with all that's drawn under it drawn by the merge too, or going back with it (hidden, it hides what's under it).
   * (item 767) Or moved along only and kept still there since the last look, turned and sized as it was merged (a stool pulled out to be sat
   * on, a door slid open): drawn by the merge where it stands (its positions written from there, its normals as they were, still right),
   * where it is from then on its place in the merge; the stools sat on all through business were drawn by themselves, 13 to 27 draws a frame
   * in a busy shop (tests/e2e/_slid767.mjs outside git)
   */
  const bringBack = (b: NonNullable<typeof built.current>) => {
    const ready = new Map<THREE.Mesh, Watch>()
    for (const w of b.watch) {
      const m = w.m, st = mergeState(m)
      if (!st || st.hidden || st.lifted) { w.last = null; continue }
      const here = sameAt(m.matrixWorld, w.at), still = w.last !== null && sameAt(m.matrixWorld, w.last)
      if (w.last) w.last.copy(m.matrixWorld)
      else w.last = m.matrixWorld.clone()
      const back = m.visible && m.material === w.mat && m.geometry === w.geo && (m.geometry.attributes.position as THREE.BufferAttribute).version === w.ver
        && m.layers.mask === w.layers && w.mat.visible !== false && !changed(w)
        && (here || (still && sameTurn(m.matrixWorld, w.at))) && inRoomOf(w, scene)
      if (!back) { homeLooks.current.delete(m); continue }
      const n = (homeLooks.current.get(m) ?? 0) + 1
      homeLooks.current.set(m, n)
      if (n >= (st.wait || HOME_LOOKS)) ready.set(m, w)
    }
    if (!ready.size) return
    for (let pass = 0; pass < 4; pass++) {
      let held = 0
      for (const m of ready.keys()) {
        let ok = true
        m.traverse((d) => { if (ok && d !== m && drawable(d) && !ready.has(d as THREE.Mesh) && !mergeState(d)?.hidden) ok = false })
        if (!ok) { ready.delete(m); held++ }
      }
      if (!held) break
    }
    for (const [m, w] of ready) {
      // (moved along: put back where it stands, and that its place from now on)
      const moved = !sameAt(m.matrixWorld, w.at)
      putBack(m, moved)
      if (moved) w.at.copy(m.matrixWorld)
      homeLooks.current.delete(m)
    }
  }
  /** `list` merged, a mesh for each look they share; `more`: added to what's merged (what's come in and kept still since), not made anew */
  const build = (list: THREE.Mesh[], more = false) => {
    if (!more) {
      WORLD.dirty = false
      WORLD.builds++
      WORLD.out = 0
      tried.current = new WeakSet()
    }
    /** (`pool`, item 1833: every piece its pool can draw, whatever its picture; else one look's) */
    type Group = { mat: THREE.Material; list: THREE.Mesh[]; cast: boolean; take: boolean; order: number; colours: boolean; root: THREE.Object3D; layers: number; plain: boolean; pool: boolean }
    const groups = new Map<string, Group>()
    /** (item 767) each mesh's stretch of the room, its look's mesh laid out stretch by stretch (RUNS) */
    const cellOf = new Map<THREE.Mesh, string>()
    /** (item 1581) the pieces the sun's map leaves out, each by itself as the shadow pacer would were it drawn by itself (indoorSun's
     * sunLeavesOutMesh: the room's furniture, the bar's batches; or `userData.sunless`): laid out after the rest of their stretch of the room,
     * in a stretch of their own the sun's map leaves out (cellRuns' `sunless`), whatever the sphere that stretch is judged by */
    const sunlessOf = new Set<THREE.Mesh>()
    for (const m of list) {
      if ((strikes.current.get(m) ?? 0) >= 2 || !mergeable(m) || !m.visible || !inRoom(m, scene)) continue
      // (a plain colour drawn with the material every plain colour drawn its way shares, its colour on its points (item 598): one draw a
      // stretch for all of them, where each colour was its own)
      const plain = plainShared(m.material as THREE.Material)
      const mat = plain ?? (m.material as THREE.Material)
      const root = rootOf(m, scene)
      // (and, the room's own (not a wall's), by the stretch of the room it's in (CELL across, x and z), so a close view leaves the rest out)
      let cell = ''
      if (CELL && root === scene) {
        if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere()
        const c = CENTRE.copy(m.geometry.boundingSphere!.center).applyMatrix4(m.matrixWorld)
        cell = `${Math.floor(c.x / CELL)},${Math.floor(c.z / CELL)}`
        if (RUNS && m.castShadow && (m.userData.sunless === true || sunLeavesOutMesh(m, c.x, c.y, c.z, m.geometry.boundingSphere!.radius * m.matrixWorld.getMaxScaleOnAxis()))) sunlessOf.add(m)
      }
      // (an ink hull's width left out of its look (item 598): each one's pushed out by its own as it's baked, the merged one drawn with none;
      // apart by width, the ink was 38 of the room's draws)
      // (item 1833: and what has a picture of its own with all the rest drawn as it is, dealt out into pools below)
      const kind = POOLED && !plain && !isHull(mat) && poolable(m) ? poolKind(mat) : null
      const pool = kind !== null && poolReady(kind)
      const look = pool ? kind : isHull(mat) ? keyOf(mat).replace(/\|uWidth=[^|]*/, '') : keyOf(mat)
      if (RUNS && cell) cellOf.set(m, cell)
      const key = `${look}|${m.renderOrder}|${m.castShadow}|${m.receiveShadow}|${root.uuid}|${RUNS ? '' : cell}|L${m.layers.mask}`
      const g = groups.get(key) ?? { mat, list: [], cast: m.castShadow, take: m.receiveShadow, order: m.renderOrder, colours: !!(mat as THREE.MeshToonMaterial).vertexColors, root, layers: m.layers.mask, plain: !!plain, pool }
      g.list.push(m)
      groups.set(key, g)
    }
    // (merged away only with every mesh under it merged too (or merged already): the renderer draws nothing under what it's hidden, and a
    // hull left out (alone in its look) went with its piece, its line gone; a look left with one, not merged at all, and so on round)
    const going = new Set<THREE.Mesh>()
    for (let pass = 0; pass < 4; pass++) {
      going.clear()
      for (const g of groups.values()) if (g.list.length >= 2) for (const m of g.list) going.add(m)
      let held = 0
      for (const g of groups.values()) {
        if (g.list.length < 2) continue
        const keep = g.list.filter((m) => {
          let ok = true
          m.traverse((d) => { if (ok && d !== m && (d as THREE.Mesh).isMesh && !going.has(d as THREE.Mesh) && !mergeState(d)?.hidden) ok = false })
          return ok
        })
        held += g.list.length - keep.length
        g.list = keep
      }
      if (!held) break
    }
    const made: THREE.Mesh[] = []
    const watch: Watch[] = []
    // (item 1833) what's to be one draw each: a look's own, or a pool's looks (`looks`: each one's pieces, by its place) near each other. Every
    // piece of a pool's goes into one (a last draw of a single piece too: what's under it may count on it)
    const draws: (Group & { looks: THREE.Mesh[][] | null })[] = []
    for (const g of groups.values()) {
      if (g.list.length < 2) continue
      if (!g.pool) { draws.push({ ...g, looks: null }); continue }
      const looks = new Map<string, { list: THREE.Mesh[]; at: THREE.Vector3 }>()
      for (const m of g.list) {
        const k = keyOf(m.material as THREE.Material), x = looks.get(k) ?? { list: [], at: new THREE.Vector3() }
        if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere()
        x.list.push(m)
        x.at.add(CENTRE.copy(m.geometry.boundingSphere!.center).applyMatrix4(m.matrixWorld))
        looks.set(k, x)
      }
      if (looks.size === 1) { draws.push({ ...g, looks: null }); continue }
      for (const x of looks.values()) x.at.divideScalar(x.list.length)
      for (const some of deal([...looks.values()])) draws.push({ ...g, list: some.flatMap((x) => x.list), looks: some.map((x) => x.list) })
    }
    for (const g of draws) {
      const placeOf = new Map<THREE.Mesh, number>()
      g.looks?.forEach((l, i) => { for (const m of l) placeOf.set(m, i) })
      // (item 767: laid out stretch by stretch of the room, each stretch's run of points one after another; the same order within one)
      // (item 1581: and within each, the pieces the sun's map leaves out after the rest)
      if (RUNS && g.root === scene) g.list.sort((a, b) => cellOrder(cellOf.get(a) ?? '0,0', cellOf.get(b) ?? '0,0') || Number(sunlessOf.has(a)) - Number(sunlessOf.has(b)))
      // (in its root's frame: under the wall it's on, it goes where the wall goes)
      g.root.updateWorldMatrix(true, false)
      const toRoot = g.root === scene ? null : new THREE.Matrix4().copy(g.root.matrixWorld).invert()
      // (an ink hull pushed out as its shader would, each by its own width in its own units, and drawn with no width of its own)
      const hull = isHull(g.mat)
      const geos = g.list.map((m) => {
        m.updateWorldMatrix(true, false)
        const push = pushOf(m.material as THREE.Material)
        const own = push ? pushedOut(m.geometry, push) : m.geometry
        const x = bakeable(own, toRoot ? new THREE.Matrix4().multiplyMatrices(toRoot, m.matrixWorld) : m.matrixWorld, keepAttrsOf(m))
        if (g.looks) { evenOut(x); x.setAttribute('jgsPic', new THREE.BufferAttribute(new Float32Array(x.attributes.position.count).fill(placeOf.get(m)!), 1)) }
        // (a plain colour's on its points; the shared material's already plain colours have theirs)
        // (asked of each mesh, not its look's first: a look begun by a piece already on the shared material (plainColours) took the plain
        // colours after it as white (the room's rim, a book under the till, the first try))
        if (!(m.material as THREE.MeshToonMaterial).vertexColors && plainShared(m.material as THREE.Material)) colourVertices(x, (m.material as THREE.MeshToonMaterial).color)
        // (colours on the points only where the material reads them (white where it does and they've none): mismatched, they won't merge)
        if (!g.colours && x.attributes.color) x.deleteAttribute('color')
        if (g.colours && !x.attributes.color) x.setAttribute('color', new THREE.BufferAttribute(new Float32Array(x.attributes.position.count * 3).fill(1), 3))
        return x
      })
      const counts = geos.map((x) => x.attributes.position.count)
      // (item 767) each stretch's run and box (the box round its pieces as they're baked, in the look's mesh's frame), and which stretch each
      // piece is in; kept with the mesh only where it spans more than one
      const cellIx: number[] = []
      let runs: { first: number[]; count: number[]; box: number[]; key: string[]; sun: number[] } | null = null
      if (RUNS && g.root === scene) {
        runs = { first: [], count: [], box: [], key: [], sun: [] }
        let at = 0, last: string | undefined, lastSun = false
        g.list.forEach((m, i) => {
          const c = cellOf.get(m) ?? '0,0', sun = sunlessOf.has(m)
          if (c !== last || sun !== lastSun) {
            last = c; lastSun = sun
            runs!.first.push(at); runs!.count.push(0); runs!.box.push(Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity); runs!.key.push(c); runs!.sun.push(sun ? 1 : 0)
          }
          const k = runs!.first.length - 1
          runs!.count[k] += counts[i]
          at += counts[i]
          cellIx.push(k)
          const x = geos[i]
          x.computeBoundingBox()
          const bb = x.boundingBox!, b = runs!.box, o = 6 * k
          b[o] = Math.min(b[o], bb.min.x); b[o + 1] = Math.min(b[o + 1], bb.min.y); b[o + 2] = Math.min(b[o + 2], bb.min.z)
          b[o + 3] = Math.max(b[o + 3], bb.max.x); b[o + 4] = Math.max(b[o + 4], bb.max.y); b[o + 5] = Math.max(b[o + 5], bb.max.z)
        })
        if (runs.first.length < 2) runs = null
      }
      const more = keptExtras(geos)
      const geo = mergeGeometries(geos)
      letGoOf(geos)
      if (!geo) continue
      // (its normals, UVs and colours let go of once they're on the graphics card; (item 1520) its positions too, a stretch written again (a
      // part drawn in, put back) going straight to their buffer there (worldMerge's positionsOnGpu). Its bounds worked out first, while its
      // positions are here: the renderer culls it by its sphere, and a box asked of what it's under (Box3's setFromObject) takes its box)
      geo.computeBoundingBox()
      geo.computeBoundingSphere()
      for (const k of ['normal', 'uv', 'color', ...more]) (geo.attributes[k] as THREE.BufferAttribute | undefined)?.onUpload(letGoOnGpu)
      const pos = geo.attributes.position as THREE.BufferAttribute
      pos.onUpload(positionsOnGpu(gl.getContext() as WebGL2RenderingContext))
      const pool = g.looks ? poolMesh(geo, g.looks.map((l) => l.map((m) => m.material as THREE.Material))) : null
      const mesh = pool ? pool.mesh : new THREE.Mesh(geo, hull ? flatInk(g.mat) : g.mat)
      if (more.length) mesh.userData.keepAttrs = more
      mesh.name = 'world-batch'
      mesh.castShadow = g.cast
      mesh.receiveShadow = g.take
      mesh.renderOrder = g.order
      mesh.raycast = NO_RAY
      mesh.matrixAutoUpdate = false
      mesh.userData.worldBatch = true
      mesh.layers.mask = g.layers
      g.root.add(mesh)
      mesh.updateMatrixWorld(true)
      made.push(mesh)
      const total = geo.attributes.position.count
      if (runs) {
        // (and the sphere each stretch's shadows are judged by: three's for a mesh of what's in its SHADE_CELL stretch of the look (the box
        // round that's middle, out to its farthest point), as the shadow pacer judged such a mesh (too small to cast, or indoors for the sun's))
        const sphere = new Float32Array(4 * runs.first.length), p = geo.attributes.position.array as Float32Array
        const shade = new Map<string, number[]>()
        runs.key.forEach((key, k) => {
          const [x, z] = key.split(',').map(Number), s = `${Math.floor((x * CELL) / SHADE_CELL)},${Math.floor((z * CELL) / SHADE_CELL)}`
          const list = shade.get(s) ?? []
          list.push(k)
          shade.set(s, list)
        })
        for (const list of shade.values()) {
          const b = runs.box
          let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity
          for (const k of list) {
            const o = 6 * k
            x0 = Math.min(x0, b[o]); y0 = Math.min(y0, b[o + 1]); z0 = Math.min(z0, b[o + 2])
            x1 = Math.max(x1, b[o + 3]); y1 = Math.max(y1, b[o + 4]); z1 = Math.max(z1, b[o + 5])
          }
          const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2
          let far = 0
          for (const k of list) {
            for (let v = runs.first[k], end = v + runs.count[k]; v < end; v++) {
              const dx = p[3 * v] - cx, dy = p[3 * v + 1] - cy, dz = p[3 * v + 2] - cz
              far = Math.max(far, dx * dx + dy * dy + dz * dz)
            }
          }
          for (const k of list) sphere.set([cx, cy, cz, Math.sqrt(far)], 4 * k)
        }
        CELLS.set(mesh, { first: Int32Array.from(runs.first), count: Int32Array.from(runs.count), box: Float32Array.from(runs.box), sphere, total,
          sunless: runs.sun.includes(1) ? Uint8Array.from(runs.sun) : undefined })
      }
      let from = 0
      g.list.forEach((m, i) => {
        const n = counts[i]
        const place = pool ? placeOf.get(m)! : -1
        const span: WorldSpan = { mesh, from, n, src: m, toRoot, push: pushOf(m.material as THREE.Material), cell: runs ? cellIx[i] : -1, slot: pool?.slots[place] }
        from += n
        const mat = m.material as THREE.Material
        watch.push({ m, at: m.matrixWorld.clone(), mat, colour: hexOf(mat, 'color'), glow: hexOf(mat, 'emissive'), geo: m.geometry, ver: (m.geometry.attributes.position as THREE.BufferAttribute).version, layers: m.layers.mask, st: undefined, mark: worldMark(m), last: null, pos: m.geometry.attributes.position as THREE.BufferAttribute, rec: markRecord(m), up: null, upEnd: null,
          pool: pool ? mesh : null, place, uv: uvOf(m.geometry) })
        mergeAway(m, span)
      })
    }
    const b = built.current
    // (an add counted only as something's merged by it (item 767))
    if (more && made.length) WORLD.adds++
    if (more && b) { b.meshes.push(...made); b.watch.push(...watch) }
    else built.current = made.length ? { meshes: made, watch, base: made.length } : null
  }
  useFrame(() => {
    // (item 767: the matrix pass's still groups gone into a frame in three only while the editor's off: hiddenMatrices' STILL)
    STILL.on = !HOVER.paused
    if (OFF) return
    frame.current++
    // (the editor on: everything as it is, to be picked and moved)
    if (HOVER.paused) { if (built.current) undo.current(); return }
    const b = built.current
    if (b) {
      // ---- what's merged, watched: anything changed taken out on the spot
      // (item 1833: half of it each frame, turn about: some three thousand pieces looked at were 0.65 ms of every frame, 1.6 on a weak laptop. One
      // that's begun to move leaves the merge a frame later, and its place in it holds still that long)
      const f = frame.current
      for (let i = f % 2; i < b.watch.length; i += 2) {
        const w = b.watch[i], m = w.m
        const st = w.st ?? (w.st = mergeState(m))
        if (!st?.hidden || st.lifted) continue
        const gone = m.material !== w.mat ? 'material' : m.geometry !== w.geo || w.pos.version !== w.ver ? 'shape'
          : !stillAt(w) ? 'moved' : m.layers.mask !== w.layers ? 'layers'
            // (and, a few at a time, whether its shape's points are the same attribute still, it's still in the room and shown, and its colour
            // and glow as they were)
            : (i + f) % 6 !== 0 ? '' : w.geo.attributes.position !== w.pos ? 'shape' : !inRoomOf(w, scene) || w.mat.visible === false ? 'hidden'
              : changed(w)
        if (gone) { takeOut(m, gone); strikes.current.set(m, (strikes.current.get(m) ?? 0) + 1) }
      }
    }
    // ---- the room looked over now and then: what's kept still since the last look
    const now = performance.now()
    // (the veil lifting and nothing made yet (worldMerge's veilLifting, item 767): looked over now, not at the next look's time)
    const forced = WORLD.lifting && !b
    const soon = !madeAt.current && laterSeen() && laterPending() <= 1 && sceneDrawn()
    if (now - lastLook.current < (soon ? FIRST_LOOK_MS : LOOK_MS) && !forced) return
    lastLook.current = now
    WORLD.lifting = false
    // ---- (item 804) taken out and back where and as it was merged: drawn by the merge again
    if (b && !WORLD.dirty) {
      const t0 = import.meta.env.DEV ? performance.now() : 0
      bringBack(b)
      if (import.meta.env.DEV) WORLD.backMs = (WORLD.backMs ?? 0) + performance.now() - t0
      // (item 767) the roots (groups all merged away below, hidden while drawn) found again, something under one having changed since
      if (rootsToFind()) {
        const r0 = import.meta.env.DEV ? performance.now() : 0
        findRoots(scene)
        if (import.meta.env.DEV) { WORLD.rootsMs = (WORLD.rootsMs ?? 0) + performance.now() - r0; WORLD.rootsN = (WORLD.rootsN ?? 0) + 1 }
      }
    }
    const was = seen.current, next = new Map<THREE.Mesh, THREE.Matrix4>(), keep: THREE.Mesh[] = []
    const wasSince = since.current, nextSince = new Map<THREE.Mesh, number>()
    // (what's drawn by itself: not into what's merged away, as before it read as shown to the rest of the game)
    asDrawn(() => scene.traverseVisible((o) => {
      if (!mergeable(o)) return
      const at = was.get(o)
      if (at && sameAt(at, o.matrixWorld)) keep.push(o)
      const still = !!at && sameAt(at, o.matrixWorld)
      next.set(o, still ? at : o.matrixWorld.clone())
      nextSince.set(o, still ? (wasSince.get(o) ?? now) : now)
    }))
    seen.current = next
    since.current = nextSince
    // (the shop all in this look: the loading veil's own test (ui/LoadingScreen), item 767)
    const loaded = !useProgress.getState().active && laterPending() === 0 && laterSeen() && sceneDrawn()
    loadedLooks.current = loaded ? loadedLooks.current + 1 : 0
    // (come into the room and kept still since it was made (the room still loading, a piece put down): merged on their own and added to it, what's
    // merged left as it is (made again whole each time, it was made thirteen times in its first two minutes as the room loaded, each a hitch:
    // every piece in the room baked again); made again whole only once what's added has come to half as many meshes as it was made with)
    // (added only what's kept still a while (SETTLED_MS): not what's only set down a moment)
    // (and only as ADD_MIN of it are new since the last offer (item 767): what's alone in its look in its stretch had nothing to merge with and
    // was offered again every look past ADD_MS, a 18 to 45 ms frame each 3.6 s; offered again with the new, which it might go with)
    const settled = b ? keep.filter((o) => now - (nextSince.get(o) ?? now) >= SETTLED_MS) : keep
    if (b && !WORLD.dirty && settled.length >= ADD_MIN && now - madeAt.current > ADD_MS && !anyLit()) {
      let fresh = 0
      for (const m of settled) if (!tried.current.has(m)) fresh++
      if (fresh >= ADD_MIN) {
        for (const m of settled) tried.current.add(m)
        build(settled, true)
        madeAt.current = now
        return
      }
    }
    // ---- grown too far from what it was made as: made again whole (item 598, the Tester window's three days: what came in and kept still
    // since was added as merges of its own and never folded back, and what was taken out stayed in the old merges drawn in to a point, so the
    // room's merge grew some 44 meshes a day (227 to 315 in three), the draws some 200 a day, the frames 60 to 54; the line above always said
    // "made again whole once what's added has come to half", but nothing did). Made again once what's added is a fifth of what it was made
    // with while the game stands still (the day's summary: the hitch of making it unseen), or half of it whatever; or a quarter taken out,
    // only while it stands still (taken out goes on all the time while the shop runs: a first try made it again five times in four minutes,
    // the room unmerged meanwhile, 1,800 draws). (item 1570: standing still, a dozen added or a fifth, whichever's fewer: a day's business
    // added 37 to 188, short of a fifth, and the closed room kept them: worldMerge's remakeWhole)
    if (b && !WORLD.dirty) {
      const added = b.meshes.length - b.base
      if (remakeWhole(added, b.base, WORLD.out, b.watch.length, paused())) { WORLD.dirty = true; WORLD.changedAt = now }
    }
    // ---- to be made again (a quarter taken out, much new, the editor left): given back first, and made again once what's given back has kept
    // still through two looks (looked at while merged, it was hidden, and none of it counted as still)
    if (b && WORLD.dirty) { undo.current(); seen.current = new Map(); since.current = new Map(); return }
    // ---- made once something's kept still and nothing's lit by the pointer just now
    // (the first time not before the shop's all in, through two looks (item 767: made at two hundred kept still, or twenty seconds on, what
    // came in after it (the sink, the shrine, the till, the cats at the door, ...) waited 30 s and was merged on its own only as 24 or more
    // of it had, fewer never: the overview's draws 934 to 1,008 by which came in first); FIRST_BY_MS whatever)
    // (or at once as the veil's ready to lift)
    if (!b && keep.length > 1 && (loadedLooks.current >= 2 || (forced && loaded) || now - mountedAt.current > FIRST_BY_MS) && !anyLit()) {
      build(keep)
      madeAt.current = now
    }
  })
  return null
})
