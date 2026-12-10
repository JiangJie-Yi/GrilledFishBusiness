import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { bobOf, footLift, gaitStep, newGait, rockOf, squashOf, type Gait } from '@/game/staff/bossGait'
import { STAIR_GAIT, bounceLeft, heelLift, hopY } from '@/game/staff/stairWay'
import { DRIVE } from '@/game/staff/bossDrive'

// (item 1441: he dropped, or jumped up, as much as his waddle had him up in a frame as he stopped and set off; and leant into his run, the front
// of his round foot went into the floor each time he came down)
/** a unit of his frame, in the world's centimetres (his figure's scale in the shop, measured: tests/e2e/_gait1441.mjs outside git) */
const CM = 168
/** his paces (his frame's units a second; Boss's WALK_SPEED, its RUN_SPEED and that hurrying on his way; by the keys) */
const PACE = { walk: 0.9, back: DRIVE.back, keys: DRIVE.walk, hurry: 1.92, run: 2.4 }
const FRAME = 1 / 60
/** `n` frames of him going at `speed`, `each` called after each */
function go(g: Gait, speed: number, n: number, each?: () => void, dt = FRAME) {
  for (let i = 0; i < n; i++) { gaitStep(g, speed * dt, speed, dt); each?.() }
}
/** the most his bob changes in a frame over `n` frames at `speed`, from as he is now */
function mostInAFrame(g: Gait, speed: number, n: number, dt = FRAME) {
  let was = bobOf(g), most = 0
  go(g, speed, n, () => { most = Math.max(most, Math.abs(bobOf(g) - was)); was = bobOf(g) }, dt)
  return most
}
/** well into his stride at `speed`, as many frames on as `k` */
const striding = (speed: number, k = 0, dt = FRAME) => { const g = newGait(); go(g, speed, Math.ceil(2 / dt) + k, undefined, dt); return g }
/** the most his bob changes in a frame as he goes along at `speed` */
const ordinary = (speed: number, dt = FRAME) => mostInAFrame(striding(speed, 0, dt), speed, Math.ceil(3 / dt), dt)
/**
 * His round foot underneath, his own frame, upright, as measured (tests/e2e/_gait1441.mjs outside git): the points that stand out of it, so far out
 * from its middle and so high, all round alike
 */
const FOOT: [number, number][] = [[0, 0], [0.08, 0.0099], [0.155, 0.0372], [0.21, 0.0868], [0.2546, 0.2108], [0.2879, 0.1314]]
/** the lowest of him over his feet's height, leant `lean` forward, rocked `rock` to a side, squashed `q` */
function footLow(lean: number, rock: number, q: number) {
  const c = Math.cos(lean) * Math.cos(rock), s = Math.sqrt(1 - c * c)
  return Math.min(...FOOT.map(([d, y]) => y * q * c - d * (2 - q) * s))
}
/** 1 mm in the world */
const MM = 0.1 / CM

feature('老闆走路、跑步的起伏慢慢收放，往前傾的圓底踩在地板上（第 1441 項）', () => {
  scenario('停下：起伏、左右搖、落地壓扁都從剛才的樣子慢慢收掉，人不會一格掉下來', ({ given, then, and }) => {
    given('每一種走法，在一步的每一個位置停下', (w) => {
      w.stops = Object.values(PACE).flatMap((speed) => Array.from({ length: 60 }, (_, k) => ({ speed, g: striding(speed, k) })))
    })
    then('以前那一格直接變 0：走路最多掉 5.9 公分，跑步 9.2 公分', (w) => {
      const high = (speed: number) => Math.max(...w.stops.filter((s: { speed: number }) => s.speed === speed).map((s: { g: Gait }) => bobOf(s.g))) * CM
      expect(high(PACE.walk)).toBeGreaterThan(5.8)
      expect(high(PACE.run)).toBeGreaterThan(9.1)
    })
    and('停下後每一格的高度變化，不超過他平常走路（或剛才那種走法）的一格', (w) => {
      for (const { speed, g } of w.stops) {
        const most = Math.max(ordinary(PACE.walk), ordinary(speed))
        expect(mostInAFrame({ ...g }, 0, 60), `${speed} ${g.ph}`).toBeLessThanOrEqual(most)
      }
    })
    and('左右搖與落地壓扁也沒有跳：一格最多收掉那時候的七分之一', (w) => {
      for (const { g } of w.stops) {
        const n: Gait = { ...g }
        go(n, 0, 1)
        expect(Math.abs(rockOf(n) - rockOf(g))).toBeLessThanOrEqual(Math.abs(rockOf(g)) / 7)
        expect(Math.abs(squashOf(n) - squashOf(g))).toBeLessThanOrEqual(squashOf(g) / 7)
      }
    })
    and('0.6 秒後站定：起伏剩不到 1 公釐', (w) => {
      for (const { g } of w.stops) { const n: Gait = { ...g }; go(n, 0, 36); expect(bobOf(n)).toBeLessThan(MM) }
    })
  })

  scenario('起步：起伏慢慢放出來，不會一格跳起來', ({ given, then, and }) => {
    given('上一次停在一步的任何一個位置，站定了', (w) => {
      w.stood = Array.from({ length: 40 }, (_, k) => { const g = striding(PACE.walk, k); go(g, 0, 240); return g })
      for (const g of w.stood) expect(bobOf(g)).toBeLessThan(1e-9)
    })
    then('用每一種走法起步，頭一秒每一格的高度變化都不超過平常的一格', (w) => {
      for (const speed of Object.values(PACE)) {
        const most = Math.max(ordinary(PACE.walk), ordinary(speed))
        for (const g of w.stood) expect(mostInAFrame({ ...g }, speed, 60), `${speed} ${g.ph}`).toBeLessThanOrEqual(most * 1.01)
      }
    })
    and('半秒後已經放出九成八以上', (w) => { for (const g of w.stood) { const n: Gait = { ...g }; go(n, PACE.walk, 30); expect(n.walk).toBeGreaterThan(0.98) } })
    and('走著、跑著一步多高、一步多長都照舊', () => {
      for (const [speed, up, steps] of [[PACE.walk, 0.035, 3.4], [PACE.back, 0.035, 3.4], [PACE.keys, 0.055, 2.6], [PACE.run, 0.055, 2.6]]) {
        const g = striding(speed), from = g.ph
        let high = 0
        go(g, speed, 600, () => { high = Math.max(high, bobOf(g)) }, 1 / 240)
        expect(high).toBeCloseTo(up, 4)
        expect((g.ph - from) / Math.PI).toBeCloseTo(speed * (600 / 240) * steps, 6)
      }
    })
  })

  scenario('走變跑、跑變走、畫面慢、遊戲暫停：步子接著原來的位置走', ({ then, and }) => {
    then('走變跑、跑變走的那一格，步子往前的量跟平常一樣（以前用走過的總距離乘上另一個倍率，一換就跳到步子的別處）', () => {
      for (const [a, b] of [[PACE.walk, PACE.hurry], [PACE.hurry, PACE.walk], [PACE.back, PACE.keys], [PACE.keys, PACE.back]]) for (let k = 0; k < 40; k++) {
        const g = striding(a, k), from = g.ph
        go(g, b, 1)
        expect(g.ph - from).toBeGreaterThan(0)
        expect(g.ph - from).toBeLessThanOrEqual(b * FRAME * 3.4 * Math.PI + 1e-9)
      }
    })
    and('起伏也不跳：換過去的一秒裡，每一格不超過兩種走法裡較大一格的 1.1 倍', () => {
      for (const [a, b] of [[PACE.walk, PACE.hurry], [PACE.hurry, PACE.walk], [PACE.back, PACE.keys], [PACE.keys, PACE.back]]) {
        const most = Math.max(ordinary(a), ordinary(b), ordinary(PACE.walk)) * 1.1
        for (let k = 0; k < 40; k++) expect(mostInAFrame(striding(a, k), b, 60), `${a} ${b} ${k}`).toBeLessThanOrEqual(most)
      }
    })
    and('每秒只有 30 格、15 格時也一樣，停下的那一格不超過平常的一格', () => {
      for (const dt of [1 / 30, 1 / 15]) for (const speed of [PACE.walk, PACE.run]) {
        const most = Math.max(ordinary(PACE.walk, dt), ordinary(speed, dt))
        for (let k = 0; k < 30; k++) expect(mostInAFrame(striding(speed, k, dt), 0, 30, dt), `${dt} ${speed} ${k}`).toBeLessThanOrEqual(most)
      }
    })
    and('遊戲暫停（一格的時間是 0）：停在原來的高度，不會掉下來', () => {
      const g = striding(PACE.keys, 7), was = { ...g }
      gaitStep(g, 0, 0, 0)
      expect(g).toEqual(was)
    })
    and('讓路走得很慢時，起伏跟著變小（每秒 0.6 公尺以下，跟員工一樣）', () => {
      const g = striding(0.18)
      expect(g.walk).toBeCloseTo(0.5, 2)
    })
  })

  scenario('往前傾著跑：落地那幾格墊高到圓底的前緣剛好踩在地板上', ({ given, then, and }) => {
    given('跑步往前傾 0.26，落地壓扁 0.96', (w) => { w.up = (bob: number, lean: number, rock: number, q: number) => Math.max(bob, footLift(lean, rock, 2 - q, q)) })
    then('以前繞著腳的正中央傾：落地時圓底的前緣壓進地板 1.5 公分以上', () => { expect(footLow(0.26, 0, 0.96) * CM).toBeLessThan(-1.5) })
    and('跑的每一格，從起步傾進去到停下傾回來，圓底都不壓進地板；落地時也不浮起來 1 公釐', (w) => {
      for (const speed of [PACE.keys, PACE.hurry, PACE.run]) {
        const g = newGait()
        let lean = 0, landed = 9
        const frame = (v: number) => {
          gaitStep(g, v * FRAME, v, FRAME)
          lean += ((v ? 0.26 : 0) - lean) * Math.min(1, FRAME * 8)
          const q = 1 - squashOf(g), low = w.up(bobOf(g), lean, rockOf(g), q) + footLow(lean, rockOf(g), q)
          expect(low, `${speed} ${lean}`).toBeGreaterThan(-MM / 10)
          landed = Math.min(landed, low)
        }
        for (let i = 0; i < 300; i++) frame(speed)
        expect(landed).toBeLessThan(MM)
        for (let i = 0; i < 60; i++) frame(0)
      }
    })
    and('起伏已經比要墊的高，就不墊：高度就是起伏', (w) => {
      const lift = footLift(0.26, 0, 1.04, 0.96)
      expect(w.up(lift * 1.01, 0.26, 0, 0.96)).toBe(lift * 1.01)
      expect(w.up(0.055, 0.26, 0.13, 1)).toBe(0.055)
    })
    and('站直、平常走路傾 0.09、抱著被子或端著盤子走：不墊，跟以前一樣貼著地板', () => {
      for (const lean of [0, 0.03, 0.04, 0.09, 0.1]) for (const q of [1.012, 1, 0.96]) expect(footLift(lean, 0, 2 - q, q), `${lean} ${q}`).toBe(0)
    })
    and('往後仰不在這裡墊：抱著被子上樓仰著，是第 1440 項的 heelLift', () => { for (const lean of [-0.07, -0.1, -0.35]) expect(footLift(lean, 0.05, 1, 1)).toBe(0) })
    and('越傾墊越多，沒有忽高忽低', () => {
      let was = 0
      for (let lean = 0; lean <= 0.4; lean += 0.002) { const l = footLift(lean, 0, 1, 1); expect(l).toBeGreaterThanOrEqual(was); expect(l - was).toBeLessThan(0.0006); was = l }
    })
  })

  scenario('急著換好衣服從員工門跑出來：門口那 0.3 兩種墊高接在一起', ({ given, then, and }) => {
    given('門的單位換成他的（門放大 2 倍，他放大 1.68 倍）', (w) => {
      const k = 200 / CM
      w.up = (z: number, bob: number, q: number) => Math.max(bob, footLift(0.26, 0, 2 - q, q)) * bounceLeft(z) + (hopY(z, STAIR_GAIT.owner) + heelLift(0.26, z)) * k
    })
    then('從門前 0.6 到門板，圓底都不壓進地板', (w) => {
      for (let z = -0.6; z <= 0; z += 0.005) for (const q of [1, 0.98, 0.96]) expect(w.up(z, 0, q) + footLow(0.26, 0, q), `${z.toFixed(3)} ${q}`).toBeGreaterThan(-MM)
    })
    and('落地時也不會兩個加在一起墊太高：離地不到 5 公釐', (w) => {
      for (let z = -0.6; z <= 0; z += 0.005) for (const q of [1, 0.98, 0.96]) expect(w.up(z, 0, q) + footLow(0.26, 0, q), `${z.toFixed(3)} ${q}`).toBeLessThan(5 * MM)
    })
  })
})
