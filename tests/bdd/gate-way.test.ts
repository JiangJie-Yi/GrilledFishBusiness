import * as THREE from 'three'
import { afterEach, beforeEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { ARM, DRAW, HANDS_ON, armFor, comesUp, drawsOpen, goesOpen, handOnLeaf, howOn, newDrawing, newHandOn, newNearing } from '@/game/staff/gateShove'
import { GATE_LEAF, GATE_SWING, LEAF_OUT, inLeafWay, springShut, toLeaf } from '@/game/staff/gateSwing'
import type { GateLine } from '@/game/staff/gateTurn'
import { pinHand, type Pin } from '@/scene/people/pinnedHand'
import { BAR_GATES, GATE_PULL, GATE_SHOVE } from '@/shops/grill/bar'
import { BASES } from '@/shops/grill/edit'
import { atGate, backOnWay, byLine, facesGate, standsAt } from '@/shops/grill/staff/gateWay'
import { shouldersAt } from './gateArms'

// (item 2026: in from the floor by the gate that swings out only (the sink's), as the shop runs it: staff/gateWay for whoever's walking, and the leaf as roasting/barGate has it, a frame of each in turn)
const LEAF = BAR_GATES[1].leaf!, FULL = BAR_GATES[1].out!, PACE = 1.32
let clock = 0
/** how far to the floor's side of its line the leaf hangs: as the shop has it put, as it's made, and as anyone may put it yet with the editor */
const PUT = LEAF_OUT - BASES.gate1[2], PUTS = [PUT, LEAF_OUT, PUT - 0.1]
type Row = { t: number; short: number; far: number; aside: number; turn: number; k: number; hand: number; arm: number; gone: number; drawn: boolean; moved: boolean; off: number }
/** its line, its middle at nothing, the kitchen on along z (and its leaf hung at -x, from there toward x) */
const LINE: GateLine = { x: 0, z: 0, lx: 0, lz: 1, ax: 1, az: 0, half: 0.4 }
/** how near one `short` of where it hangs (the floor's side), `aside` of its middle, the leaf comes, turned `ang` toward them */
const nearLeaf = (short: number, ang: number, aside: number) => { let d = Infinity; for (let u = 0; u <= LEAF; u += LEAF / 24) d = Math.min(d, Math.hypot(u * Math.cos(ang) - LEAF / 2 - aside, u * Math.sin(ang) - short)); return d }
type World = { rows: Row[]; by: () => void }
/** the leaf's own frame (barGate's): drawn by whose hand's on it, held open while it's called for or anyone's in its way back, else sprung shut */
function leafOf() {
  const g = { ang: 0, vel: 0 }, D = newDrawing()
  return { g, D, step(h: number, short: number, aside: number) {
    const dr = GATE_SHOVE.draws[1], c = GATE_SHOVE.comes[1], drawn = clock - c.at < 250 && dr.who === c.who && clock - dr.at < 250 && dr.t < DRAW.off
    D.drawn = -1; D.hand = 0
    if (drawn) drawsOpen(dr.t, dr.from, D)
    if (D.drawn >= 0 || clock - GATE_PULL.call[1] < 250 || inLeafWay(LEAF / 2 + aside, short, g.ang, LEAF)) goesOpen(g, FULL, D.drawn, h)
    else springShut(g, h, 64, 8, 1)
    GATE_PULL.out[1] = Math.min(1, Math.max(0, g.ang / FULL)); GATE_SHOVE.k[1] = Math.min(1, Math.abs(g.ang) / 1.4)
  } }
}
/** one walked in along their way from the floor (`keys`: by the player's keys, so many units a second toward it, no way of his own), a frame `h`, so far `aside` of its middle and turned so far from square to it,
 * the leaf hung `hung` out */
function walksIn(h: number, keys = false, aside = 0, turn = 0, hung = PUT): World {
  GATE_SHOVE.hung[1] = hung
  const who = new THREE.Group(), leaf = leafOf(), rows: Row[] = [], near = newNearing(-1.6, 0), kd = { to: 0, on: false }, off = { x: 0, z: 0 }, p = { x: aside, z: -1.6 }, on = newHandOn()
  let to = 1.6, yaw = facesGate(LINE) + turn, k = 0
  const turns = (at: number) => { yaw += Math.atan2(Math.sin(at - yaw), Math.cos(at - yaw)) * (1 - Math.exp(-8 * h)) }
  const frame = () => {
    clock += h * 1000
    const was = leaf.g.ang
    if (keys) {
      const held = kd.on, next = -p.z - PACE * h, coming = comesUp(near, -next, p.x, h) && next > 0, at = held || coming ? atGate(1, who, held ? kd.to : next, -1, h, byLine({ x: p.x, z: -next }, yaw, LINE, 1)) : null
      p.z = -next
      if (at?.hold) { if (!held) kd.to = next; kd.on = true; p.x = aside; p.z = -kd.to; standsAt(off, p, LINE, 1, at); turns(facesGate(LINE)) } else { kd.on = false; aside = p.x }
      to = -p.z
    } else {
      const at = atGate(1, who, to, -1, h, byLine(p, yaw, LINE, 1))
      if (!at.hold) to -= PACE * (1 - at.ease) * h
      p.x = aside; p.z = -to
      if (at.hold) { standsAt(off, p, LINE, 1, at); turns(facesGate(LINE)) } else { backOnWay(off, p, 1, h); if (to < 1.1) turns(facesGate(LINE) + (rows.at(-1)?.k ? 0 : turn)) }
    }
    const short = -p.z, far = toLeaf(short, -1, hung)
    leaf.step(h, far, p.x)
    // (their hand on its top edge, as roasting/barGate has it)
    const two = shouldersAt(LEAF / 2 + p.x, -far, yaw, leaf.g.ang)
    handOnLeaf(on, two, LEAF, GATE_LEAF.top + 0.01, 0, 0, howOn(k, k >= HANDS_ON.reaches, true))
    k = Math.max(k - h * HANDS_ON.quick, Math.min(k + h * HANDS_ON.quick, leaf.D.hand))
    rows.push({ t: rows.length * h, short, far, aside: p.x, turn: yaw - facesGate(LINE), k: leaf.g.ang / FULL, hand: k, arm: armFor(two[on.side > 0 ? 0 : 1], on.u, on.y, on.v), gone: on.gone, drawn: leaf.D.drawn >= 0,
      moved: Math.abs(leaf.g.ang - was) > 1e-4, off: nearLeaf(far, leaf.g.ang, p.x) })
  }
  return { rows, by: () => { for (let n = 0; n < 12 / h && to > -1.4; n++) frame() } }
}
beforeEach(() => {
  clock = 1e6
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
  Object.assign(GATE_SHOVE.comes[1], { who: null, at: -1e9 }); Object.assign(GATE_SHOVE.draws[1], { who: null, at: -1e9 }); GATE_PULL.call[1] = -1e9; GATE_PULL.out[1] = 0; GATE_SHOVE.k[1] = 0
})
afterEach(() => vi.restoreAllMocks())

feature('水槽旁那道只往外開的閘門', () => {
  const FR = [1 / 60, 1 / 20]
  const EACH = FR.flatMap((h) => [[h, false], [h, true]] as const)
  const WALKS = PUTS.flatMap((hung) => EACH.map(([h, keys]) => ({ h, hung, walk: () => walksIn(h, keys, 0, 0, hung) })))
  scenario('從外場回廚房：自己伸手把門板拉開，不是還沒走到就彈開', ({ given, then, and }) => {
    given('老闆自己走回來，或玩家用方向鍵帶他走過去', () => {})
    then('門開始動的時候，他的手在門板上，人就站在門前', () => {
      for (const { walk } of WALKS) {
        const w = walk(); w.by()
        const first = w.rows.find((r) => r.moved)!
        expect(first).toBeDefined()
        expect(first.hand).toBeGreaterThan(0.95)
        expect(first.far).toBeLessThan(0.4)
        expect(first.arm).toBeLessThan(ARM.most + 0.001)
        expect(first.gone).toBeLessThan(0.03)
        beforeAgain()
      }
    })
    and('往後退著拉，門板掃不到他；門開了走進去，一次不到四秒', () => {
      for (const { walk } of WALKS) {
        const w = walk(); w.by()
        // (never nearer him than half of him across)
        expect(Math.min(...w.rows.filter((r) => r.far > 0.12).map((r) => r.off))).toBeGreaterThan(0.2)
        const inside = w.rows.find((r) => r.far < -0.45)
        expect(inside).toBeDefined()
        expect(inside!.t).toBeLessThan(4)
        expect(w.rows.find((r) => r.far < 0.17)!.k).toBeGreaterThan(GATE_SWING.open - 0.05)
        beforeAgain()
      }
    })
    and('不會一格跳一大步', () => {
      for (const { h, walk } of WALKS) {
        const w = walk(); w.by()
        for (let i = 1; i < w.rows.length; i++) expect(Math.abs(w.rows[i].short - w.rows[i - 1].short)).toBeLessThan(4 * h)
        beforeAgain()
      }
    })
  })
  scenario('從旁邊斜斜走過來、還側著身：先轉正、站到門前正中間，才伸手拉', ({ given, then, and }) => {
    given('偏左偏右、側著身走到門前的人，自己走的或玩家帶的', (w) => {
      const all: World[] = []
      for (const [h, keys] of EACH) for (const aside of [-0.32, 0.32]) for (const turn of [-1.4, 0, 1.4]) { const x = walksIn(h, keys, aside, turn); x.by(); all.push(x); beforeAgain() }
      w.all = all
    })
    then('門開始動的時候，人在門口正中間、面對著門，手已經抓在門板上緣', (w) => {
      for (const { rows } of w.all as World[]) { const f = rows.find((r) => r.moved)!; expect(f).toBeDefined(); expect(Math.abs(f.aside)).toBeLessThan(0.05); expect(Math.abs(f.turn)).toBeLessThan(0.6); expect(f.hand).toBeGreaterThan(0.95) }
    })
    and('拉的時候手一直在門上，手臂不拉長', (w) => { for (const { rows } of w.all as World[]) for (const r of rows) if (r.drawn) { expect(r.arm).toBeLessThan(ARM.most + 0.001); expect(r.gone).toBeLessThan(0.03) } })
    and('門板掃不到他，走進去也不會跳一大步，五秒以內', (w) => {
      for (const { rows } of w.all as World[]) {
        expect(Math.min(...rows.filter((r) => r.far > 0.17 && r.k < 0.95).map((r) => r.off))).toBeGreaterThan(0.17)
        const h = rows[1].t
        for (let i = 1; i < rows.length; i++) expect(Math.hypot(rows[i].short - rows[i - 1].short, rows[i].aside - rows[i - 1].aside)).toBeLessThan(4 * h)
        expect(rows.find((r) => r.far < -0.45)!.t).toBeLessThan(5)
      }
    })
  })
  scenario('每格長短不一（快轉、畫面忙的時候）：手一碰上門就站著把它拉開，不會走回路上、下一格再被拉到門前', ({ given, when, then, and }) => {
    // (item 2046: as the servers' walk asks it (GuestBar3D's gateHold): this frame's step counted in first, and taken back if they're to stand)
    const FRAMES = [0.1, 0.1, 0.066, 0.067, 0.067, 0.034, 0.1]
    type Seen = { h: number; short: number; hold: boolean; theirs: boolean; k: number }
    given('外場端完菜走回來，一格 0.03 秒、一格 0.1 秒，從哪一格走到門前都可能', (w) => { w.starts = FRAMES.flatMap((_, n) => [1.6, 1.53, 1.46].map((from) => [n, from] as const)) })
    when('他們一路走進門裡', (w) => {
      w.walks = (w.starts as (readonly [number, number])[]).map(([n0, from]) => {
        GATE_SHOVE.hung[1] = PUT
        const who = new THREE.Group(), leaf = leafOf(), off = { x: 0, z: 0 }, p = { x: 0, z: -from }, rows: Seen[] = []
        let to = from
        for (let n = n0; to > -1 && n < 400; n++) {
          const h = FRAMES[n % FRAMES.length], next = to - 2.6 * h
          clock += h * 1000
          const at = atGate(1, who, next, -1, h, byLine(p, facesGate(LINE), LINE, 1))
          if (!at.hold) to = next + 2.6 * h * at.ease
          p.x = 0; p.z = -to
          if (at.hold) standsAt(off, p, LINE, 1, at); else backOnWay(off, p, 1, h)
          leaf.step(h, toLeaf(-p.z, -1, PUT), p.x)
          rows.push({ h, short: -p.z, hold: at.hold, theirs: GATE_SHOVE.draws[1].who === who, k: leaf.g.ang / FULL })
        }
        beforeAgain()
        return rows
      })
    })
    then('開始拉門以後，一直站在門前，到門開了才走', (w) => {
      for (const rows of w.walks as Seen[][]) {
        const first = rows.findIndex((r) => r.theirs)
        expect(first).toBeGreaterThan(-1)
        const went = rows.findIndex((r, i) => i > first && !r.hold)
        expect(rows[went].k).toBeGreaterThan(GATE_SWING.open - 0.05)
      }
    })
    and('沒有一格走得比快步還遠', (w) => { for (const rows of w.walks as Seen[][]) for (let i = 1; i < rows.length; i++) expect(Math.abs(rows[i].short - rows[i - 1].short)).toBeLessThan(4.2 * rows[i].h + 1e-6) })
    and('都走得進去', (w) => { for (const rows of w.walks as Seen[][]) expect(rows.at(-1)!.short).toBeLessThan(-0.9) })
  })
  scenario('快轉、幀數低時一步跨很遠：手跟著人走，不會留在他身後', ({ given, when, then }) => {
    const room = new THREE.Group(), man = new THREE.Group(), hand = new THREE.Group(), ahead = new THREE.Vector3()
    const pin: Pin = { side: 1, at: new THREE.Vector3(), k: 1, palm: null, now: () => { pin.at.copy(man.position).add(ahead) } }
    given('一個人手扶著門板，手在他身前三十公分', () => { man.add(hand); room.add(man); ahead.set(0.1, 0.5, 0.3); pinHand(hand, pin) })
    when('門算完以後，他在同一格又往前跨了半公尺', () => { man.position.z += 0.5; room.updateMatrixWorld(true); pinHand(hand, pin); room.updateMatrixWorld(true) })
    then('手還是在他身前三十公分，手臂沒有變長', () => { expect(hand.position.distanceTo(ahead)).toBeLessThan(1e-6) })
  })
})
/** the shop as it was, for the next one through */
function beforeAgain() {
  clock += 1e5
  Object.assign(GATE_SHOVE.comes[1], { who: null, at: -1e9 }); Object.assign(GATE_SHOVE.draws[1], { who: null, at: -1e9 }); GATE_PULL.call[1] = -1e9; GATE_PULL.out[1] = 0; GATE_SHOVE.k[1] = 0
}
