// A look of the room's merge drawn as its stretches in view (scene/render/cellRuns, item 767): all of it in the camera's view drawn whole;
// some out of it, the rest's runs drawn in one call (WEBGL_multi_draw) or one drawArrays each without it, three's count of triangles what
// was drawn; none in view, nothing drawn; in a shadow's map a stretch too small to cast left out, and in the sun's one indoors too, as the
// shadow pacer leaves out such a mesh, and the furniture's stretch (item 1581)
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { CELLS, LIT_SIDE, cellDrawing } from '@/scene/render/cellRuns'
import { SUN_MAP, SUN_ROOM, setIndoorBox, sunLeavesOutMesh } from '@/scene/render/indoorSun'

type Call = [string, ...unknown[]]
/** a renderer with only what the drawing uses: its context's drawArrays (and multi-draw, if `multi`), and a renderBufferDirect that draws
 * the whole geometry as three's does */
function renderer(multi: boolean) {
  const calls: Call[] = []
  const gl = {
    drawArrays: (mode: number, first: number, count: number) => { calls.push(['drawArrays', first, count]) },
    getExtension: (name: string) => (multi && name === 'WEBGL_multi_draw'
      ? { multiDrawArraysWEBGL: (_m: number, f: Int32Array, _fo: number, c: Int32Array, _co: number, n: number) => { calls.push(['multi', [...f.slice(0, n)], [...c.slice(0, n)]]) } } : null),
  }
  const info = { render: { triangles: 0 } }
  const r = {
    getContext: () => gl, info,
    renderBufferDirect: (_c: THREE.Camera, _s: THREE.Scene | null, geometry: THREE.BufferGeometry) => {
      const n = geometry.attributes.position.count
      info.render.triangles += n / 3
      gl.drawArrays(4, 0, n)
    },
  }
  cellDrawing(r as unknown as THREE.WebGLRenderer)
  return { r: r as unknown as THREE.WebGLRenderer, calls, info }
}
/** a look's mesh of three stretches along x (at x 0, 10 and 20, each two triangles a metre across), laid out one after another */
function look() {
  const pos: number[] = []
  for (const x of [0, 10, 20]) pos.push(x, 0, 0, x + 1, 0, 0, x, 1, 0, x + 1, 0, 0, x + 1, 1, 0, x, 1, 0)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3))
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial())
  m.updateMatrixWorld(true)
  const box = new Float32Array([0, 0, 0, 1, 1, 0, 10, 0, 0, 11, 1, 0, 20, 0, 0, 21, 1, 0])
  const sphere = new Float32Array([0.5, 0.5, 0, 0.71, 10.5, 0.5, 0, 0.71, 20.5, 0.5, 0, 0.71])
  CELLS.set(m, { first: Int32Array.from([0, 6, 12]), count: Int32Array.from([6, 6, 6]), box, sphere, total: 18 })
  return m
}
/** a camera looking down -z at the stretches, seeing x from `from` to `to` */
function camera(from: number, to: number) {
  const c = new THREE.OrthographicCamera(from, to, 5, -5, 0.1, 100)
  c.position.set(0, 0.5, 10)
  c.updateMatrixWorld(true)
  return c
}
const scene = new THREE.Scene()

describe('the room merge drawn by its stretches in view', () => {
  it('draws a look whole when all of it is in view', () => {
    const { r, calls, info } = renderer(true)
    const m = look()
    r.renderBufferDirect(camera(-5, 30), scene, m.geometry, m.material as THREE.Material, m, null)
    expect(calls).toEqual([['drawArrays', 0, 18]])
    expect(info.render.triangles).toBe(6)
  })
  it('draws the runs in view in one call, three\'s count of triangles what was drawn', () => {
    const { r, calls, info } = renderer(true)
    const m = look()
    // (the first two stretches in view: one run of them; the third out)
    r.renderBufferDirect(camera(-5, 15), scene, m.geometry, m.material as THREE.Material, m, null)
    expect(calls).toEqual([['multi', [0], [12]]])
    expect(info.render.triangles).toBe(4)
    // (the first and the third: two runs)
    calls.length = 0
    const both = camera(-5, 25)
    both.left = -5; both.right = 25; both.updateProjectionMatrix()
    const c = CELLS.get(m)!
    c.box.set([100, 0, 0, 101, 1, 0], 6)
    r.renderBufferDirect(both, scene, m.geometry, m.material as THREE.Material, m, null)
    expect(calls).toEqual([['multi', [0, 12], [6, 6]]])
  })
  it('without the multi-draw, one drawArrays a run', () => {
    const { r, calls } = renderer(false)
    const m = look()
    r.renderBufferDirect(camera(5, 25), scene, m.geometry, m.material as THREE.Material, m, null)
    expect(calls).toEqual([['drawArrays', 6, 12]])
  })
  it('draws nothing of a look none of which is in view', () => {
    const { r, calls } = renderer(true)
    const m = look()
    r.renderBufferDirect(camera(40, 60), scene, m.geometry, m.material as THREE.Material, m, null)
    expect(calls).toEqual([])
  })
  it('leaves a stretch too small to cast out of a shadow\'s map, and one indoors out of the sun\'s', () => {
    const { r, calls } = renderer(true)
    const m = look()
    const c = CELLS.get(m)!
    // (the middle stretch too small to cast)
    c.sphere[7] = 0.2
    r.renderBufferDirect(camera(-5, 30), null, m.geometry, m.material as THREE.Material, m, null)
    expect(calls).toEqual([['multi', [0, 12], [6, 6]]])
    // (the first stretch indoors, a box round it: left out of the sun's map only)
    setIndoorBox(0, { frame: new THREE.Matrix4(), min: [-2, -2, -2], max: [3, 3, 2], soft: 0.1 })
    const sun = camera(-5, 30)
    SUN_MAP.camera = sun
    calls.length = 0
    r.renderBufferDirect(sun, null, m.geometry, m.material as THREE.Material, m, null)
    expect(calls).toEqual([['multi', [12], [6]]])
    calls.length = 0
    r.renderBufferDirect(camera(-5, 30), null, m.geometry, m.material as THREE.Material, m, null)
    expect(calls).toEqual([['multi', [0, 12], [6, 6]]])
    setIndoorBox(0, null)
    SUN_MAP.camera = null
  })
  it('leaves a stretch all of it behind the wall that stops a lamp\'s light out of that lamp\'s map, and of nothing else', () => {
    // (item 1976: the yard's street lamp, the house's back between it and the shop; here a wall across x = 9, the lamp's side past it)
    const { r, calls } = renderer(true)
    const m = look(), lamp = camera(-5, 30)
    LIT_SIDE.set(lamp, new THREE.Plane(new THREE.Vector3(1, 0, 0), -9))
    r.renderBufferDirect(lamp, null, m.geometry, m.material as THREE.Material, m, null)
    expect(calls).toEqual([['multi', [6], [12]]])
    // (one the wall goes through is drawn)
    LIT_SIDE.set(lamp, new THREE.Plane(new THREE.Vector3(1, 0, 0), -10.5))
    calls.length = 0
    r.renderBufferDirect(lamp, null, m.geometry, m.material as THREE.Material, m, null)
    expect(calls).toEqual([['multi', [6], [12]]])
    // (the view through the same camera, and another lamp's map: all of it)
    calls.length = 0
    r.renderBufferDirect(lamp, scene, m.geometry, m.material as THREE.Material, m, null)
    r.renderBufferDirect(camera(-5, 30), null, m.geometry, m.material as THREE.Material, m, null)
    expect(calls).toEqual([['drawArrays', 0, 18], ['drawArrays', 0, 18]])
  })
  it('leaves the furniture\'s stretch out of the sun\'s map whatever its sphere, and draws it in the view\'s and a lamp\'s', () => {
    // (item 1581: the middle stretch the pieces the sun's map leaves out each by its own sphere; its sphere a six-across stretch of the room's,
    // big and out of doors, as one by the room's open side is)
    const { r, calls } = renderer(true)
    const m = look()
    const c = CELLS.get(m)!
    c.sphere.set([10.5, 0.5, 0, 4.5], 4)
    c.sunless = Uint8Array.from([0, 1, 0])
    const sun = camera(-5, 30)
    SUN_MAP.camera = sun
    r.renderBufferDirect(sun, null, m.geometry, m.material as THREE.Material, m, null)
    expect(calls).toEqual([['multi', [0, 12], [6, 6]]])
    // (a lamp's map and the view: all of it)
    calls.length = 0
    r.renderBufferDirect(camera(-5, 30), null, m.geometry, m.material as THREE.Material, m, null)
    r.renderBufferDirect(camera(-5, 30), scene, m.geometry, m.material as THREE.Material, m, null)
    expect(calls).toEqual([['drawArrays', 0, 18], ['drawArrays', 0, 18]])
    // (dev: judged by its sphere as before, and drawn)
    calls.length = 0
    SUN_ROOM.on = false
    r.renderBufferDirect(sun, null, m.geometry, m.material as THREE.Material, m, null)
    expect(calls).toEqual([['drawArrays', 0, 18]])
    SUN_ROOM.on = true
    SUN_MAP.camera = null
  })
})

describe('what the sun\'s map leaves out of a room (item 1581)', () => {
  /** the room: 10 across (x -5 to 5, its open side at -5), its boards 0.5 over its box's bottom, 4 high, 10 deep, turned `turn` round the
   * world's up (the shop's is) */
  const room = (turn: number) => new THREE.Matrix4().makeRotationY(turn)
  /** a long low piece in that room (a counter `len` long, 0.4 deep, 1 high, along its x from `x0`, its middle at its z 0), its points put
   * in the world as a merged batch's are (the mesh itself where the world's middle is) */
  function counter(turn: number, x0: number, len: number) {
    const g = new THREE.BoxGeometry(len, 1, 0.4).translate(x0 + len / 2, 0.5, 0).applyMatrix4(room(turn))
    g.computeBoundingSphere()
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial())
    m.updateMatrixWorld(true)
    const s = g.boundingSphere!
    return { m, x: s.center.x, y: s.center.y, z: s.center.z, r: s.radius }
  }
  const leftOut = (c: ReturnType<typeof counter>) => sunLeavesOutMesh(c.m, c.x, c.y, c.z, c.r)
  it('leaves out a long piece wholly in the room, though its sphere and its box square to the world reach out past the open side', () => {
    for (const turn of [0, 0.63]) {
      setIndoorBox(0, { frame: room(turn), min: [-5, -0.5, -5], max: [5, 4, 5], soft: 0.1 })
      // (7 long from 0.3 in from the open side: its sphere 3.5 round, reaching out past it and through the boards; turned, the corners of
      // its box square to the world 0.11 from it, nearer than the margin)
      const c = counter(turn, -4.7, 7)
      expect(c.r).toBeGreaterThan(3)
      expect(leftOut(c)).toBe(true)
      // (dev: as before, kept)
      SUN_ROOM.on = false
      expect(leftOut(c)).toBe(false)
      SUN_ROOM.on = true
      // (and the room moved: judged again)
      setIndoorBox(0, { frame: room(turn).premultiply(new THREE.Matrix4().makeTranslation(1, 0, 0)), min: [-5, -0.5, -5], max: [5, 4, 5], soft: 0.1 })
      expect(leftOut(c)).toBe(false)
      setIndoorBox(0, null)
    }
  })
  it('keeps one whose points have been let go of after going to the graphics card (the room merge\'s looks), without failing', () => {
    setIndoorBox(0, { frame: room(0), min: [-5, -0.5, -5], max: [5, 4, 5], soft: 0.1 })
    const c = counter(0, -4.7, 7)
    ;(c.m.geometry.attributes.position as unknown as { array: unknown }).array = null
    expect(leftOut(c)).toBe(false)
    expect(leftOut(c)).toBe(false)
    setIndoorBox(0, null)
  })
  it('keeps one that reaches out of the room (a wall, the floor\'s base, what stands outside)', () => {
    for (const turn of [0, 0.63]) {
      setIndoorBox(0, { frame: room(turn), min: [-5, -0.5, -5], max: [5, 4, 5], soft: 0.1 })
      // (out past the open side by 0.3)
      expect(leftOut(counter(turn, -5.3, 7))).toBe(false)
      // (its middle out of doors)
      expect(leftOut(counter(turn, 6, 7))).toBe(false)
      setIndoorBox(0, null)
    }
  })
})
