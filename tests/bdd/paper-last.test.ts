import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BALL_UP_AT, BALL_UP_S, CLEAR_LEN, CRUMPLE_AT, DISH_OFF, STRIP, clearAt, clearSkip, clearStart, clearWay, paperDown, paperOff, type ClearWay } from '@/game/service/barWipe'
import { leftOnPlace } from '@/game/service/plates'
import { newPlaceNow, readyFor } from '@/game/service/closing'

// (item 1608, the owner's 「這邊有點問題居然先收墊紙，餐具還留在上面」, over a place whose paper was gone, the customer's oblong plate, their bowls
// and their glass still on the bare bar)

type Run = { key: number; seat: number; phase: string; t: number }
/** one frame of a place being cleared: how many of what was left on it are still down on it (one being lifted counts till it's all the way up),
 * how far its used paper's crumpled up, how far the new one's down */
type Look = { at: number; down: number; off: number; lay: number }

/**
 * A server clearing place 0 of the `left` things customers left on it (plates; bowls and a pair left as a thing of their own), as GuestBar3D
 * does it, frame by frame: `trips`, how many of them each trip's tray takes (the rest on the next, after a walk to the sink and back); each
 * taken up in turn (its run 'taken'), how it's cleared decided as it's taken up (GuestBar3D's takePlate: clearWay, from leftOnPlace, what's
 * still on the place but it), the time run on (clearSkip: no soy dish to move) to the end of it all
 */
function clearPlace(left: Run['phase'][], trips: number[], o: { leaving?: boolean; dt?: number } = {}) {
  const dt = o.dt ?? 1 / 60
  const runs: Run[] = left.map((phase, k) => ({ key: k + 1, seat: 0, phase, t: 0 }))
  const looks: Look[] = [], ways: ClearWay[] = [], lens: number[] = []
  let clock = 0, next = 0
  const down = () => runs.filter((x) => x.phase === 'dirty' || x.phase === 'set').length
  for (const take of trips) {
    for (let k = 0; k < take && next < runs.length; k++, next++) {
      const r = runs[next]
      r.phase = 'taken'
      const way = clearWay(leftOnPlace(0, runs, r.key), !!o.leaving)
      let t = 0
      for (;;) {
        t += dt
        clock += dt
        if (t >= clearStart('dish')) t = clearSkip(t, way === 'strip', true, way)
        looks.push({ at: clock, down: down() + (clearAt(t, 'lift') < 1 ? 1 : 0), off: paperOff(t, way), lay: way === 'full' ? paperDown(t) : 0 })
        if (t >= CLEAR_LEN) break
      }
      ways.push(way)
      lens.push(t)
    }
    for (let s = 0; s < 8; s += dt) { clock += dt; looks.push({ at: clock, down: down(), off: 0, lay: 0 }) }
  }
  return { looks, ways, lens, runs }
}
/** the frames the place's paper is crumpled up, or gone with the new one not yet down, with something still standing on the place */
const bare = (looks: Look[]) => looks.filter((l) => l.off > 0 && l.lay < 1 && l.down > 0)
/** how many times the place's paper was crumpled up */
const crumples = (looks: Look[]) => looks.filter((l, i) => l.off > 0 && (i === 0 || looks[i - 1].off === 0)).length

/** (item 1842) whether the closing's rounds take a place's setting up, and its paper, with `left` of the last customer's things on it yet, or a server at them (`clearing`); `bared`, taken up with those */
const takenUp = (left: number, clearing: boolean, bared = false) => {
  const at = [{ ...newPlaceNow(), left: left > 0, free: left > 0 && !clearing, clearing, things: !bared, paper: !bared }]
  return { sets: readyFor(at, 0, 0, 1, 'sets'), papers: readyFor(at, 0, 0, 1, 'papers') }
}

feature('收桌：墊紙最後收（第 1608 項）', () => {
  scenario('客人吃完走了，位子上只有一份（盤子連碗筷、杯子）：全部上托盤以後才揉舊紙', ({ when, then, and }) => {
    when('外場來收這個位子', (w) => { w.c = clearPlace(['dirty'], [3]) })
    then('這一份是最後一份，整套做完：揉紙、擦、鋪新紙', (w) => { expect(w.c.ways).toEqual(['full']) })
    and('舊紙開始揉的那一格，盤子已經整個在托盤上', (w) => {
      expect(bare(w.c.looks)).toHaveLength(0)
      expect(crumples(w.c.looks)).toBe(1)
    })
    and('新紙鋪好', (w) => { expect(w.c.looks.some((l: Look) => l.lay >= 1)).toBe(true) })
  })
  scenario('同一個位子兩份（盤子，與分開收的碗筷），同一趟都帶走：先拿的只上托盤，最後一份上了托盤才揉紙', ({ when, then, and }) => {
    when('外場一趟收這兩份', (w) => { w.c = clearPlace(['dirty', 'dirty'], [3]) })
    then('先拿的那份只上托盤，最後一份才整套做', (w) => { expect(w.c.ways).toEqual(['lift', 'full']) })
    and('只上托盤的那份：伸手、拿起、放上托盤 0.9 秒，不擦、不鋪紙、不擺筷子就接下一份', (w) => {
      expect(w.c.lens[0]).toBeCloseTo(CLEAR_LEN, 9)
      expect(clearSkip(clearStart('dish'), false, true, 'lift')).toBe(CLEAR_LEN)
      for (let t = 0; t < clearStart('dish'); t += 0.01) expect(clearSkip(t, false, true, 'lift')).toBe(t)
      expect(clearStart('dish')).toBeCloseTo(0.9, 9)
    })
    and('整個過程沒有一格是紙在揉、位子上還有東西', (w) => {
      expect(bare(w.c.looks)).toHaveLength(0)
      expect(crumples(w.c.looks)).toBe(1)
    })
    and('照以前的做法（拿起第一份就整套做）：舊紙揉掉到新紙鋪好，第二份站在光的吧台上將近 3 秒', () => {
      const runs: Run[] = [{ key: 1, seat: 0, phase: 'taken', t: 0 }, { key: 2, seat: 0, phase: 'dirty', t: 0 }]
      let n = 0
      for (let t = 0; t < CLEAR_LEN; t += 1 / 60) {
        const at = t >= clearStart('dish') ? clearSkip(t, false, true) : t
        if (paperOff(at, 'full') > 0 && paperDown(at) < 1 && leftOnPlace(0, runs) > 0) n++
      }
      expect(n / 60).toBeGreaterThan(2.5)
    })
  })
  scenario('一趟收不完（托盤滿了，剩下的下一趟再來）：這一趟在這個位子只上托盤，墊紙留著；收最後一份的那一趟才換紙', ({ when, then, and }) => {
    when('三份，第一趟只帶得走一份，第二趟帶走兩份', (w) => { w.c = clearPlace(['dirty', 'dirty', 'dirty'], [1, 2]) })
    then('前兩份只上托盤，第三份才整套做', (w) => { expect(w.c.ways).toEqual(['lift', 'lift', 'full']) })
    and('兩趟之間位子上還有東西，墊紙一直鋪著', (w) => {
      expect(bare(w.c.looks)).toHaveLength(0)
      const between = w.c.looks.filter((l: Look) => l.down > 0)
      expect(between.every((l: Look) => l.off === 0)).toBe(true)
    })
    and('換另一種分法（第一趟兩份、第二趟一份）也一樣', () => {
      const c = clearPlace(['dirty', 'dirty', 'dirty'], [2, 1])
      expect(c.ways).toEqual(['lift', 'lift', 'full'])
      expect(bare(c.looks)).toHaveLength(0)
    })
  })
  scenario('碗筷先分開收，客人的盤子還沒算成髒盤（客人剛起身）：碗筷只上托盤，紙不動', ({ when, then, and }) => {
    when('位子上是端上來的盤子與留下的碗筷，外場先收碗筷', (w) => {
      w.runs = [{ key: 1, seat: 0, phase: 'taken', t: 0 }, { key: 2, seat: 0, phase: 'set', t: 0 }] as Run[]
    })
    then('盤子還在位子上，算一份', (w) => { expect(leftOnPlace(0, w.runs, 1)).toBe(1) })
    and('所以碗筷那份只上托盤', (w) => { expect(clearWay(leftOnPlace(0, w.runs, 1), false)).toBe('lift') })
    and('別的位子的、已經上托盤的、自己飛去水槽的不算', () => {
      const runs: Run[] = [{ key: 1, seat: 1, phase: 'dirty', t: 0 }, { key: 2, seat: 0, phase: 'taken', t: 0 }, { key: 3, seat: 0, phase: 'clear', t: 0.4 }]
      expect(leftOnPlace(0, runs)).toBe(0)
      expect(leftOnPlace(0, [{ key: 4, seat: 0, phase: 'clear', t: -0.5 }])).toBe(1)
    })
  })
  // (item 1842: it was only the plates lifted then, and the pairs, rests and dishes, and the papers after them, on two rounds more along the bar)
  scenario('收店：客人留下的盤碗先收，最後一份上了托盤，才收筷架、醬油碟，墊紙最後，一個位子一趟收完', ({ when, then, and, but }) => {
    when('打烊後位子上還有沒收的盤子和碗筷，外場一趟收', (w) => { w.c = clearPlace(['dirty', 'dirty'], [3], { leaving: true }) })
    then('先拿的那份只上托盤，最後一份才連筷架、碟子、墊紙一起收', (w) => { expect(w.c.ways).toEqual(['lift', 'strip']) })
    and('紙揉起來的時候，位子上已經沒有盤碗；不鋪新紙', (w) => {
      expect(crumples(w.c.looks)).toBe(1); expect(bare(w.c.looks)).toHaveLength(0)
      expect(w.c.looks.every((l: Look) => l.lay === 0)).toBe(true)
    })
    and('順序是筷架先放進碟子、碟子拿上托盤、籃子裡的衛生紙放到用過的紙上，才把紙揉成一團', () => {
      const dishUp = clearStart('dish') + DISH_OFF.up, dishDown = clearStart('dish') + DISH_OFF.down
      expect(STRIP.restUp).toBeGreaterThanOrEqual(clearStart('set')); expect(STRIP.restIn).toBeLessThanOrEqual(dishUp)
      expect(dishDown).toBeLessThan(CRUMPLE_AT); expect(STRIP.ballsUp).toBeLessThan(STRIP.ballsDown); expect(STRIP.ballsDown).toBeLessThanOrEqual(CRUMPLE_AT)
    })
    and('一個位子兩秒多，紙團放上托盤就走，不擦、不鋪、不擺', (w) => {
      expect(BALL_UP_AT + BALL_UP_S).toBeCloseTo(2.15, 9); expect(clearSkip(BALL_UP_AT + BALL_UP_S, true, true, 'strip')).toBe(CLEAR_LEN); expect(w.c.lens[1]).toBeCloseTo(CLEAR_LEN, 9)
      for (let t = 0; t < BALL_UP_AT + BALL_UP_S - 0.001; t += 0.01) expect(clearSkip(t, true, true, 'strip')).toBe(t)
    })
    and('碟子、紙都已經不在的，拿了盤子就走', () => { expect(clearSkip(clearStart('dish'), false, false, 'strip')).toBe(CLEAR_LEN); expect(clearSkip(CRUMPLE_AT, true, false, 'strip')).toBe(CLEAR_LEN) })
    and('位子上還有盤碗、或有人正在收、托盤還放在旁邊，收筷子與收紙那兩輪都不收這個位子；收完了那兩輪也不用再來', () => {
      for (const [left, clearing] of [[2, false], [1, false], [0, true]] as const) expect(takenUp(left, clearing)).toEqual({ sets: false, papers: false })
      expect(takenUp(0, false, true)).toEqual({ sets: false, papers: false })
    })
    but('鋪好了、後來沒人坐的位子，才由那兩輪收', () => { expect(takenUp(0, false)).toEqual({ sets: true, papers: true }) })
  })
  scenario('兩個外場各收同一個位子的一份：先拿的只上托盤，後拿的那個才換紙，只換一次', ({ when, then, and }) => {
    when('甲先拿起盤子，乙接著拿起碗筷', (w) => {
      w.runs = [{ key: 1, seat: 0, phase: 'dirty', t: 0 }, { key: 2, seat: 0, phase: 'dirty', t: 0 }] as Run[]
      w.runs[0].phase = 'taken'
      w.a = clearWay(leftOnPlace(0, w.runs, 1), false)
      w.runs[1].phase = 'taken'
      w.b = clearWay(leftOnPlace(0, w.runs, 2), false)
    })
    then('甲拿的時候碗筷還在位子上：只上托盤', (w) => { expect(w.a).toBe('lift') })
    and('乙拿的時候位子已經空了：乙揉紙、擦、鋪新紙', (w) => { expect(w.b).toBe('full') })
  })
  scenario('不管位子上有幾份、怎麼分趟、是不是收店：沒有一格是墊紙不見了、餐具還擺在光台面上', ({ then }) => {
    then('一到四份、每一種分趟、營業中與收店，逐格檢查', () => {
      const splits = (n: number): number[][] => (n === 0 ? [[]] : Array.from({ length: n }, (_, i) => i + 1).flatMap((k) => splits(n - k).map((s) => [k, ...s])))
      let cases = 0
      for (let n = 1; n <= 4; n++) for (const trips of splits(n)) for (const leaving of [false, true]) {
        const c = clearPlace(Array.from({ length: n }, () => 'dirty'), trips, { leaving, dt: 1 / 30 })
        expect(bare(c.looks)).toHaveLength(0)
        expect(crumples(c.looks)).toBe(1)
        expect(c.ways.filter((x) => x === 'full')).toHaveLength(leaving ? 0 : 1)
        expect(c.ways[c.ways.length - 1]).toBe(leaving ? 'strip' : 'full')
        cases++
      }
      expect(cases).toBe(30)
    })
  })
})
