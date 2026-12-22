import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.resetModules() })

/** a browser whose canvases give a WebGL2 view (`gives`: which asks it says yes to), each ask counted */
const browser = (w: Record<string, any>, gives: (o?: { powerPreference?: string }) => boolean) => {
  w.asked = 0; w.given = 0
  const gl = { getExtension: (n: string) => (n === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: 1 } : { loseContext: () => { w.given-- } }), getParameter: () => 'ANGLE (Intel, Intel(R) UHD Graphics 620)', getSupportedExtensions: () => ['EXT_texture_compression_bptc', 'OES_texture_float_linear'], RENDERER: 2 }
  vi.stubGlobal('document', { createElement: () => ({ getContext: (_: string, o?: { powerPreference?: string }) => { w.asked++; if (!gives(o)) return null; w.given++; return gl } }) })
  vi.stubGlobal('location', { search: '' })
  vi.stubGlobal('window', { location: { search: '' }, matchMedia: () => ({ matches: false }) })
  vi.stubGlobal('navigator', { platform: 'Win32', userAgent: 'Windows', deviceMemory: 8, hardwareConcurrency: 8 })
}

feature('開頁不做白工（第 1833 項）', () => {
  scenario('顯示卡只問一次：名字、能吃哪些壓縮圖、開不開得了 3D', ({ given, when, then, and }) => {
    given('一台內顯的文書筆電', (w) => browser(w, () => true))
    when('開頁', async (w) => {
      w.quality = await import('@/scene/render/quality')
      w.formats = w.quality.compressedFormats()
      w.no = (await import('@/app/renderer')).NO_WEBGL
    })
    then('只開過一個試看的 3D 畫面，也收掉了', (w) => { expect(w.asked).toBe(1); expect(w.given).toBe(0) })
    and('該知道的都知道了：中等畫質、壓縮圖的格式、開得了', (w) => { expect(w.quality.QUALITY.tier).toBe('medium'); expect([...w.formats]).toEqual(['EXT_texture_compression_bptc']); expect(w.no).toBe(false) })
  })

  scenario('只肯給省電 3D 的瀏覽器照樣開；完全不給的才說開不了', ({ given, when, then }) => {
    given('一般的不給，省電的給', (w) => browser(w, (o) => o?.powerPreference === 'low-power'))
    when('開頁', async (w) => { w.no = (await import('@/app/renderer')).NO_WEBGL })
    then('開得了', (w) => { expect(w.no).toBe(false) })
    when('換一台什麼都不給的', async (w) => { vi.resetModules(); browser(w, () => false); w.no = (await import('@/app/renderer')).NO_WEBGL })
    then('說開不了', (w) => { expect(w.no).toBe(true) })
  })
})
