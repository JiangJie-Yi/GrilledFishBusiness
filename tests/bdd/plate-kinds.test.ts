import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { LOW_FULL, PLATES_ALL, RACK_FULL } from '@/game/service/plates'
import { LOW_SET, PLATE_KINDS, RACK_SET, RACK_SHOWS, layPlate, noPlates, pickKinds, plateStore, plateTotal, putKinds, rackShows, racksAtStart, stackHeights, stackOf, takeKinds,
  tallyOf } from '@/game/service/plateKinds'
import { plateFor, plateStep, type PlateKind } from '@/game/service/plateSize'

feature('櫃子裡放的就是會端出去的那幾種盤子', () => {
  scenario('兩座碗盤櫃與矮架一共還是原本那麼多個，四種都有', ({ then, and }) => {
    then(`碗盤櫃 ${RACK_FULL} 個、矮架 ${LOW_FULL} 個`, () => { expect(plateTotal(RACK_SET)).toBe(RACK_FULL); expect(plateTotal(LOW_SET)).toBe(LOW_FULL) })
    and('大皿、長角皿、丸皿、豆皿每一種兩邊都有', () => { for (const k of PLATE_KINDS) { expect(RACK_SET[k]).toBeGreaterThan(0); expect(LOW_SET[k]).toBeGreaterThan(0) } })
    and('客人點的菜會用到的盤子，櫃子裡都有那一種', () => {
      for (const o of [['Saury'], ['Shiitake'], ['NetMochi'], ['Saury', 'Shiitake', 'Corn']]) expect(RACK_SET[plateFor(o)]).toBeGreaterThan(0)
    })
  })
  scenario('拿走一個，櫃子裡就少那一種的一個', ({ given, when, then, and }) => {
    given('碗盤櫃是滿的', (w) => { w.s = plateStore(RACK_SET) })
    when('拿走兩個大皿、一個長角皿', (w) => { takeKinds(w.s, ['wide', 'wide', 'long']) })
    then('大皿少兩個、長角皿少一個，其他不變', (w) => { expect(w.s.kinds).toEqual({ ...RACK_SET, wide: RACK_SET.wide - 2, long: RACK_SET.long - 1 }) })
    and('看得到的也少兩個大皿、一個長角皿', (w) => {
      const [a, b] = rackShows(w.s.kinds)
      expect(a.wide + b.wide).toBe(2 * RACK_SHOWS.wide - 2)
      expect(a.long + b.long).toBe(2 * RACK_SHOWS.long - 1)
      expect(a.round + b.round).toBe(2 * RACK_SHOWS.round)
    })
    when('洗好搬回來', (w) => { putKinds(w.s, ['wide', 'wide', 'long'], RACK_FULL) })
    then('又是滿的', (w) => { expect(w.s.kinds).toEqual(RACK_SET); expect(plateTotal(rackShows(w.s.kinds)[1])).toBe(plateTotal(RACK_SHOWS)) })
  })
  scenario('架上看得到的不會比實際有的多，還有的時候也不會看起來全空', ({ then }) => {
    then('每一種從滿到零都對', () => {
      for (const k of PLATE_KINDS) for (let n = RACK_SET[k]; n >= 0; n--) {
        const [a, b] = rackShows({ ...RACK_SET, [k]: n }), seen = a[k] + b[k]
        expect(seen).toBeLessThanOrEqual(n)
        expect(seen).toBeGreaterThanOrEqual(Math.min(n, 3))
        expect(a[k]).toBeLessThanOrEqual(RACK_SHOWS[k])
        expect(b[k]).toBeLessThanOrEqual(RACK_SHOWS[k])
      }
    })
  })
})

feature('補盤子的人照客人點的菜拿', () => {
  scenario('裝盤處沒有大皿，等著出的兩份都要大皿', ({ given, when, then, and }) => {
    given('裝盤處剩一個丸皿', (w) => { w.have = { ...noPlates(), round: 1 } })
    when('去矮架拿 5 個', (w) => { w.got = pickKinds(5, LOW_SET, w.have, ['wide', 'round', 'wide']) })
    then('至少兩個大皿；丸皿已經有了，不為它多拿', (w) => { expect(tallyOf(w.got).wide).toBeGreaterThanOrEqual(2); expect(tallyOf(w.got).round).toBe(0) })
    and('拿了 5 個，大的在下面、小的在上面', (w) => { expect(w.got).toHaveLength(5); expect(w.got).toEqual(stackOf(tallyOf(w.got))) })
  })
  scenario('矮架上那一種沒有了，就拿別種補滿，不會少拿', ({ then }) => {
    then('要大皿但只有長角皿：拿長角皿', () => { expect(pickKinds(3, { ...noPlates(), long: 4 }, noPlates(), ['wide', 'wide'])).toEqual(['long', 'long', 'long']) })
  })
  scenario('矮架補滿後，四種的數量回到原本的樣子', ({ then }) => {
    then('少了什麼就補什麼', () => {
      const low = { ...LOW_SET, wide: LOW_SET.wide - 3, long: LOW_SET.long - 2 }
      expect(tallyOf(pickKinds(5, RACK_SET, low, [], LOW_SET))).toEqual({ ...noPlates(), wide: 3, long: 2 })
    })
  })
})

feature('裝盤時拿的就是那道菜要用的盤子', () => {
  scenario('盤堆裡有那一種', ({ given, when, then }) => {
    given('盤堆有大皿、長角皿、丸皿', (w) => { w.s = plateStore(tallyOf(['wide', 'long', 'round'])) })
    when('要一個長角皿', (w) => { w.ok = layPlate(w.s, 'long') })
    then('盤堆少的就是長角皿', (w) => { expect(w.ok).toBe(true); expect(w.s.kinds).toEqual(tallyOf(['wide', 'round'])) })
  })
  scenario('盤堆裡沒有那一種：跟最近的架子換一個，全店每一種的總數都不變', ({ given, when, then, and }) => {
    given('盤堆只有兩個丸皿，矮架是滿的', (w) => { w.s = plateStore(tallyOf(['round', 'round'])); w.low = plateStore(LOW_SET); w.rack = plateStore(RACK_SET) })
    when('要一個大皿', (w) => { layPlate(w.s, 'wide', [w.low, w.rack]) })
    then('盤堆剩一個；矮架少一個大皿、多一個丸皿', (w) => {
      expect(w.s.n).toBe(1)
      expect(w.low.kinds).toEqual({ ...LOW_SET, wide: LOW_SET.wide - 1, round: LOW_SET.round + 1 })
    })
    and('加上端出去的那個，還是原本的總數', (w) => { expect(w.s.n + w.low.n + w.rack.n + 1).toBe(PLATES_ALL + 2) })
  })
  scenario('盤堆空了就拿不到', ({ then }) => { then('等人補', () => { expect(layPlate(plateStore(noPlates()), 'wide', [plateStore(RACK_SET)])).toBe(false) }) })
})

feature('疊起來的盤子一個貼著一個', () => {
  scenario('大的在下面，每一個都比下面那個高一個疊距', ({ then }) => {
    then('照兩個盤子的形狀算', () => {
      const ks: PlateKind[] = ['wide', 'wide', 'long', 'round', 'mame'], h = stackHeights(ks)
      expect(h[0]).toBe(0)
      for (let i = 1; i < ks.length; i++) expect(h[i] - h[i - 1]).toBeCloseTo(plateStep(ks[i - 1], ks[i]), 6)
    })
  })
  scenario('一天開始：碗盤櫃少的就是水槽邊與瀝水籃裡那幾個', ({ then }) => {
    then('十個都從丸皿扣', () => { expect(plateTotal(racksAtStart(Array.from({ length: 10 }, (): PlateKind => 'round')))).toBe(RACK_FULL - 10) })
  })
})
