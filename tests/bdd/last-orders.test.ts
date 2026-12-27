import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CLOSE_HARD, CLOSE_LAST, EACH_MOST, EACH_OF, NEARLY, OWED_HARD, OWED_LAST, OWED_MOST, PACK_BY, SEEN_MOST, TURNED_MOST, dinersFirst, eachMin, gapOf, lastCrew, lateFate, staysOn, takesOrder, wantedOf } from '@/game/guests/lastOrders'
import { AHEAD_MIN, FETCH_MIN, PREP_MIN, readyIn } from '@/game/guests/phoneOrders'
import { FIRE_LOW, FIRE_OUT, keptRate, roastRate } from '@/game/kitchen/fireTend'
import { FEW_OFF, FEW_TIDY } from '@/data/commuteLines'
import { LINES } from '@/data/lines'

// (item 1837: takeaways taken round closing were never made or never handed over, the staff gone home on them)
feature('打烊前後的外帶不丟單（第 1837 項）', () => {
  scenario('收單前先估：打烊後 20 分內裝得好的才收', ({ given, then, but, and }) => {
    given('廚房照平常的速度，前面沒有人在等火', (w) => { w.each = eachMin([]); w.ahead = 0 })
    then('離打烊 25 分鐘，烤半小時的魚收：打烊後 20 分裝好', (w) => { expect(readyIn([30], w.ahead, w.each) - 25).toBe(20); expect(takesOrder([30], 25, w.ahead, w.each)).toBe(true) })
    but('離打烊 10 分鐘，烤半小時的魚就不收', (w) => { expect(takesOrder([30], 10, w.ahead, w.each)).toBe(false) })
    and('只剩 1 分鐘打烊，烤 5 分鐘的青辣椒照樣收', (w) => { expect(takesOrder([5], 1, w.ahead, w.each)).toBe(true) })
    and('一張單裡有一道來不及，就不收那一道', (w) => { expect(takesOrder([5, 30], 1, w.ahead, w.each)).toBe(false) })
    // (item 1965: handed over by five, the bar cleared and the last two home by half past)
    and('時限比內用客人最晚坐到的早：交出去的時候，內用的也差不多吃完了', () => { expect(PACK_BY).toBeLessThan(CLOSE_HARD); expect(PACK_BY + FETCH_MIN).toBeLessThanOrEqual(CLOSE_HARD) })
  })
  // (item 1837, the Commander's: on the phone, through an app, or come in for it, the same)
  scenario('電話、外送、走進來的，同一套規則', ({ then, and }) => {
    then('估的只有幾點裝得好，不看是怎麼點的', () => { expect(takesOrder([20], 5, 0, AHEAD_MIN)).toBe(readyIn([20], 0) <= 5 + PACK_BY) })
    and('裝好才來拿的，最晚來的時候店裡還有人等著交給他', () => { expect(PACK_BY + FETCH_MIN).toBeLessThan(OWED_MOST) })
  })
  scenario('當場說「今天收單了」，三種語言都有', ({ then, and }) => {
    then('走進來的，在收銀台聽到', () => { expect(LINES.zh.takeoutOver).toContain('今天收單了'); expect(LINES.ja.takeoutOver).toContain('本日は受付終了'); expect(LINES.en.takeoutOver).toContain('orders are over for today') })
    and('打電話來的，在電話裡聽到', () => { expect(LINES.zh.phoneLate).toContain('今天收單了'); expect(LINES.ja.phoneLate).toContain('本日は受付終了'); expect(LINES.en.phoneLate).toContain('orders are over for today') })
    and('外送平台的單退掉，廚房日誌寫著', () => { expect(LINES.zh.phoneTooLate('app')).toContain('今天收單了'); expect(LINES.ja.phoneTooLate('app')).toContain('本日は受付終了'); expect(LINES.en.phoneTooLate('app')).toContain('orders are over for today') })
  })
  scenario('前面排著很多串，就不收趕不上的', ({ given, then, but }) => {
    given('離打烊 40 分鐘，廚房照平常的速度', (w) => { w.left = 40; w.each = eachMin([]) })
    then('沒有人排隊時，一條魚收', (w) => { expect(takesOrder([20], w.left, 0, w.each)).toBe(true) })
    but('前面有 14 串在等火時不收', (w) => { expect(takesOrder([20], w.left, 14, w.each)).toBe(false) })
  })
  // (item 1837: measured on a busy night: the board went down a skewer every 12 minutes, where three were reckoned for each)
  scenario('今晚的火慢，就照剛才幾串等多久估', ({ given, when, then, and, but }) => {
    given(`剛才 ${EACH_OF} 串，都等了 10 分鐘才輪到`, (w) => { w.gaps = Array(EACH_OF).fill(10) })
    when('估一串要等多久', (w) => { w.each = eachMin(w.gaps) })
    then('一串 10 分鐘，不是平常的 3 分鐘', (w) => { expect(w.each).toBe(10); expect(eachMin([])).toBe(AHEAD_MIN) })
    and('離打烊 60 分鐘、前面 6 串，平常收得下的，今晚不收', (w) => {
      expect(takesOrder([20], 60, 6, AHEAD_MIN)).toBe(true)
      expect(takesOrder([20], 60, 6, w.each)).toBe(false)
    })
    but('前面沒有人在等，照樣收', (w) => { expect(takesOrder([20], 60, 0, w.each)).toBe(true) })
    and('跟電話那頭說的時間也照今晚的速度', (w) => { expect(readyIn([20], 6, w.each) - readyIn([20], 6)).toBeGreaterThanOrEqual(6 * (10 - AHEAD_MIN) - 5) })
    and('只有一串卡住、其他都快，就只慢一點點', () => { expect(eachMin([...Array(EACH_OF - 1).fill(AHEAD_MIN), 35])).toBe(7) })
  })
  // (item 1837: a quiet night, nothing on, whoever brings the charcoal shaping rice balls: reckoned by the fire of that moment, a dish that could be made would be turned down)
  scenario('火只是一時弱下去，照廚房平常保持的火力估', ({ given, then, but, and }) => {
    given('離打烊 40 分鐘，要一條烤 35 分鐘的鯖魚，前面沒有人在等', (w) => { w.takes = (fire: number) => takesOrder([35 / keptRate(fire)], 40, 0, AHEAD_MIN) })
    then('火弱到兩成、炭正要添，照樣收', (w) => { expect(w.takes(0.2)).toBe(true); expect(keptRate(0.2)).toBe(roastRate(FIRE_LOW)) })
    but('火快滅了，照餘火估，趕不上就不收', (w) => { expect(w.takes(FIRE_OUT - 0.04)).toBe(false) })
    and('火旺的時候，照旺的估', () => { expect(keptRate(0.8)).toBe(roastRate(0.8)) })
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
  scenario('收了的單做完、交出去，留下的人才下班', ({ given, then, but, and }) => {
    given('四點半打烊，還有一張說好四點三十五分做好的單', (w) => { w.close = 1000; w.o = { ready: false, taken: false, handed: false, due: 1005 } })
    then('打烊後 29 分以內，還在做的就等它做完，有人留著', (w) => {
      expect(lateFate(w.o, OWED_HARD - 1, w.close + OWED_HARD - 1)).toBe('wait')
      expect(staysOn({ eating: false, diners: 0, callers: 1, toGo: 1, late: OWED_HARD - 1 })).toBe('few')
    })
    and('做好了、只差交到手上的，也等它交出去', (w) => { for (const o of [{ ...w.o, ready: true }, { ...w.o, ready: true, taken: true }]) expect(lateFate(o, OWED_HARD, w.close + OWED_HARD)).toBe('wait') })
    but('都交出去、客人也走出門了，就全部下班', () => { expect(staysOn({ eating: false, diners: 0, callers: 0, toGo: 0, late: 1 })).toBe('none') })
    and('跟內用客人最晚坐到幾點同一個時間', () => { expect(OWED_HARD).toBe(CLOSE_HARD) })
  })
  // (item 1837, the Commander's: the one at the fire, the one who packs and one of the floor stay till the last is handed over; the rest off home as ever)
  scenario('打烊後只剩外帶：掌爐、裝盒、外場各留一個人，其他人照常下班', ({ given, when, then, and, but }) => {
    given('老闆在爐邊，今晚有二廚、三廚、兩位外場、收銀、倉儲', (w) => {
      w.crew = [{ id: 'second', role: 'chef', place: 0 }, { id: 'third', role: 'sous', place: 0 }, { id: 'dish', role: 'server', place: 1 }, { id: 'floor', role: 'server', place: 0 },
        { id: 'till', role: 'cashier', place: 0 }, { id: 'stock', role: 'stock', place: 0 }]
    })
    and('還有一張外帶沒交出去', (w) => { w.now = { eating: true, diners: 2, callers: 1, toGo: 1, late: 5 } })
    then('還有客人在吃、在結帳時，大家都在', (w) => { expect(staysOn(w.now)).toBe('all'); expect(staysOn({ ...w.now, eating: false, diners: 1 })).toBe('all') })
    when('最後一位內用的走出門', (w) => { w.now = { eating: false, diners: 0, callers: 1, toGo: 1, late: 12 } })
    then('只留幾個人', (w) => { expect(staysOn(w.now)).toBe('few') })
    and('爐邊的老闆以外，留的是裝盒的三廚、門口那位外場', (w) => { expect(lastCrew(w.crew)).toEqual(['third', 'floor']) })
    and('沒有三廚的晚上，裝盒的是二廚', (w) => { expect(lastCrew(w.crew.filter((m: { role: string }) => m.role !== 'sous'))).toEqual(['second', 'floor']) })
    and('要先收吧台的那位外場說「收好再走」，其他人說「先走了」', () => {
      expect(FEW_TIDY.zh.every((x) => x.includes('收'))).toBe(true); expect(FEW_TIDY.ja.every((x) => x.includes('片付け'))).toBe(true); expect(FEW_TIDY.en.every((x) => x.includes('bar'))).toBe(true)
      expect(FEW_OFF.zh.some((x) => x.includes('收'))).toBe(false); expect(FEW_OFF.ja.some((x) => x.includes('片付け'))).toBe(false); expect(FEW_OFF.en.some((x) => x.includes('bar'))).toBe(false)
    })
    and('外場只有一位，就是他留', (w) => { expect(lastCrew(w.crew.filter((m: { id: string }) => m.id !== 'floor'))).toEqual(['third', 'dish']) })
    but('最後一張剛交出去、客人正走出門的，等他走出去就一起下班', (w) => { expect(staysOn({ ...w.now, toGo: 0 })).toBe('all'); expect(staysOn({ ...w.now, toGo: 0, callers: 0 })).toBe('none') })
  })
  scenario('真的超過時限：道歉、退錢、讓客人離開', ({ given, then, and, but }) => {
    given('打烊後 30 分還沒做好', (w) => { w.close = 1000; w.o = { ready: false, taken: false, handed: false, due: 1005 } })
    then('跟客人道歉、退錢', (w) => { expect(lateFate(w.o, OWED_HARD, w.close + OWED_HARD)).toBe('sorry') })
    and('菜在火上、還要十幾分鐘的，一樣道歉', (w) => { expect(lateFate(w.o, OWED_HARD, w.close + OWED_HARD, NEARLY + 1)).toBe('sorry') })
    but('只差幾分鐘就好的，做完再交', (w) => { expect(lateFate(w.o, OWED_HARD, w.close + OWED_HARD, 6)).toBe('wait') })
    and('那幾分鐘也有限度，打烊後 40 分還沒好就道歉', (w) => { expect(lateFate(w.o, 41, w.close + 41, 1)).toBe('sorry') })
    and('做好了卻一直沒交出去的，最晚打烊後一小時直接交到手上', (w) => { expect(lateFate({ ...w.o, ready: true, taken: true }, OWED_MOST, w.close + OWED_MOST)).toBe('give') })
    and('已經交到手上的不用道歉', (w) => { expect(lateFate({ ...w.o, ready: true, taken: true, handed: true }, 99, w.close + 99)).toBe('wait') })
    and('留下的人不會為了一張單待到天亮', () => { expect(staysOn({ eating: false, diners: 0, callers: 1, toGo: 1, late: OWED_MOST + OWED_LAST })).toBe('none') })
  })
  scenario('老闆提早收店：剛收的單照說好的時間做完', ({ given, then, and }) => {
    given('晚上十點收店，五分鐘前剛收一張說好 50 分鐘做好的單', (w) => { w.close = 1000; w.o = { ready: false, taken: false, handed: false, due: 1045 } })
    then('收店 30 分鐘後還在等它做完', (w) => { expect(lateFate(w.o, 30, w.close + 30)).toBe('wait') })
    and('說好的時間到了還沒好，才道歉退錢', (w) => { expect(lateFate(w.o, 45, w.close + 45)).toBe('sorry') })
    and('再怎麼久也不超過收店後一小時', (w) => { expect(lateFate({ ...w.o, due: 1200 }, OWED_MOST, w.close + OWED_MOST)).toBe('sorry') })
  })
  scenario('收下的單都趕得上：照預估，打烊後 20 分內裝好，留下的人還在的時候交到手上', ({ then, and }) => {
    const taken = (check: (ready: number, left: number) => void) => {
      let n = 0
      for (let left = 0; left <= 60; left++) for (const cook of [0, 5, 12, 20, 30]) for (const ahead of [0, 3, 8]) for (const each of [3, 6, 12]) {
        if (takesOrder([cook], left, ahead, each)) { check(readyIn([cook], ahead, each), left); n++ }
      }
      expect(n).toBeGreaterThan(0)
    }
    then('從打烊前一小時到最後一分鐘，收下的每一張都在時限內裝好，輪不到道歉', () => { taken((ready, left) => expect(ready).toBeLessThanOrEqual(left + OWED_HARD)) })
    and('裝好以後，還有四十分鐘交到客人手上', () => { expect(OWED_MOST - PACK_BY).toBe(40) })
  })
  scenario('一晚最多跟兩位客人說收單了', ({ then }) => { then('之後就不再有人專程進來問', () => { expect(TURNED_MOST).toBe(2) }) })
})

// (item 1842: the staff off home 50 minutes past closing whoever was still in, up to seven of them with their money to pay)
feature('還有客人在店裡就沒有人下班（第 1842 項）', () => {
  const now = { eating: false, diners: 0, callers: 0, toGo: 0 }
  scenario('畫面開著的時候，等最後一位走出門', ({ given, then, and, but }) => {
    given('打烊後一個半小時，還有一位內用的在結帳', (w) => { w.late = 90 })
    then('大家都還在', (w) => { expect(staysOn({ ...now, diners: 1, late: w.late, seen: true })).toBe('all') })
    and('只剩來拿外帶的，留下的人等他走出門', (w) => {
      expect(staysOn({ ...now, callers: 1, toGo: 1, late: w.late, seen: true })).toBe('few')
      expect(staysOn({ ...now, callers: 1, late: w.late, seen: true })).toBe('all')
    })
    but('店裡一個客人都沒有了，就下班', (w) => { expect(staysOn({ ...now, late: w.late, seen: true })).toBe('none') })
    and('沒有人來拿的單，不會讓人等到天亮', () => { expect(staysOn({ ...now, toGo: 1, late: OWED_MOST + OWED_LAST, seen: true })).toBe('none') })
    and('真的有人卡在店裡走不掉，也有個最後的時間', () => { expect(staysOn({ ...now, diners: 1, late: SEEN_MOST, seen: true })).toBe('none') })
  })
  scenario('視窗收起來、畫面沒有在畫的時候，照原本的時間上限', ({ then }) => {
    then('打烊後 50 分就下班（那時店裡的人都不會動）', () => {
      expect(staysOn({ ...now, diners: 1, late: CLOSE_HARD + CLOSE_LAST - 1 })).toBe('all')
      expect(staysOn({ ...now, diners: 1, late: CLOSE_HARD + CLOSE_LAST })).toBe('none')
    })
  })
})

feature('最後點餐以後，內用的菜先上火（第 1842 項）', () => {
  scenario('板子上照點單的先後排著內用與外帶的串', ({ given, when, then, and, but }) => {
    given('外帶先點了兩條魚、一串雞肉，內用後點了一條魚、一串蔥', (w) => { w.board = [{ id: 'fish', n: 1 }, { id: 'fish', n: 2 }, { id: 'chicken', n: 3 }, { id: 'fish', n: 4 }, { id: 'leek', n: 5 }] })
    when('最後點餐以後排上火的順序', (w) => { w.now = dinersFirst(w.board as { id: string; n: number }[], { fish: 1, leek: 1 }, {}) })
    then('內用等的那條魚、那串蔥先上，其他的照原本的先後', (w) => { expect(w.now.map((p: { n: number }) => p.n)).toEqual([1, 5, 2, 3, 4]) })
    and('一串都沒有少', (w) => { expect(w.now.length).toBe(w.board.length) })
    but('內用的那條已經在火上了，就不再讓一條', (w) => { expect(dinersFirst(w.board as { id: string; n: number }[], { fish: 1, leek: 1 }, { fish: 1 }).map((p) => p.n)).toEqual([5, 1, 2, 3, 4]) })
    and('店裡沒有內用的了，照原本的先後', (w) => { expect(dinersFirst(w.board as { id: string; n: number }[], {}, {}).map((p) => p.n)).toEqual([1, 2, 3, 4, 5]) })
  })
})
