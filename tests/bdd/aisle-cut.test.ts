import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { joinAt, leaveAt } from '@/game/staff/aisleCut'

// (item 1380, the owner's, 2026-12-09: 「老闆拿飲料可以走這一道比較快，動線規劃要自然」)
feature('沿著走道去旁邊的飲料櫃，斜著走過去、斜著走回走道，不走過頭再折回來（第 1380 項）', () => {
  // (the aisle from (0, 0) to (0, 4); the fridge's place 0.5 off it, beside it at 3)
  const a = { x: 0, z: 0 }, b = { x: 0, z: 4 }
  scenario('走到飲料櫃前：在它旁邊之前就斜著離開走道', ({ given, then, and }) => {
    let k: number | null = null
    given('走道從 (0,0) 到 (0,4)，飲料櫃前的位置在走道旁 0.5、對著 3 的地方', () => { k = leaveAt(a, b, { x: 0.5, z: 3 }) })
    then('在走道上 2.5 的地方離開（早它離走道的距離那麼多），最後一段 45 度', () => { expect(k).toBeCloseTo(2.5 / 4, 6) })
    and('不會走到走道上的 4（座位那一點）再折回 3', () => { expect(k!).toBeLessThan(3 / 4) })
  })
  scenario('飲料櫃在走道盡頭之後，或就在起點旁', ({ then, and }) => {
    then('對著走道盡頭之後的，照原來的路走到盡頭再過去', () => { expect(leaveAt(a, b, { x: 0.3, z: 4.5 })).toBeNull() })
    and('就在起點旁的，從起點直接過去', () => { expect(leaveAt(a, b, { x: 0.6, z: 0.2 })).toBe(0) })
  })
  scenario('喝完從飲料櫃前回到走道：往要去的方向斜著接上，不先退回座位那一點', ({ given, then, but }) => {
    let k: number | null = null
    // (back along the aisle from its far end: the leg from the seat's place, (0, 4), on toward the gate, (0, 0))
    given('站在走道旁 0.4、對著 3 的地方，要往 (0,0) 那頭走', () => { k = joinAt(b, a, { x: 0.4, z: 3 }) })
    then('在走道上 2.6 的地方接上（往前它離走道的距離那麼多）', () => { expect(k).toBeCloseTo((1 + 0.4) / 4, 6) })
    but('人在走道起點後面的，照原來先走到起點', () => { expect(joinAt(b, a, { x: 0.3, z: 4.8 })).toBeNull() })
  })
})
