import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { stopReach } from '@/game/world/strayCats'
import { PERCH, leapUp, perchSpots } from '@/game/world/catPlay'
import { CAT_HALF, dodgeWay, nearWater } from '@/game/world/catPuddles'
import { errandTo, homeMap, homeOn, homeWay, type HomeAt, type HomePlace } from '@/game/world/catHome'
import { SIDE_PLOT } from '@/game/world/yard'
import { NOSE_OUT, turnedWater, yardStreet, type YardStreet } from '@/game/world/yardCats'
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
/** where its ways round to the front end (that street's backZ, turned round), and along which of them the pots stand (item 2011: the building's side by the door, its wall's foot) */
const FRONT = -2.7155, FOOT = 1.757
const street = (): YardStreet => yardStreet(plan, { sides: SIDES, all: ALL, meter: METER, lids: LIDS, scale: DUMPSTER.scale, earth: -0.462, front: FRONT })
const map = homeMap(plan, street(), FRONT)
const PLACES: HomePlace[] = ['den', 'box', 'pile', 'rummage', 'under', 'drum', 'bins', 'lids', 'wall', 'steps', 'slab', 'front']
/** (item 2010) `n` of its ways about the yard and round to the front, each on from where the last left it; what it did at the end of each */
const legs = (n: number, seed: number) => {
  const r = seeded(seed)
  let at: HomeAt = { x: map.den.x, z: map.den.deep, on: 'den', face: 1 }
  return Array.from({ length: n }, () => {
    const e = errandTo(r, map, PLACES[Math.floor(r() * PLACES.length)], r() < 0.5 ? 0 : 1), w = homeWay(map, at, e), last = w.pts[w.pts.length - 1]
    at = { ...last, on: homeOn(map, last.x, last.z), face: r() < 0.5 ? 1 : -1 }
    return { e, w }
  })
}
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
  scenario('路都在水泥地與房子兩側的泥土上，不穿過桶子、階梯、矮牆、路燈、盆栽與房子', ({ given, then }) => {
    given('連著做 600 件事，走過的路', (w) => { w.legs = legs(600, 7) })
    then('跳上跳下以外，每一步離它們至少一隻貓的半寬', (w) => {
      const { boxes, steps, wall, lamp, crates } = plan, edge = steps.edges[steps.edges.length - 1]
      const stuff: Rect[] = [boxes.dumpster, boxes.cart, boxes.drum, [steps.x[0], edge, steps.x[1], 0], [crates.x[0], crates.back - 0.39, crates.x[1], 0], METER,
        ...wall.runs.map(([a, b]) => [a, wall.z[0], b, wall.z[1]] as Rect), [lamp.pole[0] - 0.05, lamp.pole[1] - 0.05, lamp.pole[0] + 0.05, lamp.pole[1] + 0.05],
        [-4.569, -5.58, 1.962, 0], [FOOT, 0, FOOT + SIDE_PLOT.out, 4]]
      const bad: string[] = []
      for (const { w: { pts, hops } } of w.legs as ReturnType<typeof legs>) {
        let len = 0
        for (let i = 1; i < pts.length; i++) {
          const mid = len + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z) / 2
          len = 2 * mid - len
          if (hops.some((h) => mid > h.at && mid < h.to)) continue
          for (const q of along([pts[i - 1], pts[i]])) {
            const p = floor(q)
            if (homeOn(map, q.x, q.z) === 'ground' && (!within(ALL, p, -CAT_HALF) || stuff.some((r) => within(r, p, CAT_HALF)))) bad.push(`${p.x.toFixed(2)}, ${p.z.toFixed(2)}`)
          }
        }
      }
      expect(bad.slice(0, 8)).toEqual([])
    })
  })
  scenario('嗅廚餘桶、回收桶、子母車，跳上子母車的蓋子，坐在後門的階梯前', ({ given, then, and }) => {
    given('做了 800 件事', (w) => { w.legs = legs(800, 11); w.st = street() })
    then('嗅的時候鼻子在那個桶子的正面前，三種桶子都嗅得到', (w) => {
      const seen = new Set<string>()
      for (const { e } of w.legs as ReturnType<typeof legs>) if (e.kind === 'sniff') {
        const x = -e.x, box = Object.entries(plan.boxes).find(([, b]) => x > b[0] && x < b[2])
        expect(box).toBeTruthy()
        seen.add(box![0])
        expect(e.z).toBeCloseTo(-box![1][1] + NOSE_OUT)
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
    and('理毛、玩葉子、打滾都不擋在後門的階梯前', (w) => {
      const [d0, d1] = w.st.door
      for (const { e } of w.legs as ReturnType<typeof legs>) if (e.kind === 'groom' || e.kind === 'look' || e.kind === 'play' || e.kind === 'roll') {
        if (e.place !== 'slab') continue
        const reach = Math.max(...stopReach(e.kind, 0))
        expect(e.x + reach < d0 || e.x - reach > d1).toBe(true)
      }
    })
  })
  scenario('雨後的水坑也繞著走', ({ given, when, then }) => {
    given('後院水泥地上的三攤水', (w) => {
      const at = (x: number, z: number, hx: number, hz: number, turn: number): PuddleWater => ({ x, z, hx, hz, turn })
      w.water = [at(-2.62, -6.6, 0.16, 0.08, 0.12), at(0.42, -6.52, 0.13, 0.08, 0.5), at(-1.3, plan.wall.z[1] + 0.13, 0.1, 0.05, 0.04)]
    })
    when('排 300 件事的路', (w) => {
      const st = street(), water = turnedWater(w.water)
      w.ways = legs(300, 5).filter(({ w: { hops } }) => !hops.length).map(({ w: { pts, stop } }) => dodgeWay(pts, [stop], water, st.walkable).pts)
    })
    then('腳都不沾水', (w) => {
      const wet = w.ways.flatMap((way: { x: number; z: number }[]) => along(way).filter((p) => nearWater(w.water, -p.x, -p.z, CAT_HALF)))
      expect(wet).toEqual([])
    })
  })
})
