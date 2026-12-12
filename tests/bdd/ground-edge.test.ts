import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { GROUND_FADE, groundShow, inFromEdge, keptOnGround } from '@/game/world/groundEdge'
import type { Rect } from '@/game/world/groundLayout'

// (item 1585: the earth round the shop as it's laid, in the floor's frame: x along the front, z out to the street; its corners rounded 0.4
// (guestbar/ground's EARTH_ROUND), measured off the page (tests/e2e/_offground1585geo.mjs outside git))
const SQ: Rect = [-4.889, -6.101, 2.597, 5.016]
const ROUND = 0.4
/** the door's lane out to the street (x 1.301): the door's line at z 3.664, the street the walkers came in from and went out to at 5.407; the
 * customers' place before the door's steps (DOOR_LANE's wait and DOOR_STOPS' back, 0.88 out of the door's 3.257); the takeaway's place to
 * wait outside, to the side of the lane (DOOR_STOPS' aside 0.5 and street 1.48) */
const LANE_X = 1.301, STREET_Z = 5.407, BEFORE_STEPS_Z = 3.257 + 0.88, OUTSIDE_WAIT = [LANE_X + 0.5, 3.257 + 1.48] as const
const WALK = GROUND_FADE.walk

feature('角色不畫在泥土地外（第 1585 項，店主：「嚴禁角色在區域外還顯示」）', () => {
  scenario('量離泥土地邊緣多遠：邊上是 0，邊外是負的，圓角照圓弧量', ({ then, and }) => {
    then('正前方的邊上是 0，往外 39 公分（以前客人進出的街上那一點）是 -0.39', () => {
      expect(inFromEdge(SQ, ROUND, LANE_X, SQ[3])).toBeCloseTo(0, 6)
      expect(inFromEdge(SQ, ROUND, LANE_X, STREET_Z)).toBeCloseTo(-(STREET_Z - SQ[3]), 6)
    })
    and('往裡面走，離邊的距離就是到最近那一邊的距離', () => {
      expect(inFromEdge(SQ, ROUND, LANE_X, SQ[3] - 0.25)).toBeCloseTo(0.25, 6)
      expect(inFromEdge(SQ, ROUND, SQ[2] - 0.1, 0)).toBeCloseTo(0.1, 6)
      expect(inFromEdge(SQ, ROUND, SQ[0] + 0.3, 0)).toBeCloseTo(0.3, 6)
    })
    and('右前角是圓的：角的對角線上，圓弧上是 0，方角那一點在邊外', () => {
      const cx = SQ[2] - ROUND, cz = SQ[3] - ROUND, k = Math.SQRT1_2
      expect(inFromEdge(SQ, ROUND, cx + ROUND * k, cz + ROUND * k)).toBeCloseTo(0, 6)
      expect(inFromEdge(SQ, ROUND, SQ[2], SQ[3])).toBeCloseTo(-(Math.SQRT2 - 1) * ROUND, 6)
      expect(inFromEdge(SQ, ROUND, cx + 0.1 * k, cz + 0.1 * k)).toBeCloseTo(ROUND - 0.1, 6)
    })
  })

  scenario('出了泥土地一律看不到，邊上也是；離邊一段距離以內才開始淡', ({ then, and }) => {
    then('邊上與邊外是 0', () => {
      expect(groundShow(0, WALK)).toBe(0)
      for (const d of [-0.001, -0.1, -0.39, -3]) expect(groundShow(d, WALK)).toBe(0)
    })
    and('離邊一個淡出距離以上完全看得到，原本的淡入淡出不受影響', () => {
      for (const d of [WALK, WALK + 0.01, 1, 5]) expect(groundShow(d, WALK)).toBe(1)
      for (const f of [undefined, 1, 0.4, 0]) expect(keptOnGround(f, 1, WALK)).toBe(f ?? 1)
    })
    and('中間照距離平均變化，越靠外越淡', () => {
      let was = -1
      for (let d = 0; d <= WALK; d += WALK / 50) {
        const k = groundShow(d, WALK)
        expect(k).toBeCloseTo(d / WALK, 6)
        expect(k).toBeGreaterThanOrEqual(was)
        was = k
      }
    })
    and('地面還沒鋪好（量不到離邊多遠）就不限制', () => {
      expect(groundShow(Infinity, WALK)).toBe(1)
      expect(keptOnGround(0.7, Infinity, WALK)).toBe(0.7)
    })
  })

  scenario('客人從街上走進來：踏進泥土地才開始淡入，不會在地面中間突然出現', ({ given, when, then, and }) => {
    // (as GuestBar3D has them come in: from the street along the door's lane, their own fade in through the first 0.6 of it and FADE_S 1.1 s)
    let seen: { z: number; inward: number; k: number }[] = []
    given('一位客人從街上那一點出發，照平常的步速（每秒 1.32）往門口走', () => { seen = [] })
    when('每一格（六十分之一秒）量一次看得到多少', () => {
      const v = 1.32, dt = 1 / 60
      for (let t = 0; t < 2; t += dt) {
        const d = v * t, z = STREET_Z - d, inward = inFromEdge(SQ, ROUND, LANE_X, z)
        const own = Math.min(1, d / 0.6 + t / 1.1)
        seen.push({ z, inward, k: keptOnGround(own, inward, WALK) })
      }
    })
    then('還在邊外的每一格都是 0（不畫）', () => {
      for (const s of seen) if (s.inward <= 0) expect(s.k).toBe(0)
    })
    and('過了邊緣才慢慢出現：一格最多多出 0.1（不是一下子整個出現）', () => {
      for (let i = 1; i < seen.length; i++) expect(seen[i].k - seen[i - 1].k).toBeLessThanOrEqual(0.1)
    })
    and('走進邊緣一個淡出距離以後就完整了', () => {
      for (const s of seen) if (s.inward >= WALK) expect(s.k).toBe(1)
    })
  })

  scenario('客人走出去：在邊緣以內就淡完，不會站在邊外慢慢淡掉', ({ given, when, then, and }) => {
    let seen: { inward: number; k: number }[] = []
    given('一位客人從門口沿著門前的路往街上走（原本的淡出在路的最後 0.3 才開始）', () => { seen = [] })
    when('每一格量一次看得到多少', () => {
      const v = 1.32, dt = 1 / 60, z0 = 3.664, len = STREET_Z - z0
      for (let t = 0; t < 2.5; t += dt) {
        const d = Math.min(len, v * t), z = z0 + d, inward = inFromEdge(SQ, ROUND, LANE_X, z)
        const own = Math.max(0, Math.min(1, (len - d) / 0.3))
        seen.push({ inward, k: keptOnGround(own, inward, WALK) })
      }
    })
    then('走到邊上的那一格已經是 0', () => {
      const at = seen.find((s) => s.inward <= 0)!
      expect(at.k).toBe(0)
    })
    and('邊外的每一格都是 0', () => {
      for (const s of seen) if (s.inward <= 0) expect(s.k).toBe(0)
    })
    and('淡出是一格一格慢慢淡，不是突然消失：一格最多少 0.1', () => {
      for (let i = 1; i < seen.length; i++) expect(seen[i - 1].k - seen[i].k).toBeLessThanOrEqual(0.1)
    })
  })

  scenario('站著等的人完全看得到：客人在台階前、外帶客在門外旁邊', ({ then, and }) => {
    then('客人在台階前等開門的位置離泥土地邊 88 公分，比客人的淡出距離遠', () => {
      const d = inFromEdge(SQ, ROUND, LANE_X, BEFORE_STEPS_Z)
      expect(d).toBeCloseTo(0.879, 3)
      expect(groundShow(d, GROUND_FADE.walk)).toBe(1)
    })
    and('外帶客在門外旁邊等的位置離泥土地邊 27.9 公分，比走去那裡等的人的淡出距離遠', () => {
      const d = inFromEdge(SQ, ROUND, OUTSIDE_WAIT[0], OUTSIDE_WAIT[1])
      expect(d).toBeCloseTo(0.279, 3)
      expect(groundShow(d, GROUND_FADE.outside)).toBe(1)
    })
  })

  scenario('兩倍速走進走出也看得到淡入淡出，不是一閃就不見', ({ then, and }) => {
    then('客人、外帶客、外送員兩倍速（每秒 2.64）走過淡入淡出的那一段，至少要 12 格（五分之一秒）', () => {
      const frames = GROUND_FADE.walk / (2.64 / 60)
      expect(frames).toBeGreaterThanOrEqual(12)
    })
    and('走到門外旁邊等的外帶客，兩倍速也至少 5 格', () => {
      const frames = GROUND_FADE.outside / (2.64 / 60)
      expect(frames).toBeGreaterThanOrEqual(5)
    })
  })
})
