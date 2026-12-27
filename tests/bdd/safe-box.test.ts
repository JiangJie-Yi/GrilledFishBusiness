// 老闆把收銀機的錢拿上二樓收進保險箱（第 1639 項，店主 12-13：「下班後老闆會把錢都收走不會留，這邊要做改動，都會把錢拿到2樓保險箱」）
// 錢在哪裡（錢袋、保險箱）只是位置；帳上的存款 savingsOf 與手上現金 cashInHand 在放進保險箱前後都不變（賒帳上限、收店線讀的是它們，第 1645 項）
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CASH, unitsOf } from '@/data/cash'
import type { Currency } from '@/data/currency'
import { STRAP, layStack, placedStacks, safeStacks, sizeOfStack, stacksTotal, tidyStacks, type SafeStack } from '@/game/money/safeStacks'
import { STASH_COLS, STASH_ROWS } from '@/game/play/stash'
import { bagToSafe, intoBag, intoSafe, newSafeBox, safeFrom, safeHolds, type SafeBox } from '@/game/money/safeBox'
import { cashInHand, savingsOf, stockBudget, type CashBooks } from '@/game/money/economy'
import { LOOK_S, SAFE_BEAT, SAFE_DROP, SAFE_LATEST, crouchOf, dialOf, doorOf, lookAt, lodgerWatch, reachOf, safeBeat, safeClear, safeDropS, safeGo, safeLate, safeNext, safeRewind, safeStartS,
  safeTripS, safeTurnBack, type LodgerNow, type Watch } from '@/game/staff/safeTrip'
import { CLIMB_S, SLEEP_TO, WALK_MPS, lightOutAt } from '@/game/staff/dormLife'
import { OPEN_AT, CLOSE_AT } from '@/game/world/hours'

/** a night's books: 30,000 of cash bills paid into the till, nothing taken out of it yet */
const night = (): CashBooks => ({ revenue: 30000, bought: 5000, fuel: 800, wage: 6000, tillIn: 30000, till: 0 })

feature('打烊後老闆把錢拿上二樓保險箱', () => {
  scenario('老闆從收銀機拿出來的錢先進錢袋，放進保險箱那一刻才到保險箱', ({ given, when, then, and }) => {
    let s: SafeBox = newSafeBox()
    given('保險箱是空的', () => { s = newSafeBox() })
    when('他從收銀機的格子拿出 12,000 和 3,500', () => { s = intoBag(intoBag(s, 12000), 3500) })
    then('錢在錢袋裡，保險箱還是空的', () => {
      expect(s.bag).toBe(15500)
      expect(s.safe).toBe(0)
      expect(bagToSafe(s)).toBe(true)
    })
    when('他把錢袋放進保險箱', () => { s = intoSafe(s) })
    then('錢袋空了，保險箱裡有 15,500', () => {
      expect(s.bag).toBe(0)
      expect(s.safe).toBe(15500)
      expect(bagToSafe(s)).toBe(false)
    })
  })

  scenario('放進保險箱前後，存款 savingsOf 與手上現金 cashInHand 都不變', ({ given, when, then, and }) => {
    let b = night(), s = newSafeBox(), before = { cash: 0, savings: 0, budget: 0 }
    given('收銀機收了一晚的現金營收，老闆把多出找零的 30,000 拿出來（帳上記 till）', () => {
      b = night()
      b = { ...b, till: (b.till ?? 0) + 30000 }
      s = intoBag(s, 30000)
      const cash = cashInHand(b)
      before = { cash, savings: savingsOf(cash, b), budget: stockBudget(savingsOf(cash, b)) }
    })
    when('他把錢袋放進保險箱', () => { s = intoSafe(s, cashInHand(b)) })
    then('帳本沒有多一筆，手上現金與存款都跟放進去之前一樣', () => {
      const cash = cashInHand(b)
      expect(cash).toBe(before.cash)
      expect(savingsOf(cash, b)).toBe(before.savings)
    })
    and('賒帳進貨的上限也一樣', () => { expect(stockBudget(savingsOf(cashInHand(b), b))).toBe(before.budget) })
    and('錢在保險箱裡', () => { expect(safeHolds(s, cashInHand(b))).toBe(30000) })
  })

  scenario('從收銀機拿錢的前後，存款也不變（錢從抽屜換到手上）', ({ given, when, then }) => {
    let b = night(), savings = 0
    given('一晚的帳，錢還在收銀機裡', () => { b = night(); savings = savingsOf(cashInHand(b), b) })
    when('老闆拿出 30,000', () => { b = { ...b, till: (b.till ?? 0) + 30000 } })
    then('存款一樣', () => { expect(savingsOf(cashInHand(b), b)).toBe(savings) })
  })

  scenario('保險箱裡的錢不會比店裡的現金多：花掉的就是從保險箱拿的', ({ given, when, then, and }) => {
    let s = newSafeBox()
    given('保險箱裡有 40,000', () => { s = newSafeBox(40000) })
    when('店裡的現金只剩 25,000', () => { /* (spent on stock) */ })
    then('保險箱裡算 25,000', () => { expect(safeHolds(s, 25000)).toBe(25000) })
    when('之後又收進 10,000（現金變 35,000）', () => { s = intoSafe(intoBag(s, 10000), 35000) })
    then('保險箱裡是 35,000，花掉的不會再回來', () => { expect(s.safe).toBe(35000) })
    and('現金是負的時候，保險箱是空的', () => { expect(safeHolds(newSafeBox(5000), -1000)).toBe(0) })
  })

  scenario('存檔裡讀回保險箱的錢：舊存檔沒有這一項就是空的', ({ then }) => {
    then('數字照讀，沒有、不是數字、負的都不算', () => {
      expect(safeFrom(12345)).toBe(12345)
      expect(safeFrom(undefined)).toBe(null)
      expect(safeFrom('100')).toBe(null)
      expect(safeFrom(-5)).toBe(null)
      expect(safeFrom(Number.NaN)).toBe(null)
    })
  })
})

feature('老闆在保險箱前的動作', () => {
  const walk = 2.4
  scenario('上樓、走到保險箱前、蹲下、轉密碼、開門、放進去、關門、轉鎖、站起來、走回去、下樓', ({ then, and }) => {
    then('照這個順序', () => {
      const seen: string[] = []
      for (let t = 0; t <= safeTripS(walk) + 0.1; t += 0.05) {
        const p = safeBeat(t, walk).phase
        if (seen[seen.length - 1] !== p) seen.push(p)
      }
      expect(seen).toEqual(['climb', 'walk', 'turn', 'crouch', 'unlock', 'open', 'put', 'shut', 'lock', 'rise', 'back', 'down', 'done'])
    })
    and('整趟的時間是兩段樓梯、兩段走路加上在保險箱前的動作', () => {
      const at = Object.values(SAFE_BEAT).reduce((a, b) => a + b, 0)
      expect(safeTripS(walk)).toBeCloseTo(2 * CLIMB_S + 2 * walk / WALK_MPS + at, 6)
    })
  })

  scenario('錢在放進去的那一刻離手：門開著、手伸到最裡面', ({ then, and }) => {
    const t = safeDropS(walk), b = safeBeat(t + 1e-6, walk)
    then('那時是「放進去」的中段', () => { expect(b.phase).toBe('put'); expect(b.k).toBeCloseTo(SAFE_DROP, 3) })
    and('門全開、人蹲著', () => { expect(doorOf(b)).toBe(1); expect(crouchOf(b)).toBe(1) })
    and('手伸得比門口還深', () => {
      const deepest = Math.max(...Array.from({ length: 101 }, (_, i) => reachOf({ phase: 'put', k: i / 100 })))
      expect(reachOf(b)).toBeCloseTo(deepest, 2)
      expect(reachOf(b)).toBeGreaterThan(1)
    })
  })

  scenario('門在蹲下以前、站起來以後都是關的；密碼轉回原位才算鎖好', ({ then, and }) => {
    then('蹲下、站起來、走路時門是關的', () => {
      for (const phase of ['walk', 'turn', 'crouch', 'unlock', 'lock', 'rise', 'back'] as const) for (const k of [0, 0.5, 0.99]) expect(Math.abs(doorOf({ phase, k }))).toBeLessThan(1e-9)
    })
    and('關門時門會碰到框彈一下，但不會再打開超過 5%', () => {
      for (let k = 0; k <= 1; k += 0.01) expect(doorOf({ phase: 'shut', k })).toBeLessThan(k < 0.8 ? 1.0001 : 0.05)
    })
    and('開門時撞到底會稍微超過再回來，最後停在全開', () => {
      expect(Math.max(...Array.from({ length: 101 }, (_, i) => doorOf({ phase: 'open', k: i / 100 })))).toBeGreaterThan(1)
      expect(doorOf({ phase: 'open', k: 1 })).toBeCloseTo(1, 6)
    })
    and('密碼轉到號碼才開門，鎖上時轉離號碼', () => {
      expect(dialOf({ phase: 'unlock', k: 1 })).toBeCloseTo(0.7, 6)
      expect(dialOf({ phase: 'open', k: 0 })).toBeCloseTo(0.7, 6)
      expect(dialOf({ phase: 'lock', k: 1 })).toBeCloseTo(-1, 6)
    })
  })
})

// （第 1741 項，店主 12-20：「老闆在員工面前開保險箱?」）保險箱在二樓員工住的那一間：房裡有人醒著（坐著、走進來、在洗澡、剛洗完）就先不上去，
// 錢袋帶在身上；開到一半有人進來，錢還沒放進去就關上、帶著下樓；一整晚錢一定會進保險箱（最晚早上 SAFE_LATEST 不管誰在都去）
const DAY = 3
/** one living in, up there at `minute` of the morning (the clock's minute of the day), their bath tonight from `bath` (minute of the day) */
const lodger = (minute: number, o: Partial<LodgerNow> & { bathAt?: number } = {}): LodgerNow => ({
  here: true, minute, now: DAY * 1440 + minute, upFor: null, ...o,
  bath: o.bathAt !== undefined ? { from: DAY * 1440 + o.bathAt, to: DAY * 1440 + o.bathAt + 26 } : (o.bath ?? null),
})
const at = (h: number, m = 0) => h * 60 + m
/** the owner's trip as staff/Boss runs it, a frame at a time, the room looked at each frame (`seen`: someone awake up there, `s` into it);
 * where the money is at the end, and how the door and the bag went */
function trip(seen: (s: number) => boolean, { walk = 2.4, forced = false, bag = 50000 } = {}) {
  let t = 0, back = 0 as 0 | 1 | 2, put = false, box = intoBag(newSafeBox(), bag), s = 0, turnedAt = -1, doorAtTurn = 0, doorAfter = 0, deepest = 0
  const phases: string[] = []
  for (let guard = 0; guard < 100000 && t < safeTripS(walk); guard++) {
    const dt = 1 / 60
    s += dt
    t = back === 1 ? safeRewind(t, dt, walk) : t + dt
    if (back === 1 && t >= safeStartS('back', walk)) back = 2
    if (!put && !back && !forced && seen(s)) {
      const tb = safeTurnBack(t, walk)
      if (tb) { doorAtTurn = doorOf(safeBeat(t, walk)); t = tb.t; back = tb.rewind ? 1 : 2; turnedAt = s }
    }
    if (!put && !back && t >= safeDropS(walk)) { put = true; box = intoSafe(box) }
    const b = safeBeat(t, walk)
    if (phases[phases.length - 1] !== b.phase) phases.push(b.phase)
    if (turnedAt >= 0) doorAfter = Math.max(doorAfter, doorOf(b) - doorAtTurn)
    if (b.phase === 'put') deepest = Math.max(deepest, b.k)
  }
  if (!put && !back) { put = true; box = intoSafe(box) }
  return { box, back, turned: turnedAt >= 0, doorAfter, phases, deepest, end: safeBeat(t, walk) }
}

feature('收完錢櫃，先關抽油煙機，才把錢拿上樓（第 1836 項）', () => {
  scenario('剛從收銀台回到爐前，錢袋在身上', ({ then, and, but }) => {
    then('抽油煙機還在轉：先不上樓，等他關掉', () => { expect(safeNext(true, true, true)).toBe('hood') })
    and('關掉了、樓上沒有人醒著：就拿上去', () => { expect(safeNext(true, true, false)).toBe('up') })
    but('樓上還有人醒著：晚點再收，跟抽油煙機開著沒開著無關', () => { expect(safeNext(true, false, false)).toBe('later'); expect(safeNext(true, false, true)).toBe('later') })
    and('今天沒有錢要收：沒有這一趟', () => { expect(safeNext(false, true, true)).toBe('none'); expect(safeNext(false, false, false)).toBe('none') })
  })
})

feature('老闆不在員工面前開保險箱', () => {
  scenario('房裡有員工醒著時老闆不開保險箱', ({ given, when, then, and }) => {
    let ws: Watch[] = []
    given('收店後 05:00，一位住宿的員工坐在矮桌旁等 05:10 輪到洗澡，另一位（今天休假，晚上就洗過了）已經睡了', () => {
      ws = [lodgerWatch(lodger(at(5), { bathAt: at(5, 10) })), lodgerWatch(lodger(at(5), { bath: { from: (DAY - 1) * 1440 + at(21), to: (DAY - 1) * 1440 + at(21, 26) } }))]
    })
    then('第一位醒著，第二位睡著', () => { expect(ws).toEqual(['awake', 'asleep']) })
    and('老闆不上樓', () => { expect(safeClear(ws)).toBe(false); expect(safeGo(ws, at(5))).toBe(false) })
    when('換成正在洗澡、剛從樓梯上來、還在樓下往員工門走的', () => {
      ws = [lodgerWatch(lodger(at(5, 20), { bathAt: at(5, 10) })), lodgerWatch(lodger(at(5), { upFor: 2 })), lodgerWatch(lodger(at(5), { here: false, coming: true }))]
    })
    then('都算看得到，老闆也不上樓', () => { expect(ws).toEqual(['awake', 'awake', 'awake']); expect(safeGo(ws, at(5, 20))).toBe(false) })
    and('白天（十一點起）在房裡休息的也算醒著', () => { expect(lodgerWatch(lodger(at(13)))).toBe('awake') })
    and('提早收店（晚上八點）大家都還醒著，也不上樓', () => { expect(safeGo([lodgerWatch(lodger(at(20)))], at(20))).toBe(false) })
  })

  scenario('員工睡著後老闆去存', ({ given, then, and }) => {
    let ws: Watch[] = []
    given('05:10 洗澡的那位 05:36 洗完、走回棉被躺下；06:00 兩位都睡了', () => {
      ws = [lodgerWatch(lodger(at(6), { bathAt: at(5, 10) })), lodgerWatch(lodger(at(6), { bathAt: at(4, 35) }))]
    })
    then('兩位都睡著，老闆上樓存錢', () => { expect(ws).toEqual(['asleep', 'asleep']); expect(safeGo(ws, at(6))).toBe(true) })
    and('剛洗完、還在走回棉被、剛躺下還沒睡著的時候還不去', () => {
      expect(lodgerWatch(lodger(at(5, 37), { bathAt: at(5, 10) }))).toBe('awake')
      expect(lodgerWatch(lodger(at(5, 44), { bathAt: at(5, 10) }))).toBe('asleep')
    })
    and('房裡沒有人（下樓了、跟老闆在吧台）也去', () => { expect(safeGo([lodgerWatch(lodger(at(5), { here: false }))], at(5))).toBe(true) })
  })

  // （第 1960 項：住樓上的最多三個人，最後一個洗好、再坐一會兒，燈才一起關）
  scenario('三個人住在二樓：燈關了、三個都睡著了才上去存', ({ given, then, and, but }) => {
    const three = (m: number) => {
      const ls = [lodger(m, { bathAt: at(2, 10) }), lodger(m, { bathAt: at(2, 40) }), lodger(m, { bathAt: at(3, 10) })], light = lightOutAt(m, DAY * 1440 + m, ls)
      return ls.map((l) => lodgerWatch({ ...l, light }))
    }
    let ws: Watch[] = []
    given('02:50，第一個早就洗好了，另外兩個一個在洗、一個在等', () => { ws = three(at(2, 50)) })
    then('洗好的也還坐著等大家，三個都醒著，老闆不上去', () => { expect(ws).toEqual(['awake', 'awake', 'awake']); expect(safeGo(ws, at(2, 50))).toBe(false) })
    but('最後一個 03:36 洗好、十分鐘後熄燈，大家躺好睡著以後就可以', () => { expect(safeGo(three(at(3, 50)), at(3, 50))).toBe(false); expect(three(at(4, 10))).toEqual(['asleep', 'asleep', 'asleep']); expect(safeGo(three(at(4, 10)), at(4, 10))).toBe(true) })
    and('有一個還沒上樓：燈不會先關，不會趁這時候去', () => {
      const m = at(2, 50), ls = [lodger(m), lodger(m), lodger(m, { here: false, coming: true })]
      expect(lightOutAt(m, DAY * 1440 + m, ls)).toBe(null)
      expect(ls.map((l) => lodgerWatch({ ...l, light: null }))).toEqual(['awake', 'awake', 'awake'])
    })
  })

  scenario('開到一半有人進來，錢沒放就帶著下樓', ({ given, when, then, and }) => {
    const walk = 2.4, comeIn = safeStartS('open', walk) + SAFE_BEAT.open * 0.6
    let r = trip(() => false), books = night(), savings = 0
    given('老闆上樓時房裡沒人醒著；一晚的帳', () => { books = { ...night(), till: 30000 }; savings = savingsOf(cashInHand(books), books) })
    when('門開到一半，有員工走進房間', () => { r = trip((s) => s >= comeIn) })
    then('他停下來，照原路關門、轉回密碼、站起來，從那裡走回樓梯下樓', () => {
      expect(r.turned).toBe(true)
      expect(r.back).toBe(2)
      expect(r.doorAfter).toBeLessThan(1e-9)
      expect(r.end.phase).toBe('done')
      expect(r.phases.slice(-3)).toEqual(['back', 'down', 'done'])
      expect(r.phases).not.toContain('lock')
    })
    and('錢還在錢袋裡，保險箱是空的，手沒伸進去放', () => { expect(r.box).toEqual({ bag: 50000, safe: 0 }); expect(r.deepest).toBe(0) })
    and('帳本沒動，存款跟之前一樣', () => { expect(savingsOf(cashInHand(books), books)).toBe(savings) })
    when('錢已經放進去以後才有人進來', () => { r = trip((s) => s >= safeDropS(walk) + 0.2) })
    then('照常關門、上鎖、離開，錢在保險箱裡', () => { expect(r.turned).toBe(false); expect(r.box).toEqual({ bag: 0, safe: 50000 }); expect(r.phases).toContain('lock') })
    when('在樓梯上、走過去的途中、轉向保險箱時有人進來', () => {
      for (const p of ['climb', 'walk', 'turn'] as const) {
        const x = trip((s) => s >= safeStartS(p, walk) + 0.1)
        expect(x.turned).toBe(true)
        expect(x.box.bag).toBe(50000)
        expect(x.phases).not.toContain('crouch')
      }
    })
    then('都直接回頭下樓，不蹲下開門', () => { /* (above) */ })
  })

  scenario('錢一整晚一定進保險箱', ({ given, then, and }) => {
    const firstGo = (watch: (minute: number) => Watch[]) => {
      for (let m = CLOSE_AT; m < OPEN_AT; m++) if (safeGo(watch(m), m)) return m
      return -1
    }
    given('收店後老闆拿著錢袋，每分鐘看一次樓上', () => { /* (firstGo) */ })
    then('兩位員工輪流洗澡（04:40、05:12）後睡下：最晚的那位睡著就去，在早上六點以前', () => {
      const m = firstGo((m) => [lodgerWatch(lodger(m, { bathAt: at(4, 40) })), lodgerWatch(lodger(m, { bathAt: at(5, 12) }))])
      expect(m).toBeGreaterThan(at(5, 38))
      expect(m).toBeLessThan(at(6))
    })
    and('員工整晚都醒著（不睡在那間）：照最晚的時間點進去，在開店以前', () => {
      expect(firstGo(() => ['awake', 'awake'])).toBe(SAFE_LATEST)
      expect(SAFE_LATEST).toBeLessThan(SLEEP_TO)
      expect(safeLate(SAFE_LATEST)).toBe(true)
      expect(safeLate(OPEN_AT)).toBe(false)
      expect(safeLate(at(5))).toBe(false)
    })
    and('最晚的那一趟有人進來也不回頭，錢放進去', () => {
      const r = trip(() => true, { forced: true })
      expect(r.turned).toBe(false)
      expect(r.box).toEqual({ bag: 0, safe: 50000 })
    })
    and('被打斷下樓以後，下一趟房裡沒人就把錢放進去', () => {
      const first = trip((s) => s >= safeStartS('unlock', 2.4) + 0.3)
      expect(first.box.bag).toBe(50000)
      let box = first.box
      const again = trip(() => false, { bag: box.bag })
      box = again.box
      expect(box).toEqual({ bag: 0, safe: 50000 })
    })
  })
})

// ---- 第 2013 項，店主 12-27：「保險箱要做的跟藏寶箱一樣。」：點了打得開，裡面的錢照現在的幣別、實際的金額，一疊一疊放在格子裡
/** 每一疊佔的格子：不疊在別疊上、不超出箱子 */
const squares = (lies: Record<string, { at: readonly [number, number] }>) => {
  const on = new Set<string>()
  for (const [id, { at: [x, y] }] of Object.entries(lies)) {
    const [w, h] = sizeOfStack(id)
    for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) {
      expect(i >= 0 && i < STASH_COLS && j >= 0 && j < STASH_ROWS && !on.has(`${i},${j}`), `${id} 在 ${i},${j}`).toBe(true)
      on.add(`${i},${j}`)
    }
  }
}
feature('點開保險箱：裡面的錢放在跟藏寶箱一樣的格子裡', () => {
  scenario('台、美、日三種幣別，多少錢都一塊不差、都放得下', ({ given, then, and }) => {
    const sums = [0, 1, 7, 680, 4999, 15500, 99999, 123456, 312450, 1234567, 45678901]
    const all: { cur: Currency; units: number; list: SafeStack[] }[] = []
    given('保險箱裡從 0 元到四千多萬', () => { for (const cur of ['NTD', 'JPY', 'USD'] as const) for (const n of sums) { const units = unitsOf(n, cur); all.push({ cur, units, list: safeStacks(units, cur) }) } })
    then('一疊一疊加起來就是保險箱裡的錢', () => { for (const { units, list } of all) expect(stacksTotal(list)).toBe(units) })
    and('只有那種幣別有的面額，最大的鈔票每一百張綁成一束', () => {
      for (const { cur, list } of all) for (const s of list) {
        expect(CASH[cur].all).toContain(s.v)
        if (s.straps) expect(s.n).toBe(s.straps * STRAP)
        else expect(s.n).toBeLessThan(STRAP)
      }
    })
    and('每一疊都有自己的格子，不重疊、不超出', () => { for (const { list } of all) { const lies = tidyStacks(list); expect(Object.keys(lies).length).toBe(list.length); squares(lies) } })
  })
  scenario('跟藏寶箱一樣可以自己擺：移到空格、跟別疊對調；錢變了又放不下就重新排好', ({ given, when, then, and }) => {
    const list = safeStacks(312450, 'NTD')
    let lies = tidyStacks(list)
    given('312,450 元：三束千元鈔、12 張千元鈔、4 張百元鈔、一個 50 元', () => { expect(list.map((s) => [s.id, s.n])).toEqual([['s0', 100], ['s1', 100], ['s2', 100], ['n1000', 12], ['n100', 4], ['c50', 1]]) })
    when('把硬幣拿到右下角', () => { lies = layStack(lies, 'c50', [10, 6])! })
    then('它就在那裡，其他的沒動', () => { expect(lies.c50.at).toEqual([10, 6]); expect(lies.s0.at).toEqual([0, 0]); squares(lies) })
    when('把第一束放到百元鈔上', () => { lies = layStack(lies, 's0', lies.n100.at)! })
    then('兩疊對調', () => { expect(lies.n100.at).toEqual([0, 0]); squares(lies) })
    and('放到箱子外面不行', () => { expect(layStack(lies, 's1', [10, 0])).toBeNull() })
    and('同樣的錢再打開，還是擺成那樣', () => { expect(placedStacks(list, lies)).toEqual(lies) })
    and('多了一種面額（312,455 元）就重新排好', () => { const more = safeStacks(312455, 'NTD'); expect(placedStacks(more, lies)).toEqual(tidyStacks(more)) })
  })
  scenario('點了：轉盤先轉、把手扳下、門才開；關的時候倒著回去', ({ then, and }) => {
    then('一開始門關著、把手沒動', () => { expect(lookAt(0)).toEqual({ dial: 0, lever: 0, door: 0 }) })
    and('把手扳到底以前門不會動', () => { for (let t = 0; t <= LOOK_S; t += 0.01) { const p = lookAt(t); if (p.lever < 0.999) expect(p.door).toBe(0); if (p.lever > 0) expect(p.dial).toBeCloseTo(0.45, 5) } })
    and('到時間門全開', () => { expect(lookAt(LOOK_S).door).toBeCloseTo(1, 5); expect(lookAt(LOOK_S).lever).toBe(1) })
  })
})
