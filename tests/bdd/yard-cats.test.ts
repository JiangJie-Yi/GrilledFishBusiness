import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CAT_COATS, STOP_GAP, catGap, catWay, rainCover, stopReach, type CatStop, type CatVisit } from '@/game/world/strayCats'
import { PERCH, leapUp, perchSpots } from '@/game/world/catPlay'
import { CAT_HALF, dodgeWay, dryVisit, nearWater } from '@/game/world/catPuddles'
import { NOSE_OUT, YARD_SHARE, planYardVisit, toYard, turnedWater, yardGap, yardStreet, type YardStreet } from '@/game/world/yardCats'
import type { PuddleWater } from '@/game/world/puddles'
import type { Rect } from '@/game/world/groundLayout'
import { DUMPSTER, METER, backyard } from './backyard.plan'

// (item 1976, the owner's, 2026-12-26: 「將垃圾桶往後院移動」: 貓嗅垃圾桶、跳上蓋子的地方也跟著到後院)
/** a seeded random (mulberry32) */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
/** the dumpster's lids as its model has them (guestbar/dumpster's LID_MODEL, as tests/bdd/cat-play) */
const LIDS = { x1: 0.935, zb: -0.535, zf: 0.63, yb: 1.295, yf: 1.245, t: 0.05, beads: [0.2106, -0.1855], beadHz: 0.03, beadH: 0.012, handleX: 0.4695, handleHx: 0.11,
  handleZ: [0.538, 0.562] as [number, number], handleH: 0.046 }
const ALL: Rect = [-5.039, -7.35, 2.552, 6.216], SIDES = [-4.909, 2.422] as const
const plan = backyard()
const street = (): YardStreet => yardStreet(plan, { sides: SIDES, all: ALL, meter: METER, lids: LIDS, scale: DUMPSTER.scale, earth: -0.462 })
const visits = (n: number, seed: number): CatVisit[] => { const r = seeded(seed), st = street(); return Array.from({ length: n }, () => planYardVisit(r, st)) }
/** a point of the yard's street, in the floor's frame */
const floor = (p: { x: number; z: number }) => ({ x: -p.x, z: -p.z })
/** every point a way passes through, a few centimetres apart */
function along(pts: { x: number; z: number }[]) {
  const out: { x: number; z: number }[] = []
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.03))
    for (let k = 0; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n })
  }
  return out
}
const within = (r: Rect, p: { x: number; z: number }, pad: number) => p.x > r[0] - pad && p.x < r[2] + pad && p.z > r[1] - pad && p.z < r[3] + pad

feature('野貓也會繞到後院（第 1976 項：垃圾桶搬到後院）', () => {
  scenario('去後院的是多出來的，從門口經過的跟以前一樣多', ({ given, when, then, and }) => {
    given('30 天的貓，有的往後院去', (w) => {
      const r = seeded(1976)
      const days = (yard: boolean) => {
        let t = 0, front = 0, back = 0
        while (t < 30 * 1440) { if (yard && toYard(r(), false)) back++; else front++; const g = catGap(t % 1440, r); t += yard ? yardGap(g) : g }
        return { front, back }
      }
      w.was = days(false); w.now = days(true)
    })
    when('數一數從門口經過的', () => {})
    then('跟以前差不到一成五', (w) => { expect(Math.abs(w.now.front / w.was.front - 1)).toBeLessThan(0.15) })
    and('後院一天也有兩三隻', (w) => { expect(w.now.back / 30).toBeGreaterThan(1.8); expect(w.now.back / 30).toBeLessThan(5) })
    and('看著後院的時候，多半就往後院來', () => { expect(YARD_SHARE.seen).toBeGreaterThan(0.6) })
  })
  scenario('路都在水泥地與房子兩側的泥土上，不穿過桶子、階梯、矮牆、路燈與房子', ({ given, then }) => {
    given('600 隻貓各自的路', (w) => { const st = street(); w.vs = visits(600, 7); w.ways = w.vs.map((v: CatVisit) => catWay(v, st).pts) })
    then('每一步離它們至少一隻貓的半寬', (w) => {
      const { boxes, steps, wall, lamp, crates } = plan, edge = steps.edges[steps.edges.length - 1]
      const stuff: Rect[] = [boxes.dumpster, boxes.cart, boxes.drum, [steps.x[0], edge, steps.x[1], 0], [crates.x[0], crates.back - 0.39, crates.x[1], 0], METER,
        ...wall.runs.map(([a, b]) => [a, wall.z[0], b, wall.z[1]] as Rect), [lamp.pole[0] - 0.05, lamp.pole[1] - 0.05, lamp.pole[0] + 0.05, lamp.pole[1] + 0.05],
        [-4.569, -5.58, 1.962, 0]]
      const bad: string[] = []
      for (const way of w.ways) for (const q of along(way)) {
        const p = floor(q)
        if (!within(ALL, p, -CAT_HALF) || stuff.some((r) => within(r, p, CAT_HALF))) bad.push(`${p.x.toFixed(2)}, ${p.z.toFixed(2)}`)
      }
      expect(bad).toEqual([])
    })
  })
  scenario('嗅廚餘桶、回收桶、子母車，跳上子母車的蓋子，坐在後門的階梯前', ({ given, then, and }) => {
    given('600 隻貓', (w) => { w.vs = visits(600, 11); w.st = street() })
    then('做的事都有，一隻最多停兩次，四種花色都來', (w) => {
      const kinds = new Set(w.vs.flatMap((v: CatVisit) => v.stops.map((s) => s.kind)))
      expect([...kinds].sort()).toEqual(['groom', 'look', 'perch', 'play', 'roll', 'sit', 'sniff'])
      for (const v of w.vs) { expect(v.stops.length).toBeLessThanOrEqual(2); expect(v.yard).toBe(true) }
      expect(new Set(w.vs.map((v: CatVisit) => v.coat)).size).toBe(CAT_COATS.length)
    })
    and('嗅的時候鼻子在那個桶子的正面前，三種桶子都嗅得到', (w) => {
      const seen = new Set<string>()
      for (const v of w.vs) for (const s of v.stops as CatStop[]) if (s.kind === 'sniff') {
        const x = -s.x, box = Object.entries(plan.boxes).find(([, b]) => x > b[0] && x < b[2])
        expect(box).toBeTruthy()
        seen.add(box![0])
        expect(s.z).toBeCloseTo(-box![1][1] + NOSE_OUT)
      }
      expect([...seen].sort()).toEqual(['cart', 'drum', 'dumpster'])
    })
    and('跳上去的地方在蓋子上，起跳的地方在桶子前面的水泥地上', (w) => {
      const spots = perchSpots(w.st.lid!)
      expect(spots.length).toBe(4)
      for (const x of spots) {
        expect(within(plan.boxes.dumpster, floor({ x, z: w.st.lid!.front - PERCH.sit }), -0.05)).toBe(true)
        expect(w.st.walkable(x, w.st.lid!.front + PERCH.from)).toBe(true)
        expect(leapUp(w.st.lid!, x, w.st.ground(x, w.st.lid!.front + PERCH.from)).T).toBeGreaterThan(0.2)
      }
    })
    and('理毛、玩葉子、打滾都不擋在後門的階梯前，也不跟另一次停的疊在一起', (w) => {
      const [d0, d1] = w.st.door
      for (const v of w.vs) for (const s of v.stops as CatStop[]) if (s.kind === 'groom' || s.kind === 'look' || s.kind === 'play' || s.kind === 'roll') {
        const [below, above] = stopReach(s.kind, v.from)
        expect(s.x + above < d0 || s.x - below > d1).toBe(true)
        for (const o of v.stops) if (o !== s) expect(o.x < s.x - below - STOP_GAP + 1e-9 || o.x > s.x + above + STOP_GAP - 1e-9).toBe(true)
      }
    })
  })
  scenario('後院沒有屋簷可躲，下起雨就從房子側邊跑掉', ({ given, then }) => {
    given('後院各處的貓', (w) => { w.st = street() })
    then('路的盡頭都在房子兩側，不經過水泥地以外的地方', (w) => {
      for (let x = -2; x <= 4.6; x += 0.3) {
        const c = rainCover(w.st, { x, z: w.st.laneZ }), last = c.pts[c.pts.length - 1]
        expect(c.under).toBe(false)
        expect(last.z).toBeCloseTo(w.st.backZ)
        expect(w.st.sideX.some((s: number) => Math.abs(s - last.x) < 1e-6)).toBe(true)
      }
    })
  })
  scenario('雨後的水坑也繞著走', ({ given, when, then }) => {
    given('後院水泥地上的三攤水', (w) => {
      const at = (x: number, z: number, hx: number, hz: number, turn: number): PuddleWater => ({ x, z, hx, hz, turn })
      w.water = [at(-2.62, -6.6, 0.16, 0.08, 0.12), at(0.42, -6.52, 0.13, 0.08, 0.5), at(-1.3, plan.wall.z[1] + 0.13, 0.1, 0.05, 0.04)]
    })
    when('排 300 隻貓的路', (w) => {
      const st = street(), water = turnedWater(w.water)
      w.st = st
      w.ways = visits(300, 5).map((v) => { const d = dryVisit(v, st, water), c = catWay(d, st); return dodgeWay(c.pts, c.stopAt, water, st.walkable).pts })
    })
    then('腳都不沾水', (w) => {
      const wet = w.ways.flatMap((way: { x: number; z: number }[]) => along(way).filter((p) => nearWater(w.water, -p.x, -p.z, CAT_HALF)))
      expect(wet).toEqual([])
    })
  })
})
