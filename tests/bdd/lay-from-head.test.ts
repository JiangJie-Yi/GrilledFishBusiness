import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BREATH_UP, LIE_BARE, LIE_FROM, LIE_TILT, LIE_UP, STOP_S, STRAIGHT_S, WALK_RAMP, edgeUp, lieLift, lieTiltOf, straightBow, walkAlong } from '@/game/staff/layFromHead'
import { soleUp } from '@/game/staff/doorSteps'
import { LAY_S, layBeat } from '@/game/staff/bossStamina'
import { FUTON } from '@/shops/grill/bar'
import { QUILT_RISE, quiltRiseBy } from '@/game/staff/sleepQuilt'

// (item 1475, the owner's 「不准穿模」 after item 1378's) stepping onto his futon from its foot, over the quilt folded there, his hips went 16 cm
// through it; turned to its foot and sat down there, his legs and hips 15.7 cm into it. Laid out from its head now, he walks on from there
/** a frame at 60 a second (s) */
const DT = 1 / 60
/** the bar's units in the room's centimetres (the grill's scale, 2) */
const CM = 200
// (measured (outside git): the lowest of him over the mattress's and the pillow's tops, the room's floor round them, cm, with none of
// lieLift: sitting down `legs` of the way, on the spot (his round bottom swung down into it); lying back `back` of the way, short of flat by
// LIE_TILT (his hips' round, at the end his head on the pillow), tests/e2e/_lay1475.mjs's LIESWEEP (the game stopped as he sits down, his
// beat's time stepped by 0.01 s); asleep, lain back and up by LIE_UP, at his breath's `br`, tests/e2e/_lie1475.mjs)
const SITTING: [number, number][] = [[0.05, 0.7], [0.1, 0], [0.15, -0.6], [0.2, -0.9], [0.25, -1.5], [0.3, -2.4], [0.35, -3], [0.4, -3.4],
  [0.45, -3.6], [0.5, -4.2], [0.55, -4.8], [0.6, -5.2], [0.65, -5.3], [0.7, -5.2], [0.75, -4.8], [0.8, -4.2], [0.85, -3.3], [0.9, -2.2],
  [0.95, -0.9], [1, 0.7]]
const LYING: [number, number][] = [[0, 0.7], [0.2, 0.8], [0.4, 0.8], [0.45, 0.3], [0.5, -0.8], [0.55, -1.7], [0.6, -2.6], [0.65, -3.5], [0.7, -4.2],
  [0.75, -5], [0.8, -5.6], [0.85, -6.2], [0.9, -6.7], [0.95, -7], [1, -7.3]]
/** asleep, his head's lowest over the pillow (cm) at his breath's `br` (the worst of him), lain up by LIE_UP */
const BREATHING: [number, number][] = [[-0.02, 2.6], [0, 1.1], [0.02, -1.2]]
// (measured, tests/e2e/_lay1475.mjs's STIRSWEEP: the quilt as it lay over him (none of quiltRiseBy), his breath at STIR_BR; shaken asleep,
// `k` of the way through his stir (Boss's stirUp: lifted sin(πk) of the way), the nearest of his chin and of his chest under the quilt's top,
// cm (his chin past its end: null))
const STIRRING: [number, number | null, number][] = [[0, 5.8, 6.5], [0.05, 4.9, 6.4], [0.1, 3.2, 6.5], [0.125, 1.9, 6.3], [0.15, 0.7, 6.1],
  [0.175, null, 5.9], [0.25, null, 5.4], [0.3, null, 3.4], [0.35, null, 1.5], [0.375, null, 5], [0.5, null, 4.9], [0.625, null, 1.4],
  [0.65, null, 2.3], [0.7, null, 4.3], [0.8, null, 5.8], [0.825, 0.5, 6], [0.85, 1.4, 6.2], [0.9, 3.7, 6.5], [1, 5.9, 6.5]]
// (item 1616) as LYING, bare-headed in his nightwear (item 1568: his tenugui off), short of flat by LIE_BARE's tilt: the least of him (his
// body over the futon, the hair at the back of his head over the pillow), cm, with none of lieLift (tests/e2e/_head1616c.mjs's LIE sweep:
// the game stopped as he lies back, his beat's time stepped by 0.02 s)
const LYING_BARE: [number, number][] = [[0, 0.7], [0.204, 0.7], [0.394, 0.7], [0.445, 0.2], [0.497, -0.8], [0.549, -1.8], [0.6, -2.7],
  [0.65, -3.5], [0.699, -4.2], [0.746, -4.8], [0.791, -5.3], [0.833, -5.7], [0.871, -6], [0.905, -6.2], [0.935, -6.4], [0.959, -6.5],
  [0.979, -6.6], [0.999, -6.7], [1, -6.9]]
/** his breath (Boss's br) STIRRING was measured at; how much nearer the quilt's top his chin and his chest come for each of br (cm: 2.9 and
 * 3.4 for 0.02, tests/e2e/_lie1475.mjs); how much of QUILT_RISE's `up` there is over his chin (its end) and over his chest */
const STIR_BR = -0.0118, CHIN_BY_BR = 145, CHEST_BY_BR = 170, AT_CHIN = 1, AT_CHEST = 0.9

feature('老闆晚上從被子頭那端鋪被、走上去坐下（第 1475 項）', () => {
  scenario('走上去：起步慢慢加速、中間照走路的速度、到坐的地方慢慢停下', ({ given, then, and }) => {
    given('走上去花 1.8 秒（踏上被子那拍扣掉直起身、走到了站一下）', (w) => { w.T = LAY_S.step - STRAIGHT_S - STOP_S })
    then('走之前在原地、走完正好到', (w) => {
      expect(walkAlong(-0.1, w.T)).toBe(0)
      expect(walkAlong(0, w.T)).toBe(0)
      expect(walkAlong(w.T, w.T)).toBe(1)
      expect(walkAlong(w.T + 0.5, w.T)).toBe(1)
    })
    and('一路往前，不會倒退', (w) => {
      let was = 0
      for (let t = 0; t <= w.T + 1e-9; t += DT) { const g = walkAlong(t, w.T); expect(g).toBeGreaterThanOrEqual(was - 1e-12); was = g }
    })
    and('起步和停下的那一格幾乎不動，中間每格一樣快', (w) => {
      const v = (t: number) => (walkAlong(t + DT, w.T) - walkAlong(t, w.T)) / DT
      expect(v(0)).toBeLessThan(0.05)
      expect(v(w.T - DT)).toBeLessThan(0.05)
      const mid = 1 / (w.T - WALK_RAMP)
      expect(v(w.T / 2)).toBeCloseTo(mid, 6)
      for (let t = 0; t < w.T; t += DT) expect(v(t)).toBeLessThanOrEqual(mid + 1e-9)
    })
  })

  scenario('走到坐的地方先站一下才坐下：走路的前傾收掉了，坐下那一格不會一下子站直、從圓腳的前緣掉下來', ({ then, and }) => {
    then('走完到坐下之間站 0.3 秒以上', () => {
      expect(STOP_S).toBeGreaterThanOrEqual(0.3)
      expect(walkAlong(LAY_S.step - STRAIGHT_S - STOP_S, LAY_S.step - STRAIGHT_S - STOP_S)).toBe(1)
    })
    and('走路的前傾 0.09（Boss.tsx 每秒收 8 倍，每秒 60 格、30 格）站完剩不到 0.01（直接坐下時一格站直 0.09、掉 3.8 公分）', () => {
      for (const fps of [60, 30]) {
        let lean = 0.09
        for (let t = 0; t < STOP_S - 1e-9; t += 1 / fps) lean -= lean * Math.min(1, 8 / fps)
        expect(lean, `${fps}`).toBeLessThan(0.01)
      }
    })
  })

  scenario('走到被子頭的邊上：圓底碰到墊被的邊才往上，上去以後站在墊被上', ({ then, and }) => {
    then('離邊很遠還在地上', () => { expect(edgeUp(0.5, FUTON.top)).toBe(0) })
    and('在墊被上就是墊被的高度', () => {
      expect(edgeUp(0, FUTON.top)).toBe(FUTON.top)
      expect(edgeUp(-0.3, FUTON.top)).toBe(FUTON.top)
    })
    and('越走近邊越高，一路沒有往下', () => {
      let was = 0
      for (let gap = 0.4; gap >= -0.05; gap -= 0.002) { const y = edgeUp(gap, FUTON.top); expect(y).toBeGreaterThanOrEqual(was - 1e-12); was = y }
    })
    and('每走到一處，他圓底正在墊被邊上的那一點都不低於墊被', () => {
      for (let gap = 0; gap <= 0.4; gap += 0.002) expect(edgeUp(gap, FUTON.top) + soleUp(gap)).toBeGreaterThanOrEqual(FUTON.top - 1e-12)
    })
  })

  scenario('先在原地直起身，站直了才開始走', ({ then, and }) => {
    then('一開始還彎著，STRAIGHT_S 秒後站直', () => {
      expect(straightBow(0)).toBe(1)
      expect(straightBow(STRAIGHT_S)).toBe(0)
      expect(straightBow(STRAIGHT_S + 1)).toBe(0)
    })
    and('站直之前一步都還沒走', () => { expect(walkAlong(STRAIGHT_S - STRAIGHT_S, LAY_S.step - STRAIGHT_S)).toBe(0) })
  })

  scenario('坐下、往後躺到頭靠上枕頭，他一點都不陷進墊被和枕頭，也不浮起來', ({ then, and }) => {
    then('坐下的每一刻，他最低的地方都在墊被上面', () => { for (const [legs, cm] of SITTING) expect(cm + lieLift(legs, 0) * CM).toBeGreaterThan(0.3) })
    and('往後躺的每一刻也是，躺好時頭靠在枕頭上', () => { for (const [back, cm] of LYING) expect(cm + lieLift(1, back) * CM).toBeGreaterThan(0.3) })
    and('躺好時離墊被和枕頭不到 2 公分（沒有浮在上面）', () => { expect(LYING.at(-1)![1] + lieLift(1, 1) * CM).toBeLessThan(2) })
    and('站著、坐直的時候不抬', () => {
      expect(lieLift(0, 0)).toBe(0)
      expect(lieLift(1, LIE_FROM)).toBeCloseTo(0, 12)
    })
  })

  scenario('睡著呼吸時，身體脹起來頭也不會壓進枕頭', ({ then }) => {
    then('吸飽、吐完，頭都在枕頭上面', () => { for (const [br, cm] of BREATHING) expect(cm + BREATH_UP * br * CM).toBeGreaterThan(0.3) })
  })

  scenario('睡著呼吸、被搖得抬起頭肩，被子中間跟著起伏，下巴和胸口都在被子底下', ({ then, and }) => {
    then('躺著不動時被子照原本的樣子', () => { expect(quiltRiseBy({ breath: 0, stir: 0 })).toBe(1) })
    and('吸氣、被搖得抬起來時鼓起來，吐氣時落下', () => {
      expect(quiltRiseBy({ breath: 0.02, stir: 0 })).toBeGreaterThan(1)
      expect(quiltRiseBy({ breath: -0.02, stir: 0 })).toBeLessThan(1)
      expect(quiltRiseBy({ breath: 0, stir: 1 })).toBeGreaterThan(quiltRiseBy({ breath: 0, stir: 0.5 }))
    })
    and('吸飽、吐完，被搖的每一刻，下巴和胸口離被子頂都還有距離', () => {
      for (const br of [-0.02, 0, 0.02]) for (const [k, chin, chest] of STIRRING) {
        const more = (quiltRiseBy({ breath: br, stir: Math.sin(Math.PI * k) }) - 1) * QUILT_RISE.up * CM
        if (chin !== null) expect(chin - CHIN_BY_BR * (br - STIR_BR) + more * AT_CHIN).toBeGreaterThan(0.3)
        expect(chest - CHEST_BY_BR * (br - STIR_BR) + more * AT_CHEST).toBeGreaterThan(0.3)
      }
    })
  })

  scenario('穿睡衣、沒綁頭巾時躺平一點、低一點，後腦勺的頭髮靠在枕頭上（第 1616 項，店主「老闆的頭有點浮空」）', ({ then, and }) => {
    then('綁著頭巾（沒換睡衣就睡）照第 1475 項的角度與高度', () => {
      expect(lieTiltOf(false)).toBe(LIE_TILT)
      for (const legs of [0, 0.5, 1]) for (const back of [0, 0.4, 0.7, 1]) expect(lieLift(legs, back, false)).toBe(lieLift(legs, back))
      expect(lieLift(1, 1)).toBeCloseTo(LIE_UP, 12)
    })
    and('沒綁頭巾躺得比較平、抬得比較低', () => {
      expect(lieTiltOf(true)).toBe(LIE_BARE.tilt)
      expect(LIE_BARE.tilt).toBeGreaterThan(0)
      expect(LIE_BARE.tilt).toBeLessThan(LIE_TILT)
      expect(lieLift(1, 1, true)).toBeLessThan(lieLift(1, 1, false))
    })
    and('坐下的那段兩種一樣（只差躺下去的那段）', () => {
      for (const legs of [0, 0.25, 0.5, 0.75, 1]) for (const back of [0, LIE_FROM]) expect(lieLift(legs, back, true)).toBeCloseTo(lieLift(legs, back, false), 12)
    })
    and('往後躺的每一刻，身體在墊被上、頭在枕頭上', () => { for (const [back, cm] of LYING_BARE) expect(cm + lieLift(1, back, true) * CM, `back ${back}`).toBeGreaterThan(0.3) })
    and('躺好時頭離枕頭不到 2 公分（不浮起來；以前頭髮離枕頭 13.1 公分）', () => { expect(LYING_BARE.at(-1)![1] + lieLift(1, 1, true) * CM).toBeLessThan(2) })
  })

  scenario('鋪好被子接著走上去（沒有放枕頭那拍）', ({ then }) => {
    then('攤完墊被就是走上去', () => {
      expect(layBeat(LAY_S.unroll - 0.01).phase).toBe('unroll')
      expect(layBeat(LAY_S.unroll + 0.01).phase).toBe('step')
    })
  })
})
