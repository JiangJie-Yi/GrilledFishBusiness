import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BREAK_GAP, BROKEN_GAP, newRest, restStep, type BreakId } from '@/game/staff/breaks'
import { CREW_MOTIONS } from '@/game/staff/crewMotions'

const DT = 1 / 30, CAN: BreakId[] = ['sweat', 'neck', 'clack', 'peer', 'nodTo']
const long = (id: BreakId) => CREW_MOTIONS[id].s
/** numbers one after another, the same every time */
const lots = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

feature('手邊沒事時的小動作', () => {
  scenario('閒著時偶爾做一個，同一個不會連兩次', ({ given, when, then, and }) => {
    const w = { r: newRest(), done: [] as { id: BreakId; at: number; s: number }[], rnd: lots() }
    given('一個人站在火前，十分鐘都沒事', () => {})
    when('看他十分鐘', () => { let was: BreakId | null = null; for (let t = 0; t < 600; t += DT) { const id = restStep(w.r, DT, true, 0.1, CAN, long, w.rnd); if (id && id !== was) w.done.push({ id, at: t, s: 0 }); if (id) w.done[w.done.length - 1].s += DT; was = id } })
    then('每隔七到十八秒做一個', () => { expect(w.done.length).toBeGreaterThan(28); expect(w.done.length).toBeLessThan(90); for (let i = 1; i < w.done.length; i++) { const gap = w.done[i].at - w.done[i - 1].at - long(w.done[i - 1].id); expect(gap).toBeGreaterThan(BREAK_GAP[0] - 0.2); expect(gap).toBeLessThan(BREAK_GAP[1] + 0.2) } })
    and('每一種都做過，沒有連兩次一樣的', () => { expect(new Set(w.done.map((d) => d.id)).size).toBe(CAN.length); for (let i = 1; i < w.done.length; i++) expect(w.done[i].id).not.toBe(w.done[i - 1].id) })
    and('每個都做完', () => { for (const d of w.done.slice(0, -1)) expect(Math.abs(d.s - long(d.id))).toBeLessThan(0.1) })
  })
  scenario('忙的時候不做', ({ given, when, then }) => {
    const w = { r: newRest(0), n: 0, rnd: lots() }
    given('火上滿滿的', () => {})
    when('過了三分鐘', () => { for (let t = 0; t < 180; t += DT) if (restStep(w.r, DT, true, 0.9, CAN, long, w.rnd)) w.n++ })
    then('一個都沒有', () => { expect(w.n).toBe(0) })
  })
  scenario('做到一半有工作來，馬上放下，而且不會一有空又接著做', ({ given, when, then, and }) => {
    const w = { r: newRest(0), id: null as BreakId | null, rnd: lots() }
    given('正在擦汗', () => { for (let i = 0; i < 20; i++) w.id = restStep(w.r, DT, true, 0, ['sweat'], long, w.rnd); expect(w.id).toBe('sweat') })
    when('該翻串了', () => { w.id = restStep(w.r, DT, false, 0, CAN, long, w.rnd) })
    then('同一格就放下', () => { expect(w.id).toBe(null) })
    and('之後至少隔三秒才想到下一個', () => { let t = 0; while (!restStep(w.r, DT, true, 0, CAN, long, w.rnd)) t += DT; expect(t).toBeGreaterThan(BROKEN_GAP - 0.1) })
  })
  scenario('只有一種能做時也做得來；一種都不能做就站著', ({ given, when, then, and }) => {
    const w = { r: newRest(0), rnd: lots(), n: 0 }
    given('手上拿著東西，只能扭脖子', () => {})
    when('過了一分鐘', () => { let was: BreakId | null = null; for (let t = 0; t < 60; t += DT) { const id = restStep(w.r, DT, true, 0, ['neck'], long, w.rnd); if (id && !was) w.n++; was = id } })
    then('還是會做', () => { expect(w.n).toBeGreaterThan(2) })
    and('什麼都不能做的時候，不會出錯', () => { const r = newRest(0); for (let t = 0; t < 30; t += DT) expect(restStep(r, DT, true, 0, [], long, w.rnd)).toBe(null) })
  })
})
