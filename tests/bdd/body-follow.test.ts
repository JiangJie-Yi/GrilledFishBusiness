// Item 1829: a body going with its hands and its feet (game/staff/bodyFollow).
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { FOLLOW, followFeet, followHands, followsNone, newFollow, STRIDE, type BodyFollow } from '@/game/staff/bodyFollow'

type P = { x: number; y: number; z: number }
const DT = 1 / 60
const soft = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
const mix = (a: P, b: P, k: number): P => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k })
/** (`h`: how long the frame was it's after) */
type Row = { t: number; h: number; hand: P } & Pick<BodyFollow, 'turn' | 'twist' | 'sway' | 'squash' | 'nod' | 'ht'>
const kept = (f: BodyFollow, t: number, h: number, hand: P): Row => ({ t, h, hand, turn: f.turn, twist: f.twist, sway: f.sway, squash: f.squash, nod: f.nod, ht: f.ht })
/** both hands' ways by time, `s` seconds of it: null, their own */
function hands(way: (t: number) => { a: P | null; b: P | null; on?: number }, s: number, { feet = 1, f = newFollow(3), dt = () => DT } = {}): Row[] {
  const out: Row[] = []
  for (let t = 0, i = 0; t < s; i++) { const h = dt(); const w = way(t); followHands(f, w.a, w.b, w.on ?? 1, 1, feet, h); followFeet(f, 0, 0, 0, 1, h); out.push(kept(f, t, h, w.b ?? w.a ?? { x: 0, y: 0, z: 0 })); t += h; if (i > 1e5) break }
  return out
}
/** when a number's first got to half of where it ends */
const half = (l: Row[], v: (r: Row) => number) => { const end = v(l[l.length - 1]); return l.find((r) => v(r) / end >= 0.5)!.t }
const FRONT: P = { x: 0, y: 0.4, z: 0.4 }, SIDE: P = { x: 0.38, y: 0.4, z: 0.28 }
const speeds: readonly (keyof Pick<Row, 'turn' | 'twist' | 'sway' | 'squash' | 'nod' | 'ht'>)[] = ['turn', 'twist', 'sway', 'squash', 'nod', 'ht']

feature('手在哪裡做事，身體就跟到哪裡', () => {
  scenario('手往旁邊伸出去：腰先動，胸口跟上，重心最後移過去', ({ given, when, then, and }) => {
    given('店員面前的一隻手，零點四秒伸到旁邊去拿東西', (w) => { w.way = (t: number) => ({ a: null, b: mix(FRONT, SIDE, soft((t - 0.5) / 0.4)) }) })
    when('看身體怎麼跟', (w) => { w.l = hands(w.way, 2).map((r) => ({ ...r, t: r.t - 0.5 })) })
    then('往手的那一邊轉，腰、胸口、重心一個接一個', ({ l }: { l: Row[] }) => {
      const end = l[l.length - 1]
      expect(end.turn).toBeGreaterThan(0.08); expect(end.twist).toBeGreaterThan(0.22); expect(end.sway).toBeGreaterThan(0.07)
      const [hips, chest, over] = [half(l, (r) => r.turn), half(l, (r) => r.twist), half(l, (r) => r.sway)]
      expect(hips).toBeLessThan(chest); expect(chest).toBeLessThan(over)
      expect(over - hips).toBeGreaterThan(0.04)
    })
    and('腰比手早到，胸口跟手一起到', ({ l }: { l: Row[] }) => {
      const hand = l.find((r) => Math.atan2(r.hand.x, r.hand.z) >= Math.atan2(SIDE.x, SIDE.z) / 2)!.t
      expect(half(l, (r) => r.turn)).toBeLessThan(hand)
      expect(Math.abs(half(l, (r) => r.twist) - hand)).toBeLessThan(0.07)
    })
    and('另一邊也一樣，方向相反', () => {
      const a = hands(() => ({ a: null, b: SIDE }), 1.5).pop()!, b = hands(() => ({ a: { ...SIDE, x: -SIDE.x }, b: null }), 1.5).pop()!
      expect(b.twist).toBeCloseTo(-a.twist, 6); expect(b.sway).toBeCloseTo(-a.sway, 6)
    })
  })

  scenario('放下東西時跟著沉一下，拿起來時跟著挺一下', ({ given, when, then, and }) => {
    const low: P = { ...FRONT, y: 0.15 }
    given('手往下放，停一下，再往上拿', (w) => { w.way = (t: number) => ({ a: null, b: t < 1 ? mix(FRONT, low, soft((t - 0.3) / 0.35)) : mix(low, FRONT, soft((t - 1.2) / 0.35)) }) })
    when('看身體的高低', (w) => { w.l = hands(w.way, 2.6) })
    then('往下的時候壓低，往上的時候拉長', ({ l }: { l: Row[] }) => {
      const down = Math.max(...l.filter((r) => r.t < 1).map((r) => r.squash)), up = Math.min(...l.filter((r) => r.t > 1.2).map((r) => r.squash))
      expect(down).toBeGreaterThan(0.02); expect(down).toBeLessThanOrEqual(FOLLOW.pressMost * 1.2)
      expect(up).toBeLessThan(-0.02)
    })
    and('手停住就回到原來的高度', ({ l }: { l: Row[] }) => { expect(Math.abs(l.find((r) => r.t > 1.1)!.squash)).toBeLessThan(0.004); expect(Math.abs(l[l.length - 1].squash)).toBeLessThan(0.002) })
  })

  scenario('一手扶著托盤、一手做事，身體跟著做事的那隻手', ({ then, and }) => {
    const tray: P = { x: -0.13, y: 0.36, z: 0.3 }
    then('托盤那隻手幾乎不影響方向', () => {
      const one = hands(() => ({ a: null, b: { x: 0.5, y: 0.5, z: 0.45 } }), 1.5).pop()!, both = hands(() => ({ a: tray, b: { x: 0.5, y: 0.5, z: 0.45 } }), 1.5).pop()!
      expect(both.twist).toBeGreaterThan(one.twist * 0.6)
    })
    and('兩隻手都在正前方，身體就是正的', () => { const l = hands(() => ({ a: { ...FRONT, x: -0.13 }, b: { ...FRONT, x: 0.13 } }), 1.5).pop()!; for (const c of speeds) expect(Math.abs(l[c]), c).toBeLessThan(1e-6) })
  })

  scenario('每一次都不完全一樣，手收回來就站正', ({ given, then, and }) => {
    given('同一個人伸手拿六次東西', (w) => { const f = newFollow(5); w.f = f; w.most = Array.from({ length: 6 }, () => { const l = hands((t) => (t < 1 ? { a: null, b: SIDE } : { a: null, b: null, on: 0 }), 2.2, { f }); w.last = l[l.length - 1]; return Math.max(...l.map((r) => r.twist)) }) })
    then('幅度有大有小，差得出來但不離譜', ({ most }: { most: number[] }) => { expect(Math.max(...most) / Math.min(...most)).toBeGreaterThan(1.08); expect(Math.max(...most) / Math.min(...most)).toBeLessThan(1.5) })
    and('每次放手一秒後身體都回正', (w) => { expect(followsNone(w.f)).toBe(true) })
  })

  scenario('坐著的人只有腰以上跟著', ({ then }) => {
    then('椅子上的收銀轉胸口去拿東西，屁股不動', () => { const l = hands(() => ({ a: null, b: SIDE }), 1.5, { feet: 0 }).pop()!; expect(l.twist).toBeGreaterThan(0.2); expect(l.turn).toBe(0); expect(l.sway).toBe(0); expect(l.squash).toBe(0) })
  })
})

/** a walk: how fast ahead, how fast round and aside by time */
function walks(pace: (t: number) => number, round: (t: number) => number, s: number, { room = 1, f = newFollow(3), dt = () => DT, aside = (_t: number) => 0 } = {}): (Row & { v: number })[] {
  const out: (Row & { v: number })[] = []
  for (let t = 0; t < s;) { const h = dt(); followHands(f, null, null, 0, 1, 1, h); followFeet(f, pace(t), aside(t), round(t), room, h); out.push({ ...kept(f, t, h, FRONT), v: pace(t) }); t += h }
  return out
}
const V = 4.2, along = (t: number) => (t < 0.5 || t > 2.5 ? 0 : V)

feature('走路時身體跟著腳', () => {
  scenario('起步往前傾，停下往後仰，走穩了就站直', ({ given, then, and }) => {
    given('店員走一段路，走到就停', (w) => { w.l = walks(along, () => 0, 4) })
    then('起步的時候往前', ({ l }: { l: Row[] }) => { const n = Math.max(...l.filter((r) => r.t > 0.5 && r.t < 1).map((r) => r.nod)); expect(n).toBeGreaterThan(0.06); expect(n).toBeLessThanOrEqual(STRIDE.leanMost) })
    and('停下的時候往後，不會往前撲到檯子上', ({ l }: { l: Row[] }) => { const s = l.filter((r) => r.t > 2.5); expect(Math.min(...s.map((r) => r.nod))).toBeLessThan(-0.06); expect(Math.max(...s.map((r) => r.nod))).toBeLessThan(0.004) })
    and('半秒內就回到站直', ({ l }: { l: Row[] }) => { for (const r of l) if ((r.t > 1.1 && r.t < 2.5) || r.t > 3.1) expect(Math.abs(r.nod), `${r.t}`).toBeLessThan(0.006) })
  })

  scenario('轉彎時往內側傾，頭先看過去', ({ given, then, and }) => {
    given('邊走邊往左轉九十度', (w) => { w.l = walks(() => V, (t) => (t > 1 && t < 1.4 ? Math.PI / 2 / 0.4 : 0), 2.5) })
    then('身體往轉的那一邊傾', ({ l }: { l: Row[] }) => { const s = Math.max(...l.map((r) => r.sway)); expect(s).toBeGreaterThan(0.04); expect(s).toBeLessThanOrEqual(STRIDE.overMost + 1e-9) })
    and('頭往那一邊轉得更多，轉完回正', ({ l }: { l: Row[] }) => { expect(Math.max(...l.map((r) => r.ht))).toBeGreaterThan(0.15); expect(Math.abs(l[l.length - 1].ht)).toBeLessThan(0.004); expect(Math.abs(l[l.length - 1].sway)).toBeLessThan(0.004) })
  })

  scenario('傾過去也有重量，不是一格就倒過去', ({ given, then, and }) => {
    /** the most it's leant over from one frame to the next, for each second of the frame */
    const most = (l: Row[]) => Math.max(...l.slice(1).map((r, i) => Math.hypot(r.nod - l[i].nod, r.sway - l[i].sway) / r.h))
    given('一格之內從站著變成在走，或從走變成站著', (w) => { w.l = walks(along, () => 0, 4) })
    then('一秒六十格時頭一格移不到兩公分', ({ l }: { l: Row[] }) => expect(most(l)).toBeLessThan(1.2))
    and('走路時被人擠開九公分，也只是晃一下', () => { const l = walks(() => V, () => 0, 2, { aside: (t) => (t > 1 && t < 1 + DT * 1.5 ? 0.09 / DT : 0) }); expect(most(l.filter((r) => r.t > 0.9))).toBeLessThan(1.2) })
    and('一秒三十格時也一樣', () => expect(most(walks(along, () => 0, 4, { dt: () => 1 / 30 }))).toBeLessThan(1.2))
  })

  scenario('側身擠過窄的地方，不左右傾', ({ then }) => {
    then('沒有空間就不傾，頭照樣轉', () => { const l = walks(along, (t) => (t > 1 && t < 1.4 ? 4 : 0), 3, { room: 0 }); for (const r of l) { expect(Math.abs(r.sway)).toBe(0); expect(Math.abs(r.nod)).toBe(0) } expect(Math.max(...l.map((r) => r.ht))).toBeGreaterThan(0.15) })
  })
})

feature('掉格、換位置時身體不會彈一下', () => {
  /** the most any of it moves in a frame, for each second of the frame */
  const quickest = (l: Row[]) => Math.max(...l.slice(1).flatMap((r, i) => speeds.map((c) => Math.abs(r[c] - l[i][c]) / r.h)))
  scenario('有幾格特別長', ({ given, then }) => {
    given('每二十格有一格慢五倍，兩倍速', (w) => { w.dt = () => { let i = 0; return () => (++i % 20 === 0 ? 1 / 6 : 1 / 30) } })
    then('走路和伸手都不會比平常快', (w) => {
      const steady = quickest(walks(along, () => 0, 3)), rough = quickest(walks(along, () => 0, 3, { dt: w.dt() }))
      expect(rough).toBeLessThan(steady * 1.25)
      const l = hands((t) => ({ a: null, b: mix(FRONT, SIDE, soft((t - 0.5) / 0.4)) }), 2, { dt: w.dt() }), end = l[l.length - 1].twist
      expect(quickest(l)).toBeLessThan(3)
      expect(Math.max(...l.map((r) => r.twist))).toBeLessThan(end * 1.15)
    })
  })
  scenario('一格之內換到別的地方', ({ then, and }) => {
    then('人被擺到另一處，不當成跑過去的', () => { const l = walks((t) => (t > 1 && t < 1 + DT ? 90 : 0), () => 0, 2); for (const r of l) expect(Math.abs(r.nod)).toBeLessThan(1e-9) })
    and('手換去做另一件事，身體慢慢轉過去，不會先衝過頭', () => {
      const l = hands((t) => ({ a: null, b: t < 1 ? { ...SIDE, x: -SIDE.x } : SIDE }), 2.2), end = l[l.length - 1].twist
      expect(quickest(l)).toBeLessThan(6)
      for (const r of l) expect(Math.abs(r.twist)).toBeLessThanOrEqual(Math.abs(end) * 1.02)
    })
  })
})
