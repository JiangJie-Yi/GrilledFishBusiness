import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BOOK_LINES, CASH_LINES, CASH_RED_LINES, PRAYERS, cashLineText, type BossNow } from '@/data/bossLines'
import { bookSay } from '@/game/staff/bossBook'
import { prayerKind } from '@/game/staff/bossPrayer'
import { CHARCOAL, SACK_STICKS } from '@/game/stock/supplies'
import { deposit, drawerTotal, floatOf, overFloat } from '@/game/money/till'
import { inRed, lastSheet, moneyCues, nightLost } from '@/game/money/moneyWord'
import type { DayRecord } from '@/game/money/daySummary'

/** a day's closing sheet as the books keep it: its day, what it came to */
const sheet = (day: number, profit: number, revenue = 20000): DayRecord => ({ day, revenue, profit, guests: 30, stars: 4, best: null })
/** everything he might say over his order book, the money as it stands (`now`): his book's lines that fit and the charcoal counted */
const book = (now: BossNow) => {
  const out = new Set<string>()
  for (let i = 0; i < 400; i++) out.add(bookSay((i + 0.5) / 400, now, { [CHARCOAL]: SACK_STICKS }, []).zh)
  return [...out]
}
const GOOD = '昨天的營業額……嗯，還不錯。'
const TILL_UP = '昨天有賺，收銀機的錢收起來就不是赤字了。'
const STILL_RED = '昨天有賺，不過帳上還是赤字，得再加把勁。'
const LOST = '昨天虧錢了……得想想辦法。'
const LOST_AGAIN = '昨天又虧了……這樣下去不行。'
/** the change left in the register every night (item 1978: NT$7,660; it was 16,660) */
const FLOAT = drawerTotal(floatOf('NTD'))

feature('老闆講錢的話跟帳對得上（第 1614 項，店主說的：「這有點怪」「老闆說營業額還不錯，但財務是赤字」）', () => {
  scenario('店主截圖那一刻：現金 −10,948，收銀機裡是找零加今晚收的 897；不管昨天賺賠，都不說「還不錯」', ({ given, when, then, and }) => {
    const today = 12
    let inTill = 0, lines: string[] = []
    given('收銀機裡是找零加今晚收的錢', () => {
      expect(FLOAT).toBe(7660)
      inTill = overFloat(deposit({ ...floatOf('NTD') }, 897))
      expect(inTill).toBe(897)
    })
    when('昨天的帳是賺的', () => { lines = book(moneyCues([sheet(today - 2, -16889), sheet(today - 1, 1800)], today, -10948, inTill)) })
    then('說昨天有賺、帳上還是赤字、得再加把勁；不說還不錯', () => {
      expect(lines).toContain(STILL_RED)
      expect(lines.some((l) => l.includes('還不錯'))).toBe(false)
      expect(lines).not.toContain(TILL_UP)
    })
    when('昨天的帳是虧的', () => { lines = book(moneyCues([sheet(today - 1, -16889)], today, -10948, inTill)) })
    then('說昨天虧錢、得想辦法；不說還不錯，也不說有賺', () => {
      expect(lines).toContain(LOST)
      expect(lines.some((l) => l.includes('還不錯') || l.includes('有賺'))).toBe(false)
    })
  })

  scenario('帳上赤字時老闆不會說生意還不錯：昨天賺多少都一樣', ({ then, and }) => {
    then('現金在 −1 到 −50 萬之間，收銀機裡沒有今晚的錢，昨天賺 100 到 5 萬：一句「還不錯」都沒有', () => {
      for (const cash of [-1, -9999, -10948, -500000]) for (const profit of [100, 2000, 50000]) {
        expect(book(moneyCues([sheet(4, profit)], 5, cash, 0)).some((l) => l.includes('還不錯'))).toBe(false)
      }
    })
    and('看畫面上的數字：−0.4 顯示 0 不算赤字，−0.6 顯示 −1 就算（跟現金變紅是同一條線，第 1363 項）', () => {
      expect(book(moneyCues([sheet(4, 2000)], 5, -0.4, 0))).toContain(GOOD)
      expect(book(moneyCues([sheet(4, 2000)], 5, -0.6, 0))).not.toContain(GOOD)
    })
  })

  scenario('昨天有賺、帳上也是正的，才說「還不錯」，而且開心', ({ then, and }) => {
    const lines = book(moneyCues([sheet(4, 3000)], 5, 50000, 0))
    then('說昨天的營業額還不錯', () => { expect(lines).toContain(GOOD) })
    and('不說赤字、不說虧', () => { expect(lines.some((l) => /赤字|虧/.test(l))).toBe(false) })
    and('那一句的表情是開心', () => { expect(BOOK_LINES.find((l) => l.zh === GOOD)?.face).toBe('happy') })
  })

  scenario('昨天有賺、現金是赤字，但收銀機裡今晚收的錢收起來就不赤字：說把收銀機的錢收起來；找零不算', ({ then, and }) => {
    then('現金 −500、收銀機比找零多 897：說收銀機的錢收起來就不是赤字了', () => {
      const lines = book(moneyCues([sheet(4, 2000)], 5, -500, 897))
      expect(lines).toContain(TILL_UP)
      expect(lines).not.toContain(GOOD)
      expect(lines).not.toContain(STILL_RED)
    })
    and('收銀機裡只有找零（剛好 7,660）：那不是營業額，照樣說帳上還是赤字', () => {
      const lines = book(moneyCues([sheet(4, 2000)], 5, -500, overFloat(floatOf('NTD'))))
      expect(lines).toContain(STILL_RED)
      expect(lines).not.toContain(TILL_UP)
    })
    and('收銀機的錢收起來還不夠補：照樣說帳上還是赤字', () => {
      expect(book(moneyCues([sheet(4, 2000)], 5, -10948, 897))).toContain(STILL_RED)
    })
  })

  scenario('昨天虧錢：皺著眉說得想辦法；連著兩晚都虧才說「又虧了」', ({ then, and }) => {
    then('昨天虧、前一晚有賺：說虧錢了，不說「又」', () => {
      const lines = book(moneyCues([sheet(3, 1000), sheet(4, -5000)], 5, 80000, 0))
      expect(lines).toContain(LOST)
      expect(lines).not.toContain(LOST_AGAIN)
    })
    and('昨天和前一晚都虧：「又虧了」也會說', () => {
      const lines = book(moneyCues([sheet(3, -2000), sheet(4, -5000)], 5, 80000, 0))
      expect(lines).toContain(LOST)
      expect(lines).toContain(LOST_AGAIN)
    })
    and('虧錢時現金還是正的也一樣不說還不錯', () => {
      expect(book(moneyCues([sheet(4, -5000)], 5, 80000, 0)).some((l) => l.includes('還不錯'))).toBe(false)
    })
    and('虧錢的兩句是擔心的表情（眉尾垂下），有賺但赤字的兩句是認真的表情', () => {
      for (const zh of [LOST, LOST_AGAIN]) expect(BOOK_LINES.find((l) => l.zh === zh)?.face).toBe('tired')
      for (const zh of [TILL_UP, STILL_RED]) expect(BOOK_LINES.find((l) => l.zh === zh)?.face).toBe('focused')
    })
    and('每一句中日英都有', () => {
      for (const zh of [GOOD, TILL_UP, STILL_RED, LOST, LOST_AGAIN]) {
        const l = BOOK_LINES.find((x) => x.zh === zh)
        expect(l?.ja).toBeTruthy(); expect(l?.en).toBeTruthy()
      }
    })
  })

  scenario('沒有「昨天」的帳就不提昨天的營業額：還沒開過店、上次開店在前天以前、昨天不賺不賠', ({ then, and }) => {
    const money = /營業額|有賺|虧/
    then('一張結算單都沒有：不說', () => { expect(book(moneyCues([], 5, 200000, 0)).some((l) => money.test(l))).toBe(false) })
    and('最後一張是前天的（昨天沒開店）：不說', () => {
      expect(lastSheet([sheet(3, 5000)], 5)).toBe(null)
      expect(book(moneyCues([sheet(3, 5000)], 5, 200000, 0)).some((l) => money.test(l))).toBe(false)
    })
    and('昨天剛好不賺不賠：不說賺也不說虧', () => { expect(book(moneyCues([sheet(4, 0)], 5, 200000, 0)).some((l) => money.test(l))).toBe(false) })
    and('收店後的早上（營業日還算前一晚的）：那一晚就是昨天', () => { expect(book(moneyCues([sheet(5, 3000)], 5, 50000, 0))).toContain(GOOD) })
    and('過了午夜才開的店（單子記在隔一天）也算昨天', () => { expect(book(moneyCues([sheet(5, 3000)], 4, 50000, 0))).toContain(GOOD) })
  })

  scenario('從收銀機取錢、達成今日目標時：帳上還是赤字就不說「有錢賺囉」「收成真好」', ({ then, and }) => {
    const said = (red: boolean) => [...new Set(Array.from({ length: 300 }, (_, i) => cashLineText((i + 0.5) / 300, 'zh', red)))]
    then('赤字時說的是有進帳、離擺脫赤字近一步，每一句都說得到', () => {
      const red = said(true)
      expect(red.length).toBe(CASH_RED_LINES.length)
      for (const l of red) expect(l).not.toMatch(/有錢賺|收成真好|大豐收/)
    })
    and('不是赤字時照舊開心地說收成真好、有錢賺囉', () => { expect(said(false).sort()).toEqual(CASH_LINES.map((l) => l.zh).sort()) })
    and('赤字跟畫面上現金變紅是同一條線', () => {
      expect(inRed(-10948)).toBe(true); expect(inRed(-0.6)).toBe(true)
      expect(inRed(0)).toBe(false); expect(inRed(-0.4)).toBe(false); expect(inRed(200000)).toBe(false)
    })
    and('中日英都有', () => {
      for (const lang of ['ja', 'en'] as const) for (let i = 0; i < CASH_RED_LINES.length; i++) {
        expect(cashLineText((i + 0.5) / CASH_RED_LINES.length, lang, true)).toBe(CASH_RED_LINES[i][lang])
      }
    })
  })

  scenario('晚上收工拜拜：今晚虧錢就不說「今天生意託您的福」', ({ then, and }) => {
    then('今晚的單子是虧的：謝平安、求明天生意好轉', () => {
      expect(nightLost([sheet(5, -9000)], 5)).toBe(true)
      expect(prayerKind(false, true, true, nightLost([sheet(5, -9000)], 5))).toBe('lean')
      for (const l of PRAYERS.lean) expect(l.zh).not.toMatch(/託您的福|興隆/)
    })
    and('今晚有賺：照舊道謝（「今天生意託您的福」那組）', () => {
      expect(nightLost([sheet(5, 3000)], 5)).toBe(false)
      expect(prayerKind(false, true, true, nightLost([sheet(5, 3000)], 5))).toBe('night')
    })
    and('今晚的單子還沒出來、只有昨天的：不拿昨天的來算', () => { expect(nightLost([sheet(4, -9000)], 5)).toBe(false) })
    and('過了午夜才開的店，單子記在隔一天，也算今晚', () => { expect(nightLost([sheet(6, -9000)], 5)).toBe(true) })
  })
})
