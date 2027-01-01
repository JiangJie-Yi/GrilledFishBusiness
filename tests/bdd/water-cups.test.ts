import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { WATER_SIPS, drinkWhere, sipWater, tapFor, waterLeft } from '@/game/service/waterCups'
import { CUP_HAND, UNDER_S, tapStand, underTap } from '@/game/guests/waterErrand'

// (item 1717, the owner's 「要給客人裝水及喝水的地方」; item 1792 made the cups paper ones from the tube on the wall: tests/bdd/paper-cups)

feature('飲水機：客人裝哪種水、在哪裡喝（第 1717 項）', () => {
  scenario('冷水多、溫水少；座位擺不下或要走了就站著喝', ({ then, and }) => {
    then('冷水比溫水多', () => {
      const n = Array.from({ length: 100 }, (_, i) => tapFor(i / 100)).filter((t) => t === 'cold').length
      expect(n).toBeGreaterThan(50); expect(n).toBeLessThan(100)
    })
    and('座位有空、還沒要走：大約一半帶回座位', () => {
      const n = Array.from({ length: 100 }, (_, i) => drinkWhere(i / 100, true, false)).filter((t) => t === 'seat').length
      expect(n).toBeGreaterThan(30); expect(n).toBeLessThan(80)
    })
    and('座位擺不下：一定站著喝', () => { expect(drinkWhere(0, false, false)).toBe('stand') })
    and('快要走了：一定站著喝', () => { expect(drinkWhere(0, true, true)).toBe('stand') })
  })
  scenario('座位上那杯水看得到剩多少：每喝一口少一截，放回桌上時已經是少掉的高度', ({ then, and }) => {
    then('沒在喝：剩多少就多少', () => { expect(waterLeft(1, -1)).toBe(1); expect(waterLeft(0.5, -1)).toBe(0.5) })
    and('杯子拿起來時還沒少，放下時已經少一口', () => {
      expect(waterLeft(1, 0.2)).toBe(1)
      expect(waterLeft(1, 0.86)).toBeCloseTo(1 - 1 / WATER_SIPS, 9)
    })
    and(`喝 ${WATER_SIPS} 口就剛好空（不會剩一點點、再拿起空杯喝一口）`, () => {
      let left = 1
      for (let i = 1; i < WATER_SIPS; i++) { left = sipWater(left); expect(left).toBeGreaterThan(0.1) }
      expect(sipWater(left)).toBe(0)
    })
    and('空了不會變成負的', () => { expect(sipWater(0)).toBe(0); expect(waterLeft(0, 0.9)).toBe(0) })
  })
  // (item 2045: the cup was at their side, the water running past it into the tray)
  scenario('裝水時，手上的杯子就在出水口正下方，人站在機器前面', ({ then, and }) => {
    const all = [0.6, 0.78, 1, 1.1].flatMap((size) => [0, 0.9, Math.PI, -2].flatMap((way) => [-0.06, 0, 0.06].map((x) => {
      const out = { x: Math.sin(way), z: Math.cos(way) }, tap = { x: 3 + x * out.z, z: -2 - x * out.x }, at = { x: 0, z: 0 }, face = { x: 0, z: 0 }
      tapStand(tap, out, size, at, face)
      return { size, out, tap, at, yaw: Math.atan2(face.x - at.x, face.z - at.z) }
    })))
    then('大人小孩、三個出水口，右手的位置都對準', () => {
      for (const { size, tap, at, yaw } of all) {
        // (their right as they face it: -cos, sin)
        expect(at.x + (-Math.cos(yaw) * CUP_HAND.side + Math.sin(yaw) * CUP_HAND.out) * size).toBeCloseTo(tap.x, 9)
        expect(at.z + (Math.sin(yaw) * CUP_HAND.side + Math.cos(yaw) * CUP_HAND.out) * size).toBeCloseTo(tap.z, 9)
      }
    })
    and('正對著那個出水口站，身子微微轉向左邊，不到半個直角', () => {
      for (const { size, out, tap, at, yaw } of all) {
        expect((at.x - tap.x) * out.x + (at.z - tap.z) * out.z).toBeCloseTo(Math.hypot(CUP_HAND.side, CUP_HAND.out) * size, 9)
        const turned = Math.acos(Math.max(-1, Math.min(1, -(Math.sin(yaw) * out.x + Math.cos(yaw) * out.z))))
        expect(turned).toBeGreaterThan(0.3); expect(turned).toBeLessThan(Math.PI / 4)
      }
    })
    and('水開始流沒多久手就到了，流完才收回來', () => {
      expect(underTap(0, 2.2)).toBe(0); expect(underTap(UNDER_S, 2.2)).toBe(1); expect(underTap(2.2 - UNDER_S, 2.2)).toBeCloseTo(1, 9); expect(underTap(2.2, 2.2)).toBe(0)
    })
  })
})
