import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { mayGetUp, tillWait, upAhead } from '@/game/guests/tillQueue'

// (item 1495: the first in line for the till stood down in the genkan with their shoes on, 0.17 from the step and 0.14 from where one stands at the
// cubbies nearest it, the one at their cubby and the one paying either side not giving way: those waiting for it now wait up in the room)
// (one going out's walk in its own terms: the step 2.0 along it, their shoes on there 3.38 long (2.6 s at 1.3 a second), the till 0.77 on from it;
// a body's length 0.6)
const SHOE = 2.0, HOLD = 3.38, PAY = SHOE + HOLD + 0.77, V = 1.3, GAP = 0.6
const wait = (raw: number, o: { ahead?: number; up?: number; taken?: boolean; freeIn?: number; stepIn?: number; going?: boolean; walking?: boolean } = {}) =>
  ({ ...tillWait(raw, SHOE, HOLD, PAY, o.ahead ?? 0, o.up ?? o.ahead ?? 0, o.taken ?? true, o.freeIn ?? 30, o.stepIn ?? 0, V, GAP, o.going ?? false, o.walking ?? false) })

feature('結帳排隊在屋內等，不站在玄關裡', () => {
  scenario('收銀台有人結帳時，排第一的人在屋內、台階前一個身位等，鞋還沒穿', ({ given, then, and }) => {
    let on = wait(0), there = wait(0)
    given('有人在收銀台結帳，還要很久；他從座位走過來', () => { on = wait(SHOE - GAP - 0.3); there = wait(SHOE - GAP) })
    then('還沒走到時照常走，知道自己會停在台階前一個身位', () => { expect(on.held).toBe(false); expect(on.stop).toBeCloseTo(SHOE - GAP, 9) })
    and('走到那裡就停下來等，排進隊伍', () => { expect(there.held).toBe(true); expect(there.inLine).toBe(true) })
    and('等的地方在台階之前（屋內），不是台階下的玄關', () => expect(there.stop).toBeLessThan(SHOE))
  })

  scenario('排第二的人在第一位後面一個身位等', ({ when, then }) => {
    let w = wait(0)
    when('前面已經有一位在排', () => { w = wait(SHOE - 2 * GAP, { ahead: 1 }) })
    then('他在台階前兩個身位停下來', () => { expect(w.held).toBe(true); expect(w.stop).toBeCloseTo(SHOE - 2 * GAP, 9) })
  })

  scenario('收銀台快空出來時，排第一的人算好時間下去穿鞋，穿好鞋剛好空出來，直接走上去', ({ given, when, then, and }) => {
    const DT = 1 / 30
    const w = { raw: SHOE - GAP, going: false, left: 12, freeAt: -1, upAt: -1, heldDown: 0, t: 0, wentAt: -1 }
    given('前一位還要 12 秒才結完帳，他在屋內等', () => expect(wait(w.raw, { freeIn: w.left }).held).toBe(true))
    when('一格一格過去，前一位結完帳離開', () => {
      for (let n = 0; n < 30 * 40 && w.upAt < 0; n++) {
        const tw = wait(w.raw, { taken: w.left > 0, freeIn: Math.max(0, w.left), going: w.going })
        if (tw.going && !w.going) w.wentAt = w.t
        w.going = tw.going
        if (tw.held && w.raw >= SHOE + HOLD) w.heldDown += DT
        if (!tw.held) w.raw = Math.min(PAY, w.raw + V * DT)
        if (w.raw >= PAY) w.upAt = w.t
        w.left -= DT; w.t += DT
        if (w.left <= 0 && w.freeAt < 0) w.freeAt = w.t
      }
    })
    then('他在前一位結完以前就出發下去穿鞋，不是等空了才去', () => { expect(w.wentAt).toBeGreaterThan(0); expect(w.wentAt).toBeLessThan(w.freeAt) })
    and('穿好鞋站在台階邊等收銀台不到 0.1 秒', () => expect(w.heldDown).toBeLessThan(0.1))
    and('前一位結完以後才走到收銀台，晚到的只有從台階走過去的那一段', () => {
      expect(w.upAt).toBeGreaterThanOrEqual(w.freeAt - DT)
      expect(w.upAt - w.freeAt).toBeLessThan((PAY - SHOE - HOLD) / V + 0.1)
    })
  })

  scenario('台階上有別人在換鞋：算上等台階的時間，提早下去', ({ then, and }) => {
    const left = (SHOE + HOLD - (SHOE - GAP)) / V
    then('台階空著，收銀台還要比走過去久一點才空，還不下去', () => expect(wait(SHOE - GAP, { freeIn: left + 1 }).going).toBe(false))
    and('台階上有人還要 2 秒，同樣的時候就出發', () => expect(wait(SHOE - GAP, { freeIn: left + 1, stepIn: 2 }).going).toBe(true))
  })

  scenario('穿好鞋收銀台還沒空：就在台階邊等，不往玄關裡走', ({ when, then }) => {
    let w = wait(0)
    when('他下去穿好鞋，收銀台上的人比預計的久', () => { w = wait(SHOE + HOLD, { freeIn: 5, going: true }) })
    then('他停在台階那裡等', () => { expect(w.held).toBe(true); expect(w.stop).toBeCloseTo(SHOE + HOLD, 9) })
  })

  scenario('已經出發下去的人，收銀台又要等比較久，也不會停在半路', ({ when, then }) => {
    let w = wait(0)
    when('他正走下去穿鞋，前一位卻還要很久', () => { w = wait(SHOE - 0.2, { freeIn: 60, going: true }) })
    then('他照樣走到台階穿鞋', () => { expect(w.held).toBe(false); expect(w.stop).toBeCloseTo(SHOE + HOLD, 9) })
  })

  scenario('收銀台沒人也沒人排：直接走過去，路上不停', ({ then, and }) => {
    const w = wait(SHOE - GAP, { taken: false, freeIn: 0 })
    then('不用等', () => expect(w.held).toBe(false))
    and('一路走到收銀台，不算排隊', () => { expect(w.stop).toBe(PAY); expect(w.inLine).toBe(false) })
  })

  // (two in line each waiting for the other: one at the step for one up in the room, who can't come down to it)
  scenario('收銀台空了，隊伍裡排在他前面的人還在屋內：已經在台階換鞋的人照樣走過去，不等屋內那一位', ({ then, and }) => {
    const w = wait(SHOE + 0.5, { taken: false, ahead: 1, freeIn: 0 })
    then('不用等', () => expect(w.held).toBe(false))
    and('一路走到收銀台，不算排隊', () => { expect(w.stop).toBe(PAY); expect(w.inLine).toBe(false) })
  })

  scenario('收銀台空了，但前面那一位才剛下去結帳：第二位往前補到台階前一個身位等，還不下去', ({ then, and }) => {
    const w = wait(SHOE - GAP, { taken: false, ahead: 1, up: 0, freeIn: 0 })
    then('他停著等', () => { expect(w.held).toBe(true); expect(w.stop).toBeCloseTo(SHOE - GAP, 9) })
    and('還算在隊伍裡，沒有出發下去', () => { expect(w.inLine).toBe(true); expect(w.going).toBe(false) })
  })

  // (the second in line stood a body's length further in, on the way from the step to the seats between the bench and the bar: those coming in
  // walked through them; the one before them gone down, they wait where the first does)
  scenario('排在前面的人已經下去穿鞋（不在屋內了）：後面的人在台階前一個身位等，不站到屋內更裡面', ({ given, then, and }) => {
    const line = [7, 3, 9], room = new Set([3, 9])
    given('隊伍是 7、3、9；7 已經下去穿鞋，3 和 9 還在屋內', () => {})
    then('排第二的 3 前面沒有人在屋內：他在台階前一個身位等', () => {
      expect(upAhead(line, 1, room)).toBe(0)
      expect(wait(SHOE - GAP, { ahead: 1, up: upAhead(line, 1, room) }).stop).toBeCloseTo(SHOE - GAP, 9)
    })
    and('排第三的 9 前面有一個（3）還在屋內：兩個身位', () => {
      expect(upAhead(line, 2, room)).toBe(1)
      expect(wait(SHOE - 2 * GAP, { ahead: 2, up: upAhead(line, 2, room) }).stop).toBeCloseTo(SHOE - 2 * GAP, 9)
    })
    and('還沒排進隊伍的人前面有兩個還在屋內', () => expect(upAhead(line, line.length, room)).toBe(2))
  })

  scenario('排第一的人（或在等台階的人）走到等的地方，那一格多走了一點：照樣停在那裡等，不當成已經下去了', ({ then, and }) => {
    const w = wait(SHOE - GAP + V / 30)
    then('他停著等', () => expect(w.held).toBe(true))
    and('沒有出發下去', () => expect(w.going).toBe(false))
  })

  scenario('直走下去的人走過屋內第一位等的地方以後，收銀台才被占：照樣下去穿鞋，不停在半路擋後面的人', ({ then, and }) => {
    const w = wait(SHOE - GAP + 0.2, { walking: true })
    then('他不停', () => expect(w.held).toBe(false))
    and('當成已經出發下去，排進隊伍', () => { expect(w.going).toBe(true); expect(w.inLine).toBe(true); expect(w.stop).toBeCloseTo(SHOE + HOLD, 9) })
  })

  // (a takeaway's turn at the till under way, or one next, nobody turned for their bag yet: how long it'll be can't be told, paying first or waiting for it)
  scenario('排在前面的人已經下去了（在台階換鞋或穿好鞋等著）：走過來的人走到台階前一個身位就停下來排在後面，不插到前面、不下去', ({ then, and }) => {
    const w = wait(SHOE - GAP + V / 30, { walking: true, ahead: 1, up: 0 })
    then('他停在台階前一個身位等', () => { expect(w.held).toBe(true); expect(w.stop).toBeCloseTo(SHOE - GAP, 9) })
    and('沒有出發下去，排在隊伍裡', () => { expect(w.going).toBe(false); expect(w.inLine).toBe(true) })
  })

  scenario('收銀台這一輪（或下一輪）是外帶，還沒開始交袋，要多久說不準：排第一的人在屋內等，不先下去穿好鞋站在台階', ({ then, and }) => {
    const w = wait(SHOE - GAP, { freeIn: Infinity })
    then('他停在屋內等', () => { expect(w.held).toBe(true); expect(w.stop).toBeCloseTo(SHOE - GAP, 9) })
    and('沒有出發下去', () => expect(w.going).toBe(false))
  })
})

// (item 1522, the owner's 「然後店裡爆了」, 03:30 on a busy night: those done stood two deep behind those still sat at the long bar. Each one on
// their way to a free till with nobody in its line yet was told it'd be free as they got there, about to go down for their shoes: each one up
// let the next one up, a frame or two apart, the whole backlog of those sat on while the till was slow. The shop's ROOM_UP_S: 4 s)
const SOON = 4
/** six done, sat on, the till free and nobody in its line: each one up walks 90 frames (3 s at 30 a second) to the step, told all the way it'll
 * be free as they get there (0 s); the frame they get up, not to be told (Infinity). How many were up at once at the most, how many never got up */
const sixDone = (most?: number) => {
  const seated = [1, 2, 3, 4, 5, 6], walking = new Map<number, number>()
  let up = new Map<number, number>(), atOnce = 0
  for (let f = 0; f < 30 * 30 && (seated.length || walking.size); f++) {
    const now = new Map<number, number>()
    for (const [id, age] of walking) {
      if (age >= 90) { walking.delete(id); continue }
      walking.set(id, age + 1)
      now.set(id, 0)
    }
    if (seated.length && (most === undefined ? mayGetUp(up, now, SOON) : mayGetUp(up, now, SOON, most))) {
      const id = seated.shift()!
      now.set(id, Infinity)
      walking.set(id, 0)
    }
    atOnce = Math.max(atOnce, walking.size)
    up = now
  }
  return { atOnce, left: seated.length }
}

feature('吃完要結帳的人：屋內同時最多兩位站著等，其他人坐在位子上等到快輪到', () => {
  scenario('屋內沒有人在等結帳：吃完的人起身', ({ then }) => {
    then('他起身', () => expect(mayGetUp(new Map(), new Map(), SOON)).toBe(true))
  })

  scenario('屋內有一位、四秒內就要下去穿鞋：下一位起身，走過去剛好接上', ({ then }) => {
    then('他起身', () => expect(mayGetUp(new Map([[1, 2]]), new Map(), SOON)).toBe(true))
  })

  scenario('屋內有一位、還要等很久：吃完的人繼續坐著', ({ then }) => {
    then('他坐著等', () => expect(mayGetUp(new Map([[1, 10]]), new Map(), SOON)).toBe(false))
  })

  scenario('屋內已經有兩位（都以為自己快輪到，像一起走向空著的收銀台）：第三位繼續坐著', ({ then }) => {
    then('他坐著等', () => expect(mayGetUp(new Map([[1, 0], [2, 0]]), new Map(), SOON)).toBe(false))
  })

  scenario('這一格剛有人起身（還不知道他要等多久）：同一格的其他人坐著', ({ then }) => {
    then('他坐著等', () => expect(mayGetUp(new Map(), new Map([[3, Infinity]]), SOON)).toBe(false))
  })

  scenario('同一位上一格和這一格都算到，只算一位', ({ then }) => {
    then('下一位起身', () => expect(mayGetUp(new Map([[1, 0]]), new Map([[1, 0]]), SOON)).toBe(true))
  })

  scenario('收銀台空著、隊伍裡還沒有人時，坐著等的六位不會一口氣全站起來', ({ given, when, then, and }) => {
    let before = { atOnce: 0, left: 0 }, after = { atOnce: 0, left: 0 }
    given('六位吃完的人坐著等；起身後走三秒到台階，路上都算「快輪到了」', () => { before = sixDone(Infinity) })
    when('一格一格過去', () => { after = sixDone() })
    then('不限人數的話（改前），六位全站在屋內', () => expect(before.atOnce).toBe(6))
    and('現在屋內同時最多兩位', () => expect(after.atOnce).toBe(2))
    and('六位最後都起身結帳，沒有人一直坐著', () => expect(after.left).toBe(0))
  })
})
