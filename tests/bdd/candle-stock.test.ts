import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import {
  BOX_MATCHES, CANDLE, CANDLE_LOW, CANDLE_PACK, CANDLE_START, MATCH, MATCH_PACK, MATCH_START, boxesLeft, candleOrder, inBox, lanternOrder,
  lanternSupplyName, matchOrder,
} from '@/game/stock/candleStock'
import { isSupply, startingSupplies, supplyName } from '@/game/stock/supplies'
import { capped } from '@/game/money/economy'
import { looseCandles, shutPacks } from '@/game/stock/candleStock'
import { tipIn } from '@/data/tipText'

feature('石燈籠的蠟燭與火柴是耗材（第 1652 項，店主「火柴盒與蠟燭也是耗材之一」）', () => {
  scenario('新店有備用蠟燭與兩盒火柴；以前的存檔沒有這兩樣，讀進來也有', ({ then, and }) => {
    then('新店：備用蠟燭 6 根（燈籠裡另有一根新的），火柴兩盒：燈籠裡那盒滿的，另一盒還沒開', () => {
      const s = startingSupplies()
      expect(s[CANDLE]).toBe(CANDLE_START); expect(CANDLE_START).toBe(6)
      expect(s[MATCH]).toBe(MATCH_START); expect(inBox(MATCH_START)).toBe(BOX_MATCHES); expect(boxesLeft(MATCH_START)).toBe(1)
    })
    and('以前的存檔（沒有蠟燭與火柴）讀進來，就是新店的量；存檔裡有的照存檔', () => {
      const old: Record<string, number> = { 'supply:tissue': 3, charcoal: 40 }
      const st = { ...startingSupplies(), ...old }
      expect(st[CANDLE]).toBe(CANDLE_START); expect(st[MATCH]).toBe(MATCH_START); expect(st['supply:tissue']).toBe(3)
      expect({ ...startingSupplies(), ...{ [CANDLE]: 1, [MATCH]: 7 } }[MATCH]).toBe(7)
    })
    and('它們是耗材：不會壞、不佔食材的空間', () => {
      expect(isSupply(CANDLE)).toBe(true); expect(isSupply(MATCH)).toBe(true); expect(capped(CANDLE)).toBe(false); expect(capped(MATCH)).toBe(false)
    })
  })
  scenario('火柴一根一根算：燈籠裡那盒用完，才開下一盒', ({ given, when, then, and }) => {
    given('燈籠裡那盒剩 1 根，另有 1 盒沒開', (w) => { w.n = BOX_MATCHES + 1 })
    then('那盒剩 1 根、沒開的 1 盒', (w) => { expect(inBox(w.n)).toBe(1); expect(boxesLeft(w.n)).toBe(1) })
    when('點一次燈，用掉一根', (w) => { w.n -= 1 })
    then('那盒用完了，換上新的一盒：滿的 30 根，沒開的剩 0 盒', (w) => { expect(inBox(w.n)).toBe(BOX_MATCHES); expect(boxesLeft(w.n)).toBe(0) })
    and('最後一根用掉，就一根都沒有', () => { expect(inBox(0)).toBe(0); expect(boxesLeft(0)).toBe(0); expect(inBox(-3)).toBe(0) })
  })
  scenario('一組一組訂：蠟燭一組 6 根，火柴一組 3 盒；兩組就是兩倍', ({ then, and }) => {
    then('一組蠟燭', () => { expect(candleOrder(1)).toEqual({ n: CANDLE_PACK.candles, cost: CANDLE_PACK.cost }); expect(CANDLE_PACK.candles).toBe(6) })
    and('一組火柴：3 盒、90 根', () => { expect(matchOrder(1)).toEqual({ n: 3 * BOX_MATCHES, cost: MATCH_PACK.cost }); expect(MATCH_PACK.boxes).toBe(3) })
    and('兩組', () => { expect(candleOrder(2)).toEqual({ n: 12, cost: 2 * CANDLE_PACK.cost }); expect(matchOrder(2).cost).toBe(2 * MATCH_PACK.cost) })
    and('訂了火柴，燈籠裡那盒剩幾根不變，多出整盒', () => { const n = 12 + matchOrder(1).n; expect(inBox(n)).toBe(12); expect(boxesLeft(n)).toBe(3) })
  })
  scenario('倉儲巡到時：備用蠟燭少了、或火柴只剩燈籠裡那一盒，就各叫一組', ({ then, and, but }) => {
    then('備用蠟燭不到 2 根：叫一組蠟燭', () => {
      expect(CANDLE_LOW).toBe(2)
      expect(lanternOrder({ [CANDLE]: 1, [MATCH]: 45 })).toEqual([{ id: CANDLE, ...candleOrder(1) }])
    })
    and('火柴沒有沒開的盒子了：叫一組火柴', () => { expect(lanternOrder({ [CANDLE]: 2, [MATCH]: BOX_MATCHES })).toEqual([{ id: MATCH, ...matchOrder(1) }]) })
    and('兩樣都少：兩樣都叫', () => { expect(lanternOrder({ [CANDLE]: 0, [MATCH]: 0 }).map((o) => o.id)).toEqual([CANDLE, MATCH]) })
    but('還夠：什麼都不叫', () => { expect(lanternOrder({ [CANDLE]: 2, [MATCH]: BOX_MATCHES + 1 })).toEqual([]) })
  })
  scenario('倉庫架子上照庫存擺：開著的一盒裡幾根，就站幾根；拿走一根少一根；整盒沒開的另外擺', ({ then, and }) => {
    then('新店 6 根：一盒開著、滿滿 6 根，沒有整盒', () => { expect(looseCandles(CANDLE_START)).toBe(6); expect(shutPacks(CANDLE_START)).toBe(0) })
    and('拿走一根：剩 5 根', () => expect(looseCandles(5)).toBe(5))
    and('再訂一組：6 根站著，一盒沒開', () => { expect(looseCandles(12)).toBe(6); expect(shutPacks(12)).toBe(1) })
    and('開著那盒用到剩 1 根，沒開的盒數不變；用完了才開下一盒', () => {
      expect([looseCandles(7), shutPacks(7)]).toEqual([1, 1])
      expect([looseCandles(6), shutPacks(6)]).toEqual([6, 0])
    })
    and('一根都沒有：盒子空的', () => { expect(looseCandles(0)).toBe(0); expect(shutPacks(0)).toBe(0) })
    and('盒裡的加上沒開的，永遠等於庫存', () => { for (let n = 0; n <= 40; n++) expect(looseCandles(n) + shutPacks(n) * CANDLE_PACK.candles).toBe(n) })
  })
  scenario('指到架子上的蠟燭與火柴，說明三種語言都有', ({ then }) => {
    then('有幾根、幾盒、沒有了', () => {
      expect(tipIn('石燈籠的蠟燭與火柴', 'en')).toBe("The stone lantern's candles and matches")
      expect(tipIn('備用蠟燭 6 根', 'ja')).toBe('予備のろうそく 6 本')
      expect(tipIn('沒開的火柴 1 盒', 'en')).toBe('1 unopened box of matches')
      expect(tipIn('沒有備用蠟燭了', 'ja')).toBe('予備のろうそくなし')
    })
  })
  scenario('名字三種語言都有，庫存的名字也認得它們', ({ then }) => {
    then('蠟燭與火柴', () => {
      expect(lanternSupplyName(CANDLE, 'zh')).toBe('蠟燭'); expect(lanternSupplyName(MATCH, 'en')).toBe('Matches')
      expect(supplyName(CANDLE, 'ja')).toBe('ろうそく'); expect(supplyName(MATCH, 'zh')).toBe('火柴')
    })
  })
})
