import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { fair, hireCap, hireWant, ROLES, type Role, type Worker } from '@/data/staff'
import { UI } from '@/data/i18n'
import { APPLICANTS, fillHires, makeCandidates, pickHires, seeded, valueOf, withRoles } from '@/game/staff/hiring'
import { CHANGE_MOST_MS, CHANGE_MS, changeSeen, changing, atCounter, COUNTER_MAX, COUNTER_SEATS, counterFits, counterOrder, counterPlaceFor, counterRoom, counterShift, openPlaces, seatFor, shiftRoom } from '@/game/staff/counterCrew'
import { crewChange, seatCrew, type Where } from '@/game/staff/handover'
import { AUTO_SHIFT, SHIFT_LEN, arrange, autoFrom, autoWants, perShift, type Shift } from '@/game/staff/shifts'
import { buyerIn, keeperIn, managerIn } from '@/game/stock/stocker'

// (item 1549, the owner's 「我看都有個"掌櫃"在處理進貨事宜，也算個職位是老闆的副手，上班時會在在收銀檯副位幫忙。」)
const manager = ROLES.grilledfish.find((r) => r.role === 'manager')!
const cashier = ROLES.grilledfish.find((r) => r.role === 'cashier')!
const seats = (crew: readonly { m: { id: string }; place: number }[]) => Object.fromEntries(crew.map((p) => [p.m.id, COUNTER_SEATS[p.place]]))
const M = { id: 'm', role: 'manager' as Role }, A = { id: 'a', role: 'cashier' as Role }

feature('掌櫃是老闆的副手：一間店一位（第 1549 項）', () => {
  scenario('掌櫃是一個真的職位', ({ then, and }) => {
    then('每間店的工作裡有掌櫃，排在最前面（老闆的副手）', () => { expect(ROLES.grilledfish[0].role).toBe('manager') })
    and('一間店只能請一位', () => { expect(hireCap(manager)).toBe(1); expect(manager.max).toBe(1) })
    and('一鍵徵人與自動經營也會補一位（第 1666 項）', () => { expect(hireWant(manager)).toBe(1) })
    and('其他工作照舊：收銀每班一位、其他請滿兩班', () => {
      expect(hireWant(cashier)).toBe(2)
      for (const r of ROLES.grilledfish) if (r.role !== 'manager' && r.role !== 'cashier') expect(hireWant(r)).toBe(r.max * 2)
    })
  })
  scenario('每天都有人來應徵掌櫃', ({ given, then, and }) => {
    given('剛開的店與來應徵的人', (w) => { w.people = makeCandidates('grilledfish', seeded(11)) })
    then('應徵掌櫃的至少四位，老中青都有', (w) => {
      const mine = w.people.filter((x: { role: string }) => x.role === 'manager')
      expect(mine.length).toBe(APPLICANTS.manager)
      expect(mine.length).toBeGreaterThanOrEqual(hireCap(manager) * 4)
      expect(new Set(mine.map((x: { look: { age: string } }) => x.look.age)).size).toBe(3)
    })
    and('一鍵徵人請一位掌櫃（第 1666 項）', (w) => {
      const hires = pickHires(w.people, ROLES.grilledfish.map((r) => ({ role: r.role, max: hireWant(r) })), {})
      expect(hires.filter((x) => x.role === 'manager').length).toBe(1)
    })
  })
  scenario('時薪比收銀高一點', ({ then, and }) => {
    then('一樣的手藝，掌櫃的時薪比收銀高', () => { for (const s of [0, 40, 75, 100]) expect(fair('manager', s)).toBeGreaterThan(fair('cashier', s)) })
    and('高的不多：手藝 75 時多一成以內', () => { expect(fair('manager', 75) / fair('cashier', 75)).toBeLessThan(1.15) })
  })
})

feature('櫃台兩個位子是收銀與掌櫃合用的：掌櫃坐副位（平板前的矮凳）（第 1549 項）', () => {
  scenario('有收銀時掌櫃坐副位，收銀坐收銀機', ({ then, and }) => {
    then('不管名單的先後，收銀坐收銀椅、掌櫃坐矮凳', () => {
      for (const want of [[M, A], [A, M]]) expect(seats(seatCrew(want))).toEqual({ a: 'chair', m: 'stool' })
    })
    and('副位的工作是他的：刷卡、接電話（外帶與外送平台的單）、遞外帶袋；收現金是收銀', () => {
      for (const j of ['card', 'phone', 'bag'] as const) expect(seatFor(j, true)).toBe('stool')
      expect(seatFor('cash', true)).toBe('chair')
    })
    and('開店前進門的先後，坐收銀機的先進來', () => { expect(counterOrder([M, A])).toEqual(['a', 'm']) })
  })
  scenario('只有掌櫃在櫃台時他坐收銀機，什麼都做', ({ then }) => {
    then('他坐收銀椅', () => { expect(seats(seatCrew([M]))).toEqual({ m: 'chair' }) })
  })
  scenario('收銀先下班，掌櫃遞補到收銀機', ({ given, when, then }) => {
    given('收銀與掌櫃都在座位上', (w) => {
      w.where = {} as Record<string, Where>
      w.crew = seatCrew([A, M])
      w.look = (want: { id: string; role: Role }[]) => { const r = crewChange(w.crew, want, (id) => w.where[id] ?? 'in'); w.crew = r.crew; return r }
    })
    when('收銀下班了，起身往外走', (w) => { w.where.a = 'going'; w.look([M]) })
    then('掌櫃換到收銀機', (w) => { expect(seats(w.crew).m).toBe('chair') })
  })
  scenario('營業中才請來的掌櫃：收銀在就坐副位，櫃台沒人就坐收銀機', ({ then, and }) => {
    then('收銀坐著時，他坐矮凳', () => {
      const r = crewChange(seatCrew([A]), [A, M], () => 'in')
      expect(seats(r.crew)).toEqual({ a: 'chair', m: 'stool' })
      expect(r.added.map((x) => x.id)).toEqual(['m'])
    })
    and('櫃台沒人時，他坐收銀椅', () => { expect(seats(crewChange([], [M], () => 'home').crew)).toEqual({ m: 'chair' }) })
    and('新來的位子照規則給：掌櫃旁邊有收銀就先矮凳，收銀先收銀椅，滿了就沒有', () => {
      expect(counterPlaceFor('manager', new Set(), true)).toBe(1)
      expect(counterPlaceFor('manager', new Set(), false)).toBe(0)
      expect(counterPlaceFor('cashier', new Set([0]), true)).toBe(1)
      expect(counterPlaceFor('cashier', new Set([0, 1]), true)).toBeNull()
    })
  })
  scenario('櫃台一班最多兩位（收銀與掌櫃合計）', ({ then, and }) => {
    then('掌櫃與收銀都算櫃台的人', () => { expect(atCounter('manager') && atCounter('cashier')).toBe(true); expect(atCounter('server')).toBe(false) })
    and('A 班已有兩位收銀，掌櫃排不進 A 班，排 B 班', () => {
      const hands = [{ role: 'cashier', shift: 'A' as Shift }, { role: 'cashier', shift: 'A' as Shift }]
      expect(counterFits(hands, 'A')).toBe(false)
      expect(counterShift('manager', hands, 'A')).toBe('B')
    })
    and('櫃台有空時掌櫃兩班都上（老闆的副手，天天在）', () => {
      expect(counterShift('manager', [{ role: 'cashier', shift: 'A' }, { role: 'cashier', shift: 'B' }], 'A')).toBe('both')
    })
    and('掌櫃兩班都在時，收銀每班只能再排一位', () => {
      const hands = [{ role: 'manager', shift: 'both' as Shift }, { role: 'cashier', shift: 'A' as Shift }]
      expect(counterShift('cashier', hands, 'A')).toBe('B')
      expect(counterShift('cashier', [...hands, { role: 'cashier', shift: 'B' as Shift }], 'A')).toBeNull()
    })
    and('兩班的櫃台都滿了，就不能再請收銀或掌櫃', () => {
      const full = [{ role: 'cashier', shift: 'both' as Shift }, { role: 'cashier', shift: 'both' as Shift }]
      expect(counterRoom('manager', full)).toBe(false)
      expect(counterRoom('cashier', [{ role: 'manager', shift: 'both' }, { role: 'cashier', shift: 'A' }, { role: 'cashier', shift: 'B' }])).toBe(false)
      expect(counterRoom('manager', [{ role: 'cashier', shift: 'A' }, { role: 'cashier', shift: 'B' }])).toBe(true)
    })
  })
  // (the owner, 2026-12-26, of the two faded places marked 已滿 beside the two cashiers: 「這個可以Remove」)
  scenario('人事那一條只留請得到人的空位，不畫「已滿」的（第 1982 項）', ({ given, when, then, and, but }) => {
    const open = (hands: { role: string; shift?: Shift }[], role = 'cashier', cap = 4) => openPlaces(role, cap - hands.filter((h) => h.role === role).length, hands)
    given('請了一位掌櫃（兩班都在）與兩班各一位收銀', (w) => {
      w.hands = [{ role: 'manager', shift: 'both' }, { role: 'cashier', shift: 'A' }, { role: 'cashier', shift: 'B' }] as { role: string; shift?: Shift }[]
    })
    then('收銀旁邊沒有空位', (w) => { expect(open(w.hands)).toBe(0) })
    when('一位收銀離職', (w) => { w.hands = w.hands.slice(0, 2) })
    then('空出一個位子，不是三個', (w) => { expect(open(w.hands)).toBe(1) })
    and('還沒請收銀時，掌櫃旁邊每班一個，共兩個', () => { expect(open([{ role: 'manager', shift: 'both' }])).toBe(2) })
    and('沒有掌櫃時，收銀可以請滿四位', () => {
      expect(open([])).toBe(4)
      expect(open([{ role: 'cashier', shift: 'A' }, { role: 'cashier', shift: 'A' }, { role: 'cashier', shift: 'B' }])).toBe(1)
    })
    and('四位收銀把櫃台坐滿了，掌櫃也沒有空位；有空就是一個', () => {
      expect(open([{ role: 'cashier', shift: 'A' }, { role: 'cashier', shift: 'A' }, { role: 'cashier', shift: 'B' }, { role: 'cashier', shift: 'B' }], 'manager', 1)).toBe(0)
      expect(open([{ role: 'cashier', shift: 'A' }], 'manager', 1)).toBe(1)
      expect(open([{ role: 'manager', shift: 'both' }], 'manager', 1)).toBe(0)
    })
    but('其他職位照舊：還缺幾位就幾個', () => {
      expect(openPlaces('server', 3, [])).toBe(3)
      expect(openPlaces('server', 0, [])).toBe(0)
      expect(openPlaces('server', -1, [])).toBe(0)
    })
  })
})

feature('進貨歸掌櫃：缺貨時他叫貨，貨到了他點貨，倉儲搬貨上架（第 1549 項）', () => {
  const staff = [{ id: 'k', role: 'stock' }, { id: 'm', role: 'manager' }]
  const hired = { k: {}, m: {} }
  scenario('掌櫃在店裡時，叫貨是他', ({ then, and, but }) => {
    then('兩位都在，叫貨的是掌櫃', () => { expect(buyerIn(staff, hired, { in: new Map([['k', 0], ['m', 0]]), out: new Set<string>() }, true)?.id).toBe('m') })
    and('倉儲還是倉儲（搬貨、上架、丟壞掉的）', () => { expect(keeperIn(staff, hired, { in: new Map([['k', 0], ['m', 0]]), out: new Set<string>() }, true)?.id).toBe('k') })
    but('掌櫃還沒來或已下班，照舊由倉儲叫貨', () => {
      expect(buyerIn(staff, hired, { in: new Map([['k', 0]]), out: new Set<string>() }, true)?.id).toBe('k')
      expect(buyerIn(staff, hired, { in: new Map([['k', 0], ['m', 0]]), out: new Set(['m']) }, true)?.id).toBe('k')
    })
    and('沒請掌櫃也沒有倉儲在，沒人叫貨（自動經營自己叫）', () => {
      expect(buyerIn(staff, {}, { in: new Map([['k', 0], ['m', 0]]), out: new Set<string>() }, true)).toBeUndefined()
      expect(managerIn(staff, hired, { in: new Map([['m', 0]]), out: new Set<string>() }, false)).toBeUndefined()
    })
  })
  scenario('自動經營的日誌用掌櫃的名字', ({ then, and }) => {
    then('請了掌櫃，日誌寫他的名字', () => {
      expect(UI.zh.autoRestock(1200, 0, '王大明')).toMatch(/^王大明：/)
      expect(UI.ja.autoOpen(0, '王大明')).toMatch(/^王大明：/)
      expect(UI.en.autoRota(0, 'Ken')).toMatch(/^Ken: /)
    })
    and('沒請掌櫃，照舊是自動經營的口吻', () => {
      expect(UI.zh.autoRestock(1200)).toMatch(/^掌櫃：/)
      expect(UI.ja.autoOpen()).toMatch(/^番頭：/)
      expect(UI.en.autoRota()).toMatch(/^Manager: /)
    })
    and('班表那句：掌櫃在時說「櫃台」', () => {
      expect(UI.zh.autoShifts('17:30', '19:30', '王大明', true)).toContain('櫃台 17:30')
      expect(UI.zh.autoShifts('17:30', '19:30')).toContain('收銀 17:30')
    })
  })
  scenario('自動排班：掌櫃兩班都上，收銀每班一位', ({ given, then, and }) => {
    given('掌櫃一位、收銀兩位', (w) => {
      const rota = (role: string, n: number, mgrs: number) => {
        const r = ROLES.grilledfish.find((x) => x.role === role)!, max = shiftRoom(role, r.max, mgrs)
        return arrange(Array.from({ length: n }, (_, i) => ({ id: `${role}${i}` })), perShift(n, max, Math.min(max, r.want ?? max)))
      }
      w.rota = { ...rota('manager', 1, 1), ...rota('cashier', 2, 1) }
      w.alone = rota('cashier', 1, 1)
    })
    then('掌櫃天天在，兩位收銀 A、B 各一班', (w) => { expect(w.rota).toEqual({ manager0: 'both', cashier0: 'A', cashier1: 'B' }) })
    and('收銀只有一位時兩班都上，櫃台每天兩位', (w) => { expect(w.alone).toEqual({ cashier0: 'both' }) })
    and('沒有掌櫃時照舊：收銀每班最多兩位', () => { expect(shiftRoom('cashier', COUNTER_MAX, 0)).toBe(COUNTER_MAX); expect(shiftRoom('server', 2, 1)).toBe(2) })
  })
  // (item 1842: in together at 17:30 and off home together at 01:30, the till had nobody at it as the shop closed)
  scenario('自動經營下收銀 18:00 進來，掌櫃 23:30 來接、做到關店（第 1842、1902 項）', ({ given, then, and }) => {
    given('當天收銀與掌櫃都有班', (w) => {
      const day = 1440, came = { a: day + 18 * 60, m: day + 23 * 60 + 30 }
      w.crew = [] as ReturnType<typeof seatCrew<{ id: string; role: Role }>>
      w.where = {} as Record<string, Where>
      // the list as the shop has it at that minute of the night (game/staff/shifts), put to the places as it changes (game/staff/handover)
      w.at = (min: number) => {
        const now = day + min, minute = min % 1440
        const want = [A, M].filter((x) => autoWants(x.role, minute, now >= came[x.id as 'a' | 'm'] ? came[x.id as 'a' | 'm'] : undefined, now, true))
        w.crew = crewChange(w.crew, want, (id) => w.where[id] ?? 'home').crew
        for (const p of w.crew) w.where[p.m.id] ??= 'in'
        return seats(w.crew)
      }
    })
    then('收銀先來，掌櫃等她下班了才來', () => { expect(autoFrom('cashier', true)).toBe(18 * 60); expect(autoFrom('manager', true)).toBe(23 * 60 + 30) })
    and('23:00 以前收銀一個人坐收銀機', (w) => { expect(w.at(18 * 60)).toEqual({ a: 'chair' }); expect(w.at(22 * 60 + 59)).toEqual({ a: 'chair' }) })
    and('23:00 收銀下班走出去，23:30 掌櫃來坐收銀機，坐到關店', (w) => {
      w.at(23 * 60)
      w.where.a = 'going'
      w.at(23 * 60 + 1)
      w.where.a = 'gone'
      expect(w.at(23 * 60 + 2)).toEqual({})
      expect(w.at(23 * 60 + 30)).toEqual({ m: 'chair' })
      expect(w.at(28 * 60 + 50)).toEqual({ m: 'chair' })
    })
    and('開店時說清楚誰幾點來', () => {
      expect(UI.zh.autoShifts('17:30', '19:30', '王大明', true, '21:00')).toBe('王大明：今天收銀 17:30、倉儲 19:30、掌櫃 21:00 上班，半夜人少再讓幾位先走')
      expect(UI.ja.autoShifts('17:30', '19:30', undefined, true, '21:00')).toBe('番頭：今日はレジ 17:30、仕入れ 19:30、番頭 21:00 から。夜中は何人か早上がりです')
      expect(UI.en.autoShifts('17:30', '19:30', undefined, true, '21:00')).toContain('till 17:30, stock 19:30, manager 21:00')
    })
    and('只有一位的時候，照舊只說那一位', () => {
      expect(UI.zh.autoShifts('17:30', '19:30', '王大明', true)).toContain('今天櫃台 17:30、倉儲 19:30 上班')
      expect(UI.zh.autoShifts('17:30', '19:30')).toContain('今天收銀 17:30、倉儲 19:30 上班')
    })
    and('只有掌櫃一位時，進來前不在，進來後八小時才走', () => {
      expect(autoWants('manager', 17 * 60, undefined, 0)).toBe(false)
      expect(autoWants('manager', 18 * 60, undefined, 0)).toBe(true)
      expect(autoWants('manager', 0, 100, 100 + SHIFT_LEN - 1)).toBe(true)
      expect(autoWants('manager', 0, 100, 100 + SHIFT_LEN)).toBe(false)
    })
  })
})

feature('舊存檔：沒有掌櫃這個職位的遊戲照樣讀得進來（第 1549 項）', () => {
  scenario('讀進舊的應徵名單', ({ given, when, then, and }) => {
    given('舊遊戲的應徵名單（沒有掌櫃）', (w) => { w.old = makeCandidates('grilledfish', seeded(3)).filter((x) => x.role !== 'manager') })
    when('讀進來時補上', (w) => { w.now = withRoles('grilledfish', w.old, 'm1549', seeded(4)) })
    then('原本的人都在、在前面、一個不少', (w) => { expect(w.now.slice(0, w.old.length)).toEqual(w.old) })
    and('補上應徵掌櫃的人，名字與編號不跟原本的重複', (w) => {
      const added = w.now.slice(w.old.length)
      expect(added.length).toBe(APPLICANTS.manager)
      expect(added.every((x: { role: string }) => x.role === 'manager')).toBe(true)
      expect(new Set(w.now.map((x: { id: string }) => x.id)).size).toBe(w.now.length)
      expect(new Set(w.now.map((x: { zh: string }) => x.zh)).size).toBe(w.now.length)
    })
    and('再讀一次不會再補', (w) => { expect(withRoles('grilledfish', w.now, 'm1549', seeded(5))).toBe(w.now) })
  })
})

// (item 1666, the owner's 「自動模式下也得補掌櫃」: the auto-run fills the manager's place as it fills the rest, and the one-click hiring with it, by the
// same rule; under the auto-run's rota he's on both shifts, so he's taken on only with room for him on both at the counter)
feature('自動經營也補掌櫃（第 1666 項）', () => {
  const people = makeCandidates('grilledfish', seeded(11))
  const best = (role: Role) => people.filter((x) => x.role === role).sort((a, b) => valueOf(b) - valueOf(a))
  const hiredAs = (...hs: [Worker, Shift][]) => Object.fromEntries(hs.map(([x, shift]) => [x.id, { shift }]))
  const fill = (hired: Record<string, { shift?: Shift }>) => fillHires(people, ROLES.grilledfish, hired)
  const roleCount = (hs: Worker[], role: Role) => hs.filter((x) => x.role === role).length
  scenario('自動經營補人時，掌櫃空著也會補一位', ({ given, when, then, and }) => {
    given('剛開的店，一位都還沒請', (w) => { w.hired = {} })
    when('自動經營照兩班的份量補人', (w) => { w.hires = fill(w.hired) })
    then('掌櫃補了一位，是應徵掌櫃的人裡最划算的', (w) => { expect(w.hires.filter((x: Worker) => x.role === 'manager').map((x: Worker) => x.id)).toEqual([best('manager')[0].id]) })
    and('其他工作照舊：收銀每班一位，其他請滿兩班', (w) => {
      for (const r of ROLES.grilledfish) if (r.role !== 'manager') expect(roleCount(w.hires, r.role)).toBe(r.role === 'cashier' ? 2 : r.max * 2)
    })
  })
  scenario('已經有掌櫃就不再補', ({ given, when, then }) => {
    given('掌櫃已經請了，兩班都上', (w) => { w.hired = hiredAs([best('manager')[0], 'both']) })
    when('自動經營再補人', (w) => { w.hires = fill(w.hired) })
    then('不會請第二位掌櫃', (w) => { expect(roleCount(w.hires, 'manager')).toBe(0) })
  })
  scenario('櫃台兩班都滿了（店主自己多請了收銀）：掌櫃不補，也不把人塞進櫃台', ({ given, when, then, and }) => {
    given('四位收銀，A、B 班各兩位', (w) => { const c = best('cashier'); w.hired = hiredAs([c[0], 'A'], [c[1], 'A'], [c[2], 'B'], [c[3], 'B']) })
    when('自動經營補人', (w) => { w.hires = fill(w.hired) })
    then('沒有請掌櫃', (w) => { expect(roleCount(w.hires, 'manager')).toBe(0) })
    and('也沒有多請收銀', (w) => { expect(roleCount(w.hires, 'cashier')).toBe(0) })
  })
  scenario('櫃台只有一班有空：掌櫃要兩班都上，等排好班再補', ({ given, when, then, and }) => {
    given('兩位收銀都排在 A 班（A 班兩位滿了，B 班沒人）', (w) => { w.c = best('cashier'); w.hired = hiredAs([w.c[0], 'A'], [w.c[1], 'A']) })
    when('自動經營補人', (w) => { w.hires = fill(w.hired) })
    then('掌櫃先不補', (w) => { expect(roleCount(w.hires, 'manager')).toBe(0) })
    and('排班把兩位收銀分成 A、B 各一位以後，掌櫃就補上', (w) => { expect(roleCount(fill(hiredAs([w.c[0], 'A'], [w.c[1], 'B'])), 'manager')).toBe(1) })
  })
  scenario('只有一位收銀、兩班都上：先補第二位收銀，掌櫃等排好班再補', ({ given, when, then, and }) => {
    given('一位收銀兩班都上', (w) => { w.c = best('cashier'); w.hired = hiredAs([w.c[0], 'both']) })
    when('自動經營補人', (w) => { w.hires = fill(w.hired) })
    then('補一位收銀（每班一位）', (w) => { expect(roleCount(w.hires, 'cashier')).toBe(1) })
    and('掌櫃先不補（先補他，第二位收銀就排不進櫃台，那位收銀得天天上班）', (w) => { expect(roleCount(w.hires, 'manager')).toBe(0) })
    and('排好班（收銀 A、B 各一位）後掌櫃就補上', (w) => {
      const c2 = w.hires.find((x: Worker) => x.role === 'cashier')
      expect(roleCount(fill(hiredAs([w.c[0], 'A'], [c2, 'B'])), 'manager')).toBe(1)
    })
  })
  scenario('收銀下班交給掌櫃：不再接下一位結帳，客人等一下，不另外叫外場過來', ({ given, when, then, and }) => {
    given('收銀手上這筆結完，正要讓掌櫃接手', (w) => { w.c = { at: -1e9, from: -1e9 }; expect(changing(w.c, 0)).toBe(false) })
    when('交班的那幾秒', (w) => { for (let ms = 1000; ms <= 7000; ms += 16) changeSeen(w.c, ms) })
    then('正在交班，不叫外場', (w) => { expect(changing(w.c, 7000)).toBe(true); expect(changing(w.c, 7000 + CHANGE_MS - 1)).toBe(true) })
    and('掌櫃坐好以後就照常', (w) => { expect(changing(w.c, 7000 + CHANGE_MS)).toBe(false) })
    and('拖太久（掌櫃還在講電話）就叫外場來結帳', (w) => { for (let ms = 20000; ms <= 20000 + CHANGE_MOST_MS; ms += 16) changeSeen(w.c, ms); expect(changing(w.c, 20000 + CHANGE_MOST_MS)).toBe(false) })
  })
})
