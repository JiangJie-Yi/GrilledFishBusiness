import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { askDab, dabOn, dabS, dabWaits, inAir, legOf, letUp, mostFirst, newDabs, ROUND, paceBy, roundOf, ROW, saltHolds, stepDabs, THROW, type DabAt, type DabHow, type Dabs } from '@/game/staff/dabs'

type Lot = { on: string; kinds: string; share: number; first: boolean; byHand: boolean; at: number }
/** a night's seasoning, a frame at a time: `free` his hands, `at` where each thing is; what landed, when */
function grill(round = false) {
  const d: Dabs<string, string> = newDabs(), w = { d, lots: [] as Lot[], t: 0, begun: 0, free: true, at: {} as Record<string, DabAt> }
  const run = (s: number, dt = 1 / 60) => {
    for (let k = 0; k < s - 1e-9; k += dt) {
      w.t += dt
      if (stepDabs(d, dt, w.free, (how) => dabS(0, how), (on) => w.at[on] ?? 'here', (one, share, first, byHand) => w.lots.push({ on: one.on, kinds: one.kinds.join('+'), share, first, byHand, at: w.t }),
        undefined, round ? roundOf(0) : undefined)) w.begun++
    }
  }
  const ask = (on: string, kind: string, how: DabHow = 'pinch', wait = 5) => askDab(d, on, kind, how, 3, wait)
  const all = (on: string) => w.lots.filter((l) => l.on === on).reduce((s, l) => s + l.share, 0)
  return { w, run, ask, all }
}

feature('用手把料放上去：撒鹽、刷醬、撒粉', () => {
  scenario('手有空就做，料照手的節拍一次一次落下，合起來剛好一份', ({ given, when, then, and }) => {
    const g = grill()
    given('一支秋刀魚要撒鹽，手空著', () => { g.ask('秋刀魚', 'salt') })
    when('慢慢撒完一輪（2.3 秒）', () => { g.run(2.4) })
    then('鹽落三次，都是從手上落的', () => { expect(g.w.lots.length).toBe(3); expect(g.w.lots.every((l) => l.byHand)).toBe(true) })
    and('只有第一次會發出聲音、跳出美味的字', () => { expect(g.w.lots.map((l) => l.first)).toEqual([true, false, false]) })
    and('合起來剛好一份，之後不會再落', () => { expect(g.all('秋刀魚')).toBeCloseTo(1); g.run(3); expect(g.w.lots.length).toBe(3); expect(dabWaits(g.w.d, '秋刀魚')).toBe(false) })
  })
  scenario('手正忙：等手空了再撒，不會隔空先掉上去', ({ given, when, then, and }) => {
    const g = grill()
    given('決定撒鹽的時候，手上正拿著另一支', () => { g.w.free = false; g.ask('雞腿', 'salt') })
    when('過了 1.5 秒才放下那一支', () => { g.run(1.5) })
    then('這段時間什麼都沒落下，還在等', () => { expect(g.w.lots.length).toBe(0); expect(dabWaits(g.w.d, '雞腿')).toBe(true) })
    and('手一空就撒，一份不少', () => { g.w.free = true; g.run(2); expect(g.w.begun).toBe(1); expect(g.all('雞腿')).toBeCloseTo(1); expect(g.w.lots[0].byHand).toBe(true) })
  })
  scenario('一直沒空：最多等五秒，自己落上去，而且只落一次', ({ given, when, then, and }) => {
    const g = grill()
    given('手一直不得閒', () => { g.w.free = false; g.ask('香菇', 'soy', 'brush') })
    when('過了八秒', () => { g.run(8) })
    then('一次落完，不是用手的', () => { expect(g.w.lots.length).toBe(1); expect(g.w.lots[0]).toMatchObject({ share: 1, first: true, byHand: false }) })
    and('五秒到才落，之後手空了也不再撒第二次', () => { expect(g.w.lots[0].at).toBeGreaterThan(4.9); expect(g.w.lots[0].at).toBeLessThan(5.1); g.w.free = true; g.run(2); expect(g.w.lots.length).toBe(1) })
  })
  scenario('撒到一半被叫去做別的：剩下的一次落完，不少也不重複', ({ given, when, then }) => {
    const g = grill()
    given('正在撒，已經落了一下', () => { g.ask('鮭魚', 'salt'); g.run(1); expect(g.w.lots.length).toBe(1) })
    when('要去端另一支', () => { g.w.free = false; g.run(1) })
    then('還是剛好一份', () => { expect(g.all('鮭魚')).toBeCloseTo(1); expect(g.w.lots.length).toBe(2); expect(g.w.lots.filter((l) => l.first).length).toBe(1) })
  })
  scenario('同一支要放兩樣：還在等的併成一次，一起放', ({ given, when, then, and }) => {
    const g = grill()
    given('手正忙，同一支先決定撒七味粉，再決定擠檸檬；另一支要撒鹽', () => { g.w.free = false; g.ask('牛五花', 'shichimi', 'spoon'); g.ask('牛五花', 'lemon', 'spoon'); g.ask('玉米', 'salt') })
    when('手空了四秒', () => { g.w.free = true; g.run(4) })
    then('牛五花只伸手一次，兩樣一起落；玉米另外一次', () => { expect(g.w.begun).toBe(2); expect(new Set(g.w.lots.filter((l) => l.on === '牛五花').map((l) => l.kinds))).toEqual(new Set(['shichimi+lemon'])) })
    and('先決定的先放，都剛好一份', () => { expect(g.w.lots[0].on).toBe('牛五花'); expect(g.all('牛五花')).toBeCloseTo(1); expect(g.all('玉米')).toBeCloseTo(1) })
  })
  scenario('東西還沒到、到不了、或已經不見', ({ given, when, then, and }) => {
    const g = grill()
    given('一支還在拿來的路上、一支在手伸不到的盤子上、一支被丟掉了', () => { g.w.at = { 路上: 'coming', 盤子上: 'itself', 丟掉: 'gone' }; g.ask('路上', 'salt', 'pinch', 1); g.ask('盤子上', 'wasabi', 'spoon', 1); g.ask('丟掉', 'salt') })
    when('過了三秒', () => { g.run(3) })
    then('路上的不算等待時間，還在等它到', () => { expect(dabWaits(g.w.d, '路上')).toBe(true); expect(g.all('路上')).toBe(0) })
    and('手伸不到的自己落上去；丟掉的什麼都不落', () => { expect(g.all('盤子上')).toBe(1); expect(g.w.lots.find((l) => l.on === '盤子上')!.byHand).toBe(false); expect(g.all('丟掉')).toBe(0); expect(dabWaits(g.w.d, '丟掉')).toBe(false) })
    and('到了就撒', () => { g.w.at.路上 = 'here'; g.run(2); expect(g.all('路上')).toBeCloseTo(1) })
  })
  scenario('刷醬：手先伸到那一碟、沾一下、拿到料上，刷完放回去（第 1866 項）', ({ given, when, then, and }) => {
    const g = grill(true), legs: string[] = [], before = ROUND.reach + ROUND.dip + ROUND.over
    given('一條鰻魚該刷醬了，手空著', () => { g.ask('鰻魚', 'soy', 'brush') })
    when('做完一整輪', () => { for (let k = 0; k < 260; k++) { g.run(1 / 60); if (g.w.d.now) { const l = legOf(g.w.d, roundOf(0)).leg; if (legs[legs.length - 1] !== l) legs.push(l) } } })
    then('依序是伸手、沾醬、拿過去、刷、放回去', () => { expect(legs).toEqual(['reach', 'dip', 'over', 'on', 'back']) })
    and('刷子到了料上，醬才落上去，剛好一份', () => { expect(g.w.lots[0].at).toBeGreaterThan(before); expect(g.all('鰻魚')).toBeCloseTo(1); expect(g.w.lots.every((l) => l.byHand)).toBe(true) })
    and('做完手就空了', () => { expect(g.w.d.now).toBe(null) })
  })
  scenario('一排都要刷同一種醬：沾一次連刷三串，第四串再沾', ({ given, when, then, and }) => {
    const g = grill(true), rows: number[] = []
    given('四串雞肉都要刷醬，另一串要撒鹽', () => { for (const x of ['一', '二', '三']) g.ask(x, 'soy', 'brush', 20); g.ask('鹽', 'salt', 'pinch', 20); g.ask('四', 'soy', 'brush', 20) })
    when('一直做到做完', () => { let was: unknown = null; for (let k = 0; k < 1200; k++) { g.run(1 / 60); if (g.w.d.now && g.w.d.now !== was) rows.push(g.w.d.row); was = g.w.d.now } })
    then(`連著的不超過 ${ROW} 串，之後重新伸手去沾`, () => { expect(rows).toEqual([1, 2, 3, 1, 1]) })
    and('每一串都剛好一份，都是手做的', () => { for (const x of ['一', '二', '三', '四', '鹽']) expect(g.all(x)).toBeCloseTo(1); expect(g.w.lots.every((l) => l.byHand)).toBe(true) })
  })
  scenario('幾串都在等調味：烤得最久的先做', ({ given, when, then }) => {
    const g = grill(true), far: Record<string, number> = { 剛上火: 0.1, 剛好熟: 1.1, 半熟: 0.9 }
    given('手正忙，三串先後該調味', () => { g.w.free = false; for (const x of Object.keys(far)) g.ask(x, 'salt', 'pinch', 20) })
    when('手空了，照烤的程度排', () => { mostFirst(g.w.d, (x) => far[x]); g.w.free = true; g.run(14) })
    then('剛好熟的最先，剛上火的最後', () => { expect(g.w.lots.filter((l) => l.first).map((l) => l.on)).toEqual(['剛好熟', '半熟', '剛上火']) })
  })
  scenario('才伸手去拿刷子就有一串快焦了：先去救那一串，回來再刷', ({ given, when, then, and }) => {
    const g = grill(true)
    given('手正要去沾醬', () => { g.ask('鮭魚', 'soy', 'brush'); g.run(0.4); expect(dabOn(g.w.d)).toBe(true) })
    when('被叫去做別的', () => { g.w.free = false; g.run(0.5) })
    then('醬還沒落上去，還在等他', () => { expect(g.w.lots.length).toBe(0); expect(dabWaits(g.w.d, '鮭魚')).toBe(true) })
    and('手空了再刷，剛好一份', () => { g.w.free = true; g.run(3); expect(g.all('鮭魚')).toBeCloseTo(1); expect(g.w.lots[0].byHand).toBe(true) })
  })
  // (item 2025, the owner's 「老闆的烤法與灑鹽、塗醬料方法。感覺變得很優雅」)
  scenario('有空的時候慢慢撒、一筆一筆刷；單子多的時候快一點，還是看得出來（第 2025 項）', ({ given, when, then, and, but }) => {
    const all = (busy: number, how: DabHow) => { const r = roundOf(busy); return r.reach + r.dip + r.over + r.back + dabS(busy, how) }
    const w = { calm: {} as Record<string, number>, rush: {} as Record<string, number> }
    given('老闆要撒一條魚的鹽、刷一串的醬', () => {})
    when('一次店裡很閒，一次火上站滿', () => { for (const how of ['pinch', 'brush'] as const) { w.calm[how] = all(0, how); w.rush[how] = all(1, how) } })
    then('閒的時候，鹽在手上搓兩秒以上，一筆醬從頭到尾超過半秒', () => { expect(dabS(0, 'pinch')).toBeGreaterThan(2); expect(dabS(0, 'brush') * 0.34).toBeGreaterThan(0.5) })
    and('沾醬會在罐口停一下，把多的刮掉', () => { expect(ROUND.dip).toBeGreaterThan(ROUND.reach) })
    but('忙的時候整套一秒半，不拖慢出菜；撒的那一下仍然超過大半秒，看得出來', () => { expect(w.rush.pinch).toBeLessThan(1.6); expect(w.rush.brush).toBeLessThan(1.6); expect(dabS(1, 'pinch')).toBeGreaterThan(0.75); expect(dabS(1, 'brush')).toBeGreaterThan(0.75) })
    and('後面還有兩串在等他的手，就用忙的速度；沒人等，火上又不多，就慢慢來', () => { expect(paceBy(0.1, 0)).toBe(0.1); expect(paceBy(0, 1)).toBe(0.5); expect(paceBy(0, 2)).toBe(1); expect(paceBy(0.7, 1)).toBe(0.7); expect(paceBy(0, -1)).toBe(0) })
  })
  scenario('好幾條都在等鹽：抓一把，從高處一次撒過一整排（第 2025 項）', ({ given, when, then, and, but }) => {
    const d: Dabs<string, string> = newDabs(), lots: { on: string; share: number }[] = [], w = { gone: '', free: true, s: 0 }
    const run = (s: number) => { for (let k = 0; k < s; k += 1 / 60) stepDabs(d, 1 / 60, w.free, (how) => dabS(1, how), (on) => (on === w.gone ? 'gone' : 'here'), (one, share) => { lots.push({ on: one.on, share }) }, undefined, roundOf(1), { holds: () => false }) }
    const all = (on: string) => lots.filter((l) => l.on === on).reduce((n, l) => n + l.share, 0)
    given('五條魚都剛上爐，另外一串要刷醬', () => { for (const on of ['甲', '乙', '丙', '丁', '戊']) askDab(d, on, 'salt', 'pinch', 1, 18); askDab(d, '己', 'soy', 'brush', 1, 18) })
    when('他抓起第一把', () => { run(0.02); w.s = d.pre + d.s + d.post })
    then('這一把同時給四條，每一條都算有人在照顧', () => { expect(d.now?.also?.length).toBe(THROW.most - 1); expect(dabWaits(d, '丁')).toBe(true); expect(d.line.map((x) => x.on)).toEqual(['戊', '己']) })
    and('比一條一條撒省時間：四條一把，不到四把的一半', () => { const r = roundOf(1), alone = r.reach + r.dip + r.over + r.back + dabS(1, 'pinch'); expect(w.s).toBeLessThan((4 * alone) / 2) })
    and('撒到一半有一條被拿走，其他的照樣撒完，一份不多不少', () => { w.gone = '甲'; run(8); for (const on of ['乙', '丙', '丁', '戊']) expect(all(on)).toBeCloseTo(1); expect(all('己')).toBeCloseTo(1) })
    but('才伸手去抓鹽就被叫走：四條都回去等，一條都不會漏', () => { w.gone = ''; lots.length = 0; for (const on of ['子', '丑', '寅']) askDab(d, on, 'salt', 'pinch', 1, 18); run(0.1); w.free = false; run(0.05); expect(d.line.length).toBe(3); w.free = true; run(8); for (const on of ['子', '丑', '寅']) expect(all(on)).toBeCloseTo(1) })
  })
  scenario('忙的時候只有一條等鹽：等下一條上了爐一起撒，最多等七秒（第 2025 項）', ({ given, when, then, and, but }) => {
    given('砧板上還有幾串等著上爐', () => {})
    when('火上只有一條在等鹽', () => {})
    then('先等一下，把下一串放上去', () => { expect(saltHolds({ pressed: 1, here: 1, coming: true, waited: 2 })).toBe(true) })
    and('湊到兩條就撒', () => { expect(saltHolds({ pressed: 1, here: 2, coming: true, waited: 2 })).toBe(false) })
    but('等了七秒、後面沒有了、或他有空的時候，一條也馬上撒', () => { expect(saltHolds({ pressed: 1, here: 1, coming: true, waited: 7 })).toBe(false); expect(saltHolds({ pressed: 1, here: 1, coming: false, waited: 0 })).toBe(false); expect(saltHolds({ pressed: 0, here: 1, coming: true, waited: 0 })).toBe(false) })
  })
  scenario('一格的長短不影響落了多少（二倍速、掉幀）', ({ given, when, then }) => {
    const w = { sums: [] as number[] }
    given('同一支撒鹽', () => {})
    when('一格 1/60 秒、1/15 秒、0.4 秒，各撒一次', () => { for (const dt of [1 / 60, 1 / 15, 0.4]) { const g = grill(); g.ask('魚', 'salt'); g.run(2.4, dt); w.sums.push(g.all('魚')) } })
    then('都剛好一份', () => { for (const s of w.sums) expect(s).toBeCloseTo(1) })
  })
  scenario('鹽粒從手指落到料上：拋出去的時間和高度算得剛好', ({ given, when, then }) => {
    const g = 4.5
    given('手在料上方 25 公分、旁邊 30 公分', () => {})
    when('照算好的時間飛', () => {})
    then('時間到時剛好落在料的高度', () => { for (const [up, flat] of [[0.25, 0.3], [0.1, 0.9], [-0.05, 0.2]]) { const t = inAir(flat), v = letUp(up, t, g); expect(up + v * t - (g / 2) * t * t).toBeCloseTo(0) } })
  })
})
