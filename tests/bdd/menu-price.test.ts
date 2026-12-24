import { expect } from 'vitest'
import { SIDE_IDS } from '@/data/kitchenDishes'
import { yen } from '@/data/osaka'
import { mendSides, menuChanged, priceAsk, type PriceAsk } from '@/game/kitchen/menuEdit'
import { capSides } from '@/game/kitchen/sideDish'
import { feature, scenario } from './bdd'

type E = { key: string; price: number; parts: { id: string }[] }
const SIDE = [...SIDE_IDS][0]
const dish = (key: string, price: number, id = key): E => ({ key, price: yen(price), parts: [{ id }] })
/** two mains and a small plate */
const MENU = (): E[] => [dish('buri', 780), dish('salmon', 880), dish('side', 380, SIDE)]

feature('改菜單：打烊後才能改，價錢打好按確認才算', () => {
  scenario<{ menu: E[]; now: E[] }>('營業中不能上架、下架、改價', ({ given, when, then, and }) => {
    given('一份菜單', (w) => { w.menu = MENU() })
    when('營業中按了下架', (w) => { w.now = menuChanged(w.menu, true, (m) => m.slice(1)) })
    then('菜單一樣都沒變', (w) => { expect(w.now).toBe(w.menu) })
    when('打烊後再按', (w) => { w.now = menuChanged(w.menu, false, (m) => m.slice(1)) })
    then('那道菜拿下來了', (w) => { expect(w.now.map((e) => e.key)).toEqual(['salmon', 'side']) })
    and('改價也一樣，打烊後才會變', (w) => {
      const up = (m: E[]) => m.map((e) => (e.key === 'buri' ? { ...e, price: yen(4000) } : e))
      expect(menuChanged(w.menu, true, up)[0].price).toBe(yen(780))
      expect(menuChanged(w.menu, false, up)[0].price).toBe(yen(4000))
    })
  })

  scenario<{ menu: E[]; ask: PriceAsk | null }>('把 780 改成 4000', ({ given, when, then, and }) => {
    given('主菜 780、880，小菜 380', (w) => { w.menu = MENU() })
    when('打了 4000，還沒按確認', (w) => { w.ask = priceAsk(w.menu, 'buri', yen(4000), yen(300)) })
    then('確認後就是 4000，沒有要提醒的', (w) => { expect(w.ask).toEqual({ price: yen(4000), say: null, n: 0 }) })
    and('打到一半的「4」只是欄位裡的字：小菜的價錢都還在', (w) => { expect(w.menu[2].price).toBe(yen(380)); expect(capSides(w.menu)).toBe(w.menu) })
    and('欄位清空、打 0、跟原價一樣，都沒有東西要確認', (w) => {
      for (const v of [null, 0, NaN, yen(780)]) expect(priceAsk(w.menu, 'buri', v, yen(300))).toBeNull()
    })
  })

  scenario<{ menu: E[] }>('改之前先說會怎樣', ({ given, then, and }) => {
    given('主菜 780、880，小菜 380', (w) => { w.menu = MENU() })
    then('小菜打 900：最多跟最便宜的主菜一樣', (w) => { expect(priceAsk(w.menu, 'side', yen(900), yen(80))).toMatchObject({ price: yen(780), say: 'cap' }) })
    and('主菜打 300：比小菜便宜，那一樣小菜會一起降', (w) => { expect(priceAsk(w.menu, 'buri', yen(300), yen(200))).toMatchObject({ price: yen(300), say: 'sides', n: 1 }) })
    and('主菜打 500、成本 600：賣一份虧一份', (w) => { expect(priceAsk(w.menu, 'buri', yen(500), yen(600))).toMatchObject({ price: yen(500), say: 'loss' }) })
  })

  scenario<{ menu: E[]; now: E[] }>('以前打字時被壓到 10 元的小菜', ({ given, when, then, and }) => {
    given('存檔裡主菜 4000，小菜被壓到 10', (w) => { w.menu = [dish('buri', 4000), dish('salmon', 880), dish('side', 10, SIDE)] })
    when('再打開遊戲', (w) => { w.now = mendSides(w.menu, () => yen(380)) })
    then('小菜回到平常的 380', (w) => { expect(w.now[2].price).toBe(yen(380)) })
    and('主菜還是店主改的 4000', (w) => { expect(w.now[0].price).toBe(yen(4000)) })
    and('價錢正常的菜單完全不動', () => { const m = MENU(); expect(mendSides(m, () => yen(380))).toBe(m) })
  })
})
