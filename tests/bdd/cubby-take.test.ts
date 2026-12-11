import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CUBBY_TAKE, cubbyDoorAt, cubbyDoorFreeAt, cubbyDoorHandAt, cubbyHeldAt, cubbyLeanAt, cubbyReachAt, cubbyTakeS, doorRoom, leafGap } from '@/game/kitchen/cubbyTake'

// (item 1379, the owner's, 2026-12-09: 「檢查一下實際營業時，會不會翻冰箱、根莖蔬菜區拿食材，這點很重要，要有實際感。」)
const STEP = 0.005
const times = () => { const out: number[] = []; for (let t = 0; t <= cubbyTakeS() + 1e-9; t += STEP) out.push(t); return out }

feature('二廚從料理台下的冷藏櫃拿料：用手開門、伸手進去、關門（第 1379 項）', () => {
  scenario('門是手拉開、手推回去的；手放開以後，門照冰箱門的鉸鏈自己盪開到底、自己關上', ({ then, and }) => {
    then('門在動、手又不在門邊上的時候，只有兩種：拉過之後自己盪開、推過之後自己關上', () => {
      for (const t of times()) {
        const moving = Math.abs(cubbyDoorAt(t + STEP) - cubbyDoorAt(t)) > 1e-6
        if (moving && cubbyDoorHandAt(t) < 0.99) expect(cubbyDoorFreeAt(t), `t ${t.toFixed(3)}`).toBe(true)
      }
    })
    and(`自己盪開時只往外開、越來越慢，停在 ${CUBBY_TAKE.open}（80 度）`, () => {
      let last = Infinity
      for (let t = CUBBY_TAKE.opened + STEP; t < CUBBY_TAKE.swung; t += STEP) {
        const v = cubbyDoorAt(t + STEP) - cubbyDoorAt(t)
        expect(v, `t ${t.toFixed(3)}`).toBeGreaterThanOrEqual(0)
        expect(v, `t ${t.toFixed(3)}`).toBeLessThanOrEqual(last + 1e-9)
        last = v
      }
      expect(cubbyDoorAt(CUBBY_TAKE.swung)).toBeCloseTo(CUBBY_TAKE.open, 6)
    })
    and('自己關上時只往回關、越來越慢，輕輕碰上門封', () => {
      let last = Infinity
      for (let t = CUBBY_TAKE.pushed + STEP; t < CUBBY_TAKE.shut - STEP; t += STEP) {
        const v = cubbyDoorAt(t) - cubbyDoorAt(t + STEP)
        expect(v, `t ${t.toFixed(3)}`).toBeGreaterThanOrEqual(0)
        expect(v, `t ${t.toFixed(3)}`).toBeLessThanOrEqual(last + 1e-9)
        last = v
      }
    })
    and('手放開的那一刻，門的速度接得上（沒有突然停下或突然變快）', () => {
      const speed = (t: number) => (cubbyDoorAt(t + 1e-4) - cubbyDoorAt(t - 1e-4)) / 2e-4
      expect(speed(CUBBY_TAKE.opened + 1e-3)).toBeCloseTo(speed(CUBBY_TAKE.opened - 1e-3), 0)
      expect(speed(CUBBY_TAKE.pushed + 1e-3)).toBeCloseTo(speed(CUBBY_TAKE.pushed - 1e-3), 0)
    })
  })

  scenario('門開到夠大，另一隻手才伸進櫃子；手拿出來以後門才關', ({ then, and }) => {
    then('手過了櫃口（伸進去的路走過一半）的每一刻，門都開著', () => {
      for (const t of times()) if (cubbyReachAt(t) > 1) expect(cubbyDoorAt(t), `t ${t.toFixed(3)}`).toBeGreaterThan(0.9 * CUBBY_TAKE.open)
    })
    and('門往回關的每一刻，手都已經在櫃子外面', () => {
      for (const t of times()) {
        if (cubbyDoorAt(t + STEP) < cubbyDoorAt(t) - 1e-6) expect(cubbyReachAt(t), `t ${t.toFixed(3)}`).toBeLessThan(0.01)
      }
    })
  })

  scenario('走之前門已經關好', ({ then, and }) => {
    then('拿完的那一刻門是關的', () => { expect(cubbyDoorAt(cubbyTakeS())).toBe(0) })
    and('開門的手也放開了', () => { expect(cubbyDoorHandAt(cubbyTakeS())).toBeLessThan(0.01) })
    and('東西在手上', () => { expect(cubbyHeldAt(cubbyTakeS())).toBe(true) })
  })

  scenario('手伸到東西那裡才拿到，拿到以後才拿出來', ({ then, and }) => {
    then('拿到的那一刻手在東西那裡', () => { expect(cubbyReachAt(CUBBY_TAKE.grab)).toBe(2) })
    and('拿到以前手上是空的', () => { for (const t of times()) if (t < CUBBY_TAKE.grab) expect(cubbyHeldAt(t)).toBe(false) })
  })

  // (item 1379: the sacks stand before the left fridge's door at its low end, and it swung into them)
  scenario('門開到碰到地上的東西前就停，地上什麼都沒有才整個打開（第 1379 項）', ({ given, then, and }) => {
    const W = 0.569, FULL = 1.75
    given('左邊那扇門，鉸鏈在 -0.575，門寬 0.569', () => {})
    then('前面什麼都沒有：開到底', () => { expect(doorRoom([], 0, -0.575, -1, W, FULL)).toBe(FULL) })
    and('鉸鏈前面 0.3 外的地上有麻袋：門碰到麻袋前就停', () => {
      const sack = [-0.7, 0.3, -0.6, 0.35, -0.8, 0.4]
      const a = doorRoom(sack, sack.length, -0.575, -1, W, FULL)
      expect(a).toBeLessThan(FULL)
      expect(leafGap(sack, sack.length, -0.575, -1, W, a)).toBeGreaterThanOrEqual(0.06)
      expect(leafGap(sack, sack.length, -0.575, -1, W, a + 0.05)).toBeLessThan(0.06)
    })
    and('麻袋在另一扇門的那一邊，跟這扇門無關：開到底', () => {
      const far = [0.7, 0.3, 0.8, 0.4]
      expect(doorRoom(far, far.length, -0.575, -1, W, FULL)).toBe(FULL)
    })
  })

  scenario('彎腰伸手進去，拉門時身體往後一點，拿出來時站直', ({ then, and }) => {
    then('手在東西那裡時彎著腰', () => { expect(cubbyLeanAt((CUBBY_TAKE.inside + CUBBY_TAKE.grab) / 2)).toBeCloseTo(CUBBY_TAKE.lean, 5) })
    and('拉門的時候往後靠', () => { expect(cubbyLeanAt((CUBBY_TAKE.grip + CUBBY_TAKE.opened) / 2 - 0.1)).toBeLessThan(0) })
    and('推門時站直', () => { expect(Math.abs(cubbyLeanAt(CUBBY_TAKE.push + 0.1))).toBeLessThan(1e-9) })
    and('拿得越低彎得越深：說了彎多深，最深就彎那麼深', () => {
      expect(cubbyLeanAt((CUBBY_TAKE.inside + CUBBY_TAKE.grab) / 2, 0.7)).toBeCloseTo(0.7, 5)
    })
  })
})
