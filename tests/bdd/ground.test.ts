import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { curbStones, drainSpot, earthSquare, frontBed, groundPlan, outlineOf, plinthPlan, runAt, type Rect } from '@/game/world/groundLayout'

// (a shop like ours, in the floor's plane: the room, a narrower strip out behind it, a deeper bump out of that, and the genkan's corner
// at the front by the door; the door's apron out before it)
const ROOM: Rect = [-4.47, -4.0, 0.42, 3.72]
const GENKAN: Rect = [0.42, 2.6, 1.66, 3.72]
const SIDE: Rect = [-4.47, -4.0, 1.66, 2.6]
const BACK: Rect = [-4.3, -5.2, 1.5, -4.0]
const BUMP: Rect = [-3.2, -5.7, -1.9, -5.2]
const BUILDING = [ROOM, GENKAN, SIDE, BACK, BUMP]
const W = 0.36
const APRON: Rect = [-0.23, 3.72, 2.31, 4.97]
const inBuilding = (x: number, z: number) => BUILDING.some((r) => x > r[0] && x < r[2] && z > r[1] && z < r[3])
const inRects = (rs: readonly Rect[], x: number, z: number) => rs.some((r) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3])
/** points round the building's outline, `d` out from it (the outline walked a centimetre at a time; corners and all) */
function round(d: number) {
  const pts: [number, number][] = []
  for (const r of BUILDING) {
    for (let x = r[0]; x <= r[2]; x += 0.01) pts.push([x, r[1] - d], [x, r[3] + d])
    for (let z = r[1]; z <= r[3]; z += 0.01) pts.push([r[0] - d, z], [r[2] + d, z])
  }
  // (a point on the seam between two of the building's rects is the building's, not out round it)
  return pts.filter(([x, z]) => !inRects(BUILDING, x, z))
}

feature('店外的地面：沿著建築一圈的玉砂利，外緣一排緣石（第 725、726 項）', () => {
  scenario('砂利帶貼著建築一圈，寬度一樣，不鋪進建築裡', ({ given, then, and }) => {
    let plan: ReturnType<typeof groundPlan>
    given('一間有凹凸的店（主廳、後面較窄的一條、倉庫再凸出一塊、玄關那一角）與門前的一片', () => { plan = groundPlan(BUILDING, W, APRON) })
    then('沒有一格砂利在建築裡', () => {
      for (const g of plan.gravel) {
        for (let k = 0; k < 9; k++) {
          const x = g[0] + (g[2] - g[0]) * ((k % 3) + 0.5) / 3, z = g[1] + (g[3] - g[1]) * (Math.floor(k / 3) + 0.5) / 3
          expect(inBuilding(x, z)).toBe(false)
        }
      }
    })
    and('建築外緣一公分外的每一點都鋪著砂利（凹角、凸角都是）', () => {
      for (const [x, z] of round(0.01)) expect(inRects(plan.gravel, x, z)).toBe(true)
    })
    and('離建築比砂利帶寬還遠的地方沒有砂利（門前那片除外）', () => {
      // (how far a point is from the building, square round its corners as the bed is: from the nearest of its rects, the farther of the
      // two ways across)
      const far = (x: number, z: number) => Math.min(...BUILDING.map((r) => Math.max(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - z, 0, z - r[3]))))
      for (const [x, z] of round(W + 0.02)) if (far(x, z) > W + 0.005 && !inRects([APRON], x, z)) expect(inRects(plan.gravel, x, z)).toBe(false)
    })
    and('門前那一片都是砂利', () => {
      for (let x = APRON[0] + 0.01; x < APRON[2]; x += 0.05) for (let z = APRON[1] + 0.01; z < APRON[3]; z += 0.05) expect(inRects(plan.gravel, x, z)).toBe(true)
    })
  })

  scenario('緣石沿著砂利帶外緣排一圈，轉角接好，不重疊', ({ given, then, and }) => {
    const plan = groundPlan(BUILDING, W, APRON)
    const CW = 0.05, JOINT = 0.004
    let stones: ReturnType<typeof curbStones>
    const box = (s: (typeof stones)[number]): Rect => (s.along === 'x' ? [s.x - s.len / 2, s.z - CW / 2, s.x + s.len / 2, s.z + CW / 2] : [s.x - CW / 2, s.z - s.len / 2, s.x + CW / 2, s.z + s.len / 2])
    given('照外緣排緣石（寬 5 公分、一塊約 32 公分、接縫 4 毫米）', () => { stones = curbStones(plan.runs, CW, 0.32, 0.15, JOINT, [], 7) })
    then('任兩塊之間至少留一道接縫（不重疊，也不貼成同一個面），轉角也是', () => {
      const bs = stones.map(box)
      for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
        const a = bs[i], b = bs[j]
        expect(Math.max(b[0] - a[2], a[0] - b[2], b[1] - a[3], a[1] - b[3])).toBeGreaterThan(JOINT - 1e-6)
      }
    })
    and('沒有一塊壓在砂利上或建築上', () => {
      for (const b of stones.map(box)) {
        const cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2
        expect(inBuilding(cx, cz)).toBe(false)
        expect(plan.gravel.some((g) => cx > g[0] + 1e-6 && cx < g[2] - 1e-6 && cz > g[1] + 1e-6 && cz < g[3] - 1e-6)).toBe(false)
      }
    })
    and('沿著外緣走一圈，除了接縫，處處都有緣石（轉角也是）', () => {
      const bs = stones.map(box)
      for (const r of plan.runs) {
        const alongX = r.out[0] === 0
        const s0 = (alongX ? r.a[0] : r.a[1]) - (r.convexA ? CW : 0), s1 = (alongX ? r.b[0] : r.b[1]) + (r.convexB ? CW : 0)
        let gap = 0
        for (let s = s0 + 0.0005; s < s1; s += 0.001) {
          const x = alongX ? s : r.a[0] + r.out[0] * CW / 2, z = alongX ? r.a[1] + r.out[1] * CW / 2 : s
          if (inRects(bs, x, z)) gap = 0
          else { gap += 0.001; expect(gap).toBeLessThan(JOINT + 0.0021) }
        }
      }
    })
  })

  scenario('踏石穿過的地方可以留開口（緣石的 gaps）', ({ given, then }) => {
    const plan = groundPlan(BUILDING, W, APRON)
    const GAP: Rect = [0.88, 4.9, 1.2, 5.1]
    let stones: ReturnType<typeof curbStones>
    given('門前那排緣石，踏石經過的地方要留空', () => { stones = curbStones(plan.runs, 0.05, 0.32, 0.15, 0.004, [GAP], 7) })
    then('沒有一塊緣石碰到那一段', () => {
      for (const s of stones) {
        const b: Rect = s.along === 'x' ? [s.x - s.len / 2, s.z - 0.025, s.x + s.len / 2, s.z + 0.025] : [s.x - 0.025, s.z - s.len / 2, s.x + 0.025, s.z + s.len / 2]
        expect(b[0] < GAP[2] && b[2] > GAP[0] && b[1] < GAP[3] && b[3] > GAP[1]).toBe(false)
      }
    })
  })
})

feature('石子只鋪門前、店的基座下面是一圈石台（第 741、744 項）', () => {
  // (the plinth's ledge, how far proud of the building; the stone steps out from the genkan, where it stops; the bed before the door, the
  // steps' width and 3 cm either side)
  const P = 0.018
  const STEPS: Rect = [GENKAN[0], GENKAN[3] - 0.05, GENKAN[2], GENKAN[3] + 0.35]
  const BED: Rect = [GENKAN[0] - 0.03, GENKAN[3], GENKAN[2] + 0.03, GENKAN[3] + 1.25]
  const far = (x: number, z: number) => Math.min(...BUILDING.map((r) => Math.max(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - z, 0, z - r[3]))))
  const strictly = (r: Rect, x: number, z: number) => x > r[0] + 1e-6 && x < r[2] - 1e-6 && z > r[1] + 1e-6 && z < r[3] - 1e-6

  scenario('石子只鋪在門前那一片，店的牆腳一點都沒有', ({ given, then, and }) => {
    let plan: ReturnType<typeof groundPlan>
    // (as the shop lays it: the door's bamboo's planter at the bed's back corner past the steps, from the plinth's face)
    const PLANTER: Rect = [GENKAN[2] + P, GENKAN[3] - 0.002, GENKAN[2] + 0.352, GENKAN[3] + 0.328]
    given('店的外緣、石台凸出的那一圈、門口的竹子盆栽，與門前那一片', () => { plan = groundPlan([...BUILDING, ...plinthPlan(BUILDING, P, [STEPS]).ledge, PLANTER], 0, BED) })
    then('每一格石子都在門前那一片裡', () => {
      for (const g of plan.gravel) expect(g[0] >= BED[0] - 1e-9 && g[2] <= BED[2] + 1e-9 && g[1] >= BED[1] - 1e-9 && g[3] <= BED[3] + 1e-9).toBe(true)
    })
    and('門前那片以外，店外一圈的牆腳都沒有石子', () => {
      for (const [x, z] of round(0.05)) if (!strictly([BED[0] - 0.06, BED[1] - 0.06, BED[2] + 0.06, BED[3] + 0.06], x, z)) expect(inRects(plan.gravel, x, z)).toBe(false)
    })
    and('緣石只圍門前那片的左、右、前三邊，沒有一段沿著店', () => {
      for (const r of plan.runs) {
        const alongX = r.out[0] === 0
        if (alongX) expect(Math.abs(r.a[1] - BED[3])).toBeLessThan(1e-6)
        else expect(Math.min(Math.abs(r.a[0] - BED[0]), Math.abs(r.a[0] - BED[2]))).toBeLessThan(1e-6)
      }
    })
  })

  scenario('石台沿著店的外緣凸出一圈，門口石階那段斷開', ({ given, then, and }) => {
    let pl: ReturnType<typeof plinthPlan>
    given('店的外緣與門口的石階', () => { pl = plinthPlan(BUILDING, P, [STEPS]) })
    then('石台的檯面都在店外，離外緣不超過凸出的寬度', () => {
      for (const g of pl.ledge) {
        for (let k = 0; k < 9; k++) {
          const x = g[0] + (g[2] - g[0]) * ((k % 3) + 0.5) / 3, z = g[1] + (g[3] - g[1]) * (Math.floor(k / 3) + 0.5) / 3
          expect(inBuilding(x, z)).toBe(false)
          expect(far(x, z)).toBeLessThanOrEqual(P + 1e-6)
        }
      }
    })
    and('外緣外半個石台寬的每一點都有石台，只有石階前面沒有', () => {
      for (const [x, z] of round(P / 2)) expect(inRects(pl.ledge, x, z)).toBe(!strictly(STEPS, x, z))
    })
    and('石台的面只在石階兩側斷開，其餘接成一圈，沒有一段穿過石階', () => {
      expect(pl.runs.reduce((n, r) => n + (r.cutA ? 1 : 0) + (r.cutB ? 1 : 0), 0)).toBe(2)
      for (const r of pl.runs) {
        const mx = (r.a[0] + r.b[0]) / 2, mz = (r.a[1] + r.b[1]) / 2
        expect(strictly(STEPS, mx, mz)).toBe(false)
      }
    })
  })
})

feature('店的底座只沿整棟的外框做一圈，不是一塊一個盒子（第 753 項）', () => {
  scenario('相鄰的幾塊合起來，交界處沒有面，頂面不重疊', ({ given, then, and }) => {
    let o: ReturnType<typeof outlineOf>
    given('一間有凹凸的店（主廳、後面一條、倉庫凸出、玄關一角）', () => { o = outlineOf(BUILDING) })
    then('每一段外框的外側都在店外、內側都在店裡', () => {
      for (const r of o.runs) {
        const mx = (r.a[0] + r.b[0]) / 2, mz = (r.a[1] + r.b[1]) / 2
        expect(inBuilding(mx + r.out[0] * 0.01, mz + r.out[1] * 0.01)).toBe(false)
        expect(inBuilding(mx - r.out[0] * 0.01, mz - r.out[1] * 0.01)).toBe(true)
      }
    })
    and('頂面的格子互不重疊，面積等於整棟的面積', () => {
      for (let i = 0; i < o.cells.length; i++) for (let j = i + 1; j < o.cells.length; j++) {
        const a = o.cells[i], b = o.cells[j]
        expect(a[0] < b[2] - 1e-9 && b[0] < a[2] - 1e-9 && a[1] < b[3] - 1e-9 && b[1] < a[3] - 1e-9).toBe(false)
      }
      let inCells = 0, inBld = 0
      for (let x = -4.6; x < 1.8; x += 0.05) for (let z = -5.8; z < 3.8; z += 0.05) {
        if (inBuilding(x, z)) inBld++
        if (o.cells.some((c) => x > c[0] && x < c[2] && z > c[1] && z < c[3])) inCells++
      }
      expect(inCells).toBe(inBld)
    })
  })
})

feature('廁所的排水口從後面的石台面出來，在男廁底下、倉庫凸出的轉角旁（第 755 項）', () => {
  // (the toilets' lay range and the stock room's, as BACK and BUMP above have them: x = -lay)
  const TOILETS: [number, number] = [-1.5, 1.9], STORE: [number, number] = [1.9, 3.2]
  scenario('排水口在廁所後面那段石台面上，離倉庫那邊的轉角一小段', ({ given, then, and }) => {
    let d: ReturnType<typeof drainSpot>
    given('倉庫在廁所的一邊凸出去，石台凸出 1.8 公分', () => { d = drainSpot(TOILETS, STORE, BACK[1], 0.018, 0.15) })
    then('它在廁所後面的石台面上（後緣再往外 1.8 公分）', () => { expect(d.z).toBeCloseTo(BACK[1] - 0.018, 6) })
    and('從倉庫石台的側面往廁所那邊 15 公分，在廁所那段的範圍裡、不在倉庫底下', () => {
      expect(d.x).toBeCloseTo(BUMP[2] + 0.018 + 0.15, 6)
      expect(inRects([BACK], d.x, BACK[1] + 0.01)).toBe(true)
      expect(inRects([BUMP], d.x, BUMP[1] + 0.01)).toBe(false)
    })
  })
  scenario('倉庫在另一邊時，排水口也在靠倉庫的那個轉角旁', ({ given, then }) => {
    let d: ReturnType<typeof drainSpot>
    given('倉庫在廁所的另一邊', () => { d = drainSpot([1.9, 3.2], [-1.5, 1.9], BACK[1], 0.018, 0.15) })
    then('它在倉庫那一側的轉角往廁所那邊 15 公分', () => { expect(d.x).toBeCloseTo(-(1.9 + 0.018 + 0.15), 6) })
  })
})

feature('店後的排水溝：沿著廁所後面那段石台的腳，從倉庫底座拉到建築轉角（第 959 項）', () => {
  const P = 0.018
  const TOILETS: [number, number] = [-1.5, 1.9], STORE: [number, number] = [1.9, 3.2]
  scenario('溝的頭尾就是那段石台的兩端：一頭頂著倉庫底座的石台側面，一頭到建築的轉角', ({ given, then, and }) => {
    let run: ReturnType<typeof runAt>
    given('石台凸出 1.8 公分，倉庫的底座從廁所後面再凸出去', () => {
      const d = drainSpot(TOILETS, STORE, BACK[1], P, 0.01)
      run = runAt(plinthPlan(BUILDING, P).runs, d.x, d.z)
    })
    then('找得到那段石台，就在廁所後面那條線上，朝外是 -z', () => {
      expect(run).not.toBeNull()
      expect(run!.a[1]).toBeCloseTo(BACK[1] - P, 6)
      expect(run!.out).toEqual([0, -1])
    })
    and('一頭在倉庫底座石台的側面（凹角），一頭在建築的轉角（凸角）', () => {
      expect(run!.a[0]).toBeCloseTo(BUMP[2] + P, 6)
      expect(run!.convexA).toBe(false)
      expect(run!.b[0]).toBeCloseTo(BACK[2] + P, 6)
      expect(run!.convexB).toBe(true)
    })
  })
})

feature('門前的碎石帶延伸到竹子盆栽那頭，泥土地在緣石、石台外四周一樣寬（第 1548 項）', () => {
  // (as the shop lays it: the plinth 10 cm proud, broken at the door's steps; the bed 0.83 out from the front, 3 cm past the doorway; its curb
  // 5 cm; the earth 0.42 past what's outermost; the door's bamboo's pot at the doorway's far side, out before the front (measured in the
  // game, item 1548: its box 0.118 to 0.365 past the doorway, 0.051 to 0.299 out), the bed 6 cm past it)
  const P = 0.1, OUT = 0.83, SIDE = 0.03, CW = 0.05, REACH = 0.42, PAD = 0.06, JOINT = 0.004
  const DOOR: [number, number] = [GENKAN[0], GENKAN[2]], FRONT = GENKAN[3]
  const POT: Rect = [DOOR[1] + 0.118, FRONT + 0.051, DOOR[1] + 0.365, FRONT + 0.299]
  const STEPS: Rect = [GENKAN[0], FRONT - 0.05, GENKAN[2], FRONT + 0.43]
  const plinth = plinthPlan(BUILDING, P, [STEPS])
  const solid = [...BUILDING, ...plinth.ledge]
  const bx0 = Math.min(...BUILDING.map((r) => r[0])), bx1 = Math.max(...BUILDING.map((r) => r[2]))
  const bz0 = Math.min(...BUILDING.map((r) => r[1])), bz1 = Math.max(...BUILDING.map((r) => r[3]))
  const overlap = (a: Rect, b: Rect) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1e-6 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1e-6

  scenario('碎石帶從店角一路鋪過門口，把竹子盆栽整個包進去，盆栽四周都還有碎石', ({ given, then, and }) => {
    let bed: Rect, plan: ReturnType<typeof groundPlan>
    given('店角、門口、門口那頭的竹子盆栽', () => {
      bed = frontBed(BUILDING, P, DOOR, FRONT, OUT, SIDE, [POT], PAD)
      plan = groundPlan(solid, 0, bed)
    })
    then('碎石帶一頭還在店角（石台的面），深度照舊，另一頭鋪過盆栽 6 公分', () => {
      expect(bed[0]).toBeCloseTo(bx0 - P, 9)
      expect(bed[1]).toBeCloseTo(FRONT, 9)
      expect(bed[3]).toBeCloseTo(FRONT + OUT, 9)
      expect(bed[2]).toBeCloseTo(POT[2] + PAD, 9)
    })
    and('盆栽底下每一點都是碎石，盆栽碰不到碎石帶的邊', () => {
      for (let x = POT[0] + 0.005; x < POT[2]; x += 0.01) for (let z = POT[1] + 0.005; z < POT[3]; z += 0.01) expect(inRects(plan.gravel, x, z)).toBe(true)
      expect(POT[1] - bed[1]).toBeGreaterThan(0.04)
      expect(bed[3] - POT[3]).toBeGreaterThan(0.04)
      expect(bed[2] - POT[2]).toBeGreaterThan(0.04)
    })
    and('碎石不鋪進店裡、也不鋪上石台', () => {
      for (const g of plan.gravel) for (const s of solid) expect(overlap(g, s)).toBe(false)
    })
    and('門口那頭沒有東西擋著時，碎石帶照舊只鋪到門口過去 3 公分', () => {
      expect(frontBed(BUILDING, P, DOOR, FRONT, OUT, SIDE)[2]).toBeCloseTo(DOOR[1] + SIDE, 9)
    })
  })

  scenario('泥土地在最外面的緣石或石台外，左、右、前、後一樣寬', ({ given, then, and }) => {
    let bed: Rect, sq: Rect
    given('延伸過盆栽的碎石帶與它的緣石、店的石台', () => {
      bed = frontBed(BUILDING, P, DOOR, FRONT, OUT, SIDE, [POT], PAD)
      sq = earthSquare(BUILDING, P, bed, CW, REACH)
    })
    then('每一邊的泥土都在那一邊最外面的東西（緣石或石台）外 42 公分', () => {
      expect(Math.min(bed[0] - CW, bx0 - P) - sq[0]).toBeCloseTo(REACH, 9)
      expect(sq[2] - Math.max(bed[2] + CW, bx1 + P)).toBeCloseTo(REACH, 9)
      expect(sq[3] - Math.max(bed[3] + CW, bz1 + P)).toBeCloseTo(REACH, 9)
      expect(bz0 - P - sq[1]).toBeCloseTo(REACH, 9)
    })
    and('碎石帶左端、前面、右端（過了盆栽）外的泥土一樣寬', () => {
      const left = bed[0] - CW - sq[0], front = sq[3] - (bed[3] + CW), right = sq[2] - (bed[2] + CW)
      expect(left).toBeCloseTo(front, 9)
      expect(right).toBeCloseTo(front, 9)
    })
    and('盆栽、緣石、石台都在泥土地裡面', () => {
      const inSq = (r: Rect) => r[0] > sq[0] && r[1] > sq[1] && r[2] < sq[2] && r[3] < sq[3]
      expect(inSq(POT)).toBe(true)
      expect(inSq([bed[0] - CW, bed[1], bed[2] + CW, bed[3] + CW])).toBe(true)
      for (const l of plinth.ledge) expect(inSq(l)).toBe(true)
    })
  })

  scenario('緣石跟著碎石帶轉過店角，碰到石台的那一頭停在石台側面', ({ given, then, and }) => {
    let plan: ReturnType<typeof groundPlan>, stones: ReturnType<typeof curbStones>
    const box = (s: (typeof stones)[number]): Rect => (s.along === 'x' ? [s.x - s.len / 2, s.z - CW / 2, s.x + s.len / 2, s.z + CW / 2] : [s.x - CW / 2, s.z - s.len / 2, s.x + CW / 2, s.z + s.len / 2])
    given('延伸過盆栽的碎石帶（它在店角外的那一段，後緣貼著店面那條線、一頭碰到石台側面），照外緣排緣石', () => {
      plan = groundPlan(solid, 0, frontBed(BUILDING, P, DOOR, FRONT, OUT, SIDE, [POT], PAD))
      stones = curbStones(plan.runs, CW, 0.32, 0.18, JOINT, [], 725)
    })
    then('那一段後緣有一排緣石，碰到石台的那一頭不轉角、不往石台裡伸', () => {
      const back = plan.runs.find((r) => r.out[1] === -1 && Math.abs(r.a[1] - FRONT) < 1e-6)
      expect(back).toBeDefined()
      expect(back!.a[0]).toBeCloseTo(bx1 + P, 9)
      expect(back!.convexA).toBe(false)
      expect(back!.wallA).toBe(true)
    })
    and('沒有一塊緣石壓在石台或店上，碰到石台的那塊跟石台側面留一道接縫', () => {
      const bs = stones.map(box)
      for (const b of bs) for (const s of solid) expect(overlap(b, s)).toBe(false)
      const atWall = bs.filter((b) => b[1] < FRONT && b[3] <= FRONT + 1e-6 && b[0] < bx1 + P + 0.05)
      expect(atWall.length).toBe(1)
      expect(atWall[0][0] - (bx1 + P)).toBeGreaterThan(JOINT - 1e-6)
      expect(atWall[0][0] - (bx1 + P)).toBeLessThan(0.01)
    })
    and('沿著碎石帶外緣走一圈，除了接縫，處處都有緣石（轉角也是）', () => {
      const bs = stones.map(box)
      for (const r of plan.runs) {
        // (a corner's square is the run along x's: walked past its ends where they're the bed's own corners; a run along z only its own
        // stretch (the bed's end by the dumpster starts at the plinth's corner, the earth beside the plinth before it))
        const alongX = r.out[0] === 0, k = alongX ? CW : 0
        const s0 = (alongX ? r.a[0] : r.a[1]) - (r.convexA ? k : 0), s1 = (alongX ? r.b[0] : r.b[1]) + (r.convexB ? k : 0)
        let gap = 0
        for (let s = s0 + 0.0005; s < s1; s += 0.001) {
          const x = alongX ? s : r.a[0] + r.out[0] * CW / 2, z = alongX ? r.a[1] + r.out[1] * CW / 2 : s
          if (inRects(bs, x, z)) gap = 0
          else { gap += 0.001; expect(gap).toBeLessThan(JOINT + 0.0021) }
        }
      }
    })
  })
})
