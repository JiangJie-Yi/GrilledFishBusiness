import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BUSY_BACK_AT, BUSY_END, BUSY_HELLO_AT, BUSY_RING, BUSY_SORRY_AT, BUSY_TAKEN_AT, EAR_AT, HANDS_BACK_AT, HOLD_AT, WEDGED_AT, busyAt, busyLeft,
  busyStep, holdsPay, newBusyNow, takesBusy } from '@/game/guests/busyCall'
import { ANSWER_S, phoneEnd } from '@/game/guests/phoneOrders'

// (item 1545: the shop's seconds; a frame a sixtieth of one)
const FRAME = 1 / 60

/** the call's clock moved on frame by frame for `seconds`, the payment going on for its first `payFor` of them; when it got to each mark */
function run(seconds: number, payFor: number) {
  let t = 0
  const at: number[] = []
  for (let k = 1; k * FRAME <= seconds + 1e-9; k++) {
    t = busyStep(t, FRAME, k * FRAME <= payFor)
    at.push(t)
  }
  return { t, at }
}

feature('忙的時候收銀員邊收錢邊接電話（第 1545 項）', () => {
  scenario('收錢收到一半電話響：響一下還先收錢，響久了、總額說完等客人拿錢的空檔才接；外送平台的單等手空出來；兩手在裝袋時不接', ({ given, when, then, and }) => {
    given('收銀員正在收一位客人的錢，總額說完了，客人還沒把錢拿出來（兩手都空著），櫃檯沒有別人能接', (w) => { w.still = true })
    when('電話響了 1 秒、3.5 秒、10 秒', (w) => {
      w.calls = [1, BUSY_RING, 10].map((rung) => takesBusy('call', rung, w.still, false))
      w.apps = [1, BUSY_RING, 10].map((rung) => takesBusy('app', rung, w.still, false))
    })
    then('打來的電話響到 3.5 秒才邊收錢邊接（比手空著時的一下 1.5 秒晚）', (w) => {
      expect(w.calls).toEqual([false, true, true])
      expect(BUSY_RING).toBeGreaterThan(ANSWER_S)
    })
    and('外送平台的單不邊收錢邊接：要按、要看，等收完錢再接', (w) => { expect(w.apps).toEqual([false, false, false]) })
    and('兩手都在裝外帶袋子時不接；手正在按鍵、拿錢、找零（不是空檔）時先不接，等到空檔', () => {
      expect(takesBusy('call', 10, true, true)).toBe(false)
      expect(takesBusy('call', 10, false, false)).toBe(false)
    })
  })

  scenario('拿起電話那一下，收錢停一下等她：夾好、手回到收銀上就接著收，說「請稍等」時收錢照常進行', ({ then, and }) => {
    then('伸手、拿起、夾到肩上、放手、手回來的這段，收錢停著', () => {
      for (const t of [0, 0.3, WEDGED_AT, HANDS_BACK_AT - 0.01]) expect(holdsPay(t)).toBe(true)
    })
    and('手回到收銀上以後，收錢接著走，不會停到講完電話', () => {
      for (const t of [HANDS_BACK_AT, BUSY_HELLO_AT + 0.5, HOLD_AT]) expect(holdsPay(t)).toBe(false)
      expect(HANDS_BACK_AT).toBeLessThan(2)
    })
    and('「請稍等」在夾好以後、手回來的路上說', () => {
      expect(BUSY_HELLO_AT).toBeGreaterThan(WEDGED_AT)
      expect(BUSY_HELLO_AT).toBeLessThan(HANDS_BACK_AT)
    })
  })

  scenario('接起來先說「請稍等」，錢收完以前客人在電話那頭等著；收完才回來聽、複誦、掛上', ({ given, when, then, and }) => {
    given('收銀員邊收錢邊接起電話，那筆錢還要 8 秒才收完', (w) => { w.payFor = 8 })
    when('一格一格過了 25 秒', (w) => { Object.assign(w, run(25, w.payFor)) })
    then('「請稍等」在夾到肩上時說，說完就停在等的那一刻，一直到錢收完', (w) => {
      expect(BUSY_HELLO_AT).toBeLessThan(HOLD_AT)
      const atPayEnd = w.at[Math.round(w.payFor / FRAME) - 1]
      expect(atPayEnd).toBeCloseTo(HOLD_AT, 6)
      expect(w.at[Math.round(5 / FRAME) - 1]).toBeCloseTo(HOLD_AT, 6)
    })
    and('錢收完以後接著走：先說讓您久等了，再聽客人要什麼（這時才算接到單），再複誦，最後掛上', (w) => {
      expect(HOLD_AT).toBeLessThan(BUSY_SORRY_AT)
      expect(BUSY_SORRY_AT).toBeLessThan(BUSY_TAKEN_AT)
      expect(BUSY_TAKEN_AT).toBeLessThan(BUSY_BACK_AT)
      expect(BUSY_BACK_AT).toBeLessThan(BUSY_END)
      expect(w.t).toBeGreaterThanOrEqual(BUSY_END)
    })
    and('錢收得快（還沒說完「請稍等」就收完）就不等，直接接下去', () => {
      const quick = run(12, 1)
      expect(quick.at[Math.round(3 / FRAME) - 1]).toBeCloseTo(3, 6)
    })
  })

  scenario('拿起來夾在肩上就放手，兩手回去收錢；收完才伸手拿回耳邊，講完放回去', ({ when, then, and }) => {
    when('從伸手到掛上，每一格看手和電話在哪', (w) => {
      const n = newBusyNow()
      w.frames = []
      for (let t = 0; t <= BUSY_END + 0.2; t += FRAME) {
        busyAt(t, n)
        w.frames.push({ t, ...n })
      }
    })
    then('電話不是在手上就是夾在肩上，不會同時；離開檯面時一定有人拿著或夾著', (w) => {
      for (const f of w.frames) {
        expect(f.held && f.wedged).toBe(false)
        if (f.up > 0.02) expect(f.held || f.wedged).toBe(true)
      }
    })
    and('夾在肩上的那段，手完全回到收錢的位置（手的份量 0），說「請稍等」時已經夾好', (w) => {
      const wedged = w.frames.filter((f: { wedged: boolean }) => f.wedged)
      expect(wedged.length).toBeGreaterThan(0)
      const mid = wedged.filter((f: { t: number }) => f.t > WEDGED_AT + 0.6 && f.t < HOLD_AT)
      expect(mid.length).toBeGreaterThan(0)
      for (const f of mid) expect(f.hand).toBe(0)
      const hello = w.frames.find((f: { t: number }) => f.t >= BUSY_HELLO_AT + 0.1)
      expect(hello.up).toBeCloseTo(1, 3)
    })
    and('拿回耳邊以後才說讓您久等了；掛上以後電話回到檯面、手回來', (w) => {
      const sorry = w.frames.find((f: { t: number }) => f.t >= BUSY_SORRY_AT)
      expect(sorry.held).toBe(true)
      expect(sorry.ear).toBeGreaterThan(0.9)
      expect(EAR_AT).toBeLessThanOrEqual(BUSY_SORRY_AT)
      const end = w.frames[w.frames.length - 1]
      expect(end.up).toBe(0)
      expect(end.hand).toBe(0)
      expect(end.held || end.wedged).toBe(false)
      expect(end.done).toBe(true)
    })
  })

  scenario('排隊的人估得出還要等多久：收錢的時間加上收完後講完電話的時間', ({ then, and }) => {
    then('剛接起來、錢還要 6 秒才收完：剩下的是 6 秒加上收完後那段', () => {
      expect(busyLeft(0, 6)).toBeCloseTo(6 + (BUSY_END - HOLD_AT), 6)
    })
    and('錢快收完了（還不到說完「請稍等」）：照電話自己的時間', () => {
      expect(busyLeft(0, 0.5)).toBeCloseTo(BUSY_END, 6)
    })
    and('收完了、在講：只剩電話自己剩的；邊收邊接的整通比手空著接的長', () => {
      expect(busyLeft(HOLD_AT + 2, 0)).toBeCloseTo(BUSY_END - HOLD_AT - 2, 6)
      expect(BUSY_END).toBeGreaterThan(phoneEnd('call'))
    })
  })
})
