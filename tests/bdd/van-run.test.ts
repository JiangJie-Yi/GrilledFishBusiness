import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { packed, type Order } from '@/game/stock/deliveries'
import { calledFor } from '@/game/stock/doorStack'
import { aisleLine, HIS_HALF, SAT_BACK, ARMS, HEFT, LOTS_MOST, PACE, SETS_OFF, TRUCK, driveTo, floorPlace, lotsOf, newDrive, onCrossing, roadOf, shortOf, truckPlace, type Drive } from '@/game/stock/vanRun'
import { PARK, parking } from '@/game/world/yard'

const order = (id: number, due: number, goods: Record<string, number> = { Salmon: 40 }): Order => ({ id, van: 'food', boxes: packed(goods), paid: 100, at: due - 60, due })
/** the shop's own front, as floors.tsx lays it: the ground's two ends, the curb, the menu board, the way in's middle */
const GROUND = [-5.039, -7.35, 2.552, 6.216] as const, DOOR = 1.301
const park = parking({ left: GROUND[0], front: 3.916, curb: 4.796, board: -0.773 })
const road = roadOf([GROUND[0], GROUND[2]], [park.truck[0], park.truck[2]], DOOR)
/** driven to `to`, a frame at a time: how long it took, the quickest it went, the most it moved in a frame, how far past it went */
function drive(d: Drive, to: number, top: number, dt = 1 / 60) {
  let t = 0, quickest = 0, leap = 0, past = 0
  const way = Math.sign(to - d.x)
  while (t < 60) {
    const was = d.x, there = driveTo(d, to, top, dt)
    t += dt; quickest = Math.max(quickest, d.v); leap = Math.max(leap, Math.abs(d.x - was)); past = Math.max(past, (d.x - to) * way)
    if (there) break
  }
  return { t, quickest, leap, past }
}

feature('叫貨：小貨車開進來、停好、開走', () => {
  scenario('車從路的左邊開進來，開過頭一點再倒車停好，整台都在畫好的停車位置裡', ({ given, when, then, and }) => {
    const d = newDrive(road)
    given('車還沒開到店門前的地面上', () => { expect(d.x + TRUCK.nose).toBeLessThan(GROUND[0]) })
    let go: ReturnType<typeof drive>, back: ReturnType<typeof drive>
    when('開過停車的位置，再倒回來', () => { go = drive(d, road.past, PACE.road); back = drive(d, road.stop, PACE.back) })
    then('幾秒鐘就停好，不瞬移、不衝過頭', () => {
      expect(go.t + back.t).toBeLessThan(6)
      expect(Math.max(go.leap, back.leap)).toBeLessThan(0.06)
      expect(Math.max(go.past, back.past)).toBeLessThan(1e-6)
      expect(d.x).toBeCloseTo(road.stop, 6)
      expect(back.quickest).toBeLessThanOrEqual(PACE.back + 1e-9)
    })
    and('車頭不擋到門口的走道，車尾後面還有搬貨的地方', () => {
      expect(road.past + TRUCK.nose).toBeLessThan(road.cross[0] - 1)
      expect(road.stop + TRUCK.nose).toBeLessThanOrEqual(park.truck[2] + 1e-9)
      expect(road.stop - TRUCK.tail - GROUND[0]).toBeGreaterThan(0.95)
    })
    and('車的寬度跟停車位置一樣', () => { expect(PARK.truck.wide).toBeCloseTo(TRUCK.half * 2, 6) })
  })

  scenario('開走的時候，門口有人在過就停在前面等，沒人了才過去', ({ given, when, then, and }) => {
    const d = newDrive(road)
    given('車停在門前', () => { d.x = road.stop; d.v = 0 })
    when('門口還有人，先開到等的地方', () => { drive(d, road.hold, PACE.road) })
    then('車頭還沒碰到門口的走道', () => {
      expect(onCrossing(d, road)).toBe(false)
      expect(road.cross[0] - (d.x + TRUCK.nose)).toBeGreaterThan(0.1)
    })
    and('過去的時候整台車經過走道，走完就不在店前的地面上', () => {
      let seen = false
      for (let i = 0; i < 900 && !driveTo(d, road.gone, PACE.road, 1 / 60); i++) seen ||= onCrossing(d, road)
      expect(seen).toBe(true)
      expect(onCrossing(d, road)).toBe(false)
      expect(d.x - TRUCK.tail).toBeGreaterThan(GROUND[2])
    })
    and('路上站著人，車停在他前面，不碰到', () => { expect(shortOf(1) + TRUCK.nose).toBeLessThan(1 - 0.4) })
  })

  scenario('快轉（一格很久）跟平常開得一樣', ({ when, then }) => {
    const a = newDrive(road), b = newDrive(road)
    when('一台一格六十分之一秒，一台一格十分之一秒，都開一秒半', () => { for (let i = 0; i < 90; i++) driveTo(a, road.past, PACE.road, 1 / 60); for (let i = 0; i < 15; i++) driveTo(b, road.past, PACE.road, 0.1) })
    then('開到一樣的地方', () => { expect(Math.abs(a.x - b.x)).toBeLessThan(0.01) })
  })

  scenario('一次只叫一台，快到約好的時間才開進來', ({ given, then, and }) => {
    let list: Order[] = []
    given('兩張單，十點和十點二十到', () => { list = [order(1, 600), order(2, 620)] })
    then('還早的時候沒有車', () => { expect(calledFor(list, 600 - SETS_OFF - 1)).toBeNull() })
    and('快到十點，第一台開進來；第一台還沒走，第二台不會跟著進來', () => {
      expect(calledFor(list, 600 - SETS_OFF)?.id).toBe(1)
      expect(calledFor(list, 640)?.id).toBe(1)
    })
    and('第一台搬完了，換第二台', () => { expect(calledFor(list.slice(1), 640)?.id).toBe(2) })
  })
})

feature('叫貨：送貨員一趟一趟搬', () => {
  const big: Record<string, number> = { Salmon: 60, Chicken: 60, Beef: 60, Rice: 40, Soy: 20, Miso: 20, Onion: 30 }
  scenario('輕的一次抱兩箱，重的一次抱一箱，每一箱都搬到一次', ({ given, then, and }) => {
    let boxes: Order['boxes'] = []
    given('一車的貨', () => { boxes = packed(big) })
    then('每一趟的重量抱得動，箱子一箱不漏、不重複', () => {
      const lots = lotsOf(boxes)
      for (const l of lots) expect(l.reduce((n, k) => n + HEFT[boxes[k].kind], 0)).toBeLessThanOrEqual(ARMS)
      expect(lots.flat().sort((a, b) => a - b)).toEqual(boxes.map((_, k) => k))
      expect(lots.length).toBeLessThanOrEqual(LOTS_MOST)
    })
    and('木炭、桶裝水一次只抱一箱', () => {
      expect(lotsOf([{ kind: 'coal', goods: { a: 1 } }, { kind: 'carton', goods: { b: 1 } }, { kind: 'carton', goods: { c: 1 } }])).toEqual([[0], [1, 2]])
      expect(lotsOf([{ kind: 'crate', goods: { a: 1 } }, { kind: 'jug', goods: { b: 1 } }])).toEqual([[0], [1]])
    })
    and('搬過的不再搬（搬到一半關掉網頁，再開）', () => {
      expect(lotsOf([{ kind: 'foam', goods: { a: 1 }, in: true }, { kind: 'foam', goods: { b: 1 } }])).toEqual([[1]])
    })
  })

  scenario('每一疊在車上、在倉庫地上都有自己的位置，不疊在一起', ({ then, and }) => {
    const wide = 0.32, deep = 0.22
    const apart = (a: readonly [number, number], b: readonly [number, number]) => Math.abs(a[0] - b[0]) > wide || Math.abs(a[1] - b[1]) > deep
    then('車上兩排兩列，都在車廂裡', () => {
      for (let i = 0; i < LOTS_MOST; i++) {
        const [x, z] = truckPlace(i)
        expect(Math.abs(x) + wide / 2).toBeLessThan(0.38)
        expect(z - deep / 2).toBeGreaterThanOrEqual(-0.43 + 0.04)
        for (let k = 0; k < i; k++) expect(apart(truckPlace(i), truckPlace(k))).toBe(true)
      }
    })
    and('倉庫裡靠後門那面牆，先放裡面的再放外面的，左右兩疊先放遠的那一邊', () => {
      for (let i = 0; i < LOTS_MOST; i++) for (let k = 0; k < i; k++) expect(apart(floorPlace(i), floorPlace(k))).toBe(true)
      expect(Math.max(floorPlace(0)[1], floorPlace(1)[1])).toBeLessThan(Math.min(floorPlace(2)[1], floorPlace(3)[1]))
      // (he comes in at the wall's lower end, the water rack's side: the cartons' side first, so he never reaches past one already down)
      for (const i of [0, 2]) expect(floorPlace(i)[0]).toBeGreaterThan(floorPlace(i + 1)[0])
    })
    and('最靠近的兩邊離水架與紙箱都有空隙（牆邊的空地 0.75 寬）', () => {
      for (let i = 0; i < LOTS_MOST; i++) expect(Math.abs(floorPlace(i)[0]) + wide / 2).toBeLessThan(0.375 - 0.03)
    })
  })

  scenario('抱著箱子走過吧台後面的走道，不撞到坐著的客人與靠牆的招財貓台', ({ given, when, then, and }) => {
    // (the shop's, the floor's units, as guestbar/aisle's measureWall has them: the first counter's stools as they stand sat on; the benches, the cats' stand and the cat at its
    // front, the helmet's stand)
    const seats = [1.423, 0.701, -0.02, -0.742, -1.463].map((z): [number, number] => [0.581, z])
    const wall = [{ z0: 1.281, z1: 2.404, x: 1.311 }, { z0: 0.039, z1: 1.161, x: 1.311 }, { z0: -1.092, z1: -0.24, x: 1.196 }, { z0: -0.449, z1: -0.3, x: 1.175 }, { z0: -1.423, z1: -1.101, x: 1.331 }]
    let line: [number, number][] = []
    const at = (z: number) => { const i = line.findIndex((p) => p[1] <= z), [a, b] = [line[Math.max(0, i - 1)], line[i]]; return b[1] === a[1] ? b[0] : a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) }
    /** how far he'd be into the nearest of those sat, and of what stands by the wall, at the worst of it */
    const into = (sat: typeof seats, things = wall) => {
      let one = -9, thing = -9
      for (let z = 1.6; z > -2.5; z -= 0.02) {
        for (const [sx, sz] of sat) one = Math.max(one, HIS_HALF + SAT_BACK - Math.hypot(at(z) - sx, z - sz))
        for (const w of things) if (z > w.z0 && z < w.z1) thing = Math.max(thing, HIS_HALF - (w.x - at(z)))
      }
      return [one, thing]
    }
    given('五個位子都坐了人', () => { expect(seats.length).toBe(5) })
    when('他從收銀台那頭走到轉角', () => { line = aisleLine([1.002, 1.65], [1.002, -2.52], seats, wall) })
    then('頭尾照要走的地方；坐著的人與靠牆的東西都不碰到', () => {
      expect(line[0]).toEqual([1.002, 1.65])
      expect(line[line.length - 1]).toEqual([1.002, -2.52])
      for (const deep of into(seats)) expect(deep).toBeLessThan(0.003)
    })
    and('沒人坐的時候（白天送貨）什麼都不碰到，也幾乎是直的：沒有一段轉超過 6 度', () => {
      line = aisleLine([1.002, 1.65], [1.002, -2.52], [], wall)
      expect(into([])[1]).toBeLessThan(0.003)
      for (let i = 1; i < line.length; i++) expect(Math.abs(Math.atan2(line[i][0] - line[i - 1][0], line[i - 1][1] - line[i][1])) * (180 / Math.PI)).toBeLessThan(6)
    })
    and('擺設搬得更出來、放不下他的那一段，兩邊各讓一半', () => {
      const out = wall.map((w) => ({ ...w, x: w.x - 0.07 }))
      line = aisleLine([1.002, 1.65], [1.002, -2.52], seats, out)
      const [one, thing] = into(seats, out)
      expect(one).toBeGreaterThan(0.01)
      expect(Math.abs(one - thing)).toBeLessThan(0.006)
      expect(one).toBeLessThan(HIS_HALF * 0.2)
    })
    and('沒東西擋著時就是一直線', () => { expect(aisleLine([1, 1], [0.8, -1], [], [])).toEqual([[1, 1], [0.8, -1]]) })
  })
})
