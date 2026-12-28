import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BOOK_WHO, RED_BOOK, type BookPart } from '@/data/redBook'
import { BENCH_SEATS, BENCH_WAIT } from '@/shops/grill/bar'
import { EAT_MINUTES, NEXT_WAIT, STAY_MAX } from '@/game/guests/stay'
import { PACK_MIN, TAKEOUT_MAX } from '@/game/guests/takeout'
import { RING_S } from '@/game/guests/phoneOrders'
import { LAST_CALL_MIN } from '@/game/world/hours'
import { STACK_LOW } from '@/game/service/plates'
import { MENUS } from '@/game/service/menus'
import { CASH } from '@/data/cash'
import { CURRENCIES } from '@/data/currency'
import { floatOf } from '@/game/money/till'

/** every step's words in one language, the book through */
const all = (book: BookPart[], lang: 'zh' | 'ja' | 'en') => book.flatMap((p) => p.pages.flatMap((pg) => pg.steps.map((s) => s.text[lang]))).join('\n')

// (item 1405: the red book on the till counter's low shelf, how the shop runs for each kind of order, written from the game as it plays)
feature('紅皮書', () => {
  scenario('每一部分、每一頁、每一步都有中文、日文和英文，也都標了是誰做的', ({ given, then, and }) => {
    given('收銀台下層的紅皮書', (w) => { w.book = RED_BOOK })
    then('現場客人、外帶客人、外送訂單都各有一部分', (w) => {
      const tabs = (w.book as BookPart[]).map((p) => p.tab.zh)
      for (const t of ['現場客人', '外帶客人', '外送訂單']) expect(tabs).toContain(t)
    })
    and('分頁、標題與每一步都有三種語言', (w) => {
      for (const part of w.book as BookPart[]) {
        expect(part.tab.zh && part.tab.ja && part.tab.en).toBeTruthy()
        expect(part.pages.length).toBeGreaterThan(0)
        for (const page of part.pages) {
          expect(page.title.zh && page.title.ja && page.title.en, page.title.zh).toBeTruthy()
          expect(page.steps.length).toBeGreaterThan(0)
          for (const s of page.steps) expect(s.text.zh && s.text.ja && s.text.en, s.text.zh).toBeTruthy()
        }
      }
    })
    and('每一步的「誰」都是書裡有的身分', (w) => {
      for (const part of w.book as BookPart[]) for (const page of part.pages) for (const s of page.steps) expect(BOOK_WHO[s.who], s.text.zh).toBeTruthy()
    })
  })

  scenario('書裡寫的數字跟店裡的規則一樣（規則改了，這本書也要跟著改）', ({ given, then, and }) => {
    given('紅皮書的中文與日文', (w) => { w.zh = all(RED_BOOK, 'zh'); w.ja = all(RED_BOOK, 'ja') })
    then('候位長凳的位子與等多久', (w) => {
      expect(w.zh).toContain(`共 ${BENCH_SEATS} 位`)
      expect(w.zh).toContain(`等超過 ${BENCH_WAIT} 分`)
    })
    and('用餐時間、等下一道多久、每道吃多久', (w) => {
      expect(w.zh).toContain(`坐滿 ${STAY_MAX} 分`)
      expect(w.zh).toContain(`吃完一道後 ${NEXT_WAIT} 分`)
      expect(w.zh).toContain(`每道吃約 ${EAT_MINUTES} 分`)
    })
    and('外帶：同時幾張、包裝多久、最後點餐在打烊前多久', (w) => {
      expect(w.ja).toContain(`同時に ${TAKEOUT_MAX} 件まで`)
      expect(w.zh).toContain(`包裝約 ${PACK_MIN} 分`)
      expect(w.ja).toContain(`閉店 ${LAST_CALL_MIN} 分前`)
    })
    and('收銀台上那疊紙本菜單有幾份（第 1964 項）', (w) => { expect(w.zh).toContain(`共 ${MENUS} 份`); expect(w.ja).toContain(`全 ${MENUS} 部`) })
    and('手機響多久沒人接就算沒接到', (w) => { expect(w.zh).toContain(`響 ${RING_S} 分`) })
    and('裝盤處少於幾個盤子就補', (w) => { expect(w.zh).toContain(`少於 ${STACK_LOW} 個`) })
    and('抽屜每天留下找零用的錢：小鈔與每種硬幣各十枚（哪種幣別都是，書裡不寫金額，第 1978 項）', (w) => {
      expect(w.zh).toContain('抽屜只留明天找零用的小鈔與每種硬幣各十枚')
      for (const c of CURRENCIES) for (const k of CASH[c].coins) expect(floatOf(c)[k], `${c} ${k}`).toBe(10)
    })
    and('備用金：左邊紙鈔、右邊零錢，每晚補回原樣', (w) => { expect(w.zh).toContain('左邊紙鈔、右邊零錢，每晚補回原樣') })
    and('工讀生做的事：收桌、洗碗、掃地，倉儲休息時補他的位；不碰火、穿串、收錢（第 2029 項）', () => {
      const his = RED_BOOK.flatMap((p) => p.pages).flatMap((pg) => pg.steps).filter((s) => s.who === 'part').map((s) => s.text.zh).join('')
      for (const t of ['收桌', '洗碗', '掃地', '倉儲休息', '補飲料櫃', '火、穿串、收錢都不碰']) expect(his).toContain(t)
    })
  })
})
