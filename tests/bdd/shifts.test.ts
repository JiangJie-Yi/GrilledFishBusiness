import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { OPEN_AT } from '@/game/world/hours'
import { crewFor, FIRST, MID_AT, seatHours, SKY_TRADE, STOCK_AT, type Need } from '@/game/staff/rotaPlan'
import { arrange, atItFor, crewOf, dutyWants, DUTY_HOURS, LAST_ROUND, onShift, openDay, recoverShare, shutDay, WALK_IN, wantsAt, type Rota } from '@/game/staff/shifts'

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

  // (items 1469, 1842 and 1902: each job in for a part of the night of its own, by the auto-run; item 1975, the owner's 「基本工時為8H」: it's a shift of eight hours for everyone, whoever runs
  // the shop, the crew of it by how many are coming: game/staff/rotaPlan's crewFor)
  scenario('每個人一班 8 小時：廚房與外場各一早一晚，倉儲早班；掌櫃整晚（第 1975、1999 項）', ({ given, then, and, but }) => {
    given('一個客人多、輪到有掌櫃的晚上', (w) => { w.crew = crewFor(44, true) })
    const at = (w: { crew: Need[] }, m: number) => w.crew.filter((n) => dutyWants(n.duty, m % 1440)).map((n) => n.role).sort()
    then('開門前備料的是二廚、一位外場、倉儲與掌櫃', (w) => { expect(at(w as never, 15 * 60 + 45)).toEqual(['chef', 'manager', 'server', 'stock']) })
    and('最忙的 21:00 全員都在', (w) => { expect(at(w as never, 21 * 60)).toEqual(['chef', 'manager', 'server', 'server', 'server', 'sous', 'stock']) })
    and('收店的是三廚、一位外場與掌櫃：打烊了還有客人沒付錢，他們留到最後一位走出門', (w) => { for (const m of [28 * 60, 29 * 60 + 20]) expect(at(w as never, m)).toEqual(['manager', 'server', 'sous']) })
    and('倉儲開門前就到，下午三家送到門口的貨他趕得上搬進去，00:30 走', (w) => { expect([15 * 60 + 45, OPEN_AT, 29, 30].map((m) => at(w as never, m).includes('stock'))).toEqual([true, true, true, false]) })
    and('自己把倉儲排中班的，17:30 到位，01:30 走', () => { expect([17.5 * 60 - WALK_IN - 1, 17.5 * 60 - WALK_IN, 60 + 29, 90].map((m) => dutyWants('mid', m))).toEqual([false, true, true, false]) })
    but('下雨、客人少的晚上不多叫一位外場，颱風夜連倉儲也不叫', () => {
      expect(crewFor(Math.round(FIRST.guests * SKY_TRADE.rain)).filter((n) => n.role === 'server').length).toBe(2)
      expect(crewFor(MID_AT - 1).filter((n) => n.role === 'server').length).toBe(2)
      expect(crewFor(STOCK_AT - 1).some((n) => n.role === 'stock')).toBe(false)
    })
  })
  // (item 1975, the owner's brief: 「尖峰 18:00–22:00 要人最多」「重點是尖峰不缺人、收店有人」)
  // (item 1975: told on the hour, the bag out of the bins and his way home were an hour and a half of overtime)
  scenario('倉儲在下班前一小時開始收尾：把垃圾帶出去再走', ({ then, and, but }) => {
    const early = atItFor('stock', DUTY_HOURS.early), mid = atItFor('stock', DUTY_HOURS.mid)
    then('早班 23:30、中班 00:30 起不再接新的事，倒垃圾、走出去', () => { expect(LAST_ROUND).toBe(60); expect([wantsAt(early, 23 * 60 + 29, true), wantsAt(early, 23 * 60 + 30, true), wantsAt(mid, 29, true), wantsAt(mid, 30, true)]).toEqual([true, false, true, false]) })
    and('別的工作做到下班', () => { expect(wantsAt(atItFor('server', DUTY_HOURS.mid), 89, true)).toBe(true) })
    but('倉儲上晚班或整晚的留到打烊，垃圾是收店時才倒', () => { for (const d of ['late', 'all'] as const) expect(wantsAt(atItFor('stock', DUTY_HOURS[d]), 5 * 60, true)).toBe(true) })
  })
  scenario('平常的晚上，尖峰的人手最多，收店也有人', ({ given, then, and }) => {
    const at = (w: { crew: Need[] }, role: Need['role'][], m: number) => {
      const hours = seatHours(w.crew.map((n, i) => ({ id: `${n.role}${i}`, ...n })))
      return w.crew.filter((n, i) => { const s = hours.get(`${n.role}${i}`); return role.includes(n.role) && !!s && m >= s[0] && m < s[1] }).length
    }
    given('平常的一晚', (w) => { w.crew = crewFor(FIRST.guests) })
    // (item 1965: two of them from 17:30 till 01:30 is a full night's (MID_AT); an ordinary one's third brought in nobody more, for the wages of it)
    then('外場從 18:30 到 00:30 都有兩位（第 2008 項：整個尖峰都在裡面）', (w) => { for (let m = 18 * 60 + 30; m < 24 * 60 + 30; m += 30) expect([m, at(w as never, ['server'], m)]).toEqual([m, 2]) })
    and('客人多的晚上，17:30 到半夜 01:30 都有兩位', () => { const full = { crew: crewFor(MID_AT) }; for (let m = 17 * 60 + 30; m < 25 * 60 + 30; m += 30) expect([m, at(full as never, ['server'], m)]).toEqual([m, 2]) })
    and('全店人最多的時候在尖峰裡，開門與收店比較少', (w) => {
      const n = (m: number) => at(w as never, ['chef', 'sous', 'server', 'stock', 'manager', 'cashier'], m)
      const most = Math.max(...Array.from({ length: 24 }, (_, k) => n(990 + 30 * k)))
      expect(n(21 * 60)).toBe(most)
      expect(n(17 * 60)).toBeLessThan(n(19 * 60)); expect(n(26 * 60)).toBeLessThan(n(19 * 60))
    })
    and('收店時廚房與外場各有一位', (w) => { expect([at(w as never, ['chef', 'sous'], 26 * 60), at(w as never, ['server'], 26 * 60)]).toEqual([1, 1]) })
  })
})
