import * as THREE from 'three'
import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'

/** a canvas as the page makes them: its size, and what's drawn into it */
class FakeCanvas {
  width = 300; height = 150; drawn: unknown[] = []
  getContext() { return { clearRect: () => {}, drawImage: (from: unknown) => { this.drawn.push(from) } } }
}
/** the pictures' cap on a machine of this kind and level, its page's canvases stood in for */
async function on(platform: string, tier = 'high') {
  vi.resetModules()
  vi.doMock('@/scene/render/quality', () => ({ QUALITY: { tier } }))
  vi.stubGlobal('HTMLCanvasElement', FakeCanvas)
  vi.stubGlobal('HTMLImageElement', class {})
  vi.stubGlobal('ImageBitmap', class {})
  vi.stubGlobal('document', { createElement: () => new FakeCanvas() })
  vi.stubGlobal('navigator', { platform, userAgent: platform })
  return import('@/scene/render/textureCap')
}
afterEach(() => { vi.unstubAllGlobals(); vi.doUnmock('@/scene/render/quality') })

feature('收銀台平板的時鐘在每一種電腦上都會走（第 1833 項）', () => {
  scenario('Mac：貼圖最多 512 寬', ({ given, when, then, and }) => {
    given('平板的畫面是 1024 × 768 畫的', async (w) => {
      w.cap = await on('MacIntel')
      w.painted = Object.assign(new FakeCanvas(), { width: 1024, height: 768 })
      w.t = new THREE.CanvasTexture(w.painted)
    })
    then('還沒送上顯示卡，照原大', (w) => { expect(w.cap.asPainted(w.t, w.painted)).toBe(true) })
    when('送上去以前縮小了', (w) => { w.cap.capTexture(w.t) })
    then('顯示卡上的那張是 512 寬', (w) => { expect([w.t.source.data.width, w.t.source.data.height]).toEqual([512, 384]) })
    and('照原寬畫的幾行放不進去，得整張重送', (w) => { expect(w.cap.asPainted(w.t, w.painted)).toBe(false) })
    and('整張重送時，先把新的畫面縮進那張小的', (w) => { const small = w.t.source.data, n = small.drawn.length, v = w.t.version; w.t.needsUpdate = true; expect(small.drawn.slice(n)).toEqual([w.painted]); expect(w.t.version).toBe(v + 1) })
  })

  scenario('內顯的筆電（中等畫質）：貼圖也最多 512 寬', ({ given, when, then }) => {
    given('同一張平板畫面', async (w) => {
      w.cap = await on('Win32', 'medium')
      w.painted = Object.assign(new FakeCanvas(), { width: 1024, height: 768 })
      w.t = new THREE.CanvasTexture(w.painted)
    })
    when('送上去以前看過大小', (w) => { w.cap.capTexture(w.t) })
    then('也得整張重送', (w) => { expect(w.cap.asPainted(w.t, w.painted)).toBe(false) })
  })

  scenario('桌機獨顯：貼圖最多 1024 寬', ({ given, when, then }) => {
    given('同一張平板畫面', async (w) => {
      w.cap = await on('Win32')
      w.painted = Object.assign(new FakeCanvas(), { width: 1024, height: 768 })
      w.t = new THREE.CanvasTexture(w.painted)
    })
    when('送上去以前看過大小', (w) => { w.cap.capTexture(w.t) })
    then('照原大，每分鐘只送時鐘那幾行', (w) => { expect(w.cap.asPainted(w.t, w.painted)).toBe(true) })
  })
})
