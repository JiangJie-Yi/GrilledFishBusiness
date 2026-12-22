import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { gameSpeed, pauseTagShown } from '@/game/world/pause'

feature('按 G 進開發者模式，遊戲暫停（第 1552 項，店主：「按下G會跑出"遊戲暫停"字樣。」）', () => {
  scenario('開發者模式一律暫停，營業、閉店都一樣', ({ given, then, and }) => {
    given('玩家選的速度是 ×1 或 ×2', () => {})
    then('按 G 進開發者模式，遊戲停住', () => { expect(gameSpeed(1, true, false)).toBe(0); expect(gameSpeed(2, true, false)).toBe(0) })
    and('畫面上方出現「遊戲暫停」', () => { expect(pauseTagShown(true, false)).toBe(true) })
  })
  scenario('再按 G 離開，照原本的速度接著跑', ({ then, and }) => {
    then('×1 回到 ×1、×2 回到 ×2', () => { expect(gameSpeed(1, false, false)).toBe(1); expect(gameSpeed(2, false, false)).toBe(2) })
    and('「遊戲暫停」消失', () => { expect(pauseTagShown(false, false)).toBe(false) })
  })
  scenario('打烊結算單蓋著時也停住', ({ then }) => {
    then('結算單在畫面上，速度是 0', () => { expect(gameSpeed(2, false, true)).toBe(0) })
  })
  scenario('電腦的視窗縮到手機大小，店蓋在卡片底下時也停住（第 1833 項）', ({ then, and }) => {
    then('時鐘、薪水、炭火都不走', () => { expect(gameSpeed(1, false, false, true)).toBe(0); expect(gameSpeed(2, false, false, true)).toBe(0) })
    and('放大後照原本的速度接著跑', () => { expect(gameSpeed(2, false, false, false)).toBe(2) })
  })
  scenario('獨立的店面編輯器不顯示「遊戲暫停」', ({ then }) => {
    then('editor.html 一直在開發者模式，不需要每次都說', () => { expect(pauseTagShown(true, true)).toBe(false) })
  })
})
