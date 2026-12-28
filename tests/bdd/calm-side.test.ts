import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { yen } from '@/data/osaka'
import { DISHES } from '@/data/menu'
import { findItem, partName, recipeKey, type Entry, type Seasoning } from '@/data/recipes'
import { entryCost, menuPrice, takeNeed, needOf } from '@/game/money/economy'
import { NORI, seasonId } from '@/game/stock/supplies'
import { calmSideOf, lessOwed, sideFit, treatSide, whyNoSide } from '@/game/guests/calmSide'
import { CASE_SIZE, hasUnitCost, unitCost } from '@/game/stock/drinkStock'
import { DRINKS, KID_DRINKS } from '@/shops/grill/bar'

const d = DISHES[0]
/** a dish put on tonight's menu as the game puts one there (app/domains/chef): its names in Chinese and Japanese, its menu price */
const dish = (id: string, dabs: Seasoning[] = []): Entry => {
  const item = findItem(d, id)!, kind = d.roast ? 'grill' : 'plain', short = d.roast?.names[id] ?? item.name
  const part = { id, dabs, name: partName(item, short, id, dabs, 'zh', kind), ja: partName(item, short, id, dabs, 'ja', kind) }
  return { key: recipeKey(id, dabs), shop: d.id, name: part.name, ja: part.ja, price: menuPrice(d, part), parts: [part] }
}
const SALT = seasonId('salt'), SOY = seasonId('soy')

feature('送小菜照今晚菜單上的菜算（第 1582 項，店主：「送小菜跟飲料的價格是怎算的? 應該對照現有菜色與冷凍櫃飲品」）', () => {
  scenario('送的是今晚菜單上、有庫存、成本最低的那一道，記的是那道菜的成本', ({ given, when, then, and }) => {
    given('今晚菜單有鹽烤秋刀魚、鹽烤獅子唐、醬油烤飯糰、烤紅蘿蔔，每道都有庫存', (w) => {
      w.menu = [dish('Saury', ['salt']), dish('Shishito', ['salt']), dish('Onigiri', ['soy']), dish('Carrot')]
      w.stock = { Saury: 5, Shishito: 5, Onigiri: 60, Carrot: 5, [NORI]: 10, [SALT]: 10, [SOY]: 10 }
    })
    when('老闆送小菜安撫一位等太久的大人', (w) => { w.side = calmSideOf(w.menu, w.stock) })
    then('送的是成本最低的烤紅蘿蔔', (w) => { expect(w.side.entry.key).toBe('Carrot') })
    and('菜單上的其他道成本都比它高', (w) => { for (const e of w.menu) expect(entryCost(e)).toBeGreaterThanOrEqual(w.side.cost) })
    and('記的成本跟客人點一份烤紅蘿蔔時記的一樣，不是固定的 NT$30', (w) => {
      expect(w.side.cost).toBe(entryCost(w.menu[3]))
      expect(w.side.cost).not.toBe(30)
    })
    and('按鈕寫的菜單價就是菜單上的價錢', (w) => { expect(w.side.price).toBe(w.menu[3].price) })
    and('名字照菜單：中文、日文、英文', (w) => {
      expect(w.side.names).toEqual({ zh: w.menu[3].name, ja: w.menu[3].ja, en: 'Grilled Carrot' })
      expect(w.side.names.zh).toBe('烤紅蘿蔔')
    })
  })

  scenario('送一份就扣一份庫存，跟客人點一份一樣（調味料、飯糰的海苔也算）', ({ given, when, then, and }) => {
    given('今晚菜單只有醬油烤飯糰，白飯 60 份、海苔 10 片、醬油 10 份', (w) => {
      w.menu = [dish('Onigiri', ['soy'])]
      w.stock = { Onigiri: 60, [NORI]: 10, [SOY]: 10 }
    })
    when('送小菜', (w) => { w.side = calmSideOf(w.menu, w.stock) })
    then('生米少 50 g（第 2021 項：照重量扣，0.6 份）、海苔與醬油各少一份', (w) => { expect(w.side.take).toEqual({ Onigiri: -0.6, [NORI]: -1, [SOY]: -1 }) })
    and('跟客人點一份醬油烤飯糰扣的一樣', (w) => {
      const after = takeNeed(w.stock, needOf(w.menu[0]))!
      for (const [k, q] of Object.entries(w.side.take as Record<string, number>)) expect((w.stock[k] ?? 0) + q).toBe(after[k])
    })
  })

  scenario('最便宜的那道沒庫存了（或調味料用完了），就送下一道便宜的', ({ given, then, and }) => {
    given('今晚菜單有烤紅蘿蔔、鹽烤獅子唐、醬油烤飯糰', (w) => { w.menu = [dish('Carrot'), dish('Shishito', ['salt']), dish('Onigiri', ['soy'])] })
    then('紅蘿蔔賣完了：送鹽烤獅子唐', (w) => {
      expect(calmSideOf(w.menu, { Carrot: 0, Shishito: 3, Onigiri: 60, [NORI]: 5, [SALT]: 5, [SOY]: 5 })?.entry.key).toBe(dish('Shishito', ['salt']).key)
    })
    and('紅蘿蔔賣完、鹽也用完了：鹽烤獅子唐做不出來，送醬油烤飯糰', (w) => {
      expect(calmSideOf(w.menu, { Carrot: 0, Shishito: 3, Onigiri: 60, [NORI]: 5, [SALT]: 0, [SOY]: 5 })?.entry.key).toBe(dish('Onigiri', ['soy']).key)
    })
  })

  scenario('兩道一樣便宜：送剩比較多份的那道（不把最後一份送掉）', ({ given, then }) => {
    given('烤紅蘿蔔和烤小黃瓜成本一樣；紅蘿蔔剩 1 份，小黃瓜剩 4 份', (w) => {
      w.menu = [dish('Carrot'), dish('Cucumber')]
      expect(entryCost(w.menu[0])).toBe(entryCost(w.menu[1]))
      w.stock = { Carrot: 1, Cucumber: 4 }
    })
    then('送烤小黃瓜', (w) => { expect(calmSideOf(w.menu, w.stock)?.entry.key).toBe('Cucumber') })
  })

  scenario('不送套餐、兩道一起的組合、湯和飲料', ({ given, then, and }) => {
    given('今晚菜單只有香魚套餐、秋刀魚配獅子唐、味噌湯、蛋花湯、清酒，庫存都有', (w) => {
      const ayu = { key: 'ayu', shop: d.id, name: '鹽烤香魚套餐', ja: '鮎定食', price: 420, parts: [{ id: 'ayu', dabs: [], name: '鹽烤香魚套餐', ja: '鮎定食' }] } as Entry
      const pair = { key: 'Saury&Shishito', shop: d.id, name: '秋刀魚與獅子唐', ja: '秋刀魚と獅子唐', price: 260,
        parts: [{ id: 'Saury', dabs: [], name: '烤秋刀魚', ja: '焼き秋刀魚' }, { id: 'Shishito', dabs: [], name: '烤獅子唐', ja: '焼きししとう' }] } as Entry
      w.menu = [ayu, pair, dish('MisoSoup'), dish('EggDropSoup'), dish('Sake')]
      w.stock = { ExtraFish: 9, Onigiri: 60, Shishito: 9, KingOyster: 9, Potato: 9, MisoSoup: 9, Saury: 9, Sake: 9, 'supply:egg': 9, [NORI]: 9 }
    })
    then('一道都不能送', (w) => { expect(calmSideOf(w.menu, w.stock)).toBeNull() })
    and('每一道都不算小菜', (w) => { for (const e of w.menu) expect(sideFit(e), e.key).toBe(false) })
  })

  scenario('今晚菜單上的菜都沒有庫存：不能送（按鈕變灰）', ({ given, then }) => {
    given('今晚菜單有烤紅蘿蔔、鹽烤獅子唐，兩樣都賣完了', (w) => { w.menu = [dish('Carrot'), dish('Shishito', ['salt'])]; w.stock = { [SALT]: 5 } })
    then('挑不出來', (w) => { expect(calmSideOf(w.menu, w.stock)).toBeNull() })
  })

  scenario('還沒有菜單：不能送', ({ then }) => {
    then('挑不出來', () => { expect(calmSideOf([], { Carrot: 5 })).toBeNull() })
  })
})

feature('給小孩的飲料照冰箱裡那瓶的進貨價（第 1582 項）', () => {
  scenario('冰箱裡的每一種飲料都有登記的進貨價（不用預設的 NT$20）', ({ then, and }) => {
    then('每一種都登記了', () => { for (const x of DRINKS) expect(hasUnitCost(x.id), x.id).toBe(true) })
    and('每一種都有一箱幾瓶（一箱的價錢照它算）', () => { for (const x of DRINKS) expect(CASE_SIZE[x.id], x.id).toBeGreaterThan(0) })
  })

  scenario('進貨價大約是售價的四成，跟同類的飲料一樣', ({ then, and }) => {
    then('每一種都在售價的 35% 到 45% 之間', () => {
      for (const x of DRINKS) { const r = unitCost(x.id) / x.price; expect(r, x.id).toBeGreaterThanOrEqual(0.35); expect(r, x.id).toBeLessThanOrEqual(0.45) }
    })
    // (item 1738: the wholesaler's prices in Osaka, in yen)
    and('小孩喝的飲料：彈珠汽水 ¥120、養樂多 ¥40、可樂 ¥95，各是自己的進貨價', () => {
      expect(KID_DRINKS.every((id) => hasUnitCost(id))).toBe(true)
      expect([unitCost('ramune'), unitCost('yakult'), unitCost('cola')]).toEqual([yen(120), yen(40), yen(95)])
    })
  })
})

feature('送的小菜是現做的（第 2023 項，店主：「如果送小菜會真的有人料理有人端去送。」）', () => {
  const of = (stock: Record<string, number>) => (m: readonly Entry[], fit?: (e: Entry) => boolean) => calmSideOf(m, stock, undefined, fit)
  const made = (menu: Entry[], stock: Record<string, number>, not: string[] = [], hot = true) => treatSide(menu, not, of(stock), hot)?.entry.key ?? null
  scenario('不送要上炭火的，也盡量不送他自己點過的', ({ given, then, and, but }) => {
    given('今晚菜單有冷豆腐、毛豆、炸薯條、烤紅蘿蔔，每道都有庫存', (w) => {
      w.menu = [dish('Hiyayakko'), dish('Edamame'), dish('Fries'), dish('Carrot')]
      w.stock = { Hiyayakko: 5, Edamame: 5, Fries: 5, Potato: 9, Carrot: 5 }
    })
    then('送的是小菜', (w) => { expect(['Hiyayakko', 'Edamame']).toContain(made(w.menu, w.stock)) })
    and('他自己點了那一道：換另一道小菜', (w) => {
      const first = made(w.menu, w.stock)!, other = made(w.menu, w.stock, [first])
      expect(other).not.toBe(first)
      expect(['Hiyayakko', 'Edamame']).toContain(other)
    })
    and('只剩他點的那一道：還是送', (w) => { expect(made([w.menu[0]], w.stock, ['Hiyayakko'])).toBe('Hiyayakko') })
    but('只剩烤的：不送（要排隊等炭火，端來時他早就吃到點的了）', (w) => { expect(made([w.menu[3]], w.stock)).toBeNull() })
  })

  scenario('菜單上沒有現做的小菜：有味噌湯就送味噌湯，真的都沒有才不能送', ({ given, then, and, but }) => {
    given('今晚菜單只有鹽烤秋刀魚、白飯、味噌湯', (w) => { w.menu = [dish('Saury', ['salt']), dish('MisoSoup')]; w.stock = { Saury: 5, MisoSoup: 9, [SALT]: 9 } })
    then('送味噌湯', (w) => { expect(made(w.menu, w.stock)).toBe('MisoSoup') })
    but('他自己點了味噌湯：不送第二碗', (w) => { expect(made(w.menu, w.stock, ['MisoSoup'])).toBeNull() })
    and('湯還沒煮好：先不能送，按鈕說的是湯還沒好，不是缺貨', (w) => { expect(made(w.menu, w.stock, [], false)).toBeNull(); expect(whyNoSide(w.menu, of(w.stock), false)).toBe('pot') })
    and('味噌湯料用完了：缺貨', (w) => { w.stock.MisoSoup = 0; expect(made(w.menu, w.stock)).toBeNull(); expect(whyNoSide(w.menu, of(w.stock), true)).toBe('stock') })
    but('菜單上連湯都沒有：是菜單上沒有小菜，不是缺貨（進了貨也沒用）', (w) => { expect(made([w.menu[0]], w.stock)).toBeNull(); expect(whyNoSide([w.menu[0]], of(w.stock), true)).toBe('menu') })
    and('有冷豆腐又有味噌湯：還是送冷豆腐', () => { expect(made([dish('MisoSoup'), dish('Hiyayakko')], { MisoSoup: 9, Hiyayakko: 1 })).toBe('Hiyayakko') })
    and('冷豆腐賣完了，才換味噌湯', () => { expect(made([dish('MisoSoup'), dish('Hiyayakko')], { MisoSoup: 9, Hiyayakko: 0 })).toBe('MisoSoup') })
  })

  scenario('答應了還沒動手的先算進去，不會答應兩個人同一份', ({ given, then, and }) => {
    given('冷豆腐只剩一份，已經答應給 7 號', (w) => { w.menu = [dish('Hiyayakko'), dish('Edamame')]; w.stock = { Hiyayakko: 1, Edamame: 4 }; w.owed = ['Hiyayakko'] })
    then('再答應 9 號的是毛豆', (w) => { expect(made(w.menu, lessOwed(w.stock, w.menu, w.owed))).toBe('Edamame') })
    and('沒動到真的庫存', (w) => { expect(w.stock).toEqual({ Hiyayakko: 1, Edamame: 4 }) })
  })
})
