// 雨下在哪裡：門前加深的地、屋後的後院，都不超出地面（第 1976 項；第 1159 項店主：「雨下在紅框內，不超出」）
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { inFromEdge } from '@/game/world/groundEdge'
import type { Rect } from '@/game/world/groundLayout'
import { LAMP_RAIN, RAIN_IN, STREAKS_OVER, groundSizes, litByLamp, rainGround, rainedGround, streaksOver, type RainGround } from '@/game/world/rainGround'
import { STREAKS } from '@/game/world/rainLook'
import { backyard } from './backyard.plan'

/** the whole ground, the way in's place on it, the plinth's foot along the front: the shop's as it stands (the floor's frame) */
const ALL: Rect = [-5.039, -7.35, 2.552, 6.216], ROUND = 0.4, AT = [1.152, 3.457] as const, FOOT = 4.016
const shop = () => rainGround(ALL, ROUND, AT, FOOT, backyard().foot)
/** a place on the floor's frame in the drips' */
const at = (x: number, z: number): [number, number] => [x - AT[0], z - AT[1]]

feature('雨下在門前與後院（第 1976 項）', () => {
  scenario('門前下到新的地面邊、後院也下雨；地面外、屋子裡都沒有', ({ given, then, and }) => {
    let r: RainGround
    given('加深後的地面與後院', () => { r = shop() })
    then('門前的碎石、馬路都淋得到', () => { for (const q of [[0, 4.5], [-4.3, 4.4], [-2, 5.8], [2.2, 5.9]] as const) expect(rainedGround(r, ...at(...q)), String(q)).toBe(1) })
    and('後院的每一個垃圾桶、台階、矮牆那一帶都淋得到', () => {
      const p = backyard()
      for (const b of Object.values(p.boxes)) expect(rainedGround(r, ...at((b[0] + b[2]) / 2, (b[1] + b[3]) / 2))).toBe(2)
      expect(rainedGround(r, ...at(p.door.x, p.steps.edges[2]))).toBe(2)
      expect(rainedGround(r, ...at(-2.5, p.wall.z[0]))).toBe(2)
    })
    and('倉庫、廚房、廁所裡面沒有雨', () => { for (const q of [[-3, -5], [0, 0], [1, -5], [-4, 3.5]] as const) expect(rainedGround(r, ...at(...q))).toBe(0) })
    and('地面外、四個圓角外都沒有雨，離邊至少一個水花的寬', () => {
      for (let x = -7; x < 4; x += 0.07) for (let z = -9; z < 8; z += 0.07) if (rainedGround(r, ...at(x, z))) expect(inFromEdge(ALL, ROUND, x, z)).toBeGreaterThanOrEqual(RAIN_IN - 1e-9)
      expect(rainedGround(r, ...at(ALL[0] + 0.08, ALL[1] + 0.08))).toBe(0)
      expect(rainedGround(r, ...at(ALL[2] - 0.08, ALL[3] - 0.08))).toBe(0)
    })
  })

  scenario('地變大了，雨不會變稀：每一塊地上的雨絲和以前一樣密', ({ given, then, and }) => {
    let s: { front: number; yard: number }
    given('門前與後院各有多大', () => { s = groundSizes(shop()) })
    then('門前比以前大一倍上下，雨絲跟著多', () => {
      expect(s.front / STREAKS_OVER).toBeGreaterThan(1.7)
      expect(streaksOver(s.front) / s.front).toBeCloseTo(STREAKS / STREAKS_OVER, 0)
    })
    and('後院也一樣密', () => {
      expect(s.yard).toBeGreaterThan(10)
      expect(streaksOver(s.yard) / s.yard).toBeCloseTo(STREAKS / STREAKS_OVER, 0)
    })
  })

  scenario('晚上，後院路燈照著的雨看得見：燈下最密，越遠越少，燈罩上面沒有', ({ given, then, and }) => {
    let n: (d: number, dy?: number) => number
    given('一百條雨絲，各在離燈一樣遠的地方', () => { n = (d, dy = 0) => Array.from({ length: 100 }, (_, i) => i / 100).filter((own) => litByLamp(d, dy, 0, own)).length })
    then('緊鄰著燈的每一條都亮', () => { expect(n(LAMP_RAIN.near - 0.01)).toBe(100) })
    and('往外越來越少，照不到的地方一條也沒有', () => {
      expect(n(0.6)).toBeLessThan(100)
      expect(n(1.1)).toBeLessThan(n(0.6))
      expect(n(1.1)).toBeGreaterThan(0)
      expect(n(LAMP_RAIN.far + 0.01)).toBe(0)
    })
    and('燈罩把光往下遮，燈上面的不亮', () => { expect(n(0.05, 0.2)).toBe(0) })
  })

  scenario('還沒有後院的時候（店面剛載入），只有門前下雨', ({ then }) => {
    then('後院那一邊沒有', () => {
      const r = rainGround(ALL, ROUND, AT, FOOT, null)
      expect(rainedGround(r, ...at(-2.5, -6.2))).toBe(0)
      expect(rainedGround(r, ...at(0, 5))).toBe(1)
      expect(groundSizes(r).yard).toBe(0)
    })
  })
})
