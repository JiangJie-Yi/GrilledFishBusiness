import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { WAKE_S, WAKE_SIT, WAKE_STRETCH, gather, quiltBack, sitUp, stretchUp, wakeBeat, wakeFace, wakeTotal } from '@/game/staff/bossWake'

/** the most a value moves in one frame at 60 a second over a beat `s` seconds long */
const mostAFrame = (f: (k: number) => number, s: number) => {
  let most = 0, was = f(0)
  for (let i = 1; i <= Math.ceil(s * 60); i++) { const v = f(Math.min(1, i / (s * 60))); most = Math.max(most, Math.abs(v - was)); was = v }
  return most
}

feature('老闆早上醒來的樣子（第 1568 項）', () => {
  scenario('醒來先慢慢睜開眼睛，眨一下再睜開', ({ then, and }) => {
    const faces: string[] = []
    then('躺著不動，眼睛從閉著到半睜、再閉一下、半睜、睜開（還睏）', () => {
      for (let i = 0; i <= 100; i++) { const f = wakeFace('open', i / 100); if (faces[faces.length - 1] !== f) faces.push(f) }
      expect(faces).toEqual(['blink', 'half', 'blink', 'half', 'tired'])
    })
    and('睜眼的時候還躺著（先睜眼才動）', () => { expect(wakeBeat(WAKE_S.open * 0.9, false).phase).toBe('open') })
  })

  scenario('先把棉被掀到腿上，吸一口氣，再撐著坐起來', ({ then, and }) => {
    then('棉被掀到腿上之前，身體還沒起來', () => {
      for (let k = 0; k <= WAKE_SIT.quilt; k += 0.01) expect(sitUp(k)).toBe(0)
      expect(quiltBack(WAKE_SIT.quilt)).toBeCloseTo(1, 9)
    })
    and('起來前先吸一口氣（預備動作），起來時放掉', () => {
      expect(gather(WAKE_SIT.gather)).toBeCloseTo(1, 9)
      expect(sitUp(WAKE_SIT.gather)).toBe(0)
      expect(gather(1)).toBe(0)
    })
    and('坐起來一路往上，不跳格（每格不超過 6%）', () => {
      expect(mostAFrame(sitUp, WAKE_S.sit)).toBeLessThan(0.06)
      expect(mostAFrame(quiltBack, WAKE_S.sit)).toBeLessThan(0.06)
    })
    and('稍微超過坐好的位置再回來（不超過 8%），最後剛好坐好', () => {
      let top = 0
      for (let i = 0; i <= 400; i++) top = Math.max(top, sitUp(i / 400))
      expect(top).toBeGreaterThan(1)
      expect(top).toBeLessThanOrEqual(1 + WAKE_SIT.over + 1e-9)
      expect(sitUp(1)).toBeCloseTo(1, 9)
    })
  })

  scenario('坐好後伸個懶腰、打哈欠，手再放下來', ({ then, and }) => {
    then('手從身體兩側舉過頭頂，再放下來', () => {
      expect(stretchUp(0)).toBe(0)
      expect(stretchUp((WAKE_STRETCH.up[1] + WAKE_STRETCH.down[0]) / 2)).toBeCloseTo(1, 9)
      expect(stretchUp(1)).toBe(0)
      expect(mostAFrame(stretchUp, WAKE_S.stretch)).toBeLessThan(0.06)
    })
    and('手舉著的時候打哈欠', () => {
      const k = (WAKE_STRETCH.yawn[0] + WAKE_STRETCH.yawn[1]) / 2
      expect(wakeFace('stretch', k)).toBe('talkWide')
      expect(stretchUp(k)).toBeGreaterThan(0.5)
    })
  })

  scenario('有人叫他、店要開了：醒得快一點，不伸懶腰', ({ then, and }) => {
    then('比平常快', () => { expect(wakeTotal(true)).toBeLessThan(wakeTotal(false) / 2) })
    and('不會停下來伸懶腰', () => {
      for (let t = 0; t < wakeTotal(true); t += 0.05) expect(wakeBeat(t, true).phase).not.toBe('stretch')
      expect(wakeBeat(wakeTotal(true) + 0.01, true).phase).toBe('done')
    })
  })

  scenario('整個醒來不拖太久（5 秒內），再照原本的方式站起來', ({ then }) => {
    then('睜眼、坐起來、伸懶腰加起來不超過 5 秒', () => {
      expect(wakeTotal(false)).toBeLessThanOrEqual(5)
      expect(wakeBeat(wakeTotal(false) + 0.01, false).phase).toBe('done')
    })
  })
})
