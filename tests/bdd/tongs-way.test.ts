import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { carryWay, clearOfHim, coast, handOver, lineWay, newSweep, overAll, paceOver, RACK, reachS, reachUp, reachWay, setSweep, sideways, sweepK, WAY, type P3, type Standing, type Sweep } from '@/game/staff/tongsWay'
import { CARRY_S } from '@/game/staff/fireActs'

// (the shop's own places, in the fire's frame: the owner's, the eight round the fire, the board, the tray by the fire, the plating places)
const HIM: P3 = { x: 1.048, y: 0, z: 1.512 }
const RING: [number, number][] = [[0.702, -0.175], [0.574, 0.305], [-0.392, 0.604], [-0.642, 0.27], [-0.72, -0.145], [-0.416, -0.425], [-0.115, -0.639], [0.305, -0.684]]
const BOARD: P3 = { x: -0.31, y: 0.1, z: 2.16 }
const TRAY: [number, number][] = [[1.7, 0.829], [1.854, 0.717], [2.008, 0.605], [2.161, 0.493]]
const PLATES: [number, number][] = [[2.852, 0.154], [2.528, -0.29], [2.204, -0.735], [1.881, -1.18]]
const unit = (x: number, y: number, z: number): P3 => { const l = Math.hypot(x, y, z); return { x: x / l, y: y / l, z: z / l } }
const UP = unit(0, 1, 0), ON_BOARD = unit(0.81, 0, -0.59), ON_TRAY = unit(0.59, 0, 0.81)
/** a skewer: so far on past where the tongs have it, so far out from its rod */
const LONG = 0.55, WIDE = 0.05

type Way = { name: string; w: Sweep; from: P3; to: P3; a: P3; b: P3; into: boolean; others: Standing[] }
/** every way he goes with one on a busy night: off the board onto each place in the fire, off each of them to the tray, off the tray to a plate */
function ways(): Way[] {
  const posts = RING.map(([x, z]) => ({ x, z, r: 0.06, top: 0.85 })), out: Way[] = []
  const add = (name: string, from: P3, to: P3, a: P3, b: P3, but = -1) => {
    const others = posts.filter((_, n) => n !== but), w = setSweep(newSweep(), HIM, from, to, a, b)
    overAll(w, others, LONG, WIDE)
    out.push({ name, w, from, to, a, b, into: b === UP, others })
  }
  RING.forEach(([x, z], i) => {
    add(`板子到火上第 ${i + 1} 位`, BOARD, { x, y: 0.2, z }, ON_BOARD, UP, i)
    const t = TRAY[i % 4]
    add(`火上第 ${i + 1} 位到烤架盤`, { x, y: 0.2, z }, { x: t[0], y: 0.1, z: t[1] }, UP, ON_TRAY, i)
  })
  TRAY.forEach((t, i) => { const p = PLATES[(i + 1) % 4]; add(`烤架盤到第 ${((i + 1) % 4) + 1} 個盤子`, { x: t[0], y: 0.1, z: t[1] }, { x: p[0], y: 0.12, z: p[1] }, ON_TRAY, ON_TRAY) })
  return out
}
const p3 = (): P3 => ({ x: 0, y: 0, z: 0 })
const far = (a: P3, b: P3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
const flat = (a: P3, b: P3) => Math.hypot(a.x - b.x, a.z - b.z)
const at = (k: number, w: Sweep) => carryWay(k, w, p3())
const line = (k: number, w: Sweep) => lineWay(k, w, p3())
/** where the teeth are each frame of it, `dt` s of the game's to a frame */
function frames(w: Sweep, dt: number) {
  const pace = paceOver(w), out: { k: number; p: P3; l: P3 }[] = []
  for (let t = 0; ; t += dt / pace) {
    const on = t >= CARRY_S.carry, k = sweepK(on ? 'place' : 'carry', on ? t - CARRY_S.carry : t, w)
    out.push({ k, p: at(k, w), l: line(k, w) })
    if (k >= 1) return out
  }
}

feature('老闆的夾子帶著一支串走的路', () => {
  scenario('從它原來的地方夾起，剛好停在要放的位置，躺的方向也剛好', ({ given, when, then, and }) => {
    const w = { all: [] as Way[] }
    given('火上八個位置都有串，一支要從板子上火、一支要下火、一支要裝盤', () => { w.all = ways() })
    when('夾著它走完每一條路', () => {})
    then('一開始就在原來的地方，走完就在要放的地方，差不到 0.1 公釐', () => { for (const o of w.all) { expect(far(at(0, o.w), o.from), o.name).toBeLessThan(1e-4); expect(far(at(1, o.w), o.to), o.name).toBeLessThan(1e-4) } })
    and('鐵籤的方向也是', () => { for (const o of w.all) { expect(far(line(0, o.w), o.a), o.name).toBeLessThan(1e-3); expect(far(line(1, o.w), o.b), o.name).toBeLessThan(1e-3) } })
  })
  scenario('一格一格都接得上：不會突然跳到另一頭，換步的時候也不會頓一下', ({ given, when, then, and }) => {
    const w = { all: [] as Way[] }
    const steps = (o: Way, dt: number) => { const f = frames(o.w, dt); return f.slice(1).map((q, i) => ({ k: q.k, s: far(q.p, f[i].p), turn: Math.acos(Math.min(1, q.l.x * f[i].l.x + q.l.y * f[i].l.y + q.l.z * f[i].l.z)) })) }
    given('每一條路', () => { w.all = ways() })
    when('一倍速、二倍速，一秒六十格', () => {})
    then('一倍速一格最多走 10 公分，二倍速 20 公分（以前第一格就到，一公尺多）', () => { for (const o of w.all) { for (const q of steps(o, 1 / 60)) expect(q.s, o.name).toBeLessThan(0.1); for (const q of steps(o, 2 / 60)) expect(q.s, o.name).toBeLessThan(0.2) } })
    and('一格最多轉 12 度，二倍速 24 度', () => { for (const o of w.all) { for (const q of steps(o, 1 / 60)) expect(q.turn, o.name).toBeLessThan(0.21); for (const q of steps(o, 2 / 60)) expect(q.turn, o.name).toBeLessThan(0.42) } })
    and('從「拿著走」換到「放下」的那一格，快慢跟前一格差不到兩公分', () => {
      const turn = CARRY_S.carry / (CARRY_S.carry + CARRY_S.place)
      for (const o of w.all) { const l = steps(o, 1 / 60), i = l.findIndex((q) => q.k >= turn); expect(Math.abs(l[i].s - l[i - 1].s), o.name).toBeLessThan(0.02); expect(Math.abs(l[i + 1].s - l[i].s), o.name).toBeLessThan(0.02) }
    })
  })
  scenario('拿著走的快慢是平均的：起步、收尾放慢，中間不會突然衝一段', ({ given, when, then, and }) => {
    const w = { all: [] as Way[] }
    given('每一條路，夾子從離開原來的地方到停在位置上方', () => { w.all = ways() })
    when('一格一格看夾子和籤一起動了多少（走的，加上籤倒下、立起來的）', () => {})
    const moves = (o: Way) => { const f = frames(o.w, 1 / 60).filter((q) => q.k <= 0.9); return f.slice(1).map((q, i) => Math.hypot(far(q.p, f[i].p), 0.45 * far(q.l, f[i].l))) }
    then('最快的一格不到平均的 1.6 倍（以前將近三倍）', () => { for (const o of w.all) { const m = moves(o), mean = m.reduce((s, x) => s + x, 0) / m.length; expect(Math.max(...m) / mean, o.name).toBeLessThan(1.6) } })
    and('剛起步的前兩格走不到最快那一格的一半，不是一下子就全速', () => { for (const o of w.all) { const m = moves(o), most = Math.max(...m); expect(m[0], o.name).toBeLessThan(most / 2); expect(m[1], o.name).toBeLessThan(most / 2) } })
  })
  scenario('放進爐床：先停在位置上方對準，再直直往下插', ({ given, when, then, and }) => {
    const w = { all: [] as Way[] }
    given('要上火的每一支', () => { w.all = ways().filter((o) => o.into) })
    when('快到了的那一段', () => {})
    then('往下插的時候已經在位置正上方', () => { for (const o of w.all) for (let k = 0.86; k <= 1; k += 0.02) expect(flat(at(k, o.w), o.to), o.name).toBeLessThan(0.02) })
    and('先離位置 7 公分停一下，之後只往下不往上', () => {
      for (const o of w.all) {
        expect(at(0.9, o.w).y - o.to.y, o.name).toBeCloseTo(WAY.hover, 2)
        for (let k = 0.9; k < 1; k += 0.01) expect(at(k + 0.01, o.w).y, o.name).toBeLessThanOrEqual(at(k, o.w).y + 1e-9)
      }
    })
    and('插下去之前鐵籤已經立起來', () => { for (const o of w.all) expect(line(0.9, o.w).y, o.name).toBeGreaterThan(0.999) })
  })
  scenario('從火上拿起來：先直直往上拔出灰，才往旁邊走', ({ given, when, then }) => {
    const w = { all: [] as Way[] }
    given('要下火的每一支', () => { w.all = ways().filter((o) => o.a === UP) })
    when('剛夾起來的那一段', () => {})
    then('離開灰 10 公分以前，橫著走不到 4 公分，籤也還立著', () => {
      for (const o of w.all) for (let k = 0; k < 0.5; k += 0.005) { const p = at(k, o.w); if (p.y - o.from.y > 0.1) break; expect(flat(p, o.from), o.name).toBeLessThan(0.04); expect(line(k, o.w).y, o.name).toBeGreaterThan(0.95) }
    })
  })
  scenario('拿著走的時候橫在身前，不擦過自己、不撞煙罩、不穿過其他串', ({ given, when, then, and, but }) => {
    const w = { all: [] as Way[] }
    given('每一條路', () => { w.all = ways() })
    when('走到中間', () => {})
    then('夾子尖離他的中心至少 0.85 公尺（他的身體半徑 0.44，頭在 0.45 以內）', () => { for (const o of w.all) for (let k = 0; k <= 1; k += 0.01) expect(flat(at(k, o.w), HIM), o.name).toBeGreaterThan(0.85) })
    and('放平的那一刻，籤橫在身前：頭尾都不朝著他', () => { for (const o of w.all) { const k = (o.w.level + o.w.set) / 2, p = at(k, o.w), l = line(k, o.w), d = flat(p, HIM); expect(Math.abs(l.x * (p.x - HIM.x) + l.z * (p.z - HIM.z)) / d, o.name).toBeLessThan(0.35); expect(Math.abs(l.y), o.name).toBeLessThan(0.35) } })
    and('頭頂的煙罩（離桌面 1.38 公尺、半徑 28.5 公分）碰不到', () => {
      for (const o of w.all) for (let k = 0; k <= 1; k += 0.01) {
        const p = at(k, o.w), l = line(k, o.w)
        for (let u = 0; u <= LONG; u += 0.05) expect(p.y + l.y * u > 1.379 && Math.hypot(p.x + l.x * u, p.z + l.z * u) < 0.285, `${o.name} ${k.toFixed(2)}`).toBe(false)
      }
    })
    and('橫著走過別的串時，從它們上方過去', () => {
      for (const o of w.all) for (let k = o.w.up; k <= o.w.down; k += 0.01) {
        const p = at(k, o.w), l = line(k, o.w)
        for (let u = 0; u <= LONG; u += 0.05) for (const q of o.others) if (flat({ x: p.x + l.x * u, y: 0, z: p.z + l.z * u }, { x: q.x, y: 0, z: q.z }) < q.r) expect(p.y + l.y * u, `${o.name} ${k.toFixed(2)}`).toBeGreaterThan(q.top)
      }
    })
    but('再高也不會高過他舉得到、煙罩下面的高度', () => { for (const o of w.all) for (let k = 0; k <= 1; k += 0.01) expect(at(k, o.w).y, o.name).toBeLessThanOrEqual(WAY.most + 1e-9) })
  })
  scenario('伸手去夾：先抬過面前的東西，再平平地伸進去；手不會從自己身上穿過去', ({ given, when, then, and }) => {
    const w = { far: [] as { name: string; from: P3; to: P3; up: number; s: number }[] }
    const go = (k: number, o: (typeof w.far)[0]) => reachWay(k, HIM, o.from, o.to, o.up, p3())
    given('夾子拿在身前，要去夾板子上、火上、烤架盤上的每一支', () => {
      const from: P3 = { x: 0.32, y: 0.41, z: 0.99 }, posts: Standing[] = [-3, -2, -1, 0, 1, 2, 3].map((k) => ({ x: 0.473 + 0.81 * 0.27 * k, z: 0.718 - 0.59 * 0.27 * k, r: RACK.w + 0.04, top: RACK.top }))
      const add = (name: string, to: P3) => w.far.push({ name, from, to, up: reachUp(HIM, from, to, posts), s: reachS(HIM, from, to) })
      add('板子', BOARD); RING.forEach(([x, z], i) => add(`火上第 ${i + 1} 位`, { x, y: 0.2, z })); TRAY.forEach(([x, z], i) => add(`烤架盤第 ${i + 1} 位`, { x, y: 0.1, z }))
    })
    when('伸過去', () => {})
    then('從手上開始，剛好到它那裡', () => { for (const o of w.far) { expect(far(go(0, o), o.from), o.name).toBeLessThan(1e-4); expect(far(go(1, o), o.to), o.name).toBeLessThan(1e-4) } })
    and('最後四分之一已經沒有多抬，是平平地伸進去的', () => { for (const o of w.far) for (let k = 0.75; k <= 1; k += 0.05) expect(Math.abs(go(k, o).y - reachWay(k, HIM, o.from, o.to, 0, p3()).y), o.name).toBeLessThan(1e-6) })
    and('繞著自己過去，不會比兩頭更靠近身體', () => { for (const o of w.far) for (let k = 0; k <= 1; k += 0.02) expect(flat(go(k, o), HIM), o.name).toBeGreaterThan(Math.min(flat(o.from, HIM), flat(o.to, HIM)) - 1e-6) })
    and('越遠的花越久，都在 0.28 到 0.66 秒之間；一格最多走 15 公分', () => {
      const near = w.far.find((o) => o.name === '火上第 2 位')!, back = w.far.find((o) => o.name === '火上第 7 位')!
      expect(back.s).toBeGreaterThan(near.s)
      for (const o of w.far) { expect(o.s).toBeGreaterThanOrEqual(0.28); expect(o.s).toBeLessThanOrEqual(0.66); let was = go(0, o); for (let t = 1 / 60; t < o.s; t += 1 / 60) { const q = go(t / o.s, o); expect(far(q, was), o.name).toBeLessThan(0.15); was = q } }
    })
  })
  scenario('夾子伸到離自己很近的東西：手從自己身邊繞過去，不從頭和身體中間穿過', ({ given, when, then, and }) => {
    // (his own measure: his head's middle 0.8 up, 0.27 round, his ears out to 0.305; his body 0.262 round; his hand 0.067)
    const LONG = 0.225, w = { all: [] as { teeth: P3; to: P3; hand: P3; was: P3 }[] }
    const clear = (h: P3) => Math.min(Math.hypot(h.x, h.y - 0.8, h.z) - 0.372, h.y < 0.5 ? Math.hypot(h.x, h.z) - 0.329 : Infinity)
    const at = (a: number, r: number, y: number, x: number): { teeth: P3; to: P3; hand: P3; was: P3 } => {
      const teeth = { x: Math.sin(a) * r, y, z: Math.cos(a) * r }, dx = x - teeth.x, dz = 0.08 - teeth.z, l = Math.hypot(dx, dz) || 1
      const was = { x: teeth.x + (dx / l) * LONG * 0.825, y: y + LONG * 0.565, z: teeth.z + (dz / l) * LONG * 0.825 }
      return { teeth, to: teeth, was, hand: clearOfHim({ ...was }, teeth) }
    }
    given('夾子尖在他四周各個方向、各種高度，近到離他中間 45 公分，手在後面朝著肩膀或朝著身體正中', () => {
      for (let a = -2.6; a <= 2.6; a += 0.1) for (let r = 0.45; r <= 1.3; r += 0.05) for (let y = 0.35; y <= 1.25; y += 0.05) for (const x of [0, 0.2]) w.all.push(at(a, r, y, x))
    })
    when('照原來的樣子，手會有多深', () => { expect(Math.min(...w.all.map((o) => clear(o.was)))).toBeLessThan(-0.1) })
    then('繞開以後，手離臉、耳朵和衣服都還有一點空', () => { for (const o of w.all) expect(clear(o.hand), JSON.stringify(o.teeth)).toBeGreaterThan(0) })
    and('夾子尖還在原來的地方，手離它一樣遠', () => { for (const o of w.all) expect(far(o.hand, o.teeth)).toBeCloseTo(far(o.was, o.teeth), 6) })
    and('本來就碰不到自己的，手一點都不動', () => { for (const o of w.all) if (clear(o.was) > 0.03 && (o.was.y > 0.85 || Math.hypot(o.was.x, o.was.z) > 0.36)) expect(far(o.hand, o.was), JSON.stringify(o.teeth)).toBeLessThan(1e-9) })
    and('夾子慢慢移過去，手也慢慢讓開，不會忽然跳到另一邊', () => {
      for (const y of [0.4, 0.6, 0.8, 1, 1.2]) for (const r of [0.5, 0.6, 0.8]) { let p = at(-1.6, r, y, 0.2).hand; for (let a = -1.59; a <= 1.6; a += 0.01) { const q = at(a, r, y, 0.2).hand; expect(far(p, q), `${y} ${r} ${a.toFixed(2)}`).toBeLessThan(0.05); p = q } }
    })
  })
  scenario('夾子已經在動的時候去夾下一支：順著原來的方向彎過去，不先停死', ({ given, when, then, and }) => {
    given('夾子正以每秒 2 公尺往旁邊移動', () => {})
    when('0.4 秒的路上，看它多走了多少', () => {})
    then('一開始就照原來的速度走', () => { expect(coast(2, 0.4, 0)).toBe(0); expect(coast(2, 0.4, 0.01) / (0.4 * 0.01)).toBeGreaterThan(1.9) })
    and('到的時候一點都不剩', () => { expect(coast(2, 0.4, 1)).toBe(0); expect(Math.abs(coast(2, 0.4, 0.97))).toBeLessThan(0.002) })
  })
  scenario('躺著的串從旁邊橫著夾，不順著它從料上面劃過去；站著的從正面夾', ({ given, when, then, and }) => {
    given('一支串躺在他面前，各種方向都有', () => {})
    when('看他從多偏的方向夾', () => {})
    then('夾子跟籤至少差 60 度', () => {
      const p: P3 = { x: HIM.x, y: 0, z: HIM.z - 1.5 }
      for (let a = 0; a < Math.PI; a += 0.1) {
        const l: P3 = { x: Math.sin(a), y: 0, z: Math.cos(a) }, come = Math.PI + sideways(HIM, p, l), d = Math.abs(Math.sin(come) * l.x + Math.cos(come) * l.z)
        expect(Math.acos(Math.min(1, d)), `${a.toFixed(1)}`).toBeGreaterThan(1.0)
      }
    })
    and('站著的不用繞', () => { expect(sideways(HIM, { x: 0.5, y: 0, z: 0.3 }, UP)).toBe(0) })
  })
  scenario('手經過調味架上方時抬高，過了就放低', ({ given, when, then, and }) => {
    given('夾子伸到火裡，手在它後面 25 公分，正好在架子上面', () => {})
    when('看手最低要多高', () => {})
    then('高過罐子至少 8 公分', () => { expect(handOver(0, -0.25, 0.25)).toBeGreaterThanOrEqual(RACK.top + 0.08) })
    and('手在架子前後或左右之外就不用抬', () => { expect(handOver(0, 0.2, 0.25)).toBe(0); expect(handOver(0, -0.65, 0.25)).toBe(0); expect(handOver(RACK.l + 0.3, -0.25, 0.25)).toBe(0) })
  })
})
