// Item 1829: a rice ball in the third cook's hands (game/staff/riceBall).
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { SHAPE_EACH, TRAY_MAX } from '@/game/kitchen/rice'
import { HAND_JUMPS } from '@/game/staff/handWay'
import { BOARD_Y, PALM } from '@/game/staff/prepWork'
import { BALL_AT, ballAt, MOUTH, newBall, RICE_BALL, WATER, type BallNow } from '@/game/staff/riceBall'

type P = { x: number; y: number; z: number }
const apart = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
/** the case's three places before him, the furthest first (the shop's PREP_TRAY: tests/prepBoard.test.ts looks) */
const PLACES: P[] = Array.from({ length: TRAY_MAX }, (_, k) => ({ x: -0.24, y: 0.6734, z: 0.5835 - 0.0912 * k }))
/** a hand's middle from the near face of a rice ball stood with its middle at `b` (a triangle on its foot, so thick): 0 in it */
const fromBall = (h: P, b: P) => {
  const C: [number, number][] = [[-RICE_BALL.wide, -RICE_BALL.foot], [RICE_BALL.wide, -RICE_BALL.foot], [0, RICE_BALL.high]], x = h.x - b.x, y = h.y - b.y
  let d = Infinity, inside = true
  for (let i = 0; i < 3; i++) {
    const [ax, ay] = C[i], [bx, by] = C[(i + 1) % 3], ex = bx - ax, ey = by - ay, k = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)))
    d = Math.min(d, Math.hypot(x - ax - ex * k, y - ay - ey * k))
    if (ex * (y - ay) - ey * (x - ax) < 0) inside = false
  }
  return Math.hypot(inside ? 0 : d, Math.max(0, Math.abs(h.z - b.z) - RICE_BALL.thick))
}
const N = 480
/** one of them made for the tray's place `to`, from beginning to end */
const made = (to: P): { u: number; o: BallNow }[] => Array.from({ length: N + 1 }, (_, i) => ({ u: i / N, o: structuredClone(ballAt(i / N, to, newBall())) }))
const each = (look: (l: { u: number; o: BallNow }[], to: P, k: number) => void) => PLACES.forEach((to, k) => look(made(to), to, k))

feature('三廚捏飯糰', () => {
  scenario('飯糰不會懸在半空', ({ given, then, and }) => {
    given('木盒的三格，每格捏一顆', () => { expect(PLACES).toHaveLength(3) })
    then('兩隻手合起來的時候飯才出現，之前手上沒有東西', () => each((l) => {
      for (const { u, o } of l) {
        if (u < BALL_AT.rice[0]) expect(o.k, `${u}`).toBe(0)
        // (it comes hidden between the two of them)
        else if (o.k > 0 && o.k < 1) for (const h of [o.right, o.left]) expect(apart(h, o.ball) - PALM - RICE_BALL.wide * o.k, `${u}`).toBeLessThan(0.01)
      }
    }))
    and('放進木盒以前，都在手上；翻面的時候在兩手之間輕輕跳一下就接住', () => each((l) => {
      let up = 0
      for (const { u, o } of l) if (o.k > 0.01 && u < BALL_AT.down) {
        const off = Math.min(apart(o.right, o.ball), apart(o.left, o.ball)) - (RICE_BALL.wide + PALM)
        expect(off, `${u}`).toBeLessThan(0.04)
        up = off > 0 ? up + SHAPE_EACH / N : 0
        expect(up, `${u}`).toBeLessThan(0.2)
      }
    }))
  })

  scenario('捏三下、每下翻三分之一圈，海苔最後才包上', ({ given, then, and }) => {
    given('捏一顆飯糰', () => {})
    then('壓下去三次，每次兩隻手都往內收', () => each((l) => {
      const peaks = l.filter(({ o }, i) => i > 0 && i < l.length - 1 && o.press > 0.9 && o.press > l[i - 1].o.press && o.press >= l[i + 1].o.press)
      expect(peaks).toHaveLength(3)
      for (const { o } of peaks) expect(o.left.x - o.right.x).toBeLessThan(2 * (RICE_BALL.wide + PALM) - 0.03)
    }))
    and('壓的時候不轉，壓完才轉；轉三次回到原來的樣子', () => each((l) => {
      for (let i = 1; i < l.length; i++) {
        const a = l[i - 1].o, b = l[i].o
        if (b.press > 0.9) expect((b.roll / (2 * Math.PI)) * 3 % 1, `${l[i].u}`).toBeCloseTo(0, 2)
        expect(b.roll === 0 || b.roll >= a.roll, `${l[i].u}`).toBe(true)
      }
      expect(l[l.length - 1].o.roll).toBe(0)
    }))
    and('海苔是兩隻手前後夾住的時候包上去的，不會憑空變出來', () => each((l) => {
      const on = l.findIndex(({ o }) => o.nori), { o, u } = l[on]
      expect(u).toBeGreaterThan(BALL_AT.press[2])
      expect(o.right.z).toBeLessThan(o.ball.z - RICE_BALL.thick - 0.04)
      expect(o.left.z).toBeGreaterThan(o.ball.z + RICE_BALL.thick + 0.04)
      for (const h of [o.right, o.left]) expect(Math.hypot(h.x - o.ball.x, h.y - o.ball.y)).toBeLessThan(0.02)
      expect(l.slice(on).every((s) => s.o.nori)).toBe(true)
    }))
  })

  scenario('左手把它從木盒開著的那一面放進去，放穩了手才離開（第 1972 項）', ({ given, then, and }) => {
    given('木盒的下一格', () => {})
    then('放下的地方正好是那一格，之後就不動了', () => each((l, to, k) => {
      for (const { u, o } of l) if (u >= BALL_AT.down) { expect(apart(o.ball, to), `第 ${k + 1} 格 ${u}`).toBeLessThan(1e-9); expect(o.k).toBe(1) }
    }))
    and('先對準自己那一格，才往盒子裡推：推進去的時候前後不動', () => each((l, to) => {
      for (const { u, o } of l) if (o.k === 1 && u > BALL_AT.off && o.ball.x < MOUTH.x - 0.004) expect(Math.abs(o.ball.z - to.z), `${u}`).toBeLessThan(0.002)
    }))
    and('捏下一顆的時候，兩隻手從上一顆停的地方接著動', () => each((l, _, k) => {
      const next = made(PLACES[(k + 1) % PLACES.length])[0].o, end = l[l.length - 1].o
      for (const h of ['right', 'left'] as const) expect(apart(next[h], end[h])).toBeLessThan(0.002)
    }))
    and('手在它放穩之後才拿開', () => each((l) => {
      for (const { u, o } of l) if (u > 0.8 && u <= BALL_AT.down) expect(fromBall(o.left, o.ball), `${u}`).toBeLessThan(PALM + 0.01)
      const end = l[l.length - 1].o
      expect(fromBall(end.left, end.ball)).toBeGreaterThan(PALM + 0.1)
    }))
  })

  scenario('先沾一下水，手不穿過碗、砧板和放好的飯糰', ({ given, then, and }) => {
    given('砧板旁的一碗水', () => {})
    then('左手伸進水裡一次，不碰碗邊', () => each((l) => {
      let wet = false
      for (const { u, o } of l) {
        const h = o.left, off = Math.hypot(h.x - WATER.x, h.z - WATER.z)
        if (h.y - PALM < WATER.top) wet = true
        // (as round as it is at the rim's height: all of it inside, or all of it out past it)
        const wide = Math.sqrt(Math.max(0, PALM ** 2 - (h.y - WATER.rim) ** 2))
        if (h.y - PALM < WATER.rim) expect(off + wide < WATER.wide || off - wide > WATER.wide + 0.005, `${u} ${off.toFixed(3)} ${wide.toFixed(3)}`).toBe(true)
      }
      expect(wet).toBe(true)
    }))
    and('兩隻手都在砧板上面', () => each((l) => { for (const { u, o } of l) for (const h of [o.right, o.left]) if (Math.abs(h.x) < 0.13) expect(h.y - PALM, `${u}`).toBeGreaterThan(BOARD_Y - 0.012) }))
    and('手和手上的飯糰都不撞到木盒裡已經放好的', () => PLACES.forEach((to, k) => {
      for (const { u, o } of made(to)) for (const done of PLACES.slice(0, k)) {
        const up = done.y + RICE_BALL.high
        for (const h of [o.right, o.left]) expect(fromBall(h, done), `第 ${k + 1} 格 ${u}`).toBeGreaterThan(PALM - 0.004)
        if (o.k > 0.5) expect(Math.abs(o.ball.z - done.z) > 2 * RICE_BALL.thick || o.ball.y - RICE_BALL.foot > up || Math.abs(o.ball.x - done.x) > 2 * RICE_BALL.wide, `第 ${k + 1} 格 ${u}`).toBe(true)
      }
    }))
  })

  scenario('一個動作接一個動作，不會一格跳過去', ({ given, then }) => {
    given('照店裡捏一顆的時間', () => { expect(SHAPE_EACH).toBeGreaterThan(2) })
    then('手和飯糰都沒有忽然跳開', () => each((l) => {
      const dt = SHAPE_EACH / N
      for (let i = 1; i < l.length; i++) {
        for (const h of ['right', 'left'] as const) expect(apart(l[i].o[h], l[i - 1].o[h]) / dt, `${h} ${l[i].u}`).toBeLessThan(HAND_JUMPS * 0.4)
        expect(apart(l[i].o.ball, l[i - 1].o.ball) / dt, `${l[i].u}`).toBeLessThan(HAND_JUMPS * 0.4)
      }
    }))
  })
})
