// three's uniforms' setters and the ones materialNormalize gives a single matrix or vector of three and a list of matrices or vectors
// (ownSetters, item 767): the same calls to the GL for the same values in turn: the same value again sends nothing, a number changed sends it,
// NaN is sent every time, -0 is 0, a list given in a matrix's place, a structure's members, a list of matrices sent every time, a list of numbers
// handed back to three's; and the numbers kept as numbers of their own, those kept before carried over
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { WebGLUniforms } from 'three/src/renderers/webgl/WebGLUniforms.js'
import { ownSetters } from '@/scene/render/materialNormalize'

type Active = { name: string; type: number; size: number }
const ACTIVE: Active[] = [
  { name: 'modelViewMatrix', type: 0x8b5c, size: 1 },
  { name: 'normalMatrix', type: 0x8b5b, size: 1 },
  { name: 'diffuse', type: 0x8b51, size: 1 },
  { name: 'shadowMatrix[0]', type: 0x8b5c, size: 2 },
  { name: 'dirs[0]', type: 0x8b51, size: 2 },
  { name: 'light.color', type: 0x8b51, size: 1 },
  { name: 'light.direction', type: 0x8b51, size: 1 },
  { name: 'opacity', type: 0x1406, size: 1 },
]
/** a GL that knows those uniforms and writes down each call it's given as what the GPU's given: the uniform's name and its numbers then, as
 * floats (a vector's three given one by one, uniform3f, or as a list, uniform3fv, are the same) */
function fakeGL() {
  const log: unknown[][] = []
  const as = (x: unknown) => typeof x === 'number' ? Math.fround(x) : x && typeof x === 'object' ? ('length' in x ? Array.from(x as ArrayLike<number>, Math.fround) : (x as { name: string }).name) : x
  const rec = (call: string) => (...a: unknown[]) => { log.push([call, ...a.map(as)]) }
  const gl = {
    ACTIVE_UNIFORMS: 0x8b86, SAMPLER_2D_SHADOW: 0x8b62, SAMPLER_CUBE_SHADOW: 0x8dc5, SAMPLER_2D_ARRAY_SHADOW: 0x8dc4,
    getProgramParameter: () => ACTIVE.length,
    getActiveUniform: (_: unknown, i: number) => ACTIVE[i],
    getUniformLocation: (_: unknown, name: string) => ({ name }),
    uniformMatrix4fv: rec('m4'), uniformMatrix3fv: rec('m3'), uniformMatrix2fv: rec('m2'), uniform1f: rec('1f'),
    uniform3f: (at: unknown, x: number, y: number, z: number) => rec('3fv')(at, [x, y, z]), uniform3fv: rec('3fv'), uniform2fv: rec('2fv'), uniform4fv: rec('4fv'),
  }
  return { gl: gl as unknown as WebGL2RenderingContext, log }
}
type Uniforms = { seq: { id: string | number; cache?: unknown; setValue: unknown; seq?: unknown[] }[]; map: Record<string, { cache?: unknown; setValue: unknown; seq?: { cache?: unknown }[] }>
  setValue(gl: WebGL2RenderingContext, name: string, value: unknown): void }
/** three's uniforms for a program, and the same given their own setters */
function both() {
  const a = fakeGL(), b = fakeGL()
  const three = new WebGLUniforms(a.gl, {} as WebGLProgram) as unknown as Uniforms
  const own = new WebGLUniforms(b.gl, {} as WebGLProgram) as unknown as Uniforms
  ownSetters(own.seq as never)
  const set = (name: string, value: unknown) => { three.setValue(a.gl, name, value); own.setValue(b.gl, name, value) }
  return { three, own, set, threeLog: a.log, ownLog: b.log }
}

describe('the uniforms\' own setters (item 767)', () => {
  it('send a single 4x4 and 3x3 just as three\'s do', () => {
    const { set, threeLog, ownLog } = both()
    const m = new THREE.Matrix4().makeTranslation(1, 2, 3), n = new THREE.Matrix3().set(1, 0.5, 0, 0, 1, 0.25, 0, 0, 1)
    set('modelViewMatrix', m); set('modelViewMatrix', m)
    m.elements[5] = 0.5; set('modelViewMatrix', m); set('modelViewMatrix', m)
    m.elements[15] = 2; set('modelViewMatrix', m)
    m.elements[0] = NaN; set('modelViewMatrix', m); set('modelViewMatrix', m)
    m.elements[0] = 0; set('modelViewMatrix', m); m.elements[0] = -0; set('modelViewMatrix', m)
    const list = Array.from({ length: 16 }, (_, i) => i / 3)
    set('modelViewMatrix', list); set('modelViewMatrix', list)
    list[3] = 7; set('modelViewMatrix', list)
    set('modelViewMatrix', new Float32Array(list)); set('modelViewMatrix', new Float32Array(16))
    set('normalMatrix', n); set('normalMatrix', n)
    n.elements[8] = 0.75; set('normalMatrix', n); set('normalMatrix', [1, 2, 3, 4, 5, 6, 7, 8, 9]); set('normalMatrix', [1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(ownLog).toEqual(threeLog)
    // (the first of each; a number changed; NaN, then again; 0 after NaN; the list, changed, as a Float32Array (its thirds rounded), zeros;
    // the 3x3, changed, a list: -0 for 0 and the same again send nothing)
    expect(threeLog.length).toBe(13)
  })
  it('send a colour, a vector and a list of three just as three\'s do, a structure\'s members too', () => {
    const { set, threeLog, ownLog } = both()
    const c = new THREE.Color(0.2, 0.4, 0.6), v = new THREE.Vector3(1, 2, 3)
    set('diffuse', c); set('diffuse', c); c.g = 0.5; set('diffuse', c)
    set('diffuse', v); set('diffuse', v); v.z = -1; set('diffuse', v)
    const l = [0.1, 0.2, 0.3]; set('diffuse', l); set('diffuse', l); set('diffuse', [0.1, 0.2]); set('diffuse', [0.1, 0.2])
    set('light', { color: c, direction: v }); set('light', { color: c, direction: v }); v.x = 9; set('light', { color: c, direction: v })
    set('opacity', 0.5); set('opacity', 0.5); set('opacity', 0.75)
    expect(ownLog).toEqual(threeLog)
  })
  it('send a list of matrices or vectors every time, a list of numbers as it is, just as three\'s do', () => {
    const { set, threeLog, ownLog } = both()
    const ms = [new THREE.Matrix4().makeRotationY(0.3), new THREE.Matrix4().makeScale(2, 3, 4)]
    set('shadowMatrix', ms); set('shadowMatrix', ms)
    set('shadowMatrix', new Float32Array(32).fill(0.5))
    set('dirs', [new THREE.Vector3(1, 0, 0), new THREE.Color(0, 1, 0)]); set('dirs', [1, 2, 3, 4, 5, 6])
    expect(ownLog).toEqual(threeLog)
    expect(threeLog.length).toBe(5)
  })
  it('keep the numbers as numbers of their own, those three kept before carried over; anything else left as it was', () => {
    const { gl, log } = fakeGL()
    const u = new WebGLUniforms(gl, {} as WebGLProgram) as unknown as Uniforms
    const m = new THREE.Matrix4().makeTranslation(4, 5, 6)
    u.setValue(gl, 'modelViewMatrix', m)
    const opacity = u.map.opacity.setValue, list = u.map.shadowMatrix.setValue
    ownSetters(u.seq as never)
    ownSetters(u.seq as never)
    expect(u.map.modelViewMatrix.cache).toBeInstanceOf(Float64Array)
    expect(u.map.normalMatrix.cache).toBeInstanceOf(Float64Array)
    expect((u.map.light.seq![0]).cache).toBeInstanceOf(Float64Array)
    expect(u.map.opacity.setValue).toBe(opacity)
    expect(u.map.shadowMatrix.setValue).not.toBe(list)
    u.setValue(gl, 'modelViewMatrix', m)
    expect(log.length).toBe(1)
    m.elements[12] = 1
    u.setValue(gl, 'modelViewMatrix', m)
    expect(log.length).toBe(2)
  })
})
