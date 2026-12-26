import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { addDay, type DayRecord, type DaySummary } from '@/game/money/daySummary'
import { LEDGER_ROWS, ledgerOf, RECEIPT_OF, SET_UP, slipOf, type Ledger, type LedgerLine } from '@/game/money/ledgerPage'
import { SHOP_COST } from '@/game/money/economy'
import { moneyFigure } from '@/data/currency'
import type { Lang } from '@/data/i18n'

// (item 1949, the owner's 「筆記本的字有點敷衍。」: his account book's two pages were zigzags where its words should be. What's in it now is the shop's own books)
const figure = (x: number) => Math.round(x).toLocaleString('en-US')
const DISH: Record<string, string> = { ayu: '鹽烤香魚', corn: '醬刷玉米' }
const READY = { menu: false, crew: false, stock: false }
const night = (day: number, revenue: number, profit: number, more: Partial<DayRecord> = {}): DayRecord => ({ day, revenue, profit, guests: Math.round(revenue / 600), stars: 4, best: { key: 'ayu', n: 12 }, ...more })
const book = (days: DayRecord[], lang: Lang = 'zh', ready = READY): Ledger => ledgerOf({ days, lang, figure, dish: (k) => DISH[k] ?? null, ready })
const said = (l: LedgerLine) => [l.date, l.what, l.n, l.sum].filter(Boolean).join(' ')

feature('老闆的帳本寫的是店裡真的帳（第 1949 項）', () => {
  scenario('還沒開過店：左頁是開店花了什麼，右頁是開店前要做的事', ({ given, when, then, and }) => {
    given('一間剛頂下來、還沒營業過的店', (w) => { w.days = [] })
    when('翻開帳本', (w) => { w.b = book(w.days) })
    then('左頁一筆一筆是開店的花費，合計就是開業費用', (w) => {
      expect(SET_UP.reduce((n, x) => n + x[4], 0)).toBe(SHOP_COST)
      expect(w.b.left.lines.length).toBe(SET_UP.length)
      expect(w.b.left.total.sum).toBe(figure(SHOP_COST))
    })
    and('貼著的那張收據是備長炭的', () => { expect(SET_UP[RECEIPT_OF][0]).toBe('備長炭') })
    and('右頁是還沒做的事，菜單寫好、人請到、補滿了就打勾', (w) => {
      const done = (b: Ledger) => b.right.lines.filter((l) => l.done).map((l) => l.what)
      expect(done(w.b)).not.toContain('把菜單寫好')
      expect(done(book([], 'zh', { menu: true, crew: false, stock: false }))).toContain('把菜單寫好')
      expect(done(book([], 'zh', { menu: true, crew: true, stock: true })).length).toBe(done(w.b).length + 3)
    })
  })
  scenario('營業過：左頁一晚一筆，右頁把昨晚的帳算清楚', ({ given, when, then, and }) => {
    given('開了兩晚：第一晚賠、第二晚賺', (w) => {
      w.days = [night(1, 18000, -4200), night(2, 25340, 3110, { best: { key: 'corn', n: 21 }, wage: 9000, went: { food: 6200, fuel: 900, utility: 700, rent: 3000, fees: 430, hands: 6, tossed: 320, refunds: 0 } })]
    })
    when('翻開帳本', (w) => { w.b = book(w.days) })
    then('左頁有兩晚的日期、來客、營業額，跟那晚賣最好的菜（紅筆圈起來）', (w) => {
      const lines = w.b.left.lines as LedgerLine[]
      expect(lines.filter((l) => l.date).map(said)).toEqual(['12/4 來客 30 18,000', '12/5 來客 42 25,340'])
      expect(lines.filter((l) => l.ring).map((l) => `${l.what} ${l.n}`)).toEqual(['鹽烤香魚 ×12', '醬刷玉米 ×21'])
    })
    and('賠的那晚是紅字，賺的那晚不是', (w) => {
      const of = (what: string) => (w.b.left.lines as LedgerLine[]).find((l) => l.what === what)
      expect(of('虧')).toMatchObject({ sum: '−4,200', red: true }); expect(of('賺')!.sum).toBe('＋3,110'); expect(of('賺')!.red).toBeUndefined()
    })
    and('右頁：營業額減掉每一筆花費，剛好是昨晚淨賺的', (w) => {
      const [first, ...rest] = w.b.right.lines as LedgerLine[], of = (s?: string) => Number((s ?? '0').replace(/[^\d]/g, ''))
      expect(of(first.sum)).toBe(25340)
      expect(of(first.sum) - rest.filter((l) => !l.red).reduce((n, l) => n + of(l.sum), 0)).toBe(3110)
      expect(w.b.right.total).toMatchObject({ what: '淨賺', sum: '3,110', red: false })
    })
    and('倒掉的食材用紅筆記在旁邊', (w) => { expect((w.b.right.lines as LedgerLine[]).filter((l) => l.red).map(said)).toEqual(['（倒掉的） 320']) })
  })
  scenario('真的一晚都有零頭：寫成整數，照樣加得平', ({ given, then, and }) => {
    const read = (s?: string) => Number((s ?? '0').replace(/[^\d.−]/g, '').replace('−', '-'))
    /** the last night's page: its lines added up, less what it says was left */
    const off = (b: Ledger) => (b.right.lines as LedgerLine[]).filter((l) => !l.red).reduce((n, l) => n + read(l.sum), 0) - read(b.right.total!.sum)
    given('實際開過的一晚：營業額 1251.6、虧 6945.34', (w) => {
      w.days = [night(1, 1251.6, -6945.342636, { wage: 5581.458333, went: { food: 793.4, fuel: 0, utility: 117.366343, rent: 1680, fees: 24.71796, hands: 6, tossed: 0, refunds: 1518 } })]
    })
    then('一筆一筆減完就是虧的數字，每一筆跟真的只差零頭', (w) => {
      const b = book(w.days)
      expect(b.right.total!.sum).toBe('−6,945'); expect(off(b)).toBe(0)
      expect((b.right.lines as LedgerLine[]).map((l) => Math.abs(read(l.sum)))).toEqual([1252, 793, 5582, 117, 1680, 25, 1518])
    })
    and('換成日圓、美金也一樣，開店支出那頁也是', (w) => {
      for (const cur of ['NTD', 'JPY', 'USD'] as const) {
        const as = (days: DayRecord[]) => ledgerOf({ days, lang: 'zh', figure: (x) => moneyFigure(x, cur), dish: () => null, ready: READY }), first = as([])
        expect(Math.abs(off(as(w.days))), cur).toBeLessThan(1e-6)
        expect(Math.abs(first.left.lines.reduce((n, l) => n + read(l.sum), 0) - read(first.left.total!.sum)), cur).toBeLessThan(1e-6)
        const four = as([1, 2, 3, 4].map((d) => night(d, 20000.4 + d, 100.3))), days = four.left.lines.filter((l) => l.date)
        expect(Math.abs(days.reduce((n, l) => n + read(l.sum), 0) - read(four.left.total!.sum)), cur).toBeLessThan(1e-6)
      }
    })
  })
  scenario('以前存的帳沒有花費明細，也照樣算得平', ({ given, then }) => {
    given('一晚的帳，只有營業額、利潤、人事', (w) => { w.b = book([night(3, 20000, 1500, { wage: 8000 })]) })
    then('工資一筆，其他的合成一筆，減完是淨賺的', (w) => {
      expect((w.b.right.lines as LedgerLine[]).map((l) => l.what)).toEqual(['營業額', '工資', '食材、房租等'])
      expect((w.b.right.lines as LedgerLine[]).map((l) => l.sum)).toEqual(['20,000', '−8,000', '−10,500'])
    })
  })
  scenario('開了很久：只留得下最近幾晚，不會寫到格線外面，也不會把一晚切成兩半', ({ given, then, and }) => {
    given('開了 1 到 40 晚', (w) => { w.all = Array.from({ length: 40 }, (_, n) => book(Array.from({ length: n + 1 }, (_, k) => night(k + 1, 20000 + k * 100, 500, { wage: 8000, went: { food: 5000, fuel: 900, utility: 700, rent: 3000, fees: 430, hands: 6, tossed: 320, refunds: 210 } })))) })
    then(`左頁不超過 ${LEDGER_ROWS[0]} 行、右頁不超過 ${LEDGER_ROWS[1]} 行`, (w) => {
      for (const b of w.all as Ledger[]) { expect(b.left.lines.length).toBeLessThanOrEqual(LEDGER_ROWS[0]); expect(b.right.lines.length).toBeLessThanOrEqual(LEDGER_ROWS[1]) }
    })
    and('第一行是一晚的開頭（有日期），最後一筆是最近那晚', (w) => {
      for (const b of w.all as Ledger[]) expect(b.left.lines[0].date).toBeTruthy()
      expect((w.all as Ledger[])[39].left.lines.filter((l) => l.date).at(-1)!.date).toBe('1/12')
    })
  })
  scenario('寫錯的地方：數字寫顛倒了，劃掉再寫對的', ({ given, then, and }) => {
    given('四十晚的帳', (w) => { w.all = Array.from({ length: 40 }, (_, k) => book([night(k + 1, 21573 + k * 131, 800)]).left.lines.find((l) => l.was)).filter(Boolean) })
    then('有些晚上寫錯，不是每晚都錯', (w) => { expect(w.all.length).toBeGreaterThan(3); expect(w.all.length).toBeLessThan(20) })
    and('寫錯的跟對的是同一組數字、只有兩個寫顛倒', (w) => {
      for (const l of w.all as LedgerLine[]) { expect(l.was).not.toBe(l.sum); expect([...l.was!].sort()).toEqual([...l.sum!].sort()) }
    })
    and('不會把 0 換到最前面', () => { for (let s = 0; s < 30; s++) expect(slipOf('20,000', s) ?? '2').toMatch(/^2/) })
  })
  scenario('三種語言、一直沒變就不重寫', ({ given, then, and }) => {
    given('同一晚的帳', (w) => { w.days = [night(1, 18000, 900)] })
    then('日文、英文介面寫的是日文、英文', (w) => {
      expect(book(w.days, 'ja').right.total!.what).toBe('利益'); expect(book(w.days, 'en').right.total!.what).toBe('Made')
    })
    and('結清的章也照語言：中文「訖」、日文「済」、英文「PAID」', () => {
      const stamps = (lang: Lang) => [book([], lang).left.stamp, book([night(1, 18000, 2000)], lang).right.stamp]
      expect((['zh', 'ja', 'en'] as const).map(stamps)).toEqual([['訖', '訖'], ['済', '済'], ['PAID', 'PAID']])
    })
    and('內容沒變，記號就一樣；多了一晚、換了語言就不一樣', (w) => {
      const k = book(w.days).key
      expect(book([...w.days]).key).toBe(k)
      expect(book([...w.days, night(2, 9000, 100)]).key).not.toBe(k)
      expect(book(w.days, 'ja').key).not.toBe(k)
    })
  })
  scenario('打烊記帳時，把那晚花在哪裡一起記下來', ({ given, when, then, and }) => {
    given('一張打烊結算', (w) => {
      w.s = { revenue: 6000, food: 1500, fuel: 200, wage: 2000, utility: 150, overtime: 0, night: 0, rent: 800, platform: 90, cardFee: 60, tossed: 40, refunds: 0, selfUse: 0, labour: 0.33, other: 0, profit: 1200, margin: 0.2, guests: 10, walkedOut: 0, stars: 4, best: null, crew: { n: 6, hours: 40, off: 2 } } satisfies DaySummary
    })
    when('打烊時記進帳本', (w) => { w.days = addDay([], 3, w.s) })
    then('食材、燃料、水電、房租、手續費、幾個人都在', (w) => { expect(w.days[0].went).toEqual({ food: 1500, fuel: 200, utility: 150, rent: 800, fees: 150, hands: 6, tossed: 40, refunds: 0 }) })
    and('同一天開兩次，兩次加在一起，人數取多的那次', (w) => { expect(addDay(w.days, 3, w.s)[0].went).toMatchObject({ food: 3000, rent: 1600, tossed: 80, hands: 6 }) })
  })
})
