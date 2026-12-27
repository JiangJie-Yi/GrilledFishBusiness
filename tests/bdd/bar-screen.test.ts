import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CORNER_HALF, CULM_DARK, CULM_GIVES, CULM_PITCH, POST_HALF, screenRun, WINDOW_HALF, type ScreenRun } from '@/game/service/barScreen'
import { GRILL_COUNTERS, seatAlong } from '@/shops/grill/bar'
import { screenRuns } from '@/shops/grill/roasting/lipPlan'

/** everything standing along a run, from one end to the other: each one's left and right */
const spans = (r: ScreenRun, from: number, to: number, corner: 'from' | 'to' | null) => [
  ...(corner === 'from' ? [[from, from + CORNER_HALF]] : []), ...(corner === 'to' ? [[to - CORNER_HALF, to]] : []),
  ...r.posts.map((x) => [x - POST_HALF, x + POST_HALF]), ...r.windows.map((x) => [x - WINDOW_HALF, x + WINDOW_HALF]),
  ...r.culms.map((c) => [c.at - (CULM_PITCH * c.wide) / 2, c.at + (CULM_PITCH * c.wide) / 2]),
].sort((a, b) => a[0] - b[0])

feature('吧台的隔板：粗柱子、紙窗、一根一根的竹子（第 1957 項）', () => {
  scenario('兩位客人中間一根柱子，每位客人前面一扇紙窗', ({ given, then, and }) => {
    let runs: ReturnType<typeof screenRuns>
    given('店裡的兩段吧台，各五個座位', () => { runs = screenRuns() })
    then('每段五扇窗，座位之間各一根柱子，不靠轉角的那一頭再一根', () => {
      expect(runs.map((r) => r.windows.length)).toEqual([5, 5])
      expect(runs.map((r) => r.posts.length)).toEqual([5, 5])
    })
    and('窗就在自己的座位前面，最多為了讓轉角的柱子偏 6 公分', () => {
      runs.forEach((r, i) => r.windows.forEach((x, n) => expect(Math.abs(x - seatAlong(GRILL_COUNTERS[i], n)), `吧台 ${i} 第 ${n} 個`).toBeLessThanOrEqual(0.06)))
      const off = runs.flatMap((r, i) => r.windows.filter((x, n) => Math.abs(x - seatAlong(GRILL_COUNTERS[i], n)) > 0.001))
      expect(off.length, '只有轉角那一扇偏了').toBeLessThanOrEqual(1)
    })
  })

  scenario('柱子與窗之間排滿竹子，沒有空隙，也沒有疊在一起', ({ given, then, and }) => {
    let runs: ReturnType<typeof screenRuns>
    given('店裡的兩段吧台', () => { runs = screenRuns() })
    then('從轉角的柱子到閘門旁的柱子，一件接一件，中間的縫不到 3 公釐', () => {
      for (const r of runs) {
        const s = spans(r, r.from, r.to, r.corner)
        for (let k = 0; k + 1 < s.length; k++) {
          expect(s[k + 1][0] - s[k][1], `${s[k]} → ${s[k + 1]}`).toBeLessThan(0.003)
          expect(s[k + 1][0] - s[k][1], `${s[k]} → ${s[k + 1]}`).toBeGreaterThan(-0.0005)
        }
      }
    })
    and('每根竹子差不多粗：拉寬或縮窄不超過 9%', () => {
      for (const r of runs) for (const c of r.culms) expect(Math.abs(c.wide - 1), `${c.wide}`).toBeLessThanOrEqual(CULM_GIVES)
    })
    and('相鄰兩根不會是同一個樣子，燻黑的竹子也不會連在一起', () => {
      for (const r of runs) for (let k = 0; k + 1 < r.culms.length; k++) expect(r.culms[k].kind === r.culms[k + 1].kind).toBe(false)
      expect(runs.some((r) => r.culms.some((c) => c.kind === CULM_DARK))).toBe(true)
    })
  })

  scenario('座位的間距改了，隔板自己重排', ({ given, then }) => {
    let r: ScreenRun
    given('一段三個座位、間距寬一點的吧台', () => { r = screenRun(0, 2.9, [0.55, 1.4, 2.25], null) })
    then('窗還是在座位前面，兩頭各一根柱子，中間排滿', () => {
      expect(r.windows).toEqual([0.55, 1.4, 2.25])
      expect(r.posts).toHaveLength(4)
      const s = spans(r, 0, 2.9, null)
      for (let k = 0; k + 1 < s.length; k++) expect(s[k + 1][0] - s[k][1]).toBeLessThan(0.003)
    })
  })
})
