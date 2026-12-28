import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { MIN_WAGE } from '@/data/osaka'
import { PART_ALL, PART_KINDS } from '@/data/people'
import { peopleIn } from '@/data/peopleText'
import { fair, hireCap, hireWant, PART_MOST, ROLES, SKILLS, type Role, type Worker } from '@/data/staff'
import { HELP_AFTER } from '@/game/kitchen/kitchenCrew'
import { SINK_FULL } from '@/game/service/plates'
import { CHARMER, charmOf, charmPay } from '@/game/staff/charm'
import { nextAsk } from '@/game/staff/closedTalk'
import { EARLY_AFTER, earlyOff } from '@/game/staff/earlyOff'
import { partPlaces, seatCrew } from '@/game/staff/handover'
import { APPLICANTS, CANDIDATES, fillHires, givenOf, makeCandidates, pickHires, refreshApplicants, seeded, wageOf, withRoles } from '@/game/staff/hiring'
import { asksToday, DORM_CAP, lodgeAtHiring, lodgeWhy, MANAGER_ASKS, NOT_WHY, PART_WHY, SAYS_FIRST, wantsLodging } from '@/game/staff/lodging'
import { breakPlan } from '@/game/staff/mealBreak'
import { calledBack, dutyBeside, partJobs, type PartSees, portersOf, SHORT_AFTER, STOCK_LATE, stockBy, stockPresses, SWEEP_EVERY, SWEEP_WORTH, sweepsNow } from '@/game/staff/partTime'
import { crewFor, NIGHTS_MOST, PART_AT, PARTS_AT, partWeek, planWeek, seatHours, weekPlanned, type Hand } from '@/game/staff/rotaPlan'
import { weekSlot, type Duty, type Rota, type Span } from '@/game/staff/shifts'

// (item 2029, the owner's 「增加兩個工讀生的位置，因為是工讀生多半是打雜(打掃、洗碗、搬貨)，較全能一些但能力值不會太高(魅力除外)，薪水條件也不會太高，一般會希望能供住。」)
const job = ROLES.grilledfish.find((r) => r.role === 'part')!
/** those who come for the job over so many lots of applicants */
const lots = (n = 60) => Array.from({ length: n }, (_, s) => makeCandidates('grilledfish', seeded(s + 1)).filter((x) => x.role === 'part'))
const many = (n = 60) => lots(n).flat()
const ofJob = (role: Role, n = 60) => Array.from({ length: n }, (_, s) => makeCandidates('grilledfish', seeded(s + 1)).filter((x) => x.role === role)).flat()
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
const quiet: PartSees = { dirty: 0, bench: false, servers: 2, free: true, food: -1, bowls: -1, box: -1, sink: null }
const first = (s: Partial<PartSees>) => partJobs({ ...quiet, ...s })[0]

feature('工讀生：兩個位置，同一晚可以兩個都在（第 2029 項）', () => {
  scenario('工讀生是一個真的職位', ({ then, and }) => {
    then('全店最多兩位，不是一班兩位', () => { expect(hireCap(job)).toBe(2) })
    and('一鍵徵人與自動經營先雇一位（量過：同一晚第二位沒有多賣），第二個位置留給玩家', () => { expect(hireWant(job)).toBe(1) })
    and('兩位排在同一晚，各有自己的位置', () => {
      const crew = seatCrew([{ id: 'a', role: 'part' as Role }, { id: 'b', role: 'part' as Role }])
      expect(crew.map((p) => p.place).sort()).toEqual([0, 1])
      expect(partPlaces(crew.map((p) => ({ ...p.m, place: p.place }))).map((m) => m?.id)).toEqual(['a', 'b'])
    })
    and('外場的兩個位置不受影響', () => {
      const crew = seatCrew([{ id: 'p', role: 'part' as Role }, { id: 's', role: 'server' as Role }, { id: 't', role: 'server' as Role }])
      expect(crew.length).toBe(3)
    })
  })
})

feature('來應徵工讀生的人（第 2029 項）', () => {
  scenario('學生、研究生、打工度假，二十到二十六歲', ({ given, then, and }) => {
    given('六十批應徵者', (w) => { w.all = many() })
    then('每一批有八位', () => { for (const l of lots(10)) expect(l.length).toBe(APPLICANTS.part) })
    and('都是年輕人，二十到二十六歲', (w) => { for (const x of w.all as Worker[]) { expect(x.look.age).toBe('young'); expect(x.years).toBeGreaterThanOrEqual(20); expect(x.years).toBeLessThanOrEqual(26) } })
    and('男女都有，三種人都有', (w) => {
      const women = (w.all as Worker[]).filter((x) => x.look.female).length / w.all.length
      expect(women).toBeGreaterThan(0.35); expect(women).toBeLessThan(0.65)
      for (const kind of Object.values(PART_KINDS)) expect((w.all as Worker[]).some((x) => kind.from.some((f) => x.note.startsWith(f)))).toBe(true)
    })
    and('歲數對得上：大學生不會二十六歲，研究生不會二十歲', (w) => {
      for (const kind of Object.values(PART_KINDS)) for (const x of (w.all as Worker[]).filter((y) => kind.from.some((f) => y.note.startsWith(`${f}，`)))) {
        expect(x.years, x.note).toBeGreaterThanOrEqual(kind.years[0]); expect(x.years, x.note).toBeLessThanOrEqual(kind.years[1])
      }
    })
    and('同一批裡沒有兩個人說一樣的話', () => {
      for (const l of lots(20)) {
        const said = l.flatMap((x) => [x.note, ...x.intro.replace('。', '').split('，')])
        expect(new Set(l.map((x) => x.note)).size).toBe(l.length)
        expect(said.length).toBeGreaterThan(l.length * 3)
        for (const p of PART_ALL.likes) expect(l.filter((x) => x.intro.includes(p)).length).toBeLessThanOrEqual(1)
      }
    })
    and('日文、英文介面都沒有漏翻的', (w) => { for (const x of w.all as Worker[]) for (const t of [peopleIn(x.note, 'en'), peopleIn(x.intro, 'en', true)]) expect(t).not.toMatch(/[一-鿿]/) })
  })
  scenario('樣樣都會一點，樣樣都不突出；只有魅力例外', ({ given, then, and, but }) => {
    given('應徵工讀生的與應徵外場的', (w) => { w.part = many(); w.server = ofJob('server') })
    then('手藝 32 到 55、速度 55 到 78、體力 60 到 84', (w) => {
      for (const x of w.part as Worker[]) for (const [k, lo, hi] of [['skill', 32, 55], ['speed', 55, 78], ['stamina', 60, 84]] as const) { expect(x[k]).toBeGreaterThanOrEqual(lo); expect(x[k]).toBeLessThanOrEqual(hi) }
    })
    and('平均手藝比外場低', (w) => { expect(mean((w.part as Worker[]).map((x) => x.skill))).toBeLessThan(mean((w.server as Worker[]).map((x) => x.skill)) - 8) })
    and('特殊技能最多到「特殊」（綠色）', (w) => { for (const x of w.part as Worker[]) for (const s of x.skills ?? []) expect(SKILLS[s].tier).toBe('special') })
    but('魅力比外場高，大約五個人裡有一個 80 以上', (w) => {
      const c = (w.part as Worker[]).map(charmOf), stars = c.filter((x) => x >= CHARMER).length / c.length
      expect(mean(c)).toBeGreaterThan(mean((w.server as Worker[]).map(charmOf)) + 8)
      expect(stars).toBeGreaterThan(0.13); expect(stars).toBeLessThan(0.28)
    })
  })
})

feature('工讀生的薪水是全店最低的（第 2029 項）', () => {
  scenario('照最低時薪起算，只加一點點', ({ then, and }) => {
    then('都在最低時薪以上', () => { for (const x of many()) { expect(x.wage).toBeGreaterThanOrEqual(MIN_WAGE); expect(x.wage).toBeLessThanOrEqual(PART_MOST) } })
    and('最高的工讀生也比別的職位最低的還低', () => {
      const least = Math.min(...makeAll().map((x) => x.wage))
      expect(Math.max(...many().map((x) => x.wage))).toBeLessThan(least)
    })
    and('同樣的手藝，比每一個職位都低', () => { for (const r of ['chef', 'sous', 'server', 'cashier', 'stock', 'manager'] as Role[]) expect(fair('part', 50)).toBeLessThan(fair(r, 50)) })
    and('魅力高也不會多要（別的職位會）', () => {
      expect(charmPay('part', 95)).toBe(1)
      expect(charmPay('server', 95)).toBeGreaterThan(1)
      for (const x of many(10)) expect(wageOf('part', x)).toBeLessThanOrEqual(PART_MOST)
    })
  })
})
const makeAll = () => Array.from({ length: 40 }, (_, s) => makeCandidates('grilledfish', seeded(s + 1)).filter((x) => x.role !== 'part')).flat()

feature('工讀生一般希望供住（第 2029 項）', () => {
  scenario('大約八成的人想住在店裡，應徵時就寫在卡片上', ({ given, then, and }) => {
    given('六十批應徵者', (w) => { w.all = many() })
    then('八成上下想住', (w) => {
      const n = (w.all as Worker[]).filter((x) => wantsLodging(x.id + x.zh, 'part')).length / w.all.length
      expect(n).toBeGreaterThan(0.7); expect(n).toBeLessThan(0.9)
    })
    and('卡片上看得到（跟掌櫃一樣，先說在前頭）', () => { expect(SAYS_FIRST.has('part')).toBe(true); expect(SAYS_FIRST.has('server')).toBe(false) })
    and('想住的有想住的理由，不想住的有不想住的理由', (w) => {
      for (const x of w.all as Worker[]) expect((wantsLodging(x.id, 'part') ? PART_WHY : NOT_WHY).includes(lodgeWhy(x.id, 'part'))).toBe(true)
    })
  })
  scenario('雇用的時候就能一起答應供住', ({ given, then, and, but }) => {
    given('一位想住、一位不想住的工讀生', (w) => {
      const ids = Array.from({ length: 200 }, (_, k) => `p${k}`)
      w.yes = ids.find((id) => wantsLodging(id, 'part')); w.no = ids.find((id) => !wantsLodging(id, 'part'))
    })
    then('二樓還有床：雇用時可以順便供住', (w) => { for (let n = 0; n < DORM_CAP; n++) expect(lodgeAtHiring(w.yes, 'part', n)).toBe('offer') })
    and('三張床都有人了：寫清楚住滿了，還是可以只雇用', (w) => { expect(lodgeAtHiring(w.yes, 'part', DORM_CAP)).toBe('full') })
    and('不想住的不問', (w) => { expect(lodgeAtHiring(w.no, 'part', 0)).toBe(null) })
    but('外場、廚房照舊：來一陣子才開口', () => { expect(lodgeAtHiring('x', 'server', 0)).toBe(null) })
  })
  scenario('雇用時沒答應，做兩晚後會自己來問', ({ given, then, and }) => {
    given('一位想住、還沒住進來的工讀生', (w) => { w.id = Array.from({ length: 200 }, (_, k) => `p${k}`).find((id) => wantsLodging(id, 'part')) })
    then('第一晚不問', (w) => { expect(asksToday(w.id, { bond: 50 }, 10, 'part', MANAGER_ASKS - 1)).toBe(false) })
    and('做滿兩晚就問', (w) => { expect(asksToday(w.id, { bond: 50 }, 10, 'part', MANAGER_ASKS)).toBe(true) })
    and('已經住進來就不問了', (w) => { expect(asksToday(w.id, { bond: 50, lives: true }, 10, 'part', 9)).toBe(false) })
  })
})

const hand = (id: string, role: Role): Hand => ({ id, role, wage: 260 })
const crewHands = [hand('c1', 'chef'), hand('c2', 'chef'), hand('u1', 'sous'), hand('u2', 'sous'), hand('s1', 'server'), hand('s2', 'server'), hand('s3', 'server'), hand('s4', 'server'), hand('k', 'stock')]
const nightsOf = (week: Record<string, Duty[]>, id: string) => week[id].filter((d) => d !== 'off').length

feature('自動經營排工讀生的班：放在最忙的時段（第 2029 項）', () => {
  scenario('客人夠多的晚上才排', ({ then, and, but }) => {
    const parts = (guests: number, fullest = false, stock = true) => crewFor(guests, fullest, stock, 2).filter((n) => n.role === 'part').map((n) => n.duty)
    then(`平常的一晚不排（量過：菜沒有多賣，多付他的薪水），估到 ${PART_AT} 位才排一位，中班（17:30 到 01:30）`, () => { expect(parts(38)).toEqual([]); expect(parts(PART_AT - 1)).toEqual([]); expect(parts(PART_AT)).toEqual(['mid']) })
    and('有他就不用第三位外場', () => { expect(crewFor(PART_AT, false, true, 1).filter((n) => n.role === 'server').length).toBe(2); expect(crewFor(PART_AT, false, true, 0).filter((n) => n.role === 'server').length).toBe(3) })
    and('一週裡客人最多的兩晚也排一位', () => { expect(parts(38, true)).toEqual(['mid']) })
    but('沒有倉儲的晚上排早班（三點四十五分就進來）：下午送到門口的貨，由他搬進儲藏室', () => { expect(parts(38, true, false)).toEqual(['early']); expect(parts(PARTS_AT, false, false)).toEqual(['early', 'mid']) })
    and(`估到 ${PARTS_AT} 位的晚上兩位都來`, () => {
      const crew = crewFor(PARTS_AT, true, true, 2)
      expect(crew.filter((n) => n.role === 'part').length).toBe(2)
      expect(crew.filter((n) => n.role === 'server').length).toBe(2)
    })
    but('沒有雇工讀生的店，排法跟以前一樣', () => { for (const n of [12, 24, 38, 44, 60]) expect(crewFor(n, true)).toEqual(crewFor(n, true, true, 0)) })
  })
  scenario('一位工讀生一週最多五晚，兩位輪流', ({ given, when, then, and, but }) => {
    let week: Record<string, Duty[]> = {}
    given('七天都很忙，兩位工讀生', () => {})
    when('照七天的來客排', () => { week = planWeek([...crewHands, hand('p1', 'part'), hand('p2', 'part')], 20, [48, 46, 50, 49, 52, 53, 48]) })
    then('每一晚都有一位在', () => { for (let d = 0; d < 7; d++) expect(['p1', 'p2'].filter((id) => week[id][d] !== 'off').length).toBe(1) })
    and('兩個人差不多多，沒有人超過五晚', () => { const [a, b] = [nightsOf(week, 'p1'), nightsOf(week, 'p2')]; expect(a + b).toBe(7); expect(Math.abs(a - b)).toBeLessThanOrEqual(1) })
    but('平常的一週只有客人最多的那兩晚，一人一晚', () => {
      const w = planWeek([...crewHands, hand('p1', 'part'), hand('p2', 'part')], 20, [38, 36, 40, 39, 42, 43, 38]), on = (d: number) => ['p1', 'p2'].filter((id) => w[id][weekSlot(20 + d)] !== 'off').length
      expect(Array.from({ length: 7 }, (_, d) => on(d))).toEqual([0, 0, 0, 0, 1, 1, 0]); expect([nightsOf(w, 'p1'), nightsOf(w, 'p2')]).toEqual([1, 1])
    })
  })
  scenario('休息吃飯也有工讀生的份', ({ given, when, then, and, but }) => {
    const on = (guests: number, parts: number, stock = true) => crewFor(guests, true, stock, parts).map((n, i, all) => ({ id: `${n.role}${all.slice(0, i).filter((x) => x.role === n.role).length}`, role: n.role, duty: n.duty }))
    const rest = (w: ReturnType<typeof on>) => breakPlan(w, seatHours(w))
    const apart = (a: Span, b: Span) => a[1] <= b[0] || b[1] <= a[0]
    given('一位工讀生的晚上，與兩位工讀生的忙碌晚上，有倉儲與沒有倉儲的都算', (w) => { w.nights = [on(38, 1), on(PARTS_AT, 2), on(38, 1, false), on(PARTS_AT, 2, false)] })
    when('排各人的休息', (w) => { w.plans = w.nights.map(rest) })
    then('每一位工讀生都有 45 分鐘', (w) => { expect(w.plans.map((p: Map<string, Span>) => [...p].filter(([id]) => id.startsWith('part')).map(([, s]) => s[1] - s[0]))).toEqual([[45], [45, 45], [45], [45, 45]]) })
    and('九點以後才去，下班前一小時就回來了', (w) => { for (const p of w.plans as Map<string, Span>[]) for (const [id, s] of p) if (id.startsWith('part')) { expect(s[0]).toBeGreaterThanOrEqual(21 * 60); expect(s[1]).toBeLessThanOrEqual(24 * 60 + 30) } })
    and('外場去休息的時候工讀生一定在，兩位工讀生也不同時走', (w) => {
      for (const p of w.plans as Map<string, Span>[]) for (const [id, s] of p) if (id.startsWith('part')) for (const [o, t] of p) if (o !== id && /^(server|part|stock)/.test(o)) expect(apart(s, t), `${id} ${o}`).toBe(true)
    })
    but('別人的休息跟沒有工讀生的晚上一樣，掌櫃也有她的一小時', () => { const had = rest(on(38, 0)), now = rest(on(38, 1)); for (const [id, s] of had) expect(now.get(id)).toEqual(s) })
  })
  scenario('冷清的晚上提早下班：第二位外場先走，再來是工讀生', ({ given, when, then }) => {
    const w = { crew: [] as { id: string; role: Role }[], went: [] as string[] }
    given('晚上十點，店裡只有一兩位客人', () => { w.crew = [{ id: '二廚', role: 'chef' }, { id: '三廚', role: 'sous' }, { id: '外場甲', role: 'server' }, { id: '外場乙', role: 'server' }, { id: '工讀生', role: 'part' }, { id: '倉儲', role: 'stock' }] })
    when('每冷清四十五分鐘看一次', () => { for (;;) { const id = earlyOff({ minute: 22 * 60, quiet: EARLY_AFTER, crew: w.crew }); if (!id) break; w.went.push(id); w.crew = w.crew.filter((x) => x.id !== id) } })
    then('倉儲、外場乙、工讀生、三廚依序下班', () => { expect(w.went).toEqual(['倉儲', '外場乙', '工讀生', '三廚']) })
  })
})

feature('一鍵徵人與自動經營也會雇工讀生（第 2029 項）', () => {
  scenario('雇到想要的人數為止', ({ given, then, and }) => {
    given('剛開的店與來應徵的人', (w) => { w.people = makeCandidates('grilledfish', seeded(11)) })
    then('一鍵徵人會雇', (w) => { expect(pickHires(w.people, ROLES.grilledfish.map((r) => ({ role: r.role, max: hireWant(r) })), {}).filter((x) => x.role === 'part').length).toBe(hireWant(job)) })
    and('自動經營會補', (w) => { expect(fillHires(w.people, ROLES.grilledfish, {}).filter((x) => x.role === 'part').length).toBe(hireWant(job)) })
    and('已經有人了就不再補', (w) => {
      const had = Object.fromEntries((w.people as Worker[]).filter((x) => x.role === 'part').slice(0, hireWant(job)).map((x) => [x.id, { shift: 'both' as const }]))
      expect(fillHires(w.people, ROLES.grilledfish, had).filter((x) => x.role === 'part').length).toBe(0)
    })
  })
})

feature('以前的存檔打開後，應徵名單補上工讀生（第 2029 項）', () => {
  scenario('其他人都不變', ({ given, when, then, and }) => {
    given('一份沒有工讀生的應徵名單，而且掌櫃是後來補進去的', (w) => {
      const old = makeCandidates('grilledfish', seeded(7)).filter((x) => x.role !== 'part' && x.role !== 'manager')
      // (as a game let the manager's in by, item 1549: with the ids its tag gave then)
      w.old = [...old, ...makeCandidates('grilledfish', seeded(8), new Set(old.map((x) => x.zh)), 'grilledfish-m1549-', ['manager'])]
    })
    when('讀進來', (w) => { w.now = withRoles('grilledfish', w.old, 'm1549', seeded(9)) })
    then('原本的人一個不少，順序也一樣', (w) => { expect(w.now.slice(0, w.old.length)).toEqual(w.old) })
    and('多了八位應徵工讀生的', (w) => { expect(w.now.filter((x: Worker) => x.role === 'part').length).toBe(APPLICANTS.part); expect(w.now.length).toBe(w.old.length + APPLICANTS.part) })
    and('沒有兩個人用同一個編號，也沒有同名的', (w) => { expect(new Set(w.now.map((x: Worker) => x.id)).size).toBe(w.now.length); expect(new Set(w.now.map((x: Worker) => x.zh)).size).toBe(w.now.length) })
    and('再讀一次不會又多出來', (w) => { expect(withRoles('grilledfish', w.now, 'm1549', seeded(10))).toBe(w.now) })
  })
})

feature('自己雇進來的工讀生，預設排幾晚（第 2029 項）', () => {
  const sky = () => 'clear' as const, hands: Hand[] = [{ id: 's', role: 'server', wage: 250 }, { id: 'p', role: 'part', wage: 220 }, { id: 'q', role: 'part', wage: 220 }]
  const took = (only: string[], open = false, mine: Record<string, Rota> = {}) => weekPlanned({ ...mine, ...Object.fromEntries(only.map((id) => [id, { fatigue: 0 }])) }, hands.filter((h) => h.id in mine || only.includes(h.id)), [], 20, sky, { only, open })
  const nights = (r: Rota) => (r.week ?? []).filter((d) => d !== 'off')
  scenario('白天有課，不會一雇進來就七天整晚', ({ then, and, but }) => {
    then(`一週 ${NIGHTS_MOST} 晚中班，其他兩晚休`, () => { const r = took(['p']).p; expect(nights(r)).toEqual(Array(NIGHTS_MOST).fill('mid')); expect(r.week!.filter((d) => d === 'off').length).toBe(2) })
    and('人最多的五晚', () => { expect(partWeek(0, [30, 12, 41, 28, 9, 33, 25])).toEqual(['mid', 'off', 'mid', 'mid', 'off', 'mid', 'mid']) })
    and('營業中雇的，今晚就來，還是五晚', () => { const r = took(['p'], true).p; expect(r.week![weekSlot(20)]).toBe('mid'); expect(nights(r).length).toBe(NIGHTS_MOST) })
    and('雇第二位：先排第一位休的那兩晚，七晚都有人', () => {
      const one = took(['p']), two = took(['q'], false, one)
      expect(two.p.week).toEqual(one.p.week); expect(nights(two.q)).toEqual(Array(NIGHTS_MOST).fill('mid'))
      for (let s = 0; s < 7; s++) expect(two.p.week![s] !== 'off' || two.q.week![s] !== 'off').toBe(true)
      const both = took(['p', 'q']); for (const id of ['p', 'q']) expect(nights(both[id])).toEqual(Array(NIGHTS_MOST).fill('mid'))
      for (let s = 0; s < 7; s++) expect(both.p.week![s] !== 'off' || both.q.week![s] !== 'off').toBe(true)
    })
    but('別的職位照舊：只有一位外場，營業中雇的今晚就是整晚', () => { expect(took(['s'], true).s.week![weekSlot(20)]).toBe('all') })
  })
  scenario('自動排班也不讓他一週超過五晚', ({ then }) => {
    then('天天客滿也一樣', () => { const w = planWeek(hands, 20, Array(7).fill(60)); for (const id of ['p', 'q']) { expect(w[id].filter((d) => d !== 'off').length).toBeLessThanOrEqual(NIGHTS_MOST); expect(w[id]).not.toContain('all') } })
  })
})

feature('同一批應徵的人，名字不重複（第 2029 項）', () => {
  const same = (ws: readonly Worker[]) => ws.length - new Set(ws.map((w) => givenOf(w.zh))).size
  scenario('不會同時有「渡辺 結衣」和「山田 結衣」', ({ then, and }) => {
    then('名字是去掉姓的那一段', () => { expect(givenOf('渡辺 結衣')).toBe('結衣'); expect(givenOf('陳心妤')).toBe('心妤') })
    and('每一批、每個職位都一樣', () => { for (let s = 1; s <= 60; s++) expect(same(makeCandidates('grilledfish', seeded(s)))).toBe(0) })
    and('隔天來的新一批，也不跟已經雇的人同名；已經在的人不動', () => {
      const was = CANDIDATES.grilledfish
      CANDIDATES.grilledfish = [...makeCandidates('grilledfish', seeded(70)).slice(0, 9), { ...was[0], id: 'kept-1', zh: '渡辺 結衣', ja: '渡辺 結衣' }, { ...was[0], id: 'kept-2', zh: '山田 結衣', ja: '山田 結衣' }]
      const kept = [...CANDIDATES.grilledfish]
      refreshApplicants('grilledfish', () => true, 'd9', seeded(71))
      const now = CANDIDATES.grilledfish
      CANDIDATES.grilledfish = was
      expect(now.slice(0, kept.length)).toEqual(kept)
      expect(same(now)).toBe(1)
    })
    and('舊存檔補上工讀生時也一樣', () => { const old = makeCandidates('grilledfish', seeded(72)).filter((w) => w.role !== 'part'); expect(same(withRoles('grilledfish', old, 'm1549', seeded(73)))).toBe(0) })
  })
})

feature('工讀生先做哪一件（第 2029 項）', () => {
  scenario('髒位子排在最前面，尤其外面有人在等', ({ then, and }) => {
    then('客人走了、位子還髒著，先去收', () => { expect(first({ dirty: 1, sink: 'due' })).toBe('clear') })
    and('有人坐在長凳等位子：比端菜、洗碗都先', () => { expect(first({ dirty: 1, bench: true, free: false, food: 30, bowls: 20, sink: 'due' })).toBe('clear') })
    and('沒有髒位子才去水槽', () => { expect(first({ sink: 'due' })).toBe('sink') })
  })
  scenario('碗沒得用了，或水槽滿到放不下，先洗', ({ then }) => {
    then('就算有髒位子、有人在等', () => { expect(first({ dirty: 3, bench: true, sink: 'now' })).toBe('sink') })
  })
  scenario('外場忙不過來，去補位', ({ then, and, but }) => {
    then(`菜放了 ${HELP_AFTER} 分鐘、外場兩位都在忙：他端`, () => { expect(first({ dirty: 1, free: false, food: HELP_AFTER })).toBe('food') })
    and('白飯味噌湯也一樣，等最久的先', () => { expect(first({ free: false, food: 11, bowls: 15 })).toBe('bowls') })
    and(`只剩一位外場（另一位去吃飯）：放了 ${SHORT_AFTER} 分鐘就去`, () => { expect(first({ servers: 1, free: false, food: SHORT_AFTER })).toBe('food') })
    but('外場有人有空，端菜是外場的事', () => { expect(first({ dirty: 1, food: 30 })).toBe('clear'); expect(partJobs({ ...quiet, food: 30 })).not.toContain('food') })
    and('兩位都在、菜才剛好，也先讓外場端', () => { expect(first({ dirty: 1, free: false, food: 3 })).toBe('clear') })
    and('沒有髒位子、外場又都在忙：菜一好他就端，碗等一下再洗', () => { expect(first({ free: false, food: 0, sink: 'due' })).toBe('food'); expect(first({ free: false, box: 1, sink: 'due' })).toBe('box') })
  })
  scenario('貨到門口', ({ then, and }) => {
    then('倉儲不在：他先去搬，不用老闆放下烤爐', () => { expect(first({ boxes: 'theirs', dirty: 2, bench: true })).toBe('boxes') })
    and('倉儲在：位子收好了再去幫忙一起搬', () => { expect(first({ boxes: 'help', dirty: 1 })).toBe('clear'); expect(first({ boxes: 'help', sink: 'due' })).toBe('boxes') })
    and('代倉儲去到一半：手上這件做完就出來搬', () => { expect(calledBack({ boxes: 'theirs', dirty: 0, bench: false, sink: null })).toBe(true); expect(calledBack({ boxes: null, dirty: 0, bench: false, sink: null })).toBe(false) })
    and('沒有倉儲的那天，第一位工讀生最先到店；有倉儲就是倉儲', () => {
      expect(portersOf([{ id: '外場', role: 'server' }, { id: '甲', role: 'part' }, { id: '乙', role: 'part' }])).toEqual(['甲'])
      expect(portersOf([{ id: '甲', role: 'part' }, { id: '倉儲', role: 'stock' }])).toEqual(['倉儲'])
    })
  })
  scenario('營業中掃走道', ({ then, but, and }) => {
    then('一小時沒掃了、走道上空著的有幾段，就去拿掃把', () => { expect(sweepsNow(SWEEP_EVERY, SWEEP_WORTH)).toBe(true) })
    but('一小時內才掃過，不再掃', () => { expect(sweepsNow(SWEEP_EVERY - 1, 9)).toBe(false) })
    and('到處都有人在吃、只剩一兩段能掃，不為了那一點去倉庫拿掃把', () => { expect(sweepsNow(999, SWEEP_WORTH - 1)).toBe(false) })
  })
  scenario('什麼事都沒有', ({ then, and }) => {
    then('撿掉在地上的，再拿掃把掃走道', () => { expect(partJobs(quiet)).toEqual(['strays', 'sweep']) })
    and('不管多忙，清單裡都沒有掌爐、穿串、調味、收錢', () => {
      const all = partJobs({ boxes: 'theirs', dirty: 5, bench: true, servers: 0, free: false, food: 40, bowls: 40, box: 40, sink: 'now', stock: { now: true, waited: 0 } })
      expect([...new Set(all)].sort()).toEqual(['bowls', 'box', 'boxes', 'clear', 'food', 'sink', 'stock', 'strays', 'sweep'].sort())
    })
  })
})

feature('倉儲不在的晚上，他那一輪是工讀生的（第 2029 項）', () => {
  scenario('有人在等的先去', ({ then, and, but }) => {
    const now = { now: true, waited: 0 }
    then('廁所沒紙、飲水機沒水、紙杯沒了、米桶見底、水槽邊的垃圾桶滿了，都算', () => {
      for (const c of [{ kind: 'roll', who: 'f' }, { kind: 'jug' }, { kind: 'cups' }, { kind: 'rice' }, { kind: 'bin', which: 'food' }] as const) expect(stockPresses(c, false, 0)).toBe(true)
    })
    and('冰箱裡有一種飲料賣光了、或老闆在補貨頁點了，也算', () => { expect(stockPresses({ kind: 'drinks', unit: 0 }, false, 1)).toBe(true); expect(stockPresses({ kind: 'drinks', unit: 0 }, true, 0)).toBe(true) })
    and('比洗碗、放太久的菜先', () => { expect(first({ stock: now, sink: 'due', free: false, food: 30 })).toBe('stock') })
    but('外面有人等位子，先收位子', () => { expect(first({ stock: now, dirty: 1, bench: true })).toBe('clear') })
  })
  scenario('不急的等有空', ({ then, and, but }) => {
    then('冰箱少了幾瓶、面紙快用完：位子收好、碗也洗了再去', () => {
      expect(stockPresses({ kind: 'drinks', unit: 1 }, false, 0)).toBe(false)
      expect(stockPresses({ kind: 'tissue', seat: 3 }, false, 0)).toBe(false)
      expect(partJobs({ ...quiet, dirty: 1, sink: 'due', stock: { now: false, waited: 5 } }).slice(0, 3)).toEqual(['clear', 'sink', 'stock'])
    })
    but(`碗一直有得洗：等了 ${STOCK_LATE} 分鐘就先去一趟`, () => { expect(first({ sink: 'due', stock: { now: false, waited: STOCK_LATE } })).toBe('stock') })
    and('都比拿掃把先', () => { expect(partJobs({ ...quiet, stock: { now: false, waited: 0 } })).toEqual(['stock', 'strays', 'sweep']) })
  })
  scenario('去到一半，外場缺人', ({ then, and, but }) => {
    then('手上這件做完，剩下的先放著回來：有人在等的位子還髒著', () => { expect(calledBack({ dirty: 1, bench: true, sink: null })).toBe(true) })
    and('髒了兩個位子，或沒有乾淨的碗了，也回來', () => { expect(calledBack({ dirty: 2, bench: false, sink: null })).toBe(true); expect(calledBack({ dirty: 0, bench: false, sink: 'now' })).toBe(true) })
    but('外場沒事，就一次做完', () => { expect(calledBack({ dirty: 1, bench: false, sink: 'due' })).toBe(false) })
  })
  scenario('兩位工讀生都在', ({ given, then, and }) => {
    const a = { id: 'a' }, b = { id: 'b' }
    given('一位顧外場、一位去後面', () => {})
    then('第二位去', () => { expect(stockBy([a, b])).toBe(b) })
    and('只有一位在，就是他；去休息、下班的不算', () => { expect(stockBy([a, null])).toBe(a); expect(stockBy([a, { ...b, off: true }])).toBe(a); expect(stockBy([null, { ...b, off: true }])).toBe(null) })
  })
})

feature('有工讀生在，外場先帶位、上菜（第 2029 項）', () => {
  scenario('洗碗交給工讀生', ({ then, and }) => {
    then('兩位外場都顧客人', () => { expect([0, 1].map((k) => dutyBeside(k, 2, 1, 5))).toEqual(['floor', 'floor']) })
    and('水槽滿到他洗不完，外場照以前分一位去洗', () => { expect([0, 1].map((k) => dutyBeside(k, 2, 1, SINK_FULL))).toEqual([0, 1].map((k) => dutyBeside(k, 2, 0, 0))) })
    and('他休息、下班了，也照以前分', () => { expect(new Set([0, 1].map((k) => dutyBeside(k, 2, 0, 5))).size).toBe(2) })
  })
})

feature('開店前老闆叫工讀生掃地（第 2029 項）', () => {
  scenario('地還沒掃才叫，掃好了就不叫', ({ then, and }) => {
    const here = [{ id: 'p', role: 'part' as Role }]
    then('地還沒掃：叫他', () => { expect(nextAsk(here, new Set(), true, false)).toBe('p') })
    and('地掃好了：不叫', () => { expect(nextAsk(here, new Set(), true, true)).toBe(null) })
  })
})
