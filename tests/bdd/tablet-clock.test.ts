import * as THREE from 'three'
import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.doUnmock('@/scene/render/quality'); vi.doUnmock('@react-three/drei'); vi.resetModules() })
const settle = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setTimeout(r, 0)) }
/** a canvas's pen: whatever's asked of it done, nothing seen; the pictures drawn with it kept in `drawn` */
const pen = (drawn: unknown[] = []): any => new Proxy(() => {}, { get: (_, k) => (k === 'drawImage' ? (from: unknown) => { drawn.push(from) } : k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : pen()), set: () => true, apply: () => pen() })

/** the till's tablet, standing before the eye on a computer of this kind and level: `minute()`, one of the game's gone by, and a frame drawn; `picture`, its
 * screen's; `rows`, how often only a few rows of it were sent to the graphics card */
async function till(w: Record<string, any>, platform: string, tier = 'high') {
  vi.stubGlobal('HTMLCanvasElement', class { width = 300; height = 150; drawn: unknown[] = []; getContext() { return pen(this.drawn) } })
  vi.stubGlobal('HTMLImageElement', class {})
  vi.stubGlobal('ImageBitmap', class {})
  vi.stubGlobal('Path2D', class { constructor() { return pen() } })
  vi.stubGlobal('document', { createElement: () => new (globalThis as any).HTMLCanvasElement(), addEventListener: () => {}, documentElement: { dataset: {}, style: { setProperty: () => {} } } })
  vi.stubGlobal('navigator', { platform, userAgent: platform })
  vi.resetModules()
  vi.doMock('@/scene/render/quality', () => ({ FIRST_PACE: 0, QUALITY: { tier }, stepDown: () => {} }))
  const model = new THREE.Group(), glass = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.75), new THREE.MeshStandardMaterial())
  glass.name = 'IpadScreen'
  model.add(glass)
  vi.doMock('@react-three/drei', () => ({ useGLTF: Object.assign(() => ({ scene: model }), { preload: () => {} }) }))
  const { createElement } = await import('react'), fiber = await import('@react-three/fiber')
  const { IpadModel } = await import('@/shops/grill/till/Ipad'), { setClock } = await import('@/ui/kit/clockStore'), { capTexture } = await import('@/scene/render/textureCap')
  fiber.extend({ Group: THREE.Group })
  w.rows = 0
  const gl = { render: () => {}, copyTextureToTexture: () => { w.rows++ }, setPixelRatio: () => {}, getPixelRatio: () => 1, setSize: () => {}, shadowMap: {}, xr: { addEventListener: () => {}, removeEventListener: () => {} }, domElement: {} }
  const root = fiber.createRoot({ width: 1600, height: 900, style: {} } as unknown as HTMLCanvasElement)
  await root.configure({ gl: () => gl as unknown as THREE.WebGLRenderer, frameloop: 'never', size: { width: 1600, height: 900, top: 0, left: 0 } })
  const store = root.render(createElement(IpadModel))
  await settle()
  let t = 0
  w.minute = (n: number) => { setClock({ day: 1, minute: n }); store.getState().advance(++t) }
  w.picture = ((store.getState().scene.getObjectByName('IpadScreen') as THREE.Mesh).material as THREE.MeshBasicMaterial).map
  w.minute(600)
  // (sent to the card: made no larger than this computer's pictures go up)
  capTexture(w.picture)
}

feature('收銀台平板上的時鐘，每一種電腦都會走（第 1833 項）', () => {
  for (const [name, platform, tier] of [['Mac', 'MacIntel', 'high'], ['內顯的筆電（中等畫質）', 'Win32', 'medium']] as const) scenario(`${name}：顯示卡上那張比畫的小`, ({ given, when, then, and }) => {
    given('收銀台的平板，畫面已經送上顯示卡', async (w) => { await till(w, platform, tier); const small = w.picture.source.data; expect([small.width, small.height]).toEqual([512, 384]); w.was = w.picture.version; w.n = small.drawn.length })
    when('遊戲裡過了一分鐘', (w) => { w.minute(601) })
    then('整張重送，新的時間看得到', (w) => { expect(w.picture.version).toBe(w.was + 1); expect(w.picture.source.data.drawn.length).toBe(w.n + 1) })
    and('不送放不進去的那幾行', (w) => { expect(w.rows).toBe(0) })
  })
  scenario('桌機獨顯：顯示卡上那張照原大', ({ given, when, then, and }) => {
    given('收銀台的平板，畫面已經送上顯示卡', async (w) => { await till(w, 'Win32'); expect(w.picture.source.data.width).toBe(1024); w.was = w.picture.version })
    when('遊戲裡過了一分鐘', (w) => { w.minute(601) })
    then('只送時鐘那幾行', (w) => { expect(w.rows).toBe(1) })
    and('不用整張重送', (w) => { expect(w.picture.version).toBe(w.was) })
  })
})
