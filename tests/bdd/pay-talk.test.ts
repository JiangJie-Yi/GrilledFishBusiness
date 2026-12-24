import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { END_HOLD, lineTurn, payBriefly, talkSpeed, talkTurn, busyUntil, WORD_LATE, type PayLine } from '@/game/money/payTalk'
import { ECHO_BEAT, echoAfter } from '@/game/world/speechPace'
import { SEE_OFF_SHORT } from '@/data/talkLines'
import { textOf } from '@/game/guests/talkPick'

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

// (item 1842: at closing, one payment held for its seven lines after another, those in the line behind still in it as the shop was shut on them)
feature('後面有人等著付錢時少說話（第 1842 項）', () => {
  const NAMES: PayLine[] = ['ask', 'answer', 'total', 'given', 'change', 'thanks', 'seeOff']
  // (the cashier's word as they go the longest of the short ones)
  const short = SEE_OFF_SHORT.zh.map(textOf).sort((a, b) => echoAfter(b) - echoAfter(a))[0], PAY_IN = CASH[3].at
  const lines = CASH.map((l, i) => ({ ...l, name: NAMES[i] }))
  /** the shop as one's paying: how fast the game's going (by the line said last), others waiting, past last orders, shut */
  type Shop = { speed: (last?: PayLine) => number; waited?: boolean; lastOrders?: boolean; closing?: boolean }
  /** a payment run through frame by frame, the last customer's lines all heard by `heardBy` (ms); `brief` from `from` of its own time on, or as the shop is (`shop`) */
  function pay(perU: number, { from = -1, heardBy = 0, dt = 1 / 60, shop }: { from?: number; heardBy?: number; dt?: number; shop?: Shop } = {}) {
    let u = 0, t = 0, free = heardBy, i = 0, held = 0, asked = false, talk: number | undefined
    const said: { name: PayLine; ms: number; u: number; end: number }[] = []
    while (u < END && t < 60) {
      const speed = shop ? shop.speed(said.at(-1)?.name) : 1
      talk = talkSpeed(talk, speed, t * 1000, said.length ? free : undefined)
      const brief = shop ? payBriefly({ waited: !!shop.waited, speed: talk, lastOrders: !!shop.lastOrders, closing: !!shop.closing }) : from >= 0 && u >= from, l = lines[i]
      const turn = l ? lineTurn(l.name, u, l.at, Math.min(l.holdAt, END - END_HOLD), PAY_IN, free, t * 1000, brief, asked) : 'early'
      if (turn === 'say') { free = t * 1000 + echoAfter(brief && l.name === 'seeOff' ? short : l.text, l.pace ?? 1); said.push({ name: l.name, ms: t * 1000, u, end: free }); if (l.name === 'ask') asked = true; i++ }
      else if (turn === 'drop') { i++; continue }
      else if (turn === 'hold') { held++; t += dt; continue }
      u += (dt * speed) / perU
      t += dt
    }
    return { said, held, ms: t * 1000 }
  }
  // (the three speeds of the shop, at the pace those past closing pay)
  for (const [speed, perU, both] of [['平常的速度', 2.8, true], ['兩倍速', 1.4, true], ['三倍速', 0.94, false]] as const) {
    scenario(`關店時後面排著人，${speed}`, ({ given, when, then, and }) => {
      let r: ReturnType<typeof pay>
      given('一位客人在付錢，後面還有人在等', () => {})
      when('一格一格付完這筆帳', () => { r = pay(perU, { from: 0 }) })
      then(both ? '只說總額和謝謝光臨' : '說了總額就輪到下一位：一筆帳還沒有一句話久', () => { expect(r.said.map((s) => s.name)).toEqual(both ? ['total', 'seeOff'] : ['total']) })
      and('付款一格都沒有停下來等話說完，跟手上的動作一樣久', () => { expect(r.held).toBe(0); expect(r.ms).toBeLessThan(END * perU * 1000 + 40) })
      and('沒有兩句疊在一起', () => { for (let i = 1; i < r.said.length; i++) expect(r.said[i].ms).toBeGreaterThanOrEqual(r.said[i - 1].end - 17) })
    })
  }
  scenario('上一位的「謝謝光臨」還沒說完，下一位就開始付', ({ given, then, and, but }) => {
    let r: ReturnType<typeof pay>
    given('上一句還要 0.8 秒才說完', () => { r = pay(1.4, { from: 0, heardBy: 800 }) })
    then('這一位的總額等它說完才說，不蓋過去', () => { expect(r.said[0].name).toBe('total'); expect(r.said[0].ms).toBeGreaterThanOrEqual(800 - 17) })
    and('付款照樣沒有停', () => { expect(r.held).toBe(0) })
    but('等到錢都收下了還沒輪到，總額就不說了', () => { expect(pay(0.94, { from: 0, heardBy: 5000 }).said.map((s) => s.name)).toEqual([]) })
  })
  scenario('問了載具才有人來排隊：回答照說，其他的省下來', ({ given, then }) => {
    let r: ReturnType<typeof pay>
    given('問了「要存載具嗎」以後，後面來了一位', () => { r = pay(5.6, { from: 0.05 }) })
    then('客人回答、總額、謝謝光臨', () => { expect(r.said.map((s) => s.name)).toEqual(['ask', 'answer', 'total', 'seeOff']) })
  })
  scenario('後面沒有人等，照舊七句', ({ then }) => {
    then('七句都說', () => { expect(pay(2.8).said.map((s) => s.name)).toEqual(NAMES) })
  })
  // (the whole night: an evening's payment at its own pace (PAY_S), not the brisk one of closing; how much of it's said goes by the speed the game's at)
  const PAY_S = 5.6, SPEEDS = [['一倍速', 1], ['兩倍速', 2], ['三倍速', 3]] as const
  const names = (r: ReturnType<typeof pay>) => r.said.map((s) => s.name)
  const apart = (r: ReturnType<typeof pay>) => { for (let i = 1; i < r.said.length; i++) expect(r.said[i].ms).toBeGreaterThanOrEqual(r.said[i - 1].end - 17) }
  scenario('營業中後面排著人，一倍速：照舊七句', ({ given, when, then, and }) => {
    let r: ReturnType<typeof pay>
    given('一位客人在付錢，後面還有人在等', () => {})
    when('一格一格付完這筆帳', () => { r = pay(PAY_S, { shop: { speed: () => 1, waited: true } }) })
    then('七句都說', () => { expect(names(r)).toEqual(NAMES) })
    and('遊戲時間不到三倍速說完七句的一半，後面的人等得到', () => { expect(r.ms).toBeLessThan((pay(PAY_S, { shop: { speed: () => 3 } }).ms * 3) / 2) })
  })
  for (const [name, speed] of SPEEDS.slice(1)) {
    scenario(`營業中後面排著人，${name}：少說`, ({ given, when, then, and }) => {
      let r: ReturnType<typeof pay>
      given('一位客人在付錢，後面還有人在等', () => {})
      when('一格一格付完這筆帳', () => { r = pay(PAY_S, { shop: { speed: () => speed, waited: true } }) })
      then('只說總額和謝謝光臨', () => { expect(names(r)).toEqual(['total', 'seeOff']) })
      and('付的遊戲時間跟一倍速一樣，沒有停下來等話說完', () => { expect(r.held).toBe(0); expect((r.ms / 1000) * speed / PAY_S).toBeLessThan(END + 0.03) })
      and('沒有兩句疊在一起', () => apart(r))
    })
  }
  scenario('營業中後面沒有人：哪一種速度都是七句', ({ then }) => {
    then('一倍、兩倍、三倍速都說七句', () => { for (const [, speed] of SPEEDS) expect(names(pay(PAY_S, { shop: { speed: () => speed } }))).toEqual(NAMES) })
  })
  scenario('04:00 最後點餐以後，跟速度無關', ({ then, and, but }) => {
    then('有人在等，三種速度都少說', () => { for (const [, speed] of SPEEDS) expect(payBriefly({ waited: true, speed, lastOrders: true, closing: false })).toBe(true) })
    but('沒有人在等，還是七句', () => { for (const [, speed] of SPEEDS) expect(payBriefly({ waited: false, speed, lastOrders: true, closing: false })).toBe(false) })
    and('外場或廚師過來幫忙結的，後面沒有人也少說（他們自己的工作在等）', () => { for (const [, speed] of SPEEDS) expect(payBriefly({ waited: false, speed, lastOrders: false, closing: false, helper: true })).toBe(true) })
    and('打烊以後，後面沒有人也少說', () => { for (const [, speed] of SPEEDS) expect(payBriefly({ waited: false, speed, lastOrders: true, closing: true })).toBe(true) })
  })
  // (the player's own hand on the speed half way through a payment)
  const past = (last: PayLine | undefined, line: PayLine) => !!last && NAMES.indexOf(last) >= NAMES.indexOf(line)
  scenario('付到一半從一倍速換成三倍速：正在說的那一句說完才換', ({ given, when, then, and }) => {
    let r: ReturnType<typeof pay>
    given('一倍速、後面有人在等，收銀員正在說找多少錢', () => {})
    when('這時按了三倍速', () => { r = pay(PAY_S, { shop: { speed: (last) => (past(last, 'change') ? 3 : 1), waited: true } }) })
    then('那一句說完，客人才走', () => { const change = r.said.find((s) => s.name === 'change')!; expect(r.ms).toBeGreaterThanOrEqual(change.end - 17) })
    and('後面的就照三倍速，只剩謝謝光臨', () => { expect(names(r)).toEqual(['ask', 'answer', 'total', 'given', 'change', 'seeOff']) })
    and('沒有兩句疊在一起', () => apart(r))
  })
  scenario('付到一半從三倍速換回一倍速：後面的話照說完', ({ given, when, then, and }) => {
    let r: ReturnType<typeof pay>
    given('三倍速、後面有人在等，收銀員正在說總額', () => {})
    when('這時按了一倍速', () => { r = pay(PAY_S, { shop: { speed: (last) => (past(last, 'total') ? 1 : 3), waited: true } }) })
    then('總額說完，收錢、找錢、兩邊道謝都說', () => { expect(names(r)).toEqual(['total', 'given', 'change', 'thanks', 'seeOff']) })
    and('沒有兩句疊在一起', () => apart(r))
  })
  scenario('暫停不算換速度', ({ then, and }) => {
    then('三倍速付到一半暫停，還是照三倍速', () => { expect(talkSpeed(3, 0, 5000, 0)).toBe(3) })
    and('暫停中才開始付的，先照一倍速，繼續以後才照當時的速度', () => { expect(talkSpeed(undefined, 0, 5000)).toBe(1); expect(talkSpeed(1, 3, 6000)).toBe(3) })
  })
})
