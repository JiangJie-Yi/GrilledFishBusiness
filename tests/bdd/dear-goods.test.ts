import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CHEF_TALK } from '@/data/chefTalk'
import { boardPrice, DISHES } from '@/data/menu'
import { yen } from '@/data/osaka'
import { findItem, HOUSE_DISHES, type Entry } from '@/data/recipes'
import { understand } from '@/game/kitchen/chefChat'
import { netFree } from '@/game/kitchen/netSpots'
import { autoOpeningOrder, averageOrder, buyAllCost, costOf, DEAR_COST, DEAR_HAND, dearGood, eachOrder, goodsOf, parOf, plainGoods, restockOrder, SIDE_PAR, stockBudget, topUpOrder, type Stock } from '@/game/money/economy'
import { consumablesStart } from '@/game/stock/consumables'
import { keepsFor, stalestOf } from '@/game/stock/freshness'

// (item 2024: a live lobster costs a night's wages: bought one at a time, by its own card or by the keeper while it's sold and there's the money for it, never along with the rest)
const grill = DISHES.find((d) => d.id === 'grilledfish')!
const DEAR = ['IseEbi', 'Kinki'], lobster = costOf(findItem(grill, 'IseEbi')!), kinki = costOf(findItem(grill, 'Kinki')!)
const entryOf = (id: string): Entry => ({ key: id, shop: 'grilledfish', name: id, ja: id, price: 100, parts: [{ id, dabs: ['salt'], name: id, ja: id }] })
const none = (buy: Stock) => DEAR.filter((id) => (buy[id] ?? 0) > 0)

feature('貴的食材一次買一尾，不會自己跟著買進來（第 2024 項）', () => {
  scenario('貴的只有伊勢龍蝦與喜知次；其他食材都便宜得多', ({ then, and }) => {
    then('一尾的成本：龍蝦約 ¥8,900，喜知次約 ¥6,000', () => {
      expect(goodsOf(grill).filter((g) => dearGood(g.id)).map((g) => g.id)).toEqual(DEAR)
      expect(Math.abs(lobster - yen(8900))).toBeLessThan(yen(100))
      expect(Math.abs(kinki - yen(6000))).toBeLessThan(yen(100))
    })
    and('第三貴的不到那條線的一半', () => { expect(Math.max(...plainGoods(grill).map((g) => costOf(g)))).toBeLessThan(DEAR_COST / 2) })
    and('常備量是一尾', () => { for (const id of DEAR) expect(parOf(id)).toBe(1) })
  })

  scenario('補滿、補到平均、各補 5：都不買這兩種，價錢也不算它們', ({ when, then }) => {
    when('倉庫是空的，三種都按', (w) => { w.all = [topUpOrder(grill, {}), averageOrder(grill, { Saury: 40 }), eachOrder(grill, 5)] })
    then('一尾都沒有買', (w) => {
      for (const o of w.all) expect(none(o.buy)).toEqual([])
      expect(buyAllCost(grill, 1)).toBeLessThan(buyAllCost({ ...grill, items: grill.items.filter((x) => !DEAR.includes(x.id)) }, 1) + 1)
    })
  })

  scenario('倉儲自動補：菜單上有、冰箱沒有、手上的錢有成本的十倍，才補一尾', ({ given, then, and, but }) => {
    const full: Stock = { ...SIDE_PAR, ...consumablesStart() }
    given('菜單上有伊勢龍蝦與喜知次', (w) => { w.menu = DEAR.map(entryOf); w.buys = (stock: Stock, savings: number) => none(restockOrder(grill, w.menu, { ...full, ...stock }, stockBudget(savings), 60).buy) })
    then('手上夠兩種的十倍：各補一尾', (w) => {
      expect(w.buys({}, DEAR_HAND * lobster + 1)).toEqual(DEAR)
      expect(restockOrder(grill, w.menu, full, 1e6, 60).buy.IseEbi).toBe(1)
    })
    and('只夠喜知次的十倍：只補喜知次', (w) => { expect(w.buys({}, DEAR_HAND * lobster - 1)).toEqual(['Kinki']) })
    and('都不夠：都不補；向供應商賒的額度不算自己的錢', (w) => { 
      for (const savings of [DEAR_HAND * kinki - 1, 5000, 0, -20_000]) expect(w.buys({}, savings), `${savings}`).toEqual([])
    })
    and('只問開店最少要花多少的時候（錢沒有上限），不算這兩種', (w) => { expect(none(autoOpeningOrder(grill, w.menu, full, Infinity).buy)).toEqual([]) })
    but('冰箱還有一尾就不補；菜單上沒有的從來不補', (w) => {
      expect(w.buys({ IseEbi: 1, Kinki: 1 }, 1e6)).toEqual([])
      expect(none(restockOrder(grill, [entryOf('Saury')], full, 1e6, 60).buy)).toEqual([])
    })
    and('新店還沒有菜單、自動開店前先買一點食材：不買這兩種', () => { expect(none(autoOpeningOrder(grill, [], {}, 1e9, false).buy)).toEqual([]) })
  })

  scenario('放得住多久：喜知次兩天不到，活龍蝦多一天', ({ then, and }) => {
    then('喜知次跟其他冷藏的魚一樣，龍蝦是它的一倍半', () => {
      expect(keepsFor('Kinki')).toBe(keepsFor('Yakitori'))
      expect(keepsFor('Kinki') / 24).toBeLessThan(2)
      expect((keepsFor('IseEbi') - keepsFor('Kinki')) / 24).toBeGreaterThan(0.9)
    })
    and('用兩種食材做的菜，看比較不新鮮的那一種', () => {
      expect(stalestOf(['ShrimpSkewer', 'PorkBelly'], (id) => ({ ShrimpSkewer: 80, PorkBelly: 45 })[id])).toBe(45)
      expect(stalestOf(['Iwashi'], () => undefined)).toBe(100)
    })
  })
})

feature('龍蝦上烤網：要整張網空著（第 2024 項）', () => {
  scenario('網子有三個位子，正中央那一個給一整張網的龍蝦', ({ then, and }) => {
    then('一般的一尾放旁邊的位子，一個接一個，滿了就等', () => {
      expect(netFree(new Set(), 4, false)).toBe(0)
      expect(netFree(new Set([0]), 4, false)).toBe(1)
      expect(netFree(new Set([0, 1, 2]), 4, false)).toBe(-1)
    })
    and('龍蝦放正中央，網上還有別的就等它下來', () => { expect(netFree(new Set(), 4, true)).toBe(3); expect(netFree(new Set([1]), 4, true)).toBe(-1) })
    and('龍蝦在網上，別的也不放上去', () => { expect(netFree(new Set([3]), 4, false)).toBe(-1); expect(netFree(new Set([3]), 4, true)).toBe(-1) })
  })
})

feature('新的菜怎麼跟二廚說（第 2024 項）', () => {
  scenario('打菜名、打俗名、按「試做新菜」都聽得懂', ({ then, and }) => {
    then('菜名與大家會講的叫法', () => {
      for (const [say, id] of [['做大肥沙丁魚', 'ToroIwashi'], ['烤一隻龍蝦', 'IseEbi'], ['來個喜知次', 'Kinki'], ['香魚踊串', 'OdoriAyu'], ['蝦捲串做一份', 'EbiMaki'], ['大とろいわしお願い', 'ToroIwashi'], ['make the lobster', 'IseEbi']]) {
        expect(understand(say, grill), say).toMatchObject({ kind: 'make', id })
      }
    })
    and('沙丁魚、香魚還是原本那一道', () => { expect(understand('烤沙丁魚', grill)).toMatchObject({ kind: 'make', id: 'Iwashi' }); expect(understand('鹽烤香魚', grill)).toMatchObject({ kind: 'make', id: 'ExtraFish' }) })
    and('按鈕上的字就是一句聽得懂的話，三種語言都是', () => { for (const l of ['zh', 'ja', 'en'] as const) expect(understand(CHEF_TALK[l].newChip, grill), l).toEqual({ kind: 'fresh' }) })
    and('五道都在裡面', () => { expect([...HOUSE_DISHES].sort()).toEqual(['EbiMaki', 'IseEbi', 'Kinki', 'OdoriAyu', 'ToroIwashi']) })
  })
  scenario('一萬以上的價錢，木牌上寫得出來', ({ then }) => {
    then('中文寫萬，日文寫万，數字的照寫', () => {
      expect(boardPrice(yen(19800), true, 'JPY')).toBe('一萬九千八百')
      expect(boardPrice(yen(14300), 'ja', 'JPY')).toBe('一万四千三百')
      expect(boardPrice(yen(19800), false, 'JPY')).toMatch(/19,?800/)
    })
  })
})
