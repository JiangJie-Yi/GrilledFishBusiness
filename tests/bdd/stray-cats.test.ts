import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CAT_COATS, DOOR_CLEAR, FIRST_CAT, RUN_NEAR, catGap, catWay, catYield, planCatVisit, type CatStreet, type CatVisit } from '@/game/world/strayCats'

// (item 1192, the owner's, 2026-12-06: 「外面偶爾會有野貓經過」)
/** a seeded random (mulberry32) */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
/** a street as the shop has it (the floor's frame): its front at z 0, the gravel bed 0.83 out, the curb's edge 0.88, the earth on to 1.3; the
 * building (its plinth) from x -6.1 to 0.93, the door's way -0.7 to 0.5, the dumpster at -5.6 to -4.6, the bamboo's pot past the far corner */
const ST: CatStreet = { laneZ: 1.09, curbZ: 0.88, sideX: [-6.3, 1.34], backZ: -1.2, round: 0.2, door: [-0.7, 0.5], bins: [-5.6, -4.6], sniffZ: 0.96 }
const BUILDING = { x: [-6.1, 0.93] as const, front: 0 }
/** every point a way passes through, a few centimetres apart */
function along(pts: { x: number; z: number }[]) {
  const out: { x: number; z: number }[] = []
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.03))
    for (let k = 0; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n })
  }
  return out
}
const visits = (n: number, seed: number): CatVisit[] => { const r = seeded(seed); return Array.from({ length: n }, () => planCatVisit(r, ST)) }

feature('外面偶爾會有野貓經過（第 1192 項）', () => {
  scenario('偶爾才經過，晚上比白天常來', ({ given, when, then, and }) => {
    given('一個固定的亂數', (w) => { w.r = seeded(1192) })
    when('連著排 30 天的貓', (w) => {
      const at: number[] = []
      let t = FIRST_CAT[0]
      while (t < 30 * 1440) { at.push(t); t += catGap(t % 1440, w.r) }
      w.at = at
    })
    then('平均一天來 4 到 8 隻', (w) => {
      const perDay = w.at.length / 30
      expect(perDay).toBeGreaterThanOrEqual(4)
      expect(perDay).toBeLessThanOrEqual(8)
    })
    and('晚上（18:30～05:00）每小時來的比白天（06:30～17:00）多', (w) => {
      const m = (t: number) => t % 1440
      const night = w.at.filter((t: number) => m(t) >= 18.5 * 60 || m(t) < 5 * 60).length / (10.5 * 30)
      const day = w.at.filter((t: number) => m(t) >= 6.5 * 60 && m(t) < 17 * 60).length / (10.5 * 30)
      expect(night).toBeGreaterThan(day)
    })
  })
  scenario('第一隻不會等太久', ({ then }) => {
    then('遊戲開始後一個遊戲小時內就會來', () => { expect(FIRST_CAT[1]).toBeLessThanOrEqual(60) })
  })
  scenario('不進店裡、不踩碎石，只走店外的泥土路', ({ given, then }) => {
    given('400 隻貓各自的路', (w) => { w.ways = visits(400, 7).map((v) => catWay(v, ST).pts) })
    then('店面那一段都在路緣石外，兩側都在建物外', (w) => {
      for (const way of w.ways) for (const p of along(way)) {
        if (p.x > BUILDING.x[0] - 0.15 && p.x < BUILDING.x[1] + 0.15) expect(p.z).toBeGreaterThanOrEqual(ST.curbZ)
        else expect(p.x < BUILDING.x[0] - 0.15 || p.x > BUILDING.x[1] + 0.15).toBe(true)
      }
    })
  })
  scenario('有時停下來：嗅垃圾桶、坐在門邊看、理毛、張望', ({ given, then, and }) => {
    given('400 隻貓', (w) => { w.vs = visits(400, 11) })
    then('四種都有，一隻最多停兩次', (w) => {
      const kinds = new Set(w.vs.flatMap((v: CatVisit) => v.stops.map((s) => s.kind)))
      expect([...kinds].sort()).toEqual(['groom', 'look', 'sit', 'sniff'])
      for (const v of w.vs) expect(v.stops.length).toBeLessThanOrEqual(2)
      expect(new Set(w.vs.map((v: CatVisit) => v.coat)).size).toBe(CAT_COATS.length)
    })
    and('坐下、理毛、張望都不在門口的路上（不擋客人）', (w) => {
      for (const v of w.vs) for (const s of v.stops) if (s.kind !== 'sniff') {
        expect(s.x <= ST.door[0] - DOOR_CLEAR + 1e-9 || s.x >= ST.door[1] + DOOR_CLEAR - 1e-9).toBe(true)
      }
    })
    and('嗅的是子母垃圾桶前，坐著看的是門邊', (w) => {
      for (const v of w.vs) for (const s of v.stops) {
        if (s.kind === 'sniff') { expect(s.x).toBeGreaterThan(ST.bins[0]); expect(s.x).toBeLessThan(ST.bins[1]) }
        if (s.kind === 'sit') expect(Math.min(Math.abs(s.x - ST.door[0]), Math.abs(s.x - ST.door[1]))).toBeLessThan(DOOR_CLEAR + 0.2)
      }
    })
  })
  scenario('往回走的貓不會穿過門口', ({ given, then }) => {
    given('400 隻貓裡往回走的', (w) => { w.back = visits(400, 23).filter((v) => v.to === v.from) })
    then('從垃圾桶那頭來的停在門口前就回頭，從門那頭來的不往垃圾桶那頭過門口', (w) => {
      expect(w.back.length).toBeGreaterThan(20)
      for (const v of w.back) for (const p of catWay(v, ST).pts) {
        if (v.from === 0) expect(p.x).toBeLessThanOrEqual(ST.door[0] - DOOR_CLEAR + 1e-9)
        else expect(p.x).toBeGreaterThanOrEqual(ST.door[1] + DOOR_CLEAR - 1e-9)
      }
    })
  })
  scenario('遇到人會讓：前面有人就等，人靠太近就跑', ({ given, then, and, but }) => {
    given('一隻往門口走的貓', (w) => { w.cat = { x: -1.5, z: 1.09 }; w.dir = { x: 1, z: 0 } })
    then('前面半公尺有客人要過馬路進門：停下來等', (w) => { expect(catYield(w.cat, w.dir, [{ x: -1.05, z: 1.2 }])).toBe('wait') })
    and('客人走到身邊：跑開', (w) => { expect(catYield(w.cat, w.dir, [{ x: -1.5 + RUN_NEAR * 0.8, z: 1.09 }])).toBe('run') })
    but('人在後面或離得遠：照走', (w) => {
      expect(catYield(w.cat, w.dir, [{ x: -2.1, z: 1.09 }])).toBe('go')
      expect(catYield(w.cat, w.dir, [{ x: -1.2, z: 2.0 }])).toBe('go')
      expect(catYield(w.cat, w.dir, [])).toBe('go')
    })
  })
})
