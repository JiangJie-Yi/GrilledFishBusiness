import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { emptyTable, openedFresh, type OrderTables } from '@/game/kitchen/dayOrders'

// (item 1187, the owner's 「才一開店烤爐上就一堆東西，有點奇怪」「會不會是昨天剩下的，檢查一下」)
feature('開店時烤爐不會有昨天的單（第 1187 項）', () => {
  scenario('前一天賣了一堆，隔天一開店，客人的點單表是空的', ({ given, when, then, and }) => {
    given('昨天客人點了 12 份鯖魚、30 份雞肉串，試做檯上放著 2 份香魚', (w) => {
      w.t = { open: { grilledfish: { Mackerel: 12, Yakitori: 30 } }, closed: { grilledfish: { ExtraFish: 2 } } } as OrderTables
    })
    when('今天開店', (w) => { w.next = openedFresh(w.t, ['grilledfish']) })
    then('客人的點單表沒有任何一份（烤爐不會把昨天的單再烤一次）', (w) => {
      expect(w.next.open).toEqual({ grilledfish: {} })
    })
    and('試做檯上的東西照老闆留的樣子', (w) => { expect(w.next.closed).toEqual({ grilledfish: { ExtraFish: 2 } }) })
  })
  scenario('空的點單表每道菜都有，只是沒東西', ({ then }) => {
    then('每道菜一張空的', () => { expect(emptyTable(['grilledfish', 'other'])).toEqual({ grilledfish: {}, other: {} }) })
  })
})
