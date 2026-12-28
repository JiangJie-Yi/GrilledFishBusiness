import * as THREE from 'three'
import { createElement, useEffect } from 'react'
import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.resetModules() })

feature('之後才用得到的著色程式，載入時先各畫一次（第 1833 項）', () => {
  /** a shop with someone in it, two samples there only for their programs; `frame(false)`: one the renderer leaves out */
  const shop = async (w: Record<string, any>) => {
    vi.stubGlobal('window', { location: { search: '' }, matchMedia: () => ({ matches: false }) })
    w.next = []
    vi.stubGlobal('requestAnimationFrame', (f: () => void) => w.next.push(f))
    w.scene = new THREE.Scene()
    w.folk = new THREE.SkinnedMesh(new THREE.BoxGeometry(), new THREE.MeshToonMaterial()); w.scene.add(w.folk)
    w.once = [0, 1].map(() => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshToonMaterial()))
    /** how many frames each sample's been drawn in, and drawn into a picture of its own */
    w.seen = [0, 0]
    const drawn = (to: object | null) => w.scene.onAfterRender({ getRenderTarget: () => to })
    w.frame = async (draws = true) => {
      if (draws) { w.once.forEach((o: THREE.Object3D, i: number) => { if (o.parent === w.scene) w.seen[i]++ }); drawn(null) } else drawn({})
      for (const f of w.next.splice(0)) f()
      await Promise.resolve()
    }
    w.warm = (figures: THREE.Object3D[] = []) => { w.done = false; void w.how(w.scene, w.once, figures).then(() => { w.done = true }) }
    w.how = (await import('@/scene/render/Prewarm')).warmShadows
  }

  scenario('載入幕後面畫幾格就收走，店裡不留東西', ({ given, when, then, and }) => {
    given('店裡有一個人，和兩件只為了著色程式準備的樣品', shop)
    when('準備好了，開始暖', (w) => w.warm())
    then('不管鏡頭看哪裡都會畫到，也不會被合進店裡的靜物', (w) => { for (const o of w.once) { expect(o.frustumCulled).toBe(false); expect(o.userData.noWorld).toBe(true) } })
    when('畫到暖完', async (w) => { for (let i = 0; i < 20 && !w.done; i++) await w.frame() })
    then('兩件都畫過，影子的圖也至少輪過一整輪（三格）', (w) => { expect(w.done).toBe(true); expect(Math.min(...w.seen)).toBeGreaterThanOrEqual(3); expect(Math.max(...w.seen)).toBeLessThan(8) })
    and('樣品收走了，人也恢復原來的樣子', (w) => { expect(w.scene.children).toEqual([w.folk]); expect(w.folk.castShadow).toBe(false); expect(w.folk.frustumCulled).toBe(true) })
  })

  scenario('只為了先畫幾格而站在店裡的店員，等著色程式編好時已經收走了', ({ given, when, then, and }) => {
    given('請編的時候店裡有客人和一個店員；店員後來被收走', async (w) => {
      await shop(w)
      w.staff = new THREE.Group(); w.body = new THREE.SkinnedMesh(new THREE.BoxGeometry(), new THREE.MeshToonMaterial()); w.staff.add(w.body)
    })
    when('開始暖', (w) => w.warm([w.folk, w.body]))
    then('店員站回來畫，也畫進影子裡；客人原地不動', (w) => { expect(w.scene.children).toContain(w.staff); expect(w.body.castShadow).toBe(true); expect(w.folk.parent).toBe(w.scene) })
    when('畫到暖完', async (w) => { for (let i = 0; i < 20 && !w.done; i++) await w.frame() })
    then('又收走了', (w) => { expect(w.done).toBe(true); expect(w.scene.children).toEqual([w.folk]) })
    and('恢復原來的樣子', (w) => { expect(w.body.castShadow).toBe(false) })
  })

  scenario('站回來畫的店員，中途被放回他自己的位置', ({ given, when, then }) => {
    given('一個已經收走的店員站回店裡暖', async (w) => { await shop(w); w.staff = new THREE.Group(); w.body = new THREE.SkinnedMesh(new THREE.BoxGeometry(), new THREE.MeshToonMaterial()); w.staff.add(w.body); w.warm([w.body]); await w.frame() })
    when('他正式上工，站進廚房', (w) => { w.kitchen = new THREE.Group(); w.scene.add(w.kitchen); w.kitchen.add(w.staff) })
    when('畫到暖完', async (w) => { for (let i = 0; i < 20 && !w.done; i++) await w.frame() })
    then('留在廚房，不會被一起收走', (w) => { expect(w.done).toBe(true); expect(w.staff.parent).toBe(w.kitchen) })
  })

  scenario('這幾格剛好在等晚到的圖、沒有畫，就多等幾格；一直沒畫也不會卡住載入幕', ({ given, when, then, and }) => {
    given('開始暖了', async (w) => { await shop(w); w.warm() })
    when('十格都沒有真的畫出來', async (w) => { for (let i = 0; i < 10; i++) await w.frame(false) })
    then('還沒收走', (w) => { expect(w.done).toBe(false); expect(w.once[0].parent).toBe(w.scene) })
    when('開始畫了', async (w) => { for (let i = 0; i < 5; i++) await w.frame() })
    then('畫過才收走', (w) => { expect(w.done).toBe(true); expect(w.seen[0]).toBeGreaterThanOrEqual(3) })
    and('再暖一次，這次從頭到尾都沒畫，最多兩秒也會放行', async (w) => { w.warm(); let n = 0; while (!w.done && n < 1000) { await w.frame(false); n++ } expect(n).toBeLessThanOrEqual(120) })
  })
})

feature('店一進齊，全部的著色程式一起請編，不等店先畫過一次（第 1833 項，店主：「希望在各個平台的 PC 或筆電上都可以跑得很流暢」）', () => {
  /** a card that takes the programs it's asked for and has them ready only once it's told to; a loop of frames that draws unless it's held (`state.making`) */
  const shop = async (w: Record<string, any>) => {
    vi.stubGlobal('window', { location: { search: '' }, matchMedia: () => ({ matches: false }) })
    vi.spyOn(console, 'info').mockImplementation(() => {})
    w.next = []
    vi.stubGlobal('requestAnimationFrame', (f: () => void) => w.next.push(f))
    w.asked = 0; w.linking = [] as (() => void)[]
    w.card = () => {
      const kept = new Map<object, { programs?: unknown }>()
      const get = (o: object) => { if (!kept.has(o)) kept.set(o, {}); return kept.get(o)! }
      return {
        properties: { get }, info: { programs: [] }, initTexture: () => {}, getRenderTarget: () => null,
        compileAsync: (o: THREE.Object3D) => { w.asked++; o.traverse((q) => { const m = (q as THREE.Mesh).material as THREE.Material; if (m) get(m).programs = new Map() }); return new Promise<void>((done) => w.linking.push(done)) },
      }
    }
    w.gl = w.card()
    w.has = (o: THREE.Mesh) => w.gl.properties.get(o.material).programs !== undefined
    const thing = (shown = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.ShaderMaterial()); o.visible = shown; return o }
    w.thing = thing
    w.scene = new THREE.Scene()
    w.seen = thing(); w.hidden = thing(false); w.sample = thing()
    w.scene.add(w.seen, w.hidden)
    w.camera = new THREE.PerspectiveCamera()
    w.state = { making: false }; w.pictures = 30; w.drawn = 0
    /** a frame of the loop: a picture sent, or, all of them there and nothing held, the shop drawn */
    w.frame = async () => {
      if (w.pictures > 0) w.pictures--
      else if (!w.state.making) { w.drawn++; w.scene.onAfterRender(w.gl) }
      for (const f of w.next.splice(0)) f()
      for (let i = 0; i < 8; i++) await Promise.resolve()
    }
    w.link = async () => { for (const f of w.linking.splice(0)) f(); await new Promise((r) => setTimeout(r, 0)) }
    const { warmAll, warmLater } = await import('@/scene/render/Prewarm')
    w.warmLater = warmLater
    warmLater(w.sample)
    w.start = () => { w.done = false; w.made = 0; void warmAll(w.gl, w.scene, w.camera, { waiting: () => w.pictures > 0 }, w.state, () => { w.made++ }).then(() => { w.done = true }) }
  }

  scenario('圖還在送，程式已經在編', ({ given, when, then, and }) => {
    given('店裡有看得到的、藏著的東西，還有一件之後才用得到的樣品；圖還有三十張沒送', shop)
    when('最後一批東西進來了', async (w) => { w.start(); await w.frame() })
    then('三件的程式都請編了', (w) => { expect([w.seen, w.hidden, w.sample].map(w.has)).toEqual([true, true, true]) })
    when('程式編好了，圖還沒送完', async (w) => { await w.link(); for (let i = 0; i < 10; i++) await w.frame() })
    then('還不畫', (w) => { expect(w.pictures).toBeGreaterThan(0); expect(w.state.making).toBe(true); expect(w.drawn).toBe(0) })
    when('圖也送完了', async (w) => { for (let i = 0; i < 40 && !w.done; i++) await w.frame() })
    then('畫幾格，載入幕就可以收了', (w) => { expect(w.done).toBe(true); expect(w.drawn).toBeGreaterThanOrEqual(3); expect(w.drawn).toBeLessThan(8) })
    and('這段時間沒有別的東西進來，不必再編第二次', async (w) => { const { behindRoomTemplates } = await import('@/scene/render/behindRoom'); expect(w.asked).toBe(2 + behindRoomTemplates().length) })
  })

  scenario('編到一半才進來的東西，藏著的也不漏', ({ given, when, then, and }) => {
    given('程式正在編', async (w) => { await shop(w); w.pictures = 0; w.start(); await w.frame() })
    when('店裡多了一件藏著的東西，另外又給了一件之後才用得到的樣品', (w) => { w.late = w.thing(false); w.scene.add(w.late); w.extra = w.thing(); w.warmLater(w.extra) })
    then('樣品的程式當場請編', (w) => { expect(w.has(w.extra)).toBe(true) })
    when('編好了，畫幾格', async (w) => { await w.link(); for (let i = 0; i < 6; i++) await w.frame() })
    then('載入幕還蓋著，那件藏著的也請編了', (w) => { expect(w.done).toBe(false); expect(w.has(w.late)).toBe(true) })
    when('它也編好了', async (w) => { await w.link(); for (let i = 0; i < 12 && !w.done; i++) await w.frame() })
    then('才收，樣品的圖只交代過一次', (w) => { expect(w.done).toBe(true); expect(w.made).toBe(1) })
    and('之後再給樣品，也是當場編', (w) => { const o = w.thing(); w.warmLater(o); expect(w.has(o)).toBe(true) })
  })

  scenario('立體的店收掉，又重做一間（視窗縮得像手機一樣小，再放大）', ({ given, when, then, and }) => {
    /** the warming-up for real, in a 3D view of its own with the last of the shop's stages, on a card new with it; a turn: a frame, the programs asked for made */
    const open = async (w: Record<string, any>) => {
      const { createRoot } = await import('@react-three/fiber'), { Prewarm, whenWarm } = await import('@/scene/render/Prewarm'), { Later, laterPending } = await import('@/scene/render/Later')
      const gl = w.gl = Object.assign(w.card(), { render: (s: THREE.Scene) => { w.drawn++; (s.onAfterRender as unknown as (r: unknown) => void)(gl) }, setPixelRatio: () => {}, setSize: () => {}, shadowMap: {}, xr: { addEventListener: () => {}, removeEventListener: () => {} }, domElement: {} })
      const Here = () => { useEffect(() => { w.here = true; return () => { w.here = false } }, []); return null }
      const root = createRoot({ width: 4, height: 4, style: {} } as unknown as HTMLCanvasElement)
      await root.configure({ gl: () => gl as unknown as THREE.WebGLRenderer, frameloop: 'never', size: { width: 4, height: 4, top: 0, left: 0 } })
      const { scene, camera } = root.render([createElement(Prewarm, { key: '暖' }), createElement(Later, { key: '最後一批', stage: 3 }, null), createElement(Here, { key: '在' })]).getState()
      w.warm = false; whenWarm(() => { w.warm = true })
      for (let i = 0; i < 400 && !w.here; i++) await new Promise((r) => setTimeout(r, 5))
      const turn = async () => { gl.render(scene, camera); for (const f of w.next.splice(0)) f(); await w.link(); await new Promise((r) => setTimeout(r, 5)) }
      for (let i = 0; i < 60 && !(w.warm && laterPending() === 0); i++) await turn()
      // (gone once React's told those in it so: 30 ms was too soon now and then with the machine busy, and the nightly push skips its push when a test fails)
      w.close = async () => { root.render(null); for (let i = 0; i < 400 && w.here; i++) await new Promise((r) => setTimeout(r, 20)); await new Promise((r) => setTimeout(r, 30)) }
    }
    given('程式碼載入時就交出一件樣品，那時還沒有立體的店', async (w) => { await shop(w); vi.stubGlobal('location', { search: '' }); vi.stubGlobal('cancelAnimationFrame', () => {}); Object.assign(window, { setInterval, clearInterval, setTimeout, clearTimeout, requestIdleCallback: () => 0, cancelIdleCallback: () => {} }) })
    when('店開了，也暖好了', async (w) => { w.wrong = vi.spyOn(console, 'error'); await open(w) })
    then('樣品的程式編好了', (w) => { expect(w.wrong.mock.calls).toEqual([]); expect(w.warm).toBe(true); expect(w.has(w.sample)).toBe(true) })
    when('收掉，再做一間，在新的顯示卡環境裡', async (w) => { await w.close(); w.first = w.gl; await open(w) })
    then('重新暖過一次，樣品也在新的環境裡編好了', (w) => { expect(w.gl).not.toBe(w.first); expect(w.warm).toBe(true); expect(w.has(w.sample)).toBe(true) })
    when('又收掉', async (w) => { await w.close(); const { whenWarm } = await import('@/scene/render/Prewarm'); w.told = 0; whenWarm(() => { w.told++ }) })
    then('等著暖好才要做的事，會等到下一間', (w) => { expect(w.told).toBe(0) })
  })

  scenario('有一件東西怎麼編都沒有程式：不會一直重來', ({ given, when, then }) => {
    given('店裡有一件編不出程式的東西', async (w) => { await shop(w); w.pictures = 0; const ask = w.gl.compileAsync; w.bad = w.thing(); w.scene.add(w.bad); w.gl.compileAsync = (o: THREE.Object3D) => { const p = ask(o); delete w.gl.properties.get(w.bad.material).programs; return p } })
    when('編好、畫幾格', async (w) => { w.start(); await w.frame(); await w.link(); w.first = w.asked; for (let i = 0; i < 20 && !w.done; i++) await w.frame() })
    then('一輪就結束', (w) => { expect(w.done).toBe(true); expect(w.asked).toBe(w.first) })
  })
})
