import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { roundClear, type TakenRect } from '@/game/staff/roundClear'

// (a map with one thing standing on it: a square `s` each way round (x, y); taken where a rectangle asked about overlaps it)
const one = (x: number, y: number, s = 0.025): TakenRect => (u0, u1, v0, v1) => u1 > x - s && u0 < x + s && v1 > y - s && v0 < y + s

feature('老闆圓圓的身體站得下的地方（第 1476 項，讓路時照他的身寬查）', () => {
  scenario('旁邊的東西在他身體圓周裡面，這裡站不下他', ({ when, then }) => {
    let ok = true
    when('身體半徑 0.48，東西在他右邊 0.45', () => { ok = roundClear(one(0.45, 0), 0, 0, 0.48) })
    then('站不下', () => { expect(ok).toBe(false) })
  })
  scenario('東西在他身體圓周外面幾公分，站得下', ({ when, then }) => {
    let ok = false
    when('身體半徑 0.48，東西在他正前方 0.56（東西本身 2.5 公分寬）', () => { ok = roundClear(one(0, 0.56), 0, 0, 0.48) })
    then('站得下', () => { expect(ok).toBe(true) })
  })
  scenario('斜角上的東西照圓算，不照方塊算：方塊的角會碰到、圓碰不到的，站得下', ({ when, then }) => {
    let ok = false
    when('身體半徑 0.48，東西在他右前方 45 度、離中心 0.6（方塊的角到 0.68）', () => { ok = roundClear(one(0.6 * Math.SQRT1_2, 0.6 * Math.SQRT1_2), 0, 0, 0.48) })
    then('站得下', () => { expect(ok).toBe(true) })
  })
  scenario('斜角上的東西在圓裡面，站不下', ({ when, then }) => {
    let ok = true
    when('身體半徑 0.48，東西在他左後方 45 度、離中心 0.42', () => { ok = roundClear(one(-0.42 * Math.SQRT1_2, -0.42 * Math.SQRT1_2), 0, 0, 0.48) })
    then('站不下', () => { expect(ok).toBe(false) })
  })
  scenario('地圖上什麼都沒有，站得下', ({ when, then }) => {
    let ok = false
    when('問一個半徑 0.48 的圓', () => { ok = roundClear(() => false, 3, -2, 0.48) })
    then('站得下', () => { expect(ok).toBe(true) })
  })
})
