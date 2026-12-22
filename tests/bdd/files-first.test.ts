import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { PHONE_HEIGHT, PHONE_UA, PHONE_WIDTH, phoneDevice, showsFlat } from '@/game/system/device'
import { askFirst, modelsAhead } from '@/scene/render/filesFirst'

const PHONE = { ua: PHONE_UA, width: PHONE_WIDTH, height: PHONE_HEIGHT }
/** a page the lines are run in: what it asks for, by the links it's given */
const open = (lines: string, page: { width: number; height: number; ua: string; hint?: boolean }) => {
  const links: Record<string, string>[] = []
  const nav = { userAgent: page.ua, ...(page.hint === undefined ? {} : { userAgentData: { mobile: page.hint } }) }
  runInNewContext(lines, { window: { innerWidth: page.width, innerHeight: page.height }, navigator: nav, document: { createElement: (tag: string) => ({ tag }), head: { appendChild: (l: Record<string, string>) => links.push(l) } } })
  return links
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
    when('打開', (w) => { w.links = open(w.lines, LAPTOP) })
    then('兩個模型都先要了，地址和之後載入器要的一模一樣', (w) => { expect(w.links.map((l: Record<string, string>) => l.href)).toEqual(w.at) })
    and('排在頁面自己的程式後面，而且載入器接得到（同樣的要法）', (w) => { for (const l of w.links) expect(l).toMatchObject({ rel: 'preload', as: 'fetch', crossOrigin: 'anonymous', fetchPriority: 'low' }) })
    and('平板也一樣', (w) => { expect(open(w.lines, { width: 1280, height: 800, ua: TABLET, hint: false })).toHaveLength(2) })
  })

  scenario('用手機開頁：畫的是平面的店，一個模型都不下載', ({ given, then, and }) => {
    given('打包時寫進頁面的那幾行', (w) => { w.lines = askFirst(['/a.glb'], PHONE) })
    then('直拿、橫拿都不要', (w) => { expect(open(w.lines, { width: 390, height: 844, ua: IPHONE })).toHaveLength(0); expect(open(w.lines, { width: 915, height: 412, ua: PIXEL, hint: true })).toHaveLength(0) })
    and('什麼機器、什麼大小，都和遊戲自己的判斷一致', (w) => {
      for (const ua of [LAPTOP.ua, IPHONE, PIXEL, TABLET]) for (const hint of [undefined, true, false]) for (const width of [390, 599, 600, 1024, 1920]) for (const height of [360, 499, 500, 900]) {
        const flat = showsFlat({ width, height, mobile: phoneDevice(ua, hint) })
        expect([ua, hint, width, height, open(w.lines, { width, height, ua, hint }).length]).toEqual([ua, hint, width, height, flat ? 0 : 1])
      }
    })
  })
})
