import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { laneClearOf, laneWaits } from '@/game/staff/storeLane'

const MARK = 2.2, DT = 1 / 30
/** the stock keeper on his way back to his place (`left` from it) as one of the floor's staff gets to the doorway after `comes` seconds: in once the lane's
 * clear of him, `stays` seconds in there. How long each of them waited, whether the two were ever in there at once, how long it took him */
function meet({ left, comes, stays }: { left: number; comes: number; stays: number }) {
  let t = 0, inFrom = -1, outAt = Infinity, theyWait = 0, heWaits = 0, both = false
  for (; t < 60 && (left > 0 || t < outAt); t += DT) {
    const there = t >= comes && t < outAt
    if (there && inFrom < 0) {
      // (he's at his place: stepped aside, they go by him)
      if (laneClearOf(left, MARK) || left <= 0) { inFrom = t; outAt = t + stays } else theyWait += DT
    }
    if (left > 0) { if (laneWaits(left, DT, MARK, there)) heWaits += DT; else left = Math.max(0, left - DT) }
    if (inFrom >= 0 && t < outAt && left > 0 && left < MARK) both = true
  }
  return { theyWait, heWaits, both, t }
}

feature('倉庫的窄道一次只過一個人：倉管與外場互相讓（第 1407 項）', () => {
  scenario('倉管在外面倒垃圾：外場不用等他回來就能進倉庫', ({ given, when, then }) => {
    let far = 0, r: ReturnType<typeof meet>
    given('倉管離倉庫還很遠', () => { far = 20 })
    when('外場到了倉庫門口', () => { r = meet({ left: far, comes: 0, stays: 4 }) })
    then('直接進去', () => { expect(r.theyWait).toBeLessThan(0.1) })
  })
  scenario('倉管回來時外場在裡面：在門旁等他出來，兩人不擠在一起', ({ when, then, and }) => {
    let r: ReturnType<typeof meet>
    when('倉管走到門旁，外場剛進去', () => { r = meet({ left: MARK + 1, comes: 0.5, stays: 4 }) })
    then('外場沒有等', () => { expect(r.theyWait).toBeLessThan(0.1) })
    and('倉管在門旁等到他出來', () => { expect(r.heWaits).toBeGreaterThan(3); expect(r.heWaits).toBeLessThan(4) })
    and('兩人沒有同時在窄道裡', () => { expect(r.both).toBe(false) })
  })
  scenario('倉管已經走過門旁：他先進去站到旁邊，外場在門口等一下', ({ when, then, and }) => {
    let r: ReturnType<typeof meet>
    when('倉管正要走進門，外場才到', () => { r = meet({ left: MARK - 0.3, comes: 0, stays: 4 }) })
    then('倉管不停在門口', () => { expect(r.heWaits).toBe(0) })
    and('外場等的時間不超過他走到位子', () => { expect(r.theyWait).toBeGreaterThan(1); expect(r.theyWait).toBeLessThan(MARK) })
    and('兩人沒有同時在窄道裡走', () => { expect(r.both).toBe(false) })
  })
  scenario('裡面沒有人：倉管回來不停', ({ when, then }) => {
    let r: ReturnType<typeof meet>
    when('外場很久以後才來', () => { r = meet({ left: 5, comes: 30, stays: 4 }) })
    then('一路走回位子', () => { expect(r.heWaits).toBe(0) })
  })
})
