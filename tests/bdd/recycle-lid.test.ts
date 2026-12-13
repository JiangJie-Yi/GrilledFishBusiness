import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CART_LID, CART_LIFT, CART_PUSH, lidLetGo, type LidSwing } from '@/game/service/lidSwing'

/** a bin's lid let go from `s`, a frame every `dt`, for at most `secs`: when it lies still (as the bins stop moving it: no turn left, shut or
 * on its stop), how many knocks it made, and the furthest toward shut it came after it first hit its stop */
function letGo(s: LidSwing, secs: number, dt: number) {
  let knocks = 0, hit = false, backTo = -Infinity
  for (let t = 0; t < secs; t += dt) {
    const k = lidLetGo(s, dt, CART_LID)
    if (k) knocks++
    if (k?.on === 'stop') hit = true
    if (hit) backTo = Math.max(backTo, s.a)
    if (s.v === 0 && (s.a === 0 || s.a === -CART_LID.stop)) return { still: t, knocks, a: s.a, backTo }
  }
  return { still: -1, knocks, a: s.a, backTo }
}
/** a frame every 1/60 s, every 1/30 s, and the longest step the bins take (0.05 s: a slow frame) */
const STEPS = [1 / 60, 1 / 30, 0.05]

feature('門外資源回收桶的蓋子（第 1631 項）', () => {
  scenario('推過直立放手的蓋子落在桶口上，不管畫面多慢都會停下來', ({ given, when, then, and }) => {
    given('蓋子推到放手的地方，往蓋上的方向翻', (w) => { w.from = (): LidSwing => ({ a: -CART_LID.pushed, v: CART_PUSH.v, hit: false }) })
    when('放手以後最多看 3 秒', (w) => { w.runs = STEPS.map((dt) => letGo(w.from(), 3, dt)) })
    then('每一格多長都在 1 秒內蓋好、不再動（一格 0.05 秒時原本 10 秒內在桶口上敲 188 次、停不下來）', (w) => {
      for (const r of w.runs) { expect(r.still).toBeGreaterThanOrEqual(0); expect(r.still).toBeLessThan(1); expect(r.a).toBe(0) }
    })
    and('只彈幾下', (w) => { for (const r of w.runs) expect(r.knocks).toBeLessThanOrEqual(5) })
  })
  scenario('掀開放手的蓋子翻過去靠在止點上，不會退回直立的另一邊自己蓋上', ({ given, when, then, and }) => {
    given('蓋子掀到放手的地方，還在往上翻', (w) => { w.from = (): LidSwing => ({ a: -CART_LID.lifted, v: -CART_LIFT.v, hit: false }) })
    when('放手以後最多看 3 秒', (w) => { w.runs = STEPS.map((dt) => letGo(w.from(), 3, dt)) })
    then('每一格多長都停在止點上', (w) => { for (const r of w.runs) { expect(r.still).toBeGreaterThanOrEqual(0); expect(r.a).toBeCloseTo(-CART_LID.stop, 6) } })
    and('撞到止點以後彈回的地方都還在直立的後面', (w) => { for (const r of w.runs) expect(r.backTo).toBeLessThan(-Math.PI / 2) })
  })
})
