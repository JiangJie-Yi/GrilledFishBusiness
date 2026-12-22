import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { EACH_MOST, EACH_OF, HAND_MIN, OWED_HARD, OWED_LAST, OWED_MOST, PAST_CLOSE, TURNED_MOST, eachMin, gapOf, lateFate, staffStay, takesOrder, wantedOf } from '@/game/guests/lastOrders'
import { AHEAD_MIN, PREP_MIN, readyIn } from '@/game/guests/phoneOrders'
import { CLOSE_HARD, CLOSE_LAST } from '@/app/timing'

// (item 1837: takeaways taken round closing were never made or never handed over, the staff gone home on them)
feature('打烊前後的外帶不丟單（第 1837 項）', () => {
  scenario('收單前先估做不做得完', ({ given, then, but, and }) => {
    given('廚房照平常的速度，前面沒有人在等火', (w) => { w.each = eachMin([]); w.ahead = 0 })
    then('離打烊兩小時，烤半小時的魚收', (w) => { expect(takesOrder([30], 120, w.ahead, w.each, false)).toBe(true) })
    but('離打烊 20 分鐘，烤半小時的魚不收', (w) => { expect(takesOrder([30], 20, w.ahead, w.each, false)).toBe(false) })
    and('離打烊 20 分鐘，烤 5 分鐘的青辣椒收', (w) => { expect(takesOrder([5], 20, w.ahead, w.each, false)).toBe(true) })
    but('最後幾分鐘，什麼都不收', (w) => { expect(takesOrder([5], 5, w.ahead, w.each, false)).toBe(false) })
  })
  scenario('前面排著很多串，就不收趕不上的', ({ given, then, but }) => {
    given('離打烊 60 分鐘，廚房照平常的速度', (w) => { w.left = 60; w.each = eachMin([]) })
    then('沒有人排隊時，一條魚收', (w) => { expect(takesOrder([20], w.left, 0, w.each, false)).toBe(true) })
    but('前面有 14 串在等火時不收', (w) => { expect(takesOrder([20], w.left, 14, w.each, false)).toBe(false) })
  })
  // (item 1837: measured on a busy night: the board went down a skewer every 12 minutes, where three were reckoned for each)
  scenario('今晚的火慢，就照剛才幾串等多久估', ({ given, when, then, and, but }) => {
    given(`剛才 ${EACH_OF} 串，都等了 10 分鐘才輪到`, (w) => { w.gaps = Array(EACH_OF).fill(10) })
    when('估一串要等多久', (w) => { w.each = eachMin(w.gaps) })
    then('一串 10 分鐘，不是平常的 3 分鐘', (w) => { expect(w.each).toBe(10); expect(eachMin([])).toBe(AHEAD_MIN) })
    and('離打烊 60 分鐘、前面 6 串，平常收得下的，今晚不收', (w) => {
      expect(takesOrder([20], 60, 6, AHEAD_MIN, false)).toBe(true)
      expect(takesOrder([20], 60, 6, w.each, false)).toBe(false)
    })
    but('前面沒有人在等，照樣收', (w) => { expect(takesOrder([20], 60, 0, w.each, false)).toBe(true) })
    and('跟電話那頭說的時間也照今晚的速度', (w) => { expect(readyIn([20], 6, w.each) - readyIn([20], 6)).toBeGreaterThanOrEqual(6 * (10 - AHEAD_MIN) - 5) })
    and('只有一串卡住、其他都快，就只慢一點點', () => { expect(eachMin([...Array(EACH_OF - 1).fill(AHEAD_MIN), 35])).toBe(7) })
  })
  scenario('沒東西烤的空檔不算火慢', ({ given, then, but }) => {
    given('一串在第 100 分鐘點的，上一串是一小時前上的火', (w) => { w.asked = 100; w.last = 40 })
    then('備好料就上火的，不算等', (w) => { expect(gapOf(w.asked + PREP_MIN, w.last, w.asked)).toBe(0) })
    but('備好料又等了 12 分鐘才上火的，算 12 分鐘', (w) => { expect(gapOf(w.asked + PREP_MIN + 12, w.last, w.asked)).toBe(12) })
    then('前一串剛上火，就從那時算起', (w) => { expect(gapOf(130, 123, w.asked)).toBe(7) })
  })
  scenario('火停住了，等越久估得越慢，不用等到下一串上火才知道', ({ given, then, and }) => {
    given('剛才都照平常的速度，排第一的那串已經等了 48 分鐘', (w) => { w.gaps = Array(EACH_OF).fill(AHEAD_MIN); w.standing = 48 })
    then('一串不只 3 分鐘了', (w) => { expect(eachMin(w.gaps, w.standing)).toBe(8) })
    and('才等一下下的不算', (w) => { expect(eachMin(w.gaps, 2)).toBe(AHEAD_MIN) })
    and('不會比平常快，也不會無限慢', () => { expect(eachMin(Array(EACH_OF).fill(0))).toBe(AHEAD_MIN); expect(eachMin(Array(EACH_OF).fill(90), 500)).toBe(EACH_MOST) })
  })
  // (item 1837: closing up, those hurried out had left their skewers on the board; every one was cooked, for the staff's supper, before the takeaway's)
  scenario('打烊後，走掉的客人點的不再烤，火先給還在等的', ({ given, when, then, and, but }) => {
    given('板子上依序是兩條鯖魚、一串青椒、一條鯖魚、一顆飯糰；店裡只剩外帶在等一條鯖魚、一顆飯糰', (w) => {
      w.board = [{ key: 'a', id: 'Mackerel' }, { key: 'b', id: 'Mackerel' }, { key: 'c', id: 'GreenPepper' }, { key: 'd', id: 'Mackerel' }, { key: 'e', id: 'Onigiri' }]
      w.owed = { Mackerel: 1, Onigiri: 1 }
    })
    when('主廚看還要烤哪些', (w) => { w.wanted = wantedOf<{ key: string; id: string }>(w.board, w.owed, {}).map((p) => p.key) })
    then('只烤第一條鯖魚跟飯糰', (w) => { expect(w.wanted).toEqual(['a', 'e']) })
    but('那條鯖魚已經在火上，就只剩飯糰', (w) => { expect(wantedOf<{ key: string; id: string }>(w.board, w.owed, { Mackerel: 1 }).map((p) => p.key)).toEqual(['e']) })
    and('還有人等兩條鯖魚，就照順序烤兩條', (w) => { expect(wantedOf<{ key: string; id: string }>(w.board, { Mackerel: 2 }, {}).map((p) => p.key)).toEqual(['a', 'b']) })
    and('誰都不等了，就都不烤', (w) => { expect(wantedOf(w.board, {}, {})).toEqual([]) })
  })
  scenario('收了的單做完、交出去，員工才下班', ({ given, then, but, and }) => {
    given('四點半打烊，還有一張說好四點三十五分做好的單', (w) => { w.close = 1000; w.o = { ready: false, taken: false, handed: false, due: 1005 } })
    then('打烊後 29 分以內，還在做的就等它做完，員工不走', (w) => {
      expect(lateFate(w.o, OWED_HARD - 1, w.close + OWED_HARD - 1)).toBe('wait')
      expect(staffStay(1, OWED_HARD - 1)).toBe(true)
    })
    and('做好了、只差交到手上的，也等它交出去', (w) => { for (const o of [{ ...w.o, ready: true }, { ...w.o, ready: true, taken: true }]) expect(lateFate(o, OWED_HARD, w.close + OWED_HARD)).toBe('wait') })
    but('都交出去了，員工就下班', () => { expect(staffStay(0, 1)).toBe(false) })
    and('跟內用客人最晚待到幾點同一個時間', () => { expect(OWED_HARD).toBe(CLOSE_HARD); expect(OWED_LAST).toBe(CLOSE_LAST) })
  })
  scenario('真的超過時限：道歉、退錢、讓客人離開', ({ given, then, and }) => {
    given('打烊後 30 分還沒做好', (w) => { w.close = 1000; w.o = { ready: false, taken: false, handed: false, due: 1005 } })
    then('跟客人道歉、退錢', (w) => { expect(lateFate(w.o, OWED_HARD, w.close + OWED_HARD)).toBe('sorry') })
    and('做好了卻一直沒交出去的，最晚打烊後一小時直接交到手上', (w) => { expect(lateFate({ ...w.o, ready: true, taken: true }, OWED_MOST, w.close + OWED_MOST)).toBe('give') })
    and('已經交到手上的不用道歉', (w) => { expect(lateFate({ ...w.o, ready: true, taken: true, handed: true }, 99, w.close + 99)).toBe('wait') })
    and('員工不會為了一張單待到天亮', () => { expect(staffStay(1, OWED_MOST + OWED_LAST)).toBe(false) })
  })
  scenario('老闆提早收店：剛收的單照說好的時間做完', ({ given, then, and }) => {
    given('晚上十點收店，五分鐘前剛收一張說好 50 分鐘做好的單', (w) => { w.close = 1000; w.o = { ready: false, taken: false, handed: false, due: 1045 } })
    then('收店 30 分鐘後還在等它做完', (w) => { expect(lateFate(w.o, 30, w.close + 30)).toBe('wait') })
    and('說好的時間到了還沒好，才道歉退錢', (w) => { expect(lateFate(w.o, 45, w.close + 45)).toBe('sorry') })
    and('再怎麼久也不超過收店後一小時', (w) => { expect(lateFate({ ...w.o, due: 1200 }, OWED_MOST, w.close + OWED_MOST)).toBe('sorry') })
  })
  // (item 1837: timed over a whole busy night, packed to handed took 34 to 86 minutes, where 20 had been reckoned)
  scenario('收下的單都趕得上：照預估，打烊不久就裝好，員工還在的時候交到手上', ({ then, and }) => {
    const taken = (check: (ready: number, left: number) => void) => {
      let n = 0
      for (let left = 0; left <= 60; left++) for (const cook of [0, 5, 12, 20, 30]) for (const ahead of [0, 3, 8]) for (const each of [3, 6, 12]) {
        if (takesOrder([cook], left, ahead, each, false)) { check(readyIn([cook], ahead, each), left); n++ }
      }
      expect(n).toBeGreaterThan(0)
    }
    then('最晚交出去的時間，就是員工最晚等到的時間', () => { expect(PAST_CLOSE).toBe(OWED_MOST) })
    and('從打烊前一小時到最後一分鐘，收下的每一張，裝好加上排隊結帳都不超過', () => { taken((ready, left) => expect(ready + HAND_MIN).toBeLessThanOrEqual(left + OWED_MOST)) })
    and('而且打烊後 10 分以內就裝好，輪不到道歉', () => { expect(PAST_CLOSE - HAND_MIN).toBe(10); taken((ready, left) => expect(ready).toBeLessThan(left + OWED_HARD)) })
  })
  scenario('一晚最多跟兩位客人說收單了', ({ then }) => { then('之後就不再有人專程進來問', () => { expect(TURNED_MOST).toBe(2) }) })
})
