import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { eatenAfter, heldSince } from '@/game/guests/stay'

// (a piece's whole time at the bar, the shop's seconds, as Roasting's GUEST_EAT_SECONDS might be; the frame's step)
const SECS = 40, STEP = 1 / 60

/** a piece eaten on through `s` seconds, a frame at a time, away from their stool or not */
const eatFor = (eat: number, s: number, away: boolean) => {
  for (let t = 0; t < s; t += STEP) eat = eatenAfter(eat, STEP, SECS, away)
  return eat
}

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
  scenario('飯和味噌湯在離座時不會少', ({ given, when, then, and }) => {
    let at = 0, before = 0
    const left = (now: number) => Math.max(0, 1 - (now - at) / 12000)
    given('飯在 10 秒前放到位子上', () => { at = 0; before = left(10000) })
    when('離座 20 秒，每一格把放下的時間往後挪那一格', () => { for (let i = 0; i < 1200; i++) at = heldSince(at, 1 / 60, 1) })
    then('回來時剩的跟離座時一樣（照放下後經過的時間算）', () => expect(left(30000)).toBeCloseTo(before, 6))
    and('坐著的時候照樣少下去', () => expect(left(35000)).toBeLessThan(before))
  })
  scenario('兩倍速時離座，回來時飯湯也不會變多', ({ given, when, then }) => {
    let at = 0, before = 0
    // (at x2 the bowls go down twice as fast by the page's time: leftOf)
    const left = (now: number) => Math.max(0, 1 - ((now - at) * 2) / 12000)
    given('兩倍速，飯在 3 秒前放到位子上', () => { at = 0; before = left(3000) })
    when('離座 5 秒：每一格是遊戲的 2/60 秒', () => { for (let i = 0; i < 300; i++) at = heldSince(at, 2 / 60, 2) })
    then('回來時剩的跟離座時一樣，沒有變多', () => expect(left(8000)).toBeCloseTo(before, 6))
  })
  scenario('遊戲暫停時，放下的時間不動', ({ when, then }) => {
    let at = 5000
    when('暫停的一格', () => { at = heldSince(at, 0, 0) })
    then('還是原來的時間', () => expect(at).toBe(5000))
  })
})
