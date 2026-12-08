import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { catWay, planCatVisit, type CatPoint, type CatStreet } from '@/game/world/strayCats'
import { CAT_HALF, SIT_REACH, begDry, dodgeWay, dryVisit, nearWater, waterDist } from '@/game/world/catPuddles'
import type { PuddleWater } from '@/game/world/puddles'

/** the street before the shop as the cats walk it, and the puddles before its door the day after a rain day at 17:00, as the shop has them
 * (the floor's frame, measured in the game: tests/e2e/_cat1341.mjs, outside git): either side of the way out, and two along the bed's curb */
const ST: CatStreet = { laneZ: 4.806, curbZ: 4.596, sideX: [-4.759, 2.467], backZ: 2.716, round: 0.2, door: [0.42, 1.657], bins: [-4.509, -3.465], sniffZ: 4.696 }
const WATER: PuddleWater[] = [
  { x: 0.345, z: 4.736, hx: 0.19, hz: 0.1, turn: 0.1 },
  { x: 1.664, z: 4.742, hx: 0.16, hz: 0.09, turn: -0.2 },
  { x: 2.106, z: 4.747, hx: 0.11, hz: 0.08, turn: 0.35 },
  { x: -1.312, z: 4.717, hx: 0.2, hz: 0.062, turn: 0.03 },
  { x: -3.265, z: 4.724, hx: 0.14, hz: 0.07, turn: -0.12 },
]
/** the earth one walks on: the strip before the door from the curb to the earth's edge, and the strips along the building's sides */
const walkable = (x: number, z: number) => (z > ST.curbZ + 0.03 && z < ST.curbZ + 0.39 && x > ST.sideX[0] - 0.1 && x < ST.sideX[1] + 0.1)
  || ((Math.abs(x - ST.sideX[0]) < 0.1 || Math.abs(x - ST.sideX[1]) < 0.1) && z < ST.laneZ + 0.1)
/** a way's every 2 cm */
function along(pts: readonly CatPoint[]) {
  const out: CatPoint[] = []
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.02))
    for (let j = 0; j <= n; j++) out.push({ x: a.x + ((b.x - a.x) * j) / n, z: a.z + ((b.z - a.z) * j) / n })
  }
  return out
}
/** the point `d` along a way */
function pointAt(pts: readonly CatPoint[], d: number): CatPoint {
  let run = 0
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k], L = Math.hypot(b.x - a.x, b.z - a.z)
    if (run + L >= d - 1e-9) { const t = L ? (d - run) / L : 0; return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t } }
    run += L
  }
  return pts[pts.length - 1]
}
function seeded(seed: number) {
  let s = seed
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
}
/** a visit as the shop's cat has it after rain: planned, its stops on dry ground, its way round the water */
function visitAfterRain(rnd: () => number) {
  const v = dryVisit(planCatVisit(rnd, ST), ST, WATER)
  const way = catWay(v, ST)
  return { v, way, wet: dodgeWay(way.pts, way.stopAt, WATER, walkable) }
}

feature('下過雨，野貓不踩水坑、不坐在水裡（第 1341 項）', () => {
  scenario('門前有水坑時，路過的貓往外繞一小步，不踩進水裡', ({ given, then, and }) => {
    const ways: ReturnType<typeof visitAfterRain>[] = []
    given('雨後門前五個水坑，兩百趟來來去去的貓', () => { const rnd = seeded(1341); for (let i = 0; i < 200; i++) ways.push(visitAfterRain(rnd)) })
    then('每一趟每 2 公分，貓的身體都不碰到水', () => {
      for (const { wet } of ways) for (const p of along(wet.pts)) expect(nearWater(WATER, p.x, p.z, CAT_HALF)).toBe(false)
    })
    and('繞的時候只往旁邊讓一小步（不超過 15 公分），走的都是能走的地', () => {
      for (const { wet } of ways) for (const p of wet.pts) {
        expect(Math.abs(p.z - ST.laneZ) < 0.15 || p.z < ST.laneZ - 0.15).toBe(true)
        expect(walkable(p.x, p.z)).toBe(true)
      }
    })
    and('離水坑遠的地方，還是走原本那條線', () => {
      for (const { wet } of ways) for (const p of wet.pts) {
        if (p.z > ST.laneZ - 0.01 && WATER.every((q) => Math.abs(p.x - q.x) > 0.9)) expect(p.z).toBeCloseTo(ST.laneZ, 6)
      }
    })
  })
  scenario('貓停下來（坐、理毛、張望、聞垃圾桶）的地方是乾的；附近沒有乾的地方就不停', ({ given, when, then, and }) => {
    let ways: ReturnType<typeof visitAfterRain>[] = [], sat = { x: 0, kept: false }
    given('雨後門前五個水坑，兩百趟來來去去的貓', () => { const rnd = seeded(752); ways = Array.from({ length: 200 }, () => visitAfterRain(rnd)) })
    then('每一個停下來的地方，貓坐下的那一圈都碰不到水', () => {
      for (const { v } of ways) for (const s of v.stops) expect(nearWater(WATER, s.x, s.kind === 'sniff' ? ST.sniffZ : ST.laneZ, SIT_REACH)).toBe(false)
    })
    and('停的地方還在繞過水坑的路上，離原本要停的地方不到 10 公分，也碰不到水', () => {
      for (const { v, wet } of ways) wet.stopAt.forEach((d, i) => {
        const p = pointAt(wet.pts, d), s = v.stops[i]
        expect(nearWater(WATER, p.x, p.z, CAT_HALF)).toBe(false)
        expect(Math.hypot(p.x - s.x, p.z - (s.kind === 'sniff' ? ST.sniffZ : ST.laneZ))).toBeLessThan(0.1)
      })
    })
    when('一隻從門的右邊來的貓，本來要坐在門邊的水坑裡看店裡', () => {
      const v = dryVisit({ coat: 'tabby', from: 1, to: 0, stops: [{ kind: 'sit', x: 2.1, secs: 8 }], turn: null }, ST, WATER)
      sat = { x: v.stops[0]?.x ?? NaN, kept: v.stops.length > 0 }
    })
    then('門的右邊一路到轉角都是水，牠這次就不坐了', () => { expect(sat.kept).toBe(false) })
  })
  scenario('門口附近地上有水時，貓不在那裡討食；地乾了照舊', ({ then, and }) => {
    const wayX = (ST.door[0] + ST.door[1]) / 2
    then('門的兩邊坐著討食的地方，老闆出去的路上有水，都不討', () => {
      for (const x of [ST.door[0] - 0.7, ST.door[1] + 0.7]) expect(begDry(WATER, ST.laneZ, x, wayX)).toBe(false)
    })
    and('地乾了（沒有水坑），一樣在那裡討食', () => {
      for (const x of [ST.door[0] - 0.7, ST.door[1] + 0.7]) expect(begDry([], ST.laneZ, x, wayX)).toBe(true)
    })
  })
  scenario('地是乾的時候，貓走的路跟原本一模一樣', ({ then }) => {
    then('沒有水坑，路線與停的地方都不變', () => {
      const rnd = seeded(7)
      for (let i = 0; i < 50; i++) {
        const v = planCatVisit(rnd, ST), way = catWay(v, ST), dry = dodgeWay(way.pts, way.stopAt, [], walkable)
        expect(dryVisit(v, ST, [])).toEqual(v)
        expect(dry.pts).toEqual(way.pts)
        expect(dry.stopAt).toEqual(way.stopAt)
      }
    })
  })
  scenario('量水坑的距離：水裡是 0，水外量到最近的水邊', ({ then }) => {
    then('一個沒轉的水坑，中間 0、邊外 5 公分量到 0.05、斜角量到兩邊合起來', () => {
      const p: PuddleWater = { x: 0, z: 0, hx: 0.2, hz: 0.1, turn: 0 }
      expect(waterDist(p, 0, 0)).toBe(0)
      expect(waterDist(p, 0.25, 0)).toBeCloseTo(0.05, 9)
      expect(waterDist(p, 0.23, 0.14)).toBeCloseTo(0.05, 9)
    })
  })
})
