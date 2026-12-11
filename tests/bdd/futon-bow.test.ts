import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { FOLD_BACK, bowOver, type Ahead } from '@/game/staff/futonBow'

// (item 1378) his side's outline as measured (Boss's LAY_FRONT, a little of it): [height, how far ahead of his feet], the world's metres
const FRONT = [[0.1, 0.33], [0.3, 0.42], [0.5, 0.44], [0.7, 0.41], [0.9, 0.34], [1.1, 0.39], [1.26, 0.55], [1.5, 0.43], [1.78, 0.23]] as const
const GAP = 0.035
/** the futon before him, its foot `back` ahead of his feet: folded in three at its foot, the quilt folded on it (tests/e2e/_lay1378.mjs) */
const folded = (back: number): Ahead[] => [{ near: back, far: back + 0.834, top: 0.289 }, { near: back, far: back + 0.493, top: 0.534 }]
/** spread out to its head, the quilt still folded at its foot */
const spread = (back: number): Ahead[] => [{ near: back, far: back + 2.5, top: 0.14 }, { near: back, far: back + 0.493, top: 0.384 }]
/** whether any of him is within `gap` of what's before him, bowed `a` */
const touches = (a: number, ahead: Ahead[], gap = GAP) => FRONT.some(([y, z]) => {
  const up = y * Math.cos(a) - z * Math.sin(a), on = y * Math.sin(a) + z * Math.cos(a)
  return ahead.some((b) => on > b.near - gap && on < b.far + gap && up < b.top + gap)
})

// (item 1475: of a night he stands that step back off its head now, turned to its foot, and spreads it from there: folded at his end of it as
// before, the same distances before him)
feature('老闆晚上鋪被子：退後一步站，照被子的位置彎腰，身體不碰到被子', () => {
  scenario('鋪被子跟早上折被子一樣退後一步站（第 1475 項起，晚上是被子頭那頭往後一步）', ({ then }) => {
    then('離被子腳 0.36（吧台的單位，世界的 0.72 公尺）', () => { expect(FOLD_BACK).toBe(0.36) })
  })

  scenario('被子還折著（疊得高），他彎到肚子剛好越過被子前緣上方為止', ({ given, when, then, and, but }) => {
    given('被子折成三折疊在腳那頭，前緣在他腳前 0.72 公尺', (w) => { w.ahead = folded(FOLD_BACK * 2) })
    when('算他能彎多深', (w) => { w.a = bowOver(FRONT, w.ahead, GAP, 0.8) })
    then('有彎腰，跟早上折被子差不多（0.45）', (w) => { expect(w.a).toBeGreaterThan(0.35); expect(w.a).toBeLessThan(0.5) })
    and('從站直到彎到底，每一個角度身體都離被子至少 3.5 公分', (w) => {
      for (let a = 0; a <= w.a; a += 0.005) expect(touches(a, w.ahead)).toBe(false)
    })
    but('再彎深一點就會碰到', (w) => { expect(touches(w.a + 0.02, w.ahead)).toBe(true) })
  })

  scenario('墊被攤開、變矮了，他彎得比被子折著時深', ({ given, when, then }) => {
    given('同一個地方，墊被已攤到頭那頭，蓋被還折在腳那頭', (w) => { w.ahead = spread(FOLD_BACK * 2) })
    when('算他能彎多深', (w) => { w.a = bowOver(FRONT, w.ahead, GAP, 0.8) })
    then('比折著時深', (w) => { expect(w.a).toBeGreaterThan(bowOver(FRONT, folded(FOLD_BACK * 2), GAP, 0.8)) })
  })

  scenario('站得太近（以前站的地方），站直就已經在被子裡，不彎腰', ({ given, then }) => {
    given('被子腳在他腳前 0.28 公尺（以前離被子腳 0.14）', (w) => { w.ahead = folded(0.28) })
    then('一點都不彎', (w) => { expect(bowOver(FRONT, w.ahead, GAP, 0.8)).toBe(0) })
  })

  scenario('前面很遠的東西不影響他彎腰（剛放下、還在半空的枕頭在被子頭那頭）', ({ given, then }) => {
    given('被子攤開，枕頭在他前面 2.7 公尺、離地 0.8 公尺', (w) => { w.ahead = [...spread(FOLD_BACK * 2), { near: 2.7, far: 3.06, top: 0.8 }] })
    then('彎得跟沒有枕頭時一樣深', (w) => { expect(bowOver(FRONT, w.ahead, GAP, 0.8)).toBe(bowOver(FRONT, spread(FOLD_BACK * 2), GAP, 0.8)) })
  })

  scenario('前面什麼都沒有，彎到上限為止', ({ then }) => {
    then('就是上限', () => { expect(bowOver(FRONT, [], GAP, 0.6)).toBeCloseTo(0.6, 9) })
  })
})
