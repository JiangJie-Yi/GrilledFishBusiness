import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import * as THREE from 'three'
import { GLTFLoader } from 'three-stdlib'
import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { PHONE_HEIGHT, PHONE_UA, PHONE_WIDTH, phoneDevice, showsFlat } from '@/game/system/device'
import { addresses, askFirst, modelsAhead } from '@/scene/render/filesFirst'

const PHONE = { ua: PHONE_UA, width: PHONE_WIDTH, height: PHONE_HEIGHT }
/** a file as it comes over the line: its bytes the length of its address, or none of it (`status`) */
const file = (at: string, status = 200) => ({ ok: status === 200, status, statusText: '', url: at, body: undefined, arrayBuffer: async () => new ArrayBuffer(at.length) })
/** a page the lines are run in: what it asks for, and how; `line`: what comes of it */
const open = (lines: string, page: { width: number; height: number; ua: string; hint?: boolean }, line: (at: string) => Promise<unknown> = async (at) => file(at)) => {
  const asked: { at: string; how: { priority?: string } }[] = []
  const nav = { userAgent: page.ua, ...(page.hint === undefined ? {} : { userAgentData: { mobile: page.hint } }) }
  const window: Record<string, any> = { navigator: nav, innerWidth: page.width, innerHeight: page.height, fetch: (at: string, how: { priority?: string }) => { asked.push({ at, how }); return line(at) } }
  runInNewContext(lines, { window, navigator: nav })
  return { asked, window }
}
const LAPTOP = { width: 1536, height: 730, ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/158.0.0.0 Safari/537.36' }
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'
const PIXEL = 'Mozilla/5.0 (Linux; Android 17; Pixel 11) AppleWebKit/537.36 Chrome/158.0.0.0 Mobile Safari/537.36'
const TABLET = 'Mozilla/5.0 (Linux; Android 17; SM-X910) AppleWebKit/537.36 Chrome/158.0.0.0 Safari/537.36'

feature('店裡的模型一開頁就開始下載，不等程式跑到那裡才要（第 1833 項，店主：「希望在各個平台的 PC 或筆電上都可以跑得很流暢」）', () => {
  scenario('打包時自己從程式裡找出開店要哪些模型', ({ given, when, then, and }) => {
    given('四支程式：灶台的檔名整個寫出來，員工的拼出來，花瓶的只有名字，宿舍的上樓才要', (w) => {
      w.sources = [
        { file: 'src/shops/grill/roasting/hearth.tsx', code: "const URL = import.meta.env.BASE_URL + 'models/hearth.glb'" },
        { file: 'src/scene/people/StaffFigure.tsx', code: 'const url = (v: string) => import.meta.env.BASE_URL + `models/crew${v[0].toUpperCase()}${v.slice(1)}.glb`' },
        { file: 'src/shops/grill/dining/shrine.tsx', code: "const URLS = ['vase', 'vase0'].map((v) => import.meta.env.BASE_URL + `models/${v}.glb`)" },
        { file: 'src\\shops\\grill\\rooms\\DormRoom.tsx', code: "const { scene } = useGLTF(import.meta.env.BASE_URL + 'models/dorm.glb')" },
      ]
      w.files = ['hearth.glb', 'crewChef.glb', 'crewChefF.glb', 'crewYukata.glb', 'crewYukataF.glb', 'vase.glb', 'vase0.glb', 'vase1.glb', 'dorm.glb', 'broom.glb']
    })
    when('打包', (w) => { w.list = modelsAhead(w.sources, w.files) })
    then('灶台、每一種員工、兩只花瓶都在名單上', (w) => { expect(w.list).toEqual(['crewChef.glb', 'crewChefF.glb', 'hearth.glb', 'vase.glb', 'vase0.glb']) })
    and('上樓才要的房間和浴衣、沒人用的檔案，都不在', (w) => { for (const f of ['dorm.glb', 'crewYukata.glb', 'crewYukataF.glb', 'vase1.glb', 'broom.glb']) expect(w.list).not.toContain(f) })
  })

  scenario('這個專案現在的樣子', ({ given, then, and }) => {
    given('原始碼和 public/models', (w) => {
      const src = join(process.cwd(), 'src'), files = readdirSync(join(process.cwd(), 'public', 'models')).filter((f) => f.endsWith('.glb'))
      const sources = (readdirSync(src, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => ({ file: join(src, f), code: readFileSync(join(src, f), 'utf8') }))
      w.list = modelsAhead(sources, files)
    })
    then('開店要的一百多個模型都找到了：最大的、拼出來的、只寫名字的', (w) => {
      expect(w.list.length).toBeGreaterThan(110)
      for (const f of ['grilledFish', 'produce', 'stoneSteps', 'kamidana', 'komodaru', 'uchiwa', 'crewChef', 'crewManagerF', 'shrineVase', 'shrineVase1']) expect(w.list).toContain(f + '.glb')
    })
    and('宿舍的、浴衣的還是上樓才下載', (w) => { for (const f of ['dorm', 'dormSafe', 'crewYukata', 'crewYukataF']) expect(w.list).not.toContain(f + '.glb') })
  })

  scenario('用電腦、平板開頁', ({ given, when, then, and }) => {
    given('打包時寫進頁面的那幾行', (w) => { w.at = ['/GrilledFishBusiness/models/hearth.glb?h=0123456789', '/GrilledFishBusiness/models/crewChef.glb?h=abcdef0123']; w.lines = askFirst(w.at, PHONE) })
    when('打開', (w) => { w.asked = open(w.lines, LAPTOP).asked })
    then('兩個模型都先要了', (w) => { expect(w.asked.map((a: { at: string }) => a.at)).toEqual(w.at) })
    and('排在頁面自己的程式後面', (w) => { for (const a of w.asked) expect(a.how.priority).toBe('low') })
    and('平板也一樣', (w) => { expect(open(w.lines, { width: 1280, height: 800, ua: TABLET, hint: false }).asked).toHaveLength(2) })
  })

  scenario('用手機開頁：畫的是平面的店，一個模型都不下載', ({ given, then, and }) => {
    given('打包時寫進頁面的那幾行', (w) => { w.lines = askFirst(['/a.glb'], PHONE) })
    then('直拿、橫拿都不要', (w) => { expect(open(w.lines, { width: 390, height: 844, ua: IPHONE }).asked).toHaveLength(0); expect(open(w.lines, { width: 915, height: 412, ua: PIXEL, hint: true }).asked).toHaveLength(0) })
    and('什麼機器、什麼大小，都和遊戲自己的判斷一致', (w) => {
      for (const ua of [LAPTOP.ua, IPHONE, PIXEL, TABLET]) for (const hint of [undefined, true, false]) for (const width of [390, 599, 600, 1024, 1920]) for (const height of [360, 499, 500, 900]) {
        const flat = showsFlat({ width, height, mobile: phoneDevice(ua, hint) })
        expect([ua, hint, width, height, open(w.lines, { width, height, ua, hint }).asked.length]).toEqual([ua, hint, width, height, flat ? 0 : 1])
      }
    })
  })
})

const { load } = THREE.FileLoader.prototype, { parse } = GLTFLoader.prototype, { itemStart, itemEnd } = THREE.DefaultLoadingManager
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.doUnmock('@/scene/render/quality')
  vi.doUnmock('three/examples/jsm/loaders/KTX2Loader.js')
  vi.resetModules()
  THREE.FileLoader.prototype.load = load
  GLTFLoader.prototype.parse = parse
  Object.assign(THREE.DefaultLoadingManager, { itemStart, itemEnd })
  THREE.DefaultLoadingManager.setURLModifier(undefined as never)
})
feature('開頁時要的那一份，直接交給載入器，不再下載第二次（第 1833 項：跟編輯頁共用的程式裡那 27 個模型、2.4 MB，在 Chrome 下載了兩次）', () => {
  const AT = 'http://jgs.test/models/', HASH = { 'models/hearth.glb': '0123456789', 'models/toilet.glb': 'abcdef0123' }
  const settle = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0)) }
  /** a page opened with the lines in it, and the game's own code come after: `gate`, the first of it that's run */
  const begin = async (w: Record<string, any>, line?: (at: string) => Promise<unknown>) => {
    const { window } = open(askFirst(addresses(['hearth.glb', 'toilet.glb'], 'http://jgs.test/', HASH), PHONE), LAPTOP, line)
    w.window = window
    vi.stubGlobal('window', window)
    vi.stubGlobal('__ASSET_HASH__', HASH)
    vi.stubEnv('BASE_URL', 'http://jgs.test/')
    w.again = []
    vi.stubGlobal('fetch', async (r: Request) => { w.again.push(r.url); return file(r.url) })
    // (the graphics card's own look: none here)
    vi.doMock('@/scene/render/quality', () => ({ compressedFormats: () => new Set<string>(), QUALITY: { tier: 'high' } }))
    await import('@/scene/render/flatGate')
    w.got = {}
    w.want = (name: string) => new THREE.FileLoader().setResponseType('arraybuffer').load(AT + name, (d) => { w.got[name] = (d as ArrayBuffer).byteLength })
  }

  scenario('廁所的模型：要它的那支程式，編輯頁也用，比 main.tsx 早跑', ({ given, when, then, and }) => {
    given('頁面打開，只跑了那支程式會先經過的那道門（flatGate），檔案都還在路上', async (w) => { w.road = new Promise((r) => { w.come = r }); await begin(w, async (at) => { await w.road; return file(at) }) })
    when('它要自己的模型，之後才輪到店', async (w) => { w.want('toilet.glb'); w.filesCome = (await import('@/scene/render/FilesIn')).filesCome })
    then('店等它', (w) => { expect(w.filesCome()).not.toBe(null) })
    when('檔案到了', async (w) => { w.come(); await settle() })
    then('拿到的是開頁時要的那一份，沒有再下載', (w) => { expect(w.got['toilet.glb']).toBe(`${AT}toilet.glb?h=abcdef0123`.length); expect(w.again).toEqual([]) })
    and('店可以開始做了', (w) => { expect(w.filesCome()).toBe(null) })
    and('交出去就不再留一份；還沒人要的先留著', (w) => { expect(Object.keys(w.window.__filesAhead)).toEqual([`${AT}hearth.glb?h=0123456789`]) })
    when('之後又要一次', async (w) => { w.want('toilet.glb'); await settle() })
    then('照平常下載', (w) => { expect(w.again).toEqual([`${AT}toilet.glb?h=abcdef0123`]) })
  })

  scenario('神龕的模型比遊戲自己的程式還早到（貼圖是 KTX2 的；讀它的那支排在後面時，正式版開三次有兩次停在「3D 畫面出錯了」）', ({ given, when, then, and }) => {
    given('頁面打開，只跑了那道門，神龕的檔案已經在了', async (w) => {
      const kamidana = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: [{ attributes: {}, material: 0 }] }],
        materials: [{ pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }], textures: [{ extensions: { KHR_texture_basisu: { source: 0 } } }], images: [{ uri: 'wood.ktx2' }],
        extensionsUsed: ['KHR_texture_basisu'], extensionsRequired: ['KHR_texture_basisu'] }
      w.transcoder = 0
      vi.doMock('three/examples/jsm/loaders/KTX2Loader.js', () => ({ KTX2Loader: class {
        setTranscoderPath() { return this }
        detectSupport() { return this }
        init() { w.transcoder++; return Promise.resolve() }
        load(_: string, done: (t: THREE.Texture) => void) { done(new THREE.CompressedTexture([], 64, 64)) }
      } }))
      vi.stubGlobal('document', {})
      vi.stubGlobal('self', globalThis)
      vi.stubEnv('PROD', true)
      await begin(w, async (at) => ({ ...file(at), arrayBuffer: async () => new TextEncoder().encode(JSON.stringify(kamidana)).buffer }))
    })
    then('解貼圖的程式先要了，排在每個模型前面', (w) => { expect(w.transcoder).toBe(1) })
    when('要神龕的那支程式跑到了，其他的都還沒', async (w) => {
      w.model = null; w.wrong = []
      // (as GLTFLoader's own load does, by three's file loader)
      const wrong = (e: unknown) => { w.wrong.push(String((e as Error).message ?? e)) }
      new THREE.FileLoader().setResponseType('arraybuffer').load(AT + 'hearth.glb', (d) => new GLTFLoader().parse(d as ArrayBuffer, AT, (g) => { w.model = g.scene }, wrong), undefined, wrong)
      await settle()
    })
    then('模型讀好了，沒有出錯', (w) => { expect(w.wrong).toEqual([]); expect(w.model).not.toBe(null) })
    and('它的貼圖也在', (w) => {
      const mesh = w.model.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
      expect(mesh.material.map?.name).toBe('wood.ktx2')
    })
  })

  scenario('開頁時要的那一份沒下載成功', ({ given, when, then, and }) => {
    given('線路斷了一下，伺服器也忙了一次', async (w) => { await begin(w, async (at) => { if (at.includes('hearth')) throw new TypeError('Failed to fetch'); return file(at, 503) }) })
    when('兩個模型都有人要', async (w) => { w.want('hearth.glb'); w.want('toilet.glb'); await settle() })
    then('各自再下載一次，都拿到', (w) => { expect([...w.again].sort()).toEqual([`${AT}hearth.glb?h=0123456789`, `${AT}toilet.glb?h=abcdef0123`]); expect(Object.keys(w.got)).toHaveLength(2) })
    and('店等到兩個都好', async () => { const { filesCome } = await import('@/scene/render/FilesIn'); expect(filesCome()).toBe(null) })
  })

  scenario('開發版：頁面沒有先要', ({ given, when, then }) => {
    given('沒有那幾行的頁面', async (w) => { await begin(w); delete w.window.__filesAhead; vi.resetModules(); THREE.FileLoader.prototype.load = load; await import('@/scene/render/filesHanded') })
    when('要一個模型', async (w) => { w.want('hearth.glb'); await settle() })
    then('載入器自己下載，跟以前一樣', (w) => { expect(w.again).toHaveLength(1); expect(THREE.FileLoader.prototype.load).toBe(load) })
  })
})
