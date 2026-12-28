import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { RING_AZ, RING_SLOTS, gapDeg } from '@/game/kitchen/fireSlots'
import { askDab, dabWaits, newDabs, NEXT_S, ROUND, roundOf, stepDabs, THROW, type DabHow } from '@/game/staff/dabs'
import { AIR, apart, doneIn, FAN, fanned, hopS, hopWay, goesWith, NEXT_TO, nextTo, offWith, RODS, RODS_MOST, SOON, twoPlaces, type Hop } from '@/game/kitchen/handful'

/** what's on a skewer, how far out from its rod by each 3 cm up from where it's held: the models' own, a chicken skewer, a horse mackerel, a fillet of salmon */
const STEP = 0.03, CHICKEN = [0, 0.02, 0.06, 0.055, 0.06, 0.045, 0.04, 0.055, 0.055, 0.055, 0.05, 0.04, 0.05, 0.045, 0.06], FISH = [0, 0.025, 0.05, 0.057, 0.071, 0.075, 0.076, 0.076, 0.077, 0.075, 0.071, 0.05, 0.04, 0.02],
  FILLET = [0, 0.02, 0.053, 0.06, 0.065, 0.067, 0.068, 0.066, 0.066, 0.06, 0.057, 0.05, 0.045, 0.033, 0.013]

feature('老闆一趟拿兩串：上火、取下（第 1965 項）', () => {
  scenario('一起上火的兩串，在火邊放在相鄰的兩個空位', ({ given, then, and, but }) => {
    given('火邊空著', (w) => { w.taken = new Set<number>() })
    then('兩個位置彼此相鄰，中間沒有別的位置', (w) => {
      const [a, b] = twoPlaces(w.taken)!
      expect(a).not.toBe(b)
      for (let k = 0; k < RING_SLOTS; k++) if (k !== a && k !== b) expect(gapDeg(RING_AZ[a], RING_AZ[k]) + gapDeg(RING_AZ[k], RING_AZ[b])).toBeGreaterThan(gapDeg(RING_AZ[a], RING_AZ[b]) + 1)
    })
    and('不管火邊已經有哪幾串，拿到的都是空著的、中間沒有站著別串的兩個位置', () => {
      for (let m = 0; m < 1 << RING_SLOTS; m++) {
        const taken = new Set(RING_AZ.map((_, k) => k).filter((k) => m & (1 << k))), two = twoPlaces(taken)
        if (!two) continue
        expect(taken.has(two[0]) || taken.has(two[1])).toBe(false)
        expect(gapDeg(RING_AZ[two[0]], RING_AZ[two[1]])).toBeLessThanOrEqual(NEXT_TO)
        expect(nextTo(two[0], two[1], taken)).toBe(true)
      }
    })
    but('只剩一個空位，或空著的兩個隔著別串，就一次一串', () => {
      expect(twoPlaces(new Set(RING_AZ.map((_, k) => k).filter((k) => k !== 3)))).toBeNull()
      const order = RING_AZ.map((_, k) => k).sort((x, y) => RING_AZ[x] - RING_AZ[y])
      expect(twoPlaces(new Set(order.filter((_, i) => i !== 2 && i !== 4)))).toBeNull()
    })
  })

  scenario('跟著第一串一起上火的，挑要烤的時間最接近的，之後好一起取下', ({ given, then, and, but }) => {
    given('輪到鮭魚，後面照順序等著雞肉串、柳葉魚、鰤魚、紅喉', (w) => {
      w.takes = (p: string) => ({ 鮭魚: 30, 雞肉串: 23, 柳葉魚: 15, 鰤魚: 30, 紅喉: 30 })[p]!
      w.rest = ['雞肉串', '柳葉魚', '鰤魚', '紅喉']
    })
    then('帶跟它烤一樣久的鰤魚；一樣久的照點單的先後', (w) => { expect(goesWith('鮭魚', w.rest, w.takes)).toBe('鰤魚') })
    and('沒有一樣久的，帶最接近的', (w) => { expect(goesWith('鮭魚', ['柳葉魚', '雞肉串'], w.takes)).toBe('雞肉串') })
    but('後面沒有別串，就只拿這一串', (w) => { expect(goesWith('鮭魚', [], w.takes)).toBeUndefined() })
  })

  scenario('取下時，旁邊那串也好了、或差不到一秒，就一起拿', ({ given, then, but, and }) => {
    given('旁邊三串：一串好了，一串再半秒好，一串還要五秒', (w) => {
      w.on = [{ id: 'done', r: 1.02 }, { id: 'soon', r: 0.95 }, { id: 'later', r: 0.5 }]
      w.left = (p: { r: number }) => doneIn(p.r, 1, 10); w.far = (p: { r: number }) => p.r
    })
    then('先帶好了的那串', (w) => { expect(offWith(w.on, w.left, w.far)).toBe(w.on[0]) })
    and('兩串都好了，帶烤得最久的（最快焦的）', (w) => { expect((offWith([...w.on, { id: 'over', r: 1.3 }], w.left, w.far) as { id: string }).id).toBe('over') })
    and('沒有好了的，帶馬上好的', (w) => { expect(offWith(w.on.slice(1), w.left, w.far)).toBe(w.on[1]) })
    but('還要五秒的不等，只拿手上這一串', (w) => { expect(doneIn(0.5, 1, 10)).toBeGreaterThan(SOON); expect(offWith(w.on.slice(2), w.left, w.far)).toBeUndefined() })
    and('沒有別串，也是只拿這一串', (w) => { expect(offWith([], w.left, w.far)).toBeUndefined() })
  })

  scenario('兩支鐵籤在夾子裡靠攏，串上的東西不碰在一起', ({ given, then, and }) => {
    given('雞肉串、整條魚、魚片', (w) => { w.all = [CHICKEN, FISH, FILLET] })
    then('夾著的地方兩支差三公分左右，最多不超過十二公分', (w) => {
      for (const a of w.all) for (const b of w.all) { const { gap } = fanned(a, b, STEP); expect(gap).toBeGreaterThanOrEqual(RODS); expect(gap).toBeLessThanOrEqual(RODS_MOST) }
    })
    and('一支往外斜一點，讓開另一支上的東西，不超過三十度', (w) => { for (const a of w.all) for (const b of w.all) { const { lean } = fanned(a, b, STEP); expect(lean).toBeLessThanOrEqual(FAN); expect(FAN).toBeLessThan(Math.PI / 6) } })
    and('兩串上的東西中間都還有空隙', (w) => {
      for (const a of w.all) for (const b of w.all) {
        const { gap, lean } = fanned(a, b, STEP), s = Math.sin(lean), c = Math.cos(lean)
        for (let i = 0; i < a.length; i++) {
          const x = (i + 0.5) * STEP, up = x * c + a[i] * s, t = b[Math.floor(up / STEP)] ?? 0
          if (t) expect(gap + x * s - a[i] * c - t).toBeGreaterThanOrEqual(AIR - 1e-9)
        }
      }
    })
    and('細的東西（蔥）不用斜那麼多', () => { const thin = [0, 0.012, 0.015, 0.015, 0.015]; expect(fanned(thin, thin, STEP).lean).toBeLessThan(fanned(FISH, FISH, STEP).lean); expect(apart([0.01], [0.01], STEP, 0)).toBeLessThan(RODS) })
  })

  scenario('夾著一串移到下一串旁邊：先離開、再過去、到了才靠上去', ({ given, when, then, and }) => {
    given('旁邊那串在 35 公分外，兩串加起來厚 16 公分、各寬 30 公分', (w) => {
      w.hop = { from: { x: 0, y: 0, z: 0 }, to: { x: 0.35, y: 0, z: 0.05 }, n: { x: 0, y: 0, z: 1 }, off: 0.16, up: 0.12, down: 0 } satisfies Hop
    })
    when('走這一段', (w) => { w.way = Array.from({ length: 101 }, (_, i) => hopWay(i / 100, w.hop, { x: 0, y: 0, z: 0 })) })
    then('從原來的地方出發，停在那串旁邊', (w) => { expect(w.way[0]).toEqual({ x: 0, y: 0, z: 0 }); for (const a of ['x', 'y', 'z'] as const) expect(w.way[100][a]).toBeCloseTo(w.hop.to[a], 6) })
    and('橫著移到兩串會碰到的地方以前，已經離開它們的厚度', (w) => { for (const p of w.way) if (p.x > 0.35 - 0.3 && p.x < 0.33) expect(p.z).toBeGreaterThan(0.13) })
    and('沒有一步是跳過去的', (w) => { for (let i = 1; i < 101; i++) expect(Math.hypot(w.way[i].x - w.way[i - 1].x, w.way[i].y - w.way[i - 1].y, w.way[i].z - w.way[i - 1].z)).toBeLessThan(0.02) })
    and('近的比遠的快，都比重新伸手、走一趟來得短', () => { expect(hopS(0.25)).toBeLessThan(hopS(0.6)); expect(hopS(1.2)).toBeLessThan(1) })
  })

  /** seasoning by itself, `s` a second to each: how far on, what landed on which, how long it took till his hand's empty */
  const hand = (near: (a: string, b: string) => boolean) => {
    const d = newDabs<string, string>(), lots: { on: string; share: number }[] = [], r = roundOf(0)
    const run = (most = 30) => { let t = 0; do { stepDabs(d, 1 / 60, true, 1, () => 'here', (one, share, _first, byHand) => { expect(byHand).toBe(true); lots.push({ on: one.on, share }) }, undefined, r, { holds: () => false, near }); t += 1 / 60 } while (d.now && t < most); return t }
    return { d, lots, run, ask: (on: string, kind = 'salt', how: DabHow = 'pinch') => askDab(d, on, kind, how, 1, 20), all: (on: string) => lots.filter((l) => l.on === on).reduce((n, l) => n + l.share, 0) }
  }
  const ALL = ROUND.reach + ROUND.dip + ROUND.over + ROUND.back + 1

  scenario('相鄰的幾串都在等鹽：抓一把，一次撒過去', ({ given, when, then, and, but }) => {
    const side: Record<string, number> = { 甲: 0, 乙: 1, 丙: 2, 丁: 5 }, h = hand((a, b) => Math.abs(side[a] - side[b]) === 1)
    given('火邊甲、乙、丙三串一個挨一個，丁在對面，都該撒鹽了', () => { for (const x of ['甲', '丙', '乙', '丁']) h.ask(x) })
    when('他抓起一把', () => { stepDabs(h.d, 1 / 60, true, 1, () => 'here', () => {}, undefined, roundOf(0), { holds: () => false, near: (a, b) => Math.abs(side[a] - side[b]) === 1 }) })
    then('這一把給甲、乙、丙；丁不在旁邊，等下一把', () => { expect([h.d.now!.on, ...h.d.now!.also!.map((x) => x.on)].sort()).toEqual(['丙', '乙', '甲'].sort()); expect(h.d.line.map((x) => x.on)).toEqual(['丁']); expect(dabWaits(h.d, '乙')).toBe(true) })
    and('四串都剛好一份，都是從他手上落的', () => { h.run(); for (const x of ['甲', '乙', '丙', '丁']) expect(h.all(x)).toBeCloseTo(1) })
    but('只有一串時，跟以前一樣久', () => { const one = hand(() => true); one.ask('甲'); expect(one.run()).toBeCloseTo(ALL, 1) })
  })
  scenario('三串一起撒，比一串一趟省一半以上的時間', ({ given, when, then }) => {
    const h = hand(() => true)
    given('三串挨著，都該撒鹽了', () => { for (const x of ['甲', '乙', '丙']) h.ask(x) })
    when('一把撒完', (w) => { w.t = h.run() })
    then('多一串只多花一點點', (w) => { expect(w.t).toBeCloseTo(ALL + 2 * THROW.each, 1); expect(w.t).toBeLessThan((3 * ALL) / 2) })
  })
  scenario('一排都要刷醬：沾一次順著刷過去，後面的各刷一趟就好', ({ given, when, then, and }) => {
    const h = hand(() => true)
    given('兩串雞肉都該刷醬了', () => { for (const x of ['甲', '乙']) h.ask(x, 'soy', 'brush') })
    when('一路刷完', (w) => { w.t = h.run() })
    then('第二串不用再回去沾，時間也短一些', (w) => { expect(w.t).toBeCloseTo(ALL + ROUND.over + NEXT_S, 1); expect(w.t).toBeLessThan(2 * ALL * 0.8) })
    and('兩串都剛好一份', () => { expect(h.all('甲')).toBeCloseTo(1); expect(h.all('乙')).toBeCloseTo(1) })
  })
})
