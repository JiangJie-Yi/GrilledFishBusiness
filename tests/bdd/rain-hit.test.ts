import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { HITS, RIBS, beadsOf, eavesOf, hopHigh, hopOf, layFace, liftOff, overThem, rainMap, ribAngle, ringOf, runsOf, squareAt, type Rained, type RainMap } from '@/game/world/rainHit'

// (item 1929, the owner's 「撐傘的時候，雨滴打在雨衣、傘或著人身上的時候都會有不同的感覺」「打在這些物件也會有不同變化」)
const ALL = Object.keys(HITS) as Rained[]
/** how high its beads hop, in the hardest rain, on the whole */
const high = (on: Rained) => (HITS[on].beads ? hopHigh(hopOf(on, 1, 0.5)) : 0)
/** a level lid (two triangles), its front `low` lower than its back, on the map as thing `i` */
function lid(m: RainMap, i: number, x: [number, number], z: [number, number], y: number, low = 0) {
  const f = y - low
  layFace(m, i, x[0], y, z[0], x[1], y, z[0], x[1], f, z[1])
  layFace(m, i, x[0], y, z[0], x[1], f, z[1], x[0], f, z[1])
}

feature('雨滴打在不同的東西上，濺起來的樣子各不相同（第 1929 項）', () => {
  scenario('傘布繃著、塑膠蓋是空心的、雨衣軟軟掛著、人身上會滲進去、石頭又硬又會吸水', ({ then, and }) => {
    then('彈得最高的是塑膠蓋，再來是傘布，木頭與雨衣低，石頭上最低', () => {
      expect(high('plastic')).toBeGreaterThan(high('cloth') * 1.5)
      expect(high('cloth')).toBeGreaterThan(high('wood') * 1.5)
      expect(high('cloth')).toBeGreaterThan(high('vinyl') * 1.5)
      for (const on of ['wood', 'vinyl'] as const) expect(high(on)).toBeGreaterThan(high('stone'))
    })
    and('打在沒有遮的人身上不彈、也沒有水圈：滲進衣服和頭髮裡', () => {
      expect(HITS.bare.ring).toBe(0)
      for (const u of [0, 0.5, 0.99]) expect(beadsOf('bare', 1, u)).toBe(0)
    })
    and('雨衣上沒有水圈，彈起來的只有一顆、滾下去；傘布上有小水圈，一次彈開兩三顆', () => {
      expect(HITS.vinyl.ring).toBe(0)
      expect(beadsOf('vinyl', 1, 0.5)).toBe(1)
      expect(HITS.cloth.ring).toBeGreaterThan(0)
      expect(beadsOf('cloth', 1, 0.9)).toBeGreaterThanOrEqual(2)
    })
    and('石頭上的水圈最大、最散，塑膠蓋次之，木頭與傘布的小', () => {
      const r = (on: Rained) => ringOf(on, 1)
      expect(r('stone')).toBeGreaterThan(r('plastic'))
      expect(r('plastic')).toBeGreaterThan(r('cloth'))
      expect(r('plastic')).toBeGreaterThan(r('wood'))
    })
    and('沒有兩樣是一模一樣的', () => {
      const looks = ALL.map((on) => JSON.stringify([HITS[on].ring, HITS[on].beads, HITS[on].hop]))
      expect(new Set(looks).size).toBe(ALL.length)
    })
  })
  scenario('也跟著雨量變：雨越大彈得越高、濺得越多，水圈越大，從邊緣滴下來的越快', ({ then, and }) => {
    then('毛毛雨時每一樣都比豪雨小', () => {
      for (const on of ALL) if (HITS[on].beads) {
        expect(hopOf(on, 0.1, 0.5)).toBeLessThan(hopOf(on, 1, 0.5))
        const many = (k: number) => Array.from({ length: 100 }, (_, u) => beadsOf(on, k, u / 100)).reduce((a, b) => a + b, 0)
        expect(many(0.1)).toBeLessThan(many(1))
      }
      for (const on of ALL) if (HITS[on].ring) expect(ringOf(on, 0.1)).toBeLessThan(ringOf(on, 1))
    })
    and('沒有濕就不滴；一把傘在豪雨裡一秒滴十幾滴', () => {
      expect(runsOf('cloth', 0.324, 0)).toBe(0)
      expect(runsOf('cloth', Math.PI * 0.3213 ** 2, 1)).toBeGreaterThan(12)
      expect(runsOf('cloth', Math.PI * 0.3213 ** 2, 1)).toBeLessThan(20)
    })
  })
  scenario('傘上的水沿著傘骨流，從八個傘尖滴下來，不是整圈亂滴', ({ then }) => {
    then('八個方向平均分開，跟著傘轉', () => {
      const at = Array.from({ length: RIBS }, (_, i) => ribAngle(i, 0.3))
      expect(at[0]).toBeCloseTo(0.3)
      for (let i = 1; i < RIBS; i++) expect(at[i] - at[i - 1]).toBeCloseTo(Math.PI / 4)
    })
  })
})

feature('雨落在垃圾桶、看板、石燈籠上，不穿過去（第 1929 項）', () => {
  scenario('從上面看，每一格最高的是什麼、有多高', ({ given, then, and, when }) => {
    given('地面上一個蓋子在 0.6 高、前緣低 6 公分，旁邊一個更矮的盒子有一半在它下面', (w) => {
      w.m = rainMap([0, 2], [0, 1], 0.05)
      lid(w.m, 1, [0.2, 1], [0.2, 0.7], 0.6, 0.06)
      lid(w.m, 2, [0.8, 1.4], [0.3, 0.6], 0.3)
    })
    then('蓋子上的雨停在蓋子的高度（前面低、後面高），蓋子外面照樣落到地上', (w) => {
      const m = w.m as RainMap, at = (x: number, z: number) => { const q = squareAt(m, x, z); return [m.on[q], m.top[q]] as const }
      expect(at(0.5, 0.26)[0]).toBe(1)
      expect(at(0.5, 0.26)[1]).toBeGreaterThan(at(0.5, 0.66)[1])
      expect(at(0.5, 0.66)[1]).toBeGreaterThan(0.53)
      expect(at(0.1, 0.5)[0]).toBe(0)
      expect(squareAt(m, -0.1, 0.5)).toBe(-1)
    })
    and('兩個重疊的地方以高的為準；矮的只有露出來的那一半淋得到', (w) => {
      const m = w.m as RainMap
      expect(m.on[squareAt(m, 0.9, 0.45)]).toBe(1)
      expect(m.on[squareAt(m, 1.2, 0.45)]).toBe(2)
    })
    when('把蓋子搬走', (w) => liftOff(w.m, 1))
    then('那裡的雨又落到地上', (w) => { const m = w.m as RainMap; expect(m.on[squareAt(m, 0.5, 0.5)]).toBe(0) })
  })
  scenario('蓋子上的水往低的一邊流，從那一邊滴下來', ({ given, then, and }) => {
    given('一個前緣低 6 公分的蓋子', (w) => { w.m = rainMap([0, 2], [0, 1], 0.05); lid(w.m, 1, [0.2, 1], [0.2, 0.7], 0.6, 0.06); w.e = eavesOf(w.m, 1, 0) })
    then('滴水的地方在前緣外面一點點（最前面的兩個角旁邊也有一點），後面一滴都沒有', (w) => {
      expect(w.e.eaves.length).toBeGreaterThan(8)
      for (const e of w.e.eaves) { expect(e.z).toBeGreaterThan(0.6); expect(e.z).toBeLessThan(0.76); expect(e.y).toBeLessThan(0.56) }
      expect(w.e.eaves.filter((e: { z: number }) => e.z > 0.69).length / w.e.eaves.length).toBeGreaterThan(0.7)
    })
    and('整條前緣都會滴，不是只有一個角', (w) => {
      const xs = w.e.eaves.map((e: { x: number }) => e.x)
      expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.65)
    })
    and('淋到雨的面積跟蓋子差不多大', (w) => { expect(w.e.area).toBeGreaterThan(0.36); expect(w.e.area).toBeLessThan(0.44) })
  })
  scenario('平的蓋子四邊都會滴；底下的輪子、底座太低，不算滴水的地方', ({ given, then }) => {
    given('一個平的蓋子，底下有比它大一圈、貼近地面的底座', (w) => {
      w.m = rainMap([0, 2], [0, 1], 0.05)
      lid(w.m, 1, [0.4, 0.9], [0.3, 0.7], 0.6)
      lid(w.m, 1, [0.3, 1], [0.2, 0.8], 0.1)
      w.e = eavesOf(w.m, 1, 0)
    })
    then('四邊都有，高度都在蓋子的邊上', (w) => {
      const { eaves } = w.e as { eaves: { x: number; y: number; z: number }[] }
      for (const e of eaves) expect(e.y).toBeGreaterThan(0.55)
      expect(eaves.some((e) => e.x < 0.4) && eaves.some((e) => e.x > 0.9) && eaves.some((e) => e.z < 0.3) && eaves.some((e) => e.z > 0.7)).toBe(true)
    })
  })
  scenario('人也是：雨停在頭頂與肩膀的高度，不穿過去', ({ then }) => {
    then('正上方最高，越往外越低，超出身體就照樣落地', () => {
      const c = { x: 1, y: 1.5, z: 1, r: 0.3, drop: 0.4 }
      expect(overThem(c, 1, 1)).toBe(1.5)
      expect(overThem(c, 1.2, 1)!).toBeLessThan(1.5)
      expect(overThem(c, 1.31, 1)).toBe(null)
    })
  })
})
