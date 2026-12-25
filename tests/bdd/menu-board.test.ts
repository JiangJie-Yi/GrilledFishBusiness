import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DISHES } from '@/data/menu'
import { entryEn, menuEn, type Seasoning } from '@/data/recipes'
import { boardRows, boardSplit, type BoardDish, type BoardRow, boardWidths, rowScale, type RowWide } from '@/game/kitchen/menuBoard'

const dish = (name: string, ja: string, price: number, id?: string): BoardDish => ({ name, ja, price, id })
const SABA = dish('鹽烤鯖魚', '鯖の塩焼き', 220, 'Saba')
const AYU = dish('鹽烤香魚', '鮎の塩焼き', 260, 'Ayu')
const TEMPURA = dish('天婦羅', '天ぷら', 180, 'Tempura')
const RICE = dish('白飯', 'ご飯', 30, 'Rice')
const MISO = dish('味噌湯', '味噌汁', 40, 'MisoSoup')
const names = (rows: BoardRow[]) => rows.map((r) => (r.head ? `[${r.name}]` : `${r.name} ${r.price}`))

feature('門口的菜單看板：照店裡現在的菜單寫，分類寫在它的菜前面（第 1498 項）', () => {
  scenario('菜單上的每道菜都寫上去，同名的只寫一次，價錢跟菜單一樣', ({ given, then }) => {
    const w: { rows: BoardRow[] } = { rows: [] }
    given('菜單上有鯖魚、香魚，鯖魚又出現一次', () => { w.rows = boardRows([SABA, AYU, SABA], 'zh') })
    then('寫兩道，照菜單的順序，各自的價錢', () => { expect(names(w.rows)).toEqual(['鹽烤鯖魚 220', '鹽烤香魚 260']) })
  })
  scenario('菜單不只一類時，每一類的菜前面寫類名；只有一類時不寫', ({ then, and }) => {
    then('烤物、炸物、飯物、湯：四個類名各在自己的菜前面', () => {
      expect(names(boardRows([SABA, AYU, TEMPURA, RICE, MISO], 'zh'))).toEqual(
        ['[烤物]', '鹽烤鯖魚 220', '鹽烤香魚 260', '[炸物]', '天婦羅 180', '[飯物]', '白飯 30', '[湯]', '味噌湯 40'])
    })
    and('只有烤物：不寫類名', () => { expect(boardRows([SABA, AYU], 'zh').some((r) => r.head)).toBe(false) })
  })
  scenario('菜名與類名都照頁面的語言（店主第 1938 項：「菜單沒英語系」，英文頁面的菜名原本是日文）', ({ then, and }) => {
    then('日文', () => { expect(names(boardRows([SABA, TEMPURA], 'ja'))).toEqual(['[焼き物]', '鯖の塩焼き 220', '[揚げ物]', '天ぷら 180']) })
    and('英文：菜名、類名都是英文，調味寫在後面的小字', () => {
      const en = boardRows([{ ...SABA, en: 'Mackerel', note: 'salt' }, { ...SABA, en: 'Mackerel', note: 'miso' }, { ...TEMPURA, en: 'Tempura', note: '' }], 'en')
      expect(names(en)).toEqual(['[Grilled]', 'Mackerel 220', 'Mackerel 220', '[Fried]', 'Tempura 180'])
      expect(en.map((r) => r.note)).toEqual([undefined, 'salt', 'miso', undefined, undefined])
    })
    and('整本菜單做得出來的每一道，英文都沒有中文或日文字', () => {
      const d = DISHES[0]
      for (const it of d.items) for (const dabs of [[], ['salt'], ['soy', 'milk'], ['miso', 'yuzu']] as Seasoning[][]) {
        const x = entryEn(d, { parts: [{ id: it.id, dabs, name: it.name, ja: it.ja ?? it.name }] })
        expect(x.en + x.note).toMatch(/^[\x20-\x7e]+$/)
        expect(x.en).not.toMatch(/grilled/i)
      }
      expect(menuEn('Soy Onigiri', ['miso'], 'Onigiri')).toEqual({ en: 'Onigiri', note: 'miso' })
      expect(menuEn('Salmon', ['lemon', 'salt'], 'Salmon')).toEqual({ en: 'Salmon', note: 'salt & lemon' })
    })
    and('沒有日文名的菜寫原本的名字', () => { expect(boardRows([dish('烤飯糰', '', 60, 'Onigiri')], 'ja')[0].name).toBe('烤飯糰') })
  })
  scenario('還沒有菜單時什麼都不寫（看板寫「準備中」）', ({ then }) => {
    then('沒有任何一行', () => { expect(boardRows([], 'zh')).toEqual([]) })
  })
  scenario('一欄寫得下就只寫一欄；寫不下分兩欄，從中間附近的類名分開', ({ then, and }) => {
    const many = (n: number, heads: number[]): BoardRow[] => Array.from({ length: n }, (_, i) => ({ name: `r${i}`, price: 100, head: heads.includes(i) }))
    then('18 行以內一欄', () => { expect(boardSplit(many(12, [0]), 18)).toBe(12); expect(boardSplit(many(18, [0]), 18)).toBe(18) })
    and('24 行、第 11 行是類名：第二欄從那個類名開始', () => { expect(boardSplit(many(24, [0, 11, 19]), 18)).toBe(11) })
    and('中間附近沒有類名：平均分，兩欄都不超過一半多一行', () => {
      const s = boardSplit(many(25, [0, 3, 22]), 18)
      expect(s).toBe(13)
      expect(25 - s).toBeLessThanOrEqual(13)
    })
    and('類名不會留在第一欄的最後一行，離開它的菜', () => {
      for (let n = 19; n <= 40; n++) {
        for (let h = 2; h < n - 1; h++) {
          const rows = many(n, [0, h])
          const s = boardSplit(rows, 18)
          expect(rows[s - 1].head).toBeFalsy()
        }
      }
    })
    and('菜很多時兩欄差不多長，不會一欄塞滿另一欄幾行', () => {
      for (let n = 19; n <= 40; n++) { const s = boardSplit(many(n, [0]), 18); expect(Math.abs(s - (n - s))).toBeLessThanOrEqual(1) }
    })
  })

  scenario('兩欄照菜名的長短分寬窄：長菜名那一欄比較寬，整塊黑板上最小的字盡量大', ({ then, and }) => {
    // (widths in px at the line's full size; 426 across, the gap taken out, as the board has it)
    const dish = (name: number, price = 40): RowWide => ({ name, price })
    const least = (rows: RowWide[], w: number) => Math.min(...rows.map((r) => rowScale(r, w)))
    then('兩欄的字都寫得下：兩欄一樣寬', () => {
      expect(boardWidths([dish(120), dish(90)], [dish(100), { name: 80, price: 0, head: true }], 426)).toEqual([213, 213])
    })
    and('第一欄有一道很長的菜名、第二欄都很短：第一欄比較寬，最小的字比平分時大', () => {
      const first = [dish(300), dish(150)], second = [dish(100, 30), { name: 120, price: 0, head: true }]
      const [a, b] = boardWidths(first, second, 426)
      expect(a + b).toBe(426)
      expect(a).toBeGreaterThan(b)
      expect(Math.min(least(first, a), least(second, b))).toBeGreaterThan(Math.min(least(first, 213), least(second, 213)) + 0.2)
    })
    and('第二欄不會窄到它自己的字縮得比第一欄最小的還小', () => {
      const first = [dish(300), dish(150)], second = [dish(160, 30), dish(100, 30)]
      const [a, b] = boardWidths(first, second, 426)
      expect(Math.abs(least(first, a) - least(second, b))).toBeLessThan(0.02)
    })
  })
})

