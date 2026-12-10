import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { COOKED_FROM, HOT_FROM, fishMood, type FishMood } from '@/game/system/loadingFish'
import { CREEP_SPAN, loadingPct, loadingStep } from '@/game/system/loadingCreep'

// (item 1453, the owner's 「跑到中間時候魚會流汗，覺得很熱」: the fish over the fire on the loading screen)
feature('載入畫面的魚', () => {
  scenario('剛開頁、還沒算進度時是生的，不熱', ({ then, and }) => {
    then('0% 是生的', () => { expect(fishMood(0)).toBe('raw') })
    and('還算不出進度也一樣', () => { expect(fishMood(NaN)).toBe('raw') })
    and('30% 還不熱', () => { expect(fishMood(0.3)).toBe('raw') })
  })
  scenario('跑到中間就覺得熱、一直流汗，到快烤熟為止', ({ then, and }) => {
    then('一半時在流汗', () => { expect(fishMood(0.5)).toBe('hot') })
    and('71%（店主截圖那一刻）也在流汗', () => { expect(fishMood(0.71)).toBe('hot') })
    and('84% 還在流汗', () => { expect(fishMood(0.84)).toBe('hot') })
  })
  scenario('快跑完時烤熟了，不再流汗', ({ then, and }) => {
    then('85% 熟了', () => { expect(fishMood(0.85)).toBe('cooked') })
    and('99% 也是', () => { expect(fishMood(0.99)).toBe('cooked') })
  })
  scenario('讀模型時整頁會停住幾秒，停住之前就要開始流汗', ({ given, when, then }) => {
    // (the shop's first files in: the estimate at 45%, the bar going on by itself from there, game/system/loadingCreep)
    let shown = 0.45
    given('第一批檔案到齊，進度在 45%', () => { expect(fishMood(shown)).toBe('raw') })
    when('進度自己往前走了 0.6 秒', () => { for (let t = 0; t < 0.6; t += 0.05) shown = loadingStep(shown, 0.45, 0.05) })
    then('已經在流汗（停住前最多只走到 47～51%）', () => {
      expect(fishMood(loadingPct(shown) / 100)).toBe('hot')
      expect(HOT_FROM).toBeLessThan(0.45 + CREEP_SPAN * 0.55)
    })
  })
  scenario('只會往前：生、熱、熟，不倒回去', ({ then }) => {
    then('照順序各出現一次', () => {
      const seen: FishMood[] = []
      for (let p = 0; p <= 99; p++) { const m = fishMood(p / 100); if (seen.at(-1) !== m) seen.push(m) }
      expect(seen).toEqual(['raw', 'hot', 'cooked'])
      expect(HOT_FROM).toBeLessThan(COOKED_FROM)
    })
  })
})
