// (item 1960, the owner's 「有時會跟老闆或是其他員工一起打遊戲」) the owner up to see those living upstairs now and then
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { VISIT_S, VISIT_SEEN, VISIT_TIMES, visitAt, visitDue, visitKey, visitLen, visitSeat, visitSeen } from '@/game/staff/ownerVisit'
import { OWNER_AT_HOME, enterHome, newHome, stepHome, callAway, type HomeCtx } from '@/game/staff/dormHome'
import type { HomeAct } from '@/game/staff/dormActs'
import { homeWords } from '@/game/staff/homeWords'
import { FULL_LAST } from '@/game/kitchen/hearthPrep'

const DAYS = Array.from({ length: 200 }, (_, d) => d + 1)
feature('老闆有時會上二樓，跟住在那裡的人一起坐坐', () => {
  scenario('不是天天去，去的那天在備料之前、中午起床之後', (s) => {
    let at: number[] = []
    s.given('兩百天的中午', () => { at = DAYS.map((d) => visitAt(d, 'noon')).filter((x): x is number => x !== null) })
    s.then('大約十天去六天', () => { expect(at.length / DAYS.length).toBeGreaterThan(0.5); expect(at.length / DAYS.length).toBeLessThan(0.75) })
    s.and('都在十一點十分到十一點四十分之間出發，不是每天同一個時間', () => {
      expect(Math.min(...at)).toBeGreaterThanOrEqual(11 * 60 + 10)
      expect(Math.max(...at)).toBeLessThanOrEqual(11 * 60 + 40)
      expect(new Set(at.map((m) => Math.round(m / 2))).size).toBeGreaterThan(10)
    })
    s.and('（第 2025 項）下樓時還來得及把爐子整套整理好', () => { for (const m of at) { const d = DAYS.find((x) => visitAt(x, 'noon') === m)!; expect(m + visitLen(d, m, visitKey(d, 'noon'))).toBeLessThan(FULL_LAST) } })
  })
  scenario('一段時間只去一次；太晚才有空就不去了', (s) => {
    const day = DAYS.find((d) => visitAt(d, 'noon') !== null && visitAt(d, 'night') !== null)!
    const noon = visitAt(day, 'noon')!, night = visitAt(day, 'night')!
    s.given('中午跟晚上都想上去的一天', () => expect(noon).toBeLessThan(night))
    s.then('時間到以前不去，到了就去', () => { expect(visitDue(day, noon - 1, '')).toBe(null); expect(visitDue(day, noon + 1, '')).toBe(visitKey(day, 'noon')) })
    s.and('去過了就不再去，晚上那次照樣去', () => { expect(visitDue(day, noon + 5, visitKey(day, 'noon'))).toBe(null); expect(visitDue(day, night + 1, visitKey(day, 'noon'))).toBe(visitKey(day, 'night')) })
    s.and('忙到快中午才有空，那次就算了', () => expect(visitDue(day, VISIT_TIMES.noon.until - VISIT_S.least + 1, '')).toBe(null))
  })
  scenario('玩家正在看二樓的時候，老闆有空就也上來，不用剛好碰到他自己想去的時間', (s) => {
    const T = 11 * 60 + 20, long = VISIT_SEEN.after + 1
    s.given('玩家切到二樓看著他們', () => expect(visitSeen(3, T, 0, -1e9)).toBe(null))
    s.when('看了幾秒', () => expect(VISIT_SEEN.after).toBeLessThan(10))
    s.then('十天有七天以上他會上來', () => expect(DAYS.filter((d) => visitSeen(d, T, long, -1e9)).length / DAYS.length).toBeGreaterThan(0.7))
    s.and('起床後、備料前，或公休的晚上才會；上班時間、睡覺時間不會', () => {
      for (const m of [5 * 60, 11 * 60, 12 * 60, 14 * 60 + 30, 16 * 60, 17 * 60, 23 * 60]) expect(DAYS.some((d) => visitSeen(d, m, long, -1e9)), String(m)).toBe(false)
      for (const m of [11 * 60 + 10, 11 * 60 + 40, 18 * 60 + 20, 21 * 60]) expect(DAYS.some((d) => visitSeen(d, m, long, -1e9)), String(m)).toBe(true)
    })
    s.and('才剛下樓不會馬上又上來', () => { for (const d of DAYS) expect(visitSeen(d, T, long, d * 1440 + T - 20)).toBe(null) })
    s.but('他自己那次就算去過了，也會在備料前回到樓下', () => {
      for (const d of DAYS) for (let m = 11 * 60 + 5; m < 15 * 60; m += 7) {
        const key = visitSeen(d, m, long, -1e9)
        if (!key) continue
        expect(visitDue(d, Math.max(m, visitAt(d, 'noon') ?? m) + 1, key)).toBe(null)
        expect(m + visitLen(d, m, key)).toBeLessThan(FULL_LAST)
      }
    })
  })
  scenario('他上來就跟大家一起：聊天、看電視、吃東西、打電動、喝茶，不做家事也不躺下來', (s) => {
    const h = newHome(7), did = new Map<HomeAct, number>(), said = new Set<string>()
    const ctx: HomeCtx = { minute: 13 * 60, of: () => ({ nature: 'sunny', worn: false }), bond: () => 60, tvOff: false, table: true, asleep: false }
    let withThem = 0, all = 0
    s.given('兩位住二樓的，老闆坐空著的那個坐墊', () => {
      expect(visitSeat(2)).toBe(2)
      expect(visitSeat(3)).toBe(3)
      enterHome(h, 'a', 0, null, ctx); enterHome(h, 'b', 1, null, ctx)
      enterHome(h, OWNER_AT_HOME, visitSeat(2), { x: 1.355, z: -0.35 }, ctx)
    })
    s.when('他待了二十分鐘', () => {
      for (let t = 0; t < 1200; t += 1 / 30) {
        stepHome(h, 1 / 30, ctx)
        const p = h.who.get(OWNER_AT_HOME)!
        if (p.act) did.set(p.act, (did.get(p.act) ?? 0) + 1 / 30)
        all++
        if (p.pair?.on || p.act === 'tv') withThem++
        for (const w of homeWords(h)) if (w.a === OWNER_AT_HOME || w.b === OWNER_AT_HOME) said.add(w.topic)
      }
    })
    s.then('只做坐著的、大家一起的事', () => { for (const a of did.keys()) expect(['tea', 'tv', 'chat', 'supper', 'game']).toContain(a) })
    s.and('一半以上的時間是跟人一起', () => expect(withThem / all).toBeGreaterThan(0.5))
    s.and('有一起打電動，也有聊天', () => { expect(did.get('game') ?? 0).toBeGreaterThan(20); expect(did.get('chat') ?? 0).toBeGreaterThan(10) })
    s.and('一起做事的時候有話說', () => { expect(said.has('game')).toBe(true); expect(said.has('idle')).toBe(true) })
    s.but('叫他下樓時，十幾秒內把手上的放下、站得起來', () => {
      callAway(h, OWNER_AT_HOME)
      let t = 0
      const p = h.who.get(OWNER_AT_HOME)!
      while (t < 40 && (p.act || p.way || p.hold)) { stepHome(h, 1 / 30, ctx); t += 1 / 30 }
      expect(t).toBeLessThan(16)
    })
  }, 20000)
})
