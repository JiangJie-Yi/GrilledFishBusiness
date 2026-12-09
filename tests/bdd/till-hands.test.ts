import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { keepsHands, tillReach } from '@/game/staff/tillHands'

feature('收銀員的手只在坐在收銀台時伸向收銀台的東西，下班起身就跟著她走（第 1396 項）', () => {
  scenario('坐在收銀台做事，手伸到正在做的東西', ({ then, and }) => {
    then('遞外帶袋時手在袋子的提把，就算同時有人在結帳', () => {
      expect(tillReach({ seated: true, give: 0.5, paying: true, prep: false })).toBe('bag')
      expect(keepsHands('bag')).toBe(false)
    })
    and('找零時手在錢櫃與找零盤，兩隻手各守自己那一邊', () => {
      expect(tillReach({ seated: true, give: 0, paying: true, prep: false })).toBe('pay')
      expect(keepsHands('pay')).toBe(true)
    })
    and('開店前整理收銀台時手在收銀台上', () => {
      expect(tillReach({ seated: true, give: 0, paying: false, prep: true })).toBe('prep')
    })
    and('沒事做時手回到自己身上', () => {
      expect(tillReach({ seated: true, give: 0, paying: false, prep: false })).toBe(null)
    })
  })
  scenario('起身離開收銀台，不管剛才在做什麼，手都不留在收銀台', ({ given, when, then, and }) => {
    let r: ReturnType<typeof tillReach>[] = []
    given('收店那一刻她可能正在遞外帶袋、找零或整理收銀台', () => {})
    when('她從收銀椅起身，下班走去門口或樓上', () => {
      r = []
      for (const give of [0, 0.5, 1]) for (const paying of [false, true]) for (const prep of [false, true]) r.push(tillReach({ seated: false, give, paying, prep }))
    })
    then('手不再伸向收銀台的任何東西', () => { expect(r.every((x) => x === null)).toBe(true) })
    and('兩隻手也不再各守收銀台的一邊', () => { expect(r.some((x) => keepsHands(x))).toBe(false) })
  })
})
