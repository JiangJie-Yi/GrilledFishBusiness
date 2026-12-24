import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { readGlb } from '../../scripts/served-shapes.mjs'
import { laterPending } from '@/scene/render/Later'
import { makeStudio, type Maker } from '@/scene/render/studio'
import { paintAhead, paintNow } from '@/scene/render/paintAhead'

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

  scenario('金屬反光用的房間圖：先把位置給出去，著色程式好了才畫，不讓頁面停住等', ({ given, when, then, and }) => {
    given('一個還沒做過它的畫面', (w) => {
      w.target = null; w.made = []; w.done = []
      w.gl = {
        getRenderTarget: () => w.target, setRenderTarget: (t: unknown) => { w.target = t }, initRenderTarget: (t: unknown) => { w.there = t },
        compileAsync: (o: THREE.Object3D) => { w.made.push({ o, into: w.target }); return new Promise<void>((r) => w.done.push(r)) },
      }
      w.drawn = vi.spyOn(THREE.PMREMGenerator.prototype, 'fromScene').mockImplementation(function (this: THREE.PMREMGenerator) { const m = this as unknown as Maker; m._setSize(256); return m._allocateTargets() as never })
      w.held = laterPending()
    })
    when('有金屬要用', (w) => { w.picture = makeStudio(w.gl) })
    then('馬上有一張 three 認得的反光圖可以給，還沒畫', (w) => { expect(w.picture.mapping).toBe(THREE.CubeUVReflectionMapping); expect([w.picture.image.width, w.picture.image.height]).toEqual([768, 1024]); expect(w.there.texture).toBe(w.picture); expect(w.drawn).not.toHaveBeenCalled() })
    and('要用的著色程式都先請顯示卡做：房間、背景、兩支模糊的，而且是畫進圖裡用的那種', (w) => {
      expect(w.made).toHaveLength(4)
      expect(w.made.every((m: { into: unknown }) => m.into === w.there)).toBe(true)
      expect(w.made.map((m: { o: THREE.Mesh }) => (m.o as unknown as THREE.Scene).isScene ? 'room' : (m.o.material as THREE.Material).name)).toEqual(['room', 'PMREM.Background', expect.any(String), expect.any(String)])
      expect(w.target).toBeNull()
    })
    and('載入幕會等它', (w) => { expect(laterPending()).toBe(w.held + 1) })
    when('都做好了', async (w) => { for (const f of w.done) f(); await new Promise((r) => setTimeout(r, 0)) })
    then('畫進同一張圖，載入幕不再等', (w) => { expect(w.drawn).toHaveBeenCalledTimes(1); expect(w.drawn.mock.results[0].value.texture).toBe(w.picture); expect(laterPending()).toBe(w.held) })
  })

  scenario('第一次用到才畫的圖，趁載入時等著色程式的空檔先畫好', ({ given, when, then, and }) => {
    given('三十種盤子的釉色，一種要畫兩毫秒，第二種畫到一半出錯', (w) => {
      w.painted = []; w.sent = []; w.breaths = 0
      let now = 0
      vi.spyOn(performance, 'now').mockImplementation(() => now)
      vi.spyOn(console, 'error').mockImplementation(() => {})
      const later = globalThis.setTimeout
      vi.stubGlobal('setTimeout', (f: () => void) => { w.breaths++; return later(f, 0) })
      const glaze = (n: number) => () => { now += 2; w.painted.push([n, w.breaths]); if (n === 2) throw new Error('畫壞了'); return new THREE.Texture() }
      paintAhead(...Array.from({ length: 30 }, (_, i) => glaze(i + 1)))
    })
    when('載入到等著色程式的時候', async (w) => { await paintNow((t) => w.sent.push(t)) })
    then('三十種都畫了，畫好的先送上顯示卡，壞的那張留給要用的人', (w) => { expect(w.painted.map((x: number[]) => x[0])).toEqual(Array.from({ length: 30 }, (_, i) => i + 1)); expect(w.sent).toHaveLength(29) })
    and('一次最多占用十二毫秒，就讓載入畫面喘口氣', (w) => { for (let b = 0; b < w.breaths; b++) expect(w.painted.filter((x: number[]) => x[1] === b).length * 2).toBeLessThanOrEqual(12) })
    and('也不是一種等一格（那樣載入會多出好幾秒）', (w) => { expect(w.breaths).toBe(5) })
    when('之後再載入一次', async (w) => { w.painted = []; await paintNow() })
    then('不會重畫', (w) => { expect(w.painted).toEqual([]) })
  })

  // (item 1890: they were painted on canvases, on a list of what to paint while the shop loads; now they're in the plates' model, one picture for them all)
  scenario('盤子的每一種釉色都跟著模型一起載入，不等第一位用到它的客人', ({ given, then, and }) => {
    given('程式裡每一種盤子有幾款', async (w) => { w.designs = (await import('@/shops/grill/kitchen/plateWare')).DESIGNS; w.doc = readGlb('public/models/plateWare.glb').doc })
    then('模型裡每一款都有', (w) => {
      const names = w.doc.nodes.map((n: { name: string }) => n.name)
      for (const [kind, n] of Object.entries(w.designs as Record<string, number>)) for (let i = 0; i < n; i++) expect(names).toContain(`${kind[0].toUpperCase()}${kind.slice(1)}Plate${i}`)
    })
    and('全部共用一個材質：一架子的盤子只畫一次', (w) => { expect(w.doc.materials).toHaveLength(1) })
    and('一開頁就先要這個檔', () => { expect(readFileSync('src/shops/grill/kitchen/plateWare.ts', 'utf8')).toContain('useGLTF.preload(PLATEWARE_URL)') })
  })
})
