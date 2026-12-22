import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { dateAt } from '@/game/world/clock'
import { forecastOf } from '@/game/world/doorTv'
import { crowdHas, crowdMask } from '@/game/guests/crowdCap'
import {
  BOLT_EVERY, NEAR_FAR, STORM_OMEN, boltAt, flashAt, flowFor, isThunder, isTyphoon, rainAt, showerGap, stormAt, stormTakeaway, thunderOf, typhoonPhone, weatherOf,
  windAt, type Weather,
} from '@/game/world/weather'

// (the shop's calendar starts on 4 December 2026: three years of days)
const days = Array.from({ length: 1100 }, (_, i) => i + 1)
const monthOf = (d: number) => dateAt({ day: d, minute: 12 * 60 }).getMonth()
const skyCount = (sky: string) => days.filter((d) => weatherOf(d).sky === sky).length
const stormDays = () => days.filter((d) => isThunder(d)).map((d) => weatherOf(d))
/** the minutes of a session (16:00 to 04:30 the next morning), each tenth of a minute */
const span = (from: number, to: number, step = 0.1) => Array.from({ length: Math.round((to - from) / step) }, (_, i) => from + i * step)
const clockOf = (m: number) => (m >= 24 * 60 ? m - 24 * 60 : m)

feature('雷雨天（第 1707 項）', () => {
  // (item 1822, the owner's 「偶爾會有雷雨天記得做」, asked again: the storms kept to March to October, and the shop's calendar begins in December,
  // so none came before its 151st day)
  scenario('雷雨全年都可能有，夏天最多、冬天少：比一般雨天少、比颱風常', ({ given, then, and }) => {
    given('三年的日子', (w) => { w.th = days.filter((d) => weatherOf(d).sky === 'thunder') })
    then('雷雨天比雨天少、比颱風天多', (w) => {
      const n = (w.th as number[]).length
      expect(n).toBeLessThan(skyCount('rain'))
      expect(n).toBeGreaterThan(skyCount('typhoon'))
    })
    and('一年十二個月都有', (w) => { expect(new Set((w.th as number[]).map(monthOf)).size).toBe(12) })
    and('五到九月的雷雨天，比例是十一月到二月的兩倍以上', (w) => {
      const th = w.th as number[], share = (ms: number[]) => th.filter((d) => ms.includes(monthOf(d))).length / days.filter((d) => ms.includes(monthOf(d))).length
      expect(share([4, 5, 6, 7, 8])).toBeGreaterThan(2 * share([10, 11, 0, 1]))
    })
    and('開店第一天照舊是晴天，颱風天不會是雷雨', () => {
      expect(weatherOf(1).sky).toBe('clear')
      for (const d of days) if (isTyphoon(d)) expect(weatherOf(d).sky).toBe('typhoon')
    })
  })

  scenario('從開店第一天起，任何連續 20 天裡至少有一個雷雨天', ({ given, then, and }) => {
    given('頭四百天', (w) => { w.at = days.slice(0, 400).map((d) => weatherOf(d).sky === 'thunder') })
    then('每一段連續 20 天都遇得到', (w) => {
      const at = w.at as boolean[]
      for (let i = 0; i + 20 <= at.length; i++) expect(at.slice(i, i + 20).some(Boolean), `第 ${i + 1} 到 ${i + 20} 天`).toBe(true)
    })
    and('仍然是偶爾：冬天一個月不超過三次', (w) => {
      const at = w.at as boolean[]
      for (let i = 0; i + 30 <= 90; i++) expect(at.slice(i, i + 30).filter(Boolean).length).toBeLessThanOrEqual(3)
    })
  })

  scenario('雷雨在午後到晚上下，下一兩個鐘頭到三個鐘頭', ({ given, then }) => {
    given('每一個雷雨天', (w) => { w.ws = stormDays() })
    then('雨在 15:30 到 19:30 之間開始，下 70 到 180 分鐘', (w) => {
      for (const x of w.ws as Weather[]) {
        const s = x.showers[0]
        expect(s.from).toBeGreaterThanOrEqual(15.5 * 60)
        expect(s.from).toBeLessThanOrEqual(19.5 * 60)
        expect(s.to - s.from).toBeGreaterThanOrEqual(70)
        expect(s.to - s.from).toBeLessThanOrEqual(180)
      }
    })
  })

  scenario('開店前看得出預兆：雨來前一個鐘頭天色漸暗、起風，下雨時風不會大到把傘吹翻', ({ given, then, and }) => {
    given('一個雷雨天', (w) => { w.x = stormDays()[0] })
    then('下雨前一個鐘頭就開始變暗，越接近越暗，下雨時最暗', (w) => {
      const x = w.x as Weather, s = x.showers[0]
      expect(stormAt(x, clockOf(s.from - STORM_OMEN - 5))).toBe(0)
      expect(stormAt(x, clockOf(s.from - 40))).toBeGreaterThan(0)
      expect(stormAt(x, clockOf(s.from - 10))).toBeGreaterThan(stormAt(x, clockOf(s.from - 40)))
      expect(stormAt(x, clockOf(s.from + 20))).toBe(1)
      expect(rainAt(x, clockOf(s.from - 10))).toBe(0)
    })
    and('雨來之前起一陣風（陣風鋒面），比平常的雨天大', (w) => {
      const x = w.x as Weather, s = x.showers[0]
      const most = Math.max(...span(s.from - 30, s.from).map((m) => windAt(x, clockOf(m))))
      expect(most).toBeGreaterThan(0.3)
    })
    and('雨下到能撐傘的時候，風都不超過 0.2（第 1686 項吹翻傘要超過 0.2）', () => {
      for (const x of stormDays()) {
        for (const m of span(x.showers[0].from - 5, x.showers[0].to + 30, 0.5)) {
          if (rainAt(x, clockOf(m)) >= 0.15) expect(windAt(x, clockOf(m))).toBeLessThanOrEqual(0.2)
        }
      }
    })
    and('雨停了半個鐘頭就放晴', (w) => {
      const x = w.x as Weather, s = x.showers[0]
      expect(stormAt(x, clockOf(s.to + 31))).toBe(0)
    })
  })

  scenario('閃電：雷雨時隔幾秒就有一道，大多在遠處，偶爾一道近的；雨前雨後沒有', ({ given, then, and }) => {
    given('每一個雷雨天整段雷雨的每一刻', (w) => {
      const bolts = new Map<string, { far: number }>()
      let before = 0
      for (const x of stormDays()) {
        const s = x.showers[0]
        for (const m of span(s.from - STORM_OMEN - 30, s.to + 60, 0.25)) {
          const b = boltAt(x, clockOf(m))
          if (!b) continue
          bolts.set(`${x.hard}:${b.id}`, b)
          if (b.at < s.from - STORM_OMEN / 3) before++
        }
      }
      w.bolts = [...bolts.values()]
      w.before = before
      w.per = bolts.size / stormDays().reduce((n, x) => n + (x.showers[0].to - x.showers[0].from) / BOLT_EVERY, 0)
    })
    then('雷雨中大約一半以上的時段有一道', (w) => { expect(w.per as number).toBeGreaterThan(0.4) })
    and('近的雷大約一成，不到兩成', (w) => {
      const b = w.bolts as { far: number }[], near = b.filter((x) => x.far < NEAR_FAR).length / b.length
      expect(near).toBeGreaterThan(0.04)
      expect(near).toBeLessThan(0.2)
    })
    and('天色還沒暗下來之前沒有閃電', (w) => { expect(w.before).toBe(0) })
    and('平常的雨天、颱風天沒有閃電', () => {
      const rain = weatherOf(days.find((d) => weatherOf(d).sky === 'rain')!), ty = weatherOf(days.find((d) => weatherOf(d).sky === 'typhoon')!)
      for (const m of span(18 * 60, 22 * 60, 1)) { expect(boltAt(rain, m)).toBeNull(); expect(boltAt(ty, m)).toBeNull() }
    })
  })

  scenario('一閃、再一閃、慢慢暗回去', ({ then, and }) => {
    then('一開始最亮，接著暗一下，再亮第二下', () => {
      for (let seed = 0; seed < 40; seed++) {
        expect(flashAt(0, seed)).toBe(1)
        const dip = Math.min(...span(0.08, 0.12, 0.005).map((t) => flashAt(t, seed)))
        const second = Math.max(...span(0.12, 0.34, 0.005).map((t) => flashAt(t, seed)))
        expect(dip).toBeLessThan(0.45)
        expect(second).toBeGreaterThan(0.7)
      }
    })
    and('一秒後只剩微光，一秒半後完全暗了', () => {
      for (let seed = 0; seed < 40; seed++) {
        expect(flashAt(1, seed)).toBeLessThan(0.1)
        expect(flashAt(1.5, seed)).toBe(0)
        expect(flashAt(-0.1, seed)).toBe(0)
      }
    })
  })

  scenario('雷聲在閃電後傳來：近的馬上、響、帶著霹靂；遠的晚好幾秒、悶', ({ then }) => {
    then('延遲照距離，近的響、遠的悶', () => {
      const near = thunderOf(0.05), far = thunderOf(0.9)
      expect(near.delay).toBeLessThan(0.6)
      expect(far.delay).toBeGreaterThan(6)
      expect(near.loud).toBeGreaterThan(far.loud)
      expect(near.crack).toBeGreaterThan(0.5)
      expect(far.crack).toBe(0)
    })
  })

  scenario('雷雨時出門的人少一點、外帶多一點，外送平台照常接單；雷雨天的人潮照晴天的抽', ({ given, then, and }) => {
    given('一個雷雨天', (w) => { w.x = stormDays()[0] })
    then('雷雨時來客的間隔變長，下雨前後照常', (w) => {
      const x = w.x as Weather, s = x.showers[0]
      expect(showerGap(x, clockOf(s.from + 30))).toBeGreaterThan(1.7)
      expect(showerGap(x, clockOf(s.from - STORM_OMEN - 10))).toBe(1)
    })
    and('雷雨時外帶的間隔變短', (w) => {
      const x = w.x as Weather, s = x.showers[0]
      expect(stormTakeaway(x, clockOf(s.from + 30))).toBeLessThan(0.7)
      expect(stormTakeaway(x, clockOf(s.from - 30))).toBe(1)
    })
    and('外送平台照常接單（不像颱風天）', () => { expect(typhoonPhone('thunder', 'app')).toBe('app') })
    and('當天的人潮照晴天抽，不會抽到雨天或颱風的', () => {
      for (let n = 0; n < 14; n++) expect(['rainy', 'typhoon']).not.toContain(flowFor(n, 'thunder'))
    })
  })

  scenario('人潮上限：雷雨下著的時候沒有「沒下雨」的天時加成，跟雨天、颱風天同一條規則；雨前雨後照常有', ({ given, then }) => {
    given('一個雷雨天', (w) => { w.x = stormDays()[0] })
    then('下雨時沒有、雨來之前有', (w) => {
      const x = w.x as Weather, s = x.showers[0]
      const dry = (m: number) => crowdHas(crowdMask({ stars: null, streak: 0, blessed: false, music: false, crewFull: false, menu: 0, minute: clockOf(m), rain: rainAt(x, clockOf(m)) > 0, flow: 'steady' }), 'dry')
      expect(dry(s.from + 20)).toBe(false)
      expect(dry(s.from - 90)).toBe(true)
    })
  })

  scenario('電視氣象預報說「午後雷陣雨」，報出雷雨從幾點開始', ({ given, then }) => {
    given('一個雷雨天', (w) => { w.d = days.find((d) => isThunder(d))! })
    then('預報的天氣是雷雨，降雨機率七成以上，有開始的時間', (w) => {
      const f = forecastOf(w.d as number)
      expect(f.sky).toBe('thunder')
      expect(f.rain).toBeGreaterThanOrEqual(70)
      expect(f.from).toBe(Math.floor((weatherOf(w.d as number).showers[0].from % 1440) / 60))
    })
  })
})
