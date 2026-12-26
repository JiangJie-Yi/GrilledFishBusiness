import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { AWAY_MOST, BACK_BEFORE, BREAK_HELD, BREAKS_FROM, BUSY_HELD, breakFor, breakPlan, breaksNow, LAST_LOOK, OUT_LEAST, STAY_MOST, staysTill, TOO_BUSY, type BreakBook } from '@/game/staff/mealBreak'
import { crewFor, seatHours } from '@/game/staff/rotaPlan'
import { DUTY_HOURS, WALK_IN, type Duty, type Span } from '@/game/staff/shifts'
import type { Role } from '@/data/staff'

type Down = { id: string; role: Role; duty: Duty }
const down = (id: string, role: Role, duty: Duty): Down => ({ id, role, duty })
const planOf = (on: readonly Down[]) => breakPlan(on, seatHours(on))
const book = (): BreakBook => ({ day: -1, out: new Map(), had: new Set() })
const over = (a: Span, b: Span) => a[0] < b[1] && b[0] < a[1]
const both = (a: Span, b: Span) => Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0]))
/** a busy night's crew, each with a name of their own (二廚、三廚、外場 1–3、倉儲、掌櫃) */
const FULL = crewFor(44, true).map((n, i) => down(`${n.role}${i}`, n.role, n.duty))

// (item 1975, the owner's 「基本工時為8H」: a break in the middle of a shift, as Japan's labour law has it, item 1975's sources in docs/DETAILS.md)
feature('一班中間輪流出去吃飯休息（第 1975 項）', () => {
  scenario('休息多久照日本的勞動基準法', ({ then, and }) => {
    then('8 小時的班休 45 分鐘', () => { for (const d of ['early', 'mid', 'late'] as const) expect(breakFor(DUTY_HOURS[d])).toBe(45) })
    and('掌櫃 12 小時，休 1 小時', () => { expect(breakFor(DUTY_HOURS.all)).toBe(60) })
    and('6 小時以內的不休', () => { expect(breakFor([18 * 60, 24 * 60])).toBe(0) })
  })
  scenario('尖峰過了才開始輪，同一個工作一次只走一個，店裡同時最多兩個人不在', ({ given, when, then, and }) => {
    given('一個客人多的晚上，七個人在班', (w) => { expect(FULL.length).toBe(7); w.on = FULL })
    when('排各人的休息', (w) => { w.plan = planOf(w.on) })
    then('六個人都排到了；第三位外場要等早班走了才進來，只做四小時，不用休', (w) => { expect(FULL.filter((h) => !w.plan.has(h.id)).map((h) => [h.role, h.duty])).toEqual([['server', 'late']]) })
    and('22:00 以前沒有人休息', (w) => { for (const [from] of w.plan.values()) expect(from).toBeGreaterThanOrEqual(BREAKS_FROM) })
    and('廚房的兩個人、外場的幾個人，時間都不重疊', (w) => {
      const sides: Role[][] = [['chef', 'sous'], ['server']]
      for (const side of sides) {
        const mine = FULL.filter((h) => side.includes(h.role) && w.plan.has(h.id)).map((h) => w.plan.get(h.id) as Span)
        for (let i = 0; i < mine.length; i++) for (let k = i + 1; k < mine.length; k++) expect(over(mine[i], mine[k])).toBe(false)
      }
    })
    and('任何一刻最多兩個人在外面', (w) => {
      for (let m = BREAKS_FROM; m < 29 * 60; m += 5) expect([...w.plan.values()].filter(([a, b]: Span) => m >= a && m < b).length).toBeLessThanOrEqual(AWAY_MOST)
    })
    // (item 1975: a cook and a server off together twice over, there was one on the floor and nobody to spare from half past ten till one)
    and('外場有人出去的時候，廚房盡量都在：重疊的加起來不到一小時（以前一次就是一小時半）', (w) => {
      const of = (side: Role[]) => FULL.filter((h) => side.includes(h.role) && w.plan.has(h.id)).map((h) => w.plan.get(h.id) as Span)
      let n = 0
      for (const a of of(['server'])) for (const b of of(['chef', 'sous'])) n += both(a, b)
      expect(n).toBeLessThanOrEqual(40)
    })
    and('掌櫃等外場都回來、晚班的也接好位置了才去：她不在時是外場在結帳', (w) => {
      const m = w.plan.get(FULL.find((h) => h.role === 'manager')!.id) as Span, late = FULL.find((h) => h.role === 'server' && h.duty === 'late')!
      for (const h of FULL) if (h.role === 'server' && w.plan.has(h.id)) expect(over(m, w.plan.get(h.id))).toBe(false)
      expect(m[0]).toBeGreaterThanOrEqual(seatHours(FULL).get(late.id)![0] + 45)
    })
    and('都是上班兩小時以後、下班一小時以前', (w) => {
      const hours = seatHours(FULL)
      for (const [id, [a, b]] of w.plan as Map<string, Span>) { const s = hours.get(id)!; expect(a).toBeGreaterThanOrEqual(s[0] + 120); expect(b).toBeLessThanOrEqual(s[1] - 60) }
    })
  })
  scenario('沒有人可以頂的時候不出去（在店裡吃幾口，那段照算薪水）', ({ then, and }) => {
    then('廚房整晚只有一位二廚、外場只有一位：都不排', () => { expect(planOf([down('c', 'chef', 'all'), down('s', 'server', 'all')]).size).toBe(0) })
    and('多一位三廚晚班，二廚就能在他來了以後去', () => {
      const plan = planOf([down('c', 'chef', 'all'), down('u', 'sous', 'late')])
      expect([...plan.keys()].sort()).toEqual(['c', 'u'])
      expect(plan.get('c')![0]).toBeGreaterThanOrEqual(DUTY_HOURS.late[0])
    })
    and('收銀與倉儲不用等人頂', () => { expect(planOf([down('r', 'cashier', 'early'), down('k', 'stock', 'mid')]).size).toBe(2) })
  })
  // (item 1975: counted from out of the door till called in again, each way's walk of a quarter of an hour and more besides, 45 minutes were an hour and ten)
  scenario('時間到了收完手邊的事才走；從離開位置算起，45 分鐘後人已經回到位置上', ({ given, when, then, and }) => {
    const on = [down('c', 'chef', 'early'), down('u', 'sous', 'late')], plan = planOf(on), due = 7 * 1440 + plan.get('c')![0]
    given('二廚與三廚都在店裡', (w) => { w.book = book(); w.at = { c: 'in', u: 'in' }; w.look = (t: number) => breaksNow(w.book, on, seatHours(on), plan, t, 7, (id) => w.at[id]) })
    when('二廚的時間還差一分鐘', (w) => { w.look(due - 1) })
    then('他還在做', (w) => { expect(w.book.out.size).toBe(0) })
    and('時間到，他先收手邊的事', (w) => { expect(w.look(due)).toBe(true); expect(w.book.out.has('c')).toBe(true); expect(w.look(due + 5)).toBe(false) })
    and('五分鐘後離開位置，從那時開始算（不計薪也從那時開始）', (w) => { w.at.c = 'going'; w.look(due + 6); expect(w.book.out.get('c')).toMatchObject({ left: due + 6 }); w.at.c = 'out'; w.look(due + 14) })
    and('扣掉走回來的時間，提早叫他', (w) => { w.look(due + 6 + 45 - WALK_IN - 1); expect(w.book.out.has('c')).toBe(true); w.look(due + 6 + 45 - WALK_IN); expect(w.book.out.has('c')).toBe(false) })
    and('回來以後換三廚去，二廚今晚不再休第二次', (w) => {
      w.at.c = 'else'; w.look(due + 40); expect(w.book.out.size).toBe(0)
      w.at.c = 'in'; w.look(due + 52); expect([...w.book.out.keys()]).toEqual(['u'])
      w.at.u = 'out'; w.look(due + 53); w.look(due + 53 + 45); expect(w.book.out.size).toBe(0)
    })
  })
  scenario('走出去的路上耽擱了，也在外面待一下才叫回來', ({ given, then, and }) => {
    const on = [down('c', 'chef', 'early'), down('u', 'sous', 'late')], plan = planOf(on), due = plan.get('c')![0]
    given('二廚離開位置，讓了半天路才走出門', (w) => {
      w.book = book(); w.at = { c: 'in', u: 'in' }; w.look = (t: number) => breaksNow(w.book, on, seatHours(on), plan, t, 0, (id) => w.at[id])
      w.look(due); w.at.c = 'going'; w.look(due + 1); w.look(due + 30); expect(w.book.out.has('c')).toBe(true)
      w.at.c = 'out'; w.look(due + 31)
    })
    then('不會一出門就叫他回來', (w) => { w.look(due + 31 + OUT_LEAST - 1); expect(w.book.out.has('c')).toBe(true) })
    and('過一會兒才叫', (w) => { w.look(due + 31 + OUT_LEAST); expect(w.book.out.has('c')).toBe(false) })
  })
  // (item 1975: held as long as it was busy, two of the seven had one in a whole night: it's that busy from the opening till closing time)
  scenario('店裡最忙的時候晚一點走，不會整晚沒得休', ({ given, when, then, and, but }) => {
    const on = [down('c', 'chef', 'early'), down('u', 'sous', 'late'), down('m', 'manager', 'all')], plan = planOf(on), due = plan.get('m')![0]
    given('掌櫃的時間到了，等著的菜與髒盤一堆，她晚一點去也來得及', (w) => { w.book = book(); w.look = (t: number, busy: number) => breaksNow(w.book, on, seatHours(on), new Map([['m', plan.get('m')!]]), t, 0, () => 'in', busy) })
    when('看一眼', (w) => { w.look(due, 1) })
    then('她先不走', (w) => { expect(w.book.out.size).toBe(0) })
    and('鬆一點就去', (w) => { w.look(due + 12, TOO_BUSY - 0.1); expect(w.book.out.has('m')).toBe(true) })
    and('另一晚一直忙：過了二十分鐘還是去', (w) => {
      w.book = book()
      for (let t = due; t < due + BUSY_HELD; t++) w.look(t, 1)
      expect(w.book.out.has('m')).toBe(false)
      w.look(due + BUSY_HELD, 1); expect(w.book.out.has('m')).toBe(true)
    })
    but('再不去就沒得休的，不等：早班的二廚 22:45 前不走，下班前就回不來了', (w) => {
      const only = breakPlan([on[0], on[1]], seatHours(on)), c = only.get('c')![0]
      w.book = book(); breaksNow(w.book, on, seatHours(on), only, c, 0, () => 'in', 1)
      expect(w.book.out.has('c')).toBe(true)
    })
  })
  scenario('前一位還沒回到位置上，下一位先不走；等到快來不及了才走', ({ given, when, then, and }) => {
    const on = [down('a', 'server', 'early'), down('b', 'server', 'mid'), down('m', 'manager', 'all')], hours = seatHours(on), plan = new Map([['m', planOf(on).get('m')!]]), due = plan.get('m')![0]
    given('外場的一位休息回來了，還在走進來的路上', (w) => {
      w.at = { a: 'in', b: 'else', m: 'in' }; w.book = { day: 0, out: new Map(), had: new Set(['a', 'b']) }
      w.look = (t: number) => breaksNow(w.book, on, hours, plan, t, 0, (id) => w.at[id])
    })
    when('掌櫃的時間到了', (w) => { w.look(due) })
    then('她先不走：外場少一位，不能再少人結帳', (w) => { expect(w.book.out.size).toBe(0) })
    and('他回到位置上，她才去', (w) => { w.at.b = 'in'; w.look(due + 9); expect([...w.book.out.keys()]).toEqual(['m']) })
    and('另一晚外場一直少人：她最晚也來得及在下班一小時前回來的時候去', (w) => {
      const last = DUTY_HOURS.all[1] - BACK_BEFORE - 60 - LAST_LOOK
      w.at.a = 'else'; w.book = { day: 0, out: new Map(), had: new Set(['a', 'b']) }
      const late = [on[2], down('l', 'server', 'late')], plan2 = new Map([['m', plan.get('m')!]]), look = (t: number) => breaksNow(w.book, late, seatHours(late), plan2, t, 0, (id) => (id === 'l' ? 'else' : 'in'))
      for (let t = due; t < last; t++) look(t)
      expect(w.book.out.size).toBe(0)
      look(last); expect(w.book.out.has('m')).toBe(true)
    })
  })
  scenario('忙了一整晚，要休息的六個人還是每一位都休到，外場與廚房一直有人', ({ given, when, then, and }) => {
    given('一個客人多的晚上，從 22:00 起一直很忙', (w) => { w.book = book(); w.hours = seatHours(FULL); w.plan = planOf(FULL); w.left = new Map(); w.back = new Map(); w.bare = 0; w.two = 0 })
    when('一分鐘一分鐘看：走出去要十五分鐘，叫回來二十六分鐘後到位', (w) => {
      const seen = (id: string, t: number) => {
        const s = w.hours.get(id), a = w.left.get(id), b = w.back.get(id)
        if (!s || t < s[0] || t >= s[1]) return 'else' as const
        return a === undefined || (b !== undefined && t >= b) ? 'in' as const : b !== undefined ? 'else' as const : t < a + 15 ? 'going' as const : 'out' as const
      }
      for (let t = BREAKS_FROM; t < 28 * 60; t++) {
        const was = new Set(w.book.out.keys())
        breaksNow(w.book, FULL, w.hours, w.plan, t, 0, (id) => seen(id, t), 1)
        for (const id of w.book.out.keys()) if (!was.has(id)) w.left.set(id, t + 1)
        for (const id of was as Set<string>) if (!w.book.out.has(id)) w.back.set(id, t + WALK_IN)
        for (const roles of [['chef', 'sous'], ['server']] as Role[][]) if (!FULL.some((h) => roles.includes(h.role) && seen(h.id, t) === 'in')) w.bare++
        const gone = (roles: Role[]) => FULL.some((h) => roles.includes(h.role) && (w.left.has(h.id) && t >= w.left.get(h.id) && !(t >= (w.back.get(h.id) ?? Infinity))))
        if (gone(['server']) && gone(['chef', 'sous'])) w.two++
      }
    })
    then('排到的六位都休了', (w) => { expect([...w.left.keys()].sort()).toEqual([...w.plan.keys()].sort()) })
    and('外場與廚房同時各少一個人的時間，連走路都算進去也不到一小時', (w) => { expect(w.two).toBeLessThan(60) })
    and('廚房與外場沒有一分鐘沒人', (w) => { expect(w.bare).toBe(0) })
    and('每一位回到位置時，離下班還有將近一小時', (w) => { for (const [id, b] of w.back as Map<string, number>) expect(b).toBeLessThanOrEqual(w.hours.get(id)![1] - BACK_BEFORE + 6) })
  })
  scenario('頂班的人還沒來、或手上的事走不開，就晚一點；太晚就做到底、照算薪水', ({ given, when, then, and }) => {
    const on = [down('c', 'chef', 'early'), down('u', 'sous', 'late')], plan = planOf(on), due = 3 * 1440 + plan.get('c')![0]
    given('三廚還沒進門', (w) => { w.book = book(); w.at = { c: 'in', u: 'else' }; w.look = (t: number) => breaksNow(w.book, on, seatHours(on), plan, t, 3, (id) => w.at[id]) })
    when('二廚的時間到了', (w) => { w.look(due) })
    then('他不走，廚房不會沒人', (w) => { expect(w.book.out.size).toBe(0) })
    and('三廚到了，他才去', (w) => { w.at.u = 'in'; w.look(due + 10); expect(w.book.out.has('c')).toBe(true) })
    and('一直走不開（手上的事沒完），四十分鐘後就留下來繼續做', (w) => { w.look(due + 10 + BREAK_HELD); expect(w.book.out.has('c')).toBe(false); expect(w.book.had.has('c')).toBe(true) })
    and('另一晚三廚到得很晚，二廚再去就來不及在下班一小時前回來：不去了', (w) => {
      w.book = book(); w.at = { c: 'in', u: 'else' }
      for (let t = due; t < 3 * 1440 + DUTY_HOURS.early[1] - 60; t++) w.look(t)
      w.at.u = 'in'; w.look(3 * 1440 + DUTY_HOURS.early[1] - 60); expect(w.book.out.has('c')).toBe(false)
    })
  })
  scenario('頂班的人自己快下班了，去了回來前就沒人顧：不去', ({ given, when, then }) => {
    const on = [down('a', 'server', 'early'), down('b', 'server', 'late')]
    given('早班外場只剩半小時，晚班外場還沒休', (w) => { w.book = { day: 0, out: new Map(), had: new Set(['a']) } })
    when('晚班的時間到了', (w) => { breaksNow(w.book, on, new Map([['a', DUTY_HOURS.early], ['b', DUTY_HOURS.late]]), new Map([['b', [23 * 60, 23 * 60 + 45]]]), DUTY_HOURS.early[1] - 30, 0, () => 'in') })
    then('他還在外場', (w) => { expect(w.book.out.size).toBe(0) })
  })
  scenario('下班時間到了，接手的人休息還沒回到位置上：等他進來再走', ({ given, when, then, and, but }) => {
    const on = [down('c', 'chef', 'early'), down('u', 'sous', 'late'), down('a', 'server', 'early'), down('b', 'server', 'late')], hours = seatHours(on), end = DUTY_HOURS.early[1]
    given('三廚晚了幾分鐘，還在走進來的路上', (w) => { w.at = { c: 'in', u: 'else', a: 'in', b: 'in' }; w.stays = (id: string, t: number) => staysTill(on.find((h) => h.id === id)!, on, hours, t, (o) => w.at[o]) })
    when('00:30，二廚與早班外場的時間都到了', () => {})
    then('二廚留著，備料台不會沒有人；外場還有一位在，早班的走', (w) => { expect([w.stays('c', end), w.stays('a', end)]).toEqual([true, false]) })
    and('三廚到位，二廚就走', (w) => { w.at.u = 'in'; expect(w.stays('c', end + 4)).toBe(false) })
    but('最多等二十分鐘；時間還沒到的不算', (w) => { w.at.u = 'else'; expect([w.stays('c', end + STAY_MOST), w.stays('c', end - 1)]).toEqual([false, false]) })
    and('後面沒有人接的，時間到就走（那一段照舊由臨時工顧）', () => { const one = [down('c', 'chef', 'early')]; expect(staysTill(one[0], one, seatHours(one), end, () => 'in')).toBe(false) })
  })
  scenario('換了一天重新算，前一天沒回來的也清掉', ({ given, when, then }) => {
    given('昨晚有人還記成在外面', (w) => { w.book = { day: 4, out: new Map([['x', { due: 0, len: 45 }]]), had: new Set(['x', 'y']) } })
    when('今天看第一眼', (w) => { breaksNow(w.book, [], new Map(), new Map(), 5 * 1440 + 960, 5, () => 'in') })
    then('兩本都是空的', (w) => { expect(w.book.out.size + w.book.had.size).toBe(0); expect(w.book.day).toBe(5) })
  })
})
