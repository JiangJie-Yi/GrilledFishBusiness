// (item 1992, the owner's 「然後員工有機會也會喝飲料，會記載這上，除非老闆說會請。」)
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { dayWorks, monthWith, payOfDay, workDone, type DayWork } from '@/game/staff/attendance'
import { offTab, onTab, quietFor, tabPrice, treatsThem } from '@/game/staff/drinkTab'
import { daySummary } from '@/game/money/daySummary'
import { OPEN_AT, type Paid } from '@/game/world/hours'
import { SIP_SOFT, sipChoice } from '@/game/service/selfDrink'

const paid = (pay: number): Paid => ({ pay, min: 600, over: pay * 0.05, night: pay * 0.1, overMin: 60, nightMin: 300, from: 1440 + OPEN_AT, to: 1440 + OPEN_AT + 600 })
const works = (each: Map<string, Paid>) => dayWorks({ a: { shift: 'A' }, b: { shift: 'A' } }, each, 1, 1, 1440 + OPEN_AT, new Map())

feature('員工喝飲料記在自己帳上，老闆說請才算店裡的（第 1992 項）', () => {
  scenario('記在帳上：當天的薪水少領那一瓶的錢，店裡不賺也不賠', ({ given, when, then, and }) => {
    given('兩個人各上一天班，一個喝了兩瓶', (w) => {
      w.each = new Map([['a', paid(2333.4)], ['b', paid(2101.7)]])
      w.cost = [17.6, 12.2]; w.books = { food: 0, wage: 2333.4 + 2101.7 }
      for (const c of w.cost) { onTab(w.each.get('a'), tabPrice(c)); w.books.food += c; w.books.wage -= tabPrice(c) }
    })
    when('打烊結算', (w) => { w.works = works(w.each); w.a = w.works.get('a') as DayWork; w.b = w.works.get('b') as DayWork })
    then('喝的人薪水單上寫兩瓶、扣三十塊，沒喝的照領', (w) => {
      expect([w.a.tabs, w.a.tab]).toEqual([2, 30])
      expect(payOfDay(w.a)).toBe(w.a.base + w.a.over + w.a.night - 30)
      expect(w.b.tab).toBeUndefined()
    })
    and('大家的薪水加起來，還是等於結算表的人事費', (w) => {
      const zero = { revenue: 0, food: 0, fuel: 0, wage: 0 }
      expect(payOfDay(w.a) + payOfDay(w.b)).toBe(Math.round(daySummary(zero, { ...zero, wage: w.books.wage }, [], {}).wage))
    })
    and('飲料的成本從薪水收回來，差不到一塊錢', (w) => { expect(Math.abs(w.books.food + w.books.wage - (2333.4 + 2101.7))).toBeLessThan(1) })
    and('這個月的累計也扣掉', (w) => { const m = monthWith(undefined, w.a); expect(m.tab).toBe(30) })
    and('同一天開兩次店，兩次的帳都在', (w) => { const r = workDone(workDone({ fatigue: 0 }, w.a), w.a); expect(r.att![0].tab).toBe(60); expect(r.mon!.tab).toBe(60) })
  })
  scenario('老闆說請客：不扣他的薪水', ({ given, when, then }) => {
    given('喝了一瓶，記在帳上', (w) => { w.each = new Map([['a', paid(2000)]]); onTab(w.each.get('a'), tabPrice(18)) })
    when('老闆說這瓶我請', (w) => { w.sum = offTab(w.each.get('a')) })
    then('帳上沒有了，薪水照領，那十八塊算店裡自用', (w) => {
      expect(w.sum).toBe(18)
      expect(offTab(w.each.get('a'))).toBe(0)
      const d = works(w.each).get('a')!
      expect(d.tab).toBeUndefined()
      expect(payOfDay(d)).toBe(2000)
    })
  })
  scenario('以前的存檔沒有這一欄，照樣算得出來', ({ then }) => {
    then('薪水就是三項相加', () => { expect(payOfDay({ base: 100, over: 5, night: 10 })).toBe(115); expect(monthWith({ m: 1, days: 1, min: 10, base: 1, over: 0, night: 0 }, { d: 2, s: 'in', base: 9 }).tab).toBeUndefined() })
  })
  scenario('營業中只有真的閒才去拿', ({ then, and, but }) => {
    then('有人在等位子，不去', () => { expect(quietFor({ sat: 1, seats: 10, bench: 1, others: 2 })).toBe(false) })
    and('坐滿一半以上，不去', () => { expect(quietFor({ sat: 6, seats: 10, bench: 0, others: 2 })).toBe(false) })
    but('坐一半以下、還有別人顧著外場，可以', () => { expect(quietFor({ sat: 5, seats: 10, bench: 0, others: 1 })).toBe(true) })
    and('外場只有自己一個，剩一兩位客人才可以', () => { expect(quietFor({ sat: 3, seats: 10, bench: 0, others: 0 })).toBe(false); expect(quietFor({ sat: 2, seats: 10, bench: 0, others: 0 })).toBe(true) })
  })
  scenario('上班中不喝酒', ({ then }) => {
    then('冰箱裡只剩酒，就不拿', () => { expect(sipChoice('staff', { female: false, age: 'middle' }, false, (id) => ['beerCan', 'highball', 'chuhai'].includes(id))).toBeNull(); expect(SIP_SOFT).not.toContain('beerCan') })
  })
  scenario('老闆自己會說請客，但不是每次', ({ then, and }) => {
    const share = (n: { good: boolean; worn: boolean }) => Array.from({ length: 1000 }, (_, i) => treatsThem((i + 0.5) / 1000, n)).filter(Boolean).length / 1000
    then('平常大約五次一次', () => { expect(share({ good: false, worn: false })).toBeCloseTo(0.2, 2) })
    and('生意好、人又累的時候多一點，也不到每次', () => { expect(share({ good: true, worn: true })).toBeGreaterThan(0.5); expect(share({ good: true, worn: true })).toBeLessThan(0.8) })
  })
})
