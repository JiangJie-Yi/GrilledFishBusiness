import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { afterRefund, breakNote, BUSY_QUEUE, breakDown, changeTill, COIN_LOW, coinsLow, deposit, dishLines, drawerFrom, drawerOpens, drawerTotal, floatOf, kindsIn,
  noteToBreak, openingFloat, overFloat, owedAtTill, payCash, payHands, paysAtTill, paysByCard, refundFor, refundOf, settleKind, smallOf, tabletActive, tabTotal, takeOut, takeTakings,
  tenderOf, tillSettled, TOP_UP_MOST, topUp, type DrawerCash, type Tab } from '@/game/money/till'
import { CAPITAL, cashInHand, evenTill, SHOP_COST, type CashBooks } from '@/game/money/economy'
import { CASH, cashText, unitsOf } from '@/data/cash'
import { CURRENCIES, type Currency } from '@/data/currency'

/** the cash in hand as the shop opens for the first time (item 1978: NT$1,000,000 less what it costs to open) */
const OPEN = CAPITAL - SHOP_COST

feature('收銀櫃的平板與付款方式', () => {
  scenario('平時平板不啟用', ({ given, then }) => {
    given('只有一組客人排隊結帳、付現金', (w) => { w.on = tabletActive(1, false) })
    then('平板不啟用', (w) => { expect(w.on).toBe(false) })
  })

  scenario('排隊結帳到 3 組以上時平板啟用', ({ when, then, but }) => {
    when('排隊的客人有 3 組', (w) => { w.on = tabletActive(BUSY_QUEUE, false) })
    then('平板啟用，當第二台收銀', (w) => { expect(BUSY_QUEUE).toBe(3); expect(w.on).toBe(true) })
    but('只有 2 組時不啟用', () => { expect(tabletActive(2, false)).toBe(false) })
  })

  scenario('客人刷卡時平板啟用，錢櫃不打開', ({ given, then, and }) => {
    given('一位刷卡的客人', (w) => { w.card = true })
    then('平板啟用', (w) => { expect(tabletActive(0, w.card)).toBe(true) })
    and('收銀機的錢櫃不彈出', (w) => { expect(drawerOpens(w.card)).toBe(false); expect(drawerOpens(false)).toBe(true) })
  })

  scenario('大約四成客人刷卡，同一位客人每次都一樣', ({ when, then }) => {
    when('看 1000 位客人', (w) => { w.cards = Array.from({ length: 1000 }, (_, i) => paysByCard(i + 1)).filter(Boolean).length })
    then('刷卡的在三到五成之間，且結果固定', (w) => {
      expect(w.cards).toBeGreaterThan(300)
      expect(w.cards).toBeLessThan(500)
      expect(paysByCard(7)).toBe(paysByCard(7))
    })
  })
})

feature('老闆從收銀機抽屜拿錢', () => {
  scenario('開店時抽屜裡有零錢，沒有最大張的鈔票', ({ given, then }) => {
    given('一天開始的抽屜（台幣、日圓、美元各一個）', (w) => { w.all = CURRENCIES.map((c) => openingFloat(c)) })
    then('有一些零錢，最大張的（千元、一萬、20 元）是 0 張', (w) => {
      for (const d of w.all as DrawerCash[]) { expect(drawerTotal(d)).toBeGreaterThan(0); expect(d[CASH[d.cur].notes[0]]).toBe(0) }
    })
  })

  scenario('付現的客人結帳後，帳單金額進抽屜', ({ given, when, then }) => {
    given('一天開始的抽屜', (w) => { w.d = openingFloat(); w.before = drawerTotal(w.d) })
    when('客人付了 1,140 元的帳', (w) => { w.d = deposit(w.d, 1140) })
    then('抽屜多了 1,140 元，用最少的鈔票和硬幣', (w) => {
      expect(drawerTotal(w.d) - w.before).toBe(1140)
      expect(breakDown(1140)).toMatchObject({ 1000: 1, 100: 1, 10: 4 })
    })
  })

  scenario('老闆點一格，整格的錢拿走，加到總金額', ({ given, when, then, and }) => {
    given('抽屜裡有 10 張五百元鈔', (w) => { w.d = openingFloat() })
    when('老闆點五百元鈔那格', (w) => { const r = takeOut(w.d, 500); w.d2 = r.drawer; w.amount = r.amount })
    then('拿到 5,000 元', (w) => { expect(w.amount).toBe(5000) })
    and('那格空了，其他格不變', (w) => {
      expect(w.d2[500]).toBe(0)
      expect(w.d2[100]).toBe(w.d[100])
      expect(drawerTotal(w.d) - drawerTotal(w.d2)).toBe(5000)
    })
  })

  scenario('空的格子拿不到錢', ({ when, then }) => {
    when('老闆點空的千元鈔那格', (w) => { w.r = takeOut(openingFloat(), 1000) })
    then('拿到 0 元', (w) => { expect(w.r.amount).toBe(0) })
  })
})

// (item 195, the owner's: the drawer's money was counted twice, as the customer ordered and again as it was taken out. Item 1978: the drawer holds the
// currency shown (NT$ here), the books their NT$; it had been yen whatever was shown, a figure for a figure)
feature('現金只算抽屜外的錢，抽屜裡的錢拿出來才加進現金（第 195 項）', () => {
  const start = (): CashBooks => ({ revenue: 0, bought: 0, fuel: 0, wage: 0, setup: SHOP_COST, till: 0, tillIn: 0 })
  const sat = (): Tab => ({ paid: 0, parts: 0, atTill: true })

  scenario('付現的客人：點菜時現金不變，付錢時錢進抽屜，老闆拿出來現金才增加，客人的錢只算一次', ({ given, when, then, and }) => {
    given('開店時現金 NT$900,000，抽屜裡是零用金', (w) => {
      w.books = start(); w.drawer = openingFloat(); w.tab = sat()
      expect(cashInHand(w.books)).toBe(900000)
    })
    when('客人點了 480 元的菜，又從冰箱拿了 40 元的飲料', (w) => {
      w.books.revenue += 480; w.tab.paid += 480; w.tab.parts += 1
      w.books.revenue += 40; w.tab.drink = 40
    })
    then('還沒付錢，現金不變', (w) => { expect(cashInHand(w.books, owedAtTill([w.tab]))).toBe(OPEN) })
    when('客人在收銀台付了現金', (w) => {
      const bill = tabTotal(w.tab)
      w.drawer = deposit(w.drawer, bill); w.books.tillIn += bill; w.tab.settled = true
    })
    then('520 元進了抽屜，現金還是不變', (w) => {
      expect(drawerTotal(w.drawer) - drawerTotal(openingFloat())).toBe(520)
      expect(cashInHand(w.books, owedAtTill([w.tab]))).toBe(OPEN)
    })
    when('老闆把抽屜每一格都拿出來', (w) => {
      for (const k of kindsIn(w.drawer)) { const r = takeOut(w.drawer, k); w.drawer = r.drawer; w.books.till += r.amount }
    })
    then('抽屜空了，現金多了客人的 520 元和零用金', (w) => {
      expect(drawerTotal(w.drawer)).toBe(0)
      expect(cashInHand(w.books, owedAtTill([w.tab]))).toBe(OPEN + 520 + drawerTotal(openingFloat()))
    })
    and('營收只記了一次 520 元', (w) => { expect(w.books.revenue).toBe(520) })
  })

  scenario('刷卡的客人：付款那一刻現金增加，抽屜不變', ({ given, when, then }) => {
    given('一位刷卡的客人點了 760 元的菜', (w) => {
      w.books = start(); w.drawer = openingFloat(); w.tab = sat()
      w.books.revenue += 760; w.tab.paid += 760; w.tab.parts += 2
      expect(cashInHand(w.books, owedAtTill([w.tab]))).toBe(OPEN)
    })
    when('客人在收銀台刷卡', (w) => { w.tab.settled = true })
    then('現金多了 760 元，抽屜裡還是零用金', (w) => {
      expect(cashInHand(w.books, owedAtTill([w.tab]))).toBe(OPEN + 760)
      expect(drawerTotal(w.drawer)).toBe(drawerTotal(openingFloat()))
    })
  })

  // (item 204, the owner's: 「棒金可以不用」: no coin rolls in the drawer any more)
  scenario('零用金拿出來加進現金，但不算營收', ({ given, when, then, and }) => {
    given('開店時的抽屜', (w) => { w.books = start(); w.drawer = openingFloat() })
    when('老闆拿走五百元鈔那格', (w) => {
      const a = takeOut(w.drawer, 500)
      w.drawer = a.drawer; w.books.till += a.amount
    })
    then('現金多了 5,000 元', (w) => { expect(cashInHand(w.books)).toBe(OPEN + 5000) })
    and('營收還是 0', (w) => { expect(w.books.revenue).toBe(0) })
  })

  scenario('等太久生氣走掉、什麼都沒吃的客人：全部退款，不用到收銀台付錢', ({ given, when, then, and }) => {
    given('客人點了兩樣、共 760 元', (w) => {
      w.books = start(); w.tab = sat()
      w.books.revenue += 760; w.tab.paid = 760; w.tab.parts = 2
    })
    when('兩樣都沒吃到就走了', (w) => {
      w.refund = refundOf(w.tab, 2); w.books.revenue -= w.refund; w.tab = afterRefund(w.tab, 2)
    })
    then('退了 760 元，帳單是 0，經過收銀台不付錢', (w) => {
      expect(w.refund).toBe(760)
      expect(tabTotal(w.tab)).toBe(0)
      expect(paysAtTill(w.tab)).toBe(false)
    })
    and('現金跟開店時一樣', (w) => { expect(cashInHand(w.books, owedAtTill([w.tab]))).toBe(OPEN) })
  })

  scenario('吃了一部分就走的客人：收銀台只收吃到的那份', ({ given, when, then }) => {
    given('客人點了三樣、共 900 元', (w) => { w.tab = { ...sat(), paid: 900, parts: 3 } })
    when('有一樣等不到就走了', (w) => { w.tab = afterRefund(w.tab, 1) })
    then('收銀台打的兩道加起來是 600 元', (w) => {
      expect(paysAtTill(w.tab)).toBe(true)
      expect(dishLines(w.tab.paid, w.tab.parts).reduce((a: number, b: number) => a + b, 0)).toBe(600)
      expect(owedAtTill([w.tab])).toBe(600)
    })
  })

  // (item 203: the side miso soup and sake were booked straight into the takings and never put on the bill: never paid at the till, and
  // one whose sake never came was refunded the fish they'd eaten)
  scenario('加點的味噌湯、清酒寫進帳單，收銀台照收', ({ given, when, then, and }) => {
    given('客人點了兩樣、共 760 元', (w) => { w.books = start(); w.books.revenue += 760; w.tab = { ...sat(), paid: 760, parts: 2 } })
    when('又加點一碗 50 元的味噌湯、一壺 280 元的清酒', (w) => {
      w.books.revenue += 50 + 280
      w.tab.side = [{ id: 'MisoSoup', price: 50 }, { id: 'Sake', price: 280 }]
    })
    then('帳單是 1,090 元', (w) => { expect(tabTotal(w.tab)).toBe(1090) })
    and('還沒付以前，現金跟開店時一樣', (w) => { expect(cashInHand(w.books, owedAtTill([w.tab]))).toBe(OPEN) })
  })

  scenario('加點的清酒沒來就走：退清酒的錢，吃到的菜照收', ({ given, when, then, and }) => {
    given('客人點了兩樣共 760 元，加點一壺 280 元的清酒', (w) => {
      w.tab = { ...sat(), paid: 760, parts: 2, side: [{ id: 'Sake', price: 280 }] }
    })
    when('兩樣菜都吃到了，清酒沒來就走了', (w) => { w.r = refundFor(w.tab, ['Sake']) })
    then('退 280 元', (w) => { expect(w.r.back).toBe(280) })
    and('收銀台收 760 元，兩道菜照打', (w) => {
      expect(tabTotal(w.r.tab)).toBe(760)
      expect(w.r.tab.parts).toBe(2)
    })
  })

  scenario('菜沒來、加點的味噌湯喝了：退那道菜的錢，味噌湯照收', ({ given, when, then, and }) => {
    given('客人點了兩樣共 760 元，加點一碗 50 元的味噌湯', (w) => {
      w.tab = { ...sat(), paid: 760, parts: 2, side: [{ id: 'MisoSoup', price: 50 }] }
    })
    when('有一樣菜等不到就走了', (w) => { w.r = refundFor(w.tab, ['Saury']) })
    then('退 380 元', (w) => { expect(w.r.back).toBe(380) })
    and('收銀台收 430 元', (w) => { expect(tabTotal(w.r.tab)).toBe(430) })
  })

  scenario('外帶的客人不在收銀台付：點單時現金就增加', ({ given, when, then }) => {
    given('一張外帶單', (w) => { w.books = start(); w.tab = { paid: 0, parts: 0, atTill: false } })
    when('點了 350 元', (w) => { w.books.revenue += 350; w.tab.paid += 350; w.tab.parts += 1 })
    then('現金多了 350 元', (w) => { expect(cashInHand(w.books, owedAtTill([w.tab]))).toBe(OPEN + 350) })
  })

  scenario('結帳時一道一道打進收銀機，加起來等於帳單', ({ then, and }) => {
    then('1,001 元分三道是 333、333、335', () => { expect(dishLines(1001, 3)).toEqual([333, 333, 335]) })
    and('什麼都沒有就沒有菜的那幾道', () => { expect(dishLines(0, 2)).toEqual([]) })
  })

  scenario('畫面掉了接著玩：抽屜照存下來的樣子，不對的就不用', ({ then, and }) => {
    then('存下來的抽屜照樣讀回來', () => {
      const d = deposit(openingFloat(), 1140)
      expect(drawerFrom(JSON.parse(JSON.stringify(d)))).toEqual(d)
    })
    and('以前的存檔（沒標幣別，千圓到一圓各 10 個、多收了 897）：照台幣的找零，多的 897 還在', () => {
      const d = drawerFrom({ 10000: 0, 5000: 0, 1000: 10, 500: 11, 100: 13, 50: 11, 10: 14, 5: 11, 1: 12 })!
      expect(d.cur).toBe('NTD')
      expect(overFloat(d)).toBe(897)
      expect(d[100]).toBeGreaterThanOrEqual(floatOf('NTD')[100])
    })
    and('存的時候顯示日圓、現在顯示台幣：換成台幣的錢，多收的一樣多', () => {
      const was = deposit(openingFloat('JPY'), unitsOf(1140, 'JPY')), d = drawerFrom(JSON.parse(JSON.stringify(was)))!
      expect(d.cur).toBe('NTD')
      expect(overFloat(d)).toBe(1140)
    })
    and('少一格、負數或不是數字的不用', () => {
      expect(drawerFrom({ ...openingFloat(), 500: -1 })).toBeNull()
      expect(drawerFrom({ 10000: 1 })).toBeNull()
      expect(drawerFrom(null)).toBeNull()
    })
  })
})

feature('結帳時錢經過誰的手（第 1133 項）', () => {
  // (item 1356: what's done with the note once it's on the change tray, and with the change, is the tray's now: change-tray.test.ts)
  scenario('付現金：客人伸手把鈔票放上找零盤', ({ when, then, and }) => {
    when('付帳進行到各個時候', (w) => { w.at = (k: number) => payHands(k, false) })
    then('放鈔票時客人的手伸出去，拿的是鈔票', (w) => { expect(w.at(0.4).with).toBe('note'); expect(w.at(0.4).reach).toBe(1) })
    and('還沒拿出鈔票時手沒伸出去', (w) => { expect(w.at(0.2).reach).toBe(0); expect(w.at(0.2).with).toBe(null) })
  })

  scenario('刷卡：客人把卡伸向讀卡機，收銀員的手不碰抽屜', ({ when, then, and }) => {
    when('刷卡付帳進行到一半', (w) => { w.mid = payHands(0.45, true) })
    then('客人的手伸向讀卡機', (w) => { expect(w.mid.with).toBe('card'); expect(w.mid.reach).toBe(1) })
    and('抽屜不出來，收銀員的手不碰抽屜', () => { expect(drawerOpens(true)).toBe(false) })
  })

  scenario('手是慢慢伸出去、慢慢收回的，不會一格就到', ({ then }) => {
    then('伸手的前後各有一段過渡', () => {
      const r = [0.28, 0.3, 0.32, 0.34].map((k) => payHands(k, false).reach)
      expect(r[0]).toBe(0)
      expect(r[1]).toBeGreaterThan(0)
      expect(r[1]).toBeLessThan(r[2])
      expect(r[3]).toBe(1)
    })
  })

  scenario('沒有在付帳時誰的手都不在錢上', ({ then }) => {
    then('k 小於 0 時什麼都沒有', () => { expect(payHands(-1, false)).toEqual({ reach: 0, with: null }) })
  })
})

// (in yen, as it was made; the other two currencies' in its last scenario, item 1978)
feature('零錢不夠時，收銀員拿千圓鈔去備用金抽屜換一把零錢（第 1414 項）', () => {
  // (a drawer as the day opened, but for its hundreds and its tens nearly gone)
  const short = (): DrawerCash => ({ ...openingFloat('JPY'), 500: 0, 100: 1, 50: 0, 10: 2 })

  scenario('某一種零錢少於 3 個時要換錢', ({ given, then, and }) => {
    given('一天開始的抽屜', (w) => { w.d = openingFloat('JPY') })
    then('零錢都夠，不用換', (w) => { expect(coinsLow(w.d)).toBe(false) })
    and(`百圓剩 ${COIN_LOW - 1} 個時要換，剩 ${COIN_LOW} 個還不用`, (w) => {
      expect(coinsLow({ ...w.d, 100: COIN_LOW - 1 })).toBe(true)
      expect(coinsLow({ ...w.d, 100: COIN_LOW })).toBe(false)
    })
  })

  scenario('換錢不改變抽屜的總額', ({ given, when, then, and }) => {
    given('百圓剩 1 個、十圓剩 2 個的抽屜', (w) => { w.d = { ...openingFloat('JPY'), 100: 1, 10: 2 } })
    when('收銀員拿一張千圓鈔去換', (w) => { w.b = breakNote(w.d) })
    then('換的是千圓鈔，抽屜的總額一樣', (w) => {
      expect(w.b.note).toBe(1000)
      expect(drawerTotal(w.b.drawer)).toBe(drawerTotal(w.d))
      expect(w.b.drawer[1000]).toBe(w.d[1000] - 1)
    })
    and('換來的零錢剛好一千元，先把少的補回來', (w) => {
      expect(drawerTotal(w.b.coins)).toBe(1000)
      expect(w.b.drawer[10]).toBeGreaterThanOrEqual(10)
      expect(w.b.drawer[100]).toBeGreaterThan(w.d[100])
      expect(coinsLow(w.b.drawer)).toBe(false)
    })
  })

  scenario(`一趟最多換 ${TOP_UP_MOST} 張，每種零錢都補回 10 個就不再換（第 1503 項）`, ({ given, when, then, and }) => {
    given('百圓、十圓快沒了，沒有五百圓、五十圓的抽屜', (w) => { w.d = short() })
    when('收銀員趁沒人結帳去換錢', (w) => { w.t = topUp(w.d) })
    then(`換了不超過 ${TOP_UP_MOST} 張千圓鈔，抽屜的總額一樣`, (w) => {
      expect(w.t.notes.length).toBeGreaterThan(1)
      expect(w.t.notes.length).toBeLessThanOrEqual(TOP_UP_MOST)
      expect(w.t.notes.every((n: number) => n === 1000)).toBe(true)
      expect(drawerTotal(w.t.drawer)).toBe(drawerTotal(w.d))
    })
    and('每種零錢都至少有 3 個', (w) => { expect(coinsLow(w.t.drawer)).toBe(false) })
    and('沒用完那幾張的話，每種零錢都回到 10 個', (w) => { if (w.t.notes.length < TOP_UP_MOST) for (const k of [500, 100, 50, 10, 5, 1] as const) expect(w.t.drawer[k]).toBeGreaterThanOrEqual(10) })
    and('零錢夠的抽屜不用跑一趟', () => { expect(topUp(openingFloat('JPY'))).toBe(null) })
  })

  scenario('零錢不夠時先從備用金換，再找錢', ({ given, when, then, and }) => {
    given('百圓、十圓快沒了，沒有五百圓、五十圓的抽屜', (w) => { w.d = short(); w.before = drawerTotal(w.d) })
    when('客人用 2,000 元付 1,280 元的帳（要找 720 元）', (w) => {
      w.plain = payCash(w.d, 1280, 2000)
      w.spare = payCash(w.d, 1280, 2000, true)
    })
    then('不換錢找不開，只能當作客人剛好付清', (w) => {
      expect(w.plain[1000]).toBe(w.d[1000] + 1)
      expect(drawerTotal(w.plain) - w.before).toBe(1280)
    })
    and('先換一張千圓鈔再找：客人的兩張千圓鈔進抽屜、一張換成零錢，抽屜只多了帳單的錢', (w) => {
      expect(w.spare[1000]).toBe(w.d[1000] + 2 - 1)
      expect(drawerTotal(w.spare) - w.before).toBe(1280)
      expect(w.spare[50]).toBeGreaterThan(0)
    })
  })

  scenario('抽屜裡沒有千圓以上的鈔票就不換', ({ given, then }) => {
    given('只剩零錢的抽屜', (w) => { w.d = { ...short(), 1000: 0 } })
    then('沒有可以換的鈔票', (w) => {
      expect(noteToBreak(w.d)).toBe(null)
      expect(breakNote(w.d)).toBe(null)
    })
  })

  scenario('千圓鈔用完時換一張五千圓鈔', ({ given, then }) => {
    given('沒有千圓鈔、有一張五千圓鈔的抽屜', (w) => { w.d = { ...short(), 1000: 0, 5000: 1 } })
    then('拿五千圓鈔去換，換來的零錢剛好五千元', (w) => {
      const b = breakNote(w.d)
      expect(b?.note).toBe(5000)
      expect(drawerTotal(b!.coins)).toBe(5000)
      expect(drawerTotal(b!.drawer)).toBe(drawerTotal(w.d))
    })
  })

  scenario('台幣、美元也一樣：哪種零錢快沒了，換一趟就補回來，總額不變（第 1978 項）', ({ then }) => {
    then('每種零錢都補回找零的數量，換掉的是一張張小鈔', () => {
      for (const cur of CURRENCIES) for (const low of smallOf(cur)) {
        const d = { ...openingFloat(cur), [low]: COIN_LOW - 1 }, t = topUp(d)!
        expect(t, `${cur} ${low}`).not.toBe(null)
        expect(drawerTotal(t.drawer), `${cur} ${low}`).toBe(drawerTotal(d))
        for (const k of smallOf(cur)) expect(t.drawer[k], `${cur} ${low}: ${k}`).toBeGreaterThanOrEqual(floatOf(cur)[k])
        expect(t.notes.length).toBeLessThanOrEqual(TOP_UP_MOST)
      }
    })
  })
})

// (item 1978, the owner's 「每當切換幣值時它是會變動的(美、台、日幣，面額大小及實際樣式)」)
feature('收銀機裡的錢是畫面上選的幣別（第 1978 項）', () => {
  /** a night's bills (NT$), paid in cash into a drawer of `cur`: the drawer after, and what the books have gone into it */
  const night = (cur: Currency) => {
    let d = openingFloat(cur), tillIn = 0
    for (const [i, bill] of [680, 1735, 355, 2412, 98, 1260, 3307, 845].entries()) {
      const due = unitsOf(bill, cur)
      d = payCash(d, due, tenderOf(due, i + 1, cur), true)
      tillIn += bill
    }
    return { d, tillIn }
  }

  scenario('三種幣別各有自己的鈔票與硬幣', ({ then, and }) => {
    then('日圓：一萬、五千、千圓；五百、百、五十、十、五、一圓', () => { expect(CASH.JPY.all).toEqual([10000, 5000, 1000, 500, 100, 50, 10, 5, 1]) })
    and('台幣：千元、五百、百元；五十、十、五、一元', () => { expect(CASH.NTD.all).toEqual([1000, 500, 100, 50, 10, 5, 1]) })
    and('美元：20、10、5、1 元；25、10、5、1 分（用分記）', () => { expect(CASH.USD.all).toEqual([2000, 1000, 500, 100, 25, 10, 5, 1]) })
    and('抽屜裡的格子就是那種錢的，不混別國的', () => { for (const cur of CURRENCIES) expect(kindsIn(openingFloat(cur))).toEqual(CASH[cur].all) })
  })

  scenario('同一筆 NT$680 的帳，三種幣別各付各的錢', ({ then, and }) => {
    const paid = (cur: Currency) => { const due = unitsOf(680, cur), d = openingFloat(cur); return { due, more: drawerTotal(payCash(d, due, tenderOf(due, 5, cur))) - drawerTotal(d) } }
    then('帳單是 ¥3,238、NT$680、US$20.61', () => { expect(CURRENCIES.map((c) => cashText(paid(c).due, c))).toEqual(['NT$680', '¥3,238', 'US$20.61']) })
    and('抽屜剛好多了那麼多：找的零錢都湊得出來', () => { for (const c of CURRENCIES) { const p = paid(c); expect(p.more, c).toBe(p.due) } })
    and('換回帳上的台幣，三種都是 680（差不到 1 元）', () => {
      for (const c of CURRENCIES) expect(Math.abs(overFloat(deposit(openingFloat(c), unitsOf(680, c))) - 680), c).toBeLessThanOrEqual(1)
    })
  })

  scenario('客人給的錢：往上湊整張鈔票，三個人裡有一個連零錢也湊', ({ then, and }) => {
    then('給的都不少於帳單，差最多一張大鈔', () => {
      for (const cur of CURRENCIES) for (let id = 1; id < 300; id++) {
        const due = unitsOf(355 + id * 7, cur), t = tenderOf(due, id, cur)
        expect(t, `${cur} ${due}`).toBeGreaterThanOrEqual(due)
        expect(t - due, `${cur} ${due}`).toBeLessThanOrEqual(CASH[cur].notes[0] + 100)
      }
    })
    and('連零錢也湊的那些人，找回去的零錢比較整（¥3,238 給 ¥4,038，找 ¥800）', () => {
      const some = Array.from({ length: 300 }, (_, id) => tenderOf(3238, id, 'JPY') - 3238)
      const round = some.filter((x) => x % 100 === 0).length
      expect(round).toBeGreaterThan(60)
      expect(round).toBeLessThan(150)
    })
  })

  scenario('營業中換顯示的幣別：抽屜換成那種錢，收進來的一樣多', ({ given, then, and }) => {
    given('用台幣做了一晚生意的抽屜', (w) => { w.n = night('NTD') })
    then('換成日圓、美元：都是找零加上那晚收的（差不到 1 元）', (w) => {
      for (const cur of ['JPY', 'USD'] as const) {
        const d = changeTill(w.n.d, cur)
        expect(d.cur).toBe(cur)
        expect(Math.abs(overFloat(d) - w.n.tillIn), cur).toBeLessThanOrEqual(1)
        for (const k of smallOf(cur)) expect(d[k], `${cur} ${k}`).toBeGreaterThanOrEqual(floatOf(cur)[k])
      }
    })
    and('轉一圈換回台幣，還是一樣多', (w) => { expect(Math.abs(overFloat(changeTill(changeTill(changeTill(w.n.d, 'JPY'), 'USD'), 'NTD')) - w.n.tillIn)).toBeLessThanOrEqual(1) })
    and('同一種幣別就原封不動', (w) => { expect(changeTill(w.n.d, 'NTD')).toBe(w.n.d) })
  })

  scenario('打烊後一格一格收回找零：帳上收進來的，跟進抽屜的對得起來', ({ then, and }) => {
    const counted = (cur: Currency) => {
      const { d, tillIn } = night(cur)
      let drawer = d, till = 0
      for (const k of kindsIn(d)) { const r = settleKind(drawer, k); drawer = r.drawer; till += r.amount }
      return { d, drawer, till, tillIn }
    }
    then('每一格收完就是找零，一格一格加起來等於一次收完的', () => {
      for (const cur of CURRENCIES) { const c = counted(cur); expect(tillSettled(c.drawer), cur).toBe(true); expect(c.till, cur).toBe(overFloat(c.d)) }
    })
    and('跟客人付的帳差不到幾塊錢（日圓、美分的零頭），收好時把這幾塊錢抹平', () => {
      for (const cur of CURRENCIES) {
        const c = counted(cur), b = evenTill({ till: c.till, tillIn: c.tillIn })
        expect(Math.abs(c.till - c.tillIn), cur).toBeLessThanOrEqual(5)
        expect(b.till, cur).toBe(b.tillIn)
      }
    })
    and('差很多的不是零頭（以前的存檔），不去動它', () => { expect(evenTill({ till: 0, tillIn: 897 })).toEqual({ till: 0, tillIn: 897 }) })
    and('按「取出營收」：拿走營收，留下找零那麼多，湊不出來的零頭（不到一張小鈔）也留著', () => {
      for (const cur of CURRENCIES) {
        const { d } = night(cur), r = takeTakings(d), left = drawerTotal(r.drawer) - drawerTotal(openingFloat(cur)), notes = CASH[cur].notes
        expect(left, cur).toBeGreaterThanOrEqual(0)
        expect(left, cur).toBeLessThan(notes[notes.length - 1])
        expect(r.amount + overFloat(r.drawer), cur).toBe(overFloat(d))
      }
    })
  })
})
