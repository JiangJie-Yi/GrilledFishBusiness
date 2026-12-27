import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import type { DayRecord } from '@/game/money/daySummary'
import { breakEven, crewFor, crewOn, hoursPay, expectGuests, FIRST, gapsIn, leavesEach, lateBy, MID_AT, NIGHTS_MOST, nightCopied, nightOf, planWeek, seatHours, STOCK_AT, tillNights, weekPlanned, type Hand } from '@/game/staff/rotaPlan'
import { PEAK } from '@/game/staff/rotaView'
import { DUTY_HOURS, dutyOf, hoursFor, ownDuty, WEEK_DAYS, weekSlot, type Duty, type Rota, type Span } from '@/game/staff/shifts'
import { PREP_PAID } from '@/game/world/hours'
import { dateAt } from '@/game/world/clock'
import type { Sky } from '@/game/world/weather'

const day = (d: number, guests: number, more: Partial<DayRecord> = {}): DayRecord => ({ day: d, revenue: guests * 600, profit: -5000, guests, stars: 4, best: null, wage: 20000, late: 60, ...more }) as DayRecord
const fine = (): Sky => 'clear'
const dutyPay = (wage: number, duty: Duty, late: number, rest?: Span) => hoursPay(wage, hoursFor(duty), late, rest)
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
    const meal: Span = [22 * 60, 22 * 60 + 45], prep = PREP_PAID / 60
    when('時薪 300，早班、晚班、整晚各排一次，準時收店，中間沒休息', () => { early = dutyPay(300, 'early', 0); late = dutyPay(300, 'late', 0); all = dutyPay(300, 'all', 0) })
    then('休假不用付', () => expect(dutyPay(300, 'off', 90)).toBe(0))
    and('早班是 45 分備料加八小時，其中兩個半小時是夜間、最後 45 分是加班', () => expect(early).toBeCloseTo(300 * (prep + 8 + 2.5 * 0.25 + prep * 0.25), 0))
    and('中間休息 45 分的話，剛好做滿八小時：沒有加班，休息那段不算錢', () => expect(dutyPay(300, 'early', 0, meal)).toBeCloseTo(300 * (8 + 1.75 * 0.25), 0))
    and('晚班八小時，其中六個半小時是夜間', () => expect(late).toBeCloseTo(300 * (8 + 6.5 * 0.25), 0))
    and('整晚是備料加十二小時，八小時以後再加加班的', () => expect(all).toBeCloseTo(300 * (prep + 12 + 6.5 * 0.25 + (prep + 4) * 0.25), 0))
    and('晚收一小時，晚班和整晚多付，早班不變', () => { expect(dutyPay(300, 'late', 60)).toBeGreaterThan(late); expect(dutyPay(300, 'early', 60)).toBe(early) })
  })
  scenario('估一晚的薪水時，各人的休息已經扣掉', ({ when, then }) => {
    const wk = (d: Duty) => ({ week: Array.from({ length: WEEK_DAYS }, () => d) }), two = hands.filter((h) => h.id === 'c1' || h.id === 'u1'), floor = hands.filter((h) => h.id === 's1' || h.id === 's2')
    let night = nightOf([], {}, 9, 0)
    when('二廚早班、三廚晚班，外場也一早一晚', () => { night = nightOf([...two, ...floor], { c1: wk('early'), u1: wk('late'), s1: wk('early'), s2: wk('late') }, 9, 0) })
    then('比不休息的薪水少四份 45 分鐘', () => {
      const without = dutyPay(400, 'early', 0) + dutyPay(290, 'late', 0) + dutyPay(300, 'early', 0) + dutyPay(300, 'late', 0)
      expect(night.temps).toEqual([])
      expect(without - night.pay).toBeGreaterThan((400 + 290 + 300 + 300) * 0.75)
    })
  })
  scenario('外場或二廚有一段沒人排，那一段算臨時工的錢', ({ given, when, then, and }) => {
    let gaps: [number, number][] = [], full = nightOf([], {}, 9, 0), half = full
    given('外場只排了早班', () => { gaps = gapsIn([DUTY_HOURS.early]) })
    when('算那一晚的薪水', () => {
      const week = Array.from({ length: WEEK_DAYS }, (): Duty => 'all'), eve = week.map((): Duty => 'early')
      const two: Hand[] = [{ id: 'c1', role: 'chef', wage: 400 }, { id: 's1', role: 'server', wage: 300 }]
      full = nightOf(two, { c1: { week }, s1: { week } }, 9, 0)
      half = nightOf(two, { c1: { week }, s1: { week: eve } }, 9, 0)
    })
    then('缺的是 00:30 到打烊', () => expect(gaps).toEqual([[DUTY_HOURS.early[1], DUTY_HOURS.all[1]]]))
    and('都排滿時沒有臨時工', () => expect(full.temps).toEqual([]))
    and('只排早班時，外場有四小時是臨時工', () => expect(half.temps).toEqual([{ role: 'server', min: 240 }]))
  })
  // (item 1975) the kitchen's two stand in for each other
  scenario('二廚下班以後三廚頂上，不用請臨時工', ({ when, then, and }) => {
    const wk = (d: Duty) => ({ week: Array.from({ length: WEEK_DAYS }, () => d) }), four = hands.filter((h) => ['c1', 'u1', 's1'].includes(h.id))
    let night = nightOf([], {}, 9, 0), alone = night
    when('二廚早班、三廚晚班；另一晚三廚休假', () => {
      night = nightOf(four, { c1: wk('early'), u1: wk('late'), s1: wk('all') }, 9, 0)
      alone = nightOf(four, { c1: wk('early'), u1: wk('off'), s1: wk('all') }, 9, 0)
    })
    then('整晚廚房都有人', () => expect(night.temps).toEqual([]))
    and('三廚休假那晚，00:30 以後請一位臨時工', () => expect(alone.temps).toEqual([{ role: 'chef', min: 240 }]))
  })
  scenario('位置滿了，多的那位等前面的人下班才進來，薪水從那時算', ({ when, then, and }) => {
    let hours = new Map<string, Span>()
    when('外場兩個位置，排了早班、中班、晚班三個人', () => {
      hours = seatHours([{ id: 's1', role: 'server', duty: 'early' }, { id: 's2', role: 'server', duty: 'mid' }, { id: 's3', role: 'server', duty: 'late' }])
    })
    then('早班與中班照時間來', () => { expect(hours.get('s1')).toEqual(DUTY_HOURS.early); expect(hours.get('s2')).toEqual(DUTY_HOURS.mid) })
    and('晚班的 00:30 早班走了才進來，做到打烊', () => expect(hours.get('s3')).toEqual([DUTY_HOURS.early[1], DUTY_HOURS.late[1]]))
    and('等到只剩不到兩小時就不用來了', () => expect(seatHours([{ id: 'c1', role: 'chef', duty: 'all' }, { id: 'c2', role: 'chef', duty: 'late' }]).has('c2')).toBe(false))
  })
  scenario('同一時段排的人比位置多，多的人不算薪水，早班接晚班不算多', ({ when, then, and }) => {
    const wk = (d: Duty) => ({ week: Array.from({ length: WEEK_DAYS }, () => d) }), c = hands.filter((h) => h.role === 'chef')
    let split = nightOf([], {}, 9, 0), both = split
    when('兩個二廚一個早班一個晚班，另一晚兩個都整晚', () => { split = nightOf(c, { c1: wk('early'), c2: wk('late') }, 9, 0); both = nightOf(c, { c1: wk('all'), c2: wk('all') }, 9, 0) })
    then('早班接晚班沒有多的人', () => expect(split.over).toEqual([]))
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
    // (item 1975, the owner's 「基本工時為8H」)
    const spans = (i: number, roles: readonly string[]) => hands.flatMap((h) => { const s = roles.includes(h.role) && hoursFor(week[h.id][weekSlot(20 + i)]); return s ? [s] : [] })
    and('每晚從開門到收店，廚房與外場都有人', () => {
      for (let i = 0; i < WEEK_DAYS; i++) for (const roles of [['chef', 'sous'], ['server']]) expect(gapsIn(spans(i, roles))).toEqual([])
    })
    and('人夠的時候，除了掌櫃沒有人排整晚：一班八小時', () => { for (const h of hands) if (h.role !== 'manager') expect(week[h.id]).not.toContain('all') })
    and('客人多的晚上，尖峰從頭到尾外場有兩個人', () => {
      for (let i = 0; i < WEEK_DAYS; i++) if (come[i] >= MID_AT) for (let m = PEAK[0]; m < PEAK[1]; m += 30) expect(spans(i, ['server']).filter(([a, b]) => m >= a && m < b).length).toBeGreaterThanOrEqual(2)
    })
  })
  scenario('一個工作只雇到兩個人時，忙的晚上兩個都來，其他晚上一個人做整晚，沒有一晚沒有自己人', ({ given, when, then, and }) => {
    let week: Record<string, Duty[]> = {}, few: Hand[] = []
    given('二廚、三廚各一位，外場兩位', () => { few = hands.filter((h) => ['c1', 'u1', 's1', 's2'].includes(h.id)) })
    when('照七天的來客排', () => { week = planWeek(few, 20, [44, 34, 44, 30, 45, 46, 34]) })
    const on = (i: number, ids: string[]) => ids.map((id) => week[id][weekSlot(20 + i)]).filter((d) => d !== 'off')
    then('最忙的三晚，廚房與外場都是一早一晚', () => { for (const i of [0, 4, 5]) for (const ids of [['c1', 'u1'], ['s1', 's2']]) expect(on(i, ids).sort()).toEqual(['early', 'late']) })
    and('其他四晚各是一個人整晚', () => { for (const i of [1, 2, 3, 6]) for (const ids of [['c1', 'u1'], ['s1', 's2']]) expect(on(i, ids)).toEqual(['all']) })
    and('一週還是不超過五天', () => { for (const h of few) expect(week[h.id].filter((d) => d !== 'off').length).toBeLessThanOrEqual(NIGHTS_MOST) })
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
  // (item 1965: his two hours' work of the eight he's paid for)
  scenario('倉儲一週四晚：不會連著兩晚沒有人補貨，客人多的晚上一定有', ({ when, then, and, but }) => {
    let week: Record<string, Duty[]> = {}
    const has = (from: number, come: readonly number[], days: DayRecord[] = [day(1, 38)]) => {
      const mine = weekPlanned(none, hands, days, from, fine)
      week = planWeek(hands, from, come)
      return { plan: come.map((_, i) => hands.some((h) => h.role === 'stock' && week[h.id][weekSlot(from + i)] !== 'off')), auto: come.map((_, i) => hands.some((h) => h.role === 'stock' && dutyOf(mine[h.id], from + i) !== 'off')) }
    }
    const plain = Array<number>(WEEK_DAYS).fill(38), date = (d: number) => dateAt({ day: d, minute: 0 }).getDay()
    let on: boolean[] = []
    when('平常的一週，從任何一天開始排', () => { on = has(20, plain).plan })
    then('都是同樣的四晚：週一、三、五、六', () => {
      expect(on.filter(Boolean).length).toBe(4)
      for (let from = 20; from < 27; from++) { const x = has(from, plain); for (const k of ['plan', 'auto'] as const) expect(x[k].flatMap((y, i) => (y ? [date(from + i)] : [])).sort()).toEqual([1, 3, 5, 6]) }
    })
    and('一週接一週，沒有連著兩晚沒有倉儲', () => { const two = [...on, ...on]; for (let i = 1; i < two.length; i++) expect(two[i] || two[i - 1]).toBe(true) })
    but(`估到 ${MID_AT} 位以上的晚上，哪一天都有`, () => { for (let d = 20; d < 27; d++) expect(crewOn(d, MID_AT).some((n) => n.role === 'stock')).toBe(true) })
    and('第一次開店，飲料櫃是空的，一定有', () => {
      for (let from = 20; from < 27; from++) { const x = has(from, plain, []); expect(x.auto[0]).toBe(true) }
    })
    and('颱風夜客人很少，不叫', () => { for (let d = 20; d < 27; d++) expect(crewOn(d, STOCK_AT - 1).some((n) => n.role === 'stock')).toBe(false) })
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
  scenario('新雇的人接回別人頂替的班，其他人的班不動', ({ given, when, then, and }) => {
    let mine: Record<string, Rota> = none, after = mine
    const one = hands.filter((h) => h.id !== 'c2'), stood: number[] = []
    given('只有一個二廚，排好七天，他休的兩晚由三廚開門', () => {
      mine = weekPlanned(Object.fromEntries(one.map((h) => [h.id, { fatigue: 0 }])) as Record<string, Rota>, one, [], 20, fine)
      for (let s = 0; s < WEEK_DAYS; s++) if (mine.u1.week![s] === 'early' || mine.u2.week![s] === 'early') stood.push(s)
      expect(stood.length).toBe(2)
      for (const s of stood) expect(mine.c1.week![s]).toBe('off')
    })
    when('再雇一個二廚', () => { after = weekPlanned({ ...mine, c2: { fatigue: 0 } }, hands, [], 20, fine, { only: ['c2'] }) })
    then('那兩晚開門的是新來的二廚，三廚不用再頂', () => { for (const s of stood) { expect(after.c2.week![s]).toBe('early'); expect([after.u1.week![s], after.u2.week![s]].sort()).toEqual(['late', 'off']) } })
    and('其他人的班一格都沒動', () => { for (const h of one) if (h.role !== 'sous') expect(after[h.id].week).toEqual(mine[h.id].week) })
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
    and('明晚排了一整組人', () => expect(hands.filter((h) => dutyOf(after[h.id], 21) !== 'off').length).toBeGreaterThanOrEqual(crewOn(21, FIRST.guests).length))
  })
  scenario('今晚的班抄到整週', ({ given, then }) => {
    let after: Record<string, Rota> = {}
    given('今晚 c1 早班、s1 晚班，其他人休', () => {
      const mine = Object.fromEntries(hands.map((h) => [h.id, { fatigue: 0, week: Array.from({ length: WEEK_DAYS }, (_, s): Duty => (s === weekSlot(20) ? (h.id === 'c1' ? 'early' : h.id === 's1' ? 'late' : 'off') : 'all')) }]))
      after = nightCopied(mine, 20)
    })
    then('七天都一樣', () => { for (let d = 20; d < 27; d++) { expect(dutyOf(after.c1, d)).toBe('early'); expect(dutyOf(after.s1, d)).toBe('late'); expect(dutyOf(after.k1, d)).toBe('off') } })
  })
})
