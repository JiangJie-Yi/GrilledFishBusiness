import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CARRY_HOLD, carriedTo, heldUp, mayGoOver } from '@/game/staff/bossCarry'

const FRAME = 1 / 60
/** a counter from 1 to 2 across his way; whether he'd be over it, as wide as he is */
const over = (x: number) => x > 1 - CARRY_HOLD.round && x < 2 + CARRY_HOLD.round
/** carried from `x` after the pointer at `to`, a frame at a time as the game has it */
function carry(from: number, up0: number, to: number, seconds: number) {
  let x = from, up = up0
  const way: { x: number; up: number }[] = []
  for (let t = 0; t < seconds; t += FRAME) {
    const next = x + (to - x) * Math.min(1, FRAME * 16)
    up = heldUp(up, over(x) || over(next), FRAME)
    if (mayGoOver(up, over(next))) x = next
    way.push({ x, up })
  }
  return way
}

feature('用滑鼠拖著老闆走（第 1915 項，店主：「嗯?怎移動會?」）', () => {
  scenario<{ way: { x: number; up: number }[] }>('拖過料理台：先提高才過去，身體不穿進檯面', ({ given, when, then, and }) => {
    given('老闆在檯面前的地板上，被拖著離地一點點', (w) => { w.way = [] })
    when('滑鼠很快移到料理台另一邊', (w) => { w.way = carry(0, CARRY_HOLD.low, 3.4, 1.2) })
    then('在檯面上方的每一刻都比檯面和上面的東西高', (w) => { for (const p of w.way) if (over(p.x)) expect(p.up).toBeGreaterThanOrEqual(CARRY_HOLD.clear) })
    and('等他提高不超過 0.15 秒，手感不拖', (w) => { expect(w.way.findIndex((p) => over(p.x)) * FRAME).toBeLessThan(0.15 + 0.05) })
    and('過了檯面就放低，回到離地一點點', (w) => { expect(w.way.at(-1)!.x).toBeGreaterThan(3.3); expect(w.way.at(-1)!.up).toBeLessThan(CARRY_HOLD.low + 0.03) })
  })
  scenario<{ way: { x: number; up: number }[] }>('站在料理台中間的位置被抓起來：先直直往上，不往旁邊撞', ({ given, when, then }) => {
    given('他站在兩邊都是檯面的位置，腳還在地上', (w) => { w.way = [] })
    when('按住他往旁邊拖', (w) => { w.way = carry(1.5, 0, 0.4, 0.8) })
    then('提高以前一步都沒有往旁邊去', (w) => { for (const p of w.way) if (p.up < CARRY_HOLD.clear) expect(p.x === 1.5 || !over(p.x)).toBe(true) })
  })
  scenario<{ a: Parameters<typeof carriedTo>[0] }>('看到他在哪裡，放開就站在哪裡', ({ given, when, then, and }) => {
    given('他在自己的位置，被按住', (w) => { w.a = { off: 0, from: [0, 0], seat: null, spot: null, last: [0, 0] } })
    then('按一下就放開，他還在原位', (w) => { expect(carriedTo({ ...w.a, off: 0.1 })).toEqual([0, 0]) })
    when('滑鼠移到料理台上面', (w) => { w.a = { ...w.a, off: 1.4, spot: [0.8, 1.1] } })
    then('他停在旁邊最近的空地，不在檯面裡', (w) => { expect(carriedTo(w.a)).toEqual([0.8, 1.1]) })
    and('移到長凳或收銀的椅子旁，他就在那張椅子上方', (w) => { expect(carriedTo({ ...w.a, seat: [2, 3] })).toEqual([2, 3]) })
    and('移到店外站不了的地方，他留在剛剛的位置', (w) => { expect(carriedTo({ ...w.a, off: 9, spot: null, last: [0.8, 1.1] })).toEqual([0.8, 1.1]) })
  })
})
