import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { drawerTotal, openingFloat, payCash, takeAll, takeOut, takeTakings, tenderOf } from '@/game/money/till'
import { CASH, cashName, cashText, faceText, unitsOf } from '@/data/cash'
import { CURRENCIES } from '@/data/currency'
import type { Lang } from '@/data/i18n'

feature('收銀機的錢（第 366 項：收銀櫃的錢另外一個介面，跟總金額結合）', () => {
  scenario('取出營收時留下找零', ({ given, when, then, and }) => {
    given('開店時的零錢，再收了幾位付現的客人', (w) => {
      let d = openingFloat()
      for (const [bill, tender] of [[680, 1000], [1730, 5000], [2400, 3000], [355, 1000]]) d = payCash(d, bill, tender)
      w.d = d
    })
    when('按「取出營收」', (w) => { w.r = takeTakings(w.d) })
    then('取出的是收進來的錢：680 + 1730 + 2400 + 355', (w) => { expect(w.r.amount).toBe(680 + 1730 + 2400 + 355) })
    and('留下的剛好是開店時的零錢總額，大鈔先拿走、零錢留著找', (w) => {
      expect(drawerTotal(w.r.drawer)).toBe(drawerTotal(openingFloat()))
      for (const k of [100, 50, 10, 5, 1] as const) expect(w.r.drawer[k]).toBeGreaterThanOrEqual(Math.min(w.d[k], 1))
    })
    and('錢沒有變多或變少：取出的加上留下的，等於原本抽屜裡的', (w) => { expect(w.r.amount + drawerTotal(w.r.drawer)).toBe(drawerTotal(w.d)) })
  })

  scenario('零錢被找光的那一格，取出營收不會倒貼', ({ given, when, then }) => {
    given('一圓硬幣只剩 3 枚、其他照開店時', (w) => { w.d = { ...openingFloat(), 1: 3 } })
    when('按「取出營收」', (w) => { w.r = takeTakings(w.d) })
    then('什麼也沒取出，一圓還是 3 枚', (w) => { expect(w.r.amount).toBe(0); expect(w.r.drawer[1]).toBe(3) })
  })

  scenario('全部取出、一格一格取出', ({ given, then, and }) => {
    given('開店時的零錢', (w) => { w.d = openingFloat() })
    then('全部取出：抽屜空了，取出的是全部', (w) => {
      const r = takeAll(w.d)
      expect(r.amount).toBe(drawerTotal(w.d))
      expect(drawerTotal(r.drawer)).toBe(0)
    })
    and('只拿五百元那一格：拿 10 張，共 5,000，其他不動', (w) => {
      const r = takeOut(w.d, 500)
      expect(r.amount).toBe(5000)
      expect(r.drawer[500]).toBe(0)
      expect(r.drawer[100]).toBe(w.d[100])
    })
  })

  // (item 1978: the panel's slots, sums and names are the currency's shown)
  scenario('面板上的格子、面額與名稱跟著顯示的幣別換（第 1978 項）', ({ then, and }) => {
    then('面額照那種錢寫：1,000、500；$20、25¢', () => {
      expect(CASH.NTD.all.map((k) => faceText(k, 'NTD'))).toEqual(['1,000', '500', '100', '50', '10', '5', '1'])
      expect(CASH.USD.all.map((k) => faceText(k, 'USD'))).toEqual(['$20', '$10', '$5', '$1', '25¢', '10¢', '5¢', '1¢'])
    })
    and('一格的金額帶那種錢的符號', () => {
      expect(cashText(10000, 'JPY')).toBe('¥10,000')
      expect(cashText(5000, 'NTD')).toBe('NT$5,000')
      expect(cashText(250, 'USD')).toBe('US$2.50')
    })
    and('每一種都有中、日、英的名稱，英文裡沒有中文', () => {
      for (const c of CURRENCIES) for (const k of CASH[c].all) {
        const names = (['zh', 'ja', 'en'] as Lang[]).map((l) => cashName(l, k, c))
        expect(new Set(names).size, names.join()).toBe(3)
        expect(names[2]).not.toMatch(/[\u3040-\u9fff]/)
      }
      expect([cashName('zh', 500, 'JPY'), cashName('zh', 500, 'NTD'), cashName('zh', 500, 'USD')]).toEqual(['500 日圓硬幣', '500 元鈔票', '5 美元鈔票'])
    })
    and('同一筆 NT$1,735 的帳，取出來都是 1,735 上下', () => {
      for (const c of CURRENCIES) { const due = unitsOf(1735, c), d = payCash(openingFloat(c), due, tenderOf(due, 4, c)); expect(Math.abs(takeAll(d).amount - takeAll(openingFloat(c)).amount - 1735), c).toBeLessThanOrEqual(1) }
    })
  })
})
