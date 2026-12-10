import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { ROLES } from '@/data/staff'
import { makeCandidates, pickHires, seeded } from '@/game/staff/hiring'
import { COUNTER_MAX, COUNTER_SEATS, COUNTER_WANT, manned, payPace, seatFor, type CounterJob } from '@/game/staff/counterCrew'
import { PLACES, seatCrew } from '@/game/staff/handover'
import { arrange, perShift } from '@/game/staff/shifts'

// (item 1409, the owner's 「櫃台總共可以雇用兩位。」「收銀員還有任務就是接電話外帶及外送平台的訂單。」)
const JOBS: CounterJob[] = ['cash', 'card', 'phone', 'bag']
const cashier = ROLES.grilledfish.find((r) => r.role === 'cashier')!

feature('櫃台一班最多兩位：一位坐收銀機，一位坐平板（第 1409 項）', () => {
  scenario('一個人在櫃台時什麼都做', ({ then }) => {
    then('收現金、刷卡、接電話、遞外帶袋都是坐收銀椅的那位', () => { for (const j of JOBS) { expect(seatFor(j, false)).toBe('chair'); expect(manned(j, true, false)).toBe(true) } })
  })
  scenario('兩位在時各做各的', ({ then, and }) => {
    then('收現金找零、遞外帶袋是收銀機那位', () => { expect(seatFor('cash', true)).toBe('chair'); expect(seatFor('bag', true)).toBe('chair') })
    and('刷卡、接電話外帶與外送平台的單是平板那位', () => { expect(seatFor('card', true)).toBe('stool'); expect(seatFor('phone', true)).toBe('stool') })
    and('結帳比一個人快', () => { expect(payPace(2)).toBeLessThan(payPace(1)); expect(payPace(1)).toBe(1) })
  })
  scenario('收銀椅暫時沒人、平板那位在：刷卡照收，付現要等人過來', ({ then, and }) => {
    then('刷卡不用等', () => { expect(manned('card', false, true)).toBe(true) })
    and('付現、遞外帶袋沒有人做，等叫來的人', () => { expect(manned('cash', false, true)).toBe(false); expect(manned('bag', false, true)).toBe(false) })
    and('兩張椅子都沒人，什麼都要等', () => { for (const j of JOBS) expect(manned(j, false, false)).toBe(false) })
  })
  scenario('一班可以請兩位，兩張椅子各坐一位', ({ then, and }) => {
    then('收銀一班最多兩位', () => { expect(cashier.max).toBe(COUNTER_MAX); expect(PLACES.cashier).toBe(COUNTER_SEATS.length) })
    and('先來的坐收銀機後面，第二位坐平板後面', () => {
      const p = seatCrew([{ id: 'a', role: 'cashier' }, { id: 'b', role: 'cashier' }, { id: 'c', role: 'cashier' }])
      expect(p.map((x) => [x.m.id, COUNTER_SEATS[x.place]])).toEqual([['a', 'chair'], ['b', 'stool']])
    })
  })
  scenario('一鍵雇用與自動經營每班只請一位收銀，第二位由店主自己決定', ({ given, when, then, and }) => {
    given('剛開的店與來應徵的人', (w) => { w.people = makeCandidates('grilledfish', seeded(5)) })
    when('照兩班的份量一次請滿', (w) => { w.hires = pickHires(w.people, ROLES.grilledfish.map((r) => ({ role: r.role, max: (r.want ?? r.max) * 2 })), {}) })
    then('收銀請了兩位，A、B 班各一位', (w) => {
      const mine = w.hires.filter((x: { role: string }) => x.role === 'cashier')
      expect(cashier.want).toBe(COUNTER_WANT)
      expect(mine.length).toBe(COUNTER_WANT * 2)
      expect(Object.values(arrange(mine, COUNTER_WANT)).sort()).toEqual(['A', 'B'])
    })
    and('其他工作照舊請滿兩班', (w) => { for (const r of ROLES.grilledfish) if (r.role !== 'cashier') expect(w.hires.filter((x: { role: string }) => x.role === r.role).length).toBe(r.max * 2) })
  })
})

feature('櫃台的班表照人數分：兩位時一班一位，三、四位時一班兩位（第 1409 項）', () => {
  scenario('自動排班', ({ then, and, but }) => {
    const rota = (n: number) => {
      const people = Array.from({ length: n }, (_, i) => ({ id: `c${i}` })), r = arrange(people, perShift(n, COUNTER_MAX, COUNTER_WANT))
      return (['A', 'B'] as const).map((k) => people.filter((p) => r[p.id] === k || r[p.id] === 'both').length)
    }
    then('一位：兩班都是他', () => { expect(rota(1)).toEqual([1, 1]) })
    and('兩位：A、B 班各一位，輪流休息', () => { expect(rota(2)).toEqual([1, 1]) })
    and('三位：兩班都湊得滿兩位', () => { expect(rota(3)).toEqual([2, 2]) })
    and('四位：A、B 班各兩位', () => { expect(rota(4)).toEqual([2, 2]) })
    but('其他工作照舊排滿', () => { expect(perShift(2, 2)).toBe(2); expect(perShift(1, 1)).toBe(1) })
  })
})
