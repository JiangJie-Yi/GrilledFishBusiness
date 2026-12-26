import * as THREE from 'three'
import { createElement, Fragment, Suspense, use, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { createRoot, extend, useLoader } from '@react-three/fiber'
import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'

extend({ Object3D: THREE.Object3D })
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.resetModules() })

/** a line files come over one at a time, as they're let through: each tells three's loading manager of its beginning and its end, as every loader does */
const line = (w: Record<string, any>) => {
  w.coming = new Map<string, () => void>()
  w.Files = class extends THREE.Loader<object> {
    load(url: string, onLoad: (d: object) => void) { this.manager.itemStart(url); w.coming.set(url, () => { onLoad({ url }); this.manager.itemEnd(url) }) }
  }
  w.come = (url: string) => { const f = w.coming.get(url); w.coming.delete(url); f() }
}
const turn = () => new Promise((r) => setTimeout(r, 0))
const settle = async () => { for (let i = 0; i < 12; i++) await turn() }
/** till something of the shop's up. React shows what was waited for no sooner than 0.3 s after the wait began to show (so that nothing flickers), and `settle`'s turns
 * add up to that on Windows (16 ms each) but not on GitHub's Linux (1 ms each): the site's deployments stopped at these scenarios for two days (item 1906) */
const up = (w: Record<string, any>) => vi.waitFor(() => { if (!w.there().length) throw new Error('not up yet') }, { timeout: 5000, interval: 20 })

feature('店裡的東西等檔案到齊，一次做好（第 1833 項，店主：「希望在各個平台的 PC 或筆電上都可以跑得很流暢」）', () => {
  const SHOP = ['地面', '石燈籠', '備料台', '水槽', '招財貓']
  /** the shop: five parts, each made out of a model of its own, all under one Suspense; how often each was made is counted */
  const shop = (w: Record<string, any>, round: (children: ReactNode) => ReactNode) => {
    w.made = Object.fromEntries(SHOP.map((n) => [n, 0]))
    const Part = ({ name }: { name: string }) => {
      const model = useLoader(w.Files, `models/${name}.glb`) as { url: string }
      useMemo(() => { w.made[name]++ }, [])
      return createElement('object3D', { name: model.url })
    }
    for (const n of SHOP) useLoader.preload(w.Files, `models/${n}.glb`)
    w.root = createRoot({ width: 4, height: 4, style: {} } as unknown as HTMLCanvasElement)
    const gl = { render: () => {}, setPixelRatio: () => {}, setSize: () => {}, shadowMap: {}, xr: { addEventListener: () => {}, removeEventListener: () => {} }, domElement: {} }
    w.show = async () => {
      await w.root.configure({ gl: () => gl as unknown as THREE.WebGLRenderer, frameloop: 'never', size: { width: 4, height: 4, top: 0, left: 0 } })
      w.store = w.root.render(createElement(Suspense, { fallback: null }, round(SHOP.map((n) => createElement(Part, { key: n, name: n })))))
      await settle()
    }
    w.there = () => w.store.getState().scene.children.map((o: THREE.Object3D) => o.name)
  }

  scenario('五件東西的模型一個一個到', ({ given, when, then, and }) => {
    given('一間店，每件東西各要一個模型', async (w) => {
      line(w)
      const { FilesIn } = await import('@/scene/render/FilesIn')
      shop(w, (children) => createElement(FilesIn, null, children))
      await w.show()
    })
    when('先到了四個', async (w) => { for (const n of SHOP.slice(0, 4)) { w.come(`models/${n}.glb`); await settle() } })
    then('還沒開始做，不做白工', (w) => { expect(Object.values(w.made)).toEqual([0, 0, 0, 0, 0]); expect(w.there()).toEqual([]) })
    when('最後一個也到了', async (w) => { w.come(`models/${SHOP[4]}.glb`); await up(w) })
    then('整間店一起出現', (w) => { expect(w.there()).toEqual(SHOP.map((n) => `models/${n}.glb`)) })
    and('每件只做了一次', (w) => { expect(w.made).toEqual(Object.fromEntries(SHOP.map((n) => [n, 1]))) })
  })

  scenario('店才開始等一下子，最後一個檔案就到了', ({ given, when, then, and }) => {
    given('一間店，模型只差一個；頁面先等了別的東西，輪到店的時候才開始等', async (w) => {
      line(w)
      w.said = vi.spyOn(console, 'error').mockImplementation(() => {})
      const { FilesIn } = await import('@/scene/render/FilesIn'), other = new Promise<void>((r) => { w.otherCame = r })
      const First = () => { use(other); if (w.last) setTimeout(w.last, 10); w.last = null; return null }
      shop(w, (children) => createElement(Fragment, null, createElement(First), createElement(FilesIn, null, children)))
      for (const n of SHOP.slice(0, 4)) w.come(`models/${n}.glb`)
      w.last = () => w.come(`models/${SHOP[4]}.glb`)
      await w.show()
    })
    when('輪到店；它開始等十毫秒後，最後一個模型到了', async (w) => { w.otherCame(); await up(w) })
    then('整間店一起出現，每件只做一次', (w) => { expect(w.there()).toEqual(SHOP.map((n) => `models/${n}.glb`)); expect(w.made).toEqual(Object.fromEntries(SHOP.map((n) => [n, 1]))) })
    and('React 沒有警告：等過的那一塊，接著做的時候也再叫了一次 use()', (w) => { expect(w.said.mock.calls.map((c: unknown[]) => String((c[0] as Error)?.message ?? c[0]).slice(0, 100))).toEqual([]) })
  })

  scenario('沒有這道等待的話（原本的樣子）', ({ given, when, then }) => {
    given('同一間店，直接做', async (w) => { line(w); shop(w, (children) => children); await w.show() })
    when('五個模型一個一個到', async (w) => { for (const n of SHOP) { w.come(`models/${n}.glb`); await settle() } await up(w) })
    then('先到的東西每來一個新模型就重做一遍', (w) => { expect(w.there()).toHaveLength(5); expect(w.made[SHOP[0]]).toBeGreaterThan(3) })
  })
})

feature('店做到一半，頁面重畫不會讓它從頭來（第 1833 項）', () => {
  const N = 12, gl = { render: () => {}, setPixelRatio: () => {}, setSize: () => {}, shadowMap: {}, xr: { addEventListener: () => {}, removeEventListener: () => {} }, domElement: {} }
  const newRoot = async () => {
    const root = createRoot({ width: 4, height: 4, style: {} } as unknown as HTMLCanvasElement)
    await root.configure({ gl: () => gl as unknown as THREE.WebGLRenderer, frameloop: 'never', size: { width: 4, height: 4, top: 0, left: 0 } })
    return root
  }
  /** a page with the shop in a 3D view of its own, given to it anew each time the page is drawn (as Canvas does); the clock on the page goes on a minute while the
   * shop's being made, its parts 3 ms each; `round`: what stands between the page and the view; there once the shop's seen to be waiting for its last file */
  const page = async (w: Record<string, any>, round: (view: ReactNode) => ReactNode) => {
    line(w)
    const { FilesIn } = await import('@/scene/render/FilesIn')
    const shopRoot = await newRoot(), pageRoot = await newRoot()
    w.made = 0
    const Part = ({ n, minute }: { n: number; minute: number }) => {
      useMemo(() => { w.made++; if (w.made === N / 2) setTimeout(() => w.tick()); for (const t = performance.now(); performance.now() < t + 3;); }, [])
      return createElement('object3D', { name: `${n} ${minute}` })
    }
    const waits = new Promise<void>((r) => { w.waits = r }), Waiting = () => { useLayoutEffect(() => { w.waits() }); return null }
    const View = ({ children }: { children?: ReactNode }) => { useLayoutEffect(() => { w.store = shopRoot.render(children) }); return null }
    const Page = () => {
      const [minute, setMinute] = useState(0)
      w.tick = () => setMinute((m) => m + 1)
      return round(createElement(View, null, createElement(Suspense, { fallback: createElement(Waiting) }, createElement(FilesIn, null, Array.from({ length: N }, (_, n) => createElement(Part, { key: n, n, minute }))))))
    }
    THREE.DefaultLoadingManager.itemStart('models/last.glb')
    pageRoot.render(createElement(Page))
    await waits
    w.come = async () => { THREE.DefaultLoadingManager.itemEnd('models/last.glb'); await up(w) }
    w.there = () => w.store.getState().scene.children.map((o: THREE.Object3D) => o.name)
  }
  const ALL = (minute: number) => Array.from({ length: N }, (_, n) => `${n} ${minute}`)

  scenario('時鐘在店做到一半時跳了一分鐘', ({ given, when, then, and }) => {
    given('一間要分好幾口氣做的店，等最後一個檔案', async (w) => { const { StillWhileMade } = await import('@/scene/render/FilesIn'); await page(w, (view) => createElement(StillWhileMade, null, view)); expect(w.there()).toEqual([]) })
    when('檔案到了，開始做', async (w) => { await w.come() })
    then('每件只做一次', (w) => { expect(w.made).toBe(N) })
    and('做好就換成最新的時間', async (w) => { await vi.waitFor(() => expect(w.there()).toEqual(ALL(1)), { timeout: 5000, interval: 20 }) })
    when('之後時鐘再跳', async (w) => { w.tick(); await settle() })
    then('馬上跟著換', (w) => { expect(w.there()).toEqual(ALL(2)); expect(w.made).toBe(N) })
  })

  scenario('沒有擋著的話（原本的樣子）', ({ when, then }) => {
    // (what's made again is what's made and not yet up: React holds it back till 0.3 s after the wait began to show. On a busy computer that's past at times, the
    // shop's up before the clock goes and nothing's made again; tried again then: item 1986, it failed once in a run of every test)
    when('同一間店，檔案到了，開始做', async (w) => { for (let k = 0; k < 5 && !(w.made > N); k++) { vi.resetModules(); await page(w, (view) => view); await w.come() } })
    then('做好的一半丟掉重來', (w) => { expect(w.there()).toEqual(ALL(1)); expect(w.made).toBeGreaterThan(N) })
  })
})

feature('哪些檔案要等、等到什麼時候（第 1833 項）', () => {
  const begin = async (w: Record<string, any>) => {
    vi.useFakeTimers()
    w.m = THREE.DefaultLoadingManager
    w.gate = await import('@/scene/render/FilesIn')
    w.open = () => w.gate.filesCome() === null
    w.opened = false
  }

  scenario('模型檔到了還要讀，讀好才算到', ({ given, when, then, and }) => {
    given('一個模型：檔案本身，和讀它的那一份', async (w) => { await begin(w); w.m.itemStart('models/a.glb'); w.m.itemStart('models/a.glb'); void w.gate.filesCome().then(() => { w.opened = true }) })
    when('檔案下載完', async (w) => { w.m.itemEnd('models/a.glb'); await vi.advanceTimersByTimeAsync(0) })
    then('還要等', (w) => { expect(w.opened).toBe(false); expect(w.open()).toBe(false) })
    when('它裡面的圖開始讀、模型讀好、圖也好了', async (w) => { w.m.itemStart('blob:1'); w.m.itemEnd('blob:1'); w.m.itemEnd('models/a.glb'); await vi.advanceTimersByTimeAsync(0) })
    then('可以開始做店', (w) => { expect(w.opened).toBe(true); expect(w.open()).toBe(true) })
    and('之後才要的檔案（客人的外套），不會讓店再消失一次', (w) => { w.m.itemStart('models/coat.glb'); expect(w.open()).toBe(true); w.m.itemEnd('models/coat.glb') })
  })

  scenario('天空的光不必等，它在慢的網路上最後才到', ({ given, then }) => {
    given('只剩天空的光還在下載', async (w) => { await begin(w); w.m.itemStart('./hdris/noon.exr?v=1') })
    then('可以開始做店', (w) => { expect(w.open()).toBe(true) })
  })

  scenario('等檔案的空檔，先畫好店一做就要用的圖（架上盤子的釉色）', ({ given, when, then, and }) => {
    given('一個檔案還在路上；五種釉色，一種要畫七毫秒，畫到第三種的時候檔案到了', async (w) => {
      await begin(w)
      w.ahead = await import('@/scene/render/paintAhead')
      let now = 0
      vi.spyOn(performance, 'now').mockImplementation(() => now)
      w.painted = []
      w.ahead.paintFirst(...[1, 2, 3, 4, 5].map((n) => () => { now += 7; w.painted.push(n); if (n === 3) w.m.itemEnd('models/a.glb'); return Object.assign(new THREE.Texture(), { name: `釉色${n}` }) }))
      w.ahead.paintAhead(() => { w.painted.push('小碟'); return new THREE.Texture() })
      w.m.itemStart('models/a.glb')
      void w.gate.filesCome().then(() => { w.opened = true })
    })
    then('不在做畫面的當下畫', (w) => { expect(w.painted).toEqual([]) })
    when('過了一會兒', async () => { await vi.advanceTimersByTimeAsync(100) })
    then('檔案一到就讓店先做：那一口氣（一次最多兩種）畫完就停', (w) => { expect(w.opened).toBe(true); expect(w.painted).toEqual([1, 2, 3, 4]) })
    when('等著色程式的時候', async (w) => { w.sent = []; const all = w.ahead.paintNow((t: THREE.Texture) => w.sent.push(t.name)); await vi.advanceTimersByTimeAsync(100); await all })
    then('接著畫剩下的，先畫好的不重畫', (w) => { expect(w.painted).toEqual([1, 2, 3, 4, 5, '小碟']) })
    and('每一張都送上了顯示卡', (w) => { expect(w.sent).toEqual(['釉色1', '釉色2', '釉色3', '釉色4', '釉色5', '']) })
  })

  scenario('有一個檔案一直不來', ({ given, when, then, and }) => {
    given('兩個檔案在路上', async (w) => { await begin(w); w.m.itemStart('models/a.glb'); w.m.itemStart('models/b.glb'); void w.gate.filesCome().then(() => { w.opened = true }) })
    when('第 15 秒來了一個，另一個沒有消息', async (w) => { await vi.advanceTimersByTimeAsync(15_000); w.m.itemEnd('models/a.glb'); await vi.advanceTimersByTimeAsync(15_000) })
    then('網路還活著，再等等', (w) => { expect(w.opened).toBe(false) })
    when('連續 20 秒什麼都沒來', async (w) => { await vi.advanceTimersByTimeAsync(5_000) })
    then('不等了，先用手上有的做', (w) => { expect(w.opened).toBe(true) })
    and('載入失敗的檔案也算有了結果', async (w) => {
      vi.resetModules()
      const again = await import('@/scene/render/FilesIn')
      w.m.itemStart('models/c.glb'); expect(again.filesCome()).not.toBeNull()
      w.m.itemError('models/c.glb'); w.m.itemEnd('models/c.glb'); expect(again.filesCome()).toBeNull()
    })
  })
})
