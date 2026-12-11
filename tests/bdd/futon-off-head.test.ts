import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { OFF_S, OFF_TOTAL, PILLOW_UP, STOP_S, STRAIGHT_S, TURN_BACK, UP_LEAN, WALK_RAMP, edgeUp, faceRound, offBeat, pillowLeft, turnRound, turnStep, upLean, walkAlong } from '@/game/staff/layFromHead'
import { FOLD_BACK } from '@/game/staff/futonBow'
import { LAY_S, RISE_S, riseBeat } from '@/game/staff/bossStamina'
import { FUTON } from '@/shops/grill/bar'

// (item 1489, the owner's 「不准穿模」 after item 1475's) of a morning up off his futon toward its foot, over the quilt folded there, his hips
// went 14 cm through it, 3.7 under the mattress's top; called up as he lay down, the same. Off it at its head now, the way he got on
/** a frame at 60 a second (s) */
const DT = 1 / 60
/** the bar's units in the room's metres (the grill's scale) */
const M = 2
/** (measured, tests/e2e/_lay1489.mjs outside git: the room's metres along the futon from its foot) where he stands where he sits (his feet,
 * stood up off it), and how far the quilt's fold comes along it from its foot */
const STAND_AT = 0.943, FOLD_END = 0.49
/** (measured) his round middle at the quilt's height (0.24 m over the mattress): out to his sides, before him (item 1378's LAY_FRONT at 0.22
 * to 0.26 m up), behind him (the most of all of him behind his feet, his back at any height: more than at that height) */
const SIDE = 0.6, FRONT = 0.39, BACK = 0.58
/** how quickly he turns on his ways at the most (rad a second: shops/grill/staff/commuteWalk's TURN_RATE) */
const TURN_RATE = 6
/** how far his round middle reaches toward the futon's foot, turned `th` from facing it (0 facing it, PI his back to it) */
const reach = (th: number) => Math.hypot((Math.cos(th) >= 0 ? FRONT : BACK) * Math.cos(th), SIDE * Math.sin(th))
/** the most a frame of `f` turns him, at `fps`, over `T` s (rad a second) */
const mostRate = (f: (k: number) => number, T: number) => {
  let most = 0
  for (let t = 0; t < T; t += DT / 10) most = Math.max(most, (Math.abs(f(Math.min(1, (t + DT / 10) / T)) - f(t / T)) * Math.PI) / (DT / 10))
  return most
}

feature('老闆早上從被子頭那端下來（第 1489 項）', () => {
  scenario('起床的順序：在坐的地方站起來、轉身、走到被子頭外、轉回來面向被子', ({ then, and }) => {
    then('照順序一拍接一拍，最後面向被子', () => {
      const order = ['up', 'turn', 'walk', 'face']
      let was = 0
      for (let t = 0; t < OFF_TOTAL; t += DT) { const i = order.indexOf(offBeat(t).phase); expect(i).toBeGreaterThanOrEqual(was); was = i }
      expect(was).toBe(3)
      expect(offBeat(OFF_TOTAL + 1)).toEqual({ phase: 'face', k: 1 })
    })
    and('起床的「站起來」那一拍就是從頭端下來的時間，下來了才捲被子、抱起來', () => {
      expect(RISE_S.stand).toBeCloseTo(OFF_TOTAL, 12)
      expect(riseBeat(RISE_S.sit + OFF_TOTAL - 0.01).phase).toBe('stand')
      expect(riseBeat(RISE_S.sit + OFF_TOTAL + 0.01).phase).toBe('fold')
    })
  })

  scenario('轉身前先往頭端退一步：轉身的每一刻，身體朝腳端那邊離折好的掛被都還有 5 公分', ({ then, and }) => {
    then('在坐的地方原地轉，轉到側面時身體會蓋到掛被上', () => { expect(STAND_AT - SIDE).toBeLessThan(FOLD_END) })
    and('還沒開始轉就先退，轉到側面（一半）時已經退了六成以上', () => {
      expect(turnRound(0.1)).toBe(0)
      expect(turnStep(0.1)).toBeGreaterThan(0)
      let k = 0
      while (turnRound(k) < 0.5) k += 0.001
      expect(turnStep(k)).toBeGreaterThan(0.6)
    })
    and('轉完正好轉了半圈、退滿一步', () => { expect(turnRound(1)).toBe(1); expect(turnStep(1)).toBe(1) })
    and('每一刻都離掛被 5 公分以上', () => {
      for (let k = 0; k <= 1 + 1e-9; k += 0.005) {
        const at = STAND_AT + TURN_BACK * M * turnStep(k)
        expect(at - reach(Math.PI * turnRound(k)) - FOLD_END, `k ${k.toFixed(3)}`).toBeGreaterThan(0.05)
      }
    })
  })

  scenario('轉身不比走路時轉得快', ({ then, and }) => {
    then('在被子上轉身', () => { expect(mostRate(turnRound, OFF_S.turn)).toBeLessThanOrEqual(TURN_RATE) })
    and('走到被子頭外轉回來面向被子', () => { expect(mostRate(faceRound, OFF_S.face)).toBeLessThanOrEqual(TURN_RATE) })
  })

  scenario('站起來時往前傾得比以前少：站到七成時髖部離折好的掛被遠一點（以前 0.4 時進去 0.7 公分）', ({ then, and }) => {
    then('坐著、站直時不傾，中間傾得最多', () => {
      expect(upLean(0)).toBe(0)
      expect(upLean(1)).toBeCloseTo(0, 12)
      expect(upLean(0.5)).toBeCloseTo(UP_LEAN, 12)
      for (let k = 0; k <= 1 + 1e-9; k += 0.01) expect(upLean(k)).toBeLessThanOrEqual(UP_LEAN + 1e-12)
    })
    and('站到七成時比以前的 0.4 少傾 0.08 弧度以上', () => { expect(0.4 * Math.sin(0.7 * Math.PI) - upLean(0.7)).toBeGreaterThan(0.08) })
  })

  scenario('枕頭在他站起來時從頭端收走（跟晚上放下來倒過來，在他背後），轉身前就收好了', ({ then, and }) => {
    then('一開始還在，站起來的後半收走', () => {
      expect(pillowLeft(0)).toBe(1)
      expect(pillowLeft(PILLOW_UP)).toBe(1)
      expect(pillowLeft(1)).toBe(0)
    })
    and('一路只少不多', () => {
      let was = 1
      for (let k = 0; k <= 1 + 1e-9; k += 0.01) { const p = pillowLeft(k); expect(p).toBeLessThanOrEqual(was + 1e-12); was = p }
    })
    and('收走花的時間跟晚上放下來差不多（0.5 秒）', () => {
      const s = (1 - PILLOW_UP) * OFF_S.up
      expect(s).toBeGreaterThan(0.4)
      expect(s).toBeLessThan(0.6)
    })
  })

  scenario('從墊被頭端走下來，走到晚上鋪被子時站的地方', ({ then, and }) => {
    then('在墊被上踩在墊被上，到了站的地方回到地上（跟鋪被子時一樣高）', () => {
      expect(edgeUp(-0.3, FUTON.top)).toBe(FUTON.top)
      expect(edgeUp(FOLD_BACK, FUTON.top)).toBe(0)
    })
    and('走完正好到，一路往前', () => {
      expect(walkAlong(OFF_S.walk, OFF_S.walk)).toBe(1)
      let was = 0
      for (let t = 0; t <= OFF_S.walk + 1e-9; t += DT) { const g = walkAlong(t, OFF_S.walk); expect(g).toBeGreaterThanOrEqual(was - 1e-12); was = g }
    })
    and('走得跟晚上走上去差不多快（差不到 15%）', () => {
      const night = (FUTON.L + FOLD_BACK - STAND_AT / M) / (LAY_S.step - STRAIGHT_S - STOP_S - WALK_RAMP)
      const morning = (FUTON.L + FOLD_BACK - STAND_AT / M - TURN_BACK) / (OFF_S.walk - WALK_RAMP)
      expect(Math.abs(morning / night - 1)).toBeLessThan(0.15)
    })
  })

  scenario('轉回來面向被子以後才彎腰捲被子：走路的前傾已經收掉，彎腰從那裡接下去', ({ then }) => {
    then('走路的前傾 0.09（Boss.tsx 每秒收 8 倍，每秒 60 格、30 格）轉完剩不到 0.01', () => {
      for (const fps of [60, 30]) {
        let lean = 0.09
        for (let t = 0; t < OFF_S.face - 1e-9; t += 1 / fps) lean -= lean * Math.min(1, 8 / fps)
        expect(lean, `${fps}`).toBeLessThan(0.01)
      }
    })
  })
})
