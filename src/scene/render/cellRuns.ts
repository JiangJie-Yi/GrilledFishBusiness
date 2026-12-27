import * as THREE from 'three'
import { CASTER_R, SUN_MAP, SUN_ROOM, sunLeavesOut } from './indoorSun'

/**
 * (item 767) A look of the room's merge drawn in one call however much of the room is in view. Its triangles are laid out stretch by stretch
 * of the room (WorldBatch's cells, CELL across), each stretch's run of points and its box kept here; as it's drawn (with the view's camera, or
 * a shadow's), the stretches the camera can't see are left out and the rest drawn together: WEBGL_multi_draw, one call for all the runs (or,
 * without it, one drawArrays a run, everything else set up once). Each look was a mesh for each stretch of the room it was in, and the
 * overview, which sees them all, drew each of those apart: three's whole setting up of a draw for each.
 */
export type CellRuns = {
  /** each stretch's first point and how many, in the order they're laid out */
  first: Int32Array
  count: Int32Array
  /** each stretch's box in the mesh's own frame (min x, y, z, max x, y, z) */
  box: Float32Array
  /** the sphere each stretch's shadows are judged by, in the mesh's own frame (middle x, y, z, radius): three's for a mesh of what's in the
   * stretch's six-unit stretch of the look (WorldBatch's SHADE_CELL); the shadows' maps leave the stretch out as app/sceneParts' ShadowPacer
   * would leave out such a mesh */
  sphere: Float32Array
  /** all its points (what a draw of the whole of it draws) */
  total: number
  /** (item 1581) 1 for a stretch of pieces the sun's map leaves out each by itself, as the shadow pacer would each drawn by itself
   * (indoorSun's sunLeavesOutMesh: the room's furniture; WorldBatch lays them out in a stretch of their own in each stretch of the room),
   * left out of the sun's map whatever its sphere; 0 for the rest, judged by `sphere` */
  sunless?: Uint8Array
}
/** a merged mesh's stretches (none: a mesh drawn whole, as ever) */
export const CELLS = new WeakMap<THREE.Object3D, CellRuns>()
/** on: the stretches out of view left out (dev: `__cellRuns.on = false` draws each look whole, to set one against the other in the same page) */
export const CELL_DRAW = { on: true }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __cellRuns: CELL_DRAW })
/** (item 1833) set while only a part of the picture's drawn (scene/render/keptRoom): whether a stretch is in it */
export const CELL_ONLY: { test: ((mesh: THREE.Object3D, k: number) => boolean) | null } = { test: null }
/** (item 1976) a lamp's shadow camera whose light is stopped by a wall (the yard's street lamp's, by the house's back): the wall's plane in the world, its
 * normal to the lit side. A stretch all of it behind it is left out of that lamp's map, as the lamp leaves out a mesh (guestbar/binLamp) */
export const LIT_SIDE = new WeakMap<THREE.Camera, THREE.Plane>()
/** which of a frustum's planes the wall's takes the place of: the far one (there's nothing past a lamp's reach) */
export const FAR_PLANE = 4

/** a stretch's box grown to take in a sphere (in the mesh's own frame): a piece moved along and put back where it stands */
export function growCell(c: CellRuns, k: number, s: THREE.Sphere) {
  const b = c.box, o = 6 * k, r = s.radius
  b[o] = Math.min(b[o], s.center.x - r); b[o + 1] = Math.min(b[o + 1], s.center.y - r); b[o + 2] = Math.min(b[o + 2], s.center.z - r)
  b[o + 3] = Math.max(b[o + 3], s.center.x + r); b[o + 4] = Math.max(b[o + 4], s.center.y + r); b[o + 5] = Math.max(b[o + 5], s.center.z + r)
}

type MultiDraw = { multiDrawArraysWEBGL(mode: number, firsts: Int32Array, firstsOffset: number, counts: Int32Array, countsOffset: number, n: number): void }
const FRUSTUM = new THREE.Frustum(), PV = new THREE.Matrix4(), BOX = new THREE.Box3()
/** the runs to draw now: their first points and counts, how many, and whether the next drawArrays is to draw them */
let firsts = new Int32Array(16), counts = new Int32Array(16), runs = 0, armed = false
const KEY = Symbol.for('jgs-cell-runs')

/** whether a stretch's box is in the camera's view (its frustum in the world; the mesh's frame the world's, or brought to it) */
function seen(c: CellRuns, k: number, world: THREE.Matrix4 | null) {
  const b = c.box, o = 6 * k
  BOX.min.set(b[o], b[o + 1], b[o + 2])
  BOX.max.set(b[o + 3], b[o + 4], b[o + 5])
  if (world) BOX.applyMatrix4(world)
  return FRUSTUM.intersectsBox(BOX)
}

/** the renderer's draws of a merged mesh with stretches drawn as its stretches in view (installed once, as the renderer's made) */
export function cellDrawing(r: THREE.WebGLRenderer) {
  const own = r as unknown as Record<symbol, boolean>
  if (own[KEY]) return
  own[KEY] = true
  const gl = r.getContext() as WebGL2RenderingContext
  const multi = gl.getExtension('WEBGL_multi_draw') as MultiDraw | null
  const drawArrays = gl.drawArrays.bind(gl)
  // (three's own drawArrays for the mesh, its first point 0 and all its points, drawn as the runs set for it just before; any other draw as it was)
  gl.drawArrays = (mode: number, first: number, count: number) => {
    if (!armed) return drawArrays(mode, first, count)
    armed = false
    if (multi) multi.multiDrawArraysWEBGL(mode, firsts, 0, counts, 0, runs)
    else for (let i = 0; i < runs; i++) drawArrays(mode, firsts[i], counts[i])
  }
  const draw = r.renderBufferDirect.bind(r)
  r.renderBufferDirect = (camera, scene, geometry, material, object, group) => {
    const c = CELLS.get(object)
    // (drawn whole as ever: one without stretches, a part of one (a group), or one whose points aren't all drawn as they were laid out)
    if (c === undefined || !CELL_DRAW.on || group !== null || geometry.index !== null || geometry.drawRange.start !== 0 || geometry.drawRange.count < c.total
      || (geometry.attributes.position as THREE.BufferAttribute).count !== c.total) return draw(camera, scene, geometry, material, object, group)
    PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    FRUSTUM.setFromProjectionMatrix(PV, camera.coordinateSystem, (camera as unknown as { reversedDepth?: boolean }).reversedDepth ?? false)
    const world = isIdentity(object.matrixWorld) ? null : object.matrixWorld
    // (a shadow's map: a stretch too small to cast left out, as the pacer turns such a mesh's castShadow off; the sun's: one indoors too)
    const shadow = scene === null, sun = shadow && camera === SUN_MAP.camera, wall = shadow ? LIT_SIDE.get(camera) : undefined
    if (wall !== undefined) FRUSTUM.planes[FAR_PLANE].copy(wall)
    const n = c.first.length
    if (firsts.length < n) { firsts = new Int32Array(n); counts = new Int32Array(n) }
    runs = 0
    let drawn = 0
    for (let k = 0; k < n; k++) {
      if (c.count[k] === 0 || (CELL_ONLY.test !== null && !CELL_ONLY.test(object, k)) || !seen(c, k, world) || (shadow && unlit(c, k, world, sun))) continue
      drawn += c.count[k]
      // (one following on from the last run: the same run, longer)
      if (runs > 0 && firsts[runs - 1] + counts[runs - 1] === c.first[k]) counts[runs - 1] += c.count[k]
      else { firsts[runs] = c.first[k]; counts[runs] = c.count[k]; runs++ }
    }
    // (none of it in view: not drawn at all; all of it: drawn whole, as ever)
    if (runs === 0) return
    if (drawn === c.total) return draw(camera, scene, geometry, material, object, group)
    armed = true
    try {
      draw(camera, scene, geometry, material, object, group)
    } finally {
      armed = false
    }
    // (what three counted for it as it would have drawn it whole: what was drawn)
    if ((material as THREE.MeshBasicMaterial).wireframe !== true) r.info.render.triangles -= (c.total - drawn) / 3
  }
}
const AT = new THREE.Vector3()
/** whether a stretch casts nothing in this shadow map: smaller than CASTER_R, or (the sun's) indoors by the pacer's rule, or the furniture's */
// (item 1581, the owner's 「陰影要修正」: a six-across stretch of the room by its open side reaches out past it (the floor's and the walls'
// batches in it), so what's merged into it with them was kept in the sun's map, though each by itself would be left out)
function unlit(c: CellRuns, k: number, world: THREE.Matrix4 | null, sun: boolean) {
  if (sun && c.sunless !== undefined && c.sunless[k] === 1 && SUN_ROOM.on) return true
  const s = c.sphere, o = 4 * k
  let r = s[o + 3]
  AT.set(s[o], s[o + 1], s[o + 2])
  if (world) { AT.applyMatrix4(world); r *= world.getMaxScaleOnAxis() }
  return r < CASTER_R || (sun && sunLeavesOut(AT.x, AT.y, AT.z, r))
}
function isIdentity(m: THREE.Matrix4) {
  const e = m.elements
  return e[0] === 1 && e[1] === 0 && e[2] === 0 && e[3] === 0 && e[4] === 0 && e[5] === 1 && e[6] === 0 && e[7] === 0
    && e[8] === 0 && e[9] === 0 && e[10] === 1 && e[11] === 0 && e[12] === 0 && e[13] === 0 && e[14] === 0 && e[15] === 1
}
