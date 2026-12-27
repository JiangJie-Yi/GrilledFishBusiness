import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { crossesStep, nearestOut, newCupboard, outAt, shoesAfterTill, shoesOutAt, waitsForCupboard, type Pt } from '@/game/guests/shoesOut'
import { newStepTurn, stepFrame, waitsForStep } from '@/game/guests/genkanStep'

// (item 1501) the genkan as the shop has it, in the sliding door's frame (x along the front, z out to the street; measured in the game,
// tests/e2e/_paths1501.mjs, _genkan1501.mjs): one seat's way out, its points from the door end as the shop lays its walks out: out in the
// street, just in from the door, the way in at the genkan's top, the till's spot, back to the aisle at the step's foot, along the room to
// the stool's side, the stool; the step's edge across it at z -0.875; the stop just in from the door to slide it open; where one stands to
// each of the eight cubbies it had then down the genkan's side (0 and 4 by the step, 2 and 6 by the door; ten since item 1965)
const PATH: Pt[] = [{ x: 0.149, z: 2.15 }, { x: 0.149, z: 0.3 }, { x: -0.08, z: 0 }, { x: -0.581, z: -0.631 }, { x: -0.581, z: -0.631 },
  { x: -0.08, z: -0.601 }, { x: -0.08, z: -2.789 }, { x: -0.571, z: -2.789 }]
const LEN = PATH.reduce((s, p, i) => (i ? s + Math.hypot(p.x - PATH[i - 1].x, p.z - PATH[i - 1].z) : 0), 0)
const STEP = { x: -0.08, z: -0.875 }, DOOR = { x: -0.045, z: 0.045 }
const STANDS: Pt[] = [{ x: -0.066, z: -0.561 }, { x: -0.066, z: -0.341 }, { x: -0.066, z: -0.122 }, { x: -0.066, z: -0.191 },
  { x: -0.028, z: -0.533 }, { x: -0.028, z: -0.313 }, { x: -0.028, z: -0.094 }, { x: -0.028, z: -0.218 }]
/** how far along the way out (from the stool) the till's spot and the door's stop are */
const along = (p: Pt) => nearestOut(PATH, LEN, 0, LEN, p)
const PAY_AT = along({ x: -0.581, z: -0.631 }), DOOR_AT = along(DOOR), STEP_AT = along(STEP), GAP = 0.6
/** where one of a cubby stops for their shoes going out (0: at the step) */
const stopOf = (c: number) => shoesOutAt(PATH, LEN, STEP_AT, PAY_AT, DOOR_AT, STANDS[c], GAP)
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z)

feature('出門的客人先付款，鞋櫃格靠拉門的在出門路上才拿鞋（第 1501 項）', () => {
  scenario('鞋櫃格就在台階旁的客人，照舊在台階拿鞋、穿鞋，再去付款', ({ then, and }) => {
    then('第 0 格的客人在台階換鞋', () => { expect(shoesAfterTill(STANDS[0], STEP, DOOR)).toBe(false); expect(stopOf(0)).toBe(0) })
    and('第 4 格的客人也是', () => { expect(shoesAfterTill(STANDS[4], STEP, DOOR)).toBe(false); expect(stopOf(4)).toBe(0) })
  })

  scenario('鞋櫃格靠拉門的客人先付款，往門口走的路上才拿鞋', ({ then }) => {
    then('第 1、2、3、5、6、7 格的客人都是付完錢才拿鞋', () => {
      for (const c of [1, 2, 3, 5, 6, 7]) expect(shoesAfterTill(STANDS[c], STEP, DOOR)).toBe(true)
    })
  })

  scenario('拿鞋的停點在收銀台之後、拉門的停步點之前，是出門的路上離自己那一格最近的地方', ({ then, and }) => {
    const stops = [1, 2, 3, 5, 6, 7].map((c) => ({ c, at: stopOf(c) }))
    then('每一位都在收銀台之後半個身位以上才停下來拿鞋，不擋下一位付款', () => { for (const s of stops) expect(s.at).toBeGreaterThan(PAY_AT + GAP / 2) })
    and('都在拉門的停步點之前', () => { for (const s of stops) expect(s.at).toBeLessThan(DOOR_AT) })
    and('從停點走到鞋櫃格不到 0.25（以前從台階走過去要 0.55 到 0.78）', () => {
      for (const s of stops) {
        expect(dist(outAt(PATH, LEN, s.at), STANDS[s.c])).toBeLessThan(0.25)
        expect(dist(STEP, STANDS[s.c])).toBeGreaterThan(0.5)
      }
    })
    and('收銀台和拉門之間太近、停不下來時，照舊在台階拿鞋', () => {
      expect(shoesOutAt(PATH, LEN, STEP_AT, PAY_AT, PAY_AT + GAP / 2, STANDS[2], GAP)).toBe(0)
    })
  })

  scenario('付款以前，出門的客人不會走到拉門附近', ({ then, and }) => {
    const before = Array.from({ length: Math.floor(PAY_AT / 0.01) + 1 }, (_, i) => dist(outAt(PATH, LEN, i * 0.01), DOOR))
    then('付款前走過的地方，離拉門的停步點都在 0.6 以外', () => expect(Math.min(...before)).toBeGreaterThan(0.6))
    and('以前去拿鞋的站點，靠門的那幾格離停步點只有 0.14 到 0.39', () => {
      for (const c of [1, 2, 3, 5, 6, 7]) expect(dist(STANDS[c], DOOR)).toBeLessThan(0.4)
    })
  })

  scenario('有人在鞋櫃前時，付完錢的客人站在收銀台前等，不往前走到那個人身上', ({ given, when, then, and }) => {
    const w = { t: newStepTurn(), c: newCupboard(), wait: false }
    given('一位剛進門的客人在台階換鞋、走去他的鞋櫃格（鞋櫃是他的）', () => {
      stepFrame(w.t)
      expect(waitsForCupboard(w.c, 1, w.t.now)).toBe(false)
    })
    when('出門的客人付完錢、轉身要去拿鞋', () => {
      stepFrame(w.t)
      waitsForCupboard(w.c, 1, w.t.now)
      w.wait = waitsForCupboard(w.c, 2, w.t.now)
    })
    then('他就站在收銀台前等', () => expect(w.wait).toBe(true))
    when('進門的客人放好鞋、走回台階（不再在鞋櫃前）', () => {
      stepFrame(w.t)
      w.wait = waitsForCupboard(w.c, 2, w.t.now)
    })
    then('那一格還算他的，付完錢的人再等一格', () => expect(w.wait).toBe(true))
    when('再下一格', () => {
      stepFrame(w.t)
      w.wait = waitsForCupboard(w.c, 2, w.t.now)
    })
    then('換他走去鞋櫃拿鞋', () => { expect(w.wait).toBe(false); expect(w.c.by).toBe(2) })
    and('他在鞋櫃前時，下一位在台階換鞋的人先在台階等', () => {
      stepFrame(w.t)
      expect(waitsForCupboard(w.c, 2, w.t.now)).toBe(false)
      expect(waitsForCupboard(w.c, 3, w.t.now)).toBe(true)
    })
  })

  scenario('台階上等收銀台的人、和付完錢等鞋櫃的人不會互等：鞋櫃不是台階的輪', ({ given, when, then, and }) => {
    const HOLD = 2.5
    const w = { t: newStepTurn(), c: newCupboard(), wait: false }
    given('一位出門的客人穿好鞋、站在台階等收銀台（台階還是他的，第 1495 項）', () => {
      stepFrame(w.t)
      waitsForStep(w.t, 1, 1 + HOLD, 1, 1 + HOLD + 0.05, GAP)
      expect(w.t.by).toBe(1)
    })
    when('收銀台前付完錢的客人要去拿鞋', () => {
      stepFrame(w.t)
      waitsForStep(w.t, 1, 1 + HOLD, 1, 1 + HOLD + 0.05, GAP)
      w.wait = waitsForCupboard(w.c, 2, w.t.now)
    })
    then('不用等台階上的人，直接走去鞋櫃（收銀台空出來，台階上的人接著上去付款）', () => expect(w.wait).toBe(false))
    and('台階還是原來那位的，他走去收銀台時不用等鞋櫃', () => {
      expect(w.t.by).toBe(1)
      stepFrame(w.t)
      expect(waitsForStep(w.t, 1, 1 + HOLD + 0.2, 1, 1 + HOLD + 0.7, GAP)).toBe(false)
      expect(w.t.by).toBe(1)
    })
  })

  scenario('先付款的客人經過台階也照順序：有人在台階換鞋，他在台階前一個身位等，不從那人身上走過去', ({ given, when, then, and }) => {
    const HOLD = 2.5
    const w = { t: newStepTurn(), wait: false }
    given('一位進門的客人在台階換鞋、走去他的鞋櫃格（台階是他的）', () => {
      stepFrame(w.t)
      waitsForStep(w.t, 1, 0.98, 1, 1 + HOLD, GAP)
      expect(w.t.by).toBe(1)
    })
    when('出門要先付款的客人走到台階前一個身位', () => {
      stepFrame(w.t)
      waitsForStep(w.t, 1, 1.5, 1, 1 + HOLD, GAP)
      expect(crossesStep(STEP_AT - GAP, STEP_AT, PAY_AT, false)).toBe(true)
      w.wait = waitsForStep(w.t, 2, STEP_AT - GAP, STEP_AT, PAY_AT, GAP)
    })
    then('他停在那裡等', () => expect(w.wait).toBe(true))
    when('進門的客人放好鞋、走上台階', () => {
      stepFrame(w.t)
      waitsForStep(w.t, 1, 1 + HOLD, 1, 1 + HOLD, GAP)
      w.wait = waitsForStep(w.t, 2, STEP_AT - GAP, STEP_AT, PAY_AT, GAP)
    })
    then('換他跨過台階', () => { expect(w.wait).toBe(false); expect(w.t.by).toBe(2) })
    and('走過台階、往收銀台去的路上，台階還是他的', () => {
      expect(crossesStep(STEP_AT + 0.3, STEP_AT, PAY_AT, true)).toBe(true)
      stepFrame(w.t)
      expect(waitsForStep(w.t, 2, STEP_AT + 0.3, STEP_AT, PAY_AT, GAP)).toBe(false)
      expect(w.t.by).toBe(2)
    })
    when('他走到收銀台前', () => {
      stepFrame(w.t)
      w.wait = waitsForStep(w.t, 2, PAY_AT, STEP_AT, PAY_AT, GAP)
    })
    then('台階就讓給下一位', () => { expect(w.wait).toBe(false); expect(w.t.by).toBe(-1) })
    and('到了收銀台就不再管台階', () => expect(crossesStep(PAY_AT, STEP_AT, PAY_AT, false)).toBe(false))
  })

  scenario('已經走過台階、停在收銀台排隊的人，不會因為後面有人上台階又停下來等台階', ({ then }) => {
    then('台階不是他的，他也已經過了台階', () => expect(crossesStep(STEP_AT + 0.2, STEP_AT, PAY_AT, false)).toBe(false))
  })
})
