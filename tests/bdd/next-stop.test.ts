import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { PREP_FROM } from '@/game/kitchen/hearthPrep'
import { OPEN_AT } from '@/game/world/hours'
import { DOORS_FROM, nextStop, skipsPrep } from '@/game/world/nextStop'

const at = (day: number, hh: number, mm = 0) => ({ day, minute: hh * 60 + mm })

feature('「前往下一個營業日」停在哪裡（第 327、2025 項）', () => {
  scenario('收店後按一下：到中午十二點半，老闆正要開始整理爐子', ({ then, and }) => {
    then('凌晨三點按，到同一天的 12:30', () => { expect(nextStop(at(4, 3))).toEqual(at(4, 12, 30)); expect(PREP_FROM).toBe(12 * 60 + 30) })
    and('午夜前就關店，到隔天的 12:30', () => expect(nextStop(at(4, 23))).toEqual(at(5, 12, 30)))
    and('第一天早上十點按，到當天的 12:30', () => expect(nextStop(at(1, 10))).toEqual(at(1, 12, 30)))
  })
  scenario('整理爐子的時候再按一下：直接到開店前半小時', ({ then, and }) => {
    then('十二點半到四點之間按，都到當天 16:00', () => { for (const [h, m] of [[12, 30], [14, 40], [15, 59]]) { expect(nextStop(at(4, h, m))).toEqual(at(4, 16)); expect(skipsPrep(at(4, h, m))).toBe(true) } })
    and('不會一按就跳過一整天', () => expect(nextStop(at(4, 13))!.day).toBe(4))
  })
  scenario('開店前最後半小時沒有這個按鈕：該開店了', ({ then, and }) => {
    then('16:00 到 16:29', () => { expect(DOORS_FROM).toBe(OPEN_AT - 30); expect(nextStop(at(4, 16))).toBeNull(); expect(nextStop(at(4, 16, 29))).toBeNull() })
    and('16:30 起還沒開店的話，又能到隔天', () => { expect(nextStop(at(4, 16, 30))).toEqual(at(5, 12, 30)); expect(skipsPrep(at(4, 16, 30))).toBe(false) })
  })
})
