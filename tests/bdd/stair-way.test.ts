import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { STAIR_LOAD, STAIR, carryTilt, ceilingOver, climbY, floorUnder, hopY, stairDepth, stairDown, stairTop, stairTurnZ, stairUp } from '@/game/staff/stairWay'

// (item 1366: through the staff's door he goes up the stair behind it, seen, not gone the moment he's past the door)
const HALF_W = 0.41
const FROM = { x: 0, z: 0.25 }
/** taller than him (the owner, the door's units: 0.88 measured, tests/e2e/_bosssize.mjs outside git; the door's group at twice the world's),
 * with a margin */
const HEAD = 0.95
/** (item 1364) his folded futon in his arms (the door's units, his frame): its near face out before his feet, its underside up off them (Boss's
 * HELD: 0.48, 0.4 the world's), how long it is out from him and how thick (0.833, 0.673 with the pillow on it, the world's:
 * tests/e2e/_held1366.mjs outside git) */
const FUTON = { near: 0.248, low: 0.218, len: 0.4165, t: 0.3365 }
/** the futon's outline (its underside, its top, its near face, its far end) in his frame at a tilt `r` of STAIR_LOAD: tipped up about its near
 * top edge, him and it leant back about his feet */
function futonOutline(r: number) {
  const tau = r * STAIR_LOAD.tip, lam = r * STAIR_LOAD.lean, { near, low, len, t } = FUTON
  const pts: [number, number][] = []
  for (let u = 0; u <= 1.0001; u += 0.05) pts.push([u * len, -t], [u * len, 0])
  for (let v = 0; v <= 1.0001; v += 0.1) pts.push([0, -t * v], [len, -t * v])
  return pts.map(([a, b]) => {
    const d = near + a * Math.cos(tau) - b * Math.sin(tau), y = low + t + a * Math.sin(tau) + b * Math.cos(tau)
    return [d * Math.cos(lam) - y * Math.sin(lam), d * Math.sin(lam) + y * Math.cos(lam)] as [number, number]
  })
}

feature('老闆走進員工門後，看得到他沿著樓梯走上二樓', () => {
  scenario('從門後的地板走到樓梯口，沿著樓梯中間上去，到樓梯頂轉進左邊的開口，走到牆後', ({ given, then, and }) => {
    given('門後地板上的一點', (w) => { w.way = stairUp(FROM, HALF_W) })
    then('第一點就是門後那一點，在地板上', (w) => { expect(w.way[0]).toEqual({ x: FROM.x, y: 0, z: FROM.z }) })
    and('一路往裡面走，不會往回', (w) => {
      for (let i = 1; i < w.way.length; i++) expect(w.way[i].z).toBeGreaterThanOrEqual(w.way[i - 1].z)
    })
    and('樓梯上走中間', (w) => { for (const p of w.way.slice(1, -1)) expect(p.x).toBe(0) })
    and('門後那一點偏一邊（老闆的路從門口偏左 0.065 進來），就從那裡直直往樓梯頂的中間走，樓梯口不急轉（抱著被子一轉，被子角掃進牆，第 1364 項）', () => {
      const way = stairUp({ x: -0.065, z: 0.254 }, HALF_W), a = way[0], b = way[1]
      expect(b.z).toBeGreaterThan(STAIR.entry + (STAIR.steps - 1) * STAIR.run)
      expect(Math.abs(Math.atan2(b.x - a.x, b.z - a.z))).toBeLessThan(0.03)
    })
    and('最後一段在樓梯頂往左，從開口沒有紙門的那一半穿過去，走到左邊的牆後面', (w) => {
      const a = w.way[w.way.length - 2], b = w.way[w.way.length - 1]
      expect(a.y).toBeCloseTo(stairTop(), 9)
      expect(b.y).toBeCloseTo(stairTop(), 9)
      expect(b.x).toBeLessThan(-HALF_W)
      expect(b.z).toBeCloseTo(stairTurnZ(), 9)
      const open0 = stairDepth() - STAIR.openFrom + (STAIR.openFrom - STAIR.openTo) * STAIR.shoji
      // (his shoulders, half of them either side of the way: clear of the shoji and of the opening's far side)
      const half = 0.13
      expect(stairTurnZ() - half).toBeGreaterThan(open0)
      expect(stairTurnZ() + half).toBeLessThan(stairDepth() - STAIR.openTo)
    })
  })

  scenario('一步一階：每一階踏板的中間剛好踩在踏板上，哪裡都不會陷進樓梯或浮在半空超過一步', ({ then, and }) => {
    then('每一階踏板的中間，腳底就在那一階上', () => {
      for (let i = 0; i < STAIR.steps; i++) {
        const z = STAIR.entry + (i + 0.5) * STAIR.run
        expect(climbY(z)).toBeCloseTo(floorUnder(z), 9)
        expect(floorUnder(z)).toBeCloseTo((i + 1) * STAIR.rise, 9)
      }
    })
    and('樓梯口以前在地板上，樓梯頂以後在平台上', () => {
      expect(climbY(0)).toBe(0)
      expect(climbY(STAIR.entry - STAIR.run / 2)).toBeCloseTo(0, 9)
      expect(climbY(stairDepth())).toBeCloseTo(stairTop(), 9)
    })
    and('一路上離腳下的踏板都不到一階（一腳在上一階、一腳在下一階）', () => {
      const most = STAIR.rise * (0.5 + STAIR.nosing / STAIR.run) + 1e-9
      for (let z = 0; z <= stairDepth(); z += 0.005) expect(Math.abs(climbY(z) - floorUnder(z))).toBeLessThanOrEqual(most)
      expect(most).toBeLessThan(STAIR.rise)
    })
    and('路上每一點的高度就是爬到那裡的高度', () => {
      for (const p of stairUp(FROM, HALF_W)) expect(p.y).toBeCloseTo(climbY(p.z), 9)
    })
  })

  scenario('圓底的老闆一階一階跳上去：身體中間的底永遠在腳下那一階上面，不陷進踏板，也不會浮超過一階', ({ then, and }) => {
    then('門後到平台，每一點都不低於他中間底下的踏板，也不高出一階以上', () => {
      for (let z = 0; z <= stairDepth(); z += 0.002) {
        expect(hopY(z)).toBeGreaterThanOrEqual(floorUnder(z) - 1e-9)
        expect(hopY(z)).toBeLessThanOrEqual(floorUnder(z) + STAIR.rise + 1e-9)
      }
    })
    and('一路往上，不會往下掉，也不會一下跳上兩階（連續）', () => {
      let was = hopY(0)
      for (let z = 0.002; z <= stairDepth(); z += 0.002) {
        const y = hopY(z)
        expect(y).toBeGreaterThanOrEqual(was - 1e-9)
        expect(y - was).toBeLessThan(STAIR.rise * 0.2)
        was = y
      }
    })
    and('每一階前段站穩在那一階上，跳上去的那段才離開它', () => {
      for (let i = 1; i <= STAIR.steps; i++) {
        const z = STAIR.entry + (i - 1) * STAIR.run - STAIR.nosing + STAIR.run * 0.3
        expect(hopY(z)).toBeCloseTo(Math.min(i, STAIR.steps) * STAIR.rise, 9)
      }
      expect(hopY(0)).toBe(0)
      expect(hopY(stairDepth())).toBeCloseTo(stairTop(), 9)
    })
  })

  scenario('走上樓梯的一路，頭都碰不到天花板', ({ then }) => {
    then('從門後到樓梯頂，比他高一截的頭頂都在天花板下面（一路平均的高度，和一階一階跳上去的高度都是）', () => {
      for (let z = FROM.z; z <= stairTurnZ(); z += 0.005) {
        expect(climbY(z) + HEAD).toBeLessThan(ceilingOver(z))
        expect(hopY(z) + HEAD).toBeLessThan(ceilingOver(z))
      }
    })
  })

  scenario('抱著被子上樓（第 1364 項）：身體往後仰、被子沿著樓梯翹起，被子一路都在踏板上面，不用抬到頭上', ({ then, and }) => {
    then('門前到平台，每一點被子的底、前端、後端都在它底下那一階的上面（一階一階跳上去的高度）', () => {
      for (let z = -0.8; z <= stairDepth() - 1; z += 0.002) {
        const yf = hopY(z)
        for (const [d, y] of futonOutline(carryTilt(z, FUTON.near, FUTON.len))) expect(yf + y).toBeGreaterThan(floorUnder(z + d) + 0.02)
      }
    })
    and('被子頂端不高過他的頭頂，也碰不到天花板', () => {
      for (let z = -0.8; z <= stairDepth() - 1; z += 0.01) {
        const pts = futonOutline(carryTilt(z, FUTON.near, FUTON.len))
        expect(Math.max(...pts.map((p) => p[1]))).toBeLessThan(HEAD)
        for (const [d, y] of pts) expect(hopY(z) + y).toBeLessThan(ceilingOver(z + d))
      }
    })
    and('還沒到門口、走上平台以後，身體與被子都是平的', () => {
      for (let z = -1.5; z <= -0.45; z += 0.01) expect(carryTilt(z, FUTON.near, FUTON.len)).toBe(0)
      for (let z = STAIR.entry + (STAIR.steps - 0.5) * STAIR.run; z <= stairDepth(); z += 0.01) expect(carryTilt(z, FUTON.near, FUTON.len)).toBe(0)
    })
    and('一路慢慢仰、慢慢翹，不會一下子跳一大截', () => {
      let was = carryTilt(-1, FUTON.near, FUTON.len)
      for (let z = -0.995; z <= stairDepth(); z += 0.005) {
        const r = carryTilt(z, FUTON.near, FUTON.len)
        expect(r).toBeGreaterThanOrEqual(0)
        expect(r).toBeLessThanOrEqual(1)
        expect(Math.abs(r - was)).toBeLessThan(0.05)
        was = r
      }
    })
  })

  scenario('換好衣服下樓：走的就是上樓的那條路倒過來', ({ then }) => {
    then('從左邊的牆後面走出來，下樓梯，走到門後', () => {
      const down = stairDown(FROM, HALF_W), up = stairUp(FROM, HALF_W)
      expect(down).toEqual(up.slice().reverse())
      expect(down[0].x).toBeLessThan(-HALF_W)
      expect(down[down.length - 1]).toEqual({ x: FROM.x, y: 0, z: FROM.z })
    })
  })
})
