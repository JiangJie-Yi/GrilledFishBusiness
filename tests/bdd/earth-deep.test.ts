import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { inFromEdge } from '@/game/world/groundEdge'
import type { Rect } from '@/game/world/groundLayout'
import { earthDeep } from '@/shops/grill/guestbar/earthDeep'

const ROUND = 0.4, PX = 24
/** the earth's picture round `shapes`, a margin round it; and where each of its points is */
const picture = (shapes: Rect[]) => {
  const X0 = Math.min(...shapes.map((r) => r[0])) - 0.04, X1 = Math.max(...shapes.map((r) => r[2])) + 0.04
  const Z0 = Math.min(...shapes.map((r) => r[1])) - 0.04, Z1 = Math.max(...shapes.map((r) => r[3])) + 0.04
  const cw = Math.round((X1 - X0) * PX), ch = Math.round((Z1 - Z0) * PX), sx = cw / (X1 - X0), sz = ch / (Z1 - Z0)
  return { deep: earthDeep(shapes, X0, Z0, sx, sz, cw, ch, ROUND), cw, ch, at: (x: number, y: number) => [X0 + (x + 0.5) / sx, Z0 + (y + 0.5) / sz] as const }
}

feature('泥土地的邊緣圖一次算完，不逐點重算（第 1833 項，店主：「希望在各個平台的 PC 或筆電上都可以跑得很流暢」）', () => {
  scenario('一塊圓角的泥土地', ({ given, then }) => {
    given('店外那一塊', (w) => { w.sq = [-4.889, -6.101, 2.597, 5.016] as Rect; w.p = picture([w.sq]) })
    then('圖上每一點離邊多遠，都和角色走到邊上淡出用的那把尺一樣', (w) => {
      const { deep, cw, ch, at } = w.p as ReturnType<typeof picture>
      let most = 0
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) most = Math.max(most, Math.abs(deep[y * cw + x] - inFromEdge(w.sq, ROUND, ...at(x, y))))
      expect(most).toBeLessThan(1e-6)
    })
  })

  scenario('兩塊接在一起：接角的地方是順的，離接角遠的地方各算各的', ({ given, then, and }) => {
    given('方塊前面多一條', (w) => { w.a = [-3, -3, 3, 3] as Rect; w.b = [-1, 2.5, 1, 5] as Rect; w.p = picture([w.a, w.b]) })
    then('每一點都不比任一塊自己量的淺', (w) => {
      const { deep, cw, ch, at } = w.p as ReturnType<typeof picture>
      let short = 0
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const q = at(x, y); short = Math.max(short, Math.max(inFromEdge(w.a, ROUND, ...q), inFromEdge(w.b, ROUND, ...q)) - deep[y * cw + x]) }
      expect(short).toBeLessThan(1e-6)
    })
    and('接角填圓了：角外一點點的地方也算在泥土地裡', (w) => {
      const { deep, cw, ch, at } = w.p as ReturnType<typeof picture>
      let filled = 0
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const q = at(x, y); if (deep[y * cw + x] > 0 && inFromEdge(w.a, ROUND, ...q) < 0 && inFromEdge(w.b, ROUND, ...q) < 0) filled++ }
      expect(filled).toBeGreaterThan(0)
    })
    and('離另一塊遠的地方，和只有自己時一樣', (w) => {
      const { deep, cw, at } = w.p as ReturnType<typeof picture>
      const q = at(4, 4)
      expect(deep[4 * cw + 4]).toBeCloseTo(inFromEdge(w.a, ROUND, ...q), 6)
    })
  })
})
