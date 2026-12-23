import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BOWL_ROW, BOWL_WARM_MAX, warmToEat } from '@/game/service/plates'
import { BOWL_WIDE, trayPlace, type InRow } from '@/game/service/tray'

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
})
