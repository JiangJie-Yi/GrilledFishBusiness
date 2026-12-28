import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { currencyNow, fineFigure, money, moneyFigure, moneyFine, setCurrency, type Currency } from '@/data/currency'
import { YEN, yen } from '@/data/osaka'
import { boardPrice, DISHES } from '@/data/menu'
import { KITCHEN_DISHES, SIDE_IDS } from '@/data/kitchenDishes'
import { cashInHand, costOf, menuPrice } from '@/game/money/economy'
import { dayPrice } from '@/game/money/market'
import { CURRENCY_KEY } from '@/ui/kit/currency'

// (item 1738, the owner's 「原物料及價位需要按照大阪那邊的價位，然後貨幣單位可以選，有NTD、JPD、USD」)
const grill = DISHES[0]
const inYen = (ntd: number) => Math.round(ntd / YEN)
const withCurrency = <T>(c: Currency, f: () => T): T => {
  const was = currencyNow()
  setCurrency(c)
  try { return f() } finally { setCurrency(was) }
}

feature('貨幣可以選：新台幣、日圓、美元（第 1738 項）', () => {
  scenario('三種貨幣各照自己的寫法：新台幣、日圓到元，美元到分', ({ then, and }) => {
    then('同一筆 NT$1,234：NT$1,234、¥5,876、US$37.39', () => {
      expect(money(1234, 'NTD')).toBe('NT$1,234')
      expect(money(1234, 'JPY')).toBe('¥5,876')
      expect(money(1234, 'USD')).toBe('US$37.39')
    })
    and('負的寫在符號前面；只要數字時沒有符號', () => {
      expect(money(-50000, 'NTD')).toBe('-NT$50,000')
      expect(money(-50000, 'JPY')).toBe('-¥238,095')
      expect(moneyFigure(330, 'USD')).toBe('10.00')
    })
    and('水電這種小數目：新台幣到角、日圓到元、美元到分', () => {
      expect(moneyFine(3.44, 'NTD')).toBe('NT$3.4')
      expect(moneyFine(3.44, 'JPY')).toBe('¥16')
      expect(moneyFine(3.44, 'USD')).toBe('US$0.10')
    })
    and('帳本的明細一行一個數字、不寫符號，也照選的貨幣（第 1987 項）', () => {
      expect([moneyFigure(100000, 'NTD'), moneyFigure(100000, 'JPY'), moneyFigure(100000, 'USD')]).toEqual(['100,000', '476,190', '3,030.30'])
      expect([fineFigure(1234.56, 'NTD'), fineFigure(1234.56, 'JPY'), fineFigure(1234.56, 'USD')]).toEqual(['1,234.6', '5,879', '37.41'])
    })
    and('菜單板的價錢：日圓與新台幣寫成國字，美元寫數字', () => {
      expect(boardPrice(yen(1280), true, 'JPY')).toBe('一千二百八十')
      expect(boardPrice(yen(780), true, 'NTD')).toBe('一百六十四')
      expect(boardPrice(yen(780), false, 'USD')).toBe('4.96')
    })
  })

  scenario('換貨幣只換畫面上的寫法，帳上的數字一個都不變', ({ when, then }) => {
    const books = { revenue: 12345.6, bought: 2345, fuel: 120, wage: 3000, rent: 1680 }
    const read = () => ({
      cost: grill.items.map((it) => costOf(it)),
      menu: grill.items.map((it) => menuPrice(grill, { id: it.id, dabs: ['salt'], name: '', ja: '' })),
      day: grill.items.map((it) => dayPrice(it, 12)),
      cash: cashInHand(books),
    })
    when('照新台幣、日圓、美元各讀一次', (w) => { w.all = (['NTD', 'JPY', 'USD'] as const).map((c) => withCurrency(c, read)) })
    then('三次一模一樣', (w) => {
      const [a, b, c] = w.all as ReturnType<typeof read>[]
      expect(b).toEqual(a)
      expect(c).toEqual(a)
    })
  })

  scenario('選的貨幣記在自己的鍵，不是存檔的一部分', ({ then }) => {
    then('鍵是 jgs-currency-1', () => { expect(CURRENCY_KEY).toBe('jgs-currency-1') })
  })
})

feature('原物料及價位照大阪的價位（第 1738 項）', () => {
  scenario('菜單的價錢是大阪天滿居酒屋的價錢：都是 10 日圓的倍數', ({ then, and }) => {
    then('每一樣的價錢換成日圓都是整十（大肥沙丁魚照店主圖上的 ¥1,628）', () => {
      for (const it of [...grill.items, ...grill.bases, ...KITCHEN_DISHES]) {
        if (!it.price || it.id === 'ToroIwashi') continue
        expect(Math.abs(it.price / YEN - inYen(it.price)), it.id).toBeLessThan(1e-6)
        expect(inYen(it.price) % 10, it.id).toBe(0)
      }
    })
    and('烤魚一尾 ¥530～¥2,800，串燒與蔬菜一串 ¥180～¥550，套餐 ¥1,380～¥1,580', () => {
      const fish = ['ExtraFish', 'Saury', 'Mackerel', 'Aji', 'Iwashi', 'Shishamo', 'Salmon', 'Hokke', 'Buri', 'Gindara', 'Nodoguro']
      const skewers = ['Yakitori', 'PorkBelly', 'Shishito', 'KingOyster', 'Asparagus', 'Okra', 'Onion', 'Negi', 'Carrot', 'Gobo', 'Daikon', 'Tomato',
        'Cucumber', 'Eggplant', 'Piman', 'Paprika', 'ShrimpSkewer', 'Scallop']
      const at = (id: string) => inYen(grill.items.find((x) => x.id === id)!.price)
      for (const id of fish) { expect(at(id), id).toBeGreaterThanOrEqual(530); expect(at(id), id).toBeLessThanOrEqual(2800) }
      for (const id of skewers) { expect(at(id), id).toBeGreaterThanOrEqual(180); expect(at(id), id).toBeLessThanOrEqual(550) }
      expect(at('Saury')).toBe(780)
      for (const b of grill.bases) { expect(inYen(b.price), b.id).toBeGreaterThanOrEqual(1380); expect(inYen(b.price), b.id).toBeLessThanOrEqual(1580) }
    })
    and('店主圖上的五道照圖上的價錢（第 2024 項），菜單上看到的也是；原本的沙丁魚、香魚沒動', () => {
      const at = (id: string) => inYen(grill.items.find((x) => x.id === id)!.price), seen = (id: string) => inYen(menuPrice(grill, { id, dabs: ['salt'], name: '', ja: '' }))
      for (const [id, y] of Object.entries({ IseEbi: 19800, Kinki: 14300, OdoriAyu: 2200, ToroIwashi: 1628, EbiMaki: 660 })) { expect(at(id), id).toBe(y); expect(seen(id), id).toBe(y) }
      expect([at('Iwashi'), at('ExtraFish')]).toEqual([580, 880])
    })
    and('客人在菜單上看到的價錢（加了調味）也是整十日圓', () => {
      for (const it of grill.items) {
        const p = menuPrice(grill, { id: it.id, dabs: ['salt', 'lemon'], name: '', ja: '' })
        expect(inYen(p) % 10, it.id).toBe(0)
      }
    })
  })

  scenario('換成大阪的價位以後，每道菜的毛利都還合理', ({ then, and }) => {
    then('每一樣的進貨成本是售價的一成多到四成多（居酒屋的原價率）', () => {
      for (const it of [...grill.items, ...KITCHEN_DISHES]) {
        if (!it.price) continue
        const r = costOf(it) / it.price
        expect(r, it.id).toBeGreaterThan(0.1)
        expect(r, it.id).toBeLessThan(0.46)
      }
    })
    and('每一份的毛利都是正的，小菜也是', () => {
      for (const it of [...grill.items, ...KITCHEN_DISHES]) {
        if (!it.price) continue
        expect(it.price - costOf(it), it.id).toBeGreaterThan(0)
      }
      for (const id of SIDE_IDS) {
        const it = KITCHEN_DISHES.find((x) => x.id === id)!
        expect(it.price - costOf(it), id).toBeGreaterThan(0)
      }
    })
  })
})
