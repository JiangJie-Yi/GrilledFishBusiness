import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DRAW, NEARING, SHOVE, armFor, comesUp, drawsOpen, easesOff, goesOpen, newDrawing, newNearing, newShoving, shoved, shovedAt, shoves, type ShovedBy } from '@/game/staff/gateShove'
import { GATE_LEAF, GATE_SWING, inLeafWay, leafPoint, toLeaf } from '@/game/staff/gateSwing'
import { CREW_MOTIONS } from '@/game/staff/crewMotions'
import type { Motion } from '@/game/staff/acting'
import { newShove, shouldersAt } from './gateArms'

// (item 2026: the bar's swing doors, the measures the shop has: roasting/barGate's leaves and how far they open; the servers' pace, and the staff's on their way in or out; half of one of them across, drawn
// in as they go through; and how long an arm that is, shoulder to wrist, a hand `side` of their middle, `up` off the floor and `on` before them (item 2012's measure: the figures' own, 0.82 of the bar's; no more than 0.3, 0.4 straight out, and its 0.012 nobody sees))
const LEAF = 0.55, OPEN = 1.4, PACE = 2.1, EASY = 1.32, HALF = 0.2, UNIT = 0.8227, ARM = 0.312
const armTo = (side: number, up: number, on: number) => Math.hypot(side / UNIT - 0.21, up / UNIT + 0.062 - 0.475, (on > 0 ? 0.75 * on : on) / UNIT)
const PUSH = CREW_MOTIONS.pushDoor
/** how near the middle of one `to` short of the leaf (from the kitchen's side) it comes along its length, turned `ang` */
const nearLeaf = (to: number, ang: number) => { let d = Infinity; for (let u = 0; u <= LEAF; u += LEAF / 24) { const [a, c] = leafPoint(u, 0, ang, 1); d = Math.min(d, Math.hypot(a - LEAF / 2, c - to)) } return d }
type Pass = { t: number; to: number; ang: number; hand: number; held: boolean; k: number; speed: number; clear: number; arm: number }
/** one of the staff walked along `way` ([off its line, along it]) at `pace`, a frame `dt`: how far off its line they were as it knew they were coming up to it to go through (null: never), and whether it
 * still thought so at the end */
function comesAlong(way: [number, number][], dt: number, pace = EASY) {
  const n = newNearing(way[0][0], way[0][1])
  let knew: number | null = null, last = false
  for (let i = 1; i < way.length; i++) {
    const [s0, a0] = way[i - 1], [s1, a1] = way[i], len = Math.hypot(s1 - s0, a1 - a0), steps = Math.max(1, Math.ceil(len / (pace * dt)))
    for (let k = 1; k <= steps; k++) {
      const s = s0 + ((s1 - s0) * k) / steps, a = a0 + ((a1 - a0) * k) / steps
      last = comesUp(n, s, a, dt)
      if (last && knew === null) knew = Math.abs(s)
    }
  }
  return { knew, last, n }
}
/** one of the staff walked up to a shut leaf and on through it, `by` what touches it first; from `ang` open already */
function walks(by: ShovedBy, dt: number, m: Motion = PUSH, pace = PACE, ang = 0): Pass[] {
  const g = { ang, vel: 0 }, s = newShoving(), rows: Pass[] = []
  let to = 1.4
  for (let t = 0; to > -0.6 && t < 5; t += dt) {
    const speed = pace * (pace === PACE ? 1 - easesOff(to, g.ang / OPEN) : 1)
    to -= speed * dt
    shoves(s, m, to, by, g.ang / OPEN, dt)
    if (s.went) goesOpen(g, OPEN, s.pushed, dt)
    // (how near their middle the leaf is; and how far from their shoulder the hand on it)
    const [a, c] = leafPoint(shovedAt(LEAF / 2, LEAF), SHOVE.palm + 0.015, g.ang, 1)
    rows.push({ t, to, ang: g.ang, hand: s.grip, held: s.pushed >= 0, k: g.ang / OPEN, speed, clear: nearLeaf(to, g.ang), arm: armTo(Math.abs(a - LEAF / 2), SHOVE.up, to - c) })
  }
  return rows
}

type Reach = { to: number; ang: number; k: number; arm: number; gone: number; held: boolean; side: number }
/** a server come at it from `slant` to one side of its middle, square to it only from 0.42 off (their way out of the kitchen), turned round to that at eight a second; stood 0.7 s at `stop` off it, someone in
 * their way (0: no one) */
function comesThrough(dt: number, pace: number, slant: number, stop: number): Reach[] {
  const d = newShove(LEAF, OPEN, PUSH), rows: Reach[] = []
  let to = 1.2, yaw = Math.atan2(-slant, -0.78), stood = 0
  for (let t = 0; to > -0.6 && t < 8; t += dt) {
    const at = LEAF / 2 + slant * Math.max(0, Math.min(1, (to - 0.35) / 0.78)), way = to > 0.35 ? Math.atan2(-slant, -0.78) : Math.PI
    yaw += Math.atan2(Math.sin(way - yaw), Math.cos(way - yaw)) * (1 - Math.exp(-8 * dt))
    d.frame(to, at, yaw, dt)
    rows.push({ to, ang: d.g.ang, k: d.pin.k, arm: Math.min(d.h.arm, armOf(d.h, at, to, yaw, d.g.ang)), gone: d.h.gone, held: d.s.pushed >= 0, side: d.h.side })
    if (stop && to <= stop && stood < 0.7) { stood += dt; continue }
    to -= pace * (1 - easesOff(to, d.g.ang / OPEN)) * dt
  }
  return rows
}
/** how long an arm that hand's on, as it's drawn */
const armOf = (h: { side: 1 | -1; u: number; y: number; v: number }, a: number, to: number, yaw: number, ang: number) => armFor(shouldersAt(a, to, yaw, ang)[h.side > 0 ? 0 : 1], h.u, h.y, h.v)

feature('吧台的擺動門：碰到了才開（第 2026 項）', () => {
  scenario('走過去推開：手先碰到門，門才動', ({ given, then, and }) => {
    given('外場端著盤子從廚房走出來', (w) => { w.p = walks('hand', 1 / 60) })
    then('手還沒碰到以前門是關著的', (w) => { for (const r of w.p as Pass[]) if (r.to > SHOVE.hand) expect(r.ang).toBe(0) })
    and('門動的那一刻手已經在門板上，離門不到一條短手臂', (w) => { const f = (w.p as Pass[]).find((r) => r.ang > 0)!; expect(f.hand).toBeGreaterThan(0.99); expect(f.to).toBeLessThanOrEqual(SHOVE.hand) })
    and('門跟著手走到放手為止，手一直在門上，手臂沒有拉長', (w) => { const on = (w.p as Pass[]).filter((r) => r.held && r.ang > 0); expect(on.length / 60).toBeGreaterThan(0.12); for (const r of on) { expect(r.hand).toBeGreaterThan(0.98); expect(r.arm).toBeLessThan(ARM) } })
    and('老闆、廚師、倉儲走得慢一點，也不用伸長手', () => { for (const pace of [PACE, EASY]) for (const h of [1 / 60, 1 / 20]) for (const r of walks('hand', h, PUSH, pace)) if (r.hand > 0.9) expect(r.arm, `${pace} ${r.to.toFixed(2)}`).toBeLessThan(ARM) })
    and('一格很久的時候，走到門前那一格門就跟著動了，不是整個人先貼上去', () => { for (const h of [0.1, 0.15]) { const p = walks('hand', h), k = p.findIndex((r) => r.to <= SHOVE.hand); expect(p[k].ang).toBeGreaterThan(0) } })
    and('放手以後門自己盪開', (w) => { const p = w.p as Pass[], last = p.filter((r) => r.held).at(-1)!; expect(last.k).toBeLessThan(0.5); expect(Math.max(...p.map((r) => r.k))).toBeGreaterThan(0.95) })
    and('快到門前自己慢下來，門開了又走回原來的速度', (w) => { const p = w.p as Pass[]; expect(Math.min(...p.map((r) => r.speed))).toBeLessThan(PACE * 0.7); expect(p.at(-1)!.speed).toBeCloseTo(PACE, 5) })
    and('為了推門只多花不到半秒', (w) => expect((w.p as Pass[]).at(-1)!.t - 2 / PACE).toBeLessThan(0.5))
  })
  scenario('斜著走過來、還沒轉正、半路被人擋住、快轉：手臂都不拉長，搆不到就再近一點', ({ given, then, and }) => {
    given('從廚房裡斜斜走到門前才轉正的外場，有的在門前被擋了一下', (w) => {
      const all: Reach[][] = []
      for (const [h, pace] of [[1 / 60, PACE], [1 / 60, EASY], [1 / 20, PACE], [0.1, PACE], [0.15, PACE]]) for (const slant of [-0.3, 0, 0.3]) for (const stop of [0, 0.36, 0.3, 0.2]) all.push(comesThrough(h, pace, slant, stop))
      w.all = all
    })
    then('手從肩膀到門上從頭到尾一條短手臂', (w) => { for (const p of w.all as Reach[][]) for (const r of p) if (r.k > 0) expect(r.arm).toBeLessThan(ARM + 0.001) })
    and('門動的那一刻手已經在門板上', (w) => { for (const p of w.all as Reach[][]) { const f = p.find((r) => r.ang > 0)!; expect(f).toBeDefined(); expect(f.k).toBeGreaterThan(0.6); expect(f.gone).toBeLessThan(0.03) } })
    and('手離開了門板就放手，不會門在前面走、手懸在後面', (w) => { for (const p of w.all as Reach[][]) for (let i = 1; i < p.length; i++) if (p[i].gone > 0.03) expect(p[i].held && p[i - 1].held).toBe(false) })
    and('都過得去，不會卡在門前', (w) => { for (const p of w.all as Reach[][]) expect(p.at(-1)!.to).toBeLessThan(-0.25) })
  })
  scenario('兩手抱著東西、老闆的肚子：用身體頂開，一格很久也一樣', ({ then, and }) => {
    then('門都是碰到身體才動', () => { for (const by of ['hip', 'belly'] as const) for (const h of [1 / 60, 1 / 30, 0.1]) for (const r of walks(by, h)) if (r.to > SHOVE[by]) expect(r.ang).toBe(0) })
    and('不用手的就沒有手在門上', () => { for (const by of ['hip', 'belly'] as const) for (const r of walks(by, 1 / 60)) expect(r.hand).toBe(0) })
    // (the doorway's only just as wide as one of them: its leaf right open's 0.14 off their middle at its tip)
    and('沒有人從門板穿過去：不比門全開時更擠', () => { for (const by of ['hand', 'hip', 'belly'] as const) for (const [h, pace] of [[1 / 60, PACE], [1 / 30, PACE], [1 / 60, EASY], [1 / 30, EASY]]) for (const r of walks(by, h, PUSH, pace)) expect(r.clear, `${by} ${h.toFixed(3)} ${pace} ${r.to.toFixed(2)}`).toBeGreaterThan(Math.min(HALF, nearLeaf(r.to, OPEN)) - 0.03) })
    and('門不會推過頭再彈回來', () => { const g = { ang: 0, vel: 0 }; for (let i = 0; i < 90; i++) { shoved(g, OPEN, 1 / 30); expect(g.ang).toBeLessThanOrEqual(OPEN + 1e-9) } expect(g.ang).toBeCloseTo(OPEN, 3) })
  })
  scenario('前面的人剛推開，門還開著：直接走過去，不再伸手', ({ then }) => {
    then('手一直沒有出來', () => { for (const r of walks('hand', 1 / 60, PUSH, PACE, OPEN)) expect(r.hand).toBe(0) })
  })
  scenario('在編輯器裡改了「推門」，店裡的人照新的推', ({ when, then }) => {
    when('把它調慢一倍', (w) => { w.a = walks('hand', 1 / 60).filter((r) => r.held).length; w.b = walks('hand', 1 / 60, { ...PUSH, s: PUSH.s * 2 }).filter((r) => r.held).length })
    then('手在門上的時間也長一倍', (w) => { expect(w.b).toBeGreaterThan(w.a * 1.8); expect(w.b).toBeLessThan(w.a * 2.2) })
  })
  scenario('從外面進來、門是往外開的那一扇：手抓著門板上緣，往後退一步拉開', ({ given, then, and }) => {
    given('他站在門板掃得到的範圍外', (w) => {
      const out = newDrawing(), g = { ang: 0, vel: 0 }, rows: { t: number; short: number; hand: number; drawn: number; ang: number }[] = []
      for (let t = 0; t < 1.3; t += 1 / 60) { drawsOpen(t, GATE_SWING.stand, out); if (out.drawn >= 0 || g.ang > 0) goesOpen(g, Math.PI / 2, out.drawn, 1 / 60); rows.push({ t, ...out, ang: g.ang }) }
      w.rows = rows
    })
    then('先上前一步，手抓住了門才開始動', (w) => { const f = w.rows.find((r: { drawn: number }) => r.drawn >= 0); expect(f.hand).toBeGreaterThan(0.99); expect(f.drawn).toBeLessThan(0.02); expect(f.short).toBeCloseTo(DRAW.near, 1) })
    and('門先慢後快，跟著他往後退', (w) => { const r = w.rows.filter((x: { drawn: number }) => x.drawn >= 0); expect(r[7].drawn - r[0].drawn).toBeLessThan(r.at(-1).drawn - r.at(-8).drawn); expect(r.at(-1).short).toBeGreaterThan(DRAW.back - 0.03) })
    and('門板掃過來的時候一直沒有碰到他，放手以後也沒有', (w) => {
      for (const { short, ang } of w.rows) for (let u = 0; u <= LEAF; u += LEAF / 24) { const [a, c] = leafPoint(u, 0, ang, 1); expect(Math.hypot(a - LEAF / 2, Math.abs(c) - toLeaf(short, -1)), `${ang.toFixed(2)} ${u.toFixed(2)}`).toBeGreaterThan(HALF - 0.01) }
    })
    and('手離肩膀一直是一條短手臂，沒有拉長', (w) => {
      for (const { short, drawn, ang } of w.rows) if (drawn >= 0) { const [a, c] = leafPoint(LEAF - SHOVE.tip, 0, ang, 1); expect(armTo(Math.abs(a - LEAF / 2), GATE_LEAF.top + 0.01, toLeaf(short, -1) - Math.abs(c)), drawn.toFixed(2)).toBeLessThan(ARM + 0.006) }
    })
    and('一秒以內門就全開，讓他進去', (w) => expect(w.rows.find((r: { ang: number }) => r.ang > (Math.PI / 2) * GATE_SWING.open)?.t).toBeLessThan(1))
    and('放手以後站的地方，門板全開也掃不到', () => expect(inLeafWay(LEAF / 2, GATE_SWING.stand, 1.2, LEAF)).toBe(false))
  })
  scenario('誰走過來門都知道：倉儲提垃圾袋、廚師下班；只是經過、站在門前的不算', ({ given, then, and }) => {
    const FR = [1 / 60, 1 / 20, 3 / 60]
    given('從走道轉進來（離門 1.15）、從廚房裡斜斜走過來', () => {})
    then('手該伸出去以前就知道了', () => {
      for (const dt of FR) for (const way of [[[-1.15, 1.6], [-1.15, 0], [0.4, 0]], [[1.5, 0.9], [0.45, 0], [-0.6, 0]], [[1.3, 0], [-0.6, 0]]] as [number, number][][]) {
        const { knew } = comesAlong(way, dt)
        expect(knew).not.toBeNull()
        expect(knew!).toBeGreaterThan(SHOVE.out)
      }
    })
    and('沿著走道走過去的，門不動', () => {
      for (const dt of FR) for (const off of [-1.15, -0.7]) expect(comesAlong([[off, -1.7], [off, 1.7]], dt).knew).toBeNull()
      // (stepping round somebody as they go by)
      expect(comesAlong([[-0.9, -1.2], [-0.72, -0.6], [-0.72, 0.6], [-0.9, 1.2]], 1 / 60).knew).toBeNull()
    })
    and('站在門前換腳、晃身體的，門也不動', () => {
      const n = newNearing(-0.6, 0)
      for (let t = 0; t < 8; t += 1 / 60) expect(comesUp(n, -0.6 + 0.03 * Math.sin(t * 2.4), 0.02 * Math.sin(t * 1.7), 1 / 60)).toBe(false)
    })
    and('走到門前停下來不過的，過一下就不算了；一下子換了位置的也不算', () => {
      const { n } = comesAlong([[-1.15, 0], [-0.6, 0]], 1 / 60)
      let still = true
      for (let t = 0; t < NEARING.still + 0.1; t += 1 / 60) still = comesUp(n, -0.6, 0, 1 / 60)
      expect(still).toBe(false)
      expect(comesUp(newNearing(-1.5, 0), -0.5, 0, 1 / 60)).toBe(false)
    })
  })
  scenario('手推在門板上哪裡：靠門尾那一側的手，不推在合頁上', ({ then }) => {
    then('都在門板上，離合頁一段、離門尾一點', () => { for (let at = -0.1; at < 0.7; at += 0.05) { const u = shovedAt(at, LEAF); expect(u).toBeGreaterThanOrEqual(SHOVE.from); expect(u).toBeLessThanOrEqual(LEAF - SHOVE.tip) } })
  })
})
