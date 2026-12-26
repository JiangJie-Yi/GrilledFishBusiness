import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BESIDE, closeOn, feelBeside, gateHandAt, gateHands, gateLane, slideLane, stepGateHands, swingLeft, waddleLeft, type GateHands, type GateLane, type HandWay } from '@/game/staff/gateHands'
import { besideWay, evenly } from '@/game/staff/roomyWay'

// (item 1452: the owner's hands went through the bar's gates, the dish cupboard and the sacks by them each time he went out of the kitchen or in)
// A doorway at (0, 0), out to the room along +z, its leaf's hinge on the -x side, so facing out his right hand's on the side away from it: the two
// gates' own measures (the world's) and what stands by them (tests/e2e/_beside1452.mjs outside git). His figure's measure is 1.747 of the world's.
const SIZE = 1.747
/** a mitten's half width, with its outline; his mittens' middles as they hang; how far his walk swings them */
const MITT = 0.069, HANG = { r: 0.3074, l: -0.3035, z: 0.0538 }, SWING = 0.08
/** walked at about this pace, the world's metres a second; run home at this */
const WALK = 1.3, RUN = 2.8
type Box = { name: string; x0: number; x1: number; z0: number; z1: number }
type Gate = { half: number; leaf: number; long: number; by: Box[] }
/** by the sink: the dish cupboard on one side, the crate and the sacks on the other, the gate's post; by the till: the till counter's end, the
 * warmer all along the aisle to it */
const SINK: Gate = { half: 0.551, leaf: -0.18, long: 1.1, by: [
  { name: '碗盤櫃', z0: -1.63, z1: -0.41, x0: 0.461, x1: 1.2 }, { name: '菜籃', z0: -1.22, z1: -0.8, x0: -1.2, x1: -0.47 },
  { name: '菜袋', z0: -0.92, z1: -0.33, x0: -1.2, x1: -0.52 }, { name: '門柱', z0: -0.16, z1: 0.44, x0: -0.66, x1: -0.55 }] }
const TILL: Gate = { half: 0.471, leaf: -0.2, long: 0.94, by: [
  { name: '料理台', z0: -4.9, z1: -0.33, x0: -1.4, x1: -0.5 }, { name: '收銀櫃', z0: -1.1, z1: 0.64, x0: 0.534, x1: 1.4 },
  { name: '門柱', z0: -0.16, z1: 0.44, x0: -0.58, x1: -0.47 }] }
/** what the crew's routes know of (not the gate's own post, nor the till's counter), and the room they're kept off each */
const KNOWN = new Set(['碗盤櫃', '菜籃', '菜袋', '料理台']), ROOM = 0.26
const laneOf = (g: Gate): GateLane => {
  const lane = gateLane(0, 0, 0, 1, 1, 0, g.leaf, g.long)
  feelBeside(lane, (x, z) => g.by.some((b) => KNOWN.has(b.name) && x > b.x0 - ROOM && x < b.x1 + ROOM && z > b.z0 - ROOM && z < b.z1 + ROOM), ROOM)
  return lane
}
/** from well inside the kitchen to well out in the aisle */
const IN = -7, OUT = 3.5

type Spot = { x: number; y: number; z: number }
/** him on the floor, turned so far (0 facing out, to his right hand's side over 0); how far in each hand is, how far round the two, each from where it hangs */
type Frame = { x: number; z: number; a: number; r: number; l: number; over: number; right: Spot; left: Spot }
const frameOf = (h: GateHands, x: number, z: number, a: number): Frame => {
  const at = (right: boolean) => ({ ...gateHandAt(h, right, { x: 0, y: 0, z: 0 }) })
  return { x, z, a, r: h.r, l: h.l, over: h.over, right: at(true), left: at(false) }
}
const step = (h: GateHands, lane: GateLane, x: number, z: number, a: number, free: boolean, dt: number) => {
  stepGateHands(h, [lane], x, z, Math.cos(a), -Math.sin(a), free, dt)
  return frameOf(h, x, z, a)
}
/** him walked straight along the doorway's line, out (from less to more) or in, so far off it: each frame of it */
function walk(lane: GateLane, from: number, to: number, o: { pace?: number; off?: number; free?: (z: number) => boolean; stop?: number } = {}) {
  const h = gateHands(), dir = Math.sign(to - from), dt = 1 / 60, out: Frame[] = []
  for (let t = 0, z = from; (to - z) * dir > 0; t += dt) {
    if (o.stop === undefined || t < o.stop || t > o.stop + 5) z += dir * (o.pace ?? WALK) * dt
    out.push(step(h, lane, o.off ?? 0, z, dir > 0 ? 0 : Math.PI, o.free?.(z) ?? true, dt))
  }
  return out
}
/** him walked from place to place (x, z), turning to each next one as he does in the shop, quickly at first, then less */
function walkBy(lane: GateLane, way: readonly (readonly [number, number])[]) {
  const h = gateHands(), dt = 1 / 60, pace = WALK * dt, out: Frame[] = []
  let [x, z] = way[0], a = Math.atan2(way[1][0] - x, way[1][1] - z)
  for (const [tx, tz] of way.slice(1)) while (Math.hypot(tx - x, tz - z) > pace) {
    const to = Math.atan2(tx - x, tz - z), turn = Math.atan2(Math.sin(to - a), Math.cos(to - a))
    x += Math.sin(to) * pace; z += Math.cos(to) * pace
    // (the short way round: walking back in he faces half a turn round, and his turn to the slant's the other side of it)
    a += turn * Math.min(1, dt * 8)
    out.push(step(h, lane, x, z, a, true, dt))
  }
  return out
}
/** where each mitten is on the floor, his walk's swing as far as it goes either way */
const mitts = (f: Frame) => [true, false].flatMap((right) => [1, -1].map((sw) => {
  const q = right ? f.right : f.left, x = ((right ? HANG.r : HANG.l) + q.x) * SIZE, z = (HANG.z + q.z + sw * SWING * swingLeft(right ? f.r : f.l)) * SIZE
  return { who: right ? '右手' : '左手', x: f.x + Math.cos(f.a) * x + Math.sin(f.a) * z, z: f.z - Math.sin(f.a) * x + Math.cos(f.a) * z }
}))
/** neither hand in any of these, all the way */
const clear = (walked: Frame[], by: Box[]) => {
  for (const f of walked) for (const p of mitts(f)) for (const b of by) {
    const d = Math.hypot(Math.max(b.x0 - p.x, 0, p.x - b.x1), Math.max(b.z0 - p.z, 0, p.z - b.z1))
    expect(d, `走到 ${f.z.toFixed(2)}，${p.who}碰到${b.name}`).toBeGreaterThan(MITT * SIZE)
  }
}
/** the open leaf, swung out to the room (1) or in to the kitchen (-1): its face toward him, a little thick */
const leafAt = (g: Gate, way: number) => Array.from({ length: 20 }, (_, i) => {
  const d = ((i + 1) / 20) * g.long
  return { z: g.leaf + way * Math.sin(1.4) * d, x: -g.half + Math.cos(1.4) * d + 0.079 }
})

feature('老闆走過吧台的閘門，把手收到身前，過了再放下（第 1452 項）', () => {
  for (const [name, g] of [['水槽旁的閘門', SINK], ['櫃檯尾的閘門', TILL]] as const) for (const [way, from, to] of [['走出廚房', IN, OUT], ['走回廚房', OUT, IN]] as const) {
    scenario(`${name}，${way}：手不碰到旁邊的東西，也不碰到打開的門扇`, ({ given, when, then, and }) => {
      given('門邊的擺設照店裡量到的位置', (w) => { w.lane = laneOf(g) })
      when('他照走路的速度走過去', (w) => { w.walked = walk(w.lane as GateLane, from, to) })
      then('兩手一路都不在任何一件擺設裡', (w) => clear(w.walked as Frame[], g.by))
      and('經過打開的門扇時，手與門扇之間還有空隙', (w) => {
        const leaf = leafAt(g, Math.sign(to - from))
        for (const f of w.walked as Frame[]) for (const p of mitts(f)) for (const q of leaf) expect(Math.hypot(p.x - q.x, p.z - q.z), `走到 ${f.z.toFixed(2)} 的${p.who}`).toBeGreaterThan(MITT * SIZE + 0.04)
      })
      and('走到門口時兩手都收在身前', (w) => { for (const f of (w.walked as Frame[]).filter((q) => Math.abs(q.z - g.leaf) < 0.5)) expect([f.r, f.l]).toEqual([1, 1]) })
      and('過了以後兩手都放回身側', (w) => { const f = (w.walked as Frame[]).at(-1)!; expect([f.r, f.l]).toEqual([0, 0]) })
    })
  }

  scenario('斜著走來、轉進走道時，手往要轉去的那一側讓，不碰到碗盤櫃', ({ given, when, then, and }) => {
    // (his way from the fire to the gate by the sink: at about 65 degrees to its line, the cupboard's drawers straight before him as he turns)
    given('水槽旁的閘門', (w) => { w.lane = laneOf(SINK) })
    when('他從爐前斜著走來，轉身走出去', (w) => { w.walked = walkBy(w.lane as GateLane, [[-3.05, -2.9], [-0.14, -1.55], [-0.01, -1.2], [0, OUT]]) })
    // (over the crate: it's lower than they hang)
    then('兩手都不碰到碗盤櫃與菜袋', (w) => clear(w.walked as Frame[], SINK.by.filter((b) => b.name !== '菜籃')))
    and('轉身前兩手偏在要轉去的左邊，到了門口偏向離開門扇的右邊', (w) => {
      const at = (z: number) => (w.walked as Frame[]).find((f) => f.z > z)!.over
      expect(at(-1.6)).toBeLessThan(-0.35)
      expect(at(-0.2)).toBeGreaterThan(0.15)
    })
    and('收進來以後一路收著，過了門才放下', (w) => {
      const r = (w.walked as Frame[]).map((f) => f.r), first = r.indexOf(1), last = r.lastIndexOf(1)
      expect(Math.min(...r.slice(first, last + 1))).toBe(1)
      expect((w.walked as Frame[])[last].z).toBeGreaterThan(SINK.leaf + SINK.long)
    })
  })

  scenario('門邊只有一側有東西，只收那一側的手', ({ given, when, then, and }) => {
    given('廚房那頭只有一側是碗盤櫃', (w) => { w.lane = laneOf({ ...SINK, by: [{ name: '碗盤櫃', z0: -4.2, z1: -2.6, x0: 0.461, x1: 1.2 }] }) })
    when('他從旁邊走過，往閘門去', (w) => { w.walked = walk(w.lane as GateLane, IN, -2.5) })
    then('靠櫃子的手收了進來', (w) => { expect(Math.max(...(w.walked as Frame[]).map((f) => f.r))).toBe(1) })
    and('另一隻手照樣擺動', (w) => { for (const f of w.walked as Frame[]) expect(f.l).toBe(0) })
  })

  scenario('收手與放下都順順的，不閃', ({ given, when, then, and }) => {
    given('一排隔一小段就空一格的東西', (w) => {
      const lane = gateLane(0, 0, 0, 1, 1, 0, SINK.leaf, SINK.long)
      feelBeside(lane, (x, z) => x > 0 && z < -2 && z > -4.5 && -z % 0.3 > 0.12)
      w.lane = lane
    })
    when('他慢慢走過去', (w) => { w.walked = walk(w.lane as GateLane, IN, OUT, { pace: 0.7 }) })
    then('手從第一件收進來，到最後一件過了才放下，中間不放', (w) => {
      expect(Math.min(...(w.walked as Frame[]).filter((f) => f.z > -4.3 && f.z < -2).map((f) => f.r))).toBe(1)
    })
    and('每一格手移動的距離都很小', (w) => {
      const ws = w.walked as Frame[]
      ws.forEach((f, i) => { if (i) for (const side of ['right', 'left'] as const) { const a = ws[i - 1][side], b = f[side]; expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), `走到 ${f.z.toFixed(2)}`).toBeLessThan(0.035) } })
    })
  })

  scenario('在門口停下來，手一直收著', ({ given, when, then }) => {
    given('水槽旁的閘門', (w) => { w.lane = laneOf(SINK) })
    when('他走到門中間站了五秒再走', (w) => { w.walked = walk(w.lane as GateLane, -3, 3, { stop: 3 / WALK }) })
    then('站著的時候兩手都沒有放下', (w) => { for (const f of (w.walked as Frame[]).filter((q) => Math.abs(q.z) < 0.05)) expect([f.r, f.l]).toEqual([1, 1]) })
  })

  scenario('手上拿著東西，照原本的姿勢', ({ given, when, then, and }) => {
    given('櫃檯尾的閘門', (w) => { w.lane = laneOf(TILL) })
    when('他端著東西走過去', (w) => { w.full = walk(w.lane as GateLane, IN, OUT, { free: () => false }) })
    then('兩手都不收', (w) => { for (const f of w.full as Frame[]) expect([f.r, f.l]).toEqual([0, 0]) })
    and('走到一半才空出手來，就從那裡開始收', (w) => {
      const f = walk(w.lane as GateLane, IN, OUT, { free: (z) => z > -0.9 })
      expect(Math.max(...f.filter((q) => q.z <= -0.9).map((q) => q.r + q.l))).toBe(0)
      expect(Math.max(...f.map((q) => Math.min(q.r, q.l)))).toBe(1)
    })
  })

  scenario('面向櫃子站著，不往櫃子裡收', ({ given, when, then }) => {
    given('旁邊是碗盤櫃', (w) => { w.lane = laneOf(SINK); w.h = gateHands() })
    when('他在櫃子前轉身面向它', (w) => { for (let i = 0; i < 120; i++) step(w.h as GateHands, w.lane as GateLane, 0, -1.4 - i * 1e-4, Math.PI / 2, true, 1 / 60) })
    then('手留在身側', (w) => { const h = w.h as GateHands; expect([h.r, h.l]).toEqual([0, 0]) })
  })

  scenario('用跑的也來得及', ({ given, when, then }) => {
    given('兩個閘門', (w) => { w.gates = [SINK, TILL] })
    when('他跑出去、跑回來', (w) => { w.runs = (w.gates as Gate[]).flatMap((g) => [[IN, OUT], [OUT, IN]].map(([from, to]) => ({ g, f: walk(laneOf(g), from, to, { pace: RUN }) }))) })
    then('兩手一樣不碰到旁邊的東西', (w) => { for (const { g, f } of w.runs as { g: Gate; f: Frame[] }[]) clear(f, g.by) })
  })

  scenario('沒走在閘門的線上，手照常擺動', ({ given, when, then, and }) => {
    given('櫃檯尾的閘門', (w) => { w.lane = laneOf(TILL) })
    when('他在離那條線一公尺的地方走', (w) => { w.walked = walk(w.lane as GateLane, IN, OUT, { off: 1 }) })
    then('兩手都不收', (w) => { for (const f of w.walked as Frame[]) expect([f.r, f.l]).toEqual([0, 0]) })
    and('被放到門口（一格跳過去）也不算走過去，從放下的地方才開始收', (w) => {
      const h = gateHands(), lane = w.lane as GateLane
      step(h, lane, 9, 9, 0, true, 1 / 60)
      step(h, lane, 0, 0, 0, true, 1 / 60)
      expect(h.vz).toBe(0)
      expect(h.r).toBeLessThan(0.1)
    })
  })

  scenario('手繞過肚子的側面，不穿過肚子', ({ given, then, and }) => {
    // (his belly at the height they're held, his figure's own measure; a mitten's half width across him and half depth before him)
    const BELLY = 0.248, WIDE = 0.064, DEEP = 0.047
    const way = (over: number) => Array.from({ length: 101 }, (_, i) => frameOf({ ...gateHands(), r: i / 100, l: i / 100, over }, 0, 0, 0))
    /** how near his middle a mitten comes */
    const near = (q: Spot, x: number) => { const a = Math.atan2(x + q.x, HANG.z + q.z); return Math.hypot(x + q.x, HANG.z + q.z) - Math.hypot(WIDE * Math.sin(a), DEEP * Math.cos(a)) }
    given('兩手偏左、在正前方、偏右', (w) => { w.overs = [-0.65, -0.5, -0.25, -0.1, 0, 0.1, 0.25, 0.5, 0.65] })
    then('收好時手貼在肚子外面', (w) => {
      for (const over of w.overs as number[]) { const f = way(over).at(-1)!; for (const d of [near(f.right, HANG.r), near(f.left, HANG.l)]) { expect(d).toBeGreaterThan(BELLY + 0.005); expect(d).toBeLessThan(BELLY + 0.015) } }
    })
    and('一路上都不比垂在身側時更進去', (w) => {
      for (const over of w.overs as number[]) for (const f of way(over)) {
        expect(near(f.right, HANG.r)).toBeGreaterThan(near(way(over)[0].right, HANG.r) - 0.001)
        expect(near(f.left, HANG.l)).toBeGreaterThan(near(way(over)[0].left, HANG.l) - 0.001)
      }
    })
    and('收好時兩手並排，不疊在一起', (w) => {
      for (const over of w.overs as number[]) {
        const f = way(over).at(-1)!, dx = HANG.r + f.right.x - HANG.l - f.left.x, dz = f.right.z - f.left.z, a = Math.atan2(dz, dx)
        expect(Math.hypot(dx, dz)).toBeGreaterThan(Math.hypot(MITT * Math.cos(a), DEEP * Math.sin(a)) + Math.hypot(0.0636 * Math.cos(a), DEEP * Math.sin(a)) + 0.002)
      }
    })
  })

  scenario('門邊的東西照走道往廚房裡一路記著', ({ then }) => {
    then('料理台靠門軸那一側從頭到尾都記到，另一側沒有', () => {
      const lane = laneOf(TILL), at = (z: number, side: number) => lane.beside[side][Math.round(-z / BESIDE.step)]
      for (let z = -4.8; z < -0.4; z += 0.1) expect([at(z, 0), at(z, 1)], `離門 ${(-z).toFixed(1)}`).toEqual([1, 0])
    })
  })
})

// (item 1458) his own way across the kitchen: from his place, facing the fire (-z before him), out backwards from its notch and round into the aisle
// behind his table, along it (+x), then up by the warmer, 0.73 off it, to the gate
const NOTCH: Box[] = [{ name: '爐台這頭', x0: 0.66, x1: 2.57, z0: -2, z1: 0 }, { name: '爐台那頭', x0: -2.5, x1: -0.66, z0: -2, z1: 0 }, { name: '備餐檯', x0: 0.47, x1: 2.5, z0: 1.07, z1: 1.8 },
  { name: '保溫座', x0: 3.85, x1: 4.85, z0: -4, z1: 0.2 }]
const OWN: [number, number][] = [[0, -0.35], [0, 0], [0.04, 0.25], [0.14, 0.4], [0.26, 0.49], [0.45, 0.53], [4.6, 0.53], [5.05, 0.5], [5.3, 0.4], [5.45, 0.25], [5.53, 0.05], [5.58, -0.3], [5.58, -4]]
const wayOf = (way: [number, number][]): HandWay => {
  const at = evenly(way, BESIDE.step)
  return { x: Float32Array.from(at, (p) => p[0]), z: Float32Array.from(at, (p) => p[1]), by: besideWay(at, NOTCH, 1, BESIDE.reach, 0.5) }
}
type OwnFrame = Frame & { waddle: number; close: number }
/** him walked along a way of his, turned from `a` to each next stretch of it as quickly as he turns in the shop (rad a second) */
function walkOwn(own: HandWay | null, way: [number, number][], a: number, free = true, before = false) {
  const h = gateHands(), dt = 1 / 60, out: OwnFrame[] = []
  let [x, z] = way[0]
  for (const [tx, tz] of way.slice(1)) while (Math.hypot(tx - x, tz - z) > 1.5 * dt) {
    const to = Math.atan2(tx - x, tz - z), d = Math.atan2(Math.sin(to - a), Math.cos(to - a))
    x += Math.sin(to) * 1.5 * dt; z += Math.cos(to) * 1.5 * dt
    a += Math.sign(d) * Math.min(6 * dt, Math.abs(d) * Math.min(1, 8 * dt))
    stepGateHands(h, [], x, z, Math.cos(a), -Math.sin(a), free, dt, own, before)
    out.push({ ...frameOf(h, x, z, a), waddle: waddleLeft(h), close: closeOn(h, true) })
  }
  return out
}
const clearOf = (walked: Frame[], by: Box[]) => {
  for (const f of walked) for (const p of mitts(f)) for (const b of by) {
    const d = Math.hypot(Math.max(b.x0 - p.x, 0, p.x - b.x1), Math.max(b.z0 - p.z, 0, p.z - b.z1))
    expect(d, `走到 ${f.x.toFixed(2)}、${f.z.toFixed(2)}，${p.who}碰到${b.name}`).toBeGreaterThan(MITT * SIZE - 0.02)
  }
}

feature('老闆走自己的路過廚房，手照路旁的東西收放（第 1458 項）', () => {
  scenario('從火爐前退出來、轉進走道，手一路不碰到兩旁', ({ given, when, then, and }) => {
    given('他面向火爐站著，路從爐台的凹處出來，轉進走道', (w) => { w.own = wayOf(OWN) })
    when('他起步走過去', (w) => { w.walked = walkOwn(w.own as HandWay, OWN, Math.PI) })
    then('出了凹處以後，兩手都不碰到爐台、備餐檯與保溫座', (w) => clearOf((w.walked as Frame[]).filter((f) => f.z > 0.1 || f.x > 1), NOTCH))
    and('轉進走道前兩手已經收好', (w) => { const f = (w.walked as Frame[]).find((q) => q.z > 0.4)!; expect([f.r, f.l]).toEqual([1, 1]) })
    and('走道裡一路收著', (w) => { for (const f of (w.walked as Frame[]).filter((q) => q.x > 0.6 && q.x < 2.4)) expect([f.r, f.l]).toEqual([1, 1]) })
    and('沿著保溫座走時離它夠遠，手放下來擺動', (w) => { for (const f of (w.walked as Frame[]).filter((q) => q.x > 5.5 && q.z < -1.5)) expect([f.r, f.l]).toEqual([0, 0]) })
  })

  scenario('還背對著路時，手先收在正前方，轉過來才往要轉去的那側讓', ({ given, when, then, and }) => {
    given('他面向火爐站著', (w) => { w.own = wayOf(OWN) })
    when('他起步走過去', (w) => { w.walked = walkOwn(w.own as HandWay, OWN, Math.PI) })
    then('剛開始轉身時兩手在正前方', (w) => { for (const f of (w.walked as Frame[]).slice(0, 8)) expect(Math.abs(f.over)).toBeLessThan(0.1) })
    and('走到走道轉角時兩手偏向要轉去的左邊', (w) => {
      // (facing out from the fire, the way on along the aisle is to his left hand's side)
      const f = (w.walked as Frame[]).find((q) => q.z > 0.42)!
      expect(Math.abs(f.over)).toBeGreaterThan(0.3)
      expect(Math.sign(f.over)).toBe(Math.sign(Math.cos(f.a) * (1 - f.x) - Math.sin(f.a) * (0.53 - f.z)))
    })
  })

  scenario('在爐前兩手本來就在身前，出發時直接收著，不先放下', ({ given, when, then, and }) => {
    given('他面向火爐站著，兩手在爐火上', (w) => { w.own = wayOf(OWN) })
    when('他起步走過去', (w) => { w.walked = walkOwn(w.own as HandWay, OWN, Math.PI, true, true) })
    then('從第一步起兩手就在身前，一路到走道都不放下', (w) => { for (const f of (w.walked as Frame[]).filter((q) => q.x < 2.4)) expect([f.r, f.l]).toEqual([1, 1]) })
    and('手從爐火上緩過來，不是一格就到，四分之一秒內貼緊', (w) => {
      const close = (w.walked as OwnFrame[]).map((f) => f.close)
      expect(close[0]).toBeLessThan(0.1)
      close.slice(1, 12).forEach((c, i) => expect(c - close[i]).toBeLessThan(0.1))
      expect(close[15]).toBe(1)
    })
    and('走在路上兩手才到身前的，照常慢慢收', (w) => {
      const h = gateHands()
      w.r = [0, 1, 2, 3].map((i) => { stepGateHands(h, [], 0.6 + i * 0.025, 0.53, 0, -1, true, 1 / 60, w.own as HandWay, i > 1); return h.r })
      expect(Math.max(...(w.r as number[]))).toBeLessThan(0.3)
    })
  })

  scenario('回程照同一條路，左右對調', ({ given, when, then, and }) => {
    given('只有走道的一側有東西', (w) => { w.way = [[0, 0.53], [5, 0.53]]; w.own = { ...wayOf(w.way as [number, number][]), by: new Uint8Array(Math.round(5 / BESIDE.step) + 1).fill(1, 30, 60) } })
    when('他走過去，再走回來', (w) => { const way = w.way as [number, number][]; w.out = walkOwn(w.own as HandWay, way, Math.PI / 2); w.back = walkOwn(w.own as HandWay, [...way].reverse(), -Math.PI / 2) })
    then('去的時候只收右手', (w) => { const f = w.out as Frame[]; expect([Math.max(...f.map((q) => q.r)), Math.max(...f.map((q) => q.l))]).toEqual([1, 0]) })
    and('回來的時候只收左手', (w) => { const f = w.back as Frame[]; expect([Math.max(...f.map((q) => q.r)), Math.max(...f.map((q) => q.l))]).toEqual([0, 1]) })
  })

  scenario('比他窄的地方，走路的搖擺收小，過了再恢復', ({ given, when, then, and }) => {
    given('走道中間有一段只剩他身體的寬度', (w) => { w.way = [[0, 0.53], [6, 0.53]]; w.own = { ...wayOf(w.way as [number, number][]), by: new Uint8Array(101).fill(8 | 3, 45, 60) } })
    when('他空手走過去，又端著盤子走一次', (w) => { w.walked = [true, false].map((free) => walkOwn(w.own as HandWay, w.way as [number, number][], Math.PI / 2, free)) })
    then('在那一段裡搖擺不到平常的一半', (w) => { for (const walked of w.walked as OwnFrame[][]) for (const f of walked.filter((q) => q.x > 2.8 && q.x < 3.5)) expect(f.waddle).toBeLessThan(0.5) })
    and('前後都照常', (w) => { for (const walked of w.walked as OwnFrame[][]) { expect(walked[0].waddle).toBe(1); expect(walked.at(-1)!.waddle).toBe(1) } })
    and('收與放都慢慢來，一格不超過十分之一', (w) => { for (const walked of w.walked as OwnFrame[][]) walked.forEach((f, i) => { if (i) expect(Math.abs(f.waddle - walked[i - 1].waddle)).toBeLessThan(0.1) }) })
  })

  scenario('不在自己的路上，手照常擺動', ({ given, when, then }) => {
    given('他自己的路在走道裡', (w) => { w.own = wayOf(OWN) })
    when('他在離那條路半公尺外走', (w) => { w.walked = walkOwn(w.own as HandWay, [[1, 1.2], [4, 1.2]], Math.PI / 2) })
    then('兩手都不收，搖擺也照常', (w) => { for (const f of w.walked as OwnFrame[]) expect([f.r, f.l, f.waddle]).toEqual([0, 0, 1]) })
  })
})

feature('老闆讓到路旁時兩手收到肚子前（第 1476 項）', () => {
  // (stood aside, his right hand's side +x, for so many seconds; `free` his hands empty, `squeeze` stepped aside)
  const stand = (h: GateHands, s: number, free: boolean, squeeze: boolean) => { for (let i = 0; i < s * 60; i++) stepGateHands(h, [], 0, 0, 1, 0, free, 1 / 60, null, false, squeeze) }
  scenario('空手讓到旁邊，旁邊沒有東西也把兩手收進來，很快收好', ({ when, then }) => {
    const h = gateHands()
    let early = [0, 0]
    when('他讓到路旁站著讓人過', () => { stand(h, 0.3, true, true); early = [h.r, h.l]; stand(h, 0.7, true, true) })
    then('三分之一秒內就收好，一直收著', () => { expect(early).toEqual([1, 1]); expect([h.r, h.l]).toEqual([1, 1]) })
  })
  scenario('端著貓盤讓到旁邊，手照盤子拿著，不收', ({ when, then }) => {
    const h = gateHands()
    when('他端著盤子讓到路旁', () => { stand(h, 1, false, true) })
    then('兩手不動', () => { expect([h.r, h.l]).toEqual([0, 0]) })
  })
  scenario('回到路上以後兩手放下', ({ when, then }) => {
    const h = gateHands()
    when('他讓完回到路上，站了一秒', () => { stand(h, 1, true, true); stand(h, 1, true, false) })
    then('兩手都放下了', () => { expect([h.r, h.l]).toEqual([0, 0]) })
  })
})

feature('老闆用按鍵走過窄的地方，兩手收到肚子前，走路不左右搖（第 1950 項）', () => {
  const walk = (h: GateHands, s: number, narrow: boolean) => { for (let i = 0; i < s * 60; i++) stepGateHands(h, [], 0, h.z === h.z ? h.z + 0.03 : 0, 1, 0, true, 1 / 60, null, false, narrow, narrow) }
  scenario('走進兩件擺設中間', ({ when, then, and }) => {
    const h = gateHands()
    when('兩邊的東西都在他手邊，走了一秒', () => { walk(h, 1, true) })
    then('兩手收好，搖晃剩不到三分之一', () => { expect([h.r, h.l]).toEqual([1, 1]); expect(waddleLeft(h)).toBeLessThan(0.34) })
    and('走出來一秒後，手放下，照平常一樣搖', () => { walk(h, 1, false); expect([h.r, h.l]).toEqual([0, 0]); expect(waddleLeft(h)).toBe(1) })
  })
})

feature('老闆穿過玄關的拉門，把手收到身前，過了再放下（第 1500 項）', () => {
  // (the way in's sliding door as the shop has it: guestbar's genkanDoor.glb in the way in's own frame (bar's doorAt, the bar's units, half the
  // world's): its open way 0.56 across, from the south leaves slid aside (-0.131) to the frame's north post (0.429, to 0.498); the frame 0.338 to
  // 0.43 out, the leaves' line 0.407 (DOOR_LANE.line). A lane through its open way's middle on that line, out to the street along +z, the world's.
  // He comes along the aisle at the doorway's own place (0.149 off the open way's middle), slants over to it and goes straight out and down its
  // steps (bossBed's BOSS_BED.cat; staff/ownerHands has the lane in the shop))
  const DOOR = slideLane(0, 0, 0, 1, 1, 0, 0.14)
  const BY: Box[] = [{ name: '門框北柱', x0: 0.56, x1: 0.7, z0: -0.138, z1: 0.046 }, { name: '收在南邊的門扇與門框', x0: -1.72, x1: -0.56, z0: -0.138, z1: 0.046 }]
  const OUT = [[-0.298, -3], [-0.298, -0.814], [0, -0.214], [0, 1.086], [0, 2.4]] as const
  for (const [way, pts] of [['走出店外', OUT], ['走回店裡', [...OUT].reverse()]] as const) {
    scenario(`${way}：手不碰到門框，也不碰到收在一邊的門扇`, ({ given, when, then, and }) => {
      given('玄關拉門照店裡的尺寸，開著', (w) => { w.lane = DOOR })
      when('他照走路的速度從走道斜過去、穿過拉門、走下石階（或反過來走回來）', (w) => { w.walked = walkBy(w.lane as GateLane, pts) })
      then('兩手一路都不在門框或門扇裡', (w) => clear(w.walked as Frame[], BY))
      and('走到門的線上時兩手都收在身前', (w) => { for (const f of (w.walked as Frame[]).filter((q) => Math.abs(q.z) < 0.25)) expect([f.r, f.l]).toEqual([1, 1]) })
      and('過了以後兩手都放回身側', (w) => { const f = (w.walked as Frame[]).at(-1)!; expect([f.r, f.l]).toEqual([0, 0]) })
    })
  }
  scenario('斜著走向門口時，兩手往門的開口中間讓', ({ when, then }) => {
    when('他從走道斜著走向拉門', (w) => { w.walked = walkBy(DOOR, OUT.slice(0, 3)) })
    then('收著手、還在開口的南邊時，兩手偏向他的右手邊（開口的中間）', (w) => {
      const near = (w.walked as Frame[]).filter((f) => f.r === 1 && f.x < -0.1)
      expect(near.length).toBeGreaterThan(0)
      for (const f of near) expect(f.over).toBeGreaterThan(0)
    })
  })
  scenario('在門外的碎石上橫著走過門前，手照常擺動', ({ when, then }) => {
    when('他在石階外順著店面走過去（往石燈籠那邊）', (w) => { w.walked = walkBy(DOOR, [[0.8, 1.45], [-1.6, 1.45]]) })
    then('兩手都不收', (w) => { for (const f of w.walked as Frame[]) expect([f.r, f.l]).toEqual([0, 0]) })
  })
  scenario('門旁邊沒有東西要記：拉門不用摸兩旁', ({ then }) => {
    then('門兩旁的記錄是空的，摸一遍也不會記下什麼', () => {
      feelBeside(DOOR, () => true)
      expect([DOOR.beside[0].length, DOOR.beside[1].length, DOOR.gap, DOOR.leaf]).toEqual([0, 0, 0, 0])
    })
  })
  // (his head, its ears, 0.258 of the bar's units either side of his middle, in an open way 0.28 either side: his rock took it into the frame)
  const through = (lanes: GateLane[], free: boolean, from: number, to: number) => {
    const h = gateHands(), dt = 1 / 60, seen: { z: number; waddle: number }[] = []
    for (let z = from; z < to; z += WALK * dt) { stepGateHands(h, lanes, 0, z, 1, 0, free, dt); seen.push({ z, waddle: waddleLeft(h) }) }
    return seen
  }
  scenario('穿過拉門時左右搖擺收小（頭不擦到門框），過了再恢復', ({ when, then, and }) => {
    when('他照走路的速度直直穿過拉門', (w) => { w.seen = through([DOOR], true, -2, 2.4) })
    then('走到門的線上時，搖擺只剩三成', (w) => {
      const at = (w.seen as { z: number; waddle: number }[]).filter((q) => Math.abs(q.z) < 0.2)
      expect(at.length).toBeGreaterThan(0)
      for (const q of at) expect(q.waddle, `走到 ${q.z.toFixed(2)}`).toBeCloseTo(0.3, 2)
    })
    and('過了門、走遠以後恢復原本的搖擺', (w) => { expect((w.seen as { waddle: number }[]).at(-1)!.waddle).toBe(1) })
  })
  scenario('手上拿著東西穿過拉門，搖擺一樣收小', ({ when, then }) => {
    when('他拿著東西直直穿過拉門', (w) => { w.seen = through([DOOR], false, -2, 0.2) })
    then('走到門的線上時，搖擺只剩三成', (w) => {
      for (const q of (w.seen as { z: number; waddle: number }[]).filter((q) => Math.abs(q.z) < 0.2)) expect(q.waddle).toBeCloseTo(0.3, 2)
    })
  })
  scenario('吧台的閘門不收搖擺（門扇只到腰，頭從上面過）', ({ when, then }) => {
    when('他直直穿過水槽旁的閘門', (w) => { w.seen = through([laneOf(SINK)], true, IN, OUT) })
    then('一路照常搖擺', (w) => { for (const q of w.seen as { waddle: number }[]) expect(q.waddle).toBe(1) })
  })
})
