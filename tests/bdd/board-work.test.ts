import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { PREP_S, PUSH_S } from '@/game/kitchen/chefFlow'
import { LAY_DOWN } from '@/game/kitchen/armful'
import { atItFor, boardBeat, BRING_NEXT, bringBy, broughtOf, HAND_STROKE_S, marksOf, pushesOf, readyFor, shoved, SHOVES, skewerAt, STROKE_S, strokesOf, WAY_OF, wayIn, type BoardBeat, type BoardStep, type Pushes, type Way } from '@/game/staff/boardWork'

const plan = (rate: number, rods: number, began = 0) => pushesOf(PREP_S, rate, rods, began, { from: 0, each: 0 })
/** how long he has to get them ready, till the first rod goes in (s, as seen) */
const ready = (rate: number, rods: number, began = 0) => readyFor(plan(rate, rods, began), rate, began)
/** when he's done at the board (s, as seen): his own time up, and the last rod in */
const doneBy = (rate: number, rods: number, began = 0) => { const p = plan(rate, rods, began); return Math.max(PREP_S / rate, p.from / rate + rods * p.each) }
/** the steps of it in their order, and whether any of them ever went back, `s` till the first rod goes in */
function through(way: Way, rods: number, s: number) {
  const b: BoardBeat = { step: 'knife', k: 0 }, seen: BoardStep[] = []
  let was = 0, back = false
  for (let i = 0; i <= 400; i++) {
    boardBeat((i / 400) * s, s, rods, way, b)
    if (seen[seen.length - 1] !== b.step) { seen.push(b.step); was = 0 }
    if (b.k < was - 1e-9) back = true
    was = b.k
  }
  return { seen, back }
}
/** the rates he works at (his pace, the game's speed), and how late he may set to it, turning round from the sacks (s of his own) */
const RATES = [0.7, 1, 1.3, 2] as const, BEGAN = [0, 0.1, 0.35] as const

feature('二廚在砧板前備料、穿串', () => {
  scenario('一次帶一樣或好幾樣，花的時間都跟以前一樣', ({ given, when, then, and }) => {
    const w = { rows: [] as { rate: number; rods: number; began: number; s: number; was: number; p: Pushes }[] }
    given('一樣、兩樣、三樣要穿的料，一倍速、二倍速，還有手腳慢的；有的剛從布袋那邊轉過身來', () => {})
    when('算他從放下料到最後一根籤穿好', () => {
      for (const rate of RATES) for (const rods of [1, 2, 3]) for (const began of BEGAN) w.rows.push({ rate, rods, began, s: doneBy(rate, rods, began), was: Math.max(PREP_S / rate, (PREP_S - PUSH_S) / rate + PUSH_S), p: plan(rate, rods, began) })
    })
    then('每一種都跟只穿一根時同時做完', () => { for (const r of w.rows) expect(r.s, `${r.rate} × ${r.rods} ${r.began}`).toBeCloseTo(r.was, 6) })
    and('一根籤推進去至少五分之一秒，看得清楚', () => { for (const r of w.rows) expect(r.p.each, `${r.rate} × ${r.rods} ${r.began}`).toBeGreaterThan(0.2) })
    and('轉過身來以前不會先推', () => { for (const r of w.rows) expect(r.p.from, `${r.rate} × ${r.rods}`).toBeGreaterThan(r.began) })
    and('只有一樣的時候，籤推進去跟以前一樣是最後的 0.6 秒', () => { const p = plan(1, 1); expect(p.from).toBeCloseTo(PREP_S - PUSH_S, 6); expect(p.each).toBeCloseTo(PUSH_S, 6) })
  })
  scenario('每一種料有自己的備法，不是每樣都亂剁一通', ({ given, when, then, and }) => {
    given('魚、肉串、蔬菜、飯糰麻糬', () => {})
    when('看他怎麼弄', () => {})
    then('魚用手順直，肉用手推攏，蔬菜用刀切，麻糬用手按平', () => { expect(WAY_OF).toEqual({ fish: 'straighten', skewer: 'gather', veg: 'chop', kitchen: 'press' }) })
    and('要穿籤的：蔬菜先切完，順手放回刀，才去抽籤', () => { expect(through('chop', 1, 1).seen).toEqual(['knife', 'over', 'cut', 'holder', 'bring', 'push']) })
    and('魚和肉不拿刀，弄好就抽籤', () => { for (const w of ['straighten', 'gather'] as const) expect(through(w, 1, 1).seen).toEqual(['set', 'work', 'holder', 'bring', 'push']) })
    and('直接上網子的不會去抽籤', () => { expect(through('chop', 0, 1.5).seen).toEqual(['knife', 'over', 'cut', 'down', 'done']); expect(through('press', 0, 1.5).seen).toEqual(['set', 'work', 'done']) })
    and('每一步都從頭走到尾，不會倒退', () => { for (const w of ['chop', 'straighten', 'gather', 'press'] as const) for (const rods of [0, 1]) for (const s of [0.35, 1]) expect(through(w, rods, s).back, `${w} ${rods} ${s}`).toBe(false) })
  })
  scenario('趕的時候少做幾樣，不是每樣都做得更快', ({ given, when, then, and }) => {
    const wayNow = (way: Way, rate: number, rods: number, began = 0) => wayIn(way, rods, ready(rate, rods, began))
    const at = (way: Way, rate: number, rods: number, began = 0) => atItFor(wayNow(way, rate, rods, began), ready(rate, rods, began), rods)
    const n = (way: Way, rate: number, rods: number, began = 0) => strokesOf(wayNow(way, rate, rods, began), at(way, rate, rods, began))
    given('一份或三份要穿籤的蔬菜、一份直接上網子的蔬菜、一條魚、一塊麻糬', () => {})
    when('一倍速和二倍速各備一次', () => {})
    then('一倍速只有一份蔬菜時，有空拿刀切，剛從布袋轉過身來也來得及', () => { for (const b of BEGAN) for (const rods of [0, 1]) expect(wayNow('chop', 1, rods, b), `${rods} ${b}`).toBe('chop') })
    and('二倍速或一次三份，就不拿刀，用手攏一攏就穿', () => { for (const rods of [0, 1, 2, 3]) expect(wayNow('chop', 2, rods, 0.1), `${rods}`).toBe('press'); expect(wayNow('chop', 1, 3)).toBe('press') })
    and('不用穿籤的有時間多切幾刀', () => { expect(n('chop', 1, 0)).toBeGreaterThan(n('chop', 1, 1) + 2) })
    and('用手弄的，魚順兩下，麻糬慢慢按幾下', () => { expect(n('straighten', 1, 1)).toBe(2); expect(n('straighten', 2, 1)).toBe(1); expect(n('press', 1, 0)).toBe(4) })
    and('每一下都看得清楚', () => {
      for (const rate of RATES) for (const rods of [0, 1, 2, 3]) for (const way of ['chop', 'gather', 'press'] as const) for (const b of BEGAN) {
        const s = at(way, rate, rods, b), least = wayNow(way, rate, rods, b) === 'chop' ? STROKE_S : HAND_STROKE_S
        if (s >= least) expect(s / n(way, rate, rods, b), `${way} ${rate} ${rods} ${b}`).toBeGreaterThanOrEqual(least - 1e-9)
        else expect(n(way, rate, rods, b)).toBe(1)
      }
    })
    and('手去籤筒、回到料旁邊，各至少八分之一秒，不會一閃就到', () => {
      for (const rate of RATES) for (const rods of [1, 2, 3]) for (const way of ['chop', 'gather', 'press'] as const) for (const b of BEGAN) {
        const s = ready(rate, rods, b), m = marksOf(wayIn(way, rods, s), rods, s)
        for (const go of ['over', 'holder', 'bring'] as const) {
          const i = m.findIndex(([step]) => step === go)
          if (i < 0) continue
          const more = go === 'bring' ? bringBy(rods) * plan(rate, rods, b).each : 0
          expect((m[i][1] - (i ? m[i - 1][1] : 0)) * s + more, `${way} ${rate} ${rods} ${b} ${go}`).toBeGreaterThan(0.125)
        }
      }
    })
  })
  scenario('只有一份要切的菜：左手放下去，右手已經握著刀，一放好就切', ({ given, when, then, and, but }) => {
    const w = { rows: [] as { rods: number; began: number; s: number; m: [BoardStep, number][] }[] }
    given('從冷凍櫃、桌下冰箱、布袋拿來的一份蔬菜，要穿籤的和直接上網子的', () => {})
    when('一倍速，從他開始放下的那一刻算起', () => {
      for (const rods of [0, 1]) for (const began of [0, 0.36, 0.42]) { const s = ready(1, rods, began); w.rows.push({ rods, began, s, m: marksOf('chop', rods, s, true).map(([a, b]) => [a, b]) }) }
    })
    then('每一種都來得及拿刀切', () => { for (const r of w.rows) expect(wayIn('chop', r.rods, r.s, true), `${r.rods} ${r.began}`).toBe('chop') })
    but('等全部放好才去拿刀的話，從布袋拿來要穿籤的就來不及了（以前就是這樣，手伸去握了刀又空手回來）', () => { expect(wayIn('chop', 1, ready(1, 1, 0.36 + LAY_DOWN.s))).toBe('press') })
    and('刀到的時候菜差不多躺好了，不會切在半空中', () => { for (const r of w.rows) { expect(r.m[0][0]).toBe('over'); expect(r.m[0][1] * r.s, `${r.rods} ${r.began}`).toBeGreaterThan(LAY_DOWN.s * 0.9) } })
    and('至少切得完一刀，要穿籤的切完放回刀、抽籤，每一趟至少八分之一秒', () => {
      for (const r of w.rows) for (const [i, [step, until]] of r.m.entries()) {
        const s = (until - (i ? r.m[i - 1][1] : 0)) * r.s + (step === 'bring' ? bringBy(r.rods) * plan(1, r.rods, r.began).each : 0)
        expect(s, `${r.rods} ${r.began} ${step}`).toBeGreaterThan(step === 'cut' ? STROKE_S - 1e-9 : 0.125)
      }
    })
    and('要穿籤的照樣是切、放回刀、抽籤；不用穿的放回刀就好', () => { for (const r of w.rows) expect(r.m.map(([step]) => step)).toEqual(r.rods ? ['over', 'cut', 'holder', 'bring'] : ['over', 'cut', 'down']) })
  })
  scenario('籤是用力推進去的，不是自己長出來的', ({ given, when, then, and }) => {
    const at = (rods: number, n = 0) => Array.from({ length: 201 }, (_, i) => shoved(i / 200, n, rods))
    given('一根籤推兩下，三根籤各推一下', () => {})
    when('看籤進去多少', () => {})
    then('從外面開始、到底結束，只往裡走', () => {
      for (const rods of [1, 2, 3]) for (let n = 0; n < rods; n++) { const k = at(rods, n); expect(k[0]).toBe(0); expect(k[200]).toBeCloseTo(1, 6); for (let i = 1; i < k.length; i++) expect(k[i]).toBeGreaterThanOrEqual(k[i - 1]) }
    })
    and('一根的時候中間停一下，換口氣再推第二下', () => { const k = at(1); expect(k[Math.round(SHOVES[0][1] * 200)]).toBeCloseTo(k[Math.round(SHOVES[1][0] * 200)], 6) })
    and('身體使勁的那一刻，籤也正在往裡走', () => { for (const [a, b] of SHOVES) expect(shoved(b, 0, 1)).toBeGreaterThan(shoved(a, 0, 1) + 0.4); expect(skewerAt(1, 0, 3)).toBe(0.5); expect(skewerAt(0, 1, 3)).toBe(0.5) })
    and('好幾根的時候，手還在換過去下一根，籤就還沒動', () => { for (let n = 0; n < 3; n++) expect(shoved(BRING_NEXT, n, 3)).toBeLessThan(0.02) })
    and('第一根從籤筒拿過來，手到了料旁邊才開始推，路上的時間比推之前剩下的多', () => {
      for (const rods of [1, 2, 3]) {
        expect(shoved(bringBy(rods), 0, rods)).toBeLessThan(0.02)
        const p = plan(1, rods), k = broughtOf('gather', ready(1, rods), rods, p.each)
        expect(k).toBeGreaterThan(0.4); expect(k).toBeLessThan(0.8)
      }
    })
  })
})
