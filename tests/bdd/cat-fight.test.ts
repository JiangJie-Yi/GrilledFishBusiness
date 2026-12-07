import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { skyAt } from '@/game/world/clock'
import { catWay, RUN_NEAR, type CatStreet } from '@/game/world/strayCats'
import { BACK_DOWN, FIGHT_CLEAR, FIRST_FIGHT, SWAT_S, fightBeat, fightBroken, fightGap, fightLen, fightsNow, planCatFight, striker, type FightPlan } from '@/game/world/catFight'

// (item 1208, the owner's, 2026-12-06: 「貓咪偶爾會在外面打架」)
/** a seeded random (mulberry32) */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
/** the street as the shop has it (as tests/bdd/stray-cats': the floor's frame, its front at z 0, the curb's edge 0.88, the building from x -6.1
 * to 0.93, the door's way -0.7 to 0.5, the dumpster -5.6 to -4.6) */
const ST: CatStreet = { laneZ: 1.09, curbZ: 0.88, sideX: [-6.3, 1.34], backZ: -1.2, round: 0.2, door: [-0.7, 0.5], bins: [-5.6, -4.6], sniffZ: 0.96 }
const BUILDING = { x: [-6.1, 0.93] as const }
function along(pts: { x: number; z: number }[]) {
  const out: { x: number; z: number }[] = []
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.03))
    for (let k = 0; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n })
  }
  return out
}
const plans = (n: number, seed: number): FightPlan[] => { const r = seeded(seed); return Array.from({ length: n }, () => planCatFight(r, ST)) }

feature('貓咪偶爾會在外面打架（第 1208 項）', () => {
  scenario('偶爾才打，而且只在晚上', ({ given, when, then, and }) => {
    given('一個固定的亂數', (w) => { w.r = seeded(1208) })
    when('連著排 60 天的架（白天到期就等到晚上）', (w) => {
      const at: number[] = []
      let due = 10 * 60 + FIRST_FIGHT[0] + w.r() * (FIRST_FIGHT[1] - FIRST_FIGHT[0])
      for (let t = 10 * 60; t < 60 * 1440 + 10 * 60; t++) {
        if (t >= due && fightsNow(t % 1440)) { at.push(t); due = t + fightGap(w.r) }
      }
      w.at = at
    })
    then('平均一到兩天才一次', (w) => {
      const perDay = w.at.length / 60
      expect(perDay).toBeGreaterThanOrEqual(0.5)
      expect(perDay).toBeLessThanOrEqual(1.1)
    })
    and('每一場都在晚上，第一場在第一個晚上', (w) => {
      for (const t of w.at) expect(skyAt(t % 1440)).toBe('night')
      expect(w.at[0]).toBeLessThan(1440 + 5 * 60)
    })
  })
  // (item 1281, the owner's, 2026-12-07: 「下雨時，貓咪會快速跑到屋內或是掩體處」)
  scenario('下雨的晚上不打架（貓都躲雨去了）', ({ then, but }) => {
    then('晚上下雨時不開打', () => {
      for (let m = 0; m < 1440; m += 15) if (skyAt(m) === 'night') expect(fightsNow(m, true)).toBe(false)
    })
    but('雨停了的晚上照樣會打', () => {
      expect(fightsNow(23 * 60, false)).toBe(true)
      expect(fightsNow(23 * 60)).toBe(true)
    })
  })
  scenario('兩隻不同的貓，各從一頭來，打完各自從來的那頭走', ({ given, then }) => {
    given('400 場架', (w) => { w.ps = plans(400, 3) })
    then('花色不同；一隻從垃圾桶那頭、一隻從門那頭', (w) => {
      for (const p of w.ps) {
        expect(p.coats[0]).not.toBe(p.coats[1])
        expect([p.visits[0].from, p.visits[0].to, p.visits[1].from, p.visits[1].to]).toEqual([0, 0, 1, 1])
      }
    })
  })
  scenario('在垃圾桶那一側、門口的路外對峙，追也不追到門口', ({ given, then, and }) => {
    given('400 場架', (w) => { w.ps = plans(400, 5) })
    then('兩隻站的位置與追到的地方都離門口的路夠遠，也不出轉角', (w) => {
      for (const p of w.ps) for (const v of p.visits) for (const s of v.stops) {
        expect(s.x).toBeLessThanOrEqual(ST.door[0] - FIGHT_CLEAR + 1e-9)
        expect(s.x).toBeGreaterThanOrEqual(ST.sideX[0] + ST.round + 0.3 - 1e-9)
      }
    })
    and('一隻在左、一隻在右，隔著一小段面對面', (w) => {
      for (const p of w.ps) {
        const a = p.visits[0].stops[0].x, b = p.visits[1].stops[0].x
        expect(b - a).toBeGreaterThan(0.6)
        expect(b - a).toBeLessThan(0.75)
      }
    })
  })
  scenario('不進店裡、不踩碎石，只走店外的泥土路', ({ given, then }) => {
    given('400 場架裡兩隻貓的路', (w) => { w.ways = plans(400, 7).flatMap((p) => p.visits.map((v) => catWay(v, ST).pts)) })
    then('店面那一段都在路緣石外，兩側都在建物外', (w) => {
      for (const way of w.ways) for (const q of along(way)) {
        if (q.x > BUILDING.x[0] - 0.15 && q.x < BUILDING.x[1] + 0.15) expect(q.z).toBeGreaterThanOrEqual(ST.curbZ)
        else expect(q.x < BUILDING.x[0] - 0.15 || q.x > BUILDING.x[1] + 0.15).toBe(true)
      }
    })
  })
  scenario('先對峙、再出爪、扭打，最後一隻跑掉；有些只對峙就退了', ({ given, then, and }) => {
    given('400 場架', (w) => { w.ps = plans(400, 11) })
    then('順序是對峙 → 出爪 → 扭打 → 分開，出爪輪流', (w) => {
      const order = ['stare', 'swat', 'scuffle', 'part']
      for (const p of w.ps) {
        let last = 0, lastSwat = -1
        for (let t = 0; t <= fightLen(p) + 0.5; t += 0.05) {
          const b = fightBeat(p, t), i = order.indexOf(b.stage)
          expect(i).toBeGreaterThanOrEqual(last)
          last = i
          if (b.stage === 'swat' && b.swat !== lastSwat) {
            if (lastSwat >= 0) expect(striker(p, b.swat)).not.toBe(striker(p, lastSwat))
            lastSwat = b.swat
          }
        }
        expect(fightBeat(p, fightLen(p) + 0.01).stage).toBe('part')
        expect(fightLen(p)).toBeLessThan(5.5 + 3 * SWAT_S + 2.4 + 1e-9)
      }
    })
    and('大約三成只對峙（最多出一爪）就退了，不扭打也不追', (w) => {
      const calm = w.ps.filter((p: FightPlan) => p.scuffle === 0)
      expect(calm.length / w.ps.length).toBeGreaterThan(BACK_DOWN - 0.08)
      expect(calm.length / w.ps.length).toBeLessThan(BACK_DOWN + 0.08)
      for (const p of calm) { expect(p.swats).toBeLessThanOrEqual(1); expect(p.chase).toBe(0) }
    })
    and('打起來的，贏的追一小段，站著瞪一會兒', (w) => {
      for (const p of w.ps.filter((q: FightPlan) => q.scuffle > 0)) {
        expect(p.swats).toBeGreaterThanOrEqual(1)
        expect(p.chase).toBeLessThanOrEqual(1.5 + 1e-9)
        const win = p.visits[1 - p.loser]
        if (p.chase > 0) expect(win.stops.map((s) => s.kind)).toEqual(['fight', 'glare'])
      }
    })
  })
  scenario('有人靠近就散開', ({ given, then, but }) => {
    given('兩隻在對峙', (w) => { w.cats = [{ x: -3.3, z: 1.09 }, { x: -2.65, z: 1.09 }] })
    then('有人走到其中一隻身邊：架就不打了', (w) => { expect(fightBroken(w.cats, [{ x: -2.65 + RUN_NEAR * 0.7, z: 1.2 }])).toBe(true) })
    but('人在遠處走過：照打', (w) => {
      expect(fightBroken(w.cats, [{ x: -1.2, z: 1.6 }])).toBe(false)
      expect(fightBroken(w.cats, [])).toBe(false)
    })
  })
})
