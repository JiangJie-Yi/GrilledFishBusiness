import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { VEG_STOCK } from '@/data/larder'
import { storageOf } from '@/data/storage'
import { storeOf } from '@/game/kitchen/chefFlow'
import { unitsShown } from '@/game/stock/pantry'

// (item 1196, the owner's, 2026-12-06: 「根菜木箱的冷藏蔬菜也改成對上庫存」)
feature('根菜木箱的冷藏蔬菜對上庫存（第 1196 項）', () => {
  scenario('地上的木箱與提籃只放常溫的菜', ({ given, then, and, but }) => {
    given('木箱與提籃裡每一種菜對到的庫存', (w) => { w.ids = Object.values(VEG_STOCK).filter((x): x is string => !!x) })
    then('每一種都是常溫保存的', (w) => { for (const id of w.ids) expect(storageOf(id), id).toBe('ambient') })
    and('根菜木箱裡是牛蒡', (w) => { expect(w.ids).toContain('Gobo') })
    but('紅蘿蔔、白蘿蔔、大蔥不在常溫的箱子裡', (w) => { for (const id of ['Carrot', 'Daikon', 'Negi']) expect(w.ids).not.toContain(id) })
  })
  scenario('紅蘿蔔、白蘿蔔、大蔥冷藏，廚師去料理台的冷藏格拿', ({ then }) => {
    then('三種都是冷藏，取料的地方是冷藏格', () => {
      for (const id of ['Carrot', 'Daikon', 'Negi']) {
        expect(storageOf(id), id).toBe('chilled')
        expect(storeOf(id), id).toBe('cubby')
      }
    })
  })
  scenario('冷藏格裡的根數照庫存：一份就一根，到平常的量就全部', ({ then, and }) => {
    then('六根紅蘿蔔：沒有 0 根、1 份 1 根、5 份 3 根、10 份 6 根', () => {
      expect(unitsShown(0, 6, 10)).toBe(0)
      expect(unitsShown(1, 6, 10)).toBe(1)
      expect(unitsShown(5, 6, 10)).toBe(3)
      expect(unitsShown(10, 6, 10)).toBe(6)
    })
    and('三根白蘿蔔：4 份 2 根、多過平常的量也只有 3 根', () => {
      expect(unitsShown(4, 3, 10)).toBe(2)
      expect(unitsShown(25, 3, 10)).toBe(3)
    })
  })
})
