import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { HOLD, WIDE, heldStill, keptOff, notHeld, piecesBy, takenBy, type Near, type NearOf } from '@/game/staff/keptOff'
import type { TakenRect } from '@/game/staff/roundClear'

type Box = { x0: number; z0: number; x1: number; z1: number }
type At = [number, number]
// (his head, half a metre either side of his middle; his pace, the world's metres a second)
const HEAD = 0.5, PACE = 1.85
const by = (boxes: Box[]): NearOf => (x, z, r, out) => piecesBy(boxes, x, z, r, out)
const off = (b: Box, [x, z]: At) => Math.hypot(x - Math.min(b.x1, Math.max(b.x0, x)), z - Math.min(b.z1, Math.max(b.z0, z)))
const nearest = (boxes: Box[], at: At[]) => Math.min(...at.flatMap((p) => boxes.map((b) => off(b, p))))
/** walked from (x, z) along `yaw` for `s` seconds, kept off what's `near`: his places */
const go = (near: NearOf, x: number, z: number, yaw: number, s: number, hz = 60) => {
  const at: At[] = [[x, z]], out: At = [0, 0], dx = Math.sin(yaw) * PACE / hz, dz = Math.cos(yaw) * PACE / hz
  for (let k = 0; k < s * hz; k++) { const [px, pz] = at[at.length - 1]; keptOff(near, px + dx, pz + dz, dx, dz, out); at.push([out[0], out[1]]) }
  return at
}
/** how far he goes in a frame, the last second of it */
const sway = (at: At[]) => Math.max(...at.slice(-60).map(([x, z], k, a) => (k ? Math.hypot(x - a[k - 1][0], z - a[k - 1][1]) : 0)))

feature('老闆的第三人稱：用按鍵走動，頭和肚子不會走進擺設裡（第 1950 項）', () => {
  const rack: Box = { x0: -1, z0: 2, x1: 1, z1: 2.6 }

  scenario('正面走向碗盤櫃，頭碰到以前就停住', ({ given, when, then, and }) => {
    given('他站在碗盤櫃前兩公尺', () => {})
    when('一直按著 W 走三秒', (w) => { w.at = go(by([rack]), 0.2, 0, 0, 3) })
    then('停在走路左右搖晃也碰不到櫃子的地方，不是遠遠地就停下', (w) => { const d = off(rack, w.at.at(-1)); expect(d).toBeGreaterThan(HEAD + 0.1); expect(d).toBeLessThan(WIDE.room + 0.01) })
    and('一路上都沒有更近，每秒 15 格也一樣', (w) => { expect(nearest([rack], w.at)).toBeGreaterThan(WIDE.room - 0.01); expect(nearest([rack], go(by([rack]), 0.2, 0, 0, 3, 15))).toBeGreaterThan(WIDE.room - 0.01) })
  })
  scenario('斜著走，沿著櫃子滑過去', ({ when, then }) => {
    const long: Box = { x0: -9, z0: 2, x1: 9, z1: 2.6 }
    when('往右前方 45 度走三秒', (w) => { w.at = go(by([long]), 0, 0.5, Math.PI / 4, 3) })
    then('貼著櫃子一直往前，頭沒有進去', (w) => { expect(w.at.at(-1)[0]).toBeGreaterThan(PACE * 3 * Math.SQRT1_2 * 0.98); expect(nearest([long], w.at)).toBeGreaterThan(WIDE.room - 0.01) })
  })
  scenario('兩件擺設之間比他還窄，也走得過去，走在正中間', ({ given, when, then }) => {
    const a: Box = { x0: -2, z0: 1, x1: -0.4, z1: 3 }, b: Box = { x0: 0.4, z0: 1, x1: 2, z1: 3 }
    given('兩件擺設相距 0.8，他偏了 15 公分走進去', () => {})
    when('按著 W 走', (w) => { w.at = go(by([a, b]), 0.15, -0.5, 0, 3) })
    then('走過去了，中間那段離兩邊一樣遠', (w) => {
      expect(w.at.at(-1)[1]).toBeGreaterThan(3.5)
      const inside = (w.at as At[]).filter(([, z]) => z > 1.6 && z < 2.8)
      expect(inside.length).toBeGreaterThan(10); for (const [x] of inside) expect(Math.abs(x)).toBeLessThan(0.05)
    })
  })
  scenario('兩件擺設之間連側身都過不去，就不會擠進去', ({ when, then }) => {
    const a: Box = { x0: -2, z0: 1, x1: -0.2, z1: 3 }, b: Box = { x0: 0.2, z0: 1, x1: 2, z1: 3 }
    when('對著 40 公分的縫走三秒', (w) => { w.at = go(by([a, b]), 0.05, -0.5, 0, 3) })
    then('停在外面，頭沒有進去', (w) => { expect(nearest([a, b], w.at)).toBeGreaterThan(HEAD); expect(w.at.at(-1)[1]).toBeLessThan(0.6) })
  })
  scenario('走進牆角，兩面牆都不會走進去，站穩了不會抖', ({ when, then }) => {
    const walls: Box[] = [{ x0: -5, z0: 2, x1: 5, z1: 3 }, { x0: 2, z0: -5, x1: 3, z1: 5 }]
    when('往牆角走四秒', (w) => { w.at = go(by(walls), 0, 0, Math.PI / 4, 4) })
    then('停在離兩面牆都放得下他的地方，一動也不動', (w) => { expect(nearest(walls, w.at)).toBeGreaterThan(WIDE.room - 0.01); expect(sway(w.at)).toBeLessThan(0.0005) })
  })
  scenario('走到窄通道的底，停在底前面，不會來回抖', ({ given, when, then }) => {
    const a: Box = { x0: -5, z0: -1, x1: 5, z1: -0.35 }, b: Box = { x0: -5, z0: 0.35, x1: 1, z1: 1 }, end: Box = { x0: 1, z0: -1, x1: 2, z1: 3 }
    given('通道 0.7 寬，盡頭是櫃子', () => {})
    when('往盡頭走四秒', (w) => { w.at = go(by([a, b, end]), -2, 0.1, Math.PI / 2, 4) })
    then('頭沒有進去盡頭的櫃子，站穩了不動', (w) => { expect(off(end, w.at.at(-1))).toBeGreaterThan(HEAD); expect(sway(w.at)).toBeLessThan(0.0005) })
  })
  scenario('頂著冷凍櫃和水槽中間的轉角，站穩了不會抖', ({ given, when, then }) => {
    // (as they stand in the shop: the freezer, the sink, the cook table across the aisle)
    const freezer: Box = { x0: -0.76, z0: 7.72, x1: 1.65, z1: 8.97 }, sink: Box = { x0: 1.66, z0: 7.35, x1: 3.89, z1: 8.94 }, table: Box = { x0: -0.58, z0: 5.95, x1: 1.47, z1: 6.7 }
    given('他在料理台後面的走道', () => {})
    when('朝轉角一直走，十六個方向各走四秒', (w) => { w.all = Array.from({ length: 16 }, (_, k) => go(by([freezer, sink, table]), 0.9, 7.21, 0.2 + k * 0.1, 4)) })
    then('最後一秒都沒有來回動', (w) => { for (const at of w.all as At[][]) { const [a, b] = [at[at.length - 60], at[at.length - 1]]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05) expect(sway(at)).toBeLessThan(0.001) } })
  })
  scenario('本來就站得太近（員工站的距離），走起來才慢慢讓開，不會一下子跳開', ({ given, when, then, and }) => {
    const wall: Box = { x0: 0.26, z0: -9, x1: 1, z1: 9 }
    given('他離右邊的牆 26 公分', () => {})
    when('沿著牆走兩秒', (w) => { w.at = go(by([wall]), 0, 0, 0, 2) })
    then('一格讓開的不比走的一步多', (w) => { const at = w.at as At[]; expect(Math.max(...at.slice(1).map((p, k) => Math.abs(p[0] - at[k][0])))).toBeLessThan(PACE / 60) })
    and('走不到一公尺，頭就離開牆了', (w) => { const p = (w.at as At[]).find(([x]) => 0.26 - x > HEAD)!; expect(p[1]).toBeLessThan(1) })
    and('站著不動就不會自己移動', () => { const out: At = [0, 0]; keptOff(by([wall]), 0, 0, 0, 0, out); expect(out).toEqual([0, 0]) })
  })
  scenario('外場的地板照店裡的平面圖（一格 5 公分）算，也一樣', ({ given, when, then }) => {
    // (squares 5 cm across, counted from -3: a wall along z from 2 on, a stool of four squares by the way)
    const full = (i: number, j: number) => j >= 100 || (i >= 70 && i < 74 && j >= 78 && j < 82)
    const taken: TakenRect = (u0, u1, v0, v1) => {
      for (let j = Math.floor((v0 + 3) / 0.05); j < Math.ceil((v1 + 3) / 0.05); j++) for (let i = Math.floor((u0 + 3) / 0.05); i < Math.ceil((u1 + 3) / 0.05); i++) if (full(i, j)) return true
      return false
    }
    const map: NearOf = (x, z, r, out) => takenBy(taken, x, z, r, 0.05, -3, out), wall: Box = { x0: -9, z0: 2, x1: 9, z1: 3 }, stool: Box = { x0: 0.5, z0: 0.9, x1: 0.7, z1: 1.1 }
    given('一面牆，路旁一張凳子', () => {
      const o: Near[] = []
      expect(map(-1, 1.7, 0.6, o)).toBe(1); expect([o[0].d, o[0].x, o[0].z].map((v) => +v.toFixed(3))).toEqual([0.3, 0, -1])
      expect(map(-1, 0, 0.6, o)).toBe(0)
      expect(map(0.6, 1.5, 0.6, o)).toBe(2)
    })
    when('他經過凳子走到牆前', (w) => { w.at = go(map, 0.25, -0.5, 0, 3) })
    then('凳子和牆都沒有碰到', (w) => { expect(nearest([wall, stool], w.at)).toBeGreaterThan(HEAD); expect(off(wall, w.at.at(-1))).toBeLessThan(WIDE.room + 0.06) })
  })
})

feature('老闆的第三人稱：頂著過不去的東西，站著不動（第 1950 項）', () => {
  /** walked for `s` seconds, his walk putting him at `at(k)` on frame k, from where he's stood: where he's seen */
  const seen = (at: (k: number, from: At) => At, s: number, way = 0) => {
    const h = notHeld(), out: At[] = [[0, 0]]
    for (let k = 0; k < s * 60; k++) {
      const still = h.held, [x, z] = at(k, still ? [h.gx, h.gz] : out[out.length - 1]), held = heldStill(h, x, z, way, 1 / 60)
      out.push(held || still ? [h.x, h.z] : [x, z])
    }
    return { h, out }
  }
  const shaken = (k: number): At => [0.005 * (k % 2 ? 1 : -1), 0.004 * (k % 3)]

  scenario('走不過去時，每一格算出來的位置差一點點', ({ when, then }) => {
    when('一直按著 W 頂著它兩秒', (w) => { w.seen = seen(shaken, 2).out })
    then('不到一秒就站住，之後一動也不動', (w) => { const a = (w.seen as At[]).slice(45); for (const p of a) expect(p).toEqual(a[0]) })
  })
  scenario('擋路的東西走開了，就從站著的地方走過去', ({ given, when, then }) => {
    given('他頂著它一秒，站住了', (w) => { w.h = seen(shaken, 1).h; expect(w.h.held).toBe(true) })
    when('一秒後讓開，W 還按著', (w) => { w.seen = seen((k, [x, z]) => (k < 60 ? shaken(k) : [x, z + 0.018]), 2).out })
    then('馬上又往前走，沒有跳一下', (w) => { const a = w.seen as At[]; expect(a[70][1]).toBeGreaterThan(a[60][1]); expect(Math.max(...a.slice(1).map((p, k) => Math.hypot(p[0] - a[k][0], p[1] - a[k][1])))).toBeLessThan(0.019); expect(a.at(-1)![1]).toBeGreaterThan(0.018 * 50) })
  })
  scenario('走得過去的時候，不會被停住', ({ then, and }) => {
    then('慢慢沿著牆滑也照走', () => { const { h, out } = seen((_, [x, z]) => [x + 0.0008, z], 3); expect(h.held).toBe(false); expect(out.at(-1)![0]).toBeCloseTo(0.0008 * 180, 5) })
    and('換一個方向走，馬上就能走', () => { const { h } = seen(shaken, 1); expect(h.held).toBe(true); expect(heldStill(h, h.x + 0.01, h.z, HOLD.turn * 2, 1 / 60)).toBe(false); expect(h.held).toBe(false) })
  })
})
