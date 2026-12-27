import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { KITCHEN_DISHES } from '@/data/kitchenDishes'
import { PASS_Z, passClash, passFree, passRoom, passWide, passX, WHOLE } from '@/game/service/passSpots'

/** what's stood there: a spot's open with nothing in its way */
const room = (taken: number[]) => (s: number) => !taken.some((t) => passClash(t, s))
/** half as wide as each is there: a round plate, the omurice's oval (the bar's units) */
const ROUND = 0.0704, OVAL = { x: 0.1035, z: 0.0735 }
const box = (spot: number) => ({ x: passX(spot), z: PASS_Z[spot % 2], rx: spot >= WHOLE ? OVAL.x : ROUND, rz: spot >= WHOLE ? OVAL.z : ROUND })

// (item 1965: the only cook in stood 48 minutes at the serving counter, a dish in his hands and both its rows taken)
feature('做好的菜放在配膳台左邊等人端：圓盤一排放兩盤，廚師不用捧著菜等位子', () => {
  scenario('四盤圓盤放得下', ({ given, when, then, and }) => {
    given('空的配膳台', (w) => { w.at = [] as number[] })
    when('一盤一盤放上去', (w) => { for (let i = 0; i < 5; i++) { const s = passFree(false, room(w.at)); if (s >= 0) w.at.push(s) } })
    then('放得下四盤，第五盤才要等', (w) => { expect(w.at).toHaveLength(4); expect(new Set(w.at).size).toBe(4) })
    and('盤子跟盤子不會疊在一起，也不會碰到外帶盒', (w) => {
      for (const a of w.at) for (const b of w.at) if (a < b) expect(Math.hypot(box(a).x - box(b).x, box(a).z - box(b).z)).toBeGreaterThanOrEqual(2 * ROUND)
      for (const a of w.at) expect(box(a).x + ROUND).toBeLessThan(-0.152 - 0.072)
    })
    and('都還在檯面上', (w) => { for (const a of w.at) { expect(box(a).x - ROUND).toBeGreaterThan(-0.5124); expect(Math.abs(box(a).z) + ROUND).toBeLessThan(0.18) } })
  })
  scenario('蛋包飯的橢圓盤要一整排', ({ given, then, and, but }) => {
    given('左邊放了一盤玉子燒', (w) => { w.at = [passFree(false, room([]))] })
    then('蛋包飯放另一排', (w) => { const s = passFree(true, room(w.at)); expect(s).toBeGreaterThanOrEqual(WHOLE); expect(passClash(s, w.at[0])).toBe(false); w.at.push(s) })
    and('再來一盤圓的，放在玉子燒旁邊', (w) => { const s = passFree(false, room(w.at)); expect(s).toBeGreaterThanOrEqual(0); expect(passClash(s, w.at[0])).toBe(false); w.at.push(s) })
    but('就滿了', (w) => { expect(passFree(false, room(w.at))).toBe(-1); expect(passFree(true, room(w.at))).toBe(-1) })
  })
  scenario('第二盤圓的放在第一盤旁邊，整排的留給需要的', ({ given, then }) => {
    given('放了一盤', (w) => { w.first = passFree(false, room([])) })
    then('第二盤在同一排，另一排還是整排空著', (w) => {
      const s = passFree(false, room([w.first]))
      expect(s % 2).toBe(w.first % 2)
      expect(passFree(true, room([w.first, s]))).toBeGreaterThanOrEqual(WHOLE)
    })
  })
  scenario('客人的一碗飯一碗湯也是一整排，手上拿走以後才算空', ({ then, and }) => {
    then('一組飯湯擋住那一整排', () => { expect(passWide()).toBe(true); expect(passRoom(room([WHOLE]))).toBe(2) })
    and('都沒有東西時可以放四盤', () => { expect(passRoom(room([]))).toBe(4) })
  })
  scenario('只有蛋包飯是橢圓盤', ({ then }) => {
    then('其他的都是圓盤或碗', () => { expect(KITCHEN_DISHES.filter((d) => passWide(d.id)).map((d) => d.id)).toEqual(['Omurice']) })
  })
})
