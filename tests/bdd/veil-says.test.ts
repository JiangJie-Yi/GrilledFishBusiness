import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { createElement as h, Suspense, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createRoot, extend } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { framesFail } from '@/game/system/veilWait'
import { stuckWords } from '@/data/loadingLines'
import { Crash } from '@/ui/screens/Crash'
import { LoadingScreen } from '@/ui/screens/LoadingScreen'

// (of drei, the two that are used here: the whole of it brings three's old CommonJS build in with it)
vi.mock('@react-three/drei', async () => ({ ...(await import('@react-three/drei/core/Progress.js')), ...(await import('@react-three/drei/core/Gltf.js')) }))
extend({ Group: THREE.Group })
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

/** the card over a 3D view that broke, its words left out (there's no page here to write them on): it catches and tells as it does */
class Card extends Crash { render() { return this.state.error ? null : this.props.children } }

/** a page loading: the shop being made behind the loading screen, and the card there to catch what goes wrong in it; `breaks`: something does */
const load = async (w: Record<string, any>, shop: ReactNode, breaks = false) => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  w.broke = null
  const canvas = { style: {}, addEventListener() {}, removeEventListener() {} } as unknown as HTMLCanvasElement
  const gl = { render() {}, setSize() {}, setPixelRatio() {}, domElement: canvas, shadowMap: {}, xr: { addEventListener() {}, removeEventListener() {} } } as unknown as THREE.WebGLRenderer
  w.root = createRoot(canvas)
  await w.root.configure({ gl: () => gl, frameloop: 'never', size: { width: 1920, height: 1080, top: 0, left: 0 } })
  w.root.render(h(Card, { inline: true, onCaught: (e) => { w.broke = e }, children: h(Suspense, { fallback: null }, shop) }))
  if (breaks) await vi.waitFor(() => { if (!w.broke) throw new Error('nothing broke') }, { timeout: 5000, interval: 10 })
  else await new Promise((r) => setTimeout(r, 50))
}
/** what's on the loading screen: its words, whether it has the button, whether it still has its bar */
const veil = (w: Record<string, any>) => {
  const page = renderToStaticMarkup(h(LoadingScreen, { broke: w.broke ?? null, lost: !!w.lost })), at = page.indexOf('loading-stage')
  return { words: page.slice(at).replace(/<[^>]*>/g, ' '), button: /<button[^>]*>.*重新載入<\/button>/.test(page), bar: page.includes('loading-bar') }
}

feature('店還在載入，3D 就出錯了：載入畫面說明一句，給重新載入的按鈕（第 1845 項）', () => {
  scenario('店做到一半，有一樣東西出錯', ({ given, when, then, and }) => {
    given('一座石燈籠，它的模型裡少了一塊', (w) => { w.nodes = {}; w.Lantern = () => h('group', { name: w.nodes.stone.name }) })
    when('店做到它', async (w) => { await load(w, h(w.Lantern), true); expect(w.broke).toBeInstanceOf(TypeError) })
    then('載入畫面說 3D 畫面出錯了，不會一直等下去', (w) => { expect(veil(w).words).toContain('3D 畫面出錯了') })
    and('有重新載入的按鈕', (w) => { expect(veil(w).button).toBe(true) })
    and('進度條收起來：再等也不會往前', (w) => { expect(veil(w).bar).toBe(false) })
  })

  scenario('一個模型抓不到', ({ given, when, then, and, but }) => {
    given('網站上少了一個模型（404）', () => { vi.stubGlobal('fetch', async (r: Request) => ({ ok: false, status: 404, statusText: 'Not Found', url: r.url })) })
    when('店要用它', (w) => { w.Sign = ({ file }: { file: string }) => h('group', { name: useGLTF(`http://shop.test/models/${file}.glb`).scene.name }); return load(w, h(w.Sign, { file: 'kanban' }), true) })
    then('載入畫面說有檔案沒有載入成功', (w) => { expect(w.broke?.message).toContain('404'); expect(veil(w).words).toContain('有檔案沒有載入成功') })
    and('有重新載入的按鈕', (w) => { expect(veil(w).button).toBe(true) })
    when('是網路斷了一下，不是少了檔案', (w) => { vi.stubGlobal('fetch', async () => { throw new TypeError('Failed to fetch') }); return load(w, h(w.Sign, { file: 'noren' }), true) })
    then('一樣說明，一樣有按鈕', (w) => { expect(w.broke?.message).toContain('Failed to fetch'); expect(veil(w)).toMatchObject({ words: expect.stringContaining('有檔案沒有載入成功'), button: true }) })
    but('程式的錯誤訊息不給玩家看', (w) => { expect(veil(w).words).not.toMatch(/fetch|noren|glb/) })
  })

  scenario('店做好了，每一格要畫的時候卻都出錯：這一種沒有卡片接得住', ({ given, then, but, and }) => {
    /** the first of these errors (ms) at which it's said */
    const said = (times: number[]) => { const run = { from: 0, last: -Infinity }; return times.find((t) => framesFail(run, t)) }
    const every = (gap: number, from: number, to: number) => Array.from({ length: Math.floor((to - from) / gap) }, (_, i) => from + i * gap)
    given('一秒六十格', (w) => { w.frames = (from: number, to: number) => every(16, from, to) })
    then('連續五秒都這樣，載入畫面就說明', (w) => { const at = said(w.frames(3000, 20000)); expect(at).toBeGreaterThanOrEqual(8000); expect(at).toBeLessThan(8100) })
    but('只亂了三秒就好了，不說', (w) => { expect(said([...w.frames(3000, 6000), ...w.frames(9000, 12000)])).toBeUndefined() })
    and('偶爾出一個錯，過多久都不說', () => { expect(said(every(2000, 3000, 90000))).toBeUndefined() })
  })

  scenario('正常載入', ({ given, then, and }) => {
    given('一間好好的店正在進來', async (w) => { await load(w, h('group')); expect(w.root).toBeDefined() })
    then('載入畫面沒有說出錯，也沒有按鈕', (w) => { expect(w.broke).toBeNull(); expect(veil(w).words).not.toMatch(/錯|沒有|中斷|打不開/); expect(veil(w).button).toBe(false) })
    and('進度條在', (w) => { expect(veil(w).bar).toBe(true) })
  })

  scenario('載入到一半，顯示卡停掉 3D 畫面', ({ given, then, and }) => {
    given('瀏覽器收走了 3D 畫面，頁面過幾秒會自己重新載入', (w) => { w.lost = true })
    then('載入畫面說中斷了，正在自動重新載入', (w) => { expect(veil(w).words).toMatch(/3D 畫面中斷了.*自動重新載入/) })
    and('不想等的人可以自己按', (w) => { expect(veil(w).button).toBe(true) })
    and('這時 3D 裡又跟著出了別的錯，說的還是中斷', (w) => { w.broke = new Error('Cannot read properties of null'); expect(veil(w).words).toContain('3D 畫面中斷了') })
  })

  scenario('沒有出錯，只是好一陣子沒有東西進來', ({ given, then, but, and }) => {
    given('玩家開的是上線的網頁，不是開發用的那一頁', (w) => { w.says = (failed: number) => stuckWords(failed, false) })
    then('說好像卡住了，可以再等一下', (w) => { expect(w.says(0)).toMatch(/載入好像卡住了.*再等一下/) })
    and('有檔案沒進來，就請他重新載入', (w) => { expect(w.says(2)).toMatch(/有 2 個檔案沒有載入成功.*重新載入/) })
    but('模型在更新、開發伺服器在重啟，只有開發時才說', (w) => { expect(w.says(0) + w.says(2)).not.toMatch(/模型|開發/); expect(stuckWords(0, true)).toContain('開發伺服器') })
  })

  scenario('瀏覽器不肯開 3D 畫面', ({ given, then }) => {
    given('做 3D 畫面時被瀏覽器拒絕', (w) => { w.broke = new Error('Error creating WebGL context.') })
    then('載入畫面說要把瀏覽器整個關掉再打開：這種時候重新載入沒有用', (w) => { expect(veil(w).words).toMatch(/打不開 3D 畫面.*關掉再打開/) })
  })

  scenario('按鈕要按得到：魚後面那圈光比魚大一半，往下蓋到按鈕上面', ({ given, then }) => {
    given('載入畫面的樣式（一開頁那張靜態的也是這一份）', (w) => { w.css = readFileSync(new URL('../../src/styles/loading.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '') })
    then('魚和那圈光只給人看，滑鼠穿過去點到按鈕', (w) => { expect(w.css.match(/\.fish-emblem-wrap \{([^}]*)\}/)?.[1]).toContain('pointer-events: none') })
  })

  scenario('開發時把程式改好了，3D 重新放進頁面', ({ given, when, then }) => {
    given('載入時出過錯的店', async (w) => { await load(w, h(() => { throw new Error('寫錯了') }), true); expect(veil(w).button).toBe(true) })
    when('壞掉的那一份拿下來，換上好的', async (w) => { w.root.unmount(); await new Promise((r) => setTimeout(r, 50)) })
    then('載入畫面繼續等店進來，不再說出錯', (w) => { expect(veil(w)).toMatchObject({ button: false, bar: true }) })
  })
})
