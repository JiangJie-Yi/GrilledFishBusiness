import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { notchStepY } from '@/game/staff/notchStep'
import { soleUp } from '@/game/staff/doorSteps'
import { BOSS_AISLE, BOSS_SCALE, NOTCH_STEP } from '@/shops/grill/roasting/kitchen'
import { GRILL_SCALE } from '@/shops/grill/bar'

// (item 1404: home from wherever he'd been put down he leapt the last 0.38 in a frame; home from the till he walked in on the floor and was up on
// the wooden step at once; out to the till, to his futon and to a cat he went down off it 0.2 before its edge. The step's the one under his place
// at the fire, its measures his own frame's: BOSS_AISLE)
const step = BOSS_AISLE.step, unit = BOSS_SCALE / GRILL_SCALE
/** how far he's walked out of his notch (his frame), every 1 mm */
const out = (f: (d: number) => void) => { for (let d = 0; d <= 1; d += 0.001) f(d) }
/** as high as he's drawn on his way: his way's floor, or the step if that's higher */
const high = (d: number, side = 0) => Math.max(0, notchStepY(step, d, side, unit))

feature('老闆進出火爐前的木踏板，一步一步上下，不會一格跳上去，也不會陷進踏板（第 1404 項）', () => {
  scenario('站在自己的位置，就站在踏板上', ({ then, and }) => {
    then('他的高度就是踏板面', () => { expect(high(0)).toBeCloseTo(step.h, 6); expect(step.h * BOSS_SCALE).toBeCloseTo(NOTCH_STEP.h, 6) })
    and('走到踏板邊緣以前都不往下', () => out((d) => { if (d <= step.to) expect(high(d), `走出 ${d.toFixed(3)}`).toBeCloseTo(step.h, 6) }))
  })

  scenario('走出去、走回來都順順地上下', ({ when, then, and, but }) => {
    when('他從位置往外走，每次只走一小步（0.001）', (w) => { w.ys = [] as number[]; out((d) => (w.ys as number[]).push(high(d))) })
    then('一路只往下，不會忽高忽低', (w) => { const y = w.ys as number[]; y.forEach((v, i) => i && expect(v).toBeLessThanOrEqual(y[i - 1] + 1e-9)) })
    and('沒有哪一小步落下超過踏板的百分之二（以前是最後一格一次上去整個踏板）', (w) => {
      const y = w.ys as number[]
      y.forEach((v, i) => i && expect(y[i - 1] - v).toBeLessThan(step.h * 0.02))
    })
    but('到走道上已經踩在地板上', () => { const [x, z] = BOSS_AISLE.mouth; expect(high(Math.hypot(x, z))).toBe(0) })
  })

  scenario('圓圓的底不會陷進踏板', ({ then, and }) => {
    /** how far his bottom's over the step where it's nearest, his middle `d` out and `side` across */
    const clear = (d: number, side: number) => {
      const gap = Math.hypot(Math.max(0, d - step.to), Math.max(0, Math.abs(side) - step.half)) * unit
      return high(d, side) * unit + soleUp(gap) - step.h * unit
    }
    then('直直走出去，底離踏板的邊不小於零', () => out((d) => expect(clear(d, 0), `走出 ${d.toFixed(3)}`).toBeGreaterThan(-1e-9)))
    and('走到踏板外就斜斜轉向走道（去收銀台），經過踏板的角也一樣', () => {
      for (let k = 0; k <= 1; k += 0.01) expect(clear(0.36 + 0.3 * k, 0.9 * k)).toBeGreaterThan(-1e-9)
    })
  })

  scenario('離踏板遠的地方，踏板的高度不影響他', ({ then }) => {
    then('在店裡（地板比廚房低）也不會被墊高', () => { expect(notchStepY(step, 3, 2, unit)).toBeLessThan(-1); expect(notchStepY(step, 0.69, 1.1, unit)).toBeLessThan(0) })
  })
})
