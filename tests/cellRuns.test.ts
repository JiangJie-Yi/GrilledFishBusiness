// A look of the room's merge drawn as its stretches in view (scene/render/cellRuns, item 767): all of it in the camera's view drawn whole;
// some out of it, the rest's runs drawn in one call (WEBGL_multi_draw) or one drawArrays each without it, three's count of triangles what
// was drawn; none in view, nothing drawn; in a shadow's map a stretch too small to cast left out, and in the sun's one indoors too, as the
// shadow pacer leaves out such a mesh
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { CELLS, cellDrawing } from '@/scene/render/cellRuns'
import { SUN_MAP, setIndoorBox } from '@/scene/render/indoorSun'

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
})
