import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { yen } from '@/data/osaka'
import { DISHES } from '@/data/menu'
import { findItem, partName, recipeKey, MENU_MAKE, MENU_MAX, MENU_MIN, type Entry, type Seasoning } from '@/data/recipes'
import { KITCHEN_DISHES, SIDE_IDS, bySection, sectionOf } from '@/data/kitchenDishes'
import { entryCost, menuPrice, costOf } from '@/game/money/economy'
import { seasonId } from '@/game/stock/supplies'
import { calmSideOf } from '@/game/guests/calmSide'
import { capSides, isMain, isSide, sideCap } from '@/game/kitchen/sideDish'
import { menuKindOf } from '@/game/kitchen/menuMix'
import { stationOf } from '@/game/kitchen/station'
import { understand } from '@/game/kitchen/chefChat'
import { storageOf } from '@/data/storage'
import { CHEF_TALK } from '@/data/chefTalk'

const d = DISHES[0]
/** a dish put on tonight's menu as the game puts one there (app/domains/chef) */
const dish = (id: string, dabs: Seasoning[] = []): Entry => {
  const item = findItem(d, id)!, kind = d.roast ? 'grill' : 'plain', short = d.roast?.names[id] ?? item.name
  const part = { id, dabs, name: partName(item, short, id, dabs, 'zh', kind), ja: partName(item, short, id, dabs, 'ja', kind) }
  return { key: recipeKey(id, dabs), shop: d.id, name: part.name, ja: part.ja, price: menuPrice(d, part), parts: [part] }
}
const SALT = seasonId('salt')
const SIDES = ['Edamame', 'Hiyayakko', 'Tsukemono']

feature('菜單上的小菜（第 1673 項，店主：「菜單新增毛豆之類的小菜，給客人道歉時可用，就不用主菜了」）', () => {
  scenario('毛豆、冷豆腐、漬物是菜單上自己一類的小菜，在砧板上裝盤', ({ then, and }) => {
    then('三樣都在小菜那一類，排在烤物後面、炸物前面', () => {
      for (const id of SIDES) { expect(sectionOf(id), id).toBe('side'); expect(SIDE_IDS.has(id)).toBe(true) }
      expect(bySection(['Fries', 'Edamame', 'Saury', 'Tsukemono'])).toEqual(['Saury', 'Edamame', 'Tsukemono', 'Fries'])
    })
    and('客人點得到：每一樣都在店的品項裡，有中日英的名字', () => {
      for (const id of SIDES) {
        const it = findItem(d, id)
        expect(it, id).toBeTruthy()
        expect(it!.name && it!.ja && it!.en, id).toBeTruthy()
      }
      expect(findItem(d, 'Edamame')!.name).toBe('毛豆')
    })
    and('在砧板上裝盤，幾秒就好', () => {
      for (const k of KITCHEN_DISHES.filter((x) => SIDE_IDS.has(x.id))) { expect(stationOf(k.id)).toBe('board'); expect(k.cookS).toBeLessThanOrEqual(8) }
    })
    and('算在「飯物・小菜」那一類（開店時四類平均）', () => { for (const id of SIDES) expect(menuKindOf(id)).toBe('kitchen') })
    and('進貨有成本、照真的店存放：毛豆冷凍、豆腐與漬物冷藏', () => {
      for (const id of SIDES) expect(costOf(findItem(d, id)!), id).toBeGreaterThan(0)
      expect([storageOf('Edamame'), storageOf('Hiyayakko'), storageOf('Tsukemono')]).toEqual(['frozen', 'chilled', 'chilled'])
    })
  })

  scenario('任何一樣小菜的標價都不比最便宜的主菜貴（店主：「標價要注意不要有小菜價格大於主菜」）', ({ then, and }) => {
    then('定價表上：每一樣小菜都不比店裡最便宜的主菜貴', () => {
      const mains = d.items.filter((it) => !SIDE_IDS.has(it.id) && isMain(dish(it.id)))
      const cheapest = Math.min(...mains.map((it) => menuPrice(d, { id: it.id, dabs: [], name: '', ja: '' })))
      for (const id of SIDES) expect(dish(id).price, id).toBeLessThanOrEqual(cheapest)
    })
    and('主菜被改成比小菜便宜：小菜跟著降到不比它貴（10 日圓一跳，往下取；第 1738 項以前是 5 元）', () => {
      const menu = [dish('Saury', ['salt']), { ...dish('Shishito', ['salt']), price: 32 }, dish('Edamame'), dish('Hiyayakko'), dish('Tsukemono')]
      expect(sideCap(menu)).toBe(32)
      const out = capSides(menu)
      for (const e of out.filter(isSide)) expect(e.price, e.key).toBe(yen(150))
      expect(out[0].price).toBe(menu[0].price)
      expect(out[1].price).toBe(32)
    })
    and('把小菜的價錢改得比主菜貴：拉回最便宜的主菜的價錢', () => {
      const menu = [dish('Shishito', ['salt']), { ...dish('Edamame'), price: 200 }]
      expect(capSides(menu)[1].price).toBe(menu[0].price)
    })
    and('白飯、味噌湯、湯、飲料不算主菜（白飯比小菜便宜也不影響）', () => {
      const rice = { key: 'Rice', shop: d.id, name: '白飯', ja: 'ご飯', price: 20, parts: [{ id: 'Rice', dabs: [], name: '白飯', ja: 'ご飯' }] } as Entry
      const menu = [rice, dish('MisoSoup'), dish('EggDropSoup'), dish('Sake'), dish('Saury'), dish('Edamame')]
      for (const e of menu.slice(0, 4)) expect(isMain(e), e.key).toBe(false)
      expect(sideCap(menu)).toBe(dish('Saury').price)
      expect(capSides(menu)).toBe(menu)
    })
    and('菜單上沒有主菜：小菜照原價', () => {
      const menu = [dish('Edamame'), dish('Tsukemono')]
      expect(capSides(menu)).toBe(menu)
    })
  })

  scenario('客人等太久，老闆道歉送的是小菜，不送主菜', ({ given, when, then, and }) => {
    given('今晚菜單有鹽烤獅子唐、烤紅蘿蔔、毛豆、冷豆腐，庫存都有', (w) => {
      w.menu = [dish('Shishito', ['salt']), dish('Carrot'), dish('Edamame'), dish('Hiyayakko')]
      w.stock = { Shishito: 5, Carrot: 5, Edamame: 5, Hiyayakko: 5, [SALT]: 5 }
    })
    when('老闆送小菜安撫一位等太久的大人', (w) => { w.side = calmSideOf(w.menu, w.stock) })
    then('送的是小菜', (w) => { expect(isSide(w.side.entry)).toBe(true) })
    and('是小菜裡成本最低的那一樣', (w) => {
      for (const e of w.menu.filter(isSide)) expect(entryCost(e)).toBeGreaterThanOrEqual(w.side.cost)
    })
    and('毛豆賣完了：送冷豆腐（還是小菜）', (w) => {
      expect(calmSideOf(w.menu, { ...w.stock, Edamame: 0 })?.entry.key).toBe('Hiyayakko')
    })
    and('小菜都賣完了：才送菜單上別的菜', (w) => {
      expect(calmSideOf(w.menu, { ...w.stock, Edamame: 0, Hiyayakko: 0 })?.entry.key).toBe('Carrot')
    })
  })
})

feature('菜單一次生成 40 樣（第 1673 項，店主：「菜單自動生成從原本的20改成一次就生成40樣」）', () => {
  scenario('一鍵生成與自動經營一次排滿整份菜單', ({ then, and }) => {
    then('一次生成的數量是 40，就是菜單的上限，比開店要的 20 多', () => {
      expect(MENU_MAKE).toBe(40)
      expect(MENU_MAKE).toBe(MENU_MAX)
      expect(MENU_MAKE).toBeGreaterThan(MENU_MIN.grilledfish)
    })
    and('二廚的快捷鈕寫 40，三種語言都聽成排 40 道', () => {
      for (const lang of ['zh', 'ja', 'en'] as const) {
        const chip = CHEF_TALK[lang].chips[0]
        expect(chip, lang).toMatch(/40/)
        expect(understand(chip, d), lang).toEqual({ kind: 'menu', n: 40 })
      }
    })
    and('只說「幫我排個菜單」沒說幾道：也是排 40 道', () => {
      expect(understand('幫我排個菜單', d)).toEqual({ kind: 'menu', n: MENU_MAKE })
    })
  })
})
