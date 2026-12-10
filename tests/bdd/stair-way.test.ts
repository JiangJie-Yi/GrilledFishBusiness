import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { STAIR_GAIT, STAIR_LOAD, STAIR_REACH, STAIR, bounceLeft, carryTilt, ceilingOver, climbY, floorUnder, heelLift, hopY, stairDepth, stairDown, stairOpen, stairTop, stairTurnZ, stairUp, type StairGait } from '@/game/staff/stairWay'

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
/** (item 1391) half as wide as the widest of them, their hands at their sides (the staff's, 0.349 and 0.336 out from their middle; the owner
 * 0.301 and 0.317: tests/e2e/_stairfront.mjs, _stairsize.mjs outside git) */
const BODY_HALF = 0.35
/**
 * (item 1391) Their bottoms as measured, their own frame (tests/e2e/_stairbottom.mjs at work, _stairs1391.mjs on the stair, outside git): for
 * each 0.02 before their feet `k` (behind them, less than 0), the lowest of them there over their feet. The owner's; the staff's the lowest of
 * six of them (three on the stair, three at work). A little under their feet as they lean into a walk (the staff at most 0.016) taken as at
 * them: they're that much in the floor everywhere they walk
 */
const BOTTOM: Record<'owner' | 'crew', [number, number][]> = {
  owner: [[-11, 0.175], [-10, 0.173], [-9, 0.072], [-8, 0.07], [-7, 0.031], [-6, 0.03], [-5, 0.029], [-4, 0.013], [-3, 0.008], [-2, 0.007], [-1, 0.007], [0, 0], [1, 0.004], [2, 0.002], [3, 0.001], [4, 0.001], [5, 0.018], [6, 0.016], [7, 0.016], [8, 0.054], [9, 0.051], [10, 0.052], [11, 0.141], [12, 0.148], [13, 0.217], [14, 0.291], [15, 0.312], [16, 0.317], [17, 0.361]],
  crew: [[-12, 0.157], [-11, 0.155], [-10, 0.065], [-9, 0.063], [-8, 0.07], [-7, 0.027], [-6, 0.029], [-5, 0.026], [-4, 0.007], [-3, 0.006], [-2, 0.006], [-1, 0.007], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0.026], [9, 0.008], [10, 0.004], [11, 0.104], [12, 0.083], [13, 0.079], [14, 0.142], [15, 0.138], [16, 0.278], [17, 0.278], [18, 0.258], [19, 0.259], [20, 0.26], [21, 0.268], [22, 0.283]],
}
/** the lowest one with `bottom` can stand at depth `z` facing up the stair (`dir` 1) or down it (-1), none of them in a tread: each 0.02 of
 * them over the higher end of it */
const restY = (bottom: [number, number][], z: number, dir: 1 | -1) => Math.max(...bottom.map(([k, l]) => floorUnder(z + dir * 0.02 * k + 0.01) - l))
/**
 * (item 1440) The owner's round foot in his own frame, upright, as measured with his futon in his arms (the door's units): the points that stand
 * out of it underneath, so far out from his feet's middle and so high, before him and behind him alike; as he's leant, one of those comes down
 * to the floor (tests/e2e/_heel1440.mjs outside git)
 */
const FOOT: [number, number][] = [[0, 0], [0.065, 0.0083], [0.13, 0.0312], [0.175, 0.0729], [0.215, 0.1771]]
/** (item 1440) the lowest of him from his feet's middle, leant `lean` either way and squashed `q` (his waddle's: shorter and wider as he comes
 * down on each step, 1 to 0.96) */
const footLow = (lean: number, q: number) => Math.min(...FOOT.map(([d, y]) => y * q * Math.cos(lean) - d * (2 - q) * Math.sin(Math.abs(lean))))
/** (item 1440) where the landing begins: the last nosing */
const LANDING = STAIR.entry - STAIR.nosing + (STAIR.steps - 1) * STAIR.run
/** (item 1440) the line those make of it from behind him to before him, squashed `q` and leant back `back`: each so far out before his feet's
 * middle, so high over it */
function footLeant(back: number, q: number) {
  const front = FOOT.map(([d, y]) => [d * (2 - q), y * q]), c = Math.cos(back), s = Math.sin(back)
  return [...front.slice(1).reverse().map(([d, y]) => [-d, y]), ...front].map(([d, y]) => [d * c - y * s, y * c + d * s] as [number, number])
}
/** (item 1440) the lowest he can stand at depth `z` on a bottom like that, none of it in a tread: each point of it over what's under it, and the
 * line between them over each nosing's edge (an edge can come up between two points clear of the treads) */
function restOn(line: [number, number][], z: number) {
  let r = Math.max(...line.map(([d, y]) => floorUnder(z + d) - y))
  for (let k = 1; k <= STAIR.steps; k++) {
    const e = STAIR.entry - STAIR.nosing + (k - 1) * STAIR.run - z
    for (let i = 1; i < line.length; i++) {
      const [a, ya] = line[i - 1], [b, yb] = line[i]
      if ((a - e) * (b - e) <= 0 && a !== b) r = Math.max(r, k * STAIR.rise - (ya + (yb - ya) * (e - a) / (b - a)))
    }
  }
  return r
}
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
    and('樓梯上走中間', (w) => { expect(w.way[1].x).toBe(0) })
    and('樓梯頂轉角的那一點往開口那邊偏一點：從開口出來、沿著平台走到那裡要轉下樓時，最寬的人身體前面（0.44）碰不到右邊的牆（第 1391 項：在正中間轉，員工伸進右牆 0.03）', (w) => {
      const turn = w.way[2]
      expect(turn.x).toBeLessThanOrEqual(0)
      expect(turn.x + STAIR_REACH).toBeLessThan(HALF_W - 0.02)
    })
    and('上樓時往那一點偏過去，到開口的近端之前，最寬的人左手都還在左牆裡面', (w) => {
      const a = w.way[1], b = w.way[2], o = stairOpen()
      const x = a.x + ((b.x - a.x) * (o.from - a.z)) / (b.z - a.z)
      expect(x - BODY_HALF).toBeGreaterThan(-HALF_W)
    })
    and('門後那一點偏一邊（老闆的路從門口偏左 0.065 進來），就從那裡直直往樓梯頂的中間走，樓梯口不急轉（抱著被子一轉，被子角掃進牆，第 1364 項）', () => {
      const way = stairUp({ x: -0.065, z: 0.254 }, HALF_W), a = way[0], b = way[1]
      expect(b.z).toBeGreaterThan(STAIR.entry + (STAIR.steps - 1) * STAIR.run)
      expect(Math.abs(Math.atan2(b.x - a.x, b.z - a.z))).toBeLessThan(0.03)
    })
    and('最後一段在樓梯頂往左，從開口沒有紙門的那一段穿過去，走到左邊的牆後面', (w) => {
      const a = w.way[w.way.length - 2], b = w.way[w.way.length - 1]
      expect(a.y).toBeCloseTo(stairTop(), 9)
      expect(b.y).toBeCloseTo(stairTop(), 9)
      expect(b.x).toBeLessThan(-HALF_W)
      expect(b.z).toBeCloseTo(stairTurnZ(), 9)
    })
    and('開口沒拉紙門的那一段比最寬的人（手垂在兩側）還寬，穿過去兩側都不碰到紙門與門柱（第 1391 項：以前那一段比人窄，穿過紙門與門柱 0.15）', () => {
      const o = stairOpen()
      expect(stairTurnZ() - BODY_HALF).toBeGreaterThan(o.from + 0.03)
      expect(stairTurnZ() + BODY_HALF).toBeLessThan(o.to - 0.03)
    })
    and('走到轉角時，身體前面（最前 0.44）碰不到平台盡頭的牆', () => { expect(stairTurnZ() + STAIR_REACH).toBeLessThan(stairDepth() - 0.02) })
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

  scenario('圓底的人一階一階跳上去、跳下來（第 1391 項）：身體底下的每一點都不陷進踏板，不比靠著的那一階的邊高出一跳以上', ({ then, and }) => {
    const WHO: ['owner' | 'crew', StairGait, number][] = [['owner', STAIR_GAIT.owner, 0.09], ['crew', STAIR_GAIT.crew, 0.075]]
    then('門前到樓梯頂，老闆與員工，上樓（身體前面）、下樓（身體後面）量到的底，每一點都不在踏板裡', () => {
      for (const [who, gait] of WHO) for (let z = -0.6; z <= stairTurnZ(); z += 0.002) for (const dir of [1, -1] as const) {
        expect(hopY(z, gait), `${who} ${z.toFixed(3)} ${dir}`).toBeGreaterThanOrEqual(restY(BOTTOM[who], z, dir) - 0.002)
      }
    })
    and('也不低於他中間底下的那一階；靠著的那一階的邊以上，最多高出一跳的一截（跳到一半，老闆 0.09、員工 0.075）', () => {
      for (const [who, gait, most] of WHO) for (let z = -0.6; z <= stairTurnZ(); z += 0.002) {
        const y = hopY(z, gait), rest = Math.max(floorUnder(z), restY(BOTTOM[who], z, 1), restY(BOTTOM[who], z, -1))
        expect(y).toBeGreaterThanOrEqual(floorUnder(z) - 1e-9)
        expect(y - rest, `${who} ${z.toFixed(3)}`).toBeLessThanOrEqual(most)
      }
    })
    and('一路往上，不會往下掉，也不會一下跳上兩階（連續）', () => {
      for (const [, gait] of WHO) {
        let was = hopY(-0.6, gait)
        for (let z = -0.598; z <= stairDepth(); z += 0.002) {
          const y = hopY(z, gait)
          expect(y).toBeGreaterThanOrEqual(was - 1e-9)
          expect(y - was).toBeLessThan(STAIR.rise * 0.2)
          was = y
        }
      }
    })
    and('門前在地板上，平台上在平台上', () => {
      for (const [, gait] of WHO) {
        expect(hopY(-0.6, gait)).toBe(0)
        expect(hopY(stairTurnZ(), gait)).toBeCloseTo(stairTop(), 9)
      }
    })
    and('第 1366 項的跳法（每階最後四成才跳上去）：身體前面陷進上一階 0.17 以上', () => {
      let most = 0
      for (let z = 0; z <= stairTurnZ(); z += 0.002) most = Math.max(most, restY(BOTTOM.owner, z, 1) - hopY(z, { hop: 0.4, lead: 0 }))
      expect(most).toBeGreaterThan(0.17)
    })
  })

  scenario('走上樓梯的一路，頭都碰不到天花板', ({ then }) => {
    then('從門後到樓梯頂，比他高一截的頭頂都在天花板下面（一路平均的高度，和一階一階跳上去的高度都是）', () => {
      for (let z = FROM.z; z <= stairTurnZ(); z += 0.005) {
        expect(climbY(z) + HEAD).toBeLessThan(ceilingOver(z))
        expect(hopY(z) + HEAD).toBeLessThan(ceilingOver(z))
        expect(hopY(z, STAIR_GAIT.crew) + HEAD).toBeLessThan(ceilingOver(z))
        expect(hopY(z, STAIR_GAIT.load) + HEAD).toBeLessThan(ceilingOver(z))
      }
    })
  })

  scenario('抱著被子上樓（第 1364 項）：身體往後仰、被子沿著樓梯翹起，被子一路都在踏板上面，不用抬到頭上', ({ then, and }) => {
    then('門前到平台，每一點被子的底、前端、後端都在它底下那一階的上面（一階一階跳上去的高度）', () => {
      for (let z = -0.8; z <= stairDepth() - 1; z += 0.002) {
        const yf = hopY(z, STAIR_GAIT.load)
        for (const [d, y] of futonOutline(carryTilt(z, FUTON.near, FUTON.len))) expect(yf + y).toBeGreaterThan(floorUnder(z + d) + 0.02)
      }
    })
    and('被子頂端不高過他的頭頂，也碰不到天花板', () => {
      for (let z = -0.8; z <= stairDepth() - 1; z += 0.01) {
        const pts = futonOutline(carryTilt(z, FUTON.near, FUTON.len))
        expect(Math.max(...pts.map((p) => p[1]))).toBeLessThan(HEAD)
        for (const [d, y] of pts) expect(hopY(z, STAIR_GAIT.load) + y).toBeLessThan(ceilingOver(z + d))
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

  scenario('仰著、傾著走到門口與樓梯口（第 1440 項）：圓底的最低點在地板上，不壓進去、也不浮起來；走路的起伏到門口慢慢收掉', ({ given, then, and }) => {
    given('抱著被子走進門時仰的角度（照被子底下的樓梯，門前就開始）', (w) => {
      w.lean = (z: number) => -STAIR_LOAD.lean * carryTilt(z, FUTON.near, FUTON.len)
      w.stands = (z: number) => hopY(z, STAIR_GAIT.load) + heelLift(w.lean(z), z, STAIR_GAIT.load)
    })
    then('從門前到跳上第一階，圓底的每一點都不在地板裡，起跳前離地板也不到 0.004（0.8 公分）', (w) => {
      for (let z = -0.6; z <= 0.36; z += 0.002) for (const q of [1, 0.98, 0.96]) {
        const low = w.stands(z) + footLow(w.lean(z), q)
        expect(low, `${z.toFixed(3)} ${q}`).toBeGreaterThan(-0.0005)
        if (hopY(z, STAIR_GAIT.load) === 0) expect(low, `${z.toFixed(3)} ${q}`).toBeLessThan(0.004)
      }
    })
    and('第 1366 項繞著腳的正中央仰（不墊高）：後緣壓進地板 0.017 以上', (w) => { expect(footLow(w.lean(0.2), 0.96)).toBeLessThan(-0.017) })
    and('墊著的高度接著第一跳，一路只升不降，不會在樓梯口掉下去', (w) => {
      for (let z = -0.6; z <= 0.6; z += 0.002) {
        const up = w.stands(z + 0.002) - w.stands(z)
        expect(up, z.toFixed(3)).toBeGreaterThanOrEqual(-1e-9)
        expect(up, z.toFixed(3)).toBeLessThan(0.006)
      }
    })
    and('跳上樓梯以後不墊：後緣在那一階的邊外面，下面是前一階', (w) => {
      for (let z = 0.33; z <= LANDING; z += 0.005) expect(heelLift(w.lean(z), z, STAIR_GAIT.load)).toBe(0)
    })
    and('趕時間跑出門，往前傾 0.26：門後的平地上，圓底的前緣也不在地板裡（不墊就壓進 0.009 以上）', () => {
      for (let z = 0; z <= 0.36; z += 0.002) for (const q of [1, 0.98, 0.96]) expect(hopY(z) + heelLift(0.26, z) + footLow(0.26, q), `${z.toFixed(3)} ${q}`).toBeGreaterThan(-0.0005)
      expect(footLow(0.26, 0.96)).toBeLessThan(-0.009)
    })
    and('樓梯頂的平台也是平地，跑下來往前傾 0.26：一路到平台邊，圓底都不在平台裡，也不浮起來；走到平台邊剛好收完', () => {
      for (let z = LANDING; z <= stairDepth(); z += 0.002) for (const q of [1, 0.98, 0.96]) {
        // (leant forward facing down the stair: the way one leant back facing up it is)
        const over = hopY(z) + heelLift(0.26, z) - restOn(footLeant(0.26, q), z)
        expect(over, `${z.toFixed(3)} ${q}`).toBeGreaterThan(-0.001)
        if (z > LANDING + 0.14) expect(over, `${z.toFixed(3)} ${q}`).toBeLessThan(0.004)
      }
      expect(heelLift(0.26, LANDING)).toBe(0)
      expect(heelLift(0.26, LANDING + 0.1)).toBeGreaterThan(0.01)
    })
    and('走路的起伏：離門 0.3 以外全在（不走樓梯時也是），到門口剛好收完，門後沒有；跑的時候一格（0.03）最多收一成', () => {
      for (const z of [-Infinity, -2, -0.3]) expect(bounceLeft(z)).toBe(1)
      for (const z of [0, 0.1, 2]) expect(bounceLeft(z)).toBeCloseTo(0, 9)
      for (let z = -0.5; z <= 0.2; z += 0.002) expect(Math.abs(bounceLeft(z + 0.03) - bounceLeft(z))).toBeLessThan(0.101)
    })
    and('房間裡往前傾著走、跑，樓梯這邊不墊：店裡跑步的墊高是第 1441 項的（bossGait 的 footLift）', () => { for (const z of [-Infinity, -2, -0.3]) expect(heelLift(0.26, z)).toBe(0) })
  })

  scenario('抱著被子仰著上樓（第 1440 項）：一階一階把自己抬上去，圓底貼著踏板，不陷進去、也不懸空', ({ given, then, and }) => {
    given('仰的角度，與圓底的每一點都不在踏板裡時他最低能站多高', (w) => {
      w.lean = (z: number) => -STAIR_LOAD.lean * carryTilt(z, FUTON.near, FUTON.len)
      w.rest = (z: number) => Math.max(...[1, 0.96].map((q) => restOn(footLeant(-w.lean(z), q), z)))
      w.over = (z: number, gait: StairGait) => hopY(z, gait) + heelLift(w.lean(z), z, gait) - w.rest(z)
      w.onTreads = (gait: StairGait) => { const o: number[] = []; for (let z = 0.6; z <= 2.9; z += 0.004) o.push(w.over(z, gait)); return o }
    })
    then('門前到平台，圓底的每一點都不在地板、踏板裡', (w) => {
      for (let z = -0.6; z <= stairTurnZ(); z += 0.004) expect(w.over(z, STAIR_GAIT.load), z.toFixed(3)).toBeGreaterThan(-0.002)
    })
    and('踏板上：三成的路踩著踏板，平均離踏板不到 0.02（4 公分），抬到一半時最多 0.065', (w) => {
      const o: number[] = w.onTreads(STAIR_GAIT.load)
      expect(o.filter((v) => v < 0.01).length / o.length).toBeGreaterThan(0.3)
      expect(o.reduce((a, b) => a + b) / o.length).toBeLessThan(0.02)
      expect(Math.max(...o)).toBeLessThan(0.065)
    })
    and('照站直的跳法（第 1391 項）仰著上去會懸空：從沒踩到踏板，平均離 0.08（16 公分）以上', (w) => {
      const o: number[] = w.onTreads(STAIR_GAIT.owner)
      expect(Math.min(...o)).toBeGreaterThan(0.01)
      expect(o.reduce((a, b) => a + b) / o.length).toBeGreaterThan(0.08)
    })
    and('一路往上，不會往下掉，門前在地板上、平台上在平台上', () => {
      for (let z = -0.6; z <= stairDepth(); z += 0.002) expect(hopY(z + 0.002, STAIR_GAIT.load)).toBeGreaterThanOrEqual(hopY(z, STAIR_GAIT.load) - 1e-9)
      expect(hopY(-0.6, STAIR_GAIT.load)).toBe(0)
      expect(hopY(stairTurnZ(), STAIR_GAIT.load)).toBeCloseTo(stairTop(), 9)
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
