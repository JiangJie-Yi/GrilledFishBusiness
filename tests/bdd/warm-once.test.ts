import * as THREE from 'three'
import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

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
    w.warm = () => { w.done = false; void w.how(w.scene, w.once).then(() => { w.done = true }) }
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

  scenario('這幾格剛好在等晚到的圖、沒有畫，就多等幾格；一直沒畫也不會卡住載入幕', ({ given, when, then, and }) => {
    given('開始暖了', async (w) => { await shop(w); w.warm() })
    when('十格都沒有真的畫出來', async (w) => { for (let i = 0; i < 10; i++) await w.frame(false) })
    then('還沒收走', (w) => { expect(w.done).toBe(false); expect(w.once[0].parent).toBe(w.scene) })
    when('開始畫了', async (w) => { for (let i = 0; i < 5; i++) await w.frame() })
    then('畫過才收走', (w) => { expect(w.done).toBe(true); expect(w.seen[0]).toBeGreaterThanOrEqual(3) })
    and('再暖一次，這次從頭到尾都沒畫，最多兩秒也會放行', async (w) => { w.warm(); let n = 0; while (!w.done && n < 1000) { await w.frame(false); n++ } expect(n).toBeLessThanOrEqual(120) })
  })
})
