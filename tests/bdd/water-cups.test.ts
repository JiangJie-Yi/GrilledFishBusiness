import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { drinkWhere, tapFor } from '@/game/service/waterCups'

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
})
