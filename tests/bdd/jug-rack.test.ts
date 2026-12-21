import { expect } from 'vitest'
import { RACK_FOOT, RACK_MOST, RACK_PLACES, rackBack, rackEmpties, rackFits, rackFull, rackNext } from '@/game/stock/jugRack'
import { JUG, JUG_PACK, JUG_START, jugRestock } from '@/game/stock/jugStock'
import { RACK_HELD, RACK_S, RACK_STEP, SWAP, rackAt, rackPose } from '@/game/staff/jugSwap'
import { tipIn } from '@/data/tipText'
import { feature, scenario } from './bdd'

// (item 1810, the owner's 「倉庫若有飲水機水桶，要實際畫上，然後記得，只要是可以互動的物件，均有邊線。」)
// (the staff's size in the room, a bottle's height and radius in the room: guestbar/fixedSizes, waterDispenser.glb at DISP_SCALE)
const STAFF = 0.8227, H = 0.33, R = 0.1076
type P = [number, number]
type Box = { name: string; out: P; up: P }
/** a bottle at a moment of being taken off place `k`: its section's corners out from the wall and up (the room's), and him: how far out he stands */
function at(k: number, t: number) {
  const y = RACK_PLACES[k].y, p = rackAt(rackPose(), t, y / STAFF, R / STAFF), b = p.bottle
  const lay = RACK_FOOT + H / 2, stand = lay + p.stand * STAFF
  const mid: P = [stand - b.at[2] * STAFF, b.at[1] * STAFF]
  // (his +z is toward the wall: the neck's way out from it, and up)
  const neck: P = [-Math.sin(b.turn), Math.cos(b.turn)], side: P = [neck[1], -neck[0]]
  const corners = ([[1, 1], [1, -1], [-1, -1], [-1, 1]] as const).map(([a, c]): P => [mid[0] + (neck[0] * a * H) / 2 + side[0] * c * R, mid[1] + (neck[1] * a * H) / 2 + side[1] * c * R])
  return { p, mid, neck, side, corners, stand }
}
/** how far apart a turned rectangle and an upright box are along the axis that parts them most (under 0: into each other by that) */
function gap(q: ReturnType<typeof at>, b: Box) {
  const box: P[] = [[b.out[0], b.up[0]], [b.out[1], b.up[0]], [b.out[1], b.up[1]], [b.out[0], b.up[1]]]
  let best = -Infinity
  for (const n of [[1, 0], [0, 1], q.neck, q.side] as P[]) {
    const of = (v: P[]) => { const d = v.map((c) => c[0] * n[0] + c[1] * n[1]); return [Math.min(...d), Math.max(...d)] }
    const [a0, a1] = of(q.corners), [b0, b1] = of(box)
    best = Math.max(best, a0 - b1, b0 - a1)
  }
  return best
}
/** what's by each place's way out: its own bars, the other tier's, the bottle in it, the crates on the floor (blender/jugrack.py; the store room as it stands) */
const OVER_BARS: Box = { name: '上層的橫桿', out: [0.03, 0.272], up: [0.7147, 0.7307] }, UNDER_BARS: Box = { name: '下層的橫桿', out: [0.03, 0.272], up: [0.4497, 0.4657] }
const UNDER_JUG: Box = { name: '下層的水桶', out: [0.012, 0.278], up: [0.4724, 0.6876] }
const CRATES: Box = { name: '兩層的牛奶箱', out: [0, 0.3], up: [0, 0.5] }, CRATE: Box = { name: '一層的牛奶箱', out: [0, 0.31], up: [0, 0.25] }
const BY: Box[][] = [[OVER_BARS, CRATES], [OVER_BARS, CRATES, UNDER_JUG], [OVER_BARS, CRATE, UNDER_JUG], [UNDER_BARS, OVER_BARS, CRATE]]
const TIMES = Array.from({ length: Math.round(RACK_S * 120) + 1 }, (_, i) => i / 120)

feature('倉庫的水桶架：庫存幾桶，就真的擺幾桶', () => {
  scenario('庫存幾桶，架上就擺幾桶；倉儲抱走一桶，架上馬上少一桶', ({ given, then, and }) => {
    given('新開的店有 2 桶備用', () => { expect(JUG_START).toBe(2) })
    then('架上擺 0、1、2、3、4 桶，跟庫存一樣', () => { expect([0, 1, 2, 3, 4].map((n) => rackFull(n))).toEqual([0, 1, 2, 3, 4]) })
    and('抱在手上、還沒換上去的那一桶，架上已經沒有了', () => { expect(rackFull(2, 1)).toBe(1) })
    and('換上去、庫存扣掉以後，架上的數量不變', () => { expect(rackFull(1)).toBe(rackFull(2, 1)) })
    and('拿的是最後放上去的那一桶', () => { expect(rackNext(2)).toBe(1); expect(rackNext(0)).toBe(-1) })
  })
  scenario('換下來的空桶放回架上，等下次送水時收走', ({ given, when, then, and }) => {
    given('2 桶備用，換掉一桶', (w) => { w.stock = 1; w.empties = 0 })
    when('空桶放回架上', (w) => { w.at = rackBack(w.stock as number, w.empties as number); w.empties = (w.empties as number) + 1 })
    then('放在另一頭（下層），不佔滿桶的位子', (w) => { expect(w.at).toBe(RACK_MOST - 1) })
    and('再換一桶，空桶往上放一格，原本那個不用搬', () => { expect(rackBack(0, 1)).toBe(RACK_MOST - 2) })
    and('不管怎麼換，滿的跟空的不會疊在同一格', () => {
      for (let stock = 0; stock <= RACK_MOST; stock++) for (let e = 0; e + stock <= RACK_MOST; e++) {
        const k = rackBack(stock, e)
        if (stock + e === RACK_MOST) expect(k).toBe(-1)
        else { expect(k).toBeGreaterThanOrEqual(stock); expect(k).toBeLessThan(RACK_MOST - e) }
      }
    })
    and('新的水送來，空桶一起收走', () => { expect(rackEmpties(2, 0, 2)).toBe(0) })
    and('只是又用掉一桶，空桶還在', () => { expect(rackEmpties(1, 2, 1)).toBe(1) })
  })
  scenario('架上最多 4 桶，放不下就不能再訂', ({ then, and }) => {
    then('2 桶的時候還能訂一組（2 桶），不能訂兩組', () => { expect(rackFits(2, 1)).toBe(true); expect(rackFits(2, 2)).toBe(false) })
    and('空的時候可以一次訂兩組', () => { expect(rackFits(0, 2)).toBe(true) })
    and('3 桶、4 桶就不能再訂了', () => { expect(rackFits(3, 1)).toBe(false); expect(rackFits(4, 1)).toBe(false) })
    and('倉儲自己訂的一組，架上一定放得下', () => {
      for (let n = 0; n <= RACK_MOST; n++) for (const o of jugRestock({ [JUG]: n })) expect(rackFits(n, o.n / JUG_PACK.jugs)).toBe(true)
    })
  })
  scenario('從架上抱下來的一路，水桶不碰到架子、下層的水桶、牛奶箱，也不碰到他自己的臉', ({ then, and }) => {
    then('四個位子，從抽出來到抱在手上，每一刻都沒有碰到', () => {
      RACK_PLACES.forEach((_, k) => {
        for (const t of TIMES) {
          if (t < RACK_HELD) continue
          const q = at(k, t)
          for (const b of BY[k]) expect(gap(q, b), `第 ${k} 格 ${t.toFixed(2)} 秒：${b.name}`).toBeGreaterThan(0)
          // (and the lower one's neck (0.03 round, out to 0.342), from beside it: stood up by then, round both)
          if (k !== 1 && k !== 2) continue
          const foot = Math.min(...q.corners.map((c) => c[1]))
          if (foot < 0.61) expect(Math.hypot(RACK_PLACES[k].x - RACK_PLACES[3].x, Math.max(0, q.mid[0] - 0.342)) - R - 0.03, `第 ${k} 格 ${t.toFixed(2)} 秒：下層的瓶口`).toBeGreaterThan(0.01)
        }
      })
    })
    and('桶口離他的臉（頭中心 0.8 高、半徑 0.27）一直有 3 公分以上', () => {
      RACK_PLACES.forEach((_, k) => {
        for (const t of TIMES) {
          if (t < RACK_HELD) continue
          // (its neck: 0.024 round, his frame's units; the shoulder's corner is rounded off well inside the section)
          const b = rackAt(rackPose(), t, RACK_PLACES[k].y / STAFF, R / STAFF).bottle, n = H / 2 / STAFF
          const tip: P = [b.at[2] + n * Math.sin(b.turn), b.at[1] + n * Math.cos(b.turn)]
          expect((Math.hypot(tip[0], tip[1] - 0.8) - 0.27 - 0.03) * STAFF, `第 ${k} 格 ${t.toFixed(2)} 秒`).toBeGreaterThan(0.03)
        }
      })
    })
    and('他退後的時候背不碰到冰箱（牆面到冰箱背 1.1，他站的位置離牆不超過 0.83）', () => {
      RACK_PLACES.forEach((_, k) => { for (const t of TIMES) if (t >= RACK_STEP) expect(at(k, t).stand).toBeLessThan(0.83) })
    })
  })
  scenario('拿水桶的動作連續，手搆得到，最後就是平常抱著走的姿勢', ({ then, and }) => {
    then('水桶的位置、角度每 1/120 秒只動一點點', () => {
      RACK_PLACES.forEach((pl) => {
        let was: number[] | null = null
        for (const t of TIMES) {
          const p = rackAt(rackPose(), t, pl.y / STAFF, R / STAFF), now = [...p.bottle.at, p.bottle.turn * 0.2, p.stand, p.lean]
          if (was) now.forEach((v, i) => expect(Math.abs(v - was![i])).toBeLessThan(0.03))
          was = now
        }
      })
    })
    and('兩隻手都在肩膀 0.7 以內', () => {
      RACK_PLACES.forEach((pl) => {
        for (const t of TIMES) {
          const h = rackAt(rackPose(), t, pl.y / STAFF, R / STAFF).hands
          if (h) expect(Math.hypot(h.left[0] + 0.2, h.left[1] - 0.5, h.left[2] - 0.05)).toBeLessThan(0.7)
        }
      })
    })
    and('一開始躺在架上、口朝他；最後直立在手上', () => {
      const a = rackAt(rackPose(), RACK_HELD, 1, 0.13), at0 = [...a.bottle.at], turn = a.bottle.turn, b = rackAt(rackPose(), RACK_S, 1, 0.13)
      expect(turn).toBeCloseTo(-Math.PI / 2, 6)
      expect(at0[1]).toBeCloseTo(1, 6)
      expect(b.bottle.at).toEqual([...SWAP.carry])
      expect(b.bottle.turn).toBeCloseTo(0, 9)
      expect(b.lean).toBeCloseTo(0, 9)
    })
  })
  scenario('指到架子的說明，三種語言都有', ({ then }) => {
    then('備用幾桶、空桶幾個、沒有了要訂水', () => {
      const hint = '備用 1 桶｜空桶 1 個，下次送水時收走｜點一下看耗材'
      expect(tipIn('備用桶裝水', 'ja')).toBe('予備のウォーターボトル')
      expect(tipIn('備用桶裝水', 'en')).toBe('Spare water bottles')
      for (const lang of ['ja', 'en'] as const) for (const s of [hint, '沒有備用桶了：點一下訂水']) expect(tipIn(s, lang)).not.toMatch(/桶|點一下/)
    })
  })
})
