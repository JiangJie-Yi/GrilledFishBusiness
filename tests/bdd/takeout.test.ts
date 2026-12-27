import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CLOSE_AT, lastCall, LAST_CALL_MIN, onlyAway, seatsOpen, TAKE_STOP_MIN, takesAway } from '@/game/world/hours'
import { GAME_GUIDE } from '@/data/gameGuide'
import { canRide, kindOf, RIDER_KINDS } from '@/data/guests'
import { boxGoes, LAST_CALL_GAP, PACK_MIN, TAKEOUT_GAP, TAKEOUT_MAX, takeoutGap, takeoutSize } from '@/game/guests/takeout'
import { lateWord, takesOrder } from '@/game/guests/lastOrders'
import { AHEAD_MIN } from '@/game/guests/phoneOrders'
import { LINES } from '@/data/lines'

const at = (h: number, m = 0) => h * 60 + m

feature('外帶與外送', () => {
  // (item 2008, the owner's 「營業時間調整至 16:30 ~ 02:30…營業結束前1H會禁止內用，如果還有客人進來，櫃台會提醒 ; 然後營業結束前0.5H會禁止外帶or外送餐點服務。」)
  scenario('打烊前一小時（01:30）起不收內用，最後半小時（02:00）起外帶外送也收單', ({ then, and, but }) => {
    then('01:30 起不再讓客人入座', () => { expect(lastCall(at(1, 30))).toBe(true); expect(lastCall(at(2, 29))).toBe(true); expect(seatsOpen(at(1, 40))).toBe(false) })
    but('01:29 還可以入座', () => { expect(lastCall(at(1, 29))).toBe(false); expect(seatsOpen(at(1, 29))).toBe(true) })
    and('01:30 到 02:00 之間還做外帶和外送', () => { for (const m of [at(1, 30), at(1, 59)]) { expect(takesAway(m)).toBe(true); expect(onlyAway(m)).toBe(true) } })
    but('02:00 起什麼都不收', () => { for (const m of [at(2), at(2, 29)]) { expect(takesAway(m)).toBe(false); expect(onlyAway(m)).toBe(false); expect(seatsOpen(m)).toBe(false) } })
    and('尖峰與開店時內用、外帶都收', () => { for (const m of [at(16, 30), at(20), at(0)]) { expect(seatsOpen(m)).toBe(true); expect(takesAway(m)).toBe(true); expect(onlyAway(m)).toBe(false) } })
    and('遊戲說明寫的兩個時間跟著一樣', () => {
      const hm = (left: number) => { const m = CLOSE_AT - left; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }
      const line = GAME_GUIDE.flatMap((p) => p.lines).find((l) => l.text.zh.includes('不收內用'))!
      for (const k of ['zh', 'ja', 'en'] as const) for (const left of [LAST_CALL_MIN, TAKE_STOP_MIN]) expect(line.text[k]).toContain(hm(left))
    })
    and('打烊後與開店前都不算', () => { for (const m of [at(2, 30), at(12)]) { expect(lastCall(m)).toBe(false); expect(takesAway(m)).toBe(false) } })
  })
  scenario('最後一小時還有客人進來，櫃台會告訴他', ({ then, and }) => {
    then('想坐下來吃的：內用收了，外帶還可以點', () => { expect(lateWord({ over: true, seat: true }, true)).toBe('seats'); expect(LINES.zh.seatsOver).toContain('外帶還可以') })
    and('02:00 以後，不管要坐還是要外帶，都說今天收單了', () => { for (const seat of [true, false]) expect(lateWord({ over: true, seat }, false)).toBe('all') })
    and('要外帶但來不及做的，說現在點的來不及', () => { expect(lateWord({ over: true }, true)).toBe('over') })
    and('先點好、打烊前沒做完的，跟他道歉', () => { expect(lateWord({}, false)).toBe('late') })
  })
  scenario('只剩外帶的那半小時，外帶來得比較勤', ({ then, but }) => {
    but('那之前、那之後都不加快', () => { expect(onlyAway(at(1, 29))).toBe(false); expect(onlyAway(at(2))).toBe(false) })
    then('間隔縮成四分之一：那半小時（30 秒）會來兩三位', () => {
      expect(takeoutGap(true)).toBe(TAKEOUT_GAP * LAST_CALL_GAP); expect(takeoutGap(false)).toBe(TAKEOUT_GAP)
      expect(30 / takeoutGap(true)).toBeGreaterThan(2)
    })
  })
  scenario('外帶一到兩樣，外送最多三樣；同時最多兩張單在等', ({ then, and }) => {
    then('外帶 1～2 樣', () => { expect(takeoutSize(false, 0)).toBe(1); expect(takeoutSize(false, 0.99)).toBe(2) })
    and('外送 1～3 樣', () => { expect(takeoutSize(true, 0.99)).toBe(3) })
    and(`同時最多 ${TAKEOUT_MAX} 張`, () => { expect(TAKEOUT_MAX).toBe(2) })
  })
  // (item 1837: the second of two who'd walked in stood out at the door, theirs packed and left in the kitchen till the first had theirs)
  scenario('做好的外帶先拿到外帶架上，不等前面那位', ({ given, then, but, and }) => {
    given('兩位走進來點的：一位在收銀台旁等，另一位在門外等，門外那位的先做好', (w) => { w.o = { ready: true, taken: false } })
    then('有人坐收銀台，就先拿出來放在外帶架上', (w) => { expect(boxGoes(w.o, false, true)).toBe(true) })
    but('收銀台沒有人，要等客人站到台前才直接交給他', (w) => { expect(boxGoes(w.o, false, false)).toBe(false); expect(boxGoes(w.o, true, false)).toBe(true) })
    and('還沒裝好、或已經拿出去的，不拿', () => { expect(boxGoes({ ready: false, taken: false }, true, true)).toBe(false); expect(boxGoes({ ready: true, taken: true }, true, true)).toBe(false) })
  })
  scenario('外送員是會做這份工作的人', ({ then, and }) => {
    then('大學生、大叔、不良少年、暴走族、打工的樂團樂手（第 377 項）可以當外送員', () => { expect([...RIDER_KINDS].sort()).toEqual(['bandman', 'bosozoku', 'collegeStudent', 'delinquent', 'uncle']) })
    and('穿浴衣的、小學生、老奶奶、開計程車的不會', () => {
      for (let id = 1; id < 400; id++) if (['yukataLady', 'kid', 'grandma', 'taxiDriver'].includes(kindOf(id).kind)) expect(canRide(id)).toBe(false)
    })
    and('往後找總找得到一位', () => { for (const from of [1, 50, 300]) { let i = from; while (!canRide(i) && i < from + 400) i++; expect(canRide(i)).toBe(true) } })
  })
})

// (item 329: takeaways taken in the last half hour were grilled past closing, the shop kept open an hour longer for them; item 1837: by game/guests/lastOrders'
// estimate, tests/bdd/last-orders: what's packed within half an hour of closing, only the few it takes kept on for it)
feature('最後半小時的外帶只接打烊後 20 分內裝得好的（第 329、1837、1965 項）', () => {
  scenario('04:10 離打烊 20 分鐘', ({ given, then, but }) => {
    given('離打烊 20 分鐘', (w) => { w.left = 20 })
    then('烤 10 分鐘的獅子唐辛子接得下', (w) => { expect(takesOrder([10], w.left, 0, AHEAD_MIN)).toBe(true) })
    but('烤 40 分鐘的接不下', (w) => { expect(takesOrder([40], w.left, 0, AHEAD_MIN)).toBe(false) })
    but('一份裡只要有一道來不及就不接', (w) => { expect(takesOrder([10, 40], w.left, 0, AHEAD_MIN)).toBe(false) })
  })
  scenario('最後幾分鐘只接快的', ({ given, then, but }) => {
    given('再 5 分鐘就打烊', (w) => { w.left = PACK_MIN - 1 })
    then('味噌湯（不用烤）照樣接', (w) => { expect(takesOrder([0], w.left, 0, AHEAD_MIN)).toBe(true) })
    but('烤 29 分鐘的魚不接', (w) => { expect(takesOrder([29], w.left, 0, AHEAD_MIN)).toBe(false) })
  })
})

// (item 1134, the owner's 「外送員也是」: a rider handed their bag said the diners' 「吃得好飽，謝謝老闆！」, and nobody said a word coming in)
feature('外帶客人與外送員在收銀台說的話（第 1134 項）', () => {
  const langs = ['zh', 'ja', 'en'] as const
  scenario('進門先打招呼，外送員說是來取外送的', ({ then, and }) => {
    then('外送員的招呼講明是外送取餐', () => {
      for (let id = 0; id < 6; id++) {
        expect(LINES.zh.takeoutHi(id, true)).toMatch(/外送/)
        expect(LINES.ja.takeoutHi(id, true)).toMatch(/デリバリー|配達|お届け/)
        expect(LINES.en.takeoutHi(id, true).toLowerCase()).toMatch(/deliver|pickup/)
      }
    })
    and('外帶客人的招呼講明是來拿外帶', () => {
      for (let id = 0; id < 6; id++) {
        expect(LINES.zh.takeoutHi(id, false)).toMatch(/外帶/)
        expect(LINES.ja.takeoutHi(id, false)).toMatch(/持ち帰り/)
        expect(LINES.en.takeoutHi(id, false).toLowerCase()).toMatch(/takeaway/)
        // (item 1403: one who rang says they're here for it)
        expect(LINES.zh.takeoutHi(id, false, true)).toMatch(/外帶/)
        expect(LINES.ja.takeoutHi(id, false, true)).toMatch(/持ち帰り/)
        expect(LINES.en.takeoutHi(id, false, true).toLowerCase()).toMatch(/takeaway/)
      }
    })
    and('收銀員回一句請稍等', () => { for (const l of langs) for (const r of [true, false]) expect(LINES[l].takeoutHiBack(r).length).toBeGreaterThan(3) })
  })
  scenario('拿到袋子道謝，不說吃飽了（還沒吃）', ({ then, but }) => {
    then('外帶客人與外送員的道謝都沒有「吃飽、多謝款待」', () => {
      for (let id = 0; id < 6; id++) for (const r of [true, false]) {
        expect(LINES.zh.takeoutThanks(id, r)).not.toMatch(/吃得好飽|招待|很好吃/)
        expect(LINES.ja.takeoutThanks(id, r)).not.toMatch(/ごちそうさま|お腹いっぱい|おいしかった/)
        expect(LINES.en.takeoutThanks(id, r).toLowerCase()).not.toMatch(/so full|gochisousama|that was great/)
      }
    })
    but('內用客人結帳時的道謝照舊（會說吃飽了）', () => {
      expect([0, 1, 2, 3].map((k) => LINES.zh.payThanks(0, k)).some((x) => /吃得好飽|招待/.test(x))).toBe(true)
    })
  })
})
