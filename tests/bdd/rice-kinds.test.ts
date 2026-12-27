import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DISHES } from '@/data/menu'
import { findItem, type Entry } from '@/data/recipes'
import { RICE_GRAMS, RICE_IDS, RICE_KINDS, RICE_PLAIN_COST, RICE_PRAISE, riceAnswer, type RiceDish, type RiceId } from '@/data/rice'
import { RICE_FULL } from '@/game/kitchen/rice'
import {
  BIN_LOW, BIN_MOST, LYING_MOST, OPEN_MOST, RICE_CAP, RICE_KEPT, RICE_SACK, SEWN_MOST, asKept, heldNow, inBin, inBinPouring, nextOpen, nextSewn, openIn, opened, pourOf, pouredIn, poursAt, readRice, readUsual,
  riceText, sacksCame, sewnIn, asNext, wantsPour, type RiceHeld,
} from '@/game/kitchen/riceBin'
import {
  RICE_STOCK, bagsHold, blend, gramsOf, hundredCost, isPlain, mainRice, mainShare, mixCost, mixSuits, portionsOf, praiseOdds, praiseOf, pure, riceCostIn, riceGood, riceGoodIn, riceIn, riceSaid, sackCost, sackHolds, suits,
  tidy, weightSaid, type RiceMix,
} from '@/game/kitchen/riceKinds'
import { bagsRoom, bowlCost, bowlPrice, costOf, entryCost, fairPrice, menuPrice, needOf, PACK, partCost, restockOrder, SIDE_PAR, takeNeed, topUpOrder } from '@/game/money/economy'
import { RICE_SIDE } from '@/data/sides'
import { YEN } from '@/data/osaka'

const grill = DISHES[0]
const dish = (...ids: string[]): Entry => ({ key: ids.join('+'), shop: grill.id, name: '', ja: '', price: 0, parts: ids.map((id) => ({ id, dabs: [], name: '', ja: '' })) }) as Entry
const LANGS = ['zh', 'ja', 'en'] as const

feature('米有七種（第 2021 項）', () => {
  scenario('每一種的產地、重量、價錢', ({ given, then, and }) => {
    given('日之光、絹光米、絹娘、龍之瞳、水鏡、越光、絹光', () => { expect(RICE_IDS.map((id) => RICE_KINDS[id].zh)).toEqual(['日之光', '絹光米', '絹娘', '龍之瞳', '水鏡', '越光', '絹光']) })
    then('日之光一袋跟以前一樣貴，別種照店裡賣的價錢比', () => {
      expect(sackCost('hino')).toBe(RICE_PLAIN_COST)
      expect(sackCost('hino')).toBe(costOf(findItem(grill, 'Onigiri')!) * PACK.Onigiri)
      for (const id of RICE_IDS) expect(sackCost(id) / sackCost('hino'), id).toBeCloseTo(RICE_KINDS[id].yen / RICE_KINDS.hino.yen, 2)
    })
    and('一袋 2、5、10 公斤，換成份數是 24、60、120', () => { expect([sackHolds('inochi'), sackHolds('hino'), sackHolds('kinukyo')]).toEqual([24, RICE_SACK, 120]); for (const id of RICE_IDS) expect(gramsOf(sackHolds(id))).toBeCloseTo(RICE_KINDS[id].kg * 1000, 6) })
    and('同樣 100 g，大袋的絹光最便宜，龍之瞳最貴', () => {
      const by = [...RICE_IDS].sort((a, b) => hundredCost(a) - hundredCost(b))
      expect(by[0]).toBe('kinukyo'); expect(by.at(-1)).toBe('inochi')
    })
    and('口感五項都在 0 到 5，三種語言都有字', () => {
      for (const id of RICE_IDS) {
        const r = RICE_KINDS[id]
        for (const n of Object.values(r.bite)) { expect(n).toBeGreaterThanOrEqual(0); expect(n).toBeLessThanOrEqual(5) }
        for (const l of LANGS) for (const s of [r[l], r.from[l], r.origin[l], r.about[l], RICE_PRAISE[id].says[l], RICE_PRAISE[id].asks[l], riceAnswer(id, l)]) expect(s.length, `${id} ${l}`).toBeGreaterThan(0)
      }
    })
  })

  scenario('合不合：每道菜喜歡的口感不一樣', ({ given, then, and, but }) => {
    const all = Object.keys(RICE_GRAMS) as RiceDish[]
    given('日之光就是現在的分數，不加也不減', () => { for (const d of all) expect(suits(d, 'hino')).toBe(0) })
    then('最多加 6 分，最多減 2 分', () => { for (const d of all) for (const id of RICE_IDS) { expect(suits(d, id)).toBeGreaterThanOrEqual(-2); expect(suits(d, id)).toBeLessThanOrEqual(6) } })
    and('卡片上寫「最合」的，分數就是最高的那幾道', () => {
      for (const id of RICE_IDS) for (const b of RICE_KINDS[id].best) for (const d of all) if (!RICE_KINDS[id].best.includes(d)) expect(suits(b, id), `${id} ${b} ${d}`).toBeGreaterThanOrEqual(suits(d, id))
    })
    and('白飯：龍之瞳最好，越光次之；蛋包飯、手捲：清爽的絹光米最好', () => {
      const best = (d: RiceDish) => [...RICE_IDS].sort((a, b) => suits(d, b) - suits(d, a))
      expect(best('Rice').slice(0, 2)).toEqual(['inochi', 'koshi'])
      expect(['kinunose', 'kinukyo']).toContain(best('Omurice')[0]); expect(['kinunose', 'kinukyo']).toContain(best('HandRoll')[0])
    })
    and('水鏡什麼都合：每一道都加分', () => { for (const d of all) expect(suits(d, 'mizukagami')).toBeGreaterThanOrEqual(1) })
    but('黏的越光做蛋包飯會扣分，清爽的絹光米做白飯也扣一點', () => { expect(suits('Omurice', 'koshi')).toBeLessThan(0); expect(suits('Rice', 'kinunose')).toBeLessThan(0) })
    and('沒有米的菜不受影響', () => { expect(mixSuits('Saury', pure('koshi'))).toBe(0) })
  })

  scenario('桶裡混到兩種：照重量算', ({ given, when, then, and }) => {
    let m: RiceMix | undefined
    given('桶裡剩 20 份日之光', () => {})
    when('倒進一袋 60 份的越光', () => { m = blend(undefined, 20, pure('koshi'), 60) })
    then('四分之三是越光，名字說越光', () => { expect(m!.koshi).toBeCloseTo(0.75, 9); expect(m!.hino).toBeCloseTo(0.25, 9); expect(mainRice(m)).toBe('koshi') })
    and('分數與價錢都照比例', () => {
      expect(mixSuits('Rice', m)).toBeCloseTo(0.75 * suits('Rice', 'koshi'), 9)
      expect(mixCost(m)).toBeCloseTo((0.75 * sackCost('koshi') + 0.25 * sackCost('hino')) / 5000, 9)
    })
    and('一直倒日之光，越光的味道就慢慢沒了', () => { let x = m; for (let i = 0; i < 6; i++) x = blend(x, 20, undefined, 60); expect(isPlain(x)).toBe(true); expect(mainShare(m)).toBeCloseTo(0.75, 9) })
  })

  scenario('公克守恆：買進的＝用掉的＋剩下的', ({ given, when, then, and }) => {
    let h: RiceHeld = { sacks: 0, stock: 0 }, bought = 0, used = 0, pot = 0
    const left = () => sewnIn(h).reduce((n, id) => n + sackHolds(id), 0) + openIn(h).reduce((n, s) => n + s.left, 0) + inBin(h, pot) + pot
    const even = () => { expect(h.stock).toBeCloseTo(bought - used, 6); expect(left()).toBeCloseTo(h.stock, 6) }
    given('買日之光、越光、10 公斤的絹光、2 公斤的龍之瞳各一袋', () => {
      const kinds: RiceId[] = ['hino', 'koshi', 'kinukyo', 'inochi']
      h = sacksCame(h, kinds); bought = kinds.reduce((n, id) => n + sackHolds(id), 0)
      expect(gramsOf(h.stock)).toBeCloseTo(22000, 6); even()
    })
    when('一袋一袋打開、倒進桶裡、煮、賣掉白飯與飯糰', () => {
      for (let turn = 0; turn < 400 && h.stock > 1; turn++) {
        if (wantsPour(h, pot)) {
          if (nextOpen(h) < 0) h = opened(h, nextSewn(h, h.sacks))!
          h = pouredIn(h, pourOf(h, pot), inBin(h, pot)); even()
        }
        if (pot <= 0) pot = Math.min(RICE_FULL, inBin(h, 0))
        even()
        for (const d of ['Rice', 'Onigiri', 'Omurice', 'HandRoll']) {
          const n = Math.min(riceIn(d), pot, h.stock)
          pot = tidy(pot - n); h = heldNow(h, tidy(h.stock - n), pot); used = tidy(used + n); even()
        }
      }
    })
    then('四袋 22 公斤都用完了，一克也沒多、沒少', () => { expect(h.stock).toBeLessThan(1); expect(gramsOf(used + h.stock)).toBeCloseTo(22000, 6); expect(h.sacks).toBe(0) })
    and('每道菜扣的是整數公克', () => { for (const [d, g] of Object.entries(RICE_GRAMS)) expect(gramsOf(riceIn(d))).toBeCloseTo(g, 6) })
  })

  scenario('點一袋沒開的：打開、站到前面，最多兩袋', ({ given, when, then, and, but }) => {
    let h: RiceHeld = { sacks: 0, stock: 0 }
    given('後面疊著三袋：日之光、越光、水鏡', () => { h = sacksCame(h, ['hino', 'koshi', 'mizukagami']); expect(h.sacks).toBe(LYING_MOST) })
    when('點越光那一袋', () => { h = opened(h, 1)! })
    then('越光站在前面，滿滿 5 公斤；後面剩兩袋；庫存一克都沒變', () => {
      expect(openIn(h)).toEqual([{ kind: 'koshi', left: 60 }]); expect(sewnIn(h)).toEqual(['hino', 'mizukagami']); expect(h.stock).toBe(180); expect(inBin(h, 0)).toBe(0)
    })
    and('再點一袋也行', () => { h = opened(h, 0)!; expect(openIn(h)).toHaveLength(OPEN_MOST) })
    but('前面已經兩袋，第三袋不開', () => { expect(opened(h, 0)).toBeNull() })
  })

  scenario('接著用這袋', ({ given, when, then, and }) => {
    let h: RiceHeld = { sacks: 0, stock: 0 }
    given('前面開著日之光與越光，桶裡剩 30 份', () => { h = opened(opened({ ...sacksCame({ sacks: 0, stock: 0 }, ['hino', 'koshi']), stock: 150 }, 0)!, 0)!; expect(inBin(h, 0)).toBe(30); expect(openIn(h).map((s) => s.kind)).toEqual(['hino', 'koshi']) })
    then('沒說的話，先開的先用', () => { expect(nextOpen(h)).toBe(0) })
    when('指定越光', () => { h = asNext(h, 1) })
    then('下一次倒的是越光', () => { expect(nextOpen(h)).toBe(1); h = pouredIn({ ...h, stock: 140 }, 60, 20); expect(openIn(h).map((s) => s.kind)).toEqual(['hino']); expect(mainRice(h.mix)).toBe('koshi') })
    and('倒完就回到先開的先用', () => { expect(h.chosen).toBeUndefined() })
    and('2 公斤的小袋，桶裡放得下整袋就倒，不用等到見底', () => {
      const s = opened(sacksCame({ sacks: 0, stock: 50 }, ['inochi']), 0)!
      expect(wantsPour(s, 0)).toBe(false); expect(poursAt(s)).toBe(BIN_LOW)
      expect(poursAt(asNext(s, 0))).toBe(BIN_MOST - 24); expect(wantsPour(asNext(s, 0), 0)).toBe(true)
    })
  })

  scenario('10 公斤的一次倒不完：倒到桶滿，剩的留在袋子裡', ({ given, when, then, and }) => {
    let h: RiceHeld = { sacks: 0, stock: 0 }
    given('桶裡剩 20 份，前面開著一袋 10 公斤的絹光', () => { h = opened(sacksCame({ sacks: 0, stock: 20 }, ['kinukyo']), 0)! })
    when('倒', () => { expect(pourOf(h, 0)).toBe(60); expect(inBinPouring(h, 0, 0.5)).toBe(50); h = pouredIn(h, pourOf(h, 0), 20) })
    then('桶滿，袋子裡還有 5 公斤', () => { expect(inBin(h, 0)).toBe(BIN_MOST); expect(openIn(h)).toEqual([{ kind: 'kinukyo', left: 60 }]); expect(riceSaid(60)).toBe('5.0 kg') })
    and('下一次倒完，袋子就空了', () => { h = pouredIn({ ...h, stock: 80 }, 60, 20); expect(openIn(h)).toHaveLength(0) })
  })

  scenario('只差一點點就倒得完：整袋倒下去，桶裡尖一點，不會留一碗米在袋子裡', ({ given, then, but }) => {
    let h: RiceHeld = { sacks: 0, stock: 0 }
    given('桶裡剩 23 份，前面開著一袋 5 公斤的日之光（還放得下 57 份）', () => { h = opened(sacksCame({ sacks: 0, stock: 23 }, ['hino']), 0)! })
    then('整袋 60 份都倒進去，袋子空了', () => { expect(pourOf(h, 0)).toBe(60); expect(openIn(pouredIn(h, 60, 23))).toHaveLength(0) })
    but('差得多就只倒到滿', () => { expect(pourOf(opened(sacksCame({ sacks: 0, stock: 30 }, ['hino']), 0)!, 0)).toBe(50) })
  })

  scenario('店員自己開袋：先開平常補的那種，玩家特別買的留給玩家', ({ given, then, and }) => {
    let h: RiceHeld = { sacks: 0, stock: 0 }
    given('後面有日之光、日之光、龍之瞳', () => { h = sacksCame(h, ['hino', 'hino', 'inochi']) })
    then('開最上面的那袋日之光', () => { expect(nextSewn(h, 3, 'hino')).toBe(1) })
    and('只剩別種時才開別種；沒有就沒有', () => { expect(nextSewn(sacksCame({ sacks: 0, stock: 0 }, ['inochi']), 3, 'hino')).toBe(0); expect(nextSewn({ sacks: 0, stock: 5 }, 3, 'hino')).toBe(-1) })
  })
})

feature('舊存檔的米（第 2021 項）', () => {
  scenario('以前存的都當日之光，不掉米、不多錢', ({ given, then, and }) => {
    const old = '{"sacks":2,"stock":137}'
    given('以前的存檔只記幾袋、幾份', () => { expect(readRice(old)).toEqual({ sacks: 2, stock: 137 }) })
    then('兩袋都是日之光，桶裡一樣多', () => { const h = readRice(old)!; expect(sewnIn(h)).toEqual(['hino', 'hino']); expect(inBin(h, 0)).toBe(17); expect(readUsual(old)).toBe('hino'); expect(isPlain(h.mix)).toBe(true) })
    and('兩袋以上的，讓一袋在前面開著：總重量不變', () => {
      const h = asKept(old)!
      expect(h.sacks).toBe(1); expect(openIn(h)).toEqual([{ kind: 'hino', left: 60 }]); expect(h.stock).toBe(137); expect(inBin(h, 0)).toBe(17)
      expect(asKept('{"sacks":1,"stock":70}')).toEqual({ sacks: 1, stock: 70 }); expect(asKept(null)).toBeNull()
    })
    and('新的存檔不再動它：玩家沒開的就是沒開', () => { const h = sacksCame({ sacks: 0, stock: 0 }, ['hino', 'hino']); expect(asKept(riceText(h))).toEqual(h) })
  })
  scenario('新的存檔：種類、開著的、桶裡的比例、指定哪一袋、平常補哪一種都記得', ({ given, then, and }) => {
    let h: RiceHeld = { sacks: 0, stock: 0 }
    given('前面開著越光與 10 公斤的絹光，後面一袋水鏡', () => { h = asNext(opened(opened(sacksCame({ sacks: 0, stock: 20, mix: pure('koshi') }, ['koshi', 'kinukyo', 'mizukagami']), 0)!, 0)!, 1) })
    then('存起來再讀是同一個樣子', () => { expect(readRice(riceText(h, 'mizukagami'))).toEqual(h); expect(readUsual(riceText(h, 'mizukagami'))).toBe('mizukagami') })
    and('壞掉的、不認得的當日之光，不會多出米', () => {
      expect(readRice('{"sacks":2,"stock":100,"sewn":["koshi","？"],"open":[{"kind":"koshi","left":999},{"kind":"no","left":-4}],"chosen":7,"mix":{"no":1}}')).toEqual({ sacks: 2, stock: 100, sewn: ['koshi', 'hino'], open: [{ kind: 'koshi', left: 60 }] })
      expect(readUsual('{"usual":"no"}')).toBe('hino'); expect(readUsual('{')).toBe('hino'); expect(readUsual(null)).toBe('hino')
    })
    and('讀進來跟庫存對不上時，照庫存的份數，袋子不會憑空還在', () => { const n = heldNow(h, 70, 0); expect(sewnIn(n).reduce((s, id) => s + sackHolds(id), 0) + openIn(n).reduce((s, x) => s + x.left, 0) + inBin(n, 0)).toBeCloseTo(70, 6) })
  })
})

feature('選購米（第 2021 項）', () => {
  scenario('一袋一袋買，放得下才買', ({ given, then, and }) => {
    given('訂單上寫的是哪一種、幾袋', () => { expect(riceGood('koshi')).toBe('rice:koshi'); expect(riceGoodIn('rice:koshi')).toBe('koshi'); expect(riceGoodIn('rice:no')).toBeNull(); expect(riceGoodIn('Saury')).toBeNull() })
    then('換成庫存的份數', () => { expect(bagsHold({ 'rice:koshi': 2, 'rice:inochi': 1, Saury: 9 })).toBe(144) })
    and(`總共最多 ${RICE_CAP} 份、沒開的最多 ${SEWN_MOST} 袋`, () => {
      expect(bagsRoom('hino', RICE_CAP - 60, 0)).toBe(1); expect(bagsRoom('kinukyo', RICE_CAP - 60, 0)).toBe(0)
      expect(bagsRoom('inochi', 0, SEWN_MOST - 1)).toBe(1); expect(bagsRoom('inochi', 0, SEWN_MOST)).toBe(0)
    })
    and('送來的時候，庫存與袋子一起多', () => { const h = sacksCame({ sacks: 1, stock: 77 }, ['koshi']); expect(h.stock).toBe(137); expect(sewnIn(h)).toEqual(['hino', 'koshi']); expect(heldNow(h, 137, 0)).toEqual(h) })
  })
  scenario('自動補貨買「平常補這一種」', ({ given, when, then, and }) => {
    const menu = [dish('Saury')]
    given('米剩不到常備的量', (w) => { w.stock = { Saury: 10, Onigiri: RICE_KEPT - 70, MisoSoup: SIDE_PAR.MisoSoup } })
    when('平常補水鏡', (w) => { w.o = restockOrder(grill, menu, w.stock, 1e6, 0, undefined, costOf, undefined, { kind: 'mizukagami', sewn: 2 }) })
    then('叫兩袋水鏡，不叫日之光，價錢照水鏡', (w) => {
      expect(w.o.buy['rice:mizukagami']).toBe(2); expect(w.o.buy[RICE_STOCK]).toBeUndefined()
      const plain = restockOrder(grill, menu, { ...w.stock, Onigiri: RICE_KEPT }, 1e6, 0)
      expect(w.o.cost - plain.cost).toBe(2 * sackCost('mizukagami'))
    })
    and('10 公斤的一袋就夠；一鍵補滿也一樣', (w) => {
      expect(restockOrder(grill, menu, w.stock, 1e6, 0, undefined, costOf, undefined, { kind: 'kinukyo', sewn: 2 }).buy['rice:kinukyo']).toBe(1)
      expect(topUpOrder(grill, w.stock, undefined, costOf, { kind: 'koshi', sewn: 0 }).buy['rice:koshi']).toBe(2)
    })
  })
})

feature('一道菜用幾公克米、多少錢（第 2021 項）', () => {
  scenario('用日之光：成本跟以前一樣', ({ then, and }) => {
    then('飯糰 NT$9、白飯 NT$9，蛋包飯與手捲的米從米桶出，合起來還是原來的成本', () => {
      const was = (id: string, share: number) => Math.round(findItem(grill, id)!.price * share)
      expect(partCost(grill, dish('Onigiri').parts[0])).toBe(was('Onigiri', 0.17)); expect(bowlCost()).toBe(9); expect(bowlPrice()).toBe(RICE_SIDE.price)
      expect(entryCost(dish('Omurice'))).toBe(was('Omurice', 0.2)); expect(entryCost(dish('HandRoll'))).toBe(was('HandRoll', 0.28))
      expect(costOf(findItem(grill, 'Omurice')!)).toBe(was('Omurice', 0.2) - 10)
    })
    and('扣庫存照公克：飯糰 50、蛋包飯 90、手捲 35；套餐裡的飯糰也是 50', () => {
      expect(gramsOf(needOf(dish('Onigiri'))[RICE_STOCK])).toBeCloseTo(50, 6); expect(gramsOf(needOf(dish('Omurice'))[RICE_STOCK])).toBeCloseTo(90, 6); expect(gramsOf(needOf(dish('HandRoll'))[RICE_STOCK])).toBeCloseTo(35, 6)
      const set = grill.bases.find((b) => b.includes)!
      expect(gramsOf(needOf(dish(set.id))[RICE_STOCK])).toBeCloseTo(50, 6)
      expect(needOf(dish('Onigiri', 'Onigiri', 'Onigiri'))[RICE_STOCK]).toBe(1.8)
    })
    and('一直扣也不會有零頭', () => { let s = { Onigiri: 60, 'supply:nori': 999 } as Record<string, number>; for (let i = 0; i < 100; i++) s = takeNeed(s, needOf(dish('Onigiri')))!; expect(s.Onigiri).toBe(0) })
  })
  scenario('用貴的米：成本照公克多，建議價自己跟著', ({ then, and, but }) => {
    then('越光的飯糰貴 50 g 的差價', () => { expect(entryCost(dish('Onigiri'), {}, pure('koshi')) - entryCost(dish('Onigiri'))).toBeCloseTo((50 * (sackCost('koshi') - sackCost('hino'))) / 5000, 9) })
    and('建議價高一點，還是 10 日圓一格', () => {
      const p = menuPrice(grill, dish('Onigiri').parts[0], pure('koshi')), was = menuPrice(grill, dish('Onigiri').parts[0])
      expect(p).toBeGreaterThan(was); expect(Math.abs(p / YEN - Math.round(p / YEN / 10) * 10)).toBeLessThan(0.05); expect(fairPrice(dish('Onigiri'), pure('koshi'))).toBe(p)
      expect(bowlPrice(pure('koshi'))).toBeGreaterThan(bowlPrice()); expect(bowlPrice(pure('koshi')) - bowlPrice()).toBeGreaterThan(bowlCost(pure('koshi')) - bowlCost())
    })
    and('便宜的絹光成本低一點', () => { expect(riceCostIn('Rice', pure('kinukyo'))).toBeLessThan(riceCostIn('Rice', undefined)) })
    but('沒有米的菜不變', () => { expect(entryCost(dish('Saury'), {}, pure('koshi'))).toBe(entryCost(dish('Saury'))) })
  })
  scenario('重量怎麼寫', ({ then }) => {
    then('1 公斤以上寫一位小數，不到的寫公克', () => { expect(weightSaid(5000)).toBe('5.0 kg'); expect(weightSaid(3240)).toBe('3.2 kg'); expect(weightSaid(850.4)).toBe('850 g'); expect(weightSaid(-3)).toBe('0 g'); expect(riceSaid(portionsOf(1667))).toBe('1.7 kg') })
  })
})

feature('客人說米好吃（第 2021 項）', () => {
  scenario('說的話對得上鍋裡的米', ({ given, then, and, but }) => {
    given('鍋裡是越光，客人剛吃了白飯', () => { expect(praiseOdds('Rice', pure('koshi'))).toBeGreaterThan(0) })
    then('有人會說越光那兩句，一半會問是什麼米', () => { expect(praiseOf('Rice', pure('koshi'), 0)).toEqual({ id: 'koshi', asks: true }); expect(praiseOf('Rice', pure('koshi'), praiseOdds('Rice', pure('koshi')) * 0.75)).toEqual({ id: 'koshi', asks: false }) })
    and('店員答得出產地與名字', () => { expect(riceAnswer('koshi', 'zh')).toBe('這是兵庫丹波篠山的越光。') })
    and('平常的日之光也有人說，但沒有好米那麼多', () => { expect(praiseOdds('Onigiri', undefined)).toBeGreaterThan(0); expect(praiseOdds('Rice', undefined)).toBeLessThan(praiseOdds('Rice', pure('inochi'))); expect(praiseOdds('Rice', pure('inochi'))).toBeLessThanOrEqual(0.3) })
    but('混得一半一半、那道菜跟那種米不搭、或沒有米：不說', () => {
      expect(praiseOf('Rice', { koshi: 0.5, hino: 0.5 }, 0)).toBeNull(); expect(praiseOf('Omurice', pure('koshi'), 0)).toBeNull(); expect(praiseOf('Saury', pure('koshi'), 0)).toBeNull()
    })
  })
})
