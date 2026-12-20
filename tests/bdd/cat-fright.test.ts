import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { FRIGHT, frightAt, frightCalmIn, frightRuns } from '@/game/world/catFright'
import { shelterNext } from '@/game/world/strayCats'
import { THUNDER_JOLT, strikeNow } from '@/scene/effects/lightning'
import { NEAR_FAR } from '@/game/world/weather'

feature('近雷時貓會嚇到（第 1720 項）', () => {
  scenario('只有近雷會嚇到貓，遠雷不理', ({ given, when, then }) => {
    given('記下目前聽到幾聲近雷', (w) => { w.n = THUNDER_JOLT.n })
    when('遠處打一個雷', () => { strikeNow(1000, Math.min(1, NEAR_FAR + 0.3)) })
    then('不算一聲會嚇到人和貓的雷', (w) => { expect(THUNDER_JOLT.n).toBe(w.n) })
    when('近處打一個雷', () => { strikeNow(2000, NEAR_FAR * 0.3) })
    then('多了一聲，響的時間在閃電之後', (w) => {
      expect(THUNDER_JOLT.n).toBe(w.n + 1)
      expect(THUNDER_JOLT.at).toBeGreaterThanOrEqual(2000)
    })
  })

  scenario('雷一響：先跳一下、毛立刻炸開、眨眼、耳朵往後，接著壓低，再跑去躲', ({ then, and }) => {
    then('雷響之前什麼都沒有', () => {
      const f = frightAt(-0.1)
      expect(f.hop + f.puff + f.blink + f.ears + f.low).toBe(0)
    })
    and('一響就跳起來、眼睛一閉', () => {
      expect(frightAt(FRIGHT.hop / 2).hop).toBeCloseTo(1, 5)
      expect(frightAt(FRIGHT.blink / 2).blink).toBeCloseTo(1, 5)
      expect(frightAt(FRIGHT.hop + 0.01).hop).toBe(0)
    })
    and('不到十分之一秒毛全炸開、耳朵全往後', () => {
      expect(frightAt(0.1).puff).toBe(1)
      expect(frightAt(0.1).ears).toBe(1)
    })
    and('跳完才壓低，先壓低再跑', () => {
      expect(frightAt(0.05).low).toBe(0)
      expect(frightAt(FRIGHT.lowAll).low).toBe(1)
      expect(frightRuns(FRIGHT.lowAll - 0.01)).toBe(false)
      expect(frightRuns(FRIGHT.run)).toBe(true)
      expect(FRIGHT.run).toBeGreaterThan(FRIGHT.lowAll)
    })
  })

  scenario('躲好以後：過一陣子毛順下來、耳朵回來，平靜了才探頭、慢慢出來', ({ given, then, and }) => {
    given('躲在屋簷下坐著，雨已經停很久了', (w) => { w.s = { t: 30, there: true, wet: false, dryFor: 999, most: 60 } })
    then('還在怕就不出來（雨停了也不探頭）', (w) => {
      expect(shelterNext('sit', { ...w.s, calm: frightCalmIn(3) })).toBe('sit')
      expect(shelterNext('peek', { ...w.s, calm: frightCalmIn(3) })).toBe('sit')
    })
    and('平靜下來才探頭', (w) => { expect(shelterNext('sit', { ...w.s, calm: frightCalmIn(FRIGHT.calm) })).toBe('peek') })
    and('毛、耳朵、身體在平靜之前就回來了', () => {
      const f = frightAt(FRIGHT.calm)
      expect(f.puff).toBe(0)
      expect(f.ears).toBe(0)
      expect(f.low).toBe(0)
      expect(frightAt(FRIGHT.puffHold - 0.5).puff).toBe(1)
    })
  })
})
