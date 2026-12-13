import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { APPETITE, BASE_LEAVE, FULL_AT, LEFT_STEPS, leaveChance, leftOf, quartersOf, type Diner, SAY_LEFT, saysLeft } from '@/game/guests/leftovers'
import { LEFT_LINES, leftLine } from '@/data/lines'
import { binOf, TAKES, toss, emptyBins } from '@/game/service/bins'

// (item 1553, the owner's 「增加一個廚餘桶，如果有客人沒吃完」: everyone ate every dish to its last bite; now some leave some, and what's left
// is scraped into the new food bin by the sink)
const diner = (o: Partial<Diner> = {}): Diner => ({ kind: 'salaryman', nth: 0, drinks: 0, hurry: false, gripes: 0, taste: 70, sick: false, ...o })
/** the share of a thousand evenly spread draws that leave some, and the average left when they do */
const tally = (d: Diner) => {
  let n = 0, sum = 0
  for (let i = 0; i < 1000; i++) { const r = leftOf(d, (i + 0.5) / 1000); if (r.left > 0) { n++; sum += r.left } }
  return { share: n / 1000, mean: n ? sum / n : 0 }
}

feature('客人沒吃完（第 1553 項）', () => {
  scenario('大多數客人吃得完', ({ given, then, and }) => {
    given('上班族、點的第一道、沒喝酒、心情好、菜好吃', (w) => { w.d = diner() })
    then(`剩下的機率只有 ${BASE_LEAVE * 100}%`, (w) => { expect(leaveChance(w.d)).toBeCloseTo(BASE_LEAVE) })
    and('擲到機率以外就吃完', (w) => { expect(leftOf(w.d, 0.5)).toEqual({ left: 0, why: null }) })
  })
  scenario('食量小的客人點多了會剩，剩得比上班族多', ({ then, and }) => {
    then('小孩的第三道：多半吃不完', () => {
      expect(tally(diner({ kind: 'kid', nth: 2 })).share).toBeGreaterThan(0.7)
    })
    and('阿嬤的第二道比上班族的第二道容易剩', () => {
      expect(leaveChance(diner({ kind: 'grandma', nth: 1 }))).toBeGreaterThan(leaveChance(diner({ nth: 1 })))
    })
    and('越吃不下剩越多：小孩第三道平均剩的比第二道多', () => {
      expect(tally(diner({ kind: 'kid', nth: 2 })).mean).toBeGreaterThan(tally(diner({ kind: 'kid', nth: 1 })).mean)
    })
    and(`工人吃得多：第四道也還吃得下（食量 ${APPETITE.constructionWorker} × ${FULL_AT} 道）`, () => {
      expect(leaveChance(diner({ kind: 'constructionWorker', nth: 3 }))).toBeCloseTo(BASE_LEAVE)
    })
  })
  scenario('喝多了、趕時間、心情不好、不好吃、吃壞肚子都會剩', ({ then, and }) => {
    then('喝了 4 杯酒比沒喝容易剩', () => { expect(leaveChance(diner({ drinks: 4 }))).toBeGreaterThan(leaveChance(diner())) })
    and('喝 2 杯還不算醉', () => { expect(leaveChance(diner({ drinks: 2 }))).toBeCloseTo(BASE_LEAVE) })
    and('快打烊被催：剩下的都是一半', () => {
      for (let i = 0; i < 20; i++) { const r = leftOf(diner({ hurry: true }), i / 20 * leaveChance(diner({ hurry: true }))); expect(r.left).toBe(0.5) }
    })
    and('被惹毛兩次比一次剩得多', () => { expect(tally(diner({ gripes: 2 })).mean).toBeGreaterThan(tally(diner({ gripes: 1 })).mean) })
    and('一星的菜比三星的容易剩，也剩得多', () => {
      expect(leaveChance(diner({ taste: 20 }))).toBeGreaterThan(leaveChance(diner({ taste: 40 })))
      expect(tally(diner({ taste: 20 })).mean).toBeGreaterThan(tally(diner({ taste: 40 })).mean)
    })
    and('吃壞肚子：一定放下', () => { expect(leftOf(diner({ sick: true }), 0.99).why).toBe('sick') })
  })
  scenario('下班的廚師幾乎不浪費，太妹暴走族比較浪費', ({ then, and }) => {
    then('一樣吃撐了，廚師剩的機率比上班族低', () => {
      expect(leaveChance(diner({ kind: 'offShiftChef', nth: 3 }))).toBeLessThan(leaveChance(diner({ nth: 3 })))
    })
    and('暴走族比上班族高', () => { expect(leaveChance(diner({ kind: 'bosozoku', nth: 3 }))).toBeGreaterThan(leaveChance(diner({ nth: 3 }))) })
  })
  scenario('剩下的量是一口一口的：四分之一、一半或四分之三，至少咬過一口', ({ then, and }) => {
    then('什麼原因、擲到多少都一樣', () => {
      for (const d of [diner({ kind: 'kid', nth: 3 }), diner({ drinks: 6 }), diner({ gripes: 3 }), diner({ taste: 5 }), diner({ sick: true })]) {
        for (let i = 0; i < 50; i++) {
          const r = leftOf(d, i / 50)
          if (r.left === 0) continue
          expect([0.25, 0.5, 0.75]).toContain(r.left)
        }
      }
    })
    and(`換成廚餘桶的量：每四分之一一份（共 ${LEFT_STEPS} 口）`, () => {
      expect(quartersOf(0.75)).toBe(3)
      expect(quartersOf(0.25)).toBe(1)
      expect(quartersOf(0)).toBe(0)
    })
  })
  scenario('剩菜與盤飾照台灣的分類進廚餘桶', ({ given, when, then, and }) => {
    then('剩菜、盤飾是廚餘；竹籤、魚骨、衛生紙是一般垃圾', () => {
      expect(binOf('scrap')).toBe('food')
      expect(binOf('garnish')).toBe('food')
      for (const w of ['stick', 'bone', 'tissue'] as const) expect(binOf(w)).toBe('rubbish')
    })
    given('空的廚餘桶', (w) => { w.b = emptyBins() })
    when('刮進一盤剩一半的魚（兩口）和它的紫蘇葉', (w) => { w.b = toss(toss(w.b, 'scrap', quartersOf(0.5)), 'garnish') })
    then('廚餘桶多了兩口與一份盤飾的量', (w) => { expect(w.b.food).toBeCloseTo(TAKES.scrap * 2 + TAKES.garnish) })
    and('一般垃圾不動', (w) => { expect(w.b.rubbish).toBe(0) })
  })
})

feature('客人放下吃不完的菜時說一句（第 1553 項）', () => {
  scenario('吃不完的客人有時會說為什麼，吃壞肚子的不說這句', ({ then, and }) => {
    then('吃太飽的客人大約六成會說', () => {
      expect(saysLeft('full', SAY_LEFT - 0.01)).toBe(true)
      expect(saysLeft('full', SAY_LEFT + 0.01)).toBe(false)
    })
    and('吃壞肚子的、吃完的都不說', () => {
      expect(saysLeft('sick', 0)).toBe(false)
      expect(saysLeft(null, 0)).toBe(false)
    })
    and('每個原因、每種語言都有兩句，而且不是空的', () => {
      for (const lang of ['zh', 'ja', 'en'] as const) for (const why of ['full', 'drunk', 'hurry', 'cross', 'taste'] as const) {
        expect(LEFT_LINES[lang][why].length).toBe(2)
        for (const line of LEFT_LINES[lang][why]) expect(line.length).toBeGreaterThan(2)
        expect(leftLine(lang, 7, why)).toBe(LEFT_LINES[lang][why][1])
      }
    })
  })
})
