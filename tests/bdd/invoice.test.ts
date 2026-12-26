import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { KINDS, kindOf } from '@/data/guests'
import { CHANGE_SLIP_STEPS, NOTE_STEPS, newTrayNow, paysByCard, payHands, SLIP_K, TRAY_K, trayAt, trayBeats, trayPays, type TrayBeat } from '@/game/money/till'
import { CARD_DONE, CARD_TAP, CARRIER, cardAt, carrierCode, FEED_K, fedOut, hasCarrier, invoiceOf, invoiceTimes, machineFor, newScanNow, payK, paySpan, payU, realSellerId,
  lastRung, RING_FROM, RING_MOST, ringGo, RUNG_K, rungLines, SCAN_K, scanAt, SELLER_ID, SLIP_STEPS, takesUp, totalAt } from '@/game/money/invoice'
import { printSlip } from '@/game/money/receipts'

// (item 1409, the owner's 「要記得收銀機跟平板是不同的，有就是說會有兩個地方會印發票，但收錢統一再收銀櫃，櫃台總共可以雇用兩位。」「只是刷卡是同一個地方」
// 「然後會問要不要刷載具，這再加入一下，這部份是兩台都可以用。」「如果是刷卡是僅有平版區」)
const IDS = Array.from({ length: 4000 }, (_, i) => i + 1)
const steps = (a: number, b: number) => Array.from({ length: Math.round((b - a) * 1000) + 1 }, (_, i) => a + i / 1000)
const span = (b: TrayBeat, slip: boolean) => trayBeats(slip).find(([n]) => n === b)!
const cash = (k: number) => ({ ...trayAt(k, newTrayNow(), true) })
const card = (k: number) => ({ ...cardAt(k, newTrayNow()) })
const scan = (u: number, has = true) => ({ ...scanAt(u, has, newScanNow()) })

feature('收銀機與平板是兩台：各自印發票，現金只進收銀機，刷卡只在平板那邊（第 1409 項）', () => {
  scenario('一筆帳在哪一台結，發票就從哪一台印', ({ then, and }) => {
    then('刷卡在平板，現金在收銀機', () => { expect(machineFor(true)).toBe('tablet'); expect(machineFor(false)).toBe('register') })
    and('現金都經過找零盤與抽屜，刷卡不經過', () => { expect(trayPays(false)).toBe(true); expect(trayPays(true)).toBe(false) })
  })

  scenario('客人一到就問要不要載具；回答了、帳也打完，才說總共多少；說了才掏錢或拿卡', ({ then, and }) => {
    then('先問，客人聽完才回答', () => { expect((CARRIER.answer - CARRIER.ask) * 5.6).toBeGreaterThan(0.7) })
    and('帳打完、客人也回答了（有載具的已經掃到），才說總共多少', () => {
      for (const c of [true, false]) { expect(totalAt(c)).toBeGreaterThan(RUNG_K); expect(totalAt(c)).toBeGreaterThan(CARRIER.answer) }
      expect(totalAt(true)).toBeGreaterThan(CARRIER.read)
    })
    and('說了總共多少，鈔票或卡片才遞出來', () => {
      for (const c of [true, false]) for (const u of steps(0, totalAt(c))) { const k = payK(u, c); expect(payHands(k, true).reach).toBe(0); expect(cash(k).reach).toBe(0) }
    })
  })

  scenario('帳一樣一樣打進去：手到了鍵上才開始，打完才小計；很長的帳幾樣併成一下', ({ then, and }) => {
    then('手還沒到鍵上時一樣都沒打', () => { for (const n of [1, 4, 11]) expect(rungLines(RING_FROM - 0.001, n)).toBe(0) })
    and('數量只增不減，打完時全部都打了', () => {
      for (const n of [1, 2, 4, 6, 7, 11, 25]) {
        let was = 0
        for (const k of steps(0, 0.25)) { const r = rungLines(k, n); expect(r).toBeGreaterThanOrEqual(was); was = r }
        expect(rungLines(RUNG_K, n)).toBe(n)
      }
    })
    and('六樣以內一樣一下，再多也不超過六下', () => {
      for (const n of [1, 2, 4, 6, 7, 11, 25]) expect(new Set(steps(RING_FROM, RUNG_K).map((k) => rungLines(k, n))).size).toBe(Math.min(n, RING_MOST))
    })
    and('每一下打進去的那一刻手正按在鍵上，兩下之間抬起來', () => {
      for (const n of [1, 3, 6, 11]) {
        const goes = Math.min(n, RING_MOST)
        for (let i = 0; i < goes; i++) expect(ringGo(RING_FROM + (i / goes) * (RUNG_K - RING_FROM), n)).toBeCloseTo(i, 6)
        expect(Math.abs(ringGo(RUNG_K + 0.01, n) % 1)).toBe(0.5)
        expect(ringGo(0, n)).toBe(-0.5)
      }
    })
    and('最後一樣打完手就抬著，不會再多按一下，也不會一格跳上去', () => {
      for (const n of [1, 3, 4, 11]) {
        const goes = Math.min(n, RING_MOST)
        expect(ringGo(lastRung(n), n)).toBeCloseTo(goes - 1, 6)
        let was = ringGo(0, n)
        for (const k of steps(0, 0.25)) { const g = ringGo(k, n); expect(g).toBeGreaterThanOrEqual(was); expect(g - was).toBeLessThan(0.2); expect(g).toBeLessThanOrEqual(goes - 0.5); was = g }
      }
    })
    and('沒有東西的帳一樣也不打', () => { expect(rungLines(0.1, 0)).toBe(0) })
  })

  scenario('有載具的客人把手機伸到掃描器前，嗶一聲才收回去，再付錢', ({ then, and }) => {
    then('手先抬高越過屏風，到了才放低；讀到以後才抬起來收回', () => {
      for (const u of steps(CARRIER.out, CARRIER.home)) { const n = scan(u); if (n.reach > 0 && n.reach < 0.999) expect(n.lift).toBeGreaterThan(0.999) }
      expect(scan(CARRIER.read).reach).toBe(1)
      expect(scan(CARRIER.read).lift).toBe(0)
    })
    and('掃描器先亮紅光，讀到變綠', () => { expect(scan(CARRIER.down).lit).toBe('red'); expect(scan(CARRIER.read + 0.005).lit).toBe('green') })
    and('掃完手收回來以前，鈔票和卡片都沒伸出來', () => {
      for (const u of steps(CARRIER.out, CARRIER.home)) { const k = payK(u, true); expect(payHands(k, true).reach).toBe(0); expect(cash(k).reach).toBe(0) }
    })
    and('付錢的部分整段照舊，只是晚一點開始', () => {
      expect(payK(0.2, true)).toBe(0.2)
      expect(payK(1 + SCAN_K, true)).toBeCloseTo(1, 9)
      for (const k of steps(0.3, 1.3)) expect(payK(payU(k, true), true)).toBeCloseTo(k, 9)
      for (const u of steps(0, 1.5)) expect(payK(u + 0.001, true)).toBeGreaterThanOrEqual(payK(u, true))
    })
    and('沒有載具的不用掃，也不多等', () => { for (const u of steps(0, 1)) { expect(scan(u, false)).toEqual({ reach: 0, lift: 0, lit: null }); expect(payK(u, false)).toBe(u) } })
  })

  scenario('有載具就不印紙本發票，收據紙捲不會少', ({ given, when, then, and }) => {
    given('一百位客人，一捲一百張', (w) => { w.ids = IDS.slice(0, 100); w.roll = 100 })
    when('每位結帳，沒有載具的才印', (w) => {
      w.printed = 0
      for (const id of w.ids) if (invoiceTimes(paysByCard(id), !hasCarrier(id)).print >= 0) { const r = printSlip(w.roll, 0); w.roll = r.roll; w.printed++ }
    })
    then('印出來的就是沒有載具的那些', (w) => { expect(w.printed).toBe(w.ids.filter((id: number) => !hasCarrier(id)).length) })
    and('紙捲剩下有載具的那些份', (w) => { expect(w.roll).toBe(100 - w.printed); expect(w.roll).toBeGreaterThan(25) })
  })

  scenario('誰有載具：小學生和外國觀光客沒有，老人家少，其他人大約一半；同一位客人每次都一樣', ({ then, and }) => {
    then('小學生、外國觀光客都沒有', () => { for (const id of IDS) if (['kid', 'kidGirl', 'foreignTourist'].includes(kindOf(id).kind)) expect(hasCarrier(id)).toBe(false) })
    and('老人家五個裡大約一個', () => {
      const old = IDS.filter((id) => ['grandpa', 'grandma', 'ama'].includes(kindOf(id).kind)), n = old.filter(hasCarrier).length / old.length
      expect(n).toBeGreaterThan(0.12); expect(n).toBeLessThan(0.28)
    })
    and('全部的客人裡四成到五成', () => { const n = IDS.filter(hasCarrier).length / IDS.length; expect(n).toBeGreaterThan(0.4); expect(n).toBeLessThan(0.5) })
    and('其餘每一種客人都有人有', () => { for (const { kind } of KINDS) if (!['kid', 'kidGirl', 'foreignTourist'].includes(kind)) expect(IDS.some((id) => kindOf(id).kind === kind && hasCarrier(id))).toBe(true) })
    and('付現與刷卡的都有人有載具', () => { for (const c of [true, false]) expect(IDS.some((id) => paysByCard(id) === c && hasCarrier(id))).toBe(true) })
    and('手機條碼是斜線加七碼，每次一樣', () => { for (const id of IDS.slice(0, 50)) { expect(carrierCode(id)).toMatch(/^\/[0-9A-Z+\-.]{7}$/); expect(carrierCode(id)).toBe(carrierCode(id)) } })
  })

  scenario('付現：錢收進來才印；撕下發票，和零錢一起放上找零盤', ({ given, then, and }) => {
    given('付現、印紙本的時間表', (w) => { w.t = invoiceTimes(false, true) })
    then('按了現金鍵收銀機才開始出紙', (w) => { expect(w.t.print).toBeGreaterThan(w.t.payIn); expect(fedOut(w.t.payIn, w.t.print)).toBe(0) })
    and('她的手碰到發票以前，紙已經出完', (w) => {
      const [, a, b] = span('change', true)
      expect(w.t.print + FEED_K).toBeLessThanOrEqual(a + CHANGE_SLIP_STEPS.at * (b - a))
      expect(fedOut(w.t.print + FEED_K, w.t.print)).toBeCloseTo(1, 9)
    })
    and('抽屜推回去了，她才探身去撕', (w) => { const [, a, b] = span('change', true); expect(a + CHANGE_SLIP_STEPS.out * (b - a)).toBeGreaterThan(w.t.drawerShut) })
    and('一手拿著零錢等，另一手撕下來交過去，再一起放上盤子', () => {
      const S = CHANGE_SLIP_STEPS
      for (const [a, b] of [[0, S.reach], [S.reach, S.pick], [S.pick, S.out], [S.out, S.met], [S.met, S.at], [S.at, S.torn], [S.torn, S.back], [S.back, S.passed], [S.passed, S.carried], [S.carried, S.laid], [S.laid, 1]]) expect(b).toBeGreaterThan(a)
    })
    and('零錢從抽屜拿起來的時刻跟不印的時候一樣', () => {
      const p = span('change', true), q = span('change', false)
      expect(p[1] + CHANGE_SLIP_STEPS.pick * (p[2] - p[1])).toBeCloseTo(q[1] + 0.24 * (q[2] - q[1]), 3)
    })
    and('放上盤子以後客人才伸手，拿起來才道謝，之後才走', (w) => {
      const [, a, b] = span('change', true), laid = a + CHANGE_SLIP_STEPS.laid * (b - a)
      for (const k of steps(1, w.t.end)) if (cash(k).reach > 0) expect(k).toBeGreaterThan(laid)
      expect(cash(w.t.thanks).taken).toBe(1)
      expect(w.t.handOver).toBeGreaterThanOrEqual(laid)
      expect(cash(w.t.end - 0.01).reach).toBe(0)
      expect(w.t.thanks + 0.14).toBeLessThan(w.t.end)
    })
    and('她的手在盤上時客人的手收著，客人的手在盤上時她沒在做事', (w) => {
      const [, a, b] = span('change', true), [, n0, n1] = span('note', true)
      for (const k of steps(0.25, w.t.end)) {
        const n = cash(k), hers = (k >= a + CHANGE_SLIP_STEPS.carried * (b - a) && k < a + CHANGE_SLIP_STEPS.laid * (b - a)) || (k >= n0 + NOTE_STEPS.over * (n1 - n0) && k < n0 + NOTE_STEPS.pick * (n1 - n0))
        if (hers) expect(n.reach).toBe(0)
        if (n.reach > 0.99 && n.lift < 0.999) expect(n.work).toBe(null)
      }
    })
    and('比存進載具的付錢久一點', (w) => { expect(w.t.end).toBeCloseTo(TRAY_K + SLIP_K, 9) })
  })

  scenario('刷卡：刷過了平板旁的印表機才印；撕下來放上找零盤，客人拿走', ({ given, then, and }) => {
    given('刷卡、印紙本的時間表', (w) => { w.t = invoiceTimes(true, true) })
    then('卡片刷過才開始出紙', (w) => { expect(w.t.print).toBeGreaterThan(w.t.payIn); expect(fedOut(w.t.print - 0.001, w.t.print)).toBe(0) })
    and('撕的時候紙已經出完', (w) => { const u = steps(0.6, 1).find((k) => card(k).workT >= SLIP_STEPS.over)!; expect(fedOut(u, w.t.print)).toBe(1) })
    and('伸到印表機、撕下、拿到盤上、放下，一步接一步', () => { expect(0 < SLIP_STEPS.over && SLIP_STEPS.over < SLIP_STEPS.torn && SLIP_STEPS.torn < SLIP_STEPS.carried && SLIP_STEPS.carried < SLIP_STEPS.laid && SLIP_STEPS.laid < 1).toBe(true) })
    and('她把發票放上盤子時客人的卡已經收回，手沒伸著', () => {
      let seen = 0
      for (const k of steps(0.6, 1.3)) { const n = card(k); if (n.work === 'slip' && n.workT >= SLIP_STEPS.torn && n.workT < SLIP_STEPS.laid) { seen++; expect(n.reach).toBeLessThan(0.01) } }
      expect(seen).toBeGreaterThan(0)
    })
    and('放好了客人才伸手拿，拿到才道謝點頭，之後才走', (w) => {
      const laid = steps(0.6, 1.1).find((k) => card(k).workT >= SLIP_STEPS.laid)!
      for (const k of steps(0.8, w.t.end)) if (card(k).reach > 0) expect(k).toBeGreaterThanOrEqual(laid)
      expect(card(w.t.thanks).taken).toBe(1)
      expect(card(w.t.thanks - 0.005).nod).toBe(0)
      expect(card(w.t.thanks + 0.05).nod).toBeGreaterThan(0)
      expect(card(w.t.end - 0.001).reach).toBe(0)
      expect(w.t.thanks + 0.14).toBeLessThan(w.t.end)
    })
    and('伸手拿的路上手都抬高，越過屏風', () => { for (const k of steps(0.8, 1.3)) { const n = card(k); if (n.reach > 0 && n.reach < 0.999) expect(n.lift).toBeGreaterThan(0.999) } })
    and('抽屜整段關著、不說找零', (w) => { expect(w.t.handOver).toBe(-1) })
    and('客人拿卡伸出去、收回來的路上手也抬高，越過屏風；卡片感應時才放低', () => {
      for (const p of [true, false]) {
        for (const k of steps(0.2, 0.79)) { const n = { ...cardAt(k, newTrayNow(), p) }; if (n.reach > 0 && n.reach < 0.99) expect(n.lift).toBeGreaterThan(0.99) }
        expect(cardAt(0.5, newTrayNow(), p).lift).toBe(0)
      }
    })
    and('整筆帳她的手都在平板前，直到發票放好', (w) => { for (const k of steps(0, 1.02)) expect(card(k).hands).toBe(true); expect(card(w.t.thanks).hands).toBe(false) })
    and('每一格算的時候不新建東西', () => { const n = newTrayNow(); expect(cardAt(0.9, n)).toBe(n); const s = newScanNow(); expect(scanAt(0.2, true, s)).toBe(s) })
  })

  scenario('刷卡、存進載具：刷過了在平板上按一下就好，不印、不放盤', ({ then, and }) => {
    const none = (k: number) => ({ ...cardAt(k, newTrayNow(), false) }), t = invoiceTimes(true, false)
    then('卡片刷過才按平板，按完手才收', () => { expect(CARD_TAP).toBeGreaterThan(t.payIn); expect(none(CARD_TAP).hands).toBe(true); expect(none(CARD_DONE).hands).toBe(false) })
    and('沒有撕紙、也沒有第二次伸手', () => { for (const k of steps(0, t.end)) { const n = none(k); expect(n.work).toBe(null); expect(n.taken).toBe(0); if (k > 0.7) expect(n.reach).toBe(0) } })
    and('客人道謝點頭，她也小鞠躬', () => { expect(none(t.thanks + 0.05).nod).toBeGreaterThan(0); expect(none(t.thanks + 0.06).bow).toBeGreaterThan(0); expect(none(t.thanks).nod).toBe(0) })
  })

  scenario('盤上有東西客人才再伸手', ({ then, and }) => {
    then('印了發票就有', () => { expect(takesUp(0, false, true)).toBe(true); expect(takesUp(0, true, true)).toBe(true) })
    and('沒印、付現有找零也有', () => { expect(takesUp(80, false, false)).toBe(true) })
    and('沒印、剛好付清或刷卡就沒有', () => { expect(takesUp(0, false, false)).toBe(false); expect(takesUp(0, true, false)).toBe(false) })
  })

  scenario('紙捲用完又沒有備品：沒有載具的也不印，其他照付', ({ then, and }) => {
    then('不出紙，刷完卡或拿了零錢就走', () => { for (const c of [true, false]) { const t = invoiceTimes(c, false); expect(t.print).toBe(-1); expect(t.end).toBeLessThan(invoiceTimes(c, true).end) } })
    and('沒有載具就不用掃，時間也不多', () => { for (const c of [true, false]) expect(paySpan(c, false, false)).toBe(invoiceTimes(c, false).end) })
  })

  scenario('問載具、印發票不會讓一筆帳拖太久', ({ then }) => {
    then('最久的比以前付現多不到兩成，刷卡的最久 1.3', () => {
      for (const c of [true, false]) expect(paySpan(false, c)).toBeLessThan(TRAY_K * 1.2)
      for (const c of [true, false]) expect(paySpan(true, c)).toBeLessThanOrEqual(1.3)
    })
  })
})

feature('發票印的是台灣的電子發票證明聯，號碼與統編都是編的（第 1409 項）', () => {
  scenario('兩個月一期、民國年、兩個英文加八位數字、四位隨機碼', ({ given, then, and }) => {
    given('遊戲裡晚上七點三十五分、2026 年 12 月 10 日的第 12 張，1,140 元', (w) => { w.v = invoiceOf(12, 1140, 19 * 60 + 35, new Date(2026, 11, 10)) })
    then('期別是 115年11-12月', (w) => { expect(w.v.period).toBe('115年11-12月') })
    and('號碼、隨機碼的格式對', (w) => { expect(w.v.no).toMatch(/^[A-Z]{2}-\d{8}$/); expect(w.v.code).toMatch(/^\d{4}$/) })
    and('時間是遊戲裡的時間', (w) => { expect(w.v.at).toMatch(/^2026-12-10 19:35:\d\d$/) })
    and('總計是帳單的錢', (w) => { expect(w.v.total).toBe(1140) })
    and('一月、二月同一期', () => { expect(invoiceOf(1, 1, 0, new Date(2026, 0, 3)).period).toBe('115年01-02月'); expect(invoiceOf(1, 1, 0, new Date(2026, 1, 3)).period).toBe('115年01-02月') })
  })
  scenario('每一張的號碼都不同，店的統編不會是真的公司', ({ then, and }) => {
    then('一千張裡沒有重複', () => { const d = new Date(2026, 11, 10); expect(new Set(Array.from({ length: 1000 }, (_, i) => invoiceOf(i, 1, 0, d).no)).size).toBe(1000) })
    and('統編過不了真的統編的檢查', () => { expect(SELLER_ID).toMatch(/^\d{8}$/); expect(realSellerId(SELLER_ID)).toBe(false) })
    and('檢查式認得出真的格式', () => { expect(realSellerId('04595257')).toBe(true) })
  })
})
