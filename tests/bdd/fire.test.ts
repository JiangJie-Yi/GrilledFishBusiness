import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { afterCharcoal, canAddCharcoal, CHARCOAL_BOOST, CHARCOAL_COST, coalCharge, STICK_BOOST, STICK_COST, STICKS_PER_PORTION } from '@/game/money/economy'
import { type Along, heatNow, kindleStep, litShare } from '@/game/kitchen/kindle'

feature('火力與加炭', () => {
  scenario('火力還沒滿時可以加炭，火力會升高', ({ given, when, then }) => {
    given('火力 40%', (w) => { w.level = 0.4 })
    when('加一次炭', (w) => { w.can = canAddCharcoal(w.level); w.next = afterCharcoal(w.level) })
    then('可以加，火力升高一份', (w) => { expect(w.can).toBe(true); expect(w.next).toBeCloseTo(0.4 + CHARCOAL_BOOST, 6) })
  })

  scenario('火力超過 100% 之前最多加到 100%', ({ given, when, then }) => {
    given('火力 95%', (w) => { w.level = 0.95 })
    when('加一次炭', (w) => { w.next = afterCharcoal(w.level) })
    then('火力停在 100%', (w) => { expect(w.next).toBe(1) })
  })

  scenario('火力到 100% 就不能再加炭', ({ given, when, then, and }) => {
    given('火力已經 100%', (w) => { w.level = 1 })
    when('再想加炭', (w) => { w.can = canAddCharcoal(w.level); w.next = afterCharcoal(w.level) })
    then('不能加', (w) => { expect(w.can).toBe(false) })
    and('火力不變', (w) => { expect(w.next).toBe(1) })
  })

  scenario('搧風搧到 100% 以上時，也不能再加炭', ({ given, when, then }) => {
    given('火力被搧到 115%', (w) => { w.level = 1.15 })
    when('想加炭', (w) => { w.can = canAddCharcoal(w.level); w.next = afterCharcoal(w.level) })
    then('不能加，火力維持原樣', (w) => { expect(w.can).toBe(false); expect(w.next).toBe(1.15) })
  })
})

feature('用手一根一根添炭', () => {
  scenario('拖一根炭上火，火力只升一點點', ({ given, when, then }) => {
    given('火力 40%', (w) => { w.level = 0.4 })
    when('拖一根炭放上去', (w) => { w.next = afterCharcoal(w.level, STICK_BOOST) })
    then('火力升高一根的量，比一次一整份少', (w) => { expect(w.next).toBeCloseTo(0.4 + STICK_BOOST, 6); expect(STICK_BOOST).toBeLessThan(CHARCOAL_BOOST) })
  })
  scenario('火滿了也不能再加一根', ({ given, when, then }) => {
    given('火力 100%', (w) => { w.level = 1 })
    when('想再拖一根', (w) => { w.can = canAddCharcoal(w.level) })
    then('不能加', (w) => { expect(w.can).toBe(false) })
  })
})

feature('炭床滿了不會白花錢', () => {
  scenario('炭床已滿，一根都放不上去：不扣錢、火力不變', ({ given, when, then }) => {
    given('炭床已經放滿', (w) => { w.placed = 0 })
    when('按添炭（或主廚想加炭）', (w) => { w.r = coalCharge(w.placed) })
    then('費用 0、火力不升', (w) => { expect(w.r.cost).toBe(0); expect(w.r.boost).toBe(0) })
  })

  scenario('只放得下一部分：只付放上去的那幾根', ({ when, then, and }) => {
    when('一份本來 6～7 根，只放上 2 根', (w) => { w.part = coalCharge(2); w.full = coalCharge(STICKS_PER_PORTION) })
    then('一份的錢照原價', (w) => { expect(w.full.cost).toBe(CHARCOAL_COST) })
    and('2 根只付大約三分之一份', (w) => { expect(w.part.cost).toBeLessThan(CHARCOAL_COST / 2); expect(w.part.cost).toBeGreaterThan(0) })
  })

  scenario('手拿一根放上去照一根的價錢', ({ then }) => {
    then('一根 = STICK_COST，火力 + STICK_BOOST', () => { expect(coalCharge(1, true)).toEqual({ cost: STICK_COST, boost: STICK_BOOST }) })
  })
})

// (item 1943, the owner's 「木炭放下去，連噴燈都沒用就燃了?」) the fire's heat is its charcoal's own: as much of what's on the bed as is lit, and no number that climbs by itself
feature('火力就是燒起來的炭：沒點著的炭放再久，火力也不會自己升（第 1943 項）', () => {
  const black = (n: number) => Array.from({ length: n }, (_, k) => ({ along: [0, 0, 0] as Along, x: 0.1 * k, z: 0, yaw: 0, held: true }))
  scenario('冷爐放一份炭、不點火：炭床有炭了，火力還是 0', ({ given, when, then, and }) => {
    given('爐子是冷的，放上一份炭', (w) => { w.bed = afterCharcoal(0); w.sticks = black(6) })
    when('等十分鐘', (w) => { for (let k = 0; k < 600; k++) kindleStep(w.sticks, [], null, 1) })
    then('火力是 0', (w) => { expect(heatNow(w.bed, litShare(w.sticks))).toBe(0) })
    and('炭床上的炭還在', (w) => { expect(w.bed).toBeCloseTo(CHARCOAL_BOOST, 6) })
  })
  scenario('點著多少，火力就有多少，最多到炭床上的量', ({ given, when, then, and }) => {
    given('炭床 60%，六根炭', (w) => { w.bed = 0.6; w.sticks = black(6) })
    when('三根整根燒紅', (w) => { for (const c of w.sticks.slice(0, 3)) c.along = [1, 1, 1] })
    then('火力是一半：30%', (w) => { expect(heatNow(w.bed, litShare(w.sticks))).toBeCloseTo(0.3, 6) })
    and('全部燒紅時停在 60%，不會更高', (w) => { for (const c of w.sticks) c.along = [1, 1, 1]; expect(heatNow(w.bed, litShare(w.sticks))).toBeCloseTo(0.6, 6) })
  })
  scenario('炭燒掉或被水澆熄一些，火力立刻跟著降', ({ given, when, then }) => {
    given('整床燒紅，火力 80%', (w) => { w.bed = 0.8; w.sticks = black(6); for (const c of w.sticks) c.along = [1, 1, 1] })
    when('炭床只剩 50%', (w) => { w.heat = heatNow(0.5, litShare(w.sticks)) })
    then('火力馬上是 50%', (w) => { expect(w.heat).toBeCloseTo(0.5, 6) })
  })
})
