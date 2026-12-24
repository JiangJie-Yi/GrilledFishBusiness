import * as THREE from 'three'
import { PART } from '@/game/system/frameCost'
import { hookRender } from '@/scene/kit/sceneHook'
import { CELLS } from './cellRuns'
import { partIs } from './frameWatch'
import { WHITE_MAP } from './materialNormalize'
import { bareOf, bareTemplate } from './picturePool'
import { ROOM_TURNS } from './worldMerge'

/**
 * (item 1833, the owner's 「希望在各個平台的 PC 或筆電上都可以跑得很流暢」) What stands still behind the still room isn't drawn while the camera stands
 * still. The overview looks down into the shop past its front, its counters and its walls: open with a crowd, of 875 draws a frame 159 left
 * no dot in the picture for the room's merge alone standing before them (the washrooms' fittings, the drinks fridges' insides, the sink's
 * bins, what's under the counters), and each cost the processor as much as one that's seen.
 *
 * Once the camera's been still a moment, what's drawn is noted; what's still where it was a moment later is asked of the graphics card (an
 * occlusion query: whether any dot of its shape would show) against the depths of the room's merge alone. Not against the finished picture, as
 * the door's camera asks (seenOnly): someone standing before a thing walks off, and it would come in late. Asked in the canvas's own buffer,
 * once its picture's drawn (its depths cleared and the room's laid in them, cut out by its pictures where it is in the picture, nothing written
 * to its colours): the same size, the same samples to each dot, so the answer's the picture's own. By its shape, not by its look: a glow that's
 * out just now, a sheet nothing's written on yet, leaves no dot in the picture either, and it would be left out as it came on. What wouldn't
 * show is left out from the next frame on, till
 *   - the camera moves, or the canvas's size or what floor's drawn changes: everything's drawn again in that same frame;
 *   - it moves, or its shape or material changes: it's drawn again in that same frame;
 *   - a piece of the room is taken out of the merge (a door opened, a stool pulled out): what's behind where it stood is;
 *   - it shows after all when it's asked about again, every so often (a sign of the room painted anew, holes in it now).
 * Nothing's kept by name or place. Not asked about: people (they move), what a shader of its own moves or lays over everything, lines and
 * sprites. The mirrors, the door's camera and the shadows draw everything as ever (another camera). `?behind=0`: off, to set the two side by side
 */
const OFF = typeof location !== 'undefined' && new URLSearchParams(location.search).get('behind') === '0'
/** how long the camera's been still before what's drawn is noted; how long that must keep still before it's asked about; how often what's
 * come or moved since is noted; how often, at most, what showed is asked about again after the room's been filled in, and what's left out is
 * (ms) */
const REST_MS = 350, SETTLE_MS = 450, LOOK_MS = 4000, AGAIN_MS = 20000
/** how many things are asked about in a frame, at most (each a draw more, and the room's once more in every such frame) */
const ASK_N = 160

type Args = Parameters<THREE.WebGLRenderer['renderBufferDirect']>
type Geometry = Args[2]
type Material = THREE.Material & { isShaderMaterial?: boolean; alphaTest: number; displacementMap?: unknown; wireframe?: boolean }
/** a thing as it was when it was asked about: where, its shape and how much of it, its material */
type Was = { at: number[]; geometry: Geometry; material: THREE.Material; side: THREE.Side; points: number; order: number; from: number; count: number; copies: number; placed: number }
type Due = { object: THREE.Object3D; was: Was }

const pointsOf = (g: Geometry) => { const p = g.attributes.position as THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined; return p === undefined ? -1 : 'data' in p ? p.data.version : p.version }
const wasOf = (o: THREE.Object3D, geometry: Geometry, material: THREE.Material): Was => {
  const i = o as THREE.InstancedMesh, inst = i.isInstancedMesh === true
  return { at: o.matrixWorld.elements.slice(), geometry, material, side: material.side, points: pointsOf(geometry), order: geometry.index?.version ?? -1, from: geometry.drawRange.start, count: geometry.drawRange.count,
    copies: inst ? i.count : 0, placed: inst ? i.instanceMatrix.version : 0 }
}
const still = (w: Was, o: THREE.Object3D, geometry: Geometry, material: THREE.Material) => {
  if (w.geometry !== geometry || w.material !== material || w.side !== material.side || !material.depthTest) return false
  if (w.points !== pointsOf(geometry) || w.order !== (geometry.index?.version ?? -1) || w.from !== geometry.drawRange.start || w.count !== geometry.drawRange.count) return false
  const i = o as THREE.InstancedMesh
  if (i.isInstancedMesh === true && (w.copies !== i.count || w.placed !== i.instanceMatrix.version)) return false
  const a = w.at, b = o.matrixWorld.elements
  for (let k = 0; k < 16; k++) if (a[k] !== b[k]) return false
  return true
}
const plainCompile = THREE.Material.prototype.onBeforeCompile
/** three's own way with a shape's points (a shader changed only in its colours says so: `userData.fixedPoints`) */
const asShaped = (m: Material) => !m.isShaderMaterial && (m.onBeforeCompile === plainCompile || !!m.userData.fixedPoints) && !m.displacementMap && !m.wireframe
/** an ink line: its shape pushed out by a width that's always the same, one colour all over */
const isInk = (m: Material) => !!m.isShaderMaterial && m.side === THREE.BackSide && !m.transparent && !!(m as unknown as THREE.ShaderMaterial).uniforms?.uWidth
/** what can be asked about: one mesh in one material, its points where its shape has them, behind what's nearer as anything is */
function askable(o: THREE.Object3D, g: Geometry, m: Material) {
  const s = o as THREE.SkinnedMesh
  return s.isMesh === true && !s.isSkinnedMesh && !(o as THREE.BatchedMesh).isBatchedMesh && !g.morphAttributes.position && !Array.isArray(s.material)
    && m.depthTest && m.depthFunc === THREE.LessEqualDepth && !m.stencilWrite && (asShaped(m) || isInk(m))
}
/** what stands in the way: the room's merge, what of it is solid (but where its picture's clear all through: laid so, ROOM; not cut out by
 * another picture, nor by its points' own) */
const inTheWay = (o: THREE.Object3D, m: Material) => o.userData.worldBatch === true && !m.transparent && m.depthWrite && m.depthTest && !(m.alphaTest > 0.002) && !m.alphaHash
  && m.side !== THREE.BackSide && asShaped(m) && !((m as THREE.MeshBasicMaterial).map?.channel) && !(m as THREE.MeshBasicMaterial).alphaMap
  && !(m.vertexColors && (o as THREE.Mesh).geometry.attributes.color?.itemSize === 4)
const shownIn = (o: THREE.Object3D, scene: THREE.Object3D) => { let q: THREE.Object3D | null = o; while (q !== null && q !== scene) { if (!q.visible) return false; q = q.parent } return q === scene }

/** a shape by itself: what's asked about, all of it solid whatever it's made of (the many copies of an instanced one with a program of its own) */
const bare = (name: string) => new THREE.MeshBasicMaterial({ name, colorWrite: false, map: WHITE_MAP, alphaTest: 0.002 })
const BARE = bare('BehindRoom'), BARE_COPIES = bare('BehindRoomCopies')
/** and the room laid in the depths, cut out by its picture where it has clear spots (two of them by turns: three sends a material's picture only
 * as it goes over from another material) */
const ROOM = [bare('BehindRoomLaid0'), bare('BehindRoomLaid1')]
/** a mesh in each, for their programs to be made with the rest as the page loads (scene/render/Prewarm) */
export function behindRoomTemplates(): THREE.Mesh[] {
  const g = new THREE.PlaneGeometry(1, 1), copies = new THREE.InstancedMesh(g, BARE_COPIES, 1)
  copies.setColorAt(0, new THREE.Color(1, 1, 1))
  return [new THREE.Mesh(g, BARE), copies, ...ROOM.map((m) => new THREE.Mesh(g, m)), bareTemplate()]
}

/** how many draws were left out of the last frame, how many things are behind the room just now; how many times all were put back, and asked. `short`:
 * what's kept of the room (scene/render/keptRoom) isn't among what's drawn this frame; `wants`: it's to be in the next one, for the room to be noted */
export const BEHIND = { left: 0, hidden: 0, resets: 0, asked: 0, off: false, short: false, wants: false }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __behind: BEHIND })

const KEY = Symbol.for('jgs-behind-room')
/** installed once, as the renderer's made */
export function leaveOutHidden(r: THREE.WebGLRenderer) {
  const own = r as unknown as Record<symbol, boolean>
  if (OFF || own[KEY]) return
  own[KEY] = true
  const ctx = r.getContext() as WebGL2RenderingContext
  const draw = r.renderBufferDirect.bind(r), render = r.render.bind(r)
  /** the camera the picture's being drawn with (null: not in it), its first draw still to come (`fresh`), and the scene it's of */
  let eye: THREE.Camera | null = null, fresh = false
  let main: THREE.Object3D | null = null
  /** the view as it came to rest: the camera's two matrices, its layers, the canvas's size */
  const view = new Float64Array(35)
  let lookAt = 0, noting = false, notedAt = 0
  /** when what's left out was last asked about again, and whether it's being noted for that now */
  let againAt = 0, again = false
  const hidden = new Map<THREE.Object3D, Was>()
  /** what's been asked about and shows, as it was; when it was last let go of, and whether the room's been filled in since */
  let seen = new WeakMap<THREE.Object3D, Was>(), seenAny = false, seenAt = 0, filled = false
  const due: Due[] = []
  /** the room as it was last noted; its meshes known, and whether one's new */
  const room: { mesh: THREE.Mesh; geometry: Geometry; material: THREE.Material; side: THREE.Side }[] = []
  let known = new WeakSet<THREE.Object3D>(), grown = false
  /** the questions not answered yet (`live`: false once the room's changed since it was asked, the answer no longer to be gone by) */
  const open: (Due & { q: WebGLQuery; live: boolean })[] = [], free: WebGLQuery[] = []

  const forget = (now: number) => { if (seenAny) { seen = new WeakMap(); seenAny = false } seenAt = now; filled = false }
  /** everything drawn again, as nothing had been asked */
  const all = (now: number) => {
    if (hidden.size) { hidden.clear(); BEHIND.resets++ }
    forget(now); againAt = now
    due.length = 0; room.length = 0; known = new WeakSet(); grown = false
    for (const a of open) a.live = false
    lookAt = now + REST_MS
  }
  /** whether the view's as it came to rest; kept as it is now if not */
  const sameView = (camera: THREE.Camera) => {
    const p = camera.projectionMatrix.elements, v = camera.matrixWorldInverse.elements, c = r.domElement
    let same = view[32] === camera.layers.mask && view[33] === c.width && view[34] === c.height
    for (let i = 0; same && i < 16; i++) if (Math.abs(view[i] - p[i]) > 1e-7 || Math.abs(view[16 + i] - v[i]) > 1e-6) same = false
    if (same) return true
    for (let i = 0; i < 16; i++) { view[i] = p[i]; view[16 + i] = v[i] }
    view[32] = camera.layers.mask; view[33] = c.width; view[34] = c.height
    return false
  }
  /** whether the room still stands as it was noted, all of it, and as solid */
  const roomStands = () => {
    for (let i = 0; i < room.length; i++) { const b = room[i]; if (b.mesh.material !== b.material || b.mesh.geometry !== b.geometry || b.material.transparent || !shownIn(b.mesh, main!)) return false }
    return true
  }

  const P = new THREE.Vector3(), BOX = new THREE.Box3(), SPH = new THREE.Sphere()
  type Rect = [number, number, number, number]
  /** a box's place on the picture (its corners', -1 to 1); all of it, if some of it's behind the camera */
  const onPicture = (b: THREE.Box3, camera: THREE.Camera): Rect => {
    const o: Rect = [1, 1, -1, -1]
    for (let i = 0; i < 8; i++) {
      P.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(camera.matrixWorldInverse)
      if (P.z > -0.05) return [-1, -1, 1, 1]
      P.applyMatrix4(camera.projectionMatrix)
      o[0] = Math.min(o[0], P.x); o[1] = Math.min(o[1], P.y); o[2] = Math.max(o[2], P.x); o[3] = Math.max(o[3], P.y)
    }
    return o
  }
  const boxOf = (o: THREE.Object3D, g: Geometry) => {
    const i = o as THREE.InstancedMesh
    if (i.isInstancedMesh === true) { i.computeBoundingSphere(); SPH.copy(i.boundingSphere!) } else { if (!g.boundingSphere) g.computeBoundingSphere(); SPH.copy(g.boundingSphere!) }
    return SPH.applyMatrix4(o.matrixWorld).getBoundingBox(BOX)
  }
  /** a piece of the room gone from where it stood: what's behind that part of the picture drawn again, and asked about afresh at the next look */
  const opened = (mesh: THREE.Mesh, cell: number, camera: THREE.Camera) => {
    const c = CELLS.get(mesh)
    if (c && cell >= 0) { const b = c.box, o = 6 * cell; BOX.min.set(b[o], b[o + 1], b[o + 2]); BOX.max.set(b[o + 3], b[o + 4], b[o + 5]); BOX.applyMatrix4(mesh.matrixWorld) } else boxOf(mesh, mesh.geometry)
    const at = onPicture(BOX, camera)
    for (const [o, w] of hidden) {
      const b = onPicture(boxOf(o, w.geometry), camera)
      if (b[0] <= at[2] && b[2] >= at[0] && b[1] <= at[3] && b[3] >= at[1]) hidden.delete(o)
    }
    for (const a of open) a.live = false
  }

  const answers = () => {
    let keep = 0
    for (const a of open) {
      if (!ctx.getQueryParameter(a.q, ctx.QUERY_RESULT_AVAILABLE)) { open[keep++] = a; continue }
      if (a.live) { if (ctx.getQueryParameter(a.q, ctx.QUERY_RESULT)) { seen.set(a.object, a.was); seenAny = true; hidden.delete(a.object) } else hidden.set(a.object, a.was) }
      free.push(a.q)
    }
    open.length = keep
  }

  /** a picture's first draw: the camera, the room and what's been taken out of it as this picture has them, all that changes them before it done
   * (the scene's own callbacks, the merge letting go of what its code has hidden) */
  const begin = (camera: THREE.Camera) => {
    const now = performance.now(), turns = ROOM_TURNS
    if (!sameView(camera) || BEHIND.off || turns.many || !roomStands()) all(now)
    else {
      if (hidden.size || open.length) for (let i = 0; i + 1 < turns.taken.length; i += 2) opened(turns.taken[i] as THREE.Mesh, turns.taken[i + 1] as number, camera)
      // (one put back in the merge where it stands now: its mesh, if that was all behind the rest, may show; what showed past where it was
      // away may be behind it again, asked about again by and by)
      if (turns.filled) { filled = true; for (const o of hidden.keys()) if (o.userData.worldBatch) hidden.delete(o); for (const a of open) if (a.object.userData.worldBatch) a.live = false }
    }
    turns.taken.length = 0; turns.many = false; turns.filled = false
    if (open.length) answers()
    BEHIND.left = 0
    BEHIND.hidden = hidden.size
    // (more of the room merged since what shows was asked about (it's made some while after the page loads): that all asked about again)
    if (grown) { grown = false; if (seenAny) { forget(now); due.length = 0; lookAt = now } }
    if (BEHIND.off || due.length || open.length || now < lookAt) return
    if ((BEHIND.wants = BEHIND.short)) return
    if (filled && now - seenAt > AGAIN_MS) forget(now)
    // (what's gone from the scene meanwhile let go of)
    for (const o of hidden.keys()) if (!shownIn(o, main!)) hidden.delete(o)
    noting = true; notedAt = now; lookAt = now + LOOK_MS; room.length = 0
    again = now - againAt > AGAIN_MS
    if (again) againAt = now
  }

  const place = (o: THREE.Object3D, camera: THREE.Camera) => { o.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, o.matrixWorld); o.normalMatrix.getNormalMatrix(o.modelViewMatrix) }
  /** those noted a while ago and still where they were, asked about: within the picture's drawing still, its lamps' state three's (as seenOnly's) */
  const ask = (camera: THREE.Camera) => {
    if (noting || grown || !due.length || performance.now() - notedAt < SETTLE_MS || r.getRenderTarget() !== null) return
    const now: Due[] = []
    while (due.length && now.length < ASK_N) {
      const d = due.pop()!, m = d.object as THREE.Mesh
      if (still(d.was, m, m.geometry, m.material as THREE.Material) && shownIn(m, main!)) now.push(d)
    }
    if (!now.length) return
    const { color, depth } = r.state.buffers, info = r.info.render, { calls, triangles } = info, scene = main as THREE.Scene
    color.setMask(false); color.setLocked(true)
    depth.setMask(true)
    try {
      r.clear(false, true, false)
      // (a hair further off than it is: one lying on it shows)
      room.forEach((b, i) => {
        const pool = bareOf(b.mesh), as = pool ?? ROOM[i % 2]
        if (!pool) (as as THREE.MeshBasicMaterial).map = (b.material as THREE.MeshBasicMaterial).map ?? WHITE_MAP
        as.side = b.side; as.polygonOffset = true; as.polygonOffsetFactor = 1; as.polygonOffsetUnits = 4
        place(b.mesh, camera)
        draw(camera, scene, b.geometry, as, b.mesh, null as never)
      })
      depth.setMask(false); depth.setLocked(true)
      for (const d of now) {
        const m = d.was.material as Material, copies = (d.object as THREE.InstancedMesh).isInstancedMesh === true
        let as: THREE.Material = m
        if (!isInk(m)) {
          // (copies with no colour to each would want a program of their own: left be, drawn as ever)
          if (copies && !(d.object as THREE.InstancedMesh).instanceColor) { seen.set(d.object, d.was); seenAny = true; continue }
          as = copies ? BARE_COPIES : BARE
          as.side = m.side; as.polygonOffset = m.polygonOffset; as.polygonOffsetFactor = m.polygonOffsetFactor; as.polygonOffsetUnits = m.polygonOffsetUnits
        }
        const q = free.pop() ?? ctx.createQuery()
        if (!q) break
        place(d.object, camera)
        const drawn = info.calls
        ctx.beginQuery(ctx.ANY_SAMPLES_PASSED, q)
        try { draw(camera, scene, d.was.geometry, as, d.object, null as never) } finally { ctx.endQuery(ctx.ANY_SAMPLES_PASSED) }
        // (one the renderer leaves out by itself, for want of anything to draw: nothing learnt, left to it)
        if (info.calls === drawn) { free.push(q); seen.set(d.object, d.was); seenAny = true; continue }
        open.push({ ...d, q, live: true })
        BEHIND.asked++
      }
    } finally {
      depth.setLocked(false); depth.setMask(true)
      color.setLocked(false); color.setMask(true)
      info.calls = calls
      info.triangles = triangles
    }
  }

  r.renderBufferDirect = (camera, scene, geometry, material, object, group) => {
    if (camera !== eye || scene === null) return draw(camera, scene, geometry, material, object, group)
    if (fresh) { fresh = false; begin(camera) }
    if (hidden.size !== 0) {
      const w = hidden.get(object)
      if (w !== undefined) { if (group === null && still(w, object, geometry, material)) { BEHIND.left++; if (noting && again) due.push({ object, was: w }); return } hidden.delete(object) }
    }
    if (noting) {
      if (inTheWay(object, material as Material)) { room.push({ mesh: object as THREE.Mesh, geometry, material, side: material.side }); if (!known.has(object)) { known.add(object); grown = true } }
      if (group === null && askable(object, geometry, material as Material)) { const w = seen.get(object); if (w === undefined || !still(w, object, geometry, material)) due.push({ object, was: wasOf(object, geometry, material) }) }
    }
    draw(camera, scene, geometry, material, object, group)
  }
  let unhook = () => {}
  r.render = (scene, camera) => {
    if (eye !== null || r.getRenderTarget() !== null || !(scene as THREE.Scene).isScene) return render(scene, camera)
    if (scene !== main) { unhook(); main = scene; unhook = hookRender(scene, 'onAfterRender', (_, __, c) => { if (c === eye) { partIs(PART.pick); ask(c) } }); all(performance.now()) }
    eye = camera; fresh = true
    try { render(scene, camera) } finally { eye = null; noting = false }
  }
}
