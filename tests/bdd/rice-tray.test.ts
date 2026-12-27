import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { TRAY_MAX, caseServes, trayWants, warmKama, emptyKama, setOn } from '@/game/kitchen/rice'

feature('三廚先捏好飯糰放進有蓋的木盒（店主要的，第 129 項；第 1972 項以前是竹盤）', () => {
  scenario('木盒沒滿、電鍋的飯煮好了，三廚才去捏', ({ then, and, but }) => {
    then('木盒裡 1 個、飯還有：去捏', () => { expect(trayWants(1, 10, warmKama())).toBe(true) })
    and('木盒滿了：不捏', () => { expect(trayWants(TRAY_MAX, 10, warmKama())).toBe(false) })
    but('電鍋還在煮或是空的：不捏', () => {
      expect(trayWants(0, 10, setOn())).toBe(false)
      expect(trayWants(0, 0, emptyKama())).toBe(false)
    })
  })
  scenario('點了飯糰，盒裡夠就從盒裡拿，不夠就全部現捏，盒裡的留給下一張單', ({ then, and }) => {
    then('盒裡 3 個、點 2 個：從盒裡拿', () => { expect(caseServes(3, 2)).toBe(true) })
    and('盒裡 1 個、點 1 個：從盒裡拿', () => { expect(caseServes(1, 1)).toBe(true) })
    and('盒裡 1 個、點 3 個：現捏', () => { expect(caseServes(1, 3)).toBe(false) })
    and('盒裡空的：現捏', () => { expect(caseServes(0, 2)).toBe(false) })
    and('沒人點：不去拿', () => { expect(caseServes(3, 0)).toBe(false) })
  })
})
