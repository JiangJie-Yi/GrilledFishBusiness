import * as THREE from 'three'
import { getUnlitUniformColorSpace } from 'three/src/renderers/shaders/UniformsUtils.js'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { roundMirror } from '@/shops/grill/decor/mirror'

type RGB = [number, number, number]
/** the colours three has a program write, drawing into `to` (null: the screen): its own rule, by which it makes one program more or doesn't */
const writes = (to: THREE.WebGLRenderTarget | null) => getUnlitUniformColorSpace({ getRenderTarget: () => to, outputColorSpace: THREE.SRGBColorSpace } as unknown as THREE.WebGLRenderer)
// (three's own two, a colour's channel to the screen's and back: colorspace_pars_fragment)
const toScreen = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** 0.41666 - 0.055)
const toLight = (x: number) => (x <= 0.04045 ? x * 0.0773993808 : (x * 0.9478672986 + 0.0521327014) ** 2.4)
const half = (x: number) => THREE.DataUtils.fromHalfFloat(THREE.DataUtils.toHalfFloat(x))
/** the three columns of a mat3 written so in a shader's text, after `name` */
const mat = (text: string, name: string) => {
  const at = text.slice(text.indexOf(name)), n = [...at.slice(0, at.indexOf(');')).matchAll(/vec3\(([^)]*)\)/g)].slice(0, 3).map((m) => m[1].split(',').map(Number))
  return (v: RGB): RGB => [0, 1, 2].map((r) => n[0][r] * v[0] + n[1][r] * v[1] + n[2][r] * v[2]) as RGB
}
// (the page's tone curve, by the numbers in three's own text)
const CHUNK = THREE.ShaderChunk.tonemapping_pars_fragment
const into = mat(CHUNK, 'ACESInputMat'), outOf = mat(CHUNK, 'ACESOutputMat')
const curve = (c: RGB): RGB => outOf(into(c.map((x) => x / 0.6) as RGB).map((v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081)) as RGB).map((x) => Math.min(1, Math.max(0, x))) as RGB

feature('廁所鏡子裡的畫面，不必另外編一套著色程式（第 1833 項）', () => {
  scenario('鏡子照頁面自己的畫法畫', ({ given, then, and }) => {
    given('一面圓鏡', (w) => { w.mirror = roundMirror(0.2); w.to = w.mirror.glass.getRenderTarget() })
    then('寫出來的顏色和畫在螢幕上的同一種，所以用的是同一支著色程式', (w) => { expect(writes(w.to)).toBe(writes(null)) })
    and('一般畫進圖裡的不是同一種（每種材質要多編一支）', () => { expect(writes(new THREE.WebGLRenderTarget(4, 4))).not.toBe(writes(null)) })
  })

  scenario('照出來的顏色和原來一樣，最亮的燈也不會變灰', ({ given, when, then, and }) => {
    given('一面圓鏡，和從全黑到比白還亮四倍、偏暖偏冷的光', (w) => {
      const glass = roundMirror(0.2).glass, m = glass.material as THREE.ShaderMaterial
      w.type = glass.getRenderTarget().texture.type
      w.text = m.fragmentShader
      w.dim = (m.uniforms.color.value as THREE.Color).toArray()
      w.lights = [0, 0.0005, 0.002, 0.01, 0.05, 0.2, 0.5, 0.8, 1, 1.2, 2, 4].flatMap((x) => [[1, 1, 1], [1, 0.8, 0.55], [0.7, 0.85, 1], [0.6, 0.25, 0.15]].map((c) => c.map((k) => k * x)))
    })
    when('照原來的方式（先被鏡面壓暗，再過頁面的色調曲線）和現在的方式（過了曲線的畫面先還原）各算一次', (w) => {
      const outBack = mat(w.text, 'outBack = '), inBack = mat(w.text, 'inBack = ')
      const uncurved = (c: RGB): RGB => inBack(outBack(c).map((x) => {
        const y = Math.min(0.999, Math.max(0, x)), a = 1 - 0.983729 * y, b = 0.4329510 * y - 0.0245786
        return (b + Math.sqrt(b * b + 4 * a * (0.238081 * y + 0.000090537))) / (2 * a)
      }) as RGB).map((x) => Math.max(0, x) * 0.6) as RGB
      const seen = (c: RGB) => curve(c.map((x, i) => x * w.dim[i]) as RGB).map((x) => 255 * toScreen(x))
      const keep = (c: RGB) => curve(c).map((x) => half(toScreen(x))) as RGB, light = (k: RGB) => uncurved(k.map(toLight) as RGB)
      const far = (a: RGB, b: RGB) => Math.max(...a.map((x, i) => Math.abs(x - b[i]))), mid = (a: RGB, b: RGB) => a.map((x, i) => (x + b[i]) / 2) as RGB
      w.off = w.lights.map((c: RGB) => far(seen(light(keep(c))), seen(c)))
      // (halfway between two of its points, one dark and one bright beside it)
      const pairs = w.lights.flatMap((a: RGB) => w.lights.map((b: RGB) => [a, b]))
      w.between = pairs.map(([a, b]: RGB[]) => far(seen(mid(light(keep(a)), light(keep(b)))), seen(mid(a, b))))
      w.byCard = pairs.map(([a, b]: RGB[]) => far(seen(light(mid(keep(a), keep(b)))), seen(mid(a, b))))
    })
    then('差不到一階', (w) => { expect(Math.max(...w.off)).toBeLessThan(1) })
    and('暗的門格子緊鄰亮的窗紙，兩點之間也一樣（先各自還原成光再混；讓顯示卡直接混會差幾十階，暗的變粗）', (w) => {
      expect(Math.max(...w.between)).toBeLessThan(2)
      expect(Math.max(...w.byCard)).toBeGreaterThan(30)
      expect(w.text).not.toMatch(/texture2D(Proj)?\(\s*tDiffuse/)
    })
    and('用的是頁面那條曲線的數字（three 換版改了曲線，這裡會先發現）', (w) => { for (const n of ['0.0245786', '0.000090537', '0.983729', '0.4329510', '0.238081']) { expect(CHUNK).toContain(n); expect(w.text).toContain(n) } })
    and('存的地方分得出最亮的那些；鏡面的著色程式只還原一次，頁面有色調曲線才還原它', (w) => {
      expect(w.type).toBe(THREE.HalfFloatType)
      expect(w.text.match(/sRGBTransferEOTF\(/g)).toHaveLength(1)
      expect(w.text.replace(/\s+/g, ' ')).toContain('#ifdef TONE_MAPPING c = uncurved(c); #endif')
    })
  })
})
