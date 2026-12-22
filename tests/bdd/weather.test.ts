import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { RAIN_EASE, RAIN_GEAR, businessDay, dryAhead, flowFor, rainAt, rainGear, showerGap, weatherOf, type Weather } from '@/game/world/weather'

const days = Array.from({ length: 600 }, (_, i) => i + 1)

feature('天氣（第 623 項）', () => {
  scenario('每天的天氣固定，一段日子裡晴、陰、雨都有，雨天約六分之一', ({ given, then, and }) => {
    given('六百天', (w) => { w.ws = days.map((d) => weatherOf(d)) })
    then('同一天問兩次一樣', () => { expect(weatherOf(42)).toEqual(weatherOf(42)) })
    and('晴、陰、雨都有', (w) => { for (const s of ['clear', 'cloudy', 'rain']) expect((w.ws as Weather[]).some((x) => x.sky === s)).toBe(true) })
    and('雨天大約一成到兩成五', (w) => {
      const rain = (w.ws as Weather[]).filter((x) => x.sky === 'rain').length / days.length
      expect(rain).toBeGreaterThan(0.1)
      expect(rain).toBeLessThan(0.25)
    })
  })

  scenario('雨天整晚都有雨（一陣大一陣小，第 1821 項）；陰天偶爾一陣雨，慢慢下大、慢慢停', ({ given, then, and }) => {
    given('一個雨天、一個有陣雨的陰天', (w) => {
      w.rainDay = weatherOf(days.find((d) => weatherOf(d).sky === 'rain')!)
      w.showerDay = weatherOf(days.find((d) => weatherOf(d).showers.length && weatherOf(d).sky === 'cloudy')!)
    })
    then('雨天開店到打烊，八成以上的時間在下（偶爾停一下）', (w) => {
      const ks = Array.from({ length: 12 * 60 }, (_, i) => rainAt(w.rainDay as Weather, (16 * 60 + 30 + i) % (24 * 60)))
      expect(ks.filter((k) => k >= RAIN_GEAR).length / ks.length).toBeGreaterThan(0.8)
    })
    and('陣雨：之前沒下，剛開始小、幾分鐘後大，快停時又小，停了就沒有', (w) => {
      const s = (w.showerDay as Weather).showers[0], m = (x: number) => (x >= 24 * 60 ? x - 24 * 60 : x)
      expect(rainAt(w.showerDay as Weather, m(s.from - 5))).toBe(0)
      expect(rainAt(w.showerDay as Weather, m(s.from + 1))).toBeLessThan(rainAt(w.showerDay as Weather, m(s.from + RAIN_EASE + 2)))
      expect(rainAt(w.showerDay as Weather, m(s.to - 2))).toBeLessThan(rainAt(w.showerDay as Weather, m(s.from + RAIN_EASE + 2)))
      expect(rainAt(w.showerDay as Weather, m(s.to + 1))).toBe(0)
    })
  })

  scenario('過了午夜還是同一個營業日的天氣', ({ then, and }) => {
    then('凌晨兩點算前一天', () => { expect(businessDay(8, 2 * 60)).toBe(7) })
    and('晚上八點算當天', () => { expect(businessDay(8, 20 * 60)).toBe(8) })
  })

  scenario('下雨的日子開店是「雨天」的客流；不下雨的日子不會抽到雨天', ({ then, and }) => {
    then('雨天：雨天的客流', () => { for (let n = 0; n < 14; n++) expect(flowFor(n, 'rain')).toBe('rainy') })
    and('晴、陰：從來不是雨天', () => { for (let n = 0; n < 14; n++) { expect(flowFor(n, 'clear')).not.toBe('rainy'); expect(flowFor(n, 'cloudy')).not.toBe('rainy') } })
  })

  scenario('陣雨的時候客人來得慢一點；雨天的客流本身已經算了雨', ({ given, then, and }) => {
    given('一個有陣雨的陰天、一個雨天', (w) => {
      w.showerDay = weatherOf(days.find((d) => weatherOf(d).showers.length && weatherOf(d).sky === 'cloudy')!)
      w.rainDay = weatherOf(days.find((d) => weatherOf(d).sky === 'rain')!)
    })
    then('陣雨下得最大時，客人間隔拉長', (w) => {
      const s = (w.showerDay as Weather).showers[0], mid = Math.round((s.from + s.to) / 2) % (24 * 60)
      expect(showerGap(w.showerDay as Weather, mid)).toBeGreaterThan(1.15)
    })
    and('雨天：雨大時慢一點、雨小時快一點，間隔差不到一半（一整晚總數不變，見 rain-amount）', (w) => {
      for (let m = 16 * 60 + 30; m < 28 * 60 + 30; m += 10) expect(Math.abs(showerGap(w.rainDay as Weather, m % (24 * 60)) - 1)).toBeLessThan(0.45)
    })
  })

  // (item 1764, the owner's 「下雨天人在外面應該要撐傘」: none any more with nothing over them; as soon as the rain's seen)
  scenario('下雨時進門的客人帶傘或穿雨衣，沒有人淋雨；不下雨時都沒有', ({ given, then, and }) => {
    given('兩百位客人在大雨中進門', (w) => { w.gear = Array.from({ length: 200 }, (_, i) => rainGear(i + 1, 0.9)) })
    then('帶傘的最多', (w) => {
      const g = w.gear as ReturnType<typeof rainGear>[]
      const n = (x: ReturnType<typeof rainGear>) => g.filter((y) => y === x).length
      expect(n('umbrella')).toBeGreaterThan(n('coat'))
      expect(n('coat')).toBeGreaterThan(0)
      expect(n(null)).toBe(0)
    })
    and('看得到雨（剛下、快停的毛毛雨）就要帶', () => { for (let i = 1; i < 50; i++) expect(rainGear(i, 0.05)).not.toBe(null) })
    and('沒下雨：沒有人帶', () => { for (let i = 1; i < 50; i++) expect(rainGear(i, 0)).toBe(null) })
  })

  scenario('開店第一天一定是晴天（第一天有引導，不要一開始就是雨天的冷清）', ({ then }) => {
    then('第一天晴、沒有陣雨', () => {
      expect(weatherOf(1).sky).toBe('clear')
      expect(weatherOf(1).showers.length).toBe(0)
    })
  })

  scenario('天氣不會一連好幾天都一樣：連號的日子各抽各的', ({ given, then }) => {
    given('兩千天', (w) => { w.ws = Array.from({ length: 2000 }, (_, i) => weatherOf(i + 2)) })
    then('最長連續同一種天氣不超過 14 天，雨天在一成三到兩成一之間', (w) => {
      let run = 0, most = 0, prev = ''
      for (const x of w.ws as Weather[]) { run = x.sky === prev ? run + 1 : 1; prev = x.sky; most = Math.max(most, run) }
      expect(most).toBeLessThanOrEqual(14)
      const rain = (w.ws as Weather[]).filter((x) => x.sky === 'rain').length / 2000
      expect(rain).toBeGreaterThan(0.13)
      expect(rain).toBeLessThan(0.21)
    })
  })
})

// (item 1764: whether it stays dry for a while ahead, as those coming to the shop look out before they set off (GuestBar3D's visitAhead: in a
// coat for what's to come). The stock keeper and the owner go out in the rain all the same, under the shop's umbrella: staff-umbrella.test)
feature('接下來一段時間會不會下雨的預看（客人出門前看的，第 1764 項）', () => {
  // (a shower from 20:00 to 21:00, as hard as a day's gets)
  const w: Weather = { sky: 'cloudy', showers: [{ from: 20 * 60, to: 21 * 60 }], hard: 1 }
  scenario('雨還沒來、接下來一小時也不會下：乾的', ({ then }) => {
    then('18:00 起一小時都乾的', () => { expect(dryAhead(w, 18 * 60, 60)).toBe(true) })
  })
  scenario('雨快來了：一小時內就會下，不算乾的', ({ then }) => {
    then('19:30 起的一小時內，20:00 就開始下', () => { expect(dryAhead(w, 19 * 60 + 30, 60)).toBe(false) })
  })
  scenario('正在下：不算乾的；雨停、看不到雨了才算乾的', ({ then, and }) => {
    then('20:30 正在下', () => { expect(dryAhead(w, 20 * 60 + 30, 60)).toBe(false) })
    and('21:00 雨停，之後一小時都乾的', () => {
      expect(rainAt(w, 21 * 60)).toBeLessThan(RAIN_GEAR)
      expect(dryAhead(w, 21 * 60, 60)).toBe(true)
    })
  })
  scenario('過了午夜也照同一天的雨算', ({ given, then }) => {
    given('一場 00:30 到 01:30 的雨（營業日的深夜）', (c) => { c.w = { sky: 'cloudy', showers: [{ from: 24 * 60 + 30, to: 25 * 60 + 30 }], hard: 1 } })
    then('23:50 起的一小時內就會下', (c) => { expect(dryAhead(c.w as Weather, 23 * 60 + 50, 60)).toBe(false) })
  })
  scenario('雨天整晚都在下：整晚都不算乾的', ({ given, then }) => {
    given('一個雨天', (c) => { c.w = { sky: 'rain', showers: [{ from: 12 * 60, to: 36 * 60 }], hard: 0.55 } })
    then('16:30 到 04:30 每半小時看一次都不乾', (c) => {
      for (let m = 16 * 60 + 30; m <= 28 * 60 + 30; m += 30) expect(dryAhead(c.w as Weather, m % (24 * 60), 60)).toBe(false)
    })
  })
})
