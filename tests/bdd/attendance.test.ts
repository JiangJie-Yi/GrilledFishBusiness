// (item 1860, the owner's 「點一下可以看到薪資明細以及出缺勤」) each one's pay and attendance on their card
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { crewPay, OPEN_AT, tallyPay, type Paid } from '@/game/world/hours'
import { ATT_DAYS, LATE_AFTER, dayWorks, monthOf, payOfDay, shareOut, workDone, type DayWork } from '@/game/staff/attendance'
import { daySummary } from '@/game/money/daySummary'
import type { Rota, Shift } from '@/game/staff/shifts'

/** a night paid a minute at a time from `from` to `to` (the day's minutes, on past 24:00), as the shop does; the books' wage with it */
type Hand = { wage: number; since?: number; out?: number }
function night(crew: Record<string, Hand>, from: number, to: number, d = 1) {
  const ids = Object.keys(crew), book = { day: -1, each: new Map<string, Paid>() }
  const sums = { wage: 0, overtime: 0, night: 0 }
  for (let m = from + 1; m <= to; m++) {
    const now = d * 1440 + m
    const p = crewPay(ids.map((id) => ({ wage: crew[id].wage, since: crew[id].since === undefined ? undefined : d * 1440 + crew[id].since!, gone: crew[id].out !== undefined && m > crew[id].out!, paid: book.each.get(id)?.min })), 1, now)
    sums.wage += p.pay; sums.overtime += p.over; sums.night += p.night
    tallyPay(book, d, ids, p.each)
  }
  return { paid: book.each, sums }
}
const rota = (shift: Shift = 'A'): Rota => ({ fatigue: 0, shift })

feature('員工的薪資明細與出缺勤（第 1860 項）', () => {
  scenario('各人的薪水相加，等於結算表的人事費', ({ given, when, then, and }) => {
    given('五個人時薪不同、到店與下班的時間也不同，做到 04:30 之後', (w) => {
      w.crew = { a: { wage: 233, since: 15 * 60 + 47, out: 28 * 60 + 51 }, b: { wage: 217, since: 16 * 60 + 3, out: 28 * 60 + 44 }, c: { wage: 251, since: 16 * 60 + 11, out: 28 * 60 + 58 },
        d: { wage: 209, since: 17 * 60 + 37, out: 25 * 60 + 33 }, e: { wage: 222, since: 19 * 60 + 41, out: 27 * 60 + 38 } }
      w.n = night(w.crew, OPEN_AT, 29 * 60)
    })
    when('打烊結算', (w) => {
      const zero = { revenue: 0, food: 0, fuel: 0, wage: 0 }
      w.sheet = daySummary(zero, { ...zero, ...w.n.sums }, [], {})
      w.works = [...dayWorks(Object.fromEntries(Object.keys(w.crew).map((k) => [k, rota()])), w.n.paid, 1, 1, 1440 + OPEN_AT, new Map()).values()]
    })
    then('五張明細的合計，剛好是結算表上的人事費', (w) => {
      expect(w.works.reduce((s: number, x: DayWork) => s + payOfDay(x), 0)).toBe(Math.round(w.sheet.wage))
    })
    and('每個人的底薪、加班、深夜加給都是整數，相加就是他的薪水；分開加起來也跟結算表的加班費、深夜加給差不到幾塊錢', (w) => {
      for (const x of w.works as DayWork[]) for (const v of [x.base, x.over, x.night]) expect(Number.isInteger(v)).toBe(true)
      expect(Math.abs(w.works.reduce((s: number, x: DayWork) => s + x.over!, 0) - w.sheet.overtime)).toBeLessThan(5)
      expect(Math.abs(w.works.reduce((s: number, x: DayWork) => s + x.night!, 0) - w.sheet.night)).toBeLessThan(5)
    })
    and('17:37 來、01:33 走的人不到 8 小時，沒有加班；15:47 來的有', (w) => {
      expect(w.works[3].over).toBe(0)
      expect(w.works[3].overMin).toBe(0)
      expect(w.works[0].overMin).toBeGreaterThan(4 * 60)
    })
  })
  // (item 1975: the break in the middle, not paid, on their sheet)
  scenario('中間出去休息的，明細寫休息幾分、那段不計薪', ({ given, when, then, and }) => {
    given('一位早班 15:45 到店，22:00 出去、22:45 回來，00:30 下班', (w) => {
      const book = { day: -1, each: new Map<string, Paid>() }
      for (let m = OPEN_AT + 1; m <= 24 * 60 + 30; m++) {
        const out = m > 22 * 60 && m <= 22 * 60 + 45
        tallyPay(book, 1, ['a'], crewPay([{ wage: 300, since: 1440 + (m > 22 * 60 + 45 ? 22 * 60 + 45 : 15 * 60 + 45), gone: out, paid: book.each.get('a')?.min }], 1, 1440 + m).each)
      }
      w.paid = book.each
    })
    when('打烊時記下來', (w) => { w.work = dayWorks({ a: rota() }, w.paid, 1, 1, 1440 + OPEN_AT, new Map()).get('a') })
    then('上班 8 小時、休息 45 分、沒有加班', (w) => { expect(w.work).toMatchObject({ s: 'in', min: 480, rest: 45, overMin: 0 }) })
    and('從 15:45 記到 00:30', (w) => { expect([w.work.from - 1440, w.work.to - 1440]).toEqual([15 * 60 + 45, 24 * 60 + 30]) })
  })
  scenario('分錢時不多不少', ({ then }) => {
    then('三個人各 33.4，總共 100：34、33、33', () => { expect(shareOut([33.4, 33.4, 33.4], 100)).toEqual([34, 33, 33]) })
  })
  scenario('出缺勤：上班、遲到、休假、排了班沒來', ({ given, when, then, and }) => {
    given('第 1 天是 A 班；甲準時、乙 17:05 才到，丙排 B 班，丁排 A 班但沒來', (w) => {
      w.hired = { 甲: rota('A'), 乙: rota('A'), 丙: rota('B'), 丁: rota('A') }
      w.n = night({ 甲: { wage: 200, since: 16 * 60 }, 乙: { wage: 200, since: 17 * 60 + 5 }, 丁: { wage: 200 } }, OPEN_AT, 20 * 60)
    })
    when('打烊時記下來', (w) => { w.works = dayWorks(w.hired, w.n.paid, 1, 1, 1440 + OPEN_AT, new Map()) })
    then('甲上班、沒有遲到', (w) => { expect(w.works.get('甲').s).toBe('in'); expect(w.works.get('甲').late).toBeUndefined() })
    and('乙遲到 35 分', (w) => { expect(w.works.get('乙').late).toBe(35) })
    and('丙休假、丁沒來，都沒有薪水', (w) => {
      expect(w.works.get('丙')).toEqual({ d: 1, s: 'off' })
      expect(w.works.get('丁')).toEqual({ d: 1, s: 'none' })
    })
  })
  scenario('排的時間本來就比較晚的，不算遲到', ({ then, and }) => {
    const hired = { 收銀: rota('A') }, n = night({ 收銀: { wage: 200, since: 17 * 60 + 40 } }, OPEN_AT, 20 * 60)
    then('自動經營的收銀 17:30 上班，17:40 到位：準時', () => {
      expect(dayWorks(hired, n.paid, 1, 1, 1440 + OPEN_AT, new Map([['收銀', 1440 + 17 * 60 + 30]])).get('收銀')!.late).toBeUndefined()
    })
    and('老闆 17:30 才開門，那時才走進來的也不算', () => {
      expect(dayWorks(hired, n.paid, 1, 1, 1440 + 17 * 60 + 30, new Map()).get('收銀')!.late).toBeUndefined()
      expect(LATE_AFTER).toBeLessThan(35)
    })
  })
  scenario('留最近七天，月累計滿三十天換一個月', ({ given, when, then, and }) => {
    given('一位剛雇用的人（舊存檔也一樣：沒有紀錄）', (w) => { w.r = rota('both'); expect(w.r.att).toBeUndefined() })
    when('連做 9 天，每天 8 小時、1,600', (w) => {
      for (let d = 1; d <= 9; d++) w.r = workDone(w.r, { d, s: 'in', from: 0, to: 480, min: 480, base: 1600, over: 0, night: 0 })
    })
    then(`卡片上是最近 ${ATT_DAYS} 天`, (w) => { expect(w.r.att.map((x: DayWork) => x.d)).toEqual([3, 4, 5, 6, 7, 8, 9]) })
    and('這個月：9 天、72 小時、14,400', (w) => { expect(w.r.mon).toEqual({ m: 1, days: 9, min: 9 * 480, base: 14400, over: 0, night: 0 }) })
    when('同一天又開了一次店', (w) => { w.r = workDone(w.r, { d: 9, s: 'in', from: 600, to: 660, min: 60, base: 200, over: 0, night: 0 }) })
    then('兩次併成一天，天數不多算', (w) => { expect(w.r.att.at(-1).min).toBe(540); expect(w.r.mon.days).toBe(9); expect(w.r.mon.base).toBe(14600) })
    when('到了第 31 天', (w) => { w.r = workDone(w.r, { d: 31, s: 'in', from: 0, to: 60, min: 60, base: 200, over: 0, night: 0 }) })
    then('新的一個月從頭算', (w) => { expect([monthOf(30), monthOf(31)]).toEqual([1, 2]); expect(w.r.mon).toEqual({ m: 2, days: 1, min: 60, base: 200, over: 0, night: 0 }) })
  })
})
