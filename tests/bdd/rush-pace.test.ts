import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { easeBusy, RUSH_PACE, rushPace, shopBusy } from '@/game/staff/rushPace'

// (item 1858, the owner's 「把每位員工的效益最大化，盡可能不有閒置狀況」)
feature('店裡越忙，員工手腳越快', () => {
  scenario('等第一道菜的客人、等人端的盤子、等人收的位子加起來越多，走路和做事越快', ({ given, when, then, and }) => {
    const w = { easy: 0, rush: 0, all: [] as number[] }
    given('清閒的時候一位在等菜、一個位子沒收；尖峰五位在等菜、一盤等人端、一個位子沒收', () => { w.easy = rushPace(shopBusy(1, 0, 1)); w.rush = rushPace(shopBusy(5, 1, 1)) })
    when('從零件一件一件加到十件', () => { for (let n = 0; n <= 10; n++) w.all.push(rushPace(shopBusy(n, 0, 0))) })
    then('清閒的時候照平常的步調，尖峰快兩成五', () => { expect(w.easy).toBe(1); expect(w.rush).toBeCloseTo(RUSH_PACE, 5); expect(RUSH_PACE).toBeCloseTo(1.25, 5) })
    and('越忙越快，但不會再更快，不是用跑的', () => { for (let i = 1; i < w.all.length; i++) expect(w.all[i]).toBeGreaterThanOrEqual(w.all[i - 1]); expect(Math.max(...w.all)).toBeCloseTo(RUSH_PACE, 5) })
  })
  scenario('一下子忙起來，步調是慢慢加快的，不會一步就變快', ({ when, then, and }) => {
    const w = { at: [0] }
    when('從沒事變成最忙，每秒 60 格過三秒', () => { for (let i = 0; i < 180; i++) w.at.push(easeBusy(w.at[i], 1, 1 / 60)) })
    then('每一格只快一點點', () => { for (let i = 1; i < w.at.length; i++) expect(w.at[i] - w.at[i - 1]).toBeLessThan(0.012) })
    and('三秒內差不多全快起來', () => { expect(w.at[180]).toBeGreaterThan(0.85) })
  })
})
