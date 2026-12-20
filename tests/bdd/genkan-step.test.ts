import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { holdOn, newStepTurn, stepFrame, stepStop, waitsForStep, type StepTurn } from '@/game/guests/genkanStep'

// (item 414: found by the crowd audit, two customers stood at the genkan's step in each other changing their shoes)
// (a customer's way: the step 1.0 along it, their stop there 1.2 long (in the walk's units), a body's length 0.6)
const AT = 1.0, HOLD = 1.2, GAP = 0.6
/** one frame of two customers walking up to the step together: who waits */
function frame(t: StepTurn, ds: Record<number, number>) {
  stepFrame(t)
  const out: Record<number, boolean> = {}
  for (const [id, d] of Object.entries(ds)) out[+id] = waitsForStep(t, +id, d, AT, AT + HOLD, GAP)
  return out
}

feature('玄關台階一次站一位客人', () => {
  scenario('兩位一起進門，第一位在台階脫鞋時，第二位在後面一個身位等', ({ given, when, then, and }) => {
    const w: { t: StepTurn; now: Record<number, boolean> } = { t: newStepTurn(), now: {} }
    given('兩位客人一起進門，第一位先走到離台階一個身位內', () => { frame(w.t, { 1: AT - 0.5, 2: AT - 0.7 }) })
    when('第二位也走到離台階一個身位的地方，第一位已經站在台階上脫鞋', () => { w.now = frame(w.t, { 1: AT + 0.3, 2: AT - GAP }) })
    then('第一位不用等', () => expect(w.now[1]).toBe(false))
    and('第二位停下來等', () => expect(w.now[2]).toBe(true))
  })

  scenario('前一位脫好鞋走上去以後，後面的人才走到台階', ({ given, when, then, and }) => {
    const w: { t: StepTurn; now: Record<number, boolean> } = { t: newStepTurn(), now: {} }
    given('第一位在台階上脫鞋，第二位在後面等', () => { frame(w.t, { 1: AT, 2: AT - GAP }) })
    when('第一位脫好鞋、走過台階', () => { w.now = frame(w.t, { 1: AT + HOLD, 2: AT - GAP }) })
    then('第二位不用再等，換他走到台階', () => expect(w.now[2]).toBe(false))
    and('台階現在是第二位的', () => expect(w.t.by).toBe(2))
  })

  scenario('兩位一起離開，一位穿鞋時，另一位在後面等', ({ given, when, then }) => {
    const w: { t: StepTurn; now: Record<number, boolean> } = { t: newStepTurn(), now: {} }
    given('兩位一起結完帳往門口走，第一位先到台階穿鞋', () => { frame(w.t, { 7: AT + 0.1, 8: AT - 0.8 }) })
    when('第二位走到離台階一個身位內', () => { w.now = frame(w.t, { 7: AT + 0.4, 8: AT - 0.4 }) })
    then('第二位停下來等第一位穿好', () => expect(w.now[8]).toBe(true))
  })

  scenario('還沒走到台階附近的人不用等', ({ given, when, then }) => {
    const w: { t: StepTurn; now: Record<number, boolean> } = { t: newStepTurn(), now: {} }
    given('一位客人在台階上脫鞋', () => { frame(w.t, { 1: AT + 0.2 }) })
    when('另一位剛從門口進來，離台階還有一個身位以上', () => { w.now = frame(w.t, { 1: AT + 0.4, 2: AT - GAP - 0.2 }) })
    then('他照常往前走', () => expect(w.now[2]).toBe(false))
  })

  scenario('三位陸續走到台階：一位脫鞋，第二位在後面一個身位，第三位在後面兩個身位，不疊在一起', ({ given, when, then, and }) => {
    const w: { t: StepTurn; now: Record<number, boolean> } = { t: newStepTurn(), now: {} }
    given('第一位在台階上脫鞋，第二位在後面一個身位等', () => { frame(w.t, { 1: AT - 0.5 }); frame(w.t, { 1: AT + 0.1, 2: AT - GAP }) })
    when('第三位走到離台階兩個身位的地方', () => { w.now = frame(w.t, { 1: AT + 0.3, 2: AT - GAP, 3: AT - 2 * GAP }) })
    then('第二位還在等', () => expect(w.now[2]).toBe(true))
    and('第三位在那裡停下來等，不再往前擠到第二位身上', () => expect(w.now[3]).toBe(true))
    and('還沒走到兩個身位的人照常往前走', () => {
      const t = newStepTurn()
      frame(t, { 1: AT - 0.5 }); frame(t, { 1: AT + 0.1, 2: AT - GAP })
      expect(frame(t, { 1: AT + 0.3, 2: AT - GAP, 3: AT - 2 * GAP - 0.05 })[3]).toBe(false)
    })
  })

  scenario('前一位脫好鞋走上去，排隊的人依序往前補一個身位', ({ given, when, then, and }) => {
    const w: { t: StepTurn; now: Record<number, boolean> } = { t: newStepTurn(), now: {} }
    given('一位在台階上，兩位在後面排隊', () => {
      frame(w.t, { 1: AT - 0.5 }); frame(w.t, { 1: AT + 0.1, 2: AT - GAP }); frame(w.t, { 1: AT + 0.3, 2: AT - GAP, 3: AT - 2 * GAP })
    })
    when('第一位脫好鞋走過台階', () => { w.now = frame(w.t, { 1: AT + HOLD, 2: AT - GAP, 3: AT - 2 * GAP }) })
    then('第二位走到台階上', () => { expect(w.now[2]).toBe(false); expect(w.t.by).toBe(2) })
    and('第三位往前走，補到離台階一個身位的地方再停', () => {
      expect(w.now[3]).toBe(false)
      expect(frame(w.t, { 2: AT + 0.2, 3: AT - GAP })[3]).toBe(true)
    })
  })

  scenario('畫面每一格長短不一，在隊伍裡等的人還是站在原地，不會前後抖', ({ given, when, then, and }) => {
    // (as the shop walks them: this frame's time on, what they were held for the frame before taken back, then whether they wait)
    const V = 1.3, FRAMES = [1 / 60, 1 / 30, 1 / 60, 1 / 20, 1 / 30, 1 / 60, 1 / 10, 1 / 60]
    const t = newStepTurn(), one = { t: 0, hold: 0, held: false }, at: number[] = []
    let n = 0, first = AT - 0.5
    const next = (firstGoes: number) => {
      const went = FRAMES[n++ % FRAMES.length]
      first += firstGoes
      one.t += went
      if (one.held) { one.held = false; one.hold = holdOn(one.hold, went) }
      const d = (one.t - one.hold) * V - 0.4
      one.held = frame(t, { 1: first, 2: d })[2]
      return d
    }
    given('第一位在台階上脫鞋，第二位從門口走過來', () => { frame(t, { 1: first }); while (!one.held && n < 200) next(0); expect(one.held).toBe(true) })
    when('他在後面一個身位等了一百格，每格 10 到 60 分之一秒不等', () => { for (let i = 0; i < 100; i++) at.push(next(0)) })
    then('他一直站在同一個地方', () => expect(Math.max(...at) - Math.min(...at)).toBeLessThan(1e-9))
    and('離台階還有一個身位，最多差一格走的路', () => { expect(at[0]).toBeGreaterThanOrEqual(AT - GAP); expect(at[0]).toBeLessThan(AT - GAP + V / 10) })
    and('第一位走上去以後，他從那裡接著往前走', () => {
      next(HOLD + 1)
      const a = next(0), b = next(0)
      expect(a).toBeGreaterThan(at[0]); expect(b).toBeGreaterThan(a); expect(b - at[0]).toBeLessThan(V / 5)
    })
  })

  // (item 1462: the second in line stood just in from the sliding door, in the way of those going out)
  scenario('從外面進來、排第二個等脫鞋：在拉門外等，不站在門框裡；輪到他才開門進來', ({ given, when, then, and }) => {
    const DOOR = 1.85, t = newStepTurn(), outside = AT - DOOR
    const go = (ds: Record<number, number>) => { stepFrame(t); return Object.fromEntries(Object.entries(ds).map(([id, d]) => [id, waitsForStep(t, +id, d, AT, AT + HOLD, GAP, DOOR)])) }
    let now: Record<string, boolean> = {}
    given('第一位在台階上脫鞋，第二位在後面一個身位等', () => { go({ 1: AT - 0.5 }); go({ 1: AT + 0.1, 2: AT - GAP }) })
    when('第三位走到拉門前', () => { now = go({ 1: AT + 0.3, 2: AT - GAP, 3: outside - 0.1 }) })
    then('他在門外停下，離開門的地方還差一點，手還沒碰到門', () => { expect(now[3]).toBe(true); expect(stepStop(t, 3, outside - 0.1, AT, GAP, DOOR)).toBeLessThan(outside - 0.05) })
    and('隊伍的順序照先來後到', () => expect(t.line).toEqual([2, 3]))
    // (item 1511: first in line now, still out at the door: they wait out there while the one on the step changes their shoes (over to their cubby
    // and back), and come in once it's theirs; they used to come in and wait a body's length short of the step, by the cupboard's cubbies)
    and('第一位走上去、第二位上台階以後，他排第一個，仍在門外等；第二位脫好鞋，他才一路走到台階', () => {
      now = go({ 1: AT + HOLD, 2: AT - GAP, 3: outside - 0.1 })
      expect(now[3]).toBe(true)
      expect(go({ 2: AT + 0.1, 3: outside - 0.1 })[3]).toBe(true)
      expect(stepStop(t, 3, outside - 0.1, AT, GAP, DOOR)).toBeLessThan(outside - 0.05)
      go({ 2: AT + HOLD, 3: outside - 0.1 })
      for (let d = outside - 0.1; d < AT; d += 0.05) expect(go({ 3: d })[3]).toBe(false)
      expect(t.by).toBe(3)
    })
    and('已經走進門才有人排到他前面，就像以前一樣站在後面兩個身位', () => {
      const u = newStepTurn(), f = (ds: Record<number, number>) => { stepFrame(u); return Object.fromEntries(Object.entries(ds).map(([id, d]) => [id, waitsForStep(u, +id, d, AT, AT + HOLD, GAP, DOOR)])) }
      f({ 1: AT - 0.5 }); f({ 1: AT + 0.1, 2: AT - GAP })
      expect(f({ 1: AT + 0.1, 2: AT - GAP, 3: AT - 2 * GAP - 0.1 })[3]).toBe(false)
      expect(f({ 1: AT + 0.1, 2: AT - GAP, 3: AT - 2 * GAP })[3]).toBe(true)
    })
  })

  // (item 1511: the first in line in from outside waited a body's length short of the step, in the genkan by the cupboard, 0.05 to 0.12 from where the
  // one on the step stood to their cubby; a body 0.38 wide)
  scenario('台階上有人在換鞋（會走去鞋櫃格放鞋）：從外面進來排第一的人在拉門外等，不進玄關站在鞋櫃格前；兩位都在門外就一前一後', ({ given, when, then, and }) => {
    const DOOR = 0.78, t = newStepTurn(), outside = AT - DOOR
    const go = (ds: Record<number, number>) => { stepFrame(t); return Object.fromEntries(Object.entries(ds).map(([id, d]) => [id, waitsForStep(t, +id, d, AT, AT + HOLD, GAP, DOOR)])) }
    let now: Record<string, boolean> = {}
    given('一位客人剛進門，走上台階脫鞋', () => { go({ 1: AT - 0.5 }); go({ 1: AT + 0.1 }) })
    when('下一位客人走到拉門前', () => { now = go({ 1: AT + 0.2, 2: outside - 0.11 }) })
    then('他在門外停下，手還沒碰到門', () => { expect(now[2]).toBe(true); expect(stepStop(t, 2, outside - 0.11, AT, GAP, DOOR)).toBeLessThan(outside - 0.05) })
    and('第三位來了，停在他後面一個身位', () => {
      now = go({ 1: AT + 0.3, 2: outside - 0.12, 3: outside - 0.12 - GAP - 0.01 })
      expect(now[3]).toBe(false)
      now = go({ 1: AT + 0.35, 2: outside - 0.12, 3: outside - 0.12 - GAP })
      expect(now[3]).toBe(true)
      expect(stepStop(t, 3, outside - 0.12 - GAP, AT, GAP, DOOR)).toBeCloseTo(outside - 0.12 - GAP, 9)
    })
    and('台階上那一位換好鞋走上去，排第一的才開門進來、走到台階；第三位往前補到門外', () => {
      now = go({ 1: AT + HOLD, 2: outside - 0.12, 3: outside - 0.12 - GAP })
      expect(now[2]).toBe(false)
      for (let d = outside - 0.12; d < AT; d += 0.05) expect(go({ 2: d, 3: outside - 0.12 - GAP })[2]).toBe(false)
      expect(t.by).toBe(2)
      expect(stepStop(t, 3, outside - 0.12 - GAP, AT, GAP, DOOR)).toBeCloseTo(outside - 0.12, 9)
    })
  })

  scenario('讓路的人看得到對方會停在哪裡：輪到的人停在台階，排隊的人停在隊伍裡', ({ given, then, and }) => {
    const t = newStepTurn()
    then('沒有人在台階上，會走到台階', () => expect(stepStop(t, 1, 0, AT, GAP)).toBe(AT))
    given('第一位在台階上，第二位在等', () => { frame(t, { 1: AT - 0.5 }); frame(t, { 1: AT + 0.1, 2: AT - GAP }) })
    then('第一位停在台階', () => expect(stepStop(t, 1, AT - 0.1, AT, GAP)).toBe(AT))
    and('第二位停在後面一個身位', () => expect(stepStop(t, 2, 0, AT, GAP)).toBeCloseTo(AT - GAP, 9))
    and('剛來的第三位會停在後面兩個身位', () => expect(stepStop(t, 3, -1, AT, GAP)).toBeCloseTo(AT - 2 * GAP, 9))
  })

  // (item 1495: the first in line for the till waits up in the room, and comes down for their shoes once it's about to be free)
  scenario('要結帳的人從屋內下來穿鞋：排在門口外等的人前面，不插到已經在玄關裡等的那一位前面', ({ given, when, then, and }) => {
    const t = newStepTurn()
    const go = (ds: Record<number, number>) => { stepFrame(t); return Object.fromEntries(Object.entries(ds).map(([id, d]) => [id, waitsForStep(t, +id, d, AT, AT + HOLD, GAP, 0, +id === 9)])) }
    let now: Record<string, boolean> = {}
    given('一位進來的客人在台階上脫鞋，第二位在玄關裡一個身位外等，第三位在後面等', () => {
      go({ 1: AT - 0.5 }); go({ 1: AT + 0.1, 2: AT - GAP }); go({ 1: AT + 0.2, 2: AT - GAP, 3: AT - 2 * GAP })
    })
    when('要去結帳的人從屋內走到台階前一個身位，要下去穿鞋', () => { now = go({ 1: AT + 0.3, 2: AT - GAP, 3: AT - 2 * GAP, 9: AT - GAP }) })
    then('他排在玄關裡那一位的後面、門口那一位的前面', () => expect(t.line).toEqual([2, 9, 3]))
    and('他在原地等，不往下走', () => expect(now[9]).toBe(true))
    and('台階上那一位脫好鞋，玄關裡那一位先上台階', () => {
      now = go({ 1: AT + HOLD, 2: AT - GAP, 3: AT - 2 * GAP, 9: AT - GAP })
      expect(t.by).toBe(2); expect(now[9]).toBe(true); expect(now[3]).toBe(true)
    })
    and('那一位脫好鞋，接著輪到要去結帳的人，門口那一位再等', () => {
      now = go({ 2: AT + HOLD, 3: AT - 2 * GAP, 9: AT - GAP })
      expect(t.by).toBe(9); expect(now[9]).toBe(false); expect(now[3]).toBe(true)
    })
  })

  scenario('已經排在台階隊伍最後面的人，改成要下去結帳：往前排到第一位後面', ({ given, when, then, and }) => {
    const t = newStepTurn()
    const go = (ds: Record<number, number>, first: number[] = []) => { stepFrame(t); return Object.fromEntries(Object.entries(ds).map(([id, d]) => [id, waitsForStep(t, +id, d, AT, AT + HOLD, GAP, 0, first.includes(+id))])) }
    let now: Record<string, boolean> = {}
    given('一位在台階上，兩位在等，他排在第三位', () => {
      go({ 1: AT - 0.5 }); go({ 1: AT + 0.1, 2: AT - GAP }); go({ 1: AT + 0.2, 2: AT - GAP, 3: AT - 2 * GAP })
      go({ 1: AT + 0.25, 2: AT - GAP, 3: AT - 2 * GAP, 9: AT - 3 * GAP })
      expect(t.line).toEqual([2, 3, 9])
    })
    when('收銀台要空了，他要下去穿鞋結帳', () => { now = go({ 1: AT + 0.3, 2: AT - GAP, 3: AT - 2 * GAP, 9: AT - 3 * GAP }, [9]) })
    then('他排到第一位後面', () => expect(t.line).toEqual([2, 9, 3]))
    and('第一位是進門的人（在台階另一邊、鞋櫃那裡等）：他往前走到台階前一個身位，不是兩個', () => {
      expect(now[9]).toBe(false); expect(stepStop(t, 9, AT - 3 * GAP, AT, GAP, 0, true)).toBeCloseTo(AT - GAP, 9)
    })
  })

  // (item 1495: behind one coming in, waiting the far side of the step by the cupboard, the first in line for the till stood two body's lengths back up in the
  // room, on the way from the step to the seats between the bench and the bar: those coming in walked through them)
  scenario('要下去結帳的人，前面排的是也要出門的人：在屋內台階前兩個身位等；前面是進門的人：一個身位', ({ given, then, and }) => {
    const t = newStepTurn(), u = newStepTurn()
    const go = (w: StepTurn, ds: Record<number, number>, out: number[]) => { stepFrame(w); return Object.fromEntries(Object.entries(ds).map(([id, d]) => [id, waitsForStep(w, +id, d, AT, AT + HOLD, GAP, 0, +id === 9, out.includes(+id))])) }
    let a: Record<string, boolean> = {}, b: Record<string, boolean> = {}
    given('台階上有人；一邊台階前排第一的 2 是要出門的人（屋內那一側），另一邊排第一的 2 是進門的人（鞋櫃那一側）', () => {
      go(t, { 1: AT - 0.5 }, []); go(t, { 1: AT + 0.1, 2: AT - GAP }, [2])
      go(u, { 1: AT - 0.5 }, []); go(u, { 1: AT + 0.1, 2: AT - GAP }, [])
    })
    then('前面是要出門的人：他走到台階前兩個身位就停', () => {
      a = go(t, { 1: AT + 0.2, 2: AT - GAP, 9: AT - 2 * GAP }, [2, 9])
      expect(t.line).toEqual([2, 9]); expect(a[9]).toBe(true); expect(stepStop(t, 9, AT - 2 * GAP, AT, GAP, 0, true)).toBeCloseTo(AT - 2 * GAP, 9)
    })
    and('前面是進門的人：兩個身位的地方還不停，走到一個身位才停', () => {
      b = go(u, { 1: AT + 0.2, 2: AT - GAP, 9: AT - 2 * GAP }, [9])
      expect(b[9]).toBe(false); expect(stepStop(u, 9, AT - 2 * GAP, AT, GAP, 0, true)).toBeCloseTo(AT - GAP, 9)
      b = go(u, { 1: AT + 0.3, 2: AT - GAP, 9: AT - GAP }, [9])
      expect(u.line).toEqual([2, 9]); expect(b[9]).toBe(true)
    })
    and('排隊等收銀台、還在走過來的人（還沒要下去）：前面是進門的人，一樣在一個身位才停；不在收銀台隊伍裡的出門客人照舊兩個身位', () => {
      const v = newStepTurn(), w = newStepTurn()
      const step = (x: StepTurn, ds: Record<number, number>, own: boolean) => { stepFrame(x); return Object.fromEntries(Object.entries(ds).map(([id, d]) => [id, waitsForStep(x, +id, d, AT, AT + HOLD, GAP, 0, false, +id === 8, +id === 8 && own)])) }
      step(v, { 1: AT - 0.5 }, true); step(v, { 1: AT + 0.1, 2: AT - GAP }, true)
      step(w, { 1: AT - 0.5 }, false); step(w, { 1: AT + 0.1, 2: AT - GAP }, false)
      expect(step(v, { 1: AT + 0.2, 2: AT - GAP, 8: AT - 2 * GAP }, true)[8]).toBe(false)
      expect(stepStop(v, 8, AT - 2 * GAP, AT, GAP, 0, false, true)).toBeCloseTo(AT - GAP, 9)
      expect(step(w, { 1: AT + 0.2, 2: AT - GAP, 8: AT - 2 * GAP }, false)[8]).toBe(true)
      expect(stepStop(w, 8, AT - 2 * GAP, AT, GAP)).toBeCloseTo(AT - 2 * GAP, 9)
    })
  })

  scenario('台階上有人、沒有人在等：要下去結帳的人排第一個，那一位穿好就輪到他', ({ given, when, then, and }) => {
    const t = newStepTurn()
    const go = (ds: Record<number, number>) => { stepFrame(t); return Object.fromEntries(Object.entries(ds).map(([id, d]) => [id, waitsForStep(t, +id, d, AT, AT + HOLD, GAP, 0, +id === 9)])) }
    let now: Record<string, boolean> = {}
    given('一位在台階上脫鞋', () => { go({ 1: AT - 0.5 }) })
    when('要去結帳的人從屋內走過來，還在台階前一個半身位', () => { now = go({ 1: AT + 0.05, 9: AT - 1.5 * GAP }) })
    then('他照常走，還不用停', () => { expect(now[9]).toBe(false); expect(t.line).toEqual([]) })
    and('走到台階前一個身位，排第一個，在那裡等', () => { now = go({ 1: AT + 0.1, 9: AT - GAP }); expect(t.line).toEqual([9]); expect(now[9]).toBe(true) })
    and('台階上那一位走開，台階換他', () => { now = go({ 1: AT + HOLD, 9: AT - GAP }); expect(t.by).toBe(9); expect(now[9]).toBe(false) })
  })

  scenario('站在台階上的人不見了（被請走、關店），下一格台階就空出來，不會讓後面的人一直等', ({ given, when, then }) => {
    const w: { t: StepTurn; now: Record<number, boolean> } = { t: newStepTurn(), now: {} }
    given('一位客人站在台階上，另一位在後面等', () => { frame(w.t, { 1: AT + 0.2, 2: AT - GAP }) })
    when('站在台階上的那一位這一格不在了', () => { frame(w.t, { 2: AT - GAP }); w.now = frame(w.t, { 2: AT - GAP }) })
    then('等的那一位不用再等', () => expect(w.now[2]).toBe(false))
  })
})
