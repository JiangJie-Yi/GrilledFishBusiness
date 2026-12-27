import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { crewFor, crewOn, planWeek, tillNights, type Hand } from '@/game/staff/rotaPlan'
import { across, hoursOn, inWith, nightAt, PEAK, rotaNight, shortOf, SIDES, spanText, type Short } from '@/game/staff/rotaView'
import { DUTY_HOURS, dutyOf, openDay, WEEK_DAYS, weekSlot, type Duty, type Rota } from '@/game/staff/shifts'
import { dateAt } from '@/game/world/clock'

const week = (d: Duty): Rota => ({ fatigue: 0, week: Array.from({ length: WEEK_DAYS }, () => d) })
const hands: Hand[] = [
  { id: 'c1', role: 'chef', wage: 380 }, { id: 'c2', role: 'chef', wage: 370 }, { id: 'u1', role: 'sous', wage: 290 }, { id: 'u2', role: 'sous', wage: 290 },
  { id: 's1', role: 'server', wage: 300 }, { id: 's2', role: 'server', wage: 300 }, { id: 's3', role: 'server', wage: 290 }, { id: 's4', role: 'server', wage: 290 },
  { id: 'k1', role: 'stock', wage: 290 }, { id: 'k2', role: 'stock', wage: 290 }, { id: 'm1', role: 'manager', wage: 310 },
]
const down = (side: readonly string[], on: ReadonlyMap<string, readonly [number, number]>) => hands.flatMap((h) => { const s = side.includes(h.role) ? on.get(h.id) : undefined; return s ? [s] : [] })

// (item 1948, the owner's 「看不太懂班表的排法，且避免漸層」)
feature('班表看得懂：每格是一晚，條畫在上班的時段，缺人的地方標出來', () => {
  scenario('一格從 16:30 畫到 04:30，條畫在上班的時段', ({ then, and }) => {
    then('整晚佔滿整格', () => expect(across(DUTY_HOURS.all)).toEqual({ left: 0, width: 1 }))
    and('早班從最左邊畫到三分之二，晚班從三分之一畫到最右邊，中班在中間', () => {
      expect(across(DUTY_HOURS.mid).left).toBeCloseTo(1 / 8, 5); expect(across(DUTY_HOURS.mid).width).toBeCloseTo(2 / 3, 5)
      expect(across(DUTY_HOURS.early).left).toBe(0); expect(across(DUTY_HOURS.early).width).toBeCloseTo(2 / 3, 5)
      expect(across(DUTY_HOURS.late).left).toBeCloseTo(1 / 3, 5); expect(across(DUTY_HOURS.late).left + across(DUTY_HOURS.late).width).toBeCloseTo(1, 5)
    })
    and('尖峰 18:00 到 22:00 是四小時，佔三分之一', () => { expect(spanText(PEAK)).toBe('18:00–22:00'); expect(across(PEAK).width).toBeCloseTo(1 / 3, 5) })
    and('過了午夜照時鐘寫', () => expect(spanText(DUTY_HOURS.early)).toBe('16:30–00:30'))
  })
  scenario('滑到某一晚，看得到誰一起上班', ({ given, when, then, and }) => {
    let on = new Map<string, readonly [number, number]>()
    given('一位早班、一位晚班、一位整晚、一位休假', (w) => { w.rota = { c1: week('early'), s1: week('late'), s2: week('all'), k1: week('off') } })
    when('看其中一晚', (w) => { on = hoursOn(hands.filter((h) => w.rota[h.id]), w.rota, 5) })
    then('早班的人跟整晚的人一起最久，再來是晚班的人', () => expect(inWith('c1', on)).toEqual(['s2', 's1']))
    and('休假的人不在名單裡，也沒有一起上班的人', () => { expect(inWith('s2', on)).not.toContain('k1'); expect(inWith('k1', on)).toEqual([]) })
  })
  // (the rota went by the count of the nights opened: a night gone by with the shop shut, and its 「今天」, days of the week and weather were the day before's)
  scenario('班表的「今天」跟遊戲的時鐘同一天', ({ given, when, then, and }) => {
    const at = (day: number, hour: number, min = 0) => ({ day, minute: hour * 60 + min })
    given('第 5 天傍晚開了店', (w) => { w.last = nightAt(at(5, 16, 30)); expect(w.last).toBe(5) })
    then('開店前、營業中、過了午夜、收完店以前，都是第 5 天的班', (w) => {
      expect(rotaNight(at(5, 15), 4, false)).toBe(5); expect(rotaNight(at(5, 16, 30), 4, false)).toBe(5)
      for (const c of [at(5, 16, 30), at(5, 23), at(6, 2), at(6, 5, 40)]) expect(rotaNight(c, w.last, true)).toBe(5)
    })
    and('打烊以後就是第 6 天的班；提早在 22:00 收店也是', (w) => { expect(rotaNight(at(6, 5, 41), w.last, false)).toBe(6); expect(rotaNight(at(6, 15), w.last, false)).toBe(6); expect(rotaNight(at(5, 22), w.last, false)).toBe(6) })
    when('第 6 天整晚沒開店', () => {})
    then('那天過了午夜還是第 6 天的班，天亮以後就是第 7 天，不是停在第 6 天', (w) => { expect(rotaNight(at(7, 1), w.last, false)).toBe(6); expect(rotaNight(at(7, 5), w.last, false)).toBe(7); expect(rotaNight(at(7, 16), w.last, false)).toBe(7) })
    and('同一晚收了店又打開，還是那一晚；隔天也不會多跳一天', () => { expect(Math.max(5, nightAt(at(5, 23)))).toBe(5); expect(rotaNight(at(6, 16), 5, false)).toBe(6) })
  })
  scenario('排好星期三休，中間有一天沒開店，下週還是星期三休', ({ given, then, and }) => {
    const wed = (d: number) => dateAt({ day: d, minute: 0 }).getDay() === 3
    given('一位員工只有星期三休', (w) => {
      const first = Array.from({ length: 7 }, (_, i) => 10 + i).find(wed)!
      w.r = { fatigue: 0, week: Array.from({ length: WEEK_DAYS }, (_, s): Duty => (s === weekSlot(first) ? 'off' : 'early')) }
    })
    then('每一個星期三都是休，其他天都上班', (w) => { for (let d = 8; d < 40; d++) expect(dutyOf(w.r, d) === 'off').toBe(wed(d)) })
    and('連上幾天照開店的日子算，班照日曆算：沒開店的那天不算漏班', (w) => {
      const d = Array.from({ length: 7 }, (_, i) => 20 + i).find((x) => !wed(x) && !wed(x + 2))!, one = openDay(w.r, 12, d)
      expect(one.streak).toBe(1); expect(openDay(one, 13, d + 2).streak).toBe(2)
    })
  })
  scenario('外場少排一位，缺人的時段標得出來', ({ given, when, then, and }) => {
    let short: Short[] = []
    given('一個客人多的晚上，外場只排了一位早班', (w) => { w.on = hoursOn(hands.filter((h) => h.id === 's1'), { s1: week('early') }, 5); w.needs = crewFor(38) })
    when('對照那一晚該有的人手', (w) => { short = shortOf(['server'], down(['server'], w.on), w.needs) })
    then('晚班該來的那位沒來：他在的時候少一位，他下班後那段一個人都沒有', () => {
      expect(short.length).toBeGreaterThan(0)
      expect(short.every((s) => (s.from >= DUTY_HOURS.early[1]) === s.none)).toBe(true)
      expect(short.at(-1)!.to).toBe(DUTY_HOURS.all[1])
    })
    and('三位都排同一班，也只算兩個位置', (w) => {
      const three = hoursOn(hands.filter((h) => h.role === 'server').slice(0, 3), { s1: week('early'), s2: week('early'), s3: week('early') }, 5)
      expect(shortOf(['server'], down(['server'], three), w.needs).at(-1)!.none).toBe(true)
    })
    and('廚房兩個工作算在一起：二廚下班後三廚還在，那段不算缺人', (w) => {
      const two = hoursOn(hands.filter((h) => h.id === 'c1' || h.id === 'u1'), { c1: week('early'), u1: week('late') }, 5)
      expect(shortOf(['chef', 'sous'], down(['chef', 'sous'], two), w.needs)).toEqual([])
    })
  })
  scenario('自動排的班，照同一張表看不會缺人', ({ given, when, then }) => {
    const come = [38, 44, 47, 30, 22, 36, 40]
    let left: { night: number; role: string; short: Short[] }[] = []
    given('每個職位都雇滿兩班', () => { expect(hands.length).toBeGreaterThan(9) })
    when('照七天的來客排好班', () => {
      const plan = planWeek(hands, 9, come), rota = Object.fromEntries(hands.map((h) => [h.id, { fatigue: 0, week: plan[h.id] }])), till = tillNights(9, come)
      left = come.flatMap((n, i) => SIDES.map((side) => ({ night: 9 + i, role: side.join('、'), short: shortOf(side, down(side, hoursOn(hands, rota, 9 + i)), crewOn(9 + i, n, till.has(9 + i))) }))).filter((x) => x.short.length)
    })
    then('廚房、外場、倉儲每晚都沒有紅色的時段', () => expect(left).toEqual([]))
  })
})
