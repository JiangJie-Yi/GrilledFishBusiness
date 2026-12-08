import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { groundWet, PUDDLE_BOX, PUDDLE_POOLS, puddleLine, puddleWater } from '@/game/world/puddles'
import { weatherOf } from '@/game/world/weather'

/** the first day from `from` whose sky is `sky` (and, for a cloudy one, with a shower when `shower`) */
function dayWith(sky: 'clear' | 'cloudy' | 'rain', shower = false, from = 2) {
  for (let d = from; d < from + 2000; d++) {
    const w = weatherOf(d)
    if (w.sky === sky && (!shower || w.showers.length > 0) && (sky !== 'clear' || weatherOf(d - 1).sky === 'clear') && (sky !== 'rain' || (weatherOf(d + 1).sky === 'clear'))) return d
  }
  throw new Error(`no ${sky} day`)
}

feature('店外的地面下過雨會濕、會積水坑，雨停後慢慢乾（第 752 項）', () => {
  scenario('前一天和當天都是晴天，整天沒有水坑，地也是乾的', ({ given, then }) => {
    let day = 0
    given('一個前後都晴的日子', () => { day = dayWith('clear'); expect(weatherOf(day - 1).sky).toBe('clear') })
    then('營業時間裡每個時刻都沒有水坑', () => {
      for (const m of [13 * 60, 17 * 60, 20 * 60, 23 * 60]) {
        const g = groundWet(day, m)
        expect(g.puddles).toBe(0)
        expect(g.damp).toBe(0)
      }
    })
  })
  scenario('陣雨下起來，地先濕，水坑慢一點才積起來', ({ given, then, and }) => {
    let day = 0, from = 0
    given('一個傍晚有陣雨的陰天', () => { day = dayWith('cloudy', true); from = weatherOf(day).showers[0].from })
    then('雨下 15 分鐘時，地已經濕了大半，水坑還在積', () => {
      const g = groundWet(day, (from + 15) % 1440)
      expect(g.damp).toBeGreaterThan(0.5)
      expect(g.puddles).toBeLessThan(g.damp)
      expect(g.puddles).toBeGreaterThan(0)
    })
    and('雨下得越久水坑越滿', () => {
      expect(groundWet(day, (from + 35) % 1440).puddles).toBeGreaterThan(groundWet(day, (from + 15) % 1440).puddles)
    })
  })
  // (item 1341, the owner's 「下雨後應該會有水坑」, said again: a shower's puddles dried in a few hours, a rain day's by three the next
  // afternoon, before the shop opened: from its opening, the owner never saw any after the rain)
  scenario('雨停以後水坑留很久：停了一小時還很滿，地比水坑先乾，隔天下午以前乾了', ({ given, then, and }) => {
    let day = 0, to = 0, peak = 0
    given('陣雨剛停（隔天是晴天）', () => {
      for (let d = 2; d < 2000 && !day; d++) {
        const w = weatherOf(d)
        if (w.sky === 'cloudy' && w.showers.length && weatherOf(d + 1).sky === 'clear') day = d
      }
      to = weatherOf(day).showers[0].to
      peak = groundWet(day + Math.floor(to / 1440), to % 1440).puddles
      expect(peak).toBeGreaterThan(0.3)
    })
    then('停了一小時，水坑還很滿', () => {
      const t = to + 60, g = groundWet(day + Math.floor(t / 1440), t % 1440)
      expect(g.puddles).toBeGreaterThan(peak * 0.7)
    })
    and('停了三小時，地已經比水坑乾', () => {
      const t = to + 3 * 60, g = groundWet(day + Math.floor(t / 1440), t % 1440)
      expect(g.damp).toBeLessThan(g.puddles + 1e-9)
    })
    and('隔天下午兩點，水坑乾了', () => { expect(groundWet(day + 1, 14 * 60).puddles).toBe(0) })
  })
  scenario('下了一整天的雨，隔天中午雨停；開店時門口的水坑還在，晚上慢慢乾，深夜前乾了（第 1341 項）', ({ given, then, and }) => {
    let day = 0
    given('一個雨天（隔天是晴天）', () => { day = dayWith('rain') })
    then('那晚水坑是滿的', () => { expect(groundWet(day, 22 * 60).puddles).toBeGreaterThan(0.95) })
    and('隔天中午剛停還是滿的', () => { expect(groundWet(day + 1, 12 * 60 + 10).puddles).toBeGreaterThan(0.95) })
    and('隔天開店（16:30）時還有一大半，地也還有點濕', () => {
      const g = groundWet(day + 1, 16 * 60 + 30)
      expect(g.puddles).toBeGreaterThan(0.5)
      expect(g.damp).toBeGreaterThan(0)
    })
    and('越晚越少，到深夜（23:30）乾了', () => {
      expect(groundWet(day + 1, 19 * 60).puddles).toBeLessThan(groundWet(day + 1, 16 * 60 + 30).puddles)
      expect(groundWet(day + 1, 23 * 60 + 30).puddles).toBe(0)
    })
  })
})

feature('水坑的水在哪裡（給野貓繞開用，第 1341 項）', () => {
  scenario('四種水坑形狀，水都在各自的方框裡，框只比水大一點', ({ then }) => {
    then('格子上每一點，水裡的都在框內；框的四邊離水邊不到 0.03 格', () => {
      PUDDLE_POOLS.forEach((_, k) => {
        let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity
        for (let i = 0; i <= 200; i++) for (let j = 0; j <= 200; j++) {
          const u = -0.5 + i / 200, v = -0.5 + j / 200
          if (puddleLine(k, u, v) >= 0) continue
          u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v)
        }
        const [b0, b1, c0, c1] = PUDDLE_BOX[k]
        expect([u0 >= b0, u1 <= b1, v0 >= c0, v1 <= c1]).toEqual([true, true, true, true])
        expect(Math.max(u0 - b0, b1 - u1, v0 - c0, c1 - v1)).toBeLessThan(0.03)
      })
    })
  })
  scenario('水坑越乾，它的水縮得越小，往自己的中間縮', ({ then }) => {
    then('同一個水坑，半滿的框是滿的一半大，框的中心離水坑的中心也只剩一半', () => {
      const q = { x: 1, z: 2, r: 0.2, long: 1.8, turn: 0.3 }
      const full = puddleWater(0, 1.9, q, 1), half = puddleWater(0, 1.9, q, 0.5)
      expect(half.hx).toBeCloseTo(full.hx / 2, 9)
      expect(half.hz).toBeCloseTo(full.hz / 2, 9)
      expect(half.x - q.x).toBeCloseTo((full.x - q.x) / 2, 9)
      expect(half.z - q.z).toBeCloseTo((full.z - q.z) / 2, 9)
    })
  })
})
