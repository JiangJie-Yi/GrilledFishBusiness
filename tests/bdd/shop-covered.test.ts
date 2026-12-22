import * as THREE from 'three'
import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'

const turn = () => new Promise((r) => setTimeout(r, 0))
const settle = async () => { for (let i = 0; i < 12; i++) await turn() }
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.doUnmock('@/scene/render/quality'); vi.resetModules() })

/** the shop's 3D view with its pacer in it, the screen's frames given by hand (60 a second): how far the game's moved on at each, how often it's drawn */
const shop = async (w: Record<string, any>, speed: number) => {
  let now = 1000, asked: ((t: number) => void)[] = []
  vi.stubGlobal('requestAnimationFrame', (f: (t: number) => void) => asked.push(f))
  vi.stubGlobal('cancelAnimationFrame', () => {})
  const page = { hidden: false, addEventListener: () => {}, removeEventListener: () => {}, documentElement: { dataset: {} } }
  vi.stubGlobal('document', page)
  vi.stubGlobal('window', { document: page, addEventListener: () => {}, removeEventListener: () => {} })
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.resetModules()
  vi.doMock('@/scene/render/quality', () => ({ FIRST_PACE: 0, QUALITY: { tier: 'high' }, stepDown: () => {} }))
  const { createElement } = await import('react'), fiber = await import('@react-three/fiber')
  const { FramePacer, coverShop } = await import('@/scene/render/FramePacer'), { GAME_SPEED } = await import('@/scene/kit/speed')
  GAME_SPEED.value = speed
  w.cover = coverShop
  w.steps = []; w.drawn = 0
  const Beat = () => { fiber.useFrame((_, dt) => { w.steps.push(dt) }); return null }
  const root = fiber.createRoot({ width: 4, height: 4, style: {} } as unknown as HTMLCanvasElement)
  const gl = { render: () => { w.drawn++ }, setPixelRatio: () => {}, getPixelRatio: () => 1, setSize: () => {}, shadowMap: {}, xr: { addEventListener: () => {}, removeEventListener: () => {} }, domElement: {} }
  await root.configure({ gl: () => gl as unknown as THREE.WebGLRenderer, frameloop: 'always', size: { width: 4, height: 4, top: 0, left: 0 } })
  root.render([createElement(FramePacer, { key: 'pacer' }), createElement(Beat, { key: 'beat' })])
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
    when('視窗縮小，卡片蓋上去，過了一分鐘', (w) => { w.cover(true); w.run(0.1); w.went = w.run(60) })
    then('店一格都沒畫，時間也停著', (w) => { expect(w.drawn).toBe(0); expect(w.went).toBe(0) })
    when('視窗放大', (w) => { w.cover(false); w.went = w.run(1) })
    then('接著畫', (w) => { expect(w.drawn).toBeGreaterThan(55) })
    and('從停下來的地方接著走，不會一下子跳一分鐘', (w) => { expect(w.went).toBeGreaterThan(0.9 * speed); expect(w.went).toBeLessThan(1.2 * speed); expect(Math.max(...w.steps)).toBeLessThan(0.12 * speed) })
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
