import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { PREP_S, PUSH_S } from '@/game/kitchen/chefFlow'
import { atItFor, boardBeat, BRING_NEXT, HAND_STROKE_S, pushesOf, shoved, SHOVES, skewerAt, STROKE_S, strokesOf, WAY_OF, type BoardBeat, type BoardStep, type Pushes, type Way } from '@/game/staff/boardWork'

const plan = (rate: number, rods: number) => pushesOf(PREP_S, rate, rods, { from: 0, each: 0 })
/** when he's done at the board (s, as seen): his own time up, and the last rod in */
const doneBy = (rate: number, rods: number) => { const p = plan(rate, rods); return Math.max(PREP_S / rate, p.from / rate + rods * p.each) }
/** the steps of it in their order, and whether any of them ever went back */
function through(way: Way, rods: number) {
  const b: BoardBeat = { step: 'knife', k: 0 }, seen: BoardStep[] = []
  let was = 0, back = false
  for (let i = 0; i <= 400; i++) {
    boardBeat(i / 400, 1, rods, way, b)
    if (seen[seen.length - 1] !== b.step) { seen.push(b.step); was = 0 }
    if (b.k < was - 1e-9) back = true
    was = b.k
  }
  return { seen, back }
}

feature('二廚在砧板前備料、穿串', () => {
  scenario('一次帶一樣或好幾樣，花的時間都跟以前一樣', ({ given, when, then, and }) => {
    const w = { rows: [] as { rate: number; rods: number; s: number; was: number; p: Pushes }[] }
    given('一樣、兩樣、三樣要穿的料，一倍速、二倍速，還有手腳慢的', () => {})
    when('算他從放下料到最後一根籤穿好', () => {
      for (const rate of [0.7, 1, 1.3, 2]) for (const rods of [1, 2, 3]) w.rows.push({ rate, rods, s: doneBy(rate, rods), was: Math.max(PREP_S / rate, (PREP_S - PUSH_S) / rate + PUSH_S), p: plan(rate, rods) })
    })
    then('每一種都跟只穿一根時同時做完', () => { for (const r of w.rows) expect(r.s, `${r.rate} × ${r.rods}`).toBeCloseTo(r.was, 6) })
    and('一根籤推進去至少五分之一秒，看得清楚', () => { for (const r of w.rows) expect(r.p.each, `${r.rate} × ${r.rods}`).toBeGreaterThan(0.2) })
    and('只有一樣的時候，籤推進去跟以前一樣是最後的 0.6 秒', () => { const p = plan(1, 1); expect(p.from).toBeCloseTo(PREP_S - PUSH_S, 6); expect(p.each).toBeCloseTo(PUSH_S, 6) })
  })
  scenario('每一種料有自己的備法，不是每樣都亂剁一通', ({ given, when, then, and }) => {
    given('魚、肉串、蔬菜、飯糰麻糬', () => {})
    when('看他怎麼弄', () => {})
    then('魚用手順直，肉用手推攏，蔬菜用刀切，麻糬用手按平', () => { expect(WAY_OF).toEqual({ fish: 'straighten', skewer: 'gather', veg: 'chop', kitchen: 'press' }) })
    and('要穿籤的：蔬菜先切完，順手放下刀，才去抽籤', () => { expect(through('chop', 1).seen).toEqual(['knife', 'over', 'cut', 'holder', 'bring', 'push']) })
    and('魚和肉不拿刀，弄好就抽籤', () => { for (const w of ['straighten', 'gather'] as const) expect(through(w, 1).seen).toEqual(['set', 'work', 'holder', 'bring', 'push']) })
    and('直接上網子的不會去抽籤', () => { expect(through('chop', 0).seen).toEqual(['knife', 'over', 'cut', 'down', 'done']); expect(through('press', 0).seen).toEqual(['set', 'work', 'done']) })
    and('每一步都從頭走到尾，不會倒退', () => { for (const w of ['chop', 'straighten', 'gather', 'press'] as const) for (const rods of [0, 1]) expect(through(w, rods).back, `${w} ${rods}`).toBe(false) })
  })
  scenario('二倍速時少做幾下，不是做得更快', ({ given, when, then, and }) => {
    const n = (way: Way, rate: number, rods: number) => strokesOf(way, atItFor(way, plan(rate, rods).from, rate, rods)), each = (way: Way, rate: number, rods: number) => atItFor(way, plan(rate, rods).from, rate, rods) / n(way, rate, rods)
    given('一份要穿籤的蔬菜、一份直接上網子的蔬菜、一條魚、一塊麻糬', () => {})
    when('一倍速和二倍速各備一次', () => {})
    then('蔬菜一倍速至少切兩刀，二倍速至少一刀，都不會更多', () => { expect(n('chop', 1, 1)).toBeGreaterThanOrEqual(2); expect(n('chop', 2, 1)).toBeGreaterThanOrEqual(1); expect(n('chop', 2, 1)).toBeLessThanOrEqual(n('chop', 1, 1)) })
    and('不用穿籤的有時間多切幾刀', () => { expect(n('chop', 1, 0)).toBeGreaterThan(n('chop', 1, 1) + 2) })
    and('用手弄的，魚順兩下，麻糬慢慢按幾下', () => { expect(n('straighten', 1, 1)).toBe(2); expect(n('straighten', 2, 1)).toBe(1); expect(n('press', 1, 0)).toBe(4) })
    and('每一下都看得清楚', () => {
      for (const rate of [0.7, 1, 1.3, 2]) for (const rods of [0, 1, 2, 3]) for (const way of ['chop', 'gather', 'press'] as const) {
        const s = atItFor(way, plan(rate, rods).from, rate, rods), least = way === 'chop' ? STROKE_S : HAND_STROKE_S
        if (s >= least) expect(each(way, rate, rods), `${way} ${rate} ${rods}`).toBeGreaterThanOrEqual(least - 1e-9)
        else expect(n(way, rate, rods)).toBe(1)
      }
    })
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
  })
})
