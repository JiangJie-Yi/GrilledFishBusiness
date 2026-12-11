import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { STOOL_FREE_S, holdsStool } from '@/game/guests/stoolHold'

// (item 1469, the owner's, 2026-12-11: 「目前每天支出費用很高昂，查驗一下，讓自動流程可以更順。」)
feature('客人起身離座，座位就讓給長凳上等的下一位（第 1469 項）', () => {
  scenario('坐著、走過來、去廁所或拿飲料的客人，座位還是他的', ({ then, and }) => {
    then('坐著的、剛進門走向座位的', () => {
      expect(holdsStool({ phase: 'sit', t: 600 })).toBe(true)
      expect(holdsStool({ phase: 'enter', t: 2 })).toBe(true)
    })
    and('去廁所、洗手、走回來的', () => {
      for (const phase of ['wcGo', 'wcIn', 'wcWash', 'wcBack']) expect(holdsStool({ phase, t: 30 })).toBe(true)
    })
  })
  scenario('吃完起身要走：剛站起來還佔著，走開幾步就讓出來', ({ then, but }) => {
    then('剛站起來、還在座位旁', () => {
      expect(holdsStool({ phase: 'leave', t: 0 })).toBe(true)
      expect(holdsStool({ phase: 'leave', t: STOOL_FREE_S - 0.1 })).toBe(true)
    })
    but('走開幾步、去櫃檯結帳、穿鞋、出門的路上，就不佔了', () => {
      expect(holdsStool({ phase: 'leave', t: STOOL_FREE_S })).toBe(false)
      expect(holdsStool({ phase: 'leave', t: 40 })).toBe(false)
    })
  })
})
