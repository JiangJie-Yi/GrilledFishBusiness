import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { gameSpeed, pauseTagShown } from '@/game/world/pause'
import { gameWatch } from '@/app/timing'
import { GAME_SPEED } from '@/scene/kit/speed'

afterEach(() => { vi.restoreAllMocks(); GAME_SPEED.value = 1 })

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
  scenario('打烊後員工走回家，最多等 40 秒：遊戲停著的時間不算（第 1833 項）', ({ given, when, then, and }) => {
    /** `s` seconds of the wall's clock, looked at every 0.3 s as the closing does */
    const pass = (w: Record<string, any>, s: number) => { for (let i = 0; i < Math.round(s / 0.3); i++) { w.now += 300; w.gone = w.watch.gone() } }
    given('員工剛出發', (w) => { w.now = 5000; vi.spyOn(performance, 'now').mockImplementation(() => w.now); GAME_SPEED.value = 2; w.watch = gameWatch() })
    when('走了 6 秒，視窗縮小一分鐘，放大再走 3 秒', (w) => { pass(w, 6); GAME_SPEED.value = gameSpeed(2, false, false, true); pass(w, 60); GAME_SPEED.value = gameSpeed(2, false, false, false); pass(w, 3) })
    then('只算走了 9 秒，店不會在他們走到一半時關掉', (w) => { expect(w.gone).toBe(9000) })
    when('有人先喝一杯才走', (w) => { w.watch.again(); pass(w, 1.5) })
    then('從喝完重新算', (w) => { expect(w.gone).toBe(1500) })
  })
})
