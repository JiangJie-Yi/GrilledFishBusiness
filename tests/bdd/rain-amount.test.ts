import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { hourGap } from '@/game/guests/flow'
import {
  EVENING, PAUSE_LONG, RAIN_GEAR, SPELLS, SPELL_EASE, SPELL_K, forceRain, rainAt, rainPercent, rainWord, showerGap, weatherOf, type Spell, type Weather,
} from '@/game/world/weather'

// (item 1821, the owner's 「下雨細節得做到，可以用0-100%來量化。」: a rain day rained all evening at 45 to 87 %, never a drizzle and never a break)
const rainDays = () => Array.from({ length: 2000 }, (_, i) => weatherOf(i + 1)).filter((w) => w.sky === 'rain')
const clockOf = (m: number) => m % (24 * 60)
/** the shop's hours, each minute (session minutes: 16:30 to 04:30) */
const HOURS = Array.from({ length: 12 * 60 }, (_, i) => 16 * 60 + 30 + i)
const evening = (w: Weather) => w.spells!.filter((s) => s.to > EVENING[0] && s.from < EVENING[1])

feature('雨天的雨一陣一陣，大小從 10% 到 100%（第 1821 項）', () => {
  scenario('每個雨夜分成三到六段，每段有自己的大小，段與段之間慢慢變', ({ given, then, and }) => {
    given('兩千天裡的每一個雨天', (w) => { w.ws = rainDays() })
    then('16:00 到 04:30 之間有三到六段在下的雨，三段、六段的晚上都有', (w) => {
      const n = (w.ws as Weather[]).map((x) => evening(x).filter((s) => s.k > 0).length)
      expect(Math.min(...n)).toBe(SPELLS[0])
      expect(Math.max(...n)).toBe(SPELLS[1])
    })
    and('每一段的大小在 10% 到 100% 之間', (w) => {
      for (const x of w.ws as Weather[]) for (const s of x.spells!) if (s.k > 0) {
        expect(s.k).toBeGreaterThanOrEqual(SPELL_K[0])
        expect(s.k).toBeLessThanOrEqual(SPELL_K[1])
      }
    })
    and('從一段變到下一段要 10 到 30 分鐘，差得越多變得越久', (w) => {
      for (const x of w.ws as Weather[]) x.spells!.forEach((s: Spell, i: number) => {
        const next = x.spells![i + 1]
        if (!next) return
        expect(next.from - s.to).toBeGreaterThanOrEqual(SPELL_EASE[0] - 1e-9)
        expect(next.from - s.to).toBeLessThanOrEqual(SPELL_EASE[1] + 1e-9)
      })
    })
    and('一分鐘裡最多變 6 個百分點，看得出是慢慢變，不會忽大忽小', (w) => {
      for (const x of w.ws as Weather[]) {
        let was = rainAt(x, clockOf(HOURS[0])), most = 0
        for (const m of HOURS) { const k = rainAt(x, clockOf(m)); most = Math.max(most, Math.abs(k - was)); was = k }
        expect(most).toBeLessThan(0.06)
      }
    })
  })

  scenario('一個晚上看得到小雨，也看得到大雨', ({ given, then, and }) => {
    given('每一個雨天的營業時間', (w) => { w.ws = rainDays().map((x) => HOURS.map((m) => rainAt(x, clockOf(m)))) })
    then('每一晚最小的時候不到四成，最大的時候超過六成', (w) => {
      for (const ks of w.ws as number[][]) {
        expect(Math.min(...ks)).toBeLessThan(0.4)
        expect(Math.max(...ks)).toBeGreaterThan(0.6)
      }
    })
    and('五種說法（毛毛雨、小雨、中雨、大雨、豪雨）都常見，每一種至少佔下雨時間的一成', (w) => {
      const n: Record<string, number> = {}
      let all = 0
      for (const ks of w.ws as number[][]) for (const k of ks) if (k >= RAIN_GEAR) { n[rainWord(k)] = (n[rainWord(k)] ?? 0) + 1; all++ }
      for (const word of ['drizzle', 'light', 'steady', 'heavy', 'pour']) expect(n[word] / all, word).toBeGreaterThan(0.1)
    })
  })

  scenario('偶爾停一下：停 20 到 60 分鐘，再下起來', ({ given, then, and }) => {
    given('每一個雨天晚上停雨的每一段', (w) => {
      const ws = rainDays()
      w.nights = ws.map((x) => evening(x).filter((s) => s.k === 0))
    })
    then('大約一半的雨夜停過，不是每晚都停', (w) => {
      const share = (w.nights as Spell[][]).filter((p) => p.length > 0).length / (w.nights as Spell[][]).length
      expect(share).toBeGreaterThan(0.35)
      expect(share).toBeLessThan(0.75)
    })
    and('每次停 20 到 60 分鐘，那段時間一滴都沒有', (w) => {
      const ws = rainDays()
      ;(w.nights as Spell[][]).forEach((ps, i) => {
        for (const p of ps) {
          expect(p.to - p.from).toBeGreaterThanOrEqual(PAUSE_LONG[0])
          expect(p.to - p.from).toBeLessThanOrEqual(PAUSE_LONG[1])
          for (let m = p.from; m <= p.to; m += 5) expect(rainAt(ws[i], clockOf(m))).toBe(0)
        }
      })
    })
  })

  scenario('雨日整體的雨量跟以前差不多，同一天問幾次都一樣', ({ then, and }) => {
    then('營業時間的平均雨量在 57% 到 67% 之間（以前 62%）', () => {
      const all = rainDays().flatMap((x) => HOURS.map((m) => rainAt(x, clockOf(m))))
      const mean = all.reduce((a, b) => a + b, 0) / all.length
      expect(mean).toBeGreaterThan(0.574)
      expect(mean).toBeLessThan(0.674)
    })
    and('同一天的雨勢固定', () => {
      const d = Array.from({ length: 400 }, (_, i) => i + 1).find((x) => weatherOf(x).sky === 'rain')!, a = JSON.stringify(weatherOf(d))
      for (let x = d + 1; x < d + 30; x++) weatherOf(x)
      expect(JSON.stringify(weatherOf(d))).toBe(a)
    })
  })

  scenario('雨日的生意總量不變：雨小或停了客人來得快一點，雨大來得慢一點', ({ given, then, and }) => {
    /** the evening's customers against what the same evening has with its rain left out of it (the hours' own rhythm: hourGap) */
    const come = (w: Weather) => {
      let n = 0, usual = 0
      for (const m of HOURS) { const g = hourGap(clockOf(m)); n += 1 / (g * showerGap(w, clockOf(m))); usual += 1 / g }
      return n / usual
    }
    given('每一個雨天', (w) => { w.ws = rainDays() })
    then('每一晚來的客人跟以前一樣多（差不到 1%）', (w) => { for (const x of w.ws as Weather[]) expect(Math.abs(come(x) - 1)).toBeLessThan(0.01) })
    and('雨停的時候間隔變短，豪雨的時候間隔變長', (w) => {
      for (const x of w.ws as Weather[]) for (const m of HOURS) {
        const k = rainAt(x, clockOf(m)), g = showerGap(x, clockOf(m))
        if (k === 0) expect(g).toBeLessThan(0.9)
        if (k > 0.95) expect(g).toBeGreaterThan(1.05)
      }
    })
  })
})

feature('雨量寫成 0～100% 和一個說法（第 1821 項）', () => {
  scenario('每一級雨量有自己的說法', ({ then, and }) => {
    then('10% 毛毛雨、30% 小雨、50% 中雨、70% 大雨、100% 豪雨', () => {
      expect([0.1, 0.3, 0.5, 0.7, 1].map(rainWord)).toEqual(['drizzle', 'light', 'steady', 'heavy', 'pour'])
    })
    and('寫出來的百分比是 5 的倍數，看得到雨就不會寫 0%', () => {
      expect([0, 0.1, 0.3, 0.5, 0.7, 1].map(rainPercent)).toEqual([0, 10, 30, 50, 70, 100])
      expect(rainPercent(RAIN_GEAR)).toBe(5)
      for (let k = 0; k <= 1; k += 0.01) expect(rainPercent(k) % 5).toBe(0)
    })
    and('說法跟寫出來的數字對得上：20% 起小雨、40% 起中雨、60% 起大雨、80% 起豪雨', () => {
      const from: Record<string, number> = { drizzle: 0, light: 20, steady: 40, heavy: 60, pour: 80 }
      for (let k = 0.03; k <= 1; k += 0.005) {
        const p = rainPercent(k), word = rainWord(k)
        expect(p, `${k}`).toBeGreaterThanOrEqual(from[word])
        expect(p, `${k}`).toBeLessThan({ drizzle: 20, light: 40, steady: 60, heavy: 80, pour: 101 }[word])
      }
    })
  })
  scenario('開發時可以指定雨量，放掉就照日子', ({ given, then, and }) => {
    given('一個晴天', (w) => { w.d = Array.from({ length: 400 }, (_, i) => i + 2).find((x) => weatherOf(x).sky === 'clear')! })
    then('指定 30%，每個時刻都是 30%，天氣算雨天', (w) => {
      forceRain(0.3)
      try {
        for (const m of [17 * 60, 23 * 60, 2 * 60]) expect(rainAt(weatherOf(w.d as number), m)).toBe(0.3)
        expect(weatherOf(w.d as number).sky).toBe('rain')
      } finally { forceRain(null) }
    })
    and('指定 0%，整天都是乾的', (w) => {
      forceRain(0)
      try { expect(rainAt(weatherOf(w.d as number), 20 * 60)).toBe(0) } finally { forceRain(null) }
    })
    and('放掉之後還是原本的晴天', (w) => { expect(weatherOf(w.d as number).sky).toBe('clear'); expect(rainAt(weatherOf(w.d as number), 20 * 60)).toBe(0) })
  })
})
