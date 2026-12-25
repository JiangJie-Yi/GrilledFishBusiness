import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import type { DayRecord } from '@/game/money/daySummary'
import { breakEven, crewFor, hoursPay, expectGuests, FIRST, gapsIn, leavesEach, lateBy, NIGHTS_MOST, nightCopied, nightOf, planWeek, tillNights, weekPlanned, type Hand } from '@/game/staff/rotaPlan'
import { AUTO_LEN, DUTY_HOURS, dutyOf, hoursFor, ownDuty, WEEK_DAYS, weekSlot, type Duty, type Rota } from '@/game/staff/shifts'
import { dateAt } from '@/game/world/clock'
import type { Sky } from '@/game/world/weather'

const day = (d: number, guests: number, more: Partial<DayRecord> = {}): DayRecord => ({ day: d, revenue: guests * 600, profit: -5000, guests, stars: 4, best: null, wage: 20000, late: 60, ...more }) as DayRecord
const fine = (): Sky => 'clear'
const dutyPay = (wage: number, duty: Duty, late: number) => hoursPay(wage, hoursFor(duty, 'server'), late)
const hands: Hand[] = [
  { id: 'c1', role: 'chef', wage: 400 }, { id: 'c2', role: 'chef', wage: 380 }, { id: 'u1', role: 'sous', wage: 290 }, { id: 'u2', role: 'sous', wage: 290 },
  { id: 's1', role: 'server', wage: 300 }, { id: 's2', role: 'server', wage: 300 }, { id: 's3', role: 'server', wage: 290 }, { id: 's4', role: 'server', wage: 290 },
  { id: 'k1', role: 'stock', wage: 290 }, { id: 'k2', role: 'stock', wage: 290 }, { id: 'm1', role: 'manager', wage: 310 }, { id: 'r1', role: 'cashier', wage: 275 },
]
const none = Object.fromEntries(hands.map((h) => [h.id, { fatigue: 0 }])) as Record<string, Rota>

feature('班表怎麼算：來客、薪水、打平要幾位', () => {
  scenario('沒營業過，先照一般晚上估；營業過就照最近幾晚，雨天和颱風少一些', ({ given, when, then, and }) => {
    let first = 0, dry = 0, wet = 0, storm = 0
    given('一間還沒開過的店', () => { first = expectGuests([], 'clear', fine) })
    when('開了三晚，都是晴天，各 40 位客人', () => {
      const days = [day(1, 40), day(2, 40), day(3, 40)]
      dry = expectGuests(days, 'clear', fine); wet = expectGuests(days, 'rain', fine); storm = expectGuests(days, 'typhoon', fine)
    })
    then('沒開過時估一般的人數', () => expect(first).toBe(FIRST.guests))
    and('晴天估 40 位，雨天少一些，颱風更少', () => { expect(dry).toBe(40); expect(wet).toBeLessThan(dry); expect(storm).toBeLessThan(wet) })
  })
  scenario('下雨那晚來的人少，不會讓後面的晴天也估少', ({ given, then }) => {
    let n = 0
    given('最近一晚下雨只來 31 位，前兩晚晴天各 40 位', () => { n = expectGuests([day(1, 40), day(2, 40), day(3, 31)], 'clear', (d) => (d === 3 ? 'rain' : 'clear')) })
    then('晴天仍估 40 位左右', () => expect(Math.abs(n - 40)).toBeLessThanOrEqual(1))
  })
  scenario('薪水照時段算：夜間與超過八小時的加成都算進去', ({ when, then, and }) => {
    let early = 0, late = 0, all = 0
    when('時薪 300，早段、晚段、整晚各排一次，準時收店', () => { early = dutyPay(300, 'early', 0); late = dutyPay(300, 'late', 0); all = dutyPay(300, 'all', 0) })
    then('休假不用付', () => expect(dutyPay(300, 'off', 90)).toBe(0))
    and('早段八小時，其中兩個半小時是夜間', () => expect(early).toBeCloseTo(300 * (8 + 2.5 * 0.25), 0))
    and('晚段八小時，其中六個半小時是夜間', () => expect(late).toBeCloseTo(300 * (8 + 6.5 * 0.25), 0))
    and('整晚十二小時，後四小時再加加班的', () => expect(all).toBeCloseTo(300 * (12 + 6.5 * 0.25 + 4 * 0.25), 0))
    and('晚收一小時，晚段和整晚多付，早段不變', () => { expect(dutyPay(300, 'late', 60)).toBeGreaterThan(late); expect(dutyPay(300, 'early', 60)).toBe(early) })
  })
  scenario('自動經營時，三廚、倉儲、櫃台只來他那幾個小時，薪水也只算那幾個小時', ({ when, then, and }) => {
    let by: readonly [number, number] | null = null, own = by
    when('倉儲排整晚，自己經營與自動經營各算一次', () => { own = hoursFor('all', 'stock'); by = hoursFor('all', 'stock', true) })
    then('自己經營是整晚', () => expect(own).toEqual(DUTY_HOURS.all))
    and('自動經營從 19:30 起，待他那一份工作的長度', () => expect(by).toEqual([19 * 60 + 30, 19 * 60 + 30 + AUTO_LEN.stock]))
    and('薪水比較少', () => expect(hoursPay(290, by, 0)).toBeLessThan(hoursPay(290, own, 0)))
  })
  scenario('外場或二廚有一段沒人排，那一段算臨時工的錢', ({ given, when, then, and }) => {
    let gaps: [number, number][] = [], full = nightOf([], {}, 9, 0), half = full
    given('外場只排了早段', () => { gaps = gapsIn(['early']) })
    when('算那一晚的薪水', () => {
      const week = Array.from({ length: WEEK_DAYS }, (): Duty => 'all'), eve = week.map((): Duty => 'early')
      const two: Hand[] = [{ id: 'c1', role: 'chef', wage: 400 }, { id: 's1', role: 'server', wage: 300 }]
      full = nightOf(two, { c1: { week }, s1: { week } }, 9, 0)
      half = nightOf(two, { c1: { week }, s1: { week: eve } }, 9, 0)
    })
    then('缺的是 00:30 到打烊', () => expect(gaps).toEqual([[DUTY_HOURS.early[1], DUTY_HOURS.all[1]]]))
    and('都排滿時沒有臨時工', () => expect(full.temps).toEqual([]))
    and('只排早段時，外場有四小時是臨時工', () => expect(half.temps).toEqual([{ role: 'server', min: 240 }]))
  })
  scenario('同一時段排的人比位置多，多的人不算薪水，早段接晚段不算多', ({ when, then, and }) => {
    const wk = (d: Duty) => ({ week: Array.from({ length: WEEK_DAYS }, () => d) }), c = hands.filter((h) => h.role === 'chef')
    let split = nightOf([], {}, 9, 0), both = split
    when('兩個二廚一個早段一個晚段，另一晚兩個都整晚', () => { split = nightOf(c, { c1: wk('early'), c2: wk('late') }, 9, 0); both = nightOf(c, { c1: wk('all'), c2: wk('all') }, 9, 0) })
    then('早段接晚段沒有多的人', () => expect(split.over).toEqual([]))
    and('兩個都整晚，二廚多了一個', () => expect(both.over).toEqual(['chef']))
  })
  scenario('打平要幾位：薪水越高要越多位，每位留下越多要越少位', ({ then, and }) => {
    then('薪水 14,000 與 28,000、每位留下 370 元', () => expect(breakEven(28000, 370)).toBeGreaterThan(breakEven(14000, 370)))
    and('每位留下 500 元時比較少', () => expect(breakEven(14000, 500)).toBeLessThan(breakEven(14000, 370)))
    and('照最近幾晚的帳算每位留下多少、多晚收店', () => { const d = [day(1, 40), day(2, 40)]; expect(leavesEach(d)).toBeGreaterThan(300); expect(lateBy(d)).toBe(60) })
  })
})

feature('照人潮排七天', () => {
  const skies: Sky[] = ['clear', 'rain', 'clear', 'typhoon', 'cloudy', 'clear', 'rain']
  scenario('客人少的晚上少排人，每個人一週不超過五天', ({ when, then, and }) => {
    let week: Record<string, Duty[]> = {}
    const come = [44, 34, 44, 14, 44, 44, 34]
    when('照七天的來客排', () => { week = planWeek(hands, 20, come) })
    then('沒有人超過五天', () => { for (const h of hands) expect(week[h.id].filter((d) => d !== 'off').length).toBeLessThanOrEqual(NIGHTS_MOST) })
    and('颱風那晚的人比晴天少', () => {
      const on = (i: number) => hands.filter((h) => week[h.id][weekSlot(20 + i)] !== 'off').length
      expect(on(3)).toBeLessThan(on(0))
    })
    and('每晚都有一個二廚、一個外場整晚在', () => {
      for (let i = 0; i < WEEK_DAYS; i++) for (const role of ['chef', 'server'] as const) expect(hands.some((h) => h.role === role && week[h.id][weekSlot(20 + i)] === 'all')).toBe(true)
    })
  })
  scenario('櫃台只排一週裡來客最多的兩晚，由掌櫃顧；其他晚上有人結帳時，外場或內場過來收', ({ when, then, and }) => {
    let week: Record<string, Duty[]> = {}
    const come = [44, 34, 44, 30, 45, 46, 34], on = (id: string, i: number) => week[id][weekSlot(20 + i)] !== 'off'
    when('有一位掌櫃、一位收銀，照七天的來客排', () => { week = planWeek(hands, 20, come) })
    then('掌櫃兩晚，都是最忙的', () => { expect(come.map((_, i) => i).filter((i) => on('m1', i))).toEqual([4, 5]) })
    and('其他晚上櫃台不排人', () => { for (let i = 0; i < WEEK_DAYS; i++) expect(Number(on('m1', i)) + Number(on('r1', i))).toBe(i === 4 || i === 5 ? 1 : 0) })
    and('只有收銀時，那兩晚由收銀顧', () => { week = planWeek(hands.filter((h) => h.id !== 'm1'), 20, come); expect(come.map((_, i) => i).filter((i) => on('r1', i))).toEqual([4, 5]) })
    and('每晚估的來客都一樣時，固定是週五、週六，不會隨著日子往後挪', () => {
      const days = new Set([20, 21, 22, 23].flatMap((from) => [...tillNights(from, Array(WEEK_DAYS).fill(38))].map((d) => dateAt({ day: d, minute: 0 }).getDay())))
      expect([...days].sort()).toEqual([5, 6])
    })
  })
  scenario('自動經營同一天再排一次，什麼都不改', ({ then, and }) => {
    const again = (some: Hand[]) => {
      const mine = Object.fromEntries(some.map((h) => [h.id, { fatigue: 0 }])) as Record<string, Rota>, sky = (d: number) => skies[d - 20] ?? 'clear'
      const once = weekPlanned(mine, some, [], 20, sky, { hold: true })
      return [once, weekPlanned(once, some, [], 20, sky, { hold: true })]
    }
    then('人都夠的時候', () => { const [a, b] = again(hands); expect(b).toEqual(a) })
    and('沒有掌櫃也沒有收銀的時候', () => { const [a, b] = again(hands.filter((h) => h.role !== 'manager' && h.role !== 'cashier')); expect(b).toEqual(a) })
    and('只有一個二廚、一個外場的時候', () => { const [a, b] = again(hands.filter((h) => h.id === 'c1' || h.id === 's1')); expect(b).toEqual(a) })
  })
  scenario('新雇的人補進缺人的晚上，別人的班不動', ({ given, when, then, and }) => {
    let mine: Record<string, Rota> = none, after = mine
    const one = hands.filter((h) => h.id !== 'c2')
    given('只有一個二廚，排好七天，有兩晚沒二廚', () => {
      mine = weekPlanned(Object.fromEntries(one.map((h) => [h.id, { fatigue: 0 }])) as Record<string, Rota>, one, [], 20, fine)
      expect(mine.c1.week?.filter((d) => d === 'off').length).toBe(2)
    })
    when('再雇一個二廚', () => { after = weekPlanned({ ...mine, c2: { fatigue: 0 } }, hands, [], 20, fine, { only: ['c2'] }) })
    then('缺的兩晚都是新來的', () => { for (let s = 0; s < WEEK_DAYS; s++) if (mine.c1.week?.[s] === 'off') expect(after.c2.week?.[s]).toBe('all') })
    and('原本那些人的班一格都沒動', () => { for (const h of one) expect(after[h.id].week).toEqual(mine[h.id].week) })
  })
  scenario('自動經營排班時，玩家自己排的格子不動；玩家自己按「照人潮排七天」就全部重排', ({ given, when, then, and }) => {
    let mine: Record<string, Rota> = none, held = mine, fresh = mine
    given('玩家把 s1 第 21 天排成休假', () => { mine = { ...none, s1: ownDuty(none.s1, 21, 'off', 20) } })
    when('自動經營排一次，玩家再按一次', () => {
      held = weekPlanned(mine, hands, [], 20, (d) => skies[d - 20] ?? 'clear', { hold: true })
      fresh = weekPlanned(mine, hands, [], 20, (d) => skies[d - 20] ?? 'clear')
    })
    then('自動經營留著 s1 第 21 天的休假，也記得是玩家排的', () => { expect(dutyOf(held.s1, 21)).toBe('off'); expect(held.s1.own?.[weekSlot(21)]).toBe(true) })
    and('玩家按了之後，沒有一格還記成玩家排的', () => expect(fresh.s1.own).toBeUndefined())
  })
  scenario('營業中重排，今晚的班不動', ({ given, when, then, and }) => {
    const wk = (d: Duty) => Array.from({ length: WEEK_DAYS }, () => d)
    let mine: Record<string, Rota> = none, after = mine
    given('今晚 s4 排整晚，其他人都休', () => { mine = Object.fromEntries(hands.map((h) => [h.id, { fatigue: 0, week: wk(h.id === 's4' ? 'all' : 'off') }])) })
    when('營業中按「照人潮排七天」', () => { after = weekPlanned(mine, hands, [], 20, fine, { open: true }) })
    then('今晚還是只有 s4', () => expect(hands.filter((h) => dutyOf(after[h.id], 20) !== 'off').map((h) => h.id)).toEqual(['s4']))
    and('明晚排了一整組人', () => expect(hands.filter((h) => dutyOf(after[h.id], 21) !== 'off').length).toBeGreaterThanOrEqual(crewFor(FIRST.guests).length))
  })
  scenario('今晚的班抄到整週', ({ given, then }) => {
    let after: Record<string, Rota> = {}
    given('今晚 c1 早段、s1 晚段，其他人休', () => {
      const mine = Object.fromEntries(hands.map((h) => [h.id, { fatigue: 0, week: Array.from({ length: WEEK_DAYS }, (_, s): Duty => (s === weekSlot(20) ? (h.id === 'c1' ? 'early' : h.id === 's1' ? 'late' : 'off') : 'all')) }]))
      after = nightCopied(mine, 20)
    })
    then('七天都一樣', () => { for (let d = 20; d < 27; d++) { expect(dutyOf(after.c1, d)).toBe('early'); expect(dutyOf(after.s1, d)).toBe('late'); expect(dutyOf(after.k1, d)).toBe('off') } })
  })
})
