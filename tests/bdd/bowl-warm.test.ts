import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { readFileSync } from 'node:fs'
import { bodyOf } from './foods'
import { BOWL_ROW, BOWL_WARM_MAX, warmToEat } from '@/game/service/plates'
import { BOWL_IN, BOWL_WIDE, bowlRest, trayPlace, type InRow } from '@/game/service/tray'

feature('保溫大碗的上限', () => {
  scenario('大碗裡的魚不會堆積如山', ({ given, when, then }) => {
    given('客人走了、碗裡已有 20 份保溫的菜', (w) => { w.kept = 20 })
    when('員工清理', (w) => { w.eat = warmToEat(w.kept) })
    then('最舊的吃掉到只剩上限那麼多', (w) => { expect(w.kept - w.eat).toBe(BOWL_WARM_MAX) })
  })
  scenario('沒超過上限就不動', ({ given, when, then }) => {
    given('碗裡有 3 份', (w) => { w.kept = 3 })
    when('員工清理', (w) => { w.eat = warmToEat(w.kept) })
    then('一份都不吃', (w) => { expect(w.eat).toBe(0) })
  })
  scenario('手動研製時試吃碗也不會疊成山：只排一排，放不下就先吃掉最早的', ({ given, when, then, and }) => {
    given('一串一串放進碗裡（每串 15 公分寬），一直放到第十串', (w) => {
      w.row = [] as InRow[]; w.most = 0; w.eaten = 0
      for (let k = 0; k < 10; k++) {
        const warm = w.row.map((_: InRow, i: number) => i), r = trayPlace(w.row, 0.15, warm, BOWL_WIDE)!
        w.eaten += r.eat.length
        w.row = [...w.row.map((o: InRow, i: number) => ({ x: r.there[i], w: o.w })).filter((_: InRow, i: number) => !r.eat.includes(i)), { x: r.x, w: 0.15 }]
        w.most = Math.max(w.most, w.row.length)
      }
    })
    when('數一數', () => {})
    then('碗裡最多四份，多的都是最早放進去的那份先吃掉', (w) => { expect(w.most).toBe(BOWL_ROW); expect(w.eaten).toBe(10 - BOWL_ROW) })
    and('一份挨著一份，沒有疊住、沒有超出碗口', (w) => {
      const row: InRow[] = [...w.row].sort((a: InRow, b: InRow) => a.x - b.x)
      for (let i = 1; i < row.length; i++) expect(row[i].x - row[i - 1].x).toBeGreaterThanOrEqual(0.15)
      for (const o of row) expect(Math.abs(o.x) + o.w / 2).toBeLessThanOrEqual(BOWL_WIDE / 2 + 1e-9)
    })
    and('大條的魚就只放得下兩條', () => {
      const one = trayPlace([], 0.29, [], BOWL_WIDE)!, two = trayPlace([{ x: one.x, w: 0.29 }], 0.29, [], BOWL_WIDE)!
      expect(trayPlace([{ x: two.there[0], w: 0.29 }, { x: two.x, w: 0.29 }], 0.29, [], BOWL_WIDE)).toBeNull()
    })
  })
  // (item 2024, seen in the shop with it shut: laid at a rice cake's height, the lobster's tail went out through the bowl's side)
  scenario('剖半的龍蝦跟試吃碗一樣長：架在碗上，不會從碗側穿出去', ({ given, when, then, and }) => {
    // (how wide the bowl is, read off its source: it brings in the fire, which needs a page)
    const R = Number(/export const BOWL_R = ([\d.]+)/.exec(readFileSync('src/shops/grill/roasting/tuning.ts', 'utf8'))?.[1])
    const lying = (id: string, aside: number) => {
      const pts = bodyOf(id).flatMap(({ pos }) => Array.from(pos)), n = pts.length / 3, ends = (k: number) => { const all = pts.filter((_, i) => i % 3 === k); return [all.reduce((a, b) => Math.min(a, b)), all.reduce((a, b) => Math.max(a, b))] }
      const x = ends(0), z = ends(2), at = [-(x[0] + x[1]) / 2, aside - (z[0] + z[1]) / 2], up = bowlRest(pts, n, at[0], at[1], R)
      /** how far over the bowl's face its nearest point is */
      let gap = Infinity
      for (let i = 0; i < n * 3; i += 3) {
        const r = Math.hypot(pts[i] + at[0], pts[i + 2] + at[1]) / R, k = BOWL_IN.findIndex(([out]) => r <= out)
        if (k > 0) gap = Math.min(gap, up + pts[i + 1] - (BOWL_IN[k - 1][1] + ((BOWL_IN[k][1] - BOWL_IN[k - 1][1]) * (r - BOWL_IN[k - 1][0])) / (BOWL_IN[k][0] - BOWL_IN[k - 1][0])))
      }
      return { gap, long: x[1] - x[0], foot: up + ends(1)[0], top: up + ends(1)[1] }
    }
    given('一尾龍蝦，跟碗口差不多長', (w) => { w.mid = lying('IseEbi', 0); expect(w.mid.long / (2 * R)).toBeGreaterThan(0.9) })
    when('放在碗的正中央，或挪到旁邊讓位給別的', (w) => { w.side = lying('IseEbi', 0.13) })
    then('沒有一點埋進碗裡，也沒有浮在半空', (w) => { for (const l of [w.mid, w.side]) { expect(l.gap).toBeGreaterThan(-1e-6); expect(l.gap).toBeLessThan(5e-3) } })
    and('兩頭靠著碗緣，身子有一截在碗裡', (w) => { expect(w.mid.foot).toBeLessThan(0.158); expect(w.mid.top).toBeGreaterThan(0.158) })
    and('年糕、洋蔥還是躺在碗底', () => { for (const id of ['NetMochi', 'Onion']) expect(lying(id, 0).foot).toBeCloseTo(BOWL_IN[0][1], 3) })
  })
})
