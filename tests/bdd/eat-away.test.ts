import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { eatenAfter, sideTill, SIDE_MOST, theirsToEat } from '@/game/guests/stay'
import { beginPiece, newMeal, pieceEaten, serve, sidesLeft, stepMeal, type Table } from '@/game/guests/meal'

// (a piece's whole time at the bar, the shop's seconds, as Roasting's GUEST_EAT_SECONDS might be; the frame's step)
const SECS = 40, STEP = 1 / 60

/** a piece eaten on through `s` seconds, a frame at a time, away from their stool or not */
const eatFor = (eat: number, s: number, away: boolean) => {
  for (let t = 0; t < s; t += STEP) eat = eatenAfter(eat, STEP, SECS, away)
  return eat
}
const SAT: Table = { ready: true, wait: false, hurry: false }, AWAY: Table = { ready: false, wait: false, hurry: false }

feature('客人離座時，桌上的菜等他回來（第 1530 項，店主：「剛剛客人去拿飲料，食物卻正在被吃」）', () => {
  scenario('坐在位子上，串燒照自己的速度吃完', ({ given, when, then }) => {
    let eat = 0
    given('剛開始吃一串', () => { eat = 0.0001 })
    when('坐著吃了一串的時間', () => { eat = eatFor(eat, SECS + 1, false) })
    then('吃完了', () => expect(eat).toBe(1))
  })
  scenario('吃到一半去冰箱拿飲料，串燒不會繼續少', ({ given, when, then, and }) => {
    let eat = 0, left = 0
    given('吃到一半', () => { eat = eatFor(0.0001, SECS / 2, false); left = eat; expect(eat).toBeGreaterThan(0.45) })
    when('離座 30 秒（去冰箱、上廁所）', () => { eat = eatFor(eat, 30, true) })
    then('串燒還是離座時那樣', () => expect(eat).toBe(left))
    and('回座之後接著吃，吃完', () => { eat = eatFor(eat, SECS, false); expect(eat).toBe(1) })
  })
  scenario('飯、小菜和串燒在離座時不會少，回來接著吃（第 1947 項：照一口一口算，不照放下後過了多久）', ({ given, when, then, and }) => {
    const m = newMeal(), had = { rice: 0, side: 0, piece: 0 }
    given('飯、毛豆和一串五塊的都在面前，吃了 6 秒', () => {
      serve(m, 1, undefined, ['Edamame'])
      beginPiece(m, 'a', 5, 0)
      for (let t = 0; t < 6; t += STEP) stepMeal(m, STEP, SAT)
      had.rice = m.rice; had.side = m.sides[0]; had.piece = pieceEaten(m)
      expect(had.piece).toBeGreaterThan(0)
    })
    when('離座 30 秒', () => { for (let t = 0; t < 30; t += STEP) stepMeal(m, STEP, AWAY) })
    then('飯和毛豆跟離座時一樣多', () => { expect(m.rice).toBe(had.rice); expect(m.sides[0]).toBe(had.side) })
    and('串燒最多把已經咬下的那一口算完', () => { expect(pieceEaten(m)).toBeGreaterThanOrEqual(had.piece); expect(pieceEaten(m) - had.piece).toBeLessThanOrEqual(0.2 + 1e-6) })
    and('回來之後接著少下去', () => { for (let t = 0; t < 12; t += STEP) stepMeal(m, STEP, SAT); expect(m.rice + m.sides[0] + 1 - pieceEaten(m)).toBeLessThan(had.rice + had.side + 1 - had.piece) })
  })
})

feature('桌上的飯、湯、小菜吃完才算吃完（第 1947 項：以前放下 12 秒就當作吃完）', () => {
  scenario('還有東西沒吃完，就還在吃', ({ given, then, and, but }) => {
    const m = newMeal()
    given('飯剛放到面前', () => serve(m, 1, undefined))
    then('過了 20 秒還沒吃完，還在吃', () => expect(sideTill(sidesLeft(m), 0, 20, 12)).toBeGreaterThan(20))
    and('飯吃完了，就不再等', () => { m.rice = 0; expect(sidesLeft(m)).toBe(false); expect(sideTill(sidesLeft(m), 0, 20, 12)).toBe(20) })
    but('一直沒吃完的，最多等一分鐘', () => { m.rice = 1; expect(sideTill(true, 0, SIDE_MOST, 12)).toBe(SIDE_MOST) })
  })
  scenario('一份烤物從放下到吃完，都算面前有菜（以前吃第一口就記成吃過了，客人手放在腿上，魚自己變少）', ({ then, and, but }) => {
    then('剛放下、還沒動', () => expect(theirsToEat(false, 1, 0)).toBe(true))
    and('開始吃了，記成吃過的那一份，還是面前有菜', () => expect(theirsToEat(true, 1, 1)).toBe(true))
    and('點了兩份，第一份吃完了、第二份剛放下', () => expect(theirsToEat(false, 2, 1)).toBe(true))
    but('多端來一份沒點的，不算', () => expect(theirsToEat(false, 1, 1)).toBe(false))
  })
  scenario('不知道客人吃到哪（畫面沒畫出來），照以前的 12 秒', ({ then }) => {
    then('放下後 12 秒算吃完', () => expect(sideTill(undefined, 5, 9, 12)).toBe(17))
  })
})
