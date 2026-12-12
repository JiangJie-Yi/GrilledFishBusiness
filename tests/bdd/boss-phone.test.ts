import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { PHONE_LINES } from '@/data/bossLines'
import { OSAKA_HIGH, OSAKA_LOW, SAURY_MONTHS, bossPhoneFace, phoneDay, phoneDrawn, phonePainted, phoneRepaint, portPrices, skyTomorrow, tempAt } from '@/game/staff/bossPhone'
import { dateAt } from '@/game/world/clock'
import { weatherOf } from '@/game/world/weather'

// (item 1541, the owner's 「老闆及客人的手機也應該跟著優化，跟櫃檯的品質差不多。」: the boss's phone a red slab with a strip of made-up posts on it,
// whatever he read out)
const appOf = (zh: string) => PHONE_LINES.find((l) => l.zh === zh)?.app
/** the first afternoon (three o'clock, the shop shut) whose next day's sky is `sky` */
const dayBefore = (sky: 'rain' | 'clear') => {
  for (let day = 2; day < 400; day++) if (weatherOf(day + 1).sky === sky) return { day, minute: 15 * 60 }
  throw new Error('no such day')
}
/** a day of the shop's in a month (1 to 12), its middle */
const dayIn = (month: number) => {
  for (let day = 1; day < 800; day++) if (dateAt({ day, minute: 12 * 60 }).getMonth() + 1 === month && dateAt({ day, minute: 12 * 60 }).getDate() === 15) return day
  throw new Error('no such month')
}

feature('老闆手機上的畫面，跟他看著念出來的話對得上（第 1541 項）', () => {
  scenario('每一句手機台詞都有它的 app', ({ then }) => {
    then('香魚便宜是漁港行情、好笑的影片是影片、客人稱讚烤魚是店的評論、明天的雨和好天氣是天氣、炭漲價是新聞', () => {
      expect(appOf('哦，今天漁港的香魚很便宜。')).toBe('market')
      expect(appOf('哈哈，這部影片也太好笑了。')).toBe('video')
      expect(appOf('有客人說我們的烤魚好吃耶！')).toBe('reviews')
      expect(appOf('明天會下雨啊……')).toBe('weather')
      expect(appOf('明天是好天氣呢。')).toBe('weather')
      expect(appOf('什麼？炭又要漲價了？')).toBe('news')
      for (const l of PHONE_LINES) expect(l.app, l.zh).toBeTruthy()
    })
  })

  scenario('他說明天會下雨時，天氣 app 上的明天是雨天，降雨機率高', ({ given, then, and }) => {
    given('明天是雨天的下午', (w) => { w.ck = dayBefore('rain') })
    then('他說的明天（bossNow 的 rainTomorrow）就是雨天', (w) => { expect(skyTomorrow(w.ck)).toBe('rain') })
    and('天氣 app 上明天那格是雨，降雨機率至少七成', (w) => {
      const f = bossPhoneFace('weather', w.ck)
      expect(f.days[1].sky).toBe('rain')
      expect(f.days[1].rain).toBeGreaterThanOrEqual(70)
    })
  })

  scenario('他說明天是好天氣時，天氣 app 上的明天是晴天，降雨機率低', ({ given, then }) => {
    given('明天放晴的下午', (w) => { w.ck = dayBefore('clear') })
    then('明天那格是晴天，降雨機率不到兩成', (w) => {
      const f = bossPhoneFace('weather', w.ck)
      expect(skyTomorrow(w.ck)).toBe('clear')
      expect(f.days[1].sky).toBe('clear')
      expect(f.days[1].rain).toBeLessThan(20)
    })
  })

  scenario('天氣 app 上今天和之後五天，跟遊戲的天氣一樣', ({ given, then }) => {
    given('隨便一天的早上（還算前一天的營業日）', (w) => { w.ck = { day: 40, minute: 9 * 60 } })
    then('今天是這個營業日的天氣，之後每一格是下一個營業日的', (w) => {
      const f = bossPhoneFace('weather', w.ck)
      expect(f.days).toHaveLength(6)
      f.days.forEach((d, k) => expect(d.sky).toBe(weatherOf(39 + k).sky))
    })
  })

  scenario('溫度跟著大阪的季節', ({ then, and }) => {
    then('八月熱、一月冷', () => {
      const aug = phoneDay(dayIn(8)), jan = phoneDay(dayIn(1))
      expect(aug.hi).toBeGreaterThan(28)
      expect(jan.hi).toBeLessThan(14)
      expect(Math.abs(aug.hi - OSAKA_HIGH[7])).toBeLessThanOrEqual(4)
      expect(Math.abs(jan.lo - OSAKA_LOW[0])).toBeLessThanOrEqual(4)
    })
    and('每天的最高比最低高，現在的溫度在兩者之間，下午兩點最熱', () => {
      for (let day = 2; day < 120; day++) {
        const d = phoneDay(day)
        expect(d.hi).toBeGreaterThan(d.lo)
        for (let m = 0; m < 24 * 60; m += 90) { expect(tempAt(d, m)).toBeGreaterThanOrEqual(d.lo); expect(tempAt(d, m)).toBeLessThanOrEqual(d.hi) }
        expect(tempAt(d, 14 * 60)).toBe(d.hi)
      }
    })
  })

  scenario('漁港行情：香魚比昨天便宜、標著便宜；秋刀魚只在季節裡', ({ then, and }) => {
    then('香魚標著便宜，價格比昨天跌了一成多', () => {
      for (let day = 1; day < 60; day++) {
        const ayu = portPrices(day, 12).find((p) => p.fish === 'ayu')!
        expect(ayu.tag).toBe('cheap')
        expect(ayu.change).toBeLessThanOrEqual(-15)
      }
    })
    and('秋刀魚在八到十月才上行情，標著當季；其他月份沒有', () => {
      for (let m = 1; m <= 12; m++) {
        const sanma = portPrices(10, m).find((p) => p.fish === 'sanma')
        if (SAURY_MONTHS.includes(m)) expect(sanma?.tag).toBe('season')
        else expect(sanma).toBeUndefined()
      }
    })
    and('打開漁港行情時有行情，別的 app 不算', () => {
      expect(bossPhoneFace('market', { day: 10, minute: 9 * 60 }).port.length).toBeGreaterThan(4)
      expect(bossPhoneFace('video', { day: 10, minute: 9 * 60 }).port).toHaveLength(0)
    })
  })

  scenario('畫面不每一格重畫：換了 app、換了一天或換了語言才整個重畫，分鐘變了只重畫時間', ({ given, then, and }) => {
    given('剛畫好的影片 app', (w) => {
      w.d = phoneDrawn()
      w.ck = { day: 12, minute: 15 * 60 + 0.2 }
      expect(phoneRepaint(w.d, 'video', w.ck, 'zh')).toBe('all')
      phonePainted(w.d, 'video', w.ck, 'zh')
    })
    then('同一分鐘裡不重畫', (w) => { expect(phoneRepaint(w.d, 'video', { day: 12, minute: 15 * 60 + 0.9 }, 'zh')).toBeNull() })
    and('下一分鐘只重畫時間', (w) => { expect(phoneRepaint(w.d, 'video', { day: 12, minute: 15 * 60 + 1.1 }, 'zh')).toBe('time') })
    and('換了 app、換了語言、過了中午（另一個營業日）就整個重畫', (w) => {
      expect(phoneRepaint(w.d, 'weather', w.ck, 'zh')).toBe('all')
      expect(phoneRepaint(w.d, 'video', w.ck, 'ja')).toBe('all')
      phonePainted(w.d, 'video', { day: 12, minute: 11 * 60 + 59 }, 'zh')
      expect(phoneRepaint(w.d, 'video', { day: 12, minute: 12 * 60 }, 'zh')).toBe('all')
    })
  })
})
