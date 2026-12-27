import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { HALF_UP, HAND_UP, eatBeat, newEatBeat } from '@/game/guests/eatBeat'
import { LAST_K, PICK_K, TEETH_K, beginPiece, newMeal, serve, stepMeal, type Meal } from '@/game/guests/meal'

const DT = 1 / 60
/** through a whole portion, a frame at a time: the hand's beats, frame by frame */
const whole = (m: Meal, secs = 14) => {
  const out: { of: Meal['of']; k: number; held: boolean; up: number; down: number; open: number; look: number; gape: boolean }[] = []
  for (let s = 0; s < secs; s += DT) {
    stepMeal(m, DT, { ready: true, wait: false, hurry: false })
    const b = eatBeat(m, newEatBeat())
    out.push({ of: m.of, k: m.k, held: m.held, up: b.up, down: b.down, open: b.open, look: b.look, gape: b.gape })
  }
  return out
}

feature('吃一口的手勢跟著那一口走（第 1947 項）', () => {
  scenario('筷子合上時在食物上，牙齒合上時在嘴邊，中間不會停在半路', ({ given, when, then, and }) => {
    const m = newMeal()
    let run: ReturnType<typeof whole> = []
    given('一份四塊的雞肉串，放在盤子上', () => beginPiece(m, 'a', 4, 0))
    when('一口一口吃完', () => { run = whole(m) })
    then('筷子合上那一刻，手在食物的位置，筷子已經合攏', () => {
      const at = run.filter((x) => x.of && Math.abs(x.k - PICK_K) < 0.01)
      expect(at.length).toBeGreaterThan(3)
      for (const x of at) { expect(x.down).toBe(1); expect(x.up).toBeLessThan(0.05); expect(x.open).toBeLessThan(0.05) }
    })
    and('牙齒合上那一刻，手在嘴邊', () => {
      for (const k of [TEETH_K, LAST_K]) { const at = run.filter((x) => x.of && Math.abs(x.k - k) < 0.006); expect(at.length).toBeGreaterThan(3); for (const x of at) expect(x.up).toBeGreaterThan(0.97) }
    })
    and('嘴巴只在食物快到的時候張開，咬下去就合上', () => {
      expect(run.some((x) => x.gape)).toBe(true)
      for (const x of run) if (x.gape) expect(x.up).toBeGreaterThan(0.85)
    })
  })

  scenario('手的動作連續，沒有一格跳到別的地方', ({ then, and }) => {
    /** the furthest anything goes from one frame to the next, `up` and the way out both */
    const leap = (m: Meal) => { const r = whole(m, 20); let worst = 0; for (let i = 1; i < r.length; i++) worst = Math.max(worst, Math.abs(r[i].up - r[i - 1].up), Math.abs(r[i].look - r[i - 1].look), r[i].up > 0.98 ? 0 : Math.abs(r[i].down - r[i - 1].down)); return worst }
    then('兩塊、三塊、四塊、五塊、七塊的都一樣', () => { for (const n of [1, 2, 3, 4, 5, 7]) { const m = newMeal(); beginPiece(m, 'a', n, 0); m.rice = 1; expect(leap(m), `${n}`).toBeLessThan(0.11) } })
    and('手拿的飯糰、旁邊有飯有小菜的也一樣', () => {
      const m = newMeal(); beginPiece(m, 'a', 1, 0, true); expect(leap(m)).toBeLessThan(0.11)
      const n = newMeal(); serve(n, 1, 1, ['Tamagoyaki']); expect(leap(n)).toBeLessThan(0.11)
    })
  })

  scenario('大塊的咬一半，剩下的半塊夾在盤子上方，不放回去也不貼在嘴上', ({ given, when, then, and }) => {
    const m = newMeal()
    let run: ReturnType<typeof whole> = []
    given('一份三塊的扇貝', () => beginPiece(m, 'a', 3, 0))
    when('吃第一塊', () => { run = whole(m, 4.2) })
    then('第一口之後，手停在盤子和嘴之間', () => { const i = run.findIndex((x) => x.held); expect(i).toBeGreaterThan(60); expect(run[i].up).toBeCloseTo(HALF_UP, 2) })
    and('第二口從那裡直接送到嘴邊，不再伸到盤子上', () => { for (const x of run) if (x.held && x.of) expect(x.down).toBe(0) })
  })

  scenario('飯糰拿在手上，嚼的時候捧在胸前', ({ given, when, then }) => {
    const m = newMeal()
    given('咬了一口的飯糰', () => { beginPiece(m, 'a', 1, 0, true); for (let s = 0; s < 1.99 || m.of; s += DT) stepMeal(m, DT, { ready: true, wait: false, hurry: false }) })
    when('兩口之間', () => expect(m.held).toBe(true))
    then('手在胸前，不在盤子上', () => expect(eatBeat(m, newEatBeat()).up).toBeCloseTo(HAND_UP, 5))
  })
})
