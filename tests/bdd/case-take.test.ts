import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { APART, goesWith, newTakeOut, palmOf, takeOut, takeOutPlan, TAKES_AT, type TakeOutNow } from '@/game/staff/caseTake'
import { COUNTER } from '@/game/staff/counterRound'
import { RICE_BALL } from '@/game/staff/riceBall'
import { PREP_TRAY } from '@/shops/grill/bar'

const S = COUNTER.his, TOP = COUNTER.top, WIDE = RICE_BALL.wide * S, THICK = RICE_BALL.thick * S, HIGH = RICE_BALL.high * S, FOOT = RICE_BALL.foot * S
/** the case's roof's edge over its open side (blender/prepcare.py): how far along, how high its underside */
const MOUTH = { x: 0.777, y: TOP + 0.262 }
type Moment = { t: number; o: TakeOutNow }
const each = (want: number, n: number, go: (l: Moment[], lasts: number) => void) => {
  const p = takeOutPlan(want, n, PREP_TRAY), l: Moment[] = []
  for (let t = 0; t <= p.lasts + 1e-9; t += 1 / 120) { const o = takeOut(p, t, newTakeOut()); l.push({ t, o }) }
  go(l, p.lasts)
}
const all = (go: (l: Moment[], lasts: number, want: number, n: number) => void) => { for (let n = 1; n <= 3; n++) for (let want = 1; want <= n; want++) each(want, n, (l, s) => go(l, s, want, n)) }
const apart = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const reach = (h: number[], right: boolean) => Math.hypot(h[0] - TAKES_AT.x - (right ? 0.2 : -0.2) * S, h[1] - 0.5 * S, h[2] - TAKES_AT.z)

feature('二廚從木盒裡拿現成的飯糰去烤（第 1972 項）', () => {
  scenario('蓋子掀開才伸手，拿完才蓋回去', ({ then, and }) => {
    then('手拿著飯糰的時候，玻璃蓋都完全掀開', () => all((l, _, want) => {
      for (const { o } of l) if (o.got > 0 && !o.all) expect(o.lid).toBe(1)
      expect(l[l.length - 1].o.lid).toBeCloseTo(0, 6)
      expect(l[l.length - 1].o.got).toBe(want)
    }))
    and('從外面的先拿，一次一顆', () => all((l, _, want, n) => {
      for (let i = 0; i < want; i++) { const first = l.find((m) => m.o.got === i + 1)!; expect(first.o.balls[i][2]).toBeCloseTo(PREP_TRAY.z[n - 1 - i], 2) }
    }))
  })
  scenario('飯糰不穿過盒頂，也不會自己飛過去', ({ then, and }) => {
    then('還在盒頂底下時，沒有一顆高過盒頂', () => all((l) => {
      for (const { t, o } of l) for (let i = 0; i < o.got; i++) {
        const [x, y] = o.balls[i]
        // (its point's in its middle, its sides slant down from there)
        for (const s of [-1, -0.5, 0, 0.5, 1]) if (x + s * WIDE > MOUTH.x) expect(y + HIGH - Math.abs(s) * (HIGH + FOOT), `${t.toFixed(2)}`).toBeLessThan(MOUTH.y)
      }
    }))
    and('從拿起來到放上左手，右手都貼著它', () => all((l, _, want) => {
      for (const { t, o } of l) if (o.got > 0 && !o.all) { const b = o.balls[o.got - 1], down = apart(o.right, b) < 0.24; if (t < 0.98 + (o.got - 1) * 0.62 + 0.5) expect(down, `${want} ${t.toFixed(2)}`).toBe(true) }
    }))
    and('每放上一顆，左手掌就托在這一排的正中間', () => all((l, _, want) => {
      const palm = palmOf(takeOutPlan(want, 3, PREP_TRAY), [0, 0, 0])
      for (let i = 0; i < want; i++) {
        const o = l.find((m) => m.o.got > i && Math.abs(m.o.balls[i][0] - palm[0]) < 1e-6)!.o
        expect(o.left[2], `${want} ${i}`).toBeCloseTo((o.balls[0][2] + o.balls[i][2]) / 2, 2)
      }
    }))
    and('最後一排站在左手掌上，彼此不重疊、不碰檯面', () => all((l, _, want) => {
      const end = l[l.length - 1].o, palm = palmOf(takeOutPlan(want, 3, PREP_TRAY), [0, 0, 0])
      for (let i = 0; i < want; i++) {
        expect(end.balls[i][0]).toBeCloseTo(palm[0], 5)
        expect(end.balls[i][1] - FOOT).toBeGreaterThan(palm[1] + 0.03)
        for (let j = 0; j < i; j++) expect(Math.abs(end.balls[i][2] - end.balls[j][2])).toBeGreaterThan(THICK * 2)
      }
    }))
  })
  scenario('兩隻手一路接著動，伸得到，不穿過檯面', ({ then, and }) => {
    then('每一格都不跳', () => all((l) => {
      for (let i = 1; i < l.length; i++) for (const h of ['right', 'left'] as const) expect(apart(l[i].o[h], l[i - 1].o[h]) * 120, `${h} ${l[i].t.toFixed(2)}`).toBeLessThan(6 * S)
    }))
    and('都在手臂長度裡', () => all((l) => {
      for (const { t, o } of l) { expect(reach(o.right, true), `${t.toFixed(2)}`).toBeLessThan(1.4); expect(reach(o.left, false), `${t.toFixed(2)}`).toBeLessThan(1.4) }
    }))
    and('在檯面上方時，手離檯面至少一個手掌', () => all((l) => {
      for (const { t, o } of l) for (const h of [o.right, o.left]) if (h[2] < COUNTER.front - 0.02) expect(h[1], `${t.toFixed(2)}`).toBeGreaterThan(TOP + 0.085)
    }))
    and('拿好以後，兩隻手都托在底下帶走', () => all((l, _, want) => {
      const end = l[l.length - 1].o, p = takeOutPlan(want, 3, PREP_TRAY), at = goesWith(p, 0, [0, 0, 0])
      expect(end.right[0] - end.left[0]).toBeCloseTo(2 * APART, 2)
      expect(TAKES_AT.x + at[0]).toBeCloseTo((end.right[0] + end.left[0]) / 2, 2)
      expect(TAKES_AT.z - at[2]).toBeCloseTo(end.right[2], 2)
    }))
  })
})
