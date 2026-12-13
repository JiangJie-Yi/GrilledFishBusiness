import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { ZZ_ALL, ZZ_BOX, ZZ_PERIOD, zzAt, zzLife, type Zz } from '@/game/staff/zzChain'

/** the z's up at `t` s after they nodded off: each one's box (its sticker's white edge), its size, how much of it shows */
function upAt(t: number) {
  const out: { l: number; r: number; b: number; t: number; x: number; y: number; size: number }[] = []
  for (let i = 0; i < 3; i++) {
    const q = zzLife(t, i)
    if (q < 0) continue
    const z: Zz = zzAt(q, { x: 0, y: 0, size: 0, fade: 0 })
    if (z.size <= 0.01 || z.fade <= 0) continue
    const hw = (ZZ_BOX.w * z.size) / 2, hh = (ZZ_BOX.h * z.size) / 2
    out.push({ l: z.x - hw, r: z.x + hw, b: z.y - hh, t: z.y + hh, x: z.x, y: z.y, size: z.size })
  }
  return out
}
/** every moment of two lives of theirs, a hundredth of a second apart */
const MOMENTS = Array.from({ length: Math.round((ZZ_PERIOD * 2) / 0.01) }, (_, k) => k * 0.01)

feature('打瞌睡頭上的 Zz：三個 z 錯開、由小到大往斜上方飄（第 1612 項：「這Zz看起來有重疊」）', () => {
  scenario('任何時候三個 z 都不互相蓋住（連白邊也不碰）', ({ given, then }) => {
    const w = { worst: Infinity }
    given('從睡著那一刻起看兩輪', () => {
      for (const t of MOMENTS) {
        const up = upAt(t)
        for (let i = 0; i < up.length; i++) for (let j = i + 1; j < up.length; j++) {
          const a = up[i], b = up[j]
          // (how far apart they are on whichever side they're apart: under 0 they're over each other)
          const gap = Math.max(b.l - a.r, a.l - b.r, b.b - a.t, a.b - b.t)
          w.worst = Math.min(w.worst, gap)
        }
      }
    })
    then('兩兩之間總有空隙', () => { expect(w.worst).toBeGreaterThan(0.01) })
  })

  scenario('越往上越大，也越往右（斜上方），不是疊成一直排', ({ then }) => {
    then('同一時間裡，高的那個比較大、也比較右邊', () => {
      for (const t of MOMENTS) {
        const up = upAt(t).sort((a, b) => a.y - b.y)
        for (let i = 1; i < up.length; i++) {
          expect(up[i].size).toBeGreaterThan(up[i - 1].size)
          expect(up[i].x).toBeGreaterThan(up[i - 1].x)
        }
      }
    })
  })

  scenario('一睡著先冒出第一個，接著第二、第三個；之後一直保持三個', ({ then, and }) => {
    then('剛睡著只有一個', () => { expect(upAt(0.3).length).toBe(1) })
    and('過了大半輪有三個', () => { expect(upAt(ZZ_PERIOD * 0.75).length).toBe(3) })
    and('第二輪起最少兩個在飄（一個淡出、一個冒出時）', () => {
      for (const t of MOMENTS.filter((x) => x > ZZ_PERIOD)) expect(upAt(t).length).toBeGreaterThanOrEqual(2)
    })
  })

  scenario('Zz 佔的範圍是固定的一塊，頭上的對話框與「疲勞中」徽章讓開它就不會被跟著跳', ({ then, and }) => {
    then('每個 z 都在這一塊裡', () => {
      for (const t of MOMENTS) for (const z of upAt(t)) {
        expect(z.l).toBeGreaterThanOrEqual(ZZ_ALL.l - 1e-6)
        expect(z.r).toBeLessThanOrEqual(ZZ_ALL.r + 1e-6)
        expect(z.b).toBeGreaterThanOrEqual(ZZ_ALL.b - 1e-6)
        expect(z.t).toBeLessThanOrEqual(ZZ_ALL.t + 1e-6)
      }
    })
    and('這一塊在頭頂上、偏右（不蓋在頭頂正中間的徽章位置下面）', () => {
      expect(ZZ_ALL.b).toBeGreaterThan(0)
      expect(ZZ_ALL.l).toBeGreaterThan(0.5)
    })
  })
})
