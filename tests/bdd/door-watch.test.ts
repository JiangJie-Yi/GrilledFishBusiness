import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { WATCH, drawsNow, nightSight, recOn, watchWords } from '@/game/world/doorWatch'

feature('倉庫的掛壁電視：門口監視器的即時畫面（第 1395 項）', () => {
  /** how many times it's drawn in a second of 60 frames */
  const drawn = (on: boolean, seen: boolean, tall: number, about = true) => {
    let n = 0, since = 1
    for (let i = 0; i < 60; i++) {
      since += 1 / 60
      if (drawsNow({ on, seen, tall, about, since })) { n++; since = 0 }
    }
    return n
  }
  scenario<{ n: number }>('開著、看得到：一秒更新幾次，像監視器的畫面，不是每一格都重畫整間店', ({ given, then }) => {
    given('電視開著，在畫面裡大約 60 像素高，門口有人', (w) => { w.n = drawn(true, true, 60) })
    then('一秒畫 7 到 9 次', (w) => { expect(w.n).toBeGreaterThanOrEqual(7); expect(w.n).toBeLessThanOrEqual(9) })
  })
  scenario<{ far: number; near: number }>('湊近看時動作順一些', ({ given, then }) => {
    given('電視在畫面裡很大', (w) => { w.far = drawn(true, true, 60); w.near = drawn(true, true, WATCH.near + 40) })
    then('更新得比遠看時勤，但仍不是每一格', (w) => { expect(w.near).toBeGreaterThan(w.far); expect(w.near).toBeLessThanOrEqual(13) })
  })
  scenario<{ idle: number; near: number }>('門口沒人時更新得慢一點，有人來了才順起來', ({ given, then, and }) => {
    given('門口沒有人，遠看與湊近看', (w) => { w.idle = drawn(true, true, 60, false); w.near = drawn(true, true, WATCH.near + 40, false) })
    then('一秒只畫 3 次左右，燈籠晃動還看得出來', (w) => { expect(w.idle).toBeGreaterThanOrEqual(2); expect(w.idle).toBeLessThanOrEqual(4) })
    and('湊近看也一樣', (w) => { expect(w.near).toBe(w.idle) })
  })
  scenario<{ off: number; away: number; tiny: number }>('沒人看得到就不畫，不花效能', ({ given, then, and }) => {
    given('電視關著、不在畫面裡、或小到看不清楚', (w) => { w.off = drawn(false, true, 200); w.away = drawn(true, false, 200); w.tiny = drawn(true, true, WATCH.least - 1) })
    then('關著不畫', (w) => { expect(w.off).toBe(0) })
    and('不在畫面裡、或背對著不畫', (w) => { expect(w.away).toBe(0) })
    and('太小不畫', (w) => { expect(w.tiny).toBe(0) })
  })
  scenario<{ zh: ReturnType<typeof watchWords>; late: ReturnType<typeof watchWords> }>('畫面上的字：鏡頭的名字、第幾天、跟遊戲時鐘一樣的時間', ({ given, then, and }) => {
    given('第 3 天下午 5 點 8 分，與過了午夜的 0 點 5 分', (w) => { w.zh = watchWords(3, 17 * 60 + 8, 'zh'); w.late = watchWords(3, 5, 'ja') })
    then('寫著門口、第 3 天、17:08', (w) => { expect(w.zh).toEqual({ name: 'CAM 1  門口', day: '第 3 天', time: '17:08' }) })
    and('過了午夜是 00:05，日文介面用日文', (w) => { expect(w.late).toEqual({ name: 'CAM 1  入口', day: '3日目', time: '00:05' }) })
  })
  scenario<{ open: boolean; shut: boolean; day: boolean; dusk: boolean }>('天黑又沒有燈籠的光，監視器改用紅外線，畫面變黑白', ({ given, then, and, but }) => {
    given('營業中的夜裡、打烊後的夜裡、沒開店的白天與黃昏', (w) => {
      w.open = nightSight('night', true); w.shut = nightSight('night', false); w.day = nightSight('day', false); w.dusk = nightSight('dusk', false)
    })
    then('打烊後燈籠熄了是黑白夜視', (w) => { expect(w.shut).toBe(true) })
    and('黃昏還沒開店、燈籠沒亮也是', (w) => { expect(w.dusk).toBe(true) })
    but('營業中門口有燈籠照著，還是彩色', (w) => { expect(w.open).toBe(false) })
    and('白天是彩色', (w) => { expect(w.day).toBe(false) })
  })
  scenario<{ lit: number }>('錄影的紅點一秒閃一次', ({ given, then }) => {
    given('看 10 秒', (w) => { w.lit = 0; let was = false; for (let t = 0; t < 10; t += 0.01) { const on = recOn(t); if (on && !was) w.lit++; was = on } })
    then('亮 10 次', (w) => { expect(w.lit).toBe(10) })
  })
})
