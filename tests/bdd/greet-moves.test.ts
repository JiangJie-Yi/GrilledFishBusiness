import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { HAND_R, HAND_UP, HAND_UP_S, headAt, handFor, handUpOf, PAT_FAR, PAT_FRONT, PAT_FROM, PAT_REACH, PAT_S, PAT_Y, patOf, patOrWave, patSide, patTarget } from '@/game/staff/greetMoves'

const samples = (s: number, n = 80) => Array.from({ length: n + 1 }, (_, i) => (i / n) * s)
/** a hand (a ball HAND_R round) at (x, y) keeps clear of the head: at every height through it, its inner edge there outside the head's round */
const clearOfHead = (x: number, y: number) => {
  for (let i = -8; i <= 8; i++) {
    const dy = (i / 8) * HAND_R, e = Math.sqrt(HAND_R * HAND_R - dy * dy)
    if (x - e <= headAt(y + dy)) return false
  }
  return true
}

feature('員工進門時，忙的人抬手、感情好的拍肩（第 1701 項）', () => {
  scenario('忙的人只抬一下手，抬起、停一下、放下，前後都在原處', ({ given, then, and }) => {
    let ups: number[]
    given('抬手的這段時間每一刻手抬多高', () => { ups = samples(HAND_UP_S).map((t) => handUpOf(t).up) })
    then('開始與結束都在原處', () => {
      expect(handUpOf(0).up).toBe(0)
      expect(handUpOf(HAND_UP_S).up).toBe(0)
      expect(handUpOf(-0.1).up).toBe(0)
    })
    and('一下就抬起來（五分之一秒內），稍微過頭再回來，最多不超過一成', () => {
      expect(handUpOf(HAND_UP_S * 0.2).up).toBeGreaterThan(1)
      expect(Math.max(...ups)).toBeLessThanOrEqual(1.06 + 1e-9)
    })
    and('放下比抬起慢', () => {
      const rise = ups.findIndex((u) => u >= 1), fall = ups.length - 1 - [...ups].reverse().findIndex((u) => u >= 1)
      expect(ups.length - 1 - fall).toBeGreaterThan(rise)
    })
  })

  scenario('抬起的手在頭的旁邊，看得到，不埋進頭裡', ({ then, and }) => {
    then('抬到最高、稍微過頭的時候，手跟頭之間都有空隙', () => {
      for (const k of [1, 1.06]) expect(clearOfHead(HAND_UP[0], HAND_UP[1] * k)).toBe(true)
    })
    and('揮手的位置也在頭外面', () => {
      expect(clearOfHead(0.39 - 0.03, 0.62)).toBe(true)
      expect(clearOfHead(0.21, 0.64)).toBe(false)
    })
  })

  scenario('用空著的手：先右手，右手忙就左手，兩手都忙就不抬', ({ then }) => {
    then('照哪隻手忙選', () => {
      expect(handFor(false, false)).toBe(1)
      expect(handFor(false, true)).toBe(-1)
      expect(handFor(true, false)).toBe(1)
      expect(handFor(true, true)).toBe(0)
    })
  })

  scenario('拍肩：伸出去、拍兩下、收回來', ({ given, then, and }) => {
    let dips: number[]
    given('拍肩這段時間每一刻手往下多少', () => { dips = samples(PAT_S, 200).map((t) => patOf(t).dip) })
    then('前後都在原處', () => {
      expect(patOf(0).out).toBe(0)
      expect(patOf(PAT_S).out).toBe(0)
    })
    and('手伸到了才拍，收回前拍完', () => {
      for (let i = 0; i < dips.length; i++) if (dips[i] > 1e-6) expect(patOf((i / 200) * PAT_S).out).toBe(1)
    })
    and('拍了兩下', () => {
      let n = 0
      for (let i = 1; i < dips.length - 1; i++) if (dips[i] > dips[i - 1] && dips[i] >= dips[i + 1] && dips[i] > 0.01) n++
      expect(n).toBe(2)
    })
  })

  scenario('太遠就不拍肩，改成揮手', ({ then }) => {
    then(`超過 ${PAT_FAR} 公尺就揮手`, () => {
      expect(patOrWave(0.4, 0.3)).toBe('pat')
      expect(patOrWave(0.6, 0.5)).toBe('wave')
    })
  })

  scenario('拍肩的手往對方伸，伸不出手臂的長度，也不往背後', ({ then, and }) => {
    const p = { x: 0, y: 0, z: 0 }
    then('對方在右前方，用右手，手往那裡去', () => {
      expect(patSide(0.3)).toBe(1)
      patTarget(0.3, 0.3, 1, p)
      expect(p.x).toBeGreaterThan(PAT_FROM[0])
      expect(p.y).toBe(PAT_Y)
    })
    and('對方在左邊，用左手', () => { expect(patSide(-0.3)).toBe(-1) })
    and('對方很遠，手只伸到臂長', () => {
      patTarget(0, 3, 1, p)
      expect(Math.hypot(p.x - PAT_FROM[0], p.z - PAT_FROM[2])).toBeLessThanOrEqual(PAT_REACH + 1e-9)
    })
    and('對方在背後，手還是在身體前面', () => {
      patTarget(0.2, -0.5, 1, p)
      expect(p.z).toBeGreaterThanOrEqual(PAT_FRONT)
    })
    and('對方很近，手也在下巴前面，不碰到頭', () => {
      patTarget(0.05, 0.1, 1, p)
      expect(clearOfHead(p.z, p.y)).toBe(true)
    })
  })
})
