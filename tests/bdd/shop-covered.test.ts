import * as THREE from 'three'
import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'

const turn = () => new Promise((r) => setTimeout(r, 0))
const settle = async () => { for (let i = 0; i < 12; i++) await turn() }
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.doUnmock('@/scene/render/quality'); vi.doUnmock('@/scene/render/Prewarm'); vi.resetModules() })

/** the page in a laptop's window, the shop's 3D view with its pacer in it, the screen's frames given by hand (60 a second): how far the game's moved on at each,
 * how often it's drawn. `size`: the window made that large; `loaded`: the shop ready to be shown (Prewarm) */
const shop = async (w: Record<string, any>, speed: number, ready = true) => {
  let now = 1000, asked: ((t: number) => void)[] = []
  const heard: Record<string, Set<() => void>> = {}, wait = new Set<() => void>()
  vi.stubGlobal('requestAnimationFrame', (f: (t: number) => void) => asked.push(f))
  vi.stubGlobal('cancelAnimationFrame', () => {})
  const page = { hidden: false, addEventListener: () => {}, removeEventListener: () => {}, documentElement: { dataset: {} } }
  vi.stubGlobal('document', page)
  const win = { document: page, navigator: { userAgent: 'laptop' }, innerWidth: 1536, innerHeight: 730, addEventListener: (k: string, f: () => void) => { (heard[k] ??= new Set()).add(f) }, removeEventListener: (k: string, f: () => void) => { heard[k]?.delete(f) } }
  vi.stubGlobal('window', win)
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.resetModules()
  vi.doMock('@/scene/render/quality', () => ({ FIRST_PACE: 0, QUALITY: { tier: 'high' }, stepDown: () => {} }))
  vi.doMock('@/scene/render/Prewarm', () => ({ whenWarm: (f: () => void) => { if (ready) f(); else wait.add(f); return () => { wait.delete(f) } } }))
  const { createElement } = await import('react'), fiber = await import('@react-three/fiber')
  const { FramePacer } = await import('@/scene/render/FramePacer'), { useShopView } = await import('@/app/hooks')
  w.sfx = await import('@/scene/interact/sfx')
  w.size = async (width: number, height: number) => { win.innerWidth = width; win.innerHeight = height; for (const f of [...heard.resize]) f(); await settle() }
  w.loaded = () => { ready = true; for (const f of [...wait]) f(); wait.clear() }
  w.steps = []; w.drawn = 0
  const Beat = () => { fiber.useFrame((_, dt) => { w.steps.push(dt) }); return null }
  const Page = () => { w.shown = useShopView(speed, false, false); return null }
  const root = fiber.createRoot({ width: 4, height: 4, style: {} } as unknown as HTMLCanvasElement)
  const gl = { render: () => { w.drawn++ }, setPixelRatio: () => {}, getPixelRatio: () => 1, setSize: () => {}, shadowMap: {}, xr: { addEventListener: () => {}, removeEventListener: () => {} }, domElement: {} }
  await root.configure({ gl: () => gl as unknown as THREE.WebGLRenderer, frameloop: 'always', size: { width: 4, height: 4, top: 0, left: 0 } })
  root.render([createElement(Page, { key: 'page' }), createElement(FramePacer, { key: 'pacer' }), createElement(Beat, { key: 'beat' })])
  await settle()
  /** `s` seconds of the screen's frames */
  w.run = (s: number) => {
    w.steps.length = 0; w.drawn = 0
    for (let i = 0; i < Math.round(s * 60); i++) { now += 1000 / 60; const list = asked; asked = []; for (const f of list) f(now) }
    return w.steps.reduce((a: number, b: number) => a + b, 0)
  }
}

/** a page with sound in it: `play()` a sound through to the speakers, `loud()` how loud they let it through; its music stopped or let play by `muted()` */
const speakers = async (w: Record<string, any>) => {
  class AudioNode { context: unknown; constructor(c: unknown) { this.context = c } connect(to: unknown) { return to } }
  class AudioDestinationNode extends AudioNode {}
  vi.stubGlobal('AudioNode', AudioNode); vi.stubGlobal('AudioDestinationNode', AudioDestinationNode)
  const gains: { value: number }[] = []
  const ctx: Record<string, unknown> = { state: 'running', currentTime: 0, createGain: () => { const n = new AudioNode(ctx) as AudioNode & { gain: unknown }; const g = { value: 1, cancelScheduledValues: () => {} }; n.gain = g; gains.push(g); return n } }
  ctx.destination = new AudioDestinationNode(ctx)
  vi.resetModules()
  const sfx = await import('@/scene/interact/sfx')
  w.sfx = sfx
  w.play = () => { new AudioNode(ctx).connect(ctx.destination) }
  w.loud = () => gains[0].value
}

feature('視窗縮到手機大小時，店停在卡片底下，放大就接著走（第 1833 項）', () => {
  for (const [name, speed] of [['一倍速', 1], ['兩倍速', 2]] as const) scenario(name, ({ given, when, then, and }) => {
    given('店正在畫', async (w) => { await shop(w, speed); w.run(0.5); expect(w.run(1)).toBeCloseTo(speed, 1); expect(w.drawn).toBeGreaterThan(55) })
    when('視窗縮到手機那麼小，過了一分鐘', async (w) => { await w.size(560, 900); w.run(0.1); w.went = w.run(60) })
    then('卡片蓋著店', (w) => { expect(w.shown).toBe('covered') })
    and('店一格都沒畫，時間也停著，沒有聲音', (w) => { expect(w.drawn).toBe(0); expect(w.went).toBe(0); expect(w.sfx.sfxMuted()).toBe(true) })
    when('視窗放大', async (w) => { await w.size(1536, 730); w.went = w.run(1) })
    then('接著畫，聲音也回來', (w) => { expect(w.shown).toBe('shop'); expect(w.drawn).toBeGreaterThan(55); expect(w.sfx.sfxMuted()).toBe(false) })
    and('從停下來的地方接著走，不會一下子跳一分鐘', (w) => { expect(w.went).toBeGreaterThan(0.9 * speed); expect(w.went).toBeLessThan(1.2 * speed); expect(Math.max(...w.steps)).toBeLessThan(0.12 * speed) })
  })

  scenario('還在載入時就縮小', ({ given, when, then, and }) => {
    given('店還沒準備好', async (w) => { await shop(w, 1, false); w.run(0.5) })
    when('視窗縮到手機那麼小', async (w) => { await w.size(560, 900); w.run(0.1); w.went = w.run(1) })
    then('卡片底下照樣畫，貼圖和著色程式照樣準備', (w) => { expect(w.shown).toBe('covered'); expect(w.drawn).toBeGreaterThan(55) })
    and('時間停著，沒有聲音', (w) => { expect(w.went).toBe(0); expect(w.sfx.sfxMuted()).toBe(true) })
    when('準備好了', (w) => { w.loaded(); w.run(0.1); w.run(1) })
    then('才停下來不畫', (w) => { expect(w.drawn).toBe(0) })
    when('視窗放大', async (w) => { await w.size(1536, 730); w.went = w.run(1) })
    then('接著畫、接著走', (w) => { expect(w.drawn).toBeGreaterThan(55); expect(w.went).toBeGreaterThan(0.9) })
  })

  scenario('還在載入時縮小，又馬上放大', ({ given, when, then }) => {
    given('店還沒準備好', async (w) => { await shop(w, 1, false); w.run(0.5) })
    when('縮小又放大，之後才準備好', async (w) => { await w.size(560, 900); w.run(0.5); await w.size(1536, 730); w.run(0.5); w.loaded(); w.went = w.run(1) })
    then('店照常畫著', (w) => { expect(w.drawn).toBeGreaterThan(55); expect(w.went).toBeGreaterThan(0.9) })
  })

  scenario('聲音也停', ({ given, when, then, and }) => {
    given('抽油煙機在響', async (w) => { await speakers(w); w.play(); expect(w.loud()).toBe(1); expect(w.sfx.sfxMuted()).toBe(false) })
    when('卡片蓋上去', (w) => { w.sfx.hushSfx(true) })
    then('聽不到了，音樂也停（音樂看的是同一個開關）', (w) => { expect(w.loud()).toBe(0); expect(w.sfx.sfxMuted()).toBe(true) })
    when('放大', (w) => { w.sfx.hushSfx(false) })
    then('又有聲音', (w) => { expect(w.loud()).toBe(1); expect(w.sfx.sfxMuted()).toBe(false) })
    and('玩家自己關掉的，放大後還是關著', (w) => { w.sfx.setSfxMuted(true); w.sfx.hushSfx(true); w.sfx.hushSfx(false); expect(w.loud()).toBe(0); expect(w.sfx.sfxMuted()).toBe(true) })
  })
})
