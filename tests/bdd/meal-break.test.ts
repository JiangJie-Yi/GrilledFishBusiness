import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BACK_BEFORE, BACK_CLOSING, BREAK_HELD, BREAKS_FROM, breakFor, breakPlan, breaksNow, LAST_GO, LAST_WAIT, OUT_LEAST, paidAgain, STAY_MOST, staysTill, STOCK_FROM, WIND_UP, type BreakBook } from '@/game/staff/mealBreak'
import { crewFor, seatHours } from '@/game/staff/rotaPlan'
import { DUTY_HOURS, WALK_IN, type Duty, type Span } from '@/game/staff/shifts'
import type { Role } from '@/data/staff'

type Down = { id: string; role: Role; duty: Duty }
const down = (id: string, role: Role, duty: Duty): Down => ({ id, role, duty })
const planOf = (on: readonly Down[]) => breakPlan(on, seatHours(on))
const book = (): BreakBook => ({ day: -1, out: new Map(), had: new Set() })
const over = (a: Span, b: Span) => a[0] < b[1] && b[0] < a[1]
/** a busy night's crew, each with a name of their own (二廚、三廚、外場 1–3、倉儲、掌櫃), and a quieter one's: two on the floor, no manager */
const FULL = crewFor(44, true).map((n, i) => down(`${n.role}${i}`, n.role, n.duty))
const FEW = crewFor(24, false).map((n, i) => down(`${n.role}${i}`, n.role, n.duty))
/** the plan as it reads: who, from when (HH:MM) */
const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const reads = (on: readonly Down[], plan: ReadonlyMap<string, Span>) => [...plan].sort((a, b) => a[1][0] - b[1][0]).map(([id, [from]]) => { const h = on.find((o) => o.id === id)!; return `${clock(from)} ${h.role} ${h.duty}` })

// (item 1975, the owner's 「基本工時為8H」: a break in the middle of a shift, as Japan's labour law has it, item 1975's sources in docs/DETAILS.md)
feature('一班中間輪流出去吃飯休息（第 1975 項）', () => {
  scenario('休息多久照日本的勞動基準法', ({ then, and }) => {
    then('8 小時的班休 45 分鐘', () => { for (const d of ['early', 'mid', 'late'] as const) expect(breakFor(DUTY_HOURS[d])).toBe(45) })
    and('掌櫃整晚（連備料、收店 12 小時），休 1 小時', () => { expect(breakFor(DUTY_HOURS.all)).toBe(60) })
    and('6 小時以內的不休', () => { expect(breakFor([18 * 60, 24 * 60])).toBe(0) })
  })
  // (item 1975: a cook and a server off together twice over, there was one on the floor and nobody to spare from half past ten till one; then a third server off at 23:30, the second cook
  // back at 00:21 with his own shift over at half past, and nobody sat down for an hour)
  scenario('尖峰過了才開始輪，整間店一次只走一個人', ({ given, when, then, and }) => {
    given('一個客人多的晚上，七個人在班', (w) => { expect(FULL.length).toBe(7); w.on = FULL })
    when('排各人的休息', (w) => { w.plan = planOf(w.on) })
    then('倉儲先去，接著二廚、早班外場、三廚，掌櫃等晚班外場接好位置再去：她不在時是外場在結帳', (w) => {
      expect(reads(FULL, w.plan)).toEqual(['21:00 stock early', '22:00 chef early', '22:45 server early', '23:30 sous late', '01:15 manager all'])
    })
    and('誰跟誰都不重疊', (w) => {
      const all = [...w.plan.values()] as Span[]
      for (let i = 0; i < all.length; i++) for (let k = i + 1; k < all.length; k++) expect(over(all[i], all[k])).toBe(false)
    })
    and('22:00 以前只有倉儲去（客人不等他），他回來了才輪到別人', (w) => {
      for (const h of FULL) if (w.plan.has(h.id)) expect(w.plan.get(h.id)[0]).toBeGreaterThanOrEqual(h.role === 'stock' ? STOCK_FROM : BREAKS_FROM)
    })
    and('晚班外場等早班走了才進來，只做兩小時，不用休；中班外場輪不到空檔，做到底、照算薪水', (w) => {
      expect(FULL.filter((h) => !w.plan.has(h.id)).map((h) => `${h.role} ${h.duty}`).sort()).toEqual(['server late', 'server mid'])
    })
    and('都是上班兩小時以後、下班一小時以前；掌櫃要收店，打烊前一刻鐘回來就好', (w) => {
      const hours = seatHours(FULL)
      for (const [id, [a, b]] of w.plan as Map<string, Span>) { const s = hours.get(id)!; expect(a).toBeGreaterThanOrEqual(s[0] + 120); expect(b).toBeLessThanOrEqual(s[1] - (/manager/.test(id) ? BACK_CLOSING : 60)) }
    })
  })
  scenario('人少的晚上，外場兩位、廚房兩位：也是廚房、外場、廚房輪著去', ({ then, and }) => {
    then('頂班的人都早就回來了，前一位晚一點也不影響', () => { expect(reads(FEW, planOf(FEW))).toEqual(['21:00 stock early', '22:00 chef early', '22:45 server early', '23:30 sous late']) })
    and('晚班外場沒有空檔，做到底、照算薪水', () => { expect(FEW.filter((h) => !planOf(FEW).has(h.id)).map((h) => `${h.role} ${h.duty}`)).toEqual(['server late']) })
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
    // (item 1975: told on the hour, the second cook was away a quarter of an hour late, the third twenty minutes, and back from it past the change of shift)
    const on = [down('c', 'chef', 'early'), down('u', 'sous', 'late')], plan = planOf(on), due = 7 * 1440 + plan.get('c')![0] - WIND_UP
    given('二廚與三廚都在店裡；手上的單要收完，廚房的人提早一刻鐘叫', (w) => { w.book = book(); w.at = { c: 'in', u: 'in' }; w.look = (t: number) => breaksNow(w.book, on, seatHours(on), plan, t, 7, (id) => w.at[id]) })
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

  scenario('前一位還沒回到位置上，下一位先不走；等到快來不及了才走', ({ given, when, then, and }) => {
    const on = [down('a', 'server', 'early'), down('b', 'server', 'mid'), down('m', 'manager', 'all')], hours = seatHours(on), plan = new Map([['m', planOf(on).get('m')!]]), due = plan.get('m')![0]
    given('外場的一位休息回來了，還在走進來的路上', (w) => {
      w.at = { a: 'in', b: 'else', m: 'in' }; w.book = { day: 0, out: new Map(), had: new Set(['a', 'b']) }
      w.look = (t: number) => breaksNow(w.book, on, hours, plan, t, 0, (id) => w.at[id])
    })
    when('掌櫃的時間到了', (w) => { w.look(due) })
    then('她先不走：外場少一位，不能再少人結帳', (w) => { expect(w.book.out.size).toBe(0) })
    and('他回到位置上，她才去', (w) => { w.at.b = 'in'; w.look(due + 9); expect([...w.book.out.keys()]).toEqual(['m']) })
    and('另一晚外場一直少人：她最晚也來得及在打烊一刻鐘前回來的時候去', (w) => {
      const last = DUTY_HOURS.all[1] - BACK_CLOSING - 60 + LAST_WAIT
      w.at.a = 'else'; w.book = { day: 0, out: new Map(), had: new Set(['a', 'b']) }
      const late = [on[2], down('l', 'server', 'late')], plan2 = new Map([['m', plan.get('m')!]]), look = (t: number) => breaksNow(w.book, late, seatHours(late), plan2, t, 0, (id) => (id === 'l' ? 'else' : 'in'))
      for (let t = due; t < last; t++) look(t)
      expect(w.book.out.size).toBe(0)
      look(last); expect(w.book.out.has('m')).toBe(true)
    })
  })
  scenario('三廚收尾太久，再去就要等二廚下班了才回得來：不去了，做到底', ({ given, when, then, but }) => {
    const on = [down('c', 'chef', 'early'), down('u', 'sous', 'late')], plan = new Map([['u', [23 * 60 + 30, 24 * 60 + 15] as Span]]), told = 23 * 60 + 15
    given('23:15 叫了三廚，她手上還有一份在做', (w) => { w.book = { day: 0, out: new Map(), had: new Set(['c']) }; w.look = (t: number) => breaksNow(w.book, on, seatHours(on), plan, t, 0, () => 'in'); w.look(told); expect(w.book.out.has('u')).toBe(true) })
    when('到了 23:45 還走不開', (w) => { for (let t = told; t <= 23 * 60 + 45; t++) w.look(t); expect(w.book.out.has('u')).toBe(true); w.look(23 * 60 + 46) })
    then('她留在店裡，那一段照算薪水', (w) => { expect(w.book.out.has('u')).toBe(false); expect(w.book.had.has('u')).toBe(true) })
    but('掌櫃沒有人頂也能去，不受這個限制', (w) => { const m = [down('m', 'manager', 'all')]; w.book = book(); breaksNow(w.book, m, seatHours(m), planOf(m), 25 * 60 + 15, 0, () => 'in'); expect(w.book.out.has('m')).toBe(true) })
  })
  scenario('前一位已經在走回來的路上，廚房的人就可以開始收尾；外場的等他到位', ({ given, then, but }) => {
    const at = (who: Role, k: 'coming' | 'else' = 'coming') => { const on = [down('k', 'stock', 'mid'), down('c', 'chef', 'early'), down('u', 'sous', 'late'), down('a', 'server', 'early'), down('b', 'server', 'mid')]
      const id = who === 'chef' ? 'c' : 'a', b: BreakBook = { day: 0, out: new Map(), had: new Set(['k']) }
      breaksNow(b, on, seatHours(on), new Map([[id, [22 * 60, 22 * 60 + 45] as Span]]), 22 * 60, 0, (o) => (o === 'k' ? k : 'in')); return b.out.has(id) }
    given('倉儲休息完，正走進來', () => {})
    then('二廚可以開始收尾', () => { expect(at('chef')).toBe(true) })
    but('倉儲還在門外等路讓開：二廚手上沒事的話馬上就走，她又要在外面等二十分鐘，所以等她進了門才叫', () => { expect(at('chef', 'else')).toBe(false) })
    but('外場幾分鐘就收完了，站著等路讓開是白站：等他到位才叫', () => { expect(at('server')).toBe(false) })
  })
  scenario('一整晚下來，排到的人都休到，外場與廚房一直有人', ({ given, when, then, and }) => {
    given('一個客人多的晚上', (w) => { w.book = book(); w.hours = seatHours(FULL); w.plan = planOf(FULL); w.told = new Map(); w.left = new Map(); w.back = new Map(); w.bare = 0; w.two = 0 })
    when('一分鐘一分鐘看：廚房的收尾要一刻鐘，門口的路一次一個人，走出去要十五分鐘，叫回來二十六分鐘後到位', (w) => {
      const seen = (id: string, t: number) => {
        const s = w.hours.get(id), a = w.left.get(id), b = w.back.get(id)
        if (!s || t < s[0] || t >= s[1]) return 'else' as const
        return a === undefined || (b !== undefined && t >= b) ? 'in' as const : b !== undefined ? t < b - 20 ? 'else' as const : 'coming' as const : t < a + 15 ? 'going' as const : 'out' as const
      }
      for (let t = STOCK_FROM; t < DUTY_HOURS.all[1]; t++) {
        const was = new Set(w.book.out.keys())
        breaksNow(w.book, FULL, w.hours, w.plan, t, 0, (id) => seen(id, t))
        for (const id of w.book.out.keys()) if (!was.has(id)) w.told.set(id, t)
        for (const id of was as Set<string>) if (!w.book.out.has(id) && w.left.has(id)) w.back.set(id, t + WALK_IN)
        const cook = (id: string) => /chef|sous/.test(id), coming = [...w.back.values()].some((b: number) => b > t)
        for (const id of w.book.out.keys()) if (!w.left.has(id) && !coming && t >= w.told.get(id) + (cook(id) ? WIND_UP : 1)) w.left.set(id, t)
        for (const roles of [['chef', 'sous'], ['server']] as Role[][]) if (!FULL.some((h) => roles.includes(h.role) && seen(h.id, t) === 'in')) w.bare++
        if (FULL.filter((h) => w.left.has(h.id) && t >= w.left.get(h.id) && t < (w.back.get(h.id) ?? Infinity)).length > 1) w.two++
      }
    })
    then('排到的五位都休了', (w) => { expect(w.left.size).toBe(5); expect([...w.left.keys()].sort()).toEqual([...w.plan.keys()].sort()) })
    and('連走出去、走回來都算進去，沒有一分鐘少兩個人', (w) => { expect(w.two).toBe(0) })
    and('廚房與外場沒有一分鐘沒人', (w) => { expect(w.bare).toBe(0) })
    and('三廚在二廚下班以前就回到位置上', (w) => { const u = FULL.find((h) => h.role === 'sous')!.id; expect(w.back.get(u)).toBeLessThanOrEqual(DUTY_HOURS.early[1]) })
    and('每一位回到位置時，離下班還有將近一小時；掌櫃打烊前一刻鐘回來，收店靠她', (w) => { for (const [id, b] of w.back as Map<string, number>) expect(b).toBeLessThanOrEqual(w.hours.get(id)![1] - (/manager/.test(id) ? BACK_CLOSING : BACK_BEFORE) + LAST_GO + 6) })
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
  scenario('休息只扣 45 分：門口有人擋著、過了時間還沒回到位置，超過的照算薪水', ({ given, when, then, and, but }) => {
    const on = [down('k', 'stock', 'mid')], plan = planOf(on), due = 5 * 1440 + plan.get('k')![0]
    given('倉儲 21:00 去休息，走出去的路上人很多，半小時後才出門', (w) => {
      w.book = book(); w.at = 'in'; w.look = (t: number) => breaksNow(w.book, on, seatHours(on), plan, t, 5, () => w.at)
      w.look(due); w.at = 'going'; w.look(due + 1); w.at = 'out'; w.look(due + 31)
    })
    when('叫她回來，她在門外等', (w) => { w.look(due + 31 + OUT_LEAST); expect(w.book.out.has('k')).toBe(false); w.at = 'else'; w.look(due + 40) })
    then('休息的 45 分鐘裡沒有薪水', (w) => { expect(paidAgain('k', due + 46, w.book)).toBe(undefined) })
    and('過了那 45 分鐘就從那一分鐘算起', (w) => { expect(paidAgain('k', due + 47, w.book)).toBe(due + 46) })
    but('回到位置上以後照平常算，不多算', (w) => { w.at = 'in'; w.look(due + 60); expect(paidAgain('k', due + 61, w.book)).toBe(undefined) })
    and('休息到一半老闆叫她今晚先回家的話，後面也不算', (w) => {
      w.book = book(); w.at = 'in'; w.look(due); w.at = 'out'; w.look(due + 1)
      breaksNow(w.book, [], new Map(), new Map(), due + 30, 5, () => 'out')
      expect(paidAgain('k', due + 50, w.book)).toBe(undefined)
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
