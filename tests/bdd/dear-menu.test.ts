import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { pickOrders, takesAt, tooDear } from '@/game/kitchen/orderPick'

/** the same rolls every time */
const dice = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
const MENU = Array.from({ length: 40 }, (_, i) => i)
/** how many dishes a customer after `want` ends up with on average, and how many leave with none, everything at `over` of the going price */
function evening(over: number, want: number, customers = 4000) {
  const roll = dice(7)
  let dishes = 0, none = 0
  for (let c = 0; c < customers; c++) {
    let has = 0
    const got = pickOrders(MENU, want, () => { if (roll() > takesAt(over, 1)) return tooDear(has, roll()); has++; return true }, roll)
    dishes += got.length
    if (!got.length) none++
  }
  return { each: dishes / customers, none }
}

// (item 1858: a whole menu dearer than it's worth cost nothing: they always found another dish among the forty)
feature('整張菜單都貴：客人少點，不是換一道照點', () => {
  scenario('比行情貴一成五，想點三道的客人平均少點一些；照行情賣一道不少', ({ when, then, and }) => {
    const w = { fair: evening(1, 3), dear: evening(1.15, 3), more: evening(1.3, 3) }
    when('四千位客人照行情、貴一成五、貴三成各點一次', () => { w.fair = evening(1, 3); w.dear = evening(1.15, 3); w.more = evening(1.3, 3) })
    then('照行情賣，每人都點到三道', () => { expect(w.fair.each).toBe(3) })
    and('貴一成五，平均少點兩三成一道菜', () => { expect(w.dear.each).toBeGreaterThan(2.65); expect(w.dear.each).toBeLessThan(2.85) })
    and('貴三成，少點更多，漲價的好處被吃掉', () => { expect(w.more.each).toBeLessThan(w.dear.each - 0.15); expect(1.3 * w.more.each / 3).toBeLessThan(1.3 * 0.9) })
  })
  scenario('只是一道貴，不會讓只想點一道的客人走掉', ({ when, then }) => {
    const w = { got: evening(1.15, 1) }
    when('只想點一道的客人看到貴的', () => { w.got = evening(1.15, 1) })
    then('換一道點，沒有人空手離開', () => { expect(w.got.none).toBe(0); expect(w.got.each).toBe(1) })
  })
})
