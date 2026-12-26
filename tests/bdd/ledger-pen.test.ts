import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { blankOf, passOf, penOver, type PenAt } from '@/game/staff/ledgerPen'

// (item 1949: his pen scribbled down the page over whatever was there; now there's something there to go over)
const filmed = (rows: number, summed: boolean, passes = 2) => {
  const out: PenAt[] = [], all = passOf(rows, summed) * passes
  for (let t = 0; t < all; t += 1 / 60) out.push({ ...penOver(t, rows, summed) })
  return out
}
const onPaper = (p: PenAt) => p.up < 0.01

feature('老闆對帳時的筆（第 1949 項）', () => {
  scenario('一行一行對過去，合計底下畫兩條線，再到空白的那一行寫字', ({ given, then, and }) => {
    given('右頁寫了 8 行、底下有合計', (w) => { w.rows = 8; w.film = filmed(8, true); w.one = w.film.slice(0, Math.floor(passOf(8, true) * 60)) })
    then('每一行都從品項走到金額，筆尖在金額那裡碰一下紙', (w) => {
      for (let k = 0; k < w.rows; k++) {
        const line = (w.one as PenAt[]).filter((p) => p.row === k)
        expect(Math.min(...line.map((p) => p.across))).toBeLessThan(0.1)
        expect(line.some((p) => p.across > 0.84 && p.up < 0.02)).toBe(true)
      }
    })
    and('合計底下畫兩條線：筆尖在紙上從左到右', (w) => {
      let strokes = 0, on = false
      for (const p of w.one as PenAt[]) { const now = onPaper(p) && p.row > w.rows + 0.1 && p.row < w.rows + 0.5 && p.across > 0.62; if (now && !on) strokes++; on = now }
      expect(strokes).toBe(2)
    })
    and('寫字在合計下面的空白行，不壓在寫好的字上', (w) => {
      const wrote = (w.one as PenAt[]).filter((p) => onPaper(p) && p.row > w.rows + 0.6)
      expect(wrote.length).toBeGreaterThan(200)
      expect(Math.min(...wrote.map((p) => p.row))).toBeGreaterThan(blankOf(w.rows, true) - 0.25)
    })
    and('筆往上走的時候離開紙，不會劃過整頁', (w) => {
      let low = 0
      for (const p of w.film as PenAt[]) { if (!onPaper(p)) { low = 0; continue } expect(p.row).toBeGreaterThan(low - 0.25); low = Math.max(low, p.row) }
    })
    and('一半以上的時間手在下面，寫好的字看得到', (w) => {
      expect((w.one as PenAt[]).filter((p) => p.row > w.rows + 0.6).length / w.one.length).toBeGreaterThan(0.5)
    })
    and('每一格都接得上，不會跳', (w) => {
      const f = w.film as PenAt[]
      for (let k = 1; k < f.length; k++) {
        expect(Math.abs(f[k].row - f[k - 1].row)).toBeLessThan(0.35)
        expect(Math.abs(f[k].across - f[k - 1].across)).toBeLessThan(0.1)
        expect(Math.abs(f[k].up - f[k - 1].up)).toBeLessThan(0.12)
      }
    })
  })
  scenario('開店前要做的事沒有合計：不畫線，一樣寫在空白行', ({ given, then }) => {
    given('右頁 7 件事、沒有合計', (w) => { w.film = filmed(7, false, 1) })
    then('對完 7 行就到第 8 行寫', (w) => {
      expect(blankOf(7, false)).toBeCloseTo(7.1, 6)
      expect((w.film as PenAt[]).filter((p) => onPaper(p) && p.row > 6.5).every((p) => p.row > 6.85)).toBe(true)
    })
  })
})
