import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import type { Rect } from '@/game/kitchen/kitchenPath'
import { TIGHT } from '@/game/staff/gateHands'
import { besideWay, evenly, lengthOf, roomAt, roomyWay } from '@/game/staff/roomyWay'

// (item 1458: on his way from the fire to the bar's first gate the owner went through the used skewers' bucket, the bin under it, the serving counter
// and the warmer: the crew's way, as wide as they are)
type P = [number, number]
type Box = Rect & { name: string }
/** the kitchen between his fire and that gate as it stands, the world's metres: z out through the gate, x across it, away from its hinge
 * (tests/e2e/_aisle1458.mjs outside git). His cook table's in three, round his notch */
const KITCHEN: Box[] = [
  { name: '保溫座', x0: -1.502, x1: -0.502, z0: -4.787, z1: -0.305 }, { name: '料理台', x0: -1.402, x1: -0.512, z0: -4.739, z1: -2.535 },
  { name: '冷凍櫃', x0: -5.073, x1: -2.675, z0: -8.65, z1: -7.399 }, { name: '水槽', x0: -2.667, x1: -0.439, z0: -8.626, z1: -7.378 },
  { name: '竹籤筒', x0: -6.286, x1: -6.036, z0: -4.831, z1: -4.568 }, { name: '串盤', x0: -4.655, x1: -4.405, z0: -4.831, z1: -4.568 },
  { name: '廚餘桶', x0: -4.68, x1: -4.365, z0: -4.878, z1: -4.561 }, { name: '備餐檯', x0: -4.894, x1: -2.851, z0: -6.383, z1: -5.638 },
  { name: '收銀櫃', x0: 0.394, x1: 2.994, z0: -1.161, z1: 0.679 },
  { name: '爐台這頭', x0: -4.7, x1: -2.79, z0: -4.57, z1: -0.36 }, { name: '爐台那頭', x0: -7.84, x1: -6, z0: -4.57, z1: -0.36 }, { name: '爐火', x0: -6, x1: -4.7, z0: -3.35, z1: -0.36 }]
const piece = (name: string) => KITCHEN.filter((b) => b.name === name)
/** the crew's way from his place to just inside the gate, its corners */
const CREW: P[] = ([[-4.304, -5.354], [-4.671, -5.363], [-4.901, -5.358], [-5.016, -5.106], [-5.133, -4.775], [-5.125, -4.675], [-5.256, -4.574], [-5.256, -4.474],
  [-5.125, -4.374], [-5.125, -2.871], [-5.171, -2.27], [-5.171, -0.165], [-1.7, -0.016], [-1.302, -0.029], [-0.907, 0.018]] as P[]).map(([z, x]) => [x, z])
/** how much room he takes either side: his hands at his sides, his hands drawn in (at a counter's edge, his belly out under it); how far his belly's
 * out as he waddles; how far his hands hang out; what's left of his way by the gate */
const GIRTH = { free: 0.7, body: 0.43 }, WADDLING = 0.5, HANDS = 0.68, GATE = 0.4
const laid = (way: P[], hold: [number, number]) => roomyWay(way, KITCHEN, GIRTH, hold)
/** how far it turns in any 0.3 m of it (degrees), its ends left out */
const sharpest = (way: P[]) => {
  const p = evenly(way, 0.03), a = p.slice(1).map((q, i) => Math.atan2(q[0] - p[i][0], q[1] - p[i][1]))
  return Math.max(...a.slice(10).map((h, i) => Math.abs(Math.atan2(Math.sin(h - a[i]), Math.cos(h - a[i]))))) * (180 / Math.PI)
}
/** how far `a` is off `b` anywhere */
const apart = (a: P[], b: P[]) => { const q = evenly(b, 0.01); return Math.max(...evenly(a, 0.05).map(([x, z]) => Math.min(...q.map(([u, v]) => Math.hypot(u - x, v - z))))) }

feature('老闆從火爐走到櫃檯尾的閘門，照他自己的身寬走（第 1458 項）', () => {
  scenario('走道夠寬的地方，身體離每件擺設都還有空隙', ({ given, when, then, and }) => {
    given('廚房的擺設照店裡量到的位置，員工的路從竹籤筒與廚餘桶邊擦過', (w) => { w.was = CREW; expect(Math.min(...evenly(CREW, 0.02).map((p) => roomAt(KITCHEN, ...p)))).toBeLessThan(0.3) })
    when('照他的身寬重新排過', (w) => { w.way = laid(w.was as P[], [0, GATE]) })
    then('除了廚餘桶旁比他窄的那一處，離兩邊都比他收手後的身體寬', (w) => {
      for (const p of evenly(w.way as P[], 0.02)) if (p[1] < -1.6 && roomAt(piece('廚餘桶'), ...p) > GIRTH.body) expect(roomAt(KITCHEN, ...p), `走到 ${p.map((v) => v.toFixed(2)).join('、')}`).toBeGreaterThan(GIRTH.body - 0.01)
    })
    and('沿著保溫座與料理台走時，連手都放得下', (w) => { for (const p of evenly(w.way as P[], 0.02)) if (p[0] > -0.3 && p[1] > -4.6 && p[1] < -2.4) expect(roomAt(KITCHEN, ...p)).toBeGreaterThan(HANDS) })
  })

  scenario('廚餘桶與備餐檯之間比他窄，走正中間', ({ given, when, then }) => {
    given('那一處兩邊只隔 76 到 81 公分', (w) => { const gap = piece('廚餘桶')[0].z0 - piece('備餐檯')[0].z1; expect(gap).toBeGreaterThan(0.75); expect(gap).toBeLessThan(2 * GIRTH.body); w.mid = piece('備餐檯')[0].z1 + gap / 2 })
    when('照他的身寬重新排過', (w) => { w.way = laid(CREW, [0, GATE]) })
    then('走過桶子旁時，離兩邊差不到兩公分', (w) => {
      const by = evenly(w.way as P[], 0.02).filter((p) => p[0] > -4.68 && p[0] < -4.365)
      expect(by.length).toBeGreaterThan(10)
      for (const p of by) expect(Math.abs(p[1] - (w.mid as number))).toBeLessThan(0.02)
    })
  })

  scenario('不繞遠、不左右折，轉彎順', ({ when, then, and }) => {
    when('照他的身寬重新排過', (w) => { w.way = laid(CREW, [0, GATE]) })
    then('比原來長不到半公尺', (w) => { expect(lengthOf(w.way as P[]) - lengthOf(CREW)).toBeLessThan(0.5) })
    and('轉得比原來緩：原來有一處三十公分內轉了將近九十度，現在最多五十度', (w) => { expect(sharpest(CREW)).toBeGreaterThan(80); expect(sharpest(w.way as P[])).toBeLessThan(50) })
    and('走到走道後只往前走，不回頭', (w) => {
      const across = (w.way as P[]).filter((p) => p[1] < -4.9)
      across.forEach((p, i) => { if (i) expect(p[0]).toBeGreaterThanOrEqual(across[i - 1][0]) })
    })
  })

  scenario('起點、終點和門前那一段照原樣', ({ when, then, and }) => {
    when('照他的身寬重新排過', (w) => { w.way = laid(CREW, [0, GATE]) })
    then('起點與終點都沒有動', (w) => { const way = w.way as P[]; expect(way[0]).toEqual(CREW[0]); expect(way.at(-1)).toEqual(CREW.at(-1)) })
    and('門前四十公分還是原來那條', (w) => { const end = evenly(w.way as P[], 0.02).slice(-19); expect(apart(end, CREW)).toBeLessThan(0.01) })
  })

  scenario('回程走同一條路', ({ when, then }) => {
    when('去和回各排一次', (w) => { w.out = laid(CREW, [0, GATE]); w.back = laid([...CREW].reverse(), [GATE, 0]) })
    then('兩條相差不到三公分', (w) => { expect(apart(w.out as P[], w.back as P[])).toBeLessThan(0.03) })
  })

  scenario('兩邊都空著的地方，照原路走直線', ({ given, when, then }) => {
    given('一條直直的路，旁邊的東西都在一公尺外', (w) => { w.way = [[0, 0], [0, 4]]; w.by = [{ x0: 1, x1: 2, z0: 0, z1: 4 }, { x0: -2, x1: -1, z0: 0, z1: 4 }] })
    when('照他的身寬重新排過', (w) => { w.laid = roomyWay(w.way as P[], w.by as Rect[], GIRTH) })
    then('還是那一條直線', (w) => { for (const [x] of w.laid as P[]) expect(Math.abs(x)).toBeLessThan(0.005); expect(lengthOf(w.laid as P[])).toBeCloseTo(4, 3) })
  })

  scenario('沿路記下左右手邊有沒有東西', ({ given, when, then, and }) => {
    given('往前走，右邊先有一個櫃子，過去以後左邊才有，盡頭是一面牆', (w) => {
      w.by = [{ x0: 0.6, x1: 1, z0: 1, z1: 2 }, { x0: -1, x1: -0.4, z0: 3, z1: 4 }, { x0: -2, x1: 2, z0: 6, z1: 7 }]
      w.way = evenly([[0, 0], [0, 5.5]], 0.05)
    })
    const at = (w: Record<string, unknown>, z: number, by = w.marks) => (by as Uint8Array)[Math.round(z / 0.05)]
    when('照他的手垂下來的寬度看過去', (w) => { w.marks = besideWay(w.way as P[], w.by as Rect[], 1, HANDS, WADDLING) })
    then('在櫃子旁記右手，在另一個旁邊記左手', (w) => { expect(at(w, 1.5)).toBe(1); expect(at(w, 3.5) & 3).toBe(2) })
    and('放不下他搖擺的那一處另外記著', (w) => { expect(at(w, 3.5) & TIGHT).toBe(TIGHT); expect(at(w, 1.5) & TIGHT).toBe(0) })
    and('正前方的牆不算在手邊', (w) => { expect(at(w, 5.4) & 3).toBe(0) })
    and('回程左右對調，在左右相反的座標裡也對調', (w) => {
      const back = besideWay([...(w.way as P[])].reverse(), w.by as Rect[], 1, HANDS, WADDLING), other = besideWay(w.way as P[], w.by as Rect[], -1, HANDS, WADDLING)
      expect([...back].reverse()[30] & 3).toBe(2)
      expect(at(w, 1.5, other) & 3).toBe(2)
    })
  })
})
