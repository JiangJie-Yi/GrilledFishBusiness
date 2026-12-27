import { expect } from 'vitest'
import { blessBuffs, blessDish, blessEased, blessPull, blessTick, blessedFor, BLESSED_AT, BLESS_EASE, BLESS_MORE, BLESS_WORTH, bottleFor, bottlesLeft, type BlessSpan } from '@/game/play/blessing'
import { remarkOf, reviewChance, satisfaction, visitStars, type Visit } from '@/game/guests/reputation'
import { STATION_GO } from '@/game/kitchen/sakeStand'
import { feature, scenario } from './bdd'
import { nightsOf, toldOf } from './blessNight'

/** the shop's clock run on from `from` to `to`, a customers' turn (0.8 s) at a time, the blessing on between `on` and `off` */
const clock = (from: number, to: number, on: number, off: number) => {
  const spans: BlessSpan[] = []
  let was = false
  for (let t = from; t <= to + 1e-9; t += 0.8) { const now = t >= on && t < off; blessTick(spans, t, now, was); was = now }
  return spans
}
const ate = (v: Partial<Visit> = {}): Visit => ({ id: 1, taste: 74, waited: 100, walkedOut: false, gripes: [], ...v })

feature('供一杯清酒：客人多一點、點得更多、氣氛更好、好評更多（第 2027 項）', () => {
  scenario('同樣的晚上，供酒跟沒供酒差多少（照店裡的規則模擬）', ({ given, when, then, and }) => {
    given('一家 3.7 顆星的店，開 150 個晚上', (w) => { w.plain = toldOf(nightsOf(150, false, 3.7)) })
    when('整晚都有供酒', (w) => { w.blessed = toldOf(nightsOf(150, true, 3.7)) })
    then('客人微微變多：內用跟三種外帶（來店、電話、外送平台）各多一點，加起來多半成到一成五', (w) => {
      const all = (x: ReturnType<typeof toldOf>) => x.sat + x.walk + x.call + x.app, away = (x: ReturnType<typeof toldOf>) => x.walk + x.call + x.app
      expect(all(w.blessed) / all(w.plain)).toBeGreaterThan(1.05)
      expect(all(w.blessed) / all(w.plain)).toBeLessThan(1.15)
      expect(w.blessed.sat).toBeGreaterThan(w.plain.sat)
      expect(away(w.blessed)).toBeGreaterThan(away(w.plain))
    })
    and('每位多花兩成五左右，外帶的一單也是', (w) => {
      for (const k of ['head', 'box'] as const) {
        expect(w.blessed[k] / w.plain[k]).toBeGreaterThan(1.22)
        expect(w.blessed[k] / w.plain[k]).toBeLessThan(1.4)
      }
    })
    and('點的都吃得完，也沒有等更久', (w) => {
      expect(w.blessed.left).toBeLessThan(0.02)
      expect(w.blessed.wait / w.plain.wait).toBeLessThan(1.05)
    })
    and('好評明顯變多，平均星數也上去', (w) => {
      expect(w.blessed.good / w.plain.good).toBeGreaterThan(1.35)
      expect(w.blessed.stars - w.plain.stars).toBeGreaterThan(0.15)
    })
  })

  scenario('四種單共用同一個數字：來客的間隔縮短一點，其他照舊', ({ then, and }) => {
    then('間隔短不到兩成，不是以前的多五成', () => {
      expect(BLESS_MORE).toBeGreaterThan(1)
      expect(BLESS_MORE).toBeLessThanOrEqual(1.2)
    })
    and('沒供酒時什麼都不變', () => {
      expect(Object.values(blessBuffs(false)).every((x) => x === 1)).toBe(true)
      expect(blessPull(false, 500)).toBe(1)
      expect(blessDish(false, 0)).toBe(0)
    })
  })

  scenario('捨得點貴一點的', ({ then, and }) => {
    then('越貴的菜越吸引人，便宜的少一點', () => {
      expect(blessPull(true, 50)).toBeLessThan(1)
      expect(blessPull(true, 270)).toBeGreaterThan(blessPull(true, 150))
      expect(blessPull(true, 150)).toBeGreaterThan(1)
    })
    and('最多多點一道', () => { for (let r = 0; r <= 1; r += 0.05) expect(blessDish(true, r)).toBeLessThanOrEqual(1) })
  })

  scenario('等菜等得比較不煩：加持中的時間只算四分之三，開始和結束都不會跳', ({ given, when, then, and }) => {
    given('一位客人 0 秒坐下，加持從 40 秒到 220 秒', (w) => { w.spans = clock(0, 400, 40, 220) })
    when('看他每一刻覺得等了多久', (w) => {
      w.felt = []
      for (let t = 0; t <= 400; t += 0.8) w.felt.push(t - blessEased(clock(0, t, 40, 220), 0, t))
    })
    then('從頭到尾一直慢慢增加，沒有哪一刻突然多等很久（加持一結束就一起走人）', (w) => {
      for (let i = 1; i < w.felt.length; i++) {
        const step = w.felt[i] - w.felt[i - 1]
        expect(step).toBeGreaterThan(0)
        expect(step).toBeLessThanOrEqual(0.8 + 1e-6)
      }
    })
    and('加持的 180 秒只算 135 秒（差不到客人的一輪，0.8 秒）', (w) => {
      expect(Math.abs(blessedFor(w.spans, 0, 400) - 180)).toBeLessThan(0.81)
      expect(Math.abs(blessEased(w.spans, 0, 400) - 180 * BLESS_EASE)).toBeLessThan(0.21)
    })
    and('加持結束以後才坐下的客人，等候照平常算', (w) => { expect(blessEased(w.spans, 230, 400)).toBe(0) })
    and('時鐘倒回去（換一家店），之前的都不算', (w) => {
      blessTick(w.spans, 5, false, false)
      expect(w.spans).toEqual([])
    })
  })

  scenario('在店裡吃到加持的客人，評價比較好', ({ given, then, and }) => {
    given('同一頓飯，一位在加持中、一位沒有', (w) => { w.plain = ate(); w.blessed = ate({ blessed: true }) })
    then('滿意度多幾分，星數比較高', (w) => {
      expect(satisfaction(w.blessed) - satisfaction(w.plain)).toBeGreaterThanOrEqual(BLESS_WORTH)
      expect(visitStars(w.blessed)).toBeGreaterThan(visitStars(w.plain))
    })
    and('滿意的人更常寫，不滿的人少寫', (w) => {
      expect(reviewChance(w.blessed)).toBeGreaterThan(reviewChance(w.plain))
      expect(reviewChance(ate({ gripes: ['pest'], blessed: true }))).toBeLessThan(reviewChance(ate({ gripes: ['pest'] })))
    })
    and('一半的人會說氣氛很好；有不愉快的事還是照實說', () => {
      expect(remarkOf(ate({ id: 2, blessed: true }))).toBe('lively')
      expect(remarkOf(ate({ id: 3, blessed: true }))).toBe('good')
      expect(remarkOf(ate({ id: 2, blessed: true, gripes: ['toilet'] }))).toBe('toilet')
      expect(remarkOf(ate({ id: 2, blessed: true, taste: 45 }))).toBe('fine')
    })
    and('以前存的評價沒有這一格，分數跟以前一樣', () => {
      const old = ate({ taste: 70, waited: 150, gripes: ['tissue'] })
      expect(satisfaction(old)).toBeCloseTo(70 - 60 / 6 - 8, 6)
      expect(remarkOf(ate({ id: 2 }))).toBe('good')
    })
    and('只路過一下不算：要在加持中待滿幾秒', () => { expect(BLESSED_AT).toBeGreaterThan(0) })
  })

  scenario('供的是店裡的清酒一瓶：先拿飲料櫃的，再拿後場的，再沒有才開大瓶', ({ then, and }) => {
    then('飲料櫃有就拿飲料櫃的', () => { expect(bottleFor({ fridge: 1, back: 24, larder: 90 })).toBe('fridge') })
    and('櫃裡沒有，拿後場備的', () => { expect(bottleFor({ fridge: 0, back: 3, larder: 90 })).toBe('back') })
    and('都沒有，開一支一升瓶（十合）；不滿一瓶不能拿', () => {
      expect(bottleFor({ fridge: 0, back: 0, larder: STATION_GO })).toBe('larder')
      expect(bottleFor({ fridge: 0, back: 0, larder: STATION_GO - 1 })).toBeNull()
    })
    and('提示寫的剩幾瓶，三個地方都算', () => {
      expect(bottlesLeft({ fridge: 5, back: 12, larder: 25 })).toBe(5 + 12 + 2)
      expect(bottlesLeft({ fridge: 0, back: 0, larder: 9 })).toBe(0)
      expect(bottlesLeft({ fridge: 1, back: 0, larder: -1 })).toBe(1)
    })
  })
})
