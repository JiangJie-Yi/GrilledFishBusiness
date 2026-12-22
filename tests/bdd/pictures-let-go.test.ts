import * as THREE from 'three'
import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'

afterEach(() => { vi.doUnmock('three-stdlib'); vi.doUnmock('three/examples/jsm/loaders/KTX2Loader.js'); vi.doUnmock('@/scene/render/quality'); vi.unstubAllGlobals(); vi.resetModules() })

feature('二樓的圖下樓後還留在顯示卡上，再上樓不會是空的（第 1833 項：正式版下樓後又送了 14 張空的，顯示卡報 136 個錯）', () => {
  /** a room's model with one compressed picture, loaded as the game loads it; `w.card`: what the graphics card holds of it, as three puts it
   * there (all its levels as it's first drawn) and takes it off (told by the picture that it's been let go of) */
  const room = async (w: Record<string, any>) => {
    vi.stubGlobal('document', {})
    vi.resetModules()
    vi.doMock('@/scene/render/quality', () => ({ compressedFormats: () => new Set<string>(), QUALITY: { tier: 'high' } }))
    vi.doMock('three/examples/jsm/loaders/KTX2Loader.js', () => ({ KTX2Loader: class {
      setTranscoderPath() { return this }
      detectSupport() { return this }
      init() { return Promise.resolve() }
      load(_: string, done: (t: THREE.Texture) => void) {
        const levels = [64, 32, 16, 8, 4].map((n) => ({ data: new Uint8Array(n * n), width: n, height: n }))
        done(new THREE.CompressedTexture(levels as never, 64, 64, THREE.RGBA_BPTC_Format))
      }
    } }))
    vi.doMock('three-stdlib', () => ({ GLTFLoader: class {
      ktx2Loader: { load: (url: string, done: (t: THREE.Texture) => void) => void } | null = null
      setKTX2Loader(l: never) { this.ktx2Loader = l; return this }
      parse(_: unknown, __: string, done: (g: unknown) => void) { this.ktx2Loader!.load('dorm_wood', (t) => done({ picture: t, parser: {} })) }
    } }))
    await import('@/scene/render/ktx2')
    const { GLTFLoader } = await import('three-stdlib')
    new GLTFLoader().parse('' as never, '', (g) => { w.picture = (g as unknown as { picture: THREE.CompressedTexture }).picture }, () => {})
    w.card = null
    /** the room drawn: its picture sent, if the card hasn't got it */
    w.drawn = () => {
      const t = w.picture as THREE.CompressedTexture
      if (w.card) return
      w.card = (t.mipmaps as { data: Uint8Array }[]).map((m) => m.data.length)
      const off = () => { t.removeEventListener('dispose', off); w.card = null }
      t.addEventListener('dispose', off)
      ;(t.onUpdate as ((t: THREE.Texture) => void) | null)?.(t)
    }
  }
  const whole = [4096, 1024, 256, 64, 16]

  scenario('上樓、下樓、再上樓', ({ given, when, then, and }) => {
    given('二樓的模型載好了', room)
    when('第一次上樓', (w) => { w.drawn() })
    then('圖整張送上顯示卡', (w) => { expect(w.card).toEqual(whole) })
    and('網頁自己的那一份放掉，不佔兩份記憶體', (w) => { expect(w.picture.mipmaps.every((m: { data: Uint8Array }) => m.data.length === 0)).toBe(true) })
    when('下樓，二樓把圖放掉，再上樓', (w) => { w.picture.dispose(); w.drawn() })
    then('顯示卡上還是整張圖，不是空的', (w) => { expect(w.card).toEqual(whole) })
  })

  scenario('還沒送上顯示卡就放掉', ({ given, when, then }) => {
    given('二樓的模型載好了，還沒上去過', room)
    when('先放掉，之後才上樓', (w) => { w.picture.dispose(); w.drawn() })
    then('照樣整張送', (w) => { expect(w.card).toEqual(whole) })
  })
})
