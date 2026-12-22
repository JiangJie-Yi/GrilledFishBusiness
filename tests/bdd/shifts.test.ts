import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { AUTO_SHIFT, MANAGER_LATE, SHIFT_LEN, arrange, autoFrom, autoWants, crewOf, onShift, openDay, recoverShare, shutDay, type Rota } from '@/game/staff/shifts'

feature('排班：兩批員工交替輪班', () => {
  scenario('A、B 兩班一天一天輪流', ({ then, and }) => {
    then('第 1 天 A 班、第 2 天 B 班、第 3 天又是 A 班', () => { expect([1, 2, 3, 4].map(crewOf)).toEqual(['A', 'B', 'A', 'B']) })
    and('A 班的人只上單數天，全勤的天天上', () => {
      expect([1, 2, 3].map((d) => onShift('A', d))).toEqual([true, false, true])
      expect([1, 2, 3].map((d) => onShift('both', d))).toEqual([true, true, true])
    })
  })
  // (item 1624, the owner's 「疲勞值太快用完」: it was 4/5, 3/4, 2/3, then 1/2: a week on both shifts, half the night's tiredness was still on
  // them at opening, and they were worn out three to five hours in)
  scenario('連續上班，休息只能恢復一部分，最少恢復七成', ({ then }) => {
    then('第 1 天全部恢復，連上第 2 天恢復 85%、第 3 天 80%、第 4 天 75%，之後一律 70%', () => {
      expect([1, 2, 3, 4, 5, 9].map(recoverShare)).toEqual([1, 0.85, 0.8, 0.75, 0.7, 0.7])
    })
  })
  scenario('全勤的人連上兩天，第二天晚上的休息留下 15% 的疲勞', ({ given, when, then, and }) => {
    given('一位全勤的人', (w) => { w.r = { fatigue: 0, shift: 'both' } as Rota })
    when('第 1 天上班、累到 60、打烊', (w) => { w.r = shutDay({ ...openDay(w.r, 1), fatigue: 60 }, 1) })
    then('第一天：休息可以全部恢復', (w) => { expect(w.r.floor).toBe(0); expect(w.r.streak).toBe(1) })
    when('第 2 天又上班、累到 70、打烊', (w) => { w.r = shutDay({ ...openDay(w.r, 2), fatigue: 70 }, 2) })
    then('連上第 2 天：休息後最少還有 70 的 15%', (w) => { expect(w.r.streak).toBe(2); expect(w.r.floor).toBeCloseTo(10.5, 6) })
    and('休一天就重新算', (w) => { const off = openDay({ ...w.r, shift: 'B' }, 3); expect(off.streak).toBe(0); expect(off.floor).toBe(0) })
  })
  scenario('自動模式自動排班', ({ then, and }) => {
    then('兩個人：一個 A 班、一個 B 班', () => { expect(arrange([{ id: 'x' }, { id: 'y' }], 1)).toEqual({ x: 'A', y: 'B' }) })
    and('只有一個人：全勤', () => { expect(arrange([{ id: 'x' }], 1)).toEqual({ x: 'both' }) })
    and('外場兩個名額、只有三個人：A 兩位、B 一位，A 最好的那位也上 B', () => {
      expect(arrange([{ id: 'a' }, { id: 'b' }, { id: 'c' }], 2)).toEqual({ a: 'both', b: 'A', c: 'B' })
    })
  })

  // (item 1469, the owner's 「目前每天支出費用很高昂，查驗一下，讓自動流程可以更順。」)
  scenario('自動經營時，收銀與倉儲各上八小時的班，廚房與外場整晚（第 1469 項）', ({ given, then, and }) => {
    const day = 1440
    given('第 1 天 16:30 開店；收銀 17:30、倉儲 19:30 來', () => { expect([AUTO_SHIFT.cashier, AUTO_SHIFT.stock]).toEqual([17 * 60 + 30, 19 * 60 + 30]) })
    then('二廚、三廚、外場整晚都在，凌晨 4 點也是', () => {
      for (const role of ['chef', 'sous', 'server']) expect(autoWants(role, 4 * 60, day + 16 * 60, 2 * day + 4 * 60)).toBe(true)
    })
    and('倉儲不跟大家一起備料，19:30 才來（水槽旁的垃圾桶差不多那時第一次滿），來了八小時（到 03:30 左右）就下班', () => {
      expect(autoWants('stock', 15 * 60 + 40, undefined, day + 15 * 60 + 40)).toBe(false)
      expect(autoWants('stock', 19 * 60 + 30, undefined, day + 19 * 60 + 30)).toBe(true)
      expect(autoWants('stock', 3 * 60 + 29, day + 19 * 60 + 31, 2 * day + 3 * 60 + 29)).toBe(true)
      expect(autoWants('stock', 3 * 60 + 31, day + 19 * 60 + 30, 2 * day + 3 * 60 + 31)).toBe(false)
    })
    and('收銀 17:30 才來，來了八小時（到 01:30 左右）就下班', () => {
      expect(autoWants('cashier', 16 * 60 + 30, undefined, day + 16 * 60 + 30)).toBe(false)
      expect(autoWants('cashier', 17 * 60 + 30, undefined, day + 17 * 60 + 30)).toBe(true)
      expect(autoWants('cashier', 60, day + 17 * 60 + 32, 2 * day + 60)).toBe(true)
      expect(autoWants('cashier', 90, day + 17 * 60 + 30, 2 * day + 90)).toBe(false)
    })
    and(`過了午夜還沒來的收銀也照樣要來（深夜開店時）`, () => { expect(autoWants('cashier', 60, undefined, 2 * day + 60)).toBe(true) })
    and(`沒有人做超過 ${SHIFT_LEN / 60} 小時（不會有加班費）`, () => { expect(SHIFT_LEN).toBe(8 * 60) })
  })

  // (item 1842: with the cashier and the manager both off home at 01:30, nobody was at the till as the shop closed)
  scenario('當天收銀與掌櫃都在時，掌櫃晚一點來，做到關店（第 1842 項）', ({ given, then, and, but }) => {
    const day = 1440, seven = day + 21 * 60
    given('第 1 天有掌櫃也有收銀', () => { expect([autoFrom('cashier', true), autoFrom('manager', true)]).toEqual([17 * 60 + 30, MANAGER_LATE]) })
    then('掌櫃 21:00 才來', () => {
      expect(autoWants('manager', 17 * 60 + 30, undefined, day + 17 * 60 + 30, true)).toBe(false)
      expect(autoWants('manager', 21 * 60, undefined, seven, true)).toBe(true)
    })
    and('一樣做八小時，到 05:00，關店的時候他在', () => {
      expect(autoWants('manager', 4 * 60 + 30, seven, 2 * day + 4 * 60 + 30, true)).toBe(true)
      expect(autoWants('manager', 5 * 60, seven, 2 * day + 5 * 60, true)).toBe(false)
    })
    and('打烊了還有客人沒付錢，他留到最後一位走出門', () => { expect(autoWants('manager', 5 * 60 + 20, seven, 2 * day + 5 * 60 + 20, true, true)).toBe(true) })
    but('收銀、倉儲照自己的時間下班', () => {
      expect(autoWants('cashier', 2 * 60, day + 17 * 60 + 30, 2 * day + 2 * 60, true, true)).toBe(false)
      expect(autoWants('stock', 5 * 60, day + 19 * 60 + 30, 2 * day + 5 * 60, true, true)).toBe(false)
    })
    but('只有其中一位的店照舊 17:30 來；提早打烊時，他（她）也留到客人付完', () => {
      for (const role of ['cashier', 'manager']) {
        expect(autoFrom(role)).toBe(17 * 60 + 30)
        expect(autoWants(role, 17 * 60 + 30, undefined, day + 17 * 60 + 30)).toBe(true)
        expect(autoWants(role, 2 * 60, day + 17 * 60 + 30, 2 * day + 2 * 60, false, true)).toBe(true)
      }
    })
  })
})
