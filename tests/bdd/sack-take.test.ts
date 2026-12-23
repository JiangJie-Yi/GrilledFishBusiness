import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { clearOf, comingUp, GRIP_IN, HAND_HALF, lumpsOf, restsAt, takeHold, type Lump } from '@/game/kitchen/sackTake'

/** a sack's middle and its mouth (the scene's units: 0.28 across from its middle); he stands before it, his hands 0.075 either side */
const MOUTH = 0.28, ME = { x: 0, z: 0.8 }, ACROSS = { x: 1, z: 0 }, GAP = 0.075
/** potatoes as they lie in it, `n` of 24 from the bottom up: seven to a layer, one in the middle, each layer lying in the hollows of the last; the last
 * three on the very top */
const potatoes = (n: number): Lump[] => Array.from({ length: n }, (_, i) => {
  const layer = Math.floor(i / 7), k = i % 7, a = (k * Math.PI) / 3 + layer * 0.5, r = k === 6 ? 0 : 0.17
  return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.12 + layer * 0.17, wide: 0.115, tall: 0.1 }
})
type At = { x: number; y: number; z: number }
/** how far each of his hands is off what's there as he takes hold (more than nothing: over it) */
const off = (heap: Lump[], at: At) => [-1, 1].map((s) => at.y - restsAt(heap, at.x + s * GAP, at.z, HAND_HALF))

feature('二廚從麻袋、木箱、提籃拿蔬果（第 1834 項）', () => {
  scenario('滿袋、半袋、快見底，兩手都碰得到料，不是停在半空抓', ({ given, when, then, and }) => {
    given('同一袋馬鈴薯，剩 24、12、7、2、1 顆', (w) => { w.heaps = [24, 12, 7, 2, 1].map(potatoes) })
    when('他站在袋子前面伸手', (w) => { w.at = (w.heaps as Lump[][]).map((h) => takeHold(h, h, ME, ACROSS, GAP)!) })
    then('兩隻手都貼在料上，差不到 1 公分（場景 0.02），也不會深深插進去', (w) => {
      ;(w.heaps as Lump[][]).forEach((h, i) => { for (const d of off(h, (w.at as At[])[i])) { expect(d, `${h.length} 顆`).toBeLessThan(0.02); expect(d, `${h.length} 顆`).toBeGreaterThan(-0.03) } })
    })
    and('袋子越空，手伸得越低', (w) => {
      const y = (w.at as At[]).map((a) => a.y)
      for (let i = 1; i < y.length; i++) expect(y[i]).toBeLessThanOrEqual(y[i - 1] + 1e-9)
    })
    and('手在袋口裡面，不會從布的旁邊穿過去', (w) => {
      for (const a of w.at as At[]) expect(Math.hypot(Math.abs(a.x) + GAP, a.z)).toBeLessThan(MOUTH)
    })
  })

  scenario('先拿靠自己這邊的，不越過整堆去拿另一頭的', ({ given, when, then }) => {
    given('一樣高的兩顆，一顆在他這邊、一顆在另一頭', (w) => { w.heap = [{ x: 0, z: -0.2, y: 0.5, wide: 0.12, tall: 0.1 }, { x: 0, z: 0.2, y: 0.5, wide: 0.12, tall: 0.1 }] })
    when('他伸手', (w) => { w.at = takeHold(w.heap as Lump[], w.heap as Lump[], ME, ACROSS, GAP) })
    then('拿的是他這邊那顆', (w) => { expect((w.at as At).z).toBeCloseTo(0.2, 5) })
  })

  scenario('同一箱好幾種蔬菜，要番茄就伸向番茄，不是箱子裡最高的那一樣', ({ given, when, then }) => {
    given('木箱裡左邊是番茄、右邊是疊得比較高的甜椒', (w) => {
      w.tomato = [{ x: -0.2, z: 0, y: 0.3, wide: 0.07, tall: 0.07 }]
      w.all = [...(w.tomato as Lump[]), { x: 0.2, z: 0, y: 0.45, wide: 0.09, tall: 0.1 }]
    })
    when('有人點了番茄', (w) => { w.at = takeHold(w.all as Lump[], w.tomato as Lump[], ME, ACROSS, GAP) })
    then('兩手在番茄上', (w) => { expect((w.at as At).x).toBeCloseTo(-0.2, 5) })
  })

  scenario('長的蔬菜（玉米、小黃瓜）整條都碰得到，不是只有中間一點', ({ given, when, then, and }) => {
    given('一根斜斜躺著、長是寬的五倍的玉米', (w) => {
      const pts: number[] = []
      for (let i = 0; i <= 40; i++) for (let k = 0; k < 12; k++) {
        const u = -0.25 + i * 0.0125, r = 0.05 * Math.sqrt(Math.max(0, 1 - (u / 0.25) ** 8)), a = (k * Math.PI) / 6
        pts.push(1 + Math.cos(0.6) * u - Math.sin(0.6) * r * Math.cos(a), 0.2 + r * Math.sin(a), 2 + Math.sin(0.6) * u + Math.cos(0.6) * r * Math.cos(a))
      }
      w.pts = pts
    })
    when('量它怎麼躺', (w) => { w.lumps = lumpsOf(w.pts as number[]) })
    then('排成一串，頭尾和中間的高度都對', (w) => {
      const l = w.lumps as Lump[]
      expect(l).toHaveLength(5)
      for (const u of [-0.18, 0, 0.18]) expect(restsAt(l, 1 + Math.cos(0.6) * u, 2 + Math.sin(0.6) * u, HAND_HALF)).toBeCloseTo(0.2 + 0.05 + HAND_HALF, 1)
    })
    and('旁邊沒有它的地方就是空的', (w) => { expect(restsAt(w.lumps as Lump[], 1 - Math.sin(0.6) * 0.2, 2 + Math.cos(0.6) * 0.2, HAND_HALF)).toBe(-Infinity) })
    and('一顆圓的就是一顆', () => {
      const pts: number[] = []
      for (let i = 0; i < 12; i++) for (let k = 0; k < 7; k++) { const a = (i * Math.PI) / 6, b = (k * Math.PI) / 6 - Math.PI / 2; pts.push(0.1 * Math.cos(a) * Math.cos(b), 0.09 * Math.sin(b), 0.1 * Math.sin(a) * Math.cos(b)) }
      expect(lumpsOf(pts)).toHaveLength(1)
    })
  })

  scenario('拿出來往胸前收，手和手上那顆不從剩下的料裡面穿過去', ({ given, when, then, and }) => {
    given('滿滿一袋，拿起最上面那顆', (w) => { w.heap = potatoes(24); w.from = takeHold(w.heap as Lump[], w.heap as Lump[], ME, ACROSS, GAP) })
    when('從袋子上方一路收回到他胸前', (w) => {
      const from = w.from as { z: number }, h = w.heap as Lump[]
      w.way = Array.from({ length: 41 }, (_, i) => from.z + (ME.z - 0.4 - from.z) * (i / 40)).map((z) => ({ z, low: clearOf(h, 0, z, ACROSS, 0.14, 0.2) }))
    })
    then('在袋子上方時，底下永遠離剩下的料有空', (w) => {
      const h = w.heap as Lump[]
      for (const p of w.way as { z: number; low: number }[]) if (p.low > -Infinity) for (const x of [-0.07, 0, 0.07]) {
        const rest = restsAt(h, x, p.z, 0.1)
        if (rest > -Infinity) expect(p.low + 0.1).toBeGreaterThanOrEqual(rest - 1e-9)
      }
    })
    and('離開袋子以後就不再被架高，可以放低到胸前', (w) => { expect((w.way as { low: number }[]).at(-1)!.low).toBe(-Infinity) })
  })

  scenario('木箱、提籃裡的，先抬過箱口再收回來，不從箱板穿過去', ({ given, when, then, and }) => {
    const BOX = { x: 0, z: 0, r: 0.3, top: 0.5 }
    given('箱底躺著最後一根小黃瓜，箱口比它高很多', (w) => { w.heap = [{ x: 0, z: 0, y: 0.1, wide: 0.05, tall: 0.05 }] })
    when('他拿起來往胸前收', (w) => { w.low = [0, 0.15, 0.29, 0.4].map((z) => clearOf(w.heap as Lump[], 0, z, ACROSS, 0.14, 0.1, [BOX])) })
    then('還在箱子裡就得抬到箱口上面，手也是', (w) => { for (const y of (w.low as number[]).slice(0, 3)) { expect(y).toBeGreaterThanOrEqual(0.5); expect(y + 0.05 - HAND_HALF).toBeGreaterThanOrEqual(0.5 - 1e-9) } })
    and('出了箱子就可以放低', (w) => { expect((w.low as number[])[3]).toBe(-Infinity) })
  })

  scenario('走過去的路上手就先抬到胸前，轉過來面向袋子才伸出去，不掃過旁邊的東西', ({ then, and }) => {
    then('離得還遠，手在身邊', () => { expect(comingUp(2, 1)).toBeNull() })
    and('快到了、還沒轉過來，手先抬到胸前', () => { expect(comingUp(0.8, 0.1)).toBe('ready'); expect(comingUp(0, 0.5)).toBe('ready') })
    and('轉過來了就伸到袋子上面', () => { expect(comingUp(0.3, 0.97)).toBe('over'); expect(comingUp(0, 1)).toBe('over') })
  })

  scenario('空袋子沒有東西可以拿', ({ then }) => {
    then('不會抓到空氣裡的某一點', () => { expect(takeHold([], [], ME, ACROSS, GAP)).toBeNull(); expect(GRIP_IN).toBeGreaterThan(0) })
  })
})
