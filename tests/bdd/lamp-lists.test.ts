import * as THREE from 'three'
import { WebGLUniforms } from 'three/src/renderers/webgl/WebGLUniforms.js'
import { expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { normalizeRenderer } from '@/scene/render/materialNormalize'

// (in development the renderer's wrapper looks on the page's window for a probe's list)
vi.stubGlobal('window', {})
const MAT4 = 0x8b5c
type Sent = [string, number[]]
/** what a graphics card's asked to keep of a program's uniforms: noted, nothing drawn */
function card(names: [string, number][]) {
  const sent: Sent[] = []
  const gl = {
    ACTIVE_UNIFORMS: 1, getProgramParameter: () => names.length, getActiveUniform: (_: unknown, i: number) => ({ name: names[i][0], type: MAT4, size: names[i][1] }),
    getUniformLocation: (_: unknown, name: string) => name, uniformMatrix4fv: (at: string, _: boolean, v: Float32Array) => { sent.push([at, [...v]]) },
  }
  return { gl, sent }
}
const at = (x: number) => new THREE.Matrix4().makeTranslation(x, 0, 0)
/** where each matrix of a list as it was sent stands along x */
const xs = (s: Sent) => s[1].filter((_, i) => i % 16 === 12)

/** a renderer with one program and no picture: each render does what `draws` says; `uniforms` handed to the program for every material, as three does */
function renderer(program: { getUniforms: () => unknown }, draws: (r: THREE.WebGLRenderer) => void) {
  const asked: { alphaTest: number; map: THREE.Texture | null }[] = []
  const r = {
    info: { programs: [program], render: { frame: 0 } }, shadowMap: { render() {} }, state: { setMaterial() {}, setCullFace() {} }, compile() {},
    renderBufferDirect: (_c: unknown, _s: unknown, _g: unknown, m: THREE.Material & { map?: THREE.Texture | null }) => { asked.push({ alphaTest: m.alphaTest, map: m.map ?? null }) },
    render() { draws(r as unknown as THREE.WebGLRenderer) },
  }
  normalizeRenderer(r as unknown as THREE.WebGLRenderer)
  return { r: r as unknown as THREE.WebGLRenderer, asked }
}

feature('燈的影子矩陣每個畫面只送一次', () => {
  scenario('一支程式畫五種材質，影子矩陣只送第一次；下一個畫面換了位置就再送', ({ given, when, then, and }) => {
    given('一支程式，兩盞聚光燈與一個太陽的影子矩陣，還有它自己的位置', (w) => {
      w.card = card([['spotLightMatrix[0]', 2], ['directionalShadowMatrix[0]', 1], ['modelViewMatrix', 1]])
      w.lamps = { spotLightMatrix: [at(1), at(2)], directionalShadowMatrix: [at(3)] }
      const u = new WebGLUniforms(w.card.gl as never, {} as never) as unknown as { seq: { id: string; setValue: (gl: unknown, v: unknown) => void }[] }
      w.program = { getUniforms: () => u }
      w.draw = (n: number) => { for (let i = 0; i < n; i++) for (const one of w.program.getUniforms().seq) one.setValue(w.card.gl, one.id === 'modelViewMatrix' ? at(10 + i) : w.lamps[one.id]) }
      w.r = renderer(w.program, () => w.draw(5)).r
    })
    when('畫一格，五種材質', (w) => { w.r.render(new THREE.Scene(), new THREE.PerspectiveCamera()) })
    then('兩種影子矩陣各送一次，數字對', (w) => {
      const lists = (w.card.sent as Sent[]).filter((s) => s[0] !== 'modelViewMatrix')
      expect(lists.map((s) => [s[0], xs(s)])).toEqual([['spotLightMatrix[0]', [1, 2]], ['directionalShadowMatrix[0]', [3]]])
    })
    and('每樣東西自己的位置照樣一個一個送', (w) => { expect((w.card.sent as Sent[]).filter((s) => s[0] === 'modelViewMatrix').map((s) => xs(s)[0])).toEqual([10, 11, 12, 13, 14]) })
    when('燈轉了，再畫一格', (w) => { w.card.sent.length = 0; w.lamps.spotLightMatrix[1].makeTranslation(7, 0, 0); w.r.render(new THREE.Scene(), new THREE.PerspectiveCamera()) })
    then('送的是新的位置，也只送一次', (w) => { expect((w.card.sent as Sent[]).filter((s) => s[0] === 'spotLightMatrix[0]').map(xs)).toEqual([[1, 7]]) })
  })

  scenario('畫到一半先去畫鏡子裡的，兩邊的燈不會弄混', ({ given, when, then }) => {
    given('一支程式，外面與鏡子裡各有自己的燈', (w) => {
      w.card = card([['spotLightMatrix[0]', 1]])
      const u = new WebGLUniforms(w.card.gl as never, {} as never) as unknown as { seq: { setValue: (gl: unknown, v: unknown) => void }[] }
      w.program = { getUniforms: () => u }
      const room = [at(1)], mirror = [at(5)], draw = (l: THREE.Matrix4[]) => { for (let i = 0; i < 3; i++) for (const one of w.program.getUniforms().seq) one.setValue(w.card.gl, l) }
      let deep = 0
      w.r = renderer(w.program, (r) => {
        if (deep) return draw(mirror)
        draw(room); deep++
        r.render(new THREE.Scene(), new THREE.PerspectiveCamera())
        deep--; draw(room)
      }).r
    })
    when('畫一格', (w) => { w.r.render(new THREE.Scene(), new THREE.PerspectiveCamera()) })
    then('外面的、鏡子裡的、再外面的，各送一次', (w) => { expect((w.card.sent as Sent[]).map((s) => xs(s)[0])).toEqual([1, 5, 1]) })
  })
})
