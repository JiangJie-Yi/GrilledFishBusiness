import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { END_HOLD, talkTurn, busyUntil, WORD_LATE } from '@/game/money/payTalk'
import { ECHO_BEAT, echoAfter } from '@/game/world/speechPace'

/** a line of a payment: its moment (`at`), the still moment it may hold the paying at (`holdAt`), what's said and how quickly */
type Line = { at: number; holdAt: number; text: string; pace?: number }
/** a payment run through frame by frame, its own time `u` to `end` at `secondsPerU` (x1: 5.6 s; x2 half that): when each line went up (ms, and
 * at what u), and each frame's u it was held at */
function run(lines: Line[], end: number, secondsPerU: number, dt = 1 / 60) {
  let u = 0, t = 0, free = 0, i = 0
  const said: { ms: number; u: number }[] = [], held: number[] = []
  while (u < end && t < 60) {
    if (i < lines.length) {
      const l = lines[i], turn = talkTurn(u, l.at, Math.min(l.holdAt, end - END_HOLD), free, t * 1000)
      if (turn === 'say') { said.push({ ms: t * 1000, u }); free = t * 1000 + echoAfter(l.text, l.pace ?? 1); i++ }
      else if (turn === 'hold') { held.push(u); t += dt; continue }
    }
    u += dt / secondsPerU
    t += dt
  }
  return { said, held, ms: t * 1000 }
}
// (a cash payment, no carrier, an invoice on paper: game/money/invoice's CARRIER and totalAt, till's TRAY_SLIP_TIMES)
const RUNG = 0.195, THANKS = 1.37 + 0.18, END = 1.56 + 0.18
const CASH: Line[] = [
  { at: 0.015, holdAt: RUNG, text: '請問發票要存載具嗎？' },
  { at: 0.15, holdAt: RUNG, text: '不用，給我紙本。', pace: 0.9 },
  { at: RUNG, holdAt: RUNG, text: '好的，一共 NT$375。' },
  { at: 0.73, holdAt: THANKS, text: '收您 NT$1,000。' },
  { at: 1.075 + 0.18, holdAt: THANKS, text: '找您 NT$625，還有您的發票。' },
  { at: THANKS, holdAt: THANKS, text: '謝謝招待，很好吃！', pace: 0.9 },
  { at: THANKS + 0.06, holdAt: END, text: '謝謝光臨，慢走，歡迎再來！' },
]
const STILL = [RUNG, THANKS, END - END_HOLD]

feature('結帳時一人說完，另一人才接話（第 1526 項）', () => {
  for (const [speed, perU] of [['平常的速度', 5.6], ['兩倍速', 2.8], ['四倍速', 1.4]] as const) {
    scenario(`現金結帳、問載具，${speed}`, ({ given, when, then, and, but }) => {
      let r: ReturnType<typeof run>
      given('店員問載具、客人回答、店員說總額、收錢、找錢、兩邊道謝，七句', () => {})
      when('一格一格付完這筆帳', () => { r = run(CASH, END, perU) })
      then('七句都說了，付完以前就說完', () => { expect(r.said.length).toBe(CASH.length) })
      and('每一句都等上一句說完、停一拍才開始，沒有人搶話', () => {
        for (let i = 1; i < r.said.length; i++) {
          const before = CASH[i - 1]
          expect(r.said[i].ms - r.said[i - 1].ms).toBeGreaterThanOrEqual(echoAfter(before.text, before.pace ?? 1) - 17)
          expect(r.said[i].ms - r.said[i - 1].ms).toBeGreaterThanOrEqual(ECHO_BEAT)
        }
      })
      and('沒有一句比它該說的那一刻早', () => { r.said.forEach((s, i) => expect(s.u).toBeGreaterThanOrEqual(CASH[i].at)) })
      but('付款只停在手沒有伸出去的時候：打完帳還沒拿錢、找的錢拿到了、付完', () => {
        // (within two frames of it: the frame a line's said in, the paying's time still goes on)
        expect(r.held.filter((u) => !STILL.some((p) => u >= p && u < p + 2 / 60 / perU + 1e-9)).map((u) => u.toFixed(4))).toEqual([])
      })
    })
  }
  scenario('每一句的時刻之間都夠說完，付款不用等', ({ given, then }) => {
    let r: ReturnType<typeof run>
    given('七句都很短，一句隔一秒多', () => { r = run(CASH.map((l, i) => ({ ...l, at: 0.015 + i * 0.22, text: '好' })), END, 5.6) })
    then('一格都沒停，跟原本一樣久', () => {
      expect(r.held.length).toBe(0)
      expect(r.ms).toBeCloseTo(END * 5600, -2)
    })
  })
  scenario('客人還在回答時，店員打帳的手照樣動，總額等他說完才說', ({ given, then, and }) => {
    let r: ReturnType<typeof run>
    given('平常的速度付一筆現金', () => { r = run(CASH, END, 5.6) })
    then('回答比它的時刻晚，但打帳（總額之前）沒有停', () => {
      expect(r.said[1].u).toBeGreaterThan(CASH[1].at)
      expect(r.held.filter((u) => u < RUNG).length).toBe(0)
    })
    and('總額在回答說完、停一拍之後', () => {
      expect(r.said[2].ms - r.said[1].ms).toBeGreaterThanOrEqual(echoAfter(CASH[1].text, 0.9) - 17)
    })
  })
})

feature('收銀員不會被自己的其他話打斷，也不會蓋過付錢的客人（第 1526 項）', () => {
  const who = (id: string) => (id === 'role:cashier' ? '田中' : id === 'c1' ? '田中' : id)
  scenario('收銀員正在說的話說完、隔一拍，才輪到下一句；同一個人不同的 id 也算', ({ given, then, and }) => {
    const words = [{ id: 'c1', out: 5000 }, { id: 's2', out: 9000 }]
    given('收銀員（c1）的「歡迎光臨」在 5 秒時說完，外場（s2）在 9 秒時說完', () => {})
    then('收銀台的下一句（role:cashier）等到 5 秒再一拍', () => { expect(busyUntil(words, 'role:cashier', who, 4000)).toBe(5000 + ECHO_BEAT) })
    and('外場的話不影響收銀員', () => { expect(busyUntil([{ id: 's2', out: 9000 }], 'c1', who, 4000)).toBe(0) })
  })
  scenario('客人正在跟收銀員說話時，收銀員的其他話等客人說完', ({ given, then, but }) => {
    const hearing = new Map([['田中', 6000]])
    given('付錢的客人（或來拿外帶的客人）對收銀員說的話在 6 秒時說完', () => {})
    then('收銀員要說的別的話（例如回應別人叫的事、下一位的載具）等到 6 秒再一拍', () => { expect(busyUntil([], 'c1', who, 4000, hearing)).toBe(6000 + ECHO_BEAT) })
    but('別的店員不用等', () => { expect(busyUntil([], 's2', who, 4000, hearing)).toBe(0) })
    but('客人已經說完了，就不用等', () => { expect(busyUntil([], 'c1', who, 6500, hearing)).toBe(0) })
  })
  scenario('等太久的話就不說了', ({ then }) => {
    then('超過原本時間 3 秒以上的不說', () => { expect(WORD_LATE).toBe(3000) })
  })
})
