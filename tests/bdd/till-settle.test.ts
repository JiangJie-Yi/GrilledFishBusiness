import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { autoSweep, drawerTotal, floatOf, kindsIn, openingFloat, payCash, settleTill, tillSettled, type DrawerCash } from '@/game/money/till'
import { CASH, isNote } from '@/data/cash'
import { CURRENCIES } from '@/data/currency'

// (item 1213, the owner's 「每日下班老闆會去把錢收起來，裡面就固定有得找的零錢數。比方10塊、5塊 均10個，諸如此類..」)
// (NT$ here, the money shown unless another's picked: item 1978)
const TILL_FLOAT = floatOf('NTD')
/** a drawer as a busy day's left it: the float, then cash customers paid in */
const afterADay = (): DrawerCash => {
  let d = openingFloat()
  for (const [bill, tender] of [[680, 1000], [1730, 5000], [2400, 3000], [355, 1000], [8120, 10000], [3260, 5000], [990, 1000], [4415, 5000]]) d = payCash(d, bill, tender)
  return d
}

feature('每天收店後，老闆把收銀機的錢收起來，只留固定的找零', () => {
  scenario('找零是每種零錢固定的數量', ({ then, and }) => {
    then('硬幣每一種都是 10 個（10 元、5 元也是），日圓、美元的硬幣也一樣', () => {
      for (const c of CURRENCIES) for (const k of CASH[c].coins) expect(floatOf(c)[k], `${c} ${k}`).toBe(10)
    })
    and('五百元鈔 10 張、百元鈔 20 張；千元大鈔不留（都是營收）', () => { expect([500, 100, 1000].map((k) => TILL_FLOAT[k])).toEqual([10, 20, 0]) })
    and('日圓留千圓鈔 10 張；美元留 5 元 10 張、1 元 20 張：都是找零會用到的小鈔', () => {
      expect(CASH.JPY.notes.map((k) => floatOf('JPY')[k])).toEqual([0, 0, 10])
      expect(CASH.USD.notes.map((k) => floatOf('USD')[k])).toEqual([0, 0, 10, 20])
    })
    and('一天開店時抽屜就是這份找零', () => { expect(openingFloat()).toEqual(TILL_FLOAT) })
  })

  scenario('收完以後，抽屜裡每一格剛好是固定的數量', ({ given, when, then, and }) => {
    given('營業一天、收了幾位付現客人的抽屜', (w) => { w.d = afterADay() })
    when('老闆收錢', (w) => { w.r = settleTill(w.d as DrawerCash) })
    then('每一格都跟找零一樣多', (w) => { for (const k of kindsIn(TILL_FLOAT)) expect(w.r.drawer[k], `${k} 元`).toBe(TILL_FLOAT[k]) })
    and('收銀機算是收好了', (w) => { expect(tillSettled(w.r.drawer)).toBe(true) })
    and('收起來的錢＝原本抽屜裡的減掉留下的找零（算進店裡的現金）', (w) => {
      expect(w.r.amount).toBe(drawerTotal(w.d as DrawerCash) - drawerTotal(TILL_FLOAT))
    })
    and('錢沒有變多或變少：拿出來的減掉補進去的，等於收起來的', (w) => {
      expect(drawerTotal(w.r.out) - drawerTotal(w.r.in)).toBe(w.r.amount)
    })
  })

  scenario('哪一格零錢被找光了，老闆從收起來的錢裡換零錢補滿', ({ given, when, then, and }) => {
    given('10 元只剩 2 個、1 元一個也沒有，千元鈔收了 30 張', (w) => { w.d = { ...TILL_FLOAT, 10: 2, 1: 0, 1000: 30 } })
    when('老闆收錢', (w) => { w.r = settleTill(w.d as DrawerCash) })
    then('10 元、1 元都補回 10 個', (w) => { expect(w.r.drawer[10]).toBe(10); expect(w.r.drawer[1]).toBe(10) })
    and('補進去的是 8 個 10 元、10 個 1 元', (w) => { expect(w.r.in[10]).toBe(8); expect(w.r.in[1]).toBe(10) })
    and('收起來的是 30 張千元鈔減掉換零錢的 90 元', (w) => { expect(w.r.amount).toBe(30000 - 90) })
  })

  scenario('收好的抽屜再收一次，什麼都沒動', ({ given, when, then, and }) => {
    given('剛收好的抽屜', (w) => { w.d = settleTill(afterADay()).drawer })
    when('老闆再收一次', (w) => { w.r = settleTill(w.d as DrawerCash) })
    then('一毛也沒收', (w) => { expect(w.r.amount).toBe(0) })
    and('一格也沒動', (w) => { expect(w.r.drawer).toEqual(w.d) })
  })

  scenario('還沒收的抽屜不算收好', ({ then }) => {
    then('多一個 5 元也不算', () => { expect(tillSettled({ ...TILL_FLOAT, 5: 11 })).toBe(false) })
  })

  scenario('打烊後營收留給老闆收，自動經營不先把它收走', ({ then, and }) => {
    then('打烊後抽屜裡有營收：自動經營不收', () => { expect(autoSweep(false, 50000, 20000)).toBe(false) })
    and('營業中現金不夠時照樣收（進貨要用）', () => { expect(autoSweep(true, 0, 5000)).toBe(true) })
  })
})
