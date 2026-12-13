import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DRUM_LID, DRUM_LIFT, DRUM_PUSH, lidLetGo, reboundOf, type LidSwing } from '@/game/service/lidSwing'

/** the lid let go from `s` for `secs`, a frame every `dt`: where it ends, how fast it's turning then, and the furthest toward shut it came
 * after it first hit its stop (radians up from shut, the other way: -π/2 upright) */
function letGo(s: LidSwing, secs: number, dt: number) {
  let hitAt = -1, backTo = -Infinity
  for (let t = 0; t < secs; t += dt) {
    const k = lidLetGo(s, dt, DRUM_LID)
    if (k?.on === 'stop' && hitAt < 0) hitAt = t
    if (hitAt >= 0) backTo = Math.max(backTo, s.a)
  }
  return { a: s.a, v: s.v, hitAt, backTo }
}
/** a frame every 1/60 s, every 1/30 s, and the longest step the drum takes (0.05 s: a slow frame) */
const STEPS = [1 / 60, 1 / 30, 0.05]

feature('門外廚餘回收桶的蓋子（第 1553 項）', () => {
  scenario('倉儲掀開蓋子放手，蓋子自己翻過去靠在止點上，倒廚餘的時候一直開著', ({ given, when, then, and }) => {
    given('蓋子掀到放手的地方，還在往上翻', (w) => { w.from = (): LidSwing => ({ a: -DRUM_LID.lifted, v: -DRUM_LIFT.v, hit: false }) })
    when('放手以後過了 4 秒（倒廚餘整段 4.45 秒，掀蓋到放下蓋子之間約 3 秒）', (w) => { w.runs = STEPS.map((dt) => letGo(w.from(), 4, dt)) })
    then('不管每一格多長，蓋子都停在止點上、不再動', (w) => {
      for (const r of w.runs) { expect(r.a).toBeCloseTo(-DRUM_LID.stop, 6); expect(r.v).toBe(0) }
    })
    and('撞到止點以後只彈回一點點，從沒退回直立的另一邊（退過去就會自己倒下來蓋上）', (w) => {
      for (const r of w.runs) { expect(r.hitAt).toBeGreaterThanOrEqual(0); expect(r.backTo).toBeLessThan(-Math.PI / 2) }
    })
  })
  scenario('止點只比直立多 3 度，彈回來的速度有上限', ({ given, then }) => {
    given('蓋子的止點與重量', () => {})
    then('彈回來的最快速度，連一半的力氣都推不回直立', () => {
      const over = Math.sqrt(2 * DRUM_LID.fall * (1 - Math.sin(DRUM_LID.stop)))
      expect(reboundOf(DRUM_LID)).toBeLessThanOrEqual(0.5 * over + 1e-9)
      expect(DRUM_LID.stop - Math.PI / 2).toBeLessThan(0.06)
    })
  })
  scenario('倉儲把蓋子推過直立放手，蓋子自己落下蓋好', ({ given, when, then }) => {
    given('蓋子推到放手的地方，往蓋上的方向翻', (w) => { w.from = (): LidSwing => ({ a: -DRUM_LID.pushed, v: DRUM_PUSH.v, hit: false }) })
    when('放手以後過了 3 秒', (w) => { w.runs = STEPS.map((dt) => letGo(w.from(), 3, dt)) })
    then('不管每一格多長，蓋子都落在桶口上、不再彈（一格 0.05 秒時原本會一直彈一根頭髮的高度）', (w) => { for (const r of w.runs) { expect(r.a).toBe(0); expect(r.v).toBe(0) } })
  })
})
