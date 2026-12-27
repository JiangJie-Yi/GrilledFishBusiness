import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BLESS_MS, offering, POUR_S } from '@/game/play/omiki'

const at = (s: number) => offering(s * 1000)

feature('神龕的祝福在金光跳出的那一瞬間才開始（第 2020 項）', () => {
  scenario('供上御神酒，酒還在倒的時候沒有祝福', ({ given, when, then, and }) => {
    given('還沒供酒', () => { expect(offering(null)).toEqual({ on: false, lit: false, left: 0 }) })
    when('點了神龕，三杯酒正在倒', (w) => { w.early = [0, 1, 2, POUR_S - 0.01].map(at) })
    then('酒已經供上了', (w) => { for (const o of w.early) expect(o.on).toBe(true) })
    and('祝福還沒開始：客人不會先變多，卡片也不會先跳出來', (w) => { for (const o of w.early) { expect(o.lit).toBe(false); expect(o.left).toBe(0) } })
  })
  scenario('金光跳出的那一瞬間，祝福開始，整整三分鐘', ({ given, when, then, and }) => {
    given('三杯酒剛倒完', (w) => { w.now = at(POUR_S) })
    when('金光跳出來', (w) => { w.lit = w.now.lit })
    then('祝福在同一刻開始', (w) => { expect(w.lit).toBe(true) })
    and('從那一刻起算整整三分鐘，倒酒的時間不算在裡面', (w) => { expect(w.now.left).toBe(BLESS_MS); expect(BLESS_MS).toBe(180000) })
    and('差一點點三分鐘還在，三分鐘一到就結束', () => {
      expect(offering(POUR_S * 1000 + BLESS_MS - 1).lit).toBe(true)
      expect(offering(POUR_S * 1000 + BLESS_MS)).toEqual({ on: false, lit: false, left: 0 })
    })
  })
})
