import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { askDab, dabS, dabWaits, inAir, letUp, newDabs, stepDabs, type DabAt, type DabHow, type Dabs } from '@/game/staff/dabs'

type Lot = { on: string; kinds: string; share: number; first: boolean; byHand: boolean; at: number }
/** a night's seasoning, a frame at a time: `free` his hands, `at` where each thing is; what landed, when */
function grill() {
  const d: Dabs<string, string> = newDabs(), w = { d, lots: [] as Lot[], t: 0, begun: 0, free: true, at: {} as Record<string, DabAt> }
  const run = (s: number, dt = 1 / 60) => {
    for (let k = 0; k < s - 1e-9; k += dt) {
      w.t += dt
      if (stepDabs(d, dt, w.free, dabS(0), (on) => w.at[on] ?? 'here', (one, share, first, byHand) => w.lots.push({ on: one.on, kinds: one.kinds.join('+'), share, first, byHand, at: w.t }))) w.begun++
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
    when('撒完一輪（0.9 秒）', () => { g.run(1) })
    then('鹽落三次，都是從手上落的', () => { expect(g.w.lots.length).toBe(3); expect(g.w.lots.every((l) => l.byHand)).toBe(true) })
    and('只有第一次會發出聲音、跳出美味的字', () => { expect(g.w.lots.map((l) => l.first)).toEqual([true, false, false]) })
    and('合起來剛好一份，之後不會再落', () => { expect(g.all('秋刀魚')).toBeCloseTo(1); g.run(3); expect(g.w.lots.length).toBe(3); expect(dabWaits(g.w.d, '秋刀魚')).toBe(false) })
  })
  scenario('手正忙：等手空了再撒，不會隔空先掉上去', ({ given, when, then, and }) => {
    const g = grill()
    given('決定撒鹽的時候，手上正拿著另一支', () => { g.w.free = false; g.ask('雞腿', 'salt') })
    when('過了 1.5 秒才放下那一支', () => { g.run(1.5) })
    then('這段時間什麼都沒落下，還在等', () => { expect(g.w.lots.length).toBe(0); expect(dabWaits(g.w.d, '雞腿')).toBe(true) })
    and('手一空就撒，一份不少', () => { g.w.free = true; g.run(1); expect(g.w.begun).toBe(1); expect(g.all('雞腿')).toBeCloseTo(1); expect(g.w.lots[0].byHand).toBe(true) })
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
    given('正在撒，已經落了一下', () => { g.ask('鮭魚', 'salt'); g.run(0.4); expect(g.w.lots.length).toBe(1) })
    when('要去端另一支', () => { g.w.free = false; g.run(1) })
    then('還是剛好一份', () => { expect(g.all('鮭魚')).toBeCloseTo(1); expect(g.w.lots.length).toBe(2); expect(g.w.lots.filter((l) => l.first).length).toBe(1) })
  })
  scenario('同一支要放兩樣：還在等的併成一次，一起放', ({ given, when, then, and }) => {
    const g = grill()
    given('手正忙，同一支先決定撒七味粉，再決定擠檸檬；另一支要撒鹽', () => { g.w.free = false; g.ask('牛五花', 'shichimi', 'spoon'); g.ask('牛五花', 'lemon', 'spoon'); g.ask('玉米', 'salt') })
    when('手空了三秒', () => { g.w.free = true; g.run(3) })
    then('牛五花只伸手一次，兩樣一起落；玉米另外一次', () => { expect(g.w.begun).toBe(2); expect(new Set(g.w.lots.filter((l) => l.on === '牛五花').map((l) => l.kinds))).toEqual(new Set(['shichimi+lemon'])) })
    and('先決定的先放，都剛好一份', () => { expect(g.w.lots[0].on).toBe('牛五花'); expect(g.all('牛五花')).toBeCloseTo(1); expect(g.all('玉米')).toBeCloseTo(1) })
  })
  scenario('東西還沒到、到不了、或已經不見', ({ given, when, then, and }) => {
    const g = grill()
    given('一支還在拿來的路上、一支在手伸不到的盤子上、一支被丟掉了', () => { g.w.at = { 路上: 'coming', 盤子上: 'itself', 丟掉: 'gone' }; g.ask('路上', 'salt', 'pinch', 1); g.ask('盤子上', 'wasabi', 'spoon', 1); g.ask('丟掉', 'salt') })
    when('過了三秒', () => { g.run(3) })
    then('路上的不算等待時間，還在等它到', () => { expect(dabWaits(g.w.d, '路上')).toBe(true); expect(g.all('路上')).toBe(0) })
    and('手伸不到的自己落上去；丟掉的什麼都不落', () => { expect(g.all('盤子上')).toBe(1); expect(g.w.lots.find((l) => l.on === '盤子上')!.byHand).toBe(false); expect(g.all('丟掉')).toBe(0); expect(dabWaits(g.w.d, '丟掉')).toBe(false) })
    and('到了就撒', () => { g.w.at.路上 = 'here'; g.run(1); expect(g.all('路上')).toBeCloseTo(1) })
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
