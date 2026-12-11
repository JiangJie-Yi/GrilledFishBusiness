import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { FOLD_BOW, FOLD_IN, bowLift, bowOver, foldBow, foldBowStep, layBowStep, unlayBowStep, type Ahead } from '@/game/staff/futonBow'
import { STRAIGHT_S, straightBow } from '@/game/staff/layFromHead'
import { footLift } from '@/game/staff/bossGait'
import { RISE_S, liftPose } from '@/game/staff/bossStamina'

// (item 1455, the owner's 「不准穿模」) bowed over his futon as he folds it of a morning and lays it out of a night, he went round the middle of
// his round foot: its front 5.6 to 5.9 cm into the floor folding it (89 of 122 frames), 6.4 to 6.8 laying it out (77 of 156)
/** his figure's scale in the shop: his own frame's units in the world's metres (tests/e2e/_gait1441.mjs outside git) */
const SIZE = 1.68
/** a unit of his frame in the world's centimetres; 1 mm in it */
const CM = SIZE * 100, MM = 0.1 / CM
/** his round foot underneath, his own frame, upright, as measured: the points that stand out of it, so far out from its middle and so high, all
 * round alike (boss-gait's) */
const FOOT: [number, number][] = [[0, 0], [0.08, 0.0099], [0.155, 0.0372], [0.21, 0.0868], [0.2546, 0.2108], [0.2879, 0.1314]]
/** the lowest of his foot over his feet's height, bowed `a` forward, rocked `rock` to a side, squashed `q` (his own units) */
function footLow(a: number, rock: number, q: number) {
  const c = Math.cos(a) * Math.cos(rock), s = Math.sqrt(1 - c * c)
  return Math.min(...FOOT.map(([d, y]) => y * q * c - d * (2 - q) * s))
}
/** his side's outline as he stands at his futon, a little of it (Boss's LAY_FRONT): [height, how far ahead of his feet], the world's metres */
const FRONT = [[0.1, 0.33], [0.3, 0.42], [0.5, 0.44], [0.7, 0.41], [0.9, 0.34], [1.1, 0.39], [1.26, 0.55], [1.5, 0.43], [1.78, 0.23]] as const
const GAP = 0.035, MOST = 0.6
/** the futon before him, its foot 0.72 m ahead of his feet (futon-bow's): folded in three at its foot, the quilt folded on it; or spread out */
const folded: Ahead[] = [{ near: 0.72, far: 0.72 + 0.834, top: 0.289 }, { near: 0.72, far: 0.72 + 0.493, top: 0.534 }]
const spread: Ahead[] = [{ near: 0.72, far: 0.72 + 2.5, top: 0.14 }, { near: 0.72, far: 0.72 + 0.493, top: 0.384 }]
/** how much higher than his feet he stands bowed `a`, the world's metres */
const lift = (a: number) => bowLift(a, SIZE)
/** whether any of him is within GAP of what's before him, bowed `a`, up on his round foot (`up`) or not */
const touches = (a: number, ahead: Ahead[], up = true) => FRONT.some(([y, z]) => {
  const h = y * Math.cos(a) - z * Math.sin(a) + (up ? lift(a) : 0), on = y * Math.sin(a) + z * Math.cos(a)
  return ahead.some((b) => on > b.near - GAP && on < b.far + GAP && h < b.top + GAP)
})
/** his height (cm) through `secs` of a beat at `fps`, bowed bowAt(k) `k` through it: the most it changes in a frame */
function mostAFrame(bowAt: (k: number) => number, secs: number, fps: number) {
  const n = Math.round(secs * fps)
  let was = lift(bowAt(0)), most = 0
  for (let i = 1; i <= n; i++) { const h = lift(bowAt(i / n)); most = Math.max(most, Math.abs(h - was)); was = h }
  return most * 100
}
/** the most his height changes in a frame walking along (tests/e2e/_gait1441.mjs, MODE=bed: 0.94 cm), at 60 frames a second */
const WALK_FRAME = 1

feature('老闆折被子、鋪被子彎腰時，圓底踩在地板上（第 1455 項）', () => {
  scenario('以前繞著腳的正中央彎：圓底的前緣壓進地板', ({ then }) => {
    then('折被子彎 0.45 壓進 5.5 公分以上，鋪被子彎 0.49 壓進 6.5 公分以上', () => {
      expect(footLow(FOLD_BOW, 0, 1) * CM).toBeLessThan(-5.5)
      expect(footLow(0.49, 0, 1) * CM).toBeLessThan(-6.5)
    })
  })

  scenario('彎腰的每一個角度，墊高到圓底剛好踩在地板上', ({ then, and }) => {
    then('從站直到彎到最深（0.6），呼吸的起伏、身體輕晃都算進去，圓底沒有一點壓進地板 1 公釐', () => {
      for (let a = 0; a <= MOST + 1e-9; a += 0.005) for (const rock of [-0.025, 0, 0.025]) for (const q of [0.988, 1, 1.012]) {
        expect(footLift(a, rock, 2 - q, q) + footLow(a, rock, q), `${a.toFixed(3)} ${rock} ${q}`).toBeGreaterThan(-MM / 10)
      }
    })
    and('也不浮起來：最低的那一點離地板不到 1 公釐', () => {
      for (let a = 0; a <= MOST + 1e-9; a += 0.005) for (const rock of [-0.025, 0, 0.025]) for (const q of [0.988, 1, 1.012]) {
        expect(footLift(a, rock, 2 - q, q) + footLow(a, rock, q), `${a.toFixed(3)} ${rock} ${q}`).toBeLessThan(MM)
      }
    })
    and('折被子彎 0.45 墊高約 5.7 公分，彎 0.55 約 8.3 公分；彎不到 0.12 是圓底中間平的那塊，不墊', () => {
      expect(lift(FOLD_BOW) * 100).toBeCloseTo(5.7, 1)
      expect(lift(0.55) * 100).toBeCloseTo(8.3, 1)
      for (const a of [0, 0.05, 0.1, 0.12]) expect(lift(a)).toBe(0)
    })
  })

  scenario('墊高算進去，彎多少照樣照被子那疊算', ({ given, when, then, and, but }) => {
    given('被子還折著疊在腳那頭，前緣在他腳前 0.72 公尺', (w) => { w.ahead = folded })
    when('照墊高後的身體算他能彎多深', (w) => { w.a = bowOver(FRONT, w.ahead, GAP, MOST, 0.01, lift); w.flat = bowOver(FRONT, w.ahead, GAP, MOST) })
    then('不比不墊時淺', (w) => { expect(w.a).toBeGreaterThanOrEqual(w.flat) })
    and('從站直到彎到底，每一個角度身體（墊高後）都離被子至少 3.5 公分', (w) => {
      for (let a = 0; a <= w.a; a += 0.005) expect(touches(a, w.ahead), a.toFixed(3)).toBe(false)
    })
    but('再彎深一點就會碰到', (w) => { expect(touches(w.a + 0.02, w.ahead)).toBe(true) })
  })

  scenario('墊被攤開了：人整個墊高，肚子越過掛被前緣上方，彎得比不墊時深，但不超過上限', ({ given, when, then, and }) => {
    given('墊被攤到頭那頭，掛被還折在腳那頭', (w) => { w.ahead = spread })
    when('照墊高後的身體算他能彎多深', (w) => { w.a = bowOver(FRONT, w.ahead, GAP, MOST, 0.01, lift) })
    then('比不墊時深', (w) => { expect(w.a).toBeGreaterThan(bowOver(FRONT, w.ahead, GAP, MOST)) })
    and('不超過上限 0.6', (w) => { expect(w.a).toBeLessThanOrEqual(MOST + 1e-9) })
    and('每一個角度身體（墊高後）都離被子至少 3.5 公分', (w) => {
      for (let a = 0; a <= w.a; a += 0.005) expect(touches(a, w.ahead), a.toFixed(3)).toBe(false)
    })
    and('墊高不讓站得太近的人彎腰：被子腳在他腳前 0.28 公尺，一點都不彎', () => {
      expect(bowOver(FRONT, [{ near: 0.28, far: 0.28 + 0.834, top: 0.289 }, { near: 0.28, far: 0.28 + 0.493, top: 0.534 }], GAP, MOST, 0.01, lift)).toBe(0)
    })
  })

  scenario('開始彎、直起身的那幾格，人的高度慢慢變，不一格跳起或掉下', ({ then, and }) => {
    then('早上折被子：0.3 秒彎下去，每一格高度變化不超過平常走路的一格（1 公分），每秒 30 格時不超過 2 公分', () => {
      expect(FOLD_IN).toBeGreaterThanOrEqual(0.3)
      expect(foldBow(0)).toBe(0)
      expect(foldBow(1)).toBeCloseTo(FOLD_BOW, 12)
      expect(mostAFrame(foldBow, RISE_S.fold, 60)).toBeLessThanOrEqual(WALK_FRAME)
      expect(mostAFrame(foldBow, RISE_S.fold, 30)).toBeLessThanOrEqual(WALK_FRAME * 2)
    })
    and('以前 0.15 秒就彎下去：墊了高以後，最快一格要動 1.3 公分以上', () => {
      const old = (k: number) => FOLD_BOW * ((u) => u * u * (3 - 2 * u))(Math.min(1, k / 0.15))
      expect(mostAFrame(old, RISE_S.fold, 60)).toBeGreaterThan(1.3)
    })
    and('抱起被子：從折被子的彎度接著，一邊把被子抬起來一邊直起身，每一格不超過 1 公分', () => {
      const bow = (k: number) => FOLD_BOW * liftPose(k).bend
      expect(bow(0)).toBeCloseTo(foldBow(1), 12)
      expect(bow(1)).toBe(0)
      expect(mostAFrame(bow, RISE_S.lift, 60)).toBeLessThanOrEqual(WALK_FRAME)
      expect(mostAFrame(bow, RISE_S.lift, 30)).toBeLessThanOrEqual(WALK_FRAME * 2)
    })
    and('晚上鋪被子：轉向被子頭那端後慢慢彎下去，彎到最深（0.6）的那一路每一格不超過 1 公分', () => {
      for (const fps of [60, 30]) {
        let bow = 0, was = 0, most = 0
        for (let i = 0; i < fps * 3; i++) { bow = layBowStep(bow, MOST, 1 / fps); const h = lift(bow); most = Math.max(most, Math.abs(h - was)); was = h }
        expect(bow).toBeGreaterThan(MOST - 0.01)
        expect(most * 100, `${fps}`).toBeLessThanOrEqual(WALK_FRAME * (60 / fps))
      }
    })
    and('踏上被子前直起來（第 1475 項：從被子頭那端走上去，放枕頭那拍拿掉了）：慢慢直起，走上去時已經站直，從最深（0.6）直起來每一格也不超過 1 公分', () => {
      expect(straightBow(0)).toBe(1)
      expect(straightBow(STRAIGHT_S)).toBe(0)
      expect(mostAFrame((k) => MOST * straightBow(k * STRAIGHT_S), STRAIGHT_S, 60)).toBeLessThanOrEqual(WALK_FRAME)
      expect(mostAFrame((k) => MOST * straightBow(k * STRAIGHT_S), STRAIGHT_S, 30)).toBeLessThanOrEqual(WALK_FRAME * 2)
    })
  })

  scenario('鋪被子鋪到一半被叫起來，直接折被子：從原本彎的地方接過去，不先一格站直再彎下去', ({ given, when, then, and }) => {
    given('他正彎著 0.55 鋪被子（被子攤開了）', (w) => { w.bow = 0.55 })
    when('直接開始折被子，每秒 60 格', (w) => {
      w.bows = []
      let bow = w.bow
      for (let i = 1; i <= 60; i++) { bow = foldBowStep(bow, i / 60 / RISE_S.fold, 1 / 60); w.bows.push(bow) }
    })
    then('第一格還彎著，沒有站直（以前一格從 0.55 變 0，人掉下 8 公分）', (w) => { expect(w.bows[0]).toBeGreaterThan(0.5) })
    and('慢慢直到折被子的彎度，之後就停在那裡', (w) => {
      expect(w.bows[w.bows.length - 1]).toBeCloseTo(FOLD_BOW, 9)
      for (let i = 1; i < w.bows.length; i++) expect(w.bows[i]).toBeLessThanOrEqual(w.bows[i - 1] + 1e-12)
    })
    and('每一格高度變化不超過 1 公分', (w) => {
      let was = lift(w.bow)
      for (const b of w.bows) { expect(Math.abs(lift(b) - was) * 100).toBeLessThanOrEqual(WALK_FRAME); was = lift(b) }
    })
    and('彎得比折被子淺時（剛轉過來）：停在原本的彎度，等折被子的彎度追上再一起彎下去，不先直起來', () => {
      let bow = 0.2
      const bows: number[] = []
      for (let i = 1; i <= 60; i++) { bow = foldBowStep(bow, i / 60 / RISE_S.fold, 1 / 60); bows.push(bow) }
      for (let i = 1; i < bows.length; i++) expect(bows[i]).toBeGreaterThanOrEqual(bows[i - 1] - 1e-12)
      expect(bows[0]).toBeCloseTo(0.2, 9)
      expect(bows[bows.length - 1]).toBeCloseTo(FOLD_BOW, 9)
    })
    and('平常從站直開始折被子，跟 foldBow 一樣', () => {
      let bow = 0
      for (let i = 1; i <= 60; i++) { const k = i / 60 / RISE_S.fold; bow = foldBowStep(bow, k, 1 / 60); expect(bow).toBeCloseTo(foldBow(k), 12) }
    })
  })

  scenario('鋪被子鋪到一半被叫起來（第 1475 項：在被子頭那端捲回去再抱起來）：從原本彎的地方慢慢到抱被子的彎度，不一格跳過去', ({ given, when, then, and }) => {
    given('他正彎著 0.57 鋪被子（鋪到一半，被子前面讓他彎到 0.6）', (w) => { w.bow = 0.57 })
    when('捲回去，每秒 60 格', (w) => {
      w.bows = []
      let bow = w.bow
      for (let i = 1; i <= 60; i++) { bow = unlayBowStep(bow, MOST, 1 / 60); w.bows.push(bow) }
    })
    then('第一格還彎著（直接用抱被子的彎度當上限時，一格從 0.57 變 0.45，腳底掉 3 公分）', (w) => { expect(w.bows[0]).toBeGreaterThan(0.54) })
    and('慢慢直到抱被子的彎度、停在那裡，每一格高度變化不超過 1 公分', (w) => {
      expect(w.bows[w.bows.length - 1]).toBeCloseTo(FOLD_BOW, 9)
      let was = lift(w.bow)
      for (const b of w.bows) { expect(Math.abs(lift(b) - was) * 100).toBeLessThanOrEqual(WALK_FRAME); was = lift(b) }
    })
    and('彎得比抱被子淺時（剛轉過來就被叫）：慢慢彎下去到抱被子的彎度，每一格不超過 1 公分', () => {
      let bow = 0.05, was = lift(bow)
      for (let i = 1; i <= 60; i++) { bow = unlayBowStep(bow, MOST, 1 / 60); expect(Math.abs(lift(bow) - was) * 100).toBeLessThanOrEqual(WALK_FRAME); was = lift(bow) }
      expect(bow).toBeGreaterThan(FOLD_BOW - 0.01)
    })
    and('被子前面只讓他彎到比較淺：馬上不再超過，也不彎過頭', () => {
      let bow = 0.57
      for (let i = 1; i <= 60; i++) { bow = unlayBowStep(bow, 0.3, 1 / 60); expect(bow).toBeLessThanOrEqual(0.3 + 1e-12) }
      expect(bow).toBeCloseTo(0.3, 9)
    })
  })
})
