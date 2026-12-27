import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import {
  BOWL_ACROSS, CLEAR_MOST, DISH_ACROSS, FOOT_EDGE, OBON_EDGE, OBON_FIG, OBON_IN, OBON_OUT, OBON_RIM, OBON_SETS, PUT_CLEAR, bowlWithPlate, bowlsGoWith,
  clearLay, clearLoad, footIn, roomFor, homeBowlSpot, homeRengeSpot, obonDown, pairSpot, pairSpots, plateLies, plateSpot, setSpot, withDish, type DishKind, type OnObon,
} from '@/game/service/obon'
import { PLATE_DIMS, PLATE_FOOT, offPlate, plateReach, type PlateKind } from '@/game/service/plateSize'
import { readFileSync } from 'node:fs'
import { SEAT_PITCH } from '@/shops/grill/bar'
import * as THREE from 'three'
import { rimmedOblong, rimmedTray } from '@/scene/people/trayGeometry'
import { STAFF_SCALE } from '@/shops/grill/guestbar/fixedSizes'

// (staffPoses' TRAY_SETS, read off its source: importing it brings in the shop's rooms, which need a page; STAFF_SCALE from fixedSizes, which
// imports nothing (item 1524))
const POSES = readFileSync('src/shops/grill/guestbar/staffPoses.ts', 'utf8')
const TRAY_SETS = Number(/export const TRAY_SETS = (\d+)/.exec(POSES)![1])

// (a round plate's edge over what it stands on: blender/tableware.py's ROUND_PROFILE)
const ROUND_LIFT = Number(/ROUND_PROFILE = \[.*\(0\.0010, (0\.\d+)\)\]/.exec(readFileSync('blender/tableware.py', 'utf8'))![1])

// (item 1420: the servers' tray an oblong お盆; what's carried on it lies on its floor, inside its rim, nothing over anything else)

// (item 1831: the plates made to the food, the long one and the platter longer than the tray: their feet stand on its floor, their ends reach
// out over its low rim, clear of it)

/** what lies on the tray: a plate; a round thing (a bowl) by its middle and how far across it is, or an oblong (the omurice's oval plate, a
 * pair of chopsticks) by its middle and its size across and out */
type Lies = { name: string; at: OnObon; kind?: PlateKind; round?: number; box?: readonly [number, number] }
const KINDS: PlateKind[] = ['long', 'round', 'mame', 'wide']
const plate = (kind: PlateKind, at: OnObon): Lies => ({ name: `${kind} plate`, at, kind })
const bowl = (kind: 'rice' | 'soup', at: OnObon): Lies => ({ name: `${kind} bowl`, at, round: BOWL_ACROSS[kind] })
const DISHES: Record<DishKind, (at: OnObon) => Lies> = {
  plate: (at: OnObon): Lies => ({ name: 'dish plate', at, round: DISH_ACROSS.plate }),
  omurice: (at: OnObon): Lies => ({ name: 'omurice', at, box: DISH_ACROSS.omurice }),
  bowl: (at: OnObon): Lies => ({ name: 'dish bowl', at, round: DISH_ACROSS.bowl }),
}
/** a plate with corners stands on a foot a little in from its edge, and what's out past that is higher than the tray's rim */
const cornered = (k?: PlateKind) => k === 'long' || k === 'wide'
/** how far what stands on the tray's floor reaches from its middle across and out (a plate with corners: its foot) */
const foot = (l: Lies): [number, number] => {
  if (l.kind) { const [a, b] = plateLies(l.kind), c = cornered(l.kind) ? PLATE_FOOT.in : 0; return [a / 2 - c, b / 2 - c] }
  return l.box ? [l.box[0] / 2, l.box[1] / 2] : [l.round! / 2, l.round! / 2]
}
/** how far it is inside the rim at the least (below 0: over it) */
function insideBy(l: Lies) {
  const [a, b] = foot(l)
  return Math.min(OBON_IN.w / 2 - (Math.abs(l.at.s) + a), OBON_IN.d / 2 - (Math.abs(l.at.fw) + b))
}
/** how far apart two things lie at the closest, seen from above (below 0: one's over the other) */
function apart(p: Lies, q: Lies): number {
  if (q.kind && !p.kind) return apart(q, p)
  if (p.kind) {
    // (all round the other's edge, how far each point of it is off the plate)
    let least = Infinity
    for (let i = 0; i < 720; i++) {
      const t = (i / 720) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t)
      const r = q.kind ? plateReach(q.kind, c, s) : q.round ? q.round / 2 : Math.min(q.box![0] / 2 / Math.max(1e-9, Math.abs(c)), q.box![1] / 2 / Math.max(1e-9, Math.abs(s)))
      least = Math.min(least, offPlate(p.kind, q.at.s + r * c - p.at.s, -(q.at.fw + r * s - p.at.fw)))
    }
    return least
  }
  if (p.round && q.round) return Math.hypot(p.at.s - q.at.s, p.at.fw - q.at.fw) - (p.round + q.round) / 2
  const pa = foot(p), qa = foot(q)
  if (p.box && q.box) return Math.max(Math.abs(p.at.s - q.at.s) - pa[0] - qa[0], Math.abs(p.at.fw - q.at.fw) - pa[1] - qa[1])
  const box = p.box ? p : q, c = p.box ? q : p, [a, b] = foot(box)
  const ds = Math.max(0, Math.abs(c.at.s - box.at.s) - a), dfw = Math.max(0, Math.abs(c.at.fw - box.at.fw) - b)
  return Math.hypot(ds, dfw) - c.round! / 2
}
function allFit(load: Lies[]) {
  for (const l of load) expect(insideBy(l), `${l.name} inside the rim`).toBeGreaterThanOrEqual((cornered(l.kind) ? FOOT_EDGE : OBON_EDGE) - 1e-9)
  for (let i = 0; i < load.length; i++) for (let j = i + 1; j < load.length; j++) {
    expect(apart(load[i], load[j]), `${load[i].name} and ${load[j].name} apart`).toBeGreaterThanOrEqual(0.002)
  }
}

feature('外場的托盤（お盆）', () => {
  scenario('托盤畫出來的大小跟擺東西用的一樣', ({ given, then }) => {
    given('人物手上的お盆，量它的內緣（扣掉邊框，乘上員工的比例）', () => {})
    then('內緣與外緣都跟擺東西用的差不到 2 公釐', () => {
      expect(Math.abs((OBON_FIG.w - 2 * OBON_FIG.t) * STAFF_SCALE - OBON_IN.w)).toBeLessThan(0.002)
      expect(Math.abs((OBON_FIG.d - 2 * OBON_FIG.t) * STAFF_SCALE - OBON_IN.d)).toBeLessThan(0.002)
      expect(Math.abs(OBON_FIG.w * STAFF_SCALE - OBON_OUT.w)).toBeLessThan(0.002)
      expect(Math.abs(OBON_FIG.d * STAFF_SCALE - OBON_OUT.d)).toBeLessThan(0.002)
      expect(OBON_SETS).toBe(TRAY_SETS)
    })
  })

  scenario('長角皿、大皿比托盤長：腳站在托盤裡，兩端伸出去，高過托盤的邊', ({ then, and }) => {
    then('盤腳離托盤邊至少 2 公釐，盤子兩端比托盤的邊高', () => {
      for (const k of KINDS.filter(cornered)) { expect(insideBy(plate(k, { s: 0, fw: 0 })), k).toBeGreaterThanOrEqual(FOOT_EDGE); expect(PLATE_FOOT.up, k).toBeGreaterThan(OBON_RIM) }
    })
    and('兩端各伸出不到 3 公分', () => { for (const k of KINDS) expect(plateLies(k)[0] / 2 - OBON_OUT.w / 2, k).toBeLessThan(0.03) })
    and('橫躺在托盤上（長邊沿托盤的寬）', () => { for (const k of KINDS.filter(cornered)) { const [across, out] = plateLies(k); expect(across).toBeGreaterThan(out) } })
  })

  scenario('一份烤物連飯、味噌湯一起端出去：都在托盤裡、互不重疊', ({ given, then, and }) => {
    const loads: Lies[][] = []
    given('長角皿、丸皿、豆皿，各配飯和湯、只有飯、只有湯', () => {
      for (const k of KINDS.filter(bowlsGoWith)) for (const [rice, soup] of [[true, true], [true, false], [false, true]]) {
        const l = [plate(k, plateSpot(k, true))]
        if (rice) l.push(bowl('rice', bowlWithPlate('rice', k)))
        if (soup) l.push(bowl('soup', bowlWithPlate('soup', k)))
        loads.push(l)
      }
      expect(loads).toHaveLength(9)
    })
    then('每一樣都在托盤邊裡面，彼此至少隔 2 公釐', () => { for (const l of loads) allFit(l) })
    and('長角皿、豆皿在遠半邊、碗在近半邊，飯在左、湯在右，跟放到客人面前一樣；丸皿在左、碗在右', () => {
      for (const k of ['long', 'mame'] as PlateKind[]) { expect(plateSpot(k, true).fw, k).toBeGreaterThan(0); expect(bowlWithPlate('rice', k).fw, k).toBeLessThan(0); expect(bowlWithPlate('rice', k).s, k).toBeLessThan(bowlWithPlate('soup', k).s) }
      expect(plateSpot('round', true).s).toBeLessThan(0); expect(bowlWithPlate('rice', 'round').s).toBeGreaterThan(0)
    })
    and('大皿佔滿整個托盤：碗另外端一趟', () => { expect(bowlsGoWith('wide')).toBe(false); expect(plateSpot('wide', true)).toEqual({ s: 0, fw: 0 }) })
  })

  scenario('烤物單獨端出去：放在托盤中間', ({ then }) => {
    then('每一種盤子都在托盤裡', () => { for (const k of KINDS) { expect(plateSpot(k, false)).toEqual({ s: 0, fw: 0 }); allFit([plate(k, plateSpot(k, false))]) } })
  })

  scenario('兩位客人的烤物都好了：放得下就一趟一起端', ({ given, then, and }) => {
    const pairs: [PlateKind, PlateKind][] = []
    given('每一種兩盤的配法', () => { for (const a of KINDS) for (const b of KINDS) pairs.push([a, b]) })
    then('長配長、圓配圓、小盤配長的圓的小的都放得下；大皿佔滿托盤，長的跟圓的並不下，各端一趟', () => {
      for (const [a, b] of pairs) {
        const no = a === 'wide' || b === 'wide' || (a === 'long' && b === 'round') || (a === 'round' && b === 'long')
        expect(pairSpots(a, b) === null, `${a} ${b}`).toBe(no)
      }
    })
    and('兩盤的腳都站在托盤裡，彼此至少隔 2 公釐，盤緣伸出托盤不到 2 公分、比托盤的邊高', () => {
      for (const [a, b] of pairs) {
        const at = pairSpots(a, b)
        if (!at) continue
        const two = [plate(a, at[0]), plate(b, at[1])]
        expect(apart(two[0], two[1]), `${a} ${b} apart`).toBeGreaterThanOrEqual(0.002)
        for (const l of two) {
          const [w, d] = plateLies(l.kind!), f = footIn(l.kind!), s = Math.abs(l.at.s) + w / 2, fw = Math.abs(l.at.fw) + d / 2
          expect(s - f, `${a} ${b} foot across`).toBeLessThanOrEqual(OBON_IN.w / 2 - FOOT_EDGE + 1e-9)
          expect(fw - f, `${a} ${b} foot out`).toBeLessThanOrEqual(OBON_IN.d / 2 - FOOT_EDGE + 1e-9)
          expect(Math.max(s - OBON_OUT.w / 2, fw - OBON_OUT.d / 2), `${a} ${b} over`).toBeLessThan(0.02)
        }
      }
      expect(ROUND_LIFT).toBeGreaterThan(OBON_RIM)
    })
    and('伸向肚子那一邊的不到 1 公分', () => {
      for (const [a, b] of pairs) for (const [i, k] of [a, b].entries()) { const at = pairSpots(a, b); if (at) expect(-at[i].fw + plateLies(k)[1] / 2 - OBON_OUT.d / 2, `${a} ${b}`).toBeLessThan(0.01) }
    })
  })

  scenario('只端飯湯或廚房的菜：一位客人的放中間一排，兩位的各佔托盤一半', ({ given, then }) => {
    const loads: Lies[][] = []
    type Set = (nth: number, n: number) => Lies[]
    const sets: Record<string, Set> = {
      riceSoup: (nth, n) => [bowl('rice', setSpot('rice', nth, n)), bowl('soup', setSpot('soup', nth, n))],
      rice: (nth, n) => [bowl('rice', setSpot('rice', nth, n))],
      soup: (nth, n) => [bowl('soup', setSpot('soup', nth, n))],
      dishPlate: (nth, n) => [DISHES.plate(setSpot('dish', nth, n))],
      omurice: (nth, n) => [DISHES.omurice(setSpot('dish', nth, n))],
      dishBowl: (nth, n) => [DISHES.bowl(setSpot('dish', nth, n))],
    }
    given('一位的每一種，兩位的每一種配法', () => {
      for (const a of Object.values(sets)) loads.push(a(0, 1))
      for (const a of Object.values(sets)) for (const b of Object.values(sets)) loads.push([...a(0, 2), ...b(1, 2)])
    })
    then('每一樣都在托盤邊裡面，彼此至少隔 2 公釐', () => { for (const l of loads) allFit(l) })
  })

  scenario('收盤：一趟最多收三位，盤子由大到小疊一疊，碗套著放在旁邊', ({ given, then, and }) => {
    /** every round of one to three plates, the biggest first, as clearLoad puts them */
    const ORDER: PlateKind[] = ['wide', 'long', 'round', 'mame'], rounds: PlateKind[][] = []
    given('一到三位的每一種盤子組合', () => {
      for (let a = 0; a < 4; a++) { rounds.push([ORDER[a]]); for (let b = a; b < 4; b++) { rounds.push([ORDER[a], ORDER[b]]); for (let c = b; c < 4; c++) rounds.push([ORDER[a], ORDER[b], ORDER[c]]) } }
      expect(rounds).toHaveLength(4 + 10 + 20)
    })
    then('放得下的每一種：最下面的盤子在托盤裡，碗不碰到任何一個盤子，也不碰在一起', () => {
      for (const kinds of rounds) for (const bowls of [true, false]) {
        const lay = clearLay(kinds, bowls), name = `${kinds.join('+')}${bowls ? ' + bowls' : ''}`
        if (!lay) continue
        const stack = kinds.map((k, i) => plate(k, i ? lay.rest : lay.first))
        expect(insideBy(stack[0]), name).toBeGreaterThanOrEqual((cornered(kinds[0]) ? FOOT_EDGE : OBON_EDGE) - 1e-9)
        if (!bowls) continue
        const two = [bowl('rice', lay.rice), bowl('soup', lay.soup)]
        expect(apart(two[0], two[1]), `${name}: the bowls`).toBeGreaterThanOrEqual(0.002)
        // (on the platter their feet, 6 cm across, stand on its floor inside its lip, their rims no farther out than the tray's; else on the tray's,
        // clear of the plate)
        for (const b of two) {
          if (lay.onPlate) { expect(offPlate('wide', b.at.s, -b.at.fw) + 0.03, `${name}: ${b.name} on the platter`).toBeLessThan(-0.008); expect(insideBy(b), `${name}: ${b.name}`).toBeGreaterThanOrEqual(-0.005) }
          else { expect(insideBy(b), `${name}: ${b.name}`).toBeGreaterThanOrEqual(OBON_EDGE - 1e-9); expect(apart(stack[0], b), `${name}: ${b.name}`).toBeGreaterThanOrEqual(0.002) }
          for (const s of stack.slice(1)) expect(apart(s, b), `${name}: ${b.name} and ${s.name}`).toBeGreaterThanOrEqual(0.002)
        }
      }
    })
    and('疊在上面的，中心落在下面那個盤子裡（不會翻下來）', () => {
      for (const kinds of rounds) {
        const lay = clearLay(kinds, true) ?? clearLay(kinds, false)!
        for (let i = 1; i < kinds.length; i++) { const under = i > 1 ? lay.rest : lay.first; expect(offPlate(kinds[i - 1], lay.rest.s - under.s, under.fw - lay.rest.fw), kinds.join('+')).toBeLessThan(-0.02) }
      }
    })
    and('一趟收幾位，看托盤放得下幾位：三位的丸皿一趟，兩個大皿連碗要分兩趟', () => {
      const load = (kinds: PlateKind[], bowls = true) => clearLoad(kinds.map((k, i) => ({ k, i })), (r) => r.k, () => bowls).map((r) => r.k)
      expect(load(['round', 'mame', 'round'])).toEqual(['round', 'round', 'mame']); expect(CLEAR_MOST).toBe(3)
      expect(load(['round', 'long', 'round', 'mame'])).toHaveLength(3); expect(load(['mame', 'long', 'round'])).toEqual(['long', 'round', 'mame'])
      expect(load(['wide', 'wide'])).toEqual(['wide'])
    })
    and('收店時沿路多收一位：不比托盤上的大、放上去原本的東西不用挪，才順手收', () => {
      expect(roomFor(['long'], true, 'long', true)).toBe(true)
      expect(roomFor(['long'], true, undefined, true)).toBe(true)
      expect(roomFor(['round'], true, 'long', true)).toBe(false)
      expect(roomFor(['wide', 'round'], true, 'wide', true)).toBe(false)
      // (whatever it lets on, those already there stay where they are)
      const spots = (kinds: PlateKind[], bowls: boolean) => { const l = clearLay(kinds, bowls)!; return { plates: kinds.map((_, i) => (i ? l.rest : l.first)), bowls: bowls ? [l.rice, l.soup] : [] } }
      for (const a of KINDS) for (const b of [null, ...KINDS]) for (const kind of KINDS) for (const was of [true, false]) for (const its of [true, false]) {
        const kinds = b ? [a, b] : [a]
        if (!clearLay(kinds, was) || !roomFor(kinds, was, kind, its)) continue
        const before = spots(kinds, was), after = spots([...kinds, kind], was || its)
        expect(after.plates.slice(0, kinds.length)).toEqual(before.plates)
        if (was) expect(after.bowls).toEqual(before.bowls)
      }
    })
    and('最急的那一位一定先收', () => { for (const k of KINDS) expect(clearLoad([k, 'wide', 'wide'] as PlateKind[], (x) => x, () => true)).toContain(k) })
  })

  scenario('洗好的碗、筷子、湯匙端回碗櫃：都在托盤裡，互不重疊', ({ then, and }) => {
    // (a pair lying out along the tray: its two sticks 6.8 mm thick, 7.5 mm either side of its line, 22 cm long)
    const pair = (k: number): Lies => ({ name: `pair ${k}`, at: pairSpot(k), box: [0.0218, 0.22] as const }), bowls = [bowl('rice', homeBowlSpot('rice')), bowl('soup', homeBowlSpot('soup'))]
    then('碗在近半邊、湯匙橫放在遠半邊一支接一支', () => {
      const renge = [0, 1, 2].map((k): Lies => ({ name: `renge ${k}`, at: homeRengeSpot(k), box: [0.124, 0.034] as const }))
      allFit([...bowls, ...renge])
      for (const k of [0, 1]) for (const r of renge) expect(apart(pair(k), r)).toBeGreaterThanOrEqual(0.002)
    })
    and('筷子沿著托盤兩側，在托盤邊裡面，不碰到碗；第三雙疊在第一雙上', () => {
      for (const k of [0, 1]) {
        expect(insideBy(pair(k)), `pair ${k} in the rim`).toBeGreaterThanOrEqual(0.0019)
        for (const b of bowls) expect(apart(pair(k), b), `pair ${k} and ${b.name}`).toBeGreaterThanOrEqual(0.0015)
      }
      expect(pairSpot(2).s).toBe(pairSpot(0).s); expect(pairSpot(2).layer).toBe(1)
    })
  })

  scenario('廚房的菜跟烤物一起端：放得下就並排或前後擺，放不下就先端烤物、菜再端一趟', ({ then, and }) => {
    then('一起端的每一種都在托盤裡、互不重疊', () => {
      for (const k of KINDS) for (const d of ['plate', 'omurice', 'bowl'] as DishKind[]) {
        const w = withDish(k, d)
        if (w) allFit([plate(k, w.plate), DISHES[d](w.dish)])
      }
    })
    and('丸皿、豆皿配哪一道都放得下；長角皿只放得下湯碗；大皿自己一趟', () => {
      for (const k of ['round', 'mame'] as PlateKind[]) for (const d of ['plate', 'omurice', 'bowl'] as DishKind[]) expect(withDish(k, d), `${k}+${d}`).not.toBeNull()
      expect(withDish('long', 'bowl')).not.toBeNull(); expect(withDish('long', 'plate')).toBeNull(); expect(withDish('long', 'omurice')).toBeNull()
      for (const d of ['plate', 'omurice', 'bowl'] as DishKind[]) expect(withDish('wide', d), `wide+${d}`).toBeNull()
    })
  })

  scenario('收盤時托盤放在吧台上：兩張墊紙中間，不蓋到墊紙，放得進空檔就整個在吧台上', ({ given, then, and }) => {
    // (both counters as they're drawn (tests/e2e/_edge1420.mjs): their tops from 0.338 before a place's middle, the places SEAT_PITCH apart (item 1965); a counter laid out wider,
    // 0.98, for where the tray goes whole in the gap; the papers 0.57 across, 1.25 cm off the place's middle, their near edge 0.107 before it)
    const PAPER = [-0.2975, 0.2725] as const, NEAR = -0.107
    const COUNTERS = [{ pitch: 0.9833, edge: -0.298 }, { pitch: SEAT_PITCH, edge: -0.338 }]
    const downs: { c: (typeof COUNTERS)[number]; side: 1 | -1; at: ReturnType<typeof obonDown> }[] = []
    given('兩條吧台，往左、往右兩邊', () => {
      for (const c of COUNTERS) for (const side of [1, -1] as const) downs.push({ c, side, at: obonDown(side, c.pitch, c.edge, PAPER, NEAR) })
    })
    then('托盤不蓋到這一位與隔壁的墊紙', () => {
      for (const { c, side, at } of downs) {
        const lo = at.along - OBON_OUT.w / 2, hi = at.along + OBON_OUT.w / 2, far = at.lay + OBON_OUT.d / 2
        const mineEnd = side > 0 ? PAPER[1] : PAPER[0], theirs = side > 0 ? c.pitch + PAPER[0] : -c.pitch + PAPER[1]
        const overPapers = side > 0 ? lo < mineEnd || hi > theirs : hi > mineEnd || lo < theirs
        if (overPapers) expect(far, `side ${side} pitch ${c.pitch}`).toBeLessThanOrEqual(NEAR - PUT_CLEAR + 1e-9)
      }
    })
    and('空檔夠寬就整個在吧台上；現在的十個座位放不下：伸出吧台邊不到它深度的五分之一', () => {
      for (const { c, at } of downs) {
        if (c.pitch > 0.9) expect(at.over).toBe(0)
        expect(at.over).toBeLessThan(OBON_OUT.d / 5)
        expect(at.lay - OBON_OUT.d / 2).toBeLessThan(c.edge + 0.06)
      }
    })
    and('最後一位旁邊沒有隔壁：放在墊紙外面', () => {
      const at = obonDown(1, null, -0.298, PAPER, NEAR)
      expect(at.along - OBON_OUT.w / 2).toBeGreaterThanOrEqual(PAPER[1])
    })
  })
  scenario('托盤的模型：外緣尺寸對、每一面都朝外、三角形跟原本的圓托盤一樣多', ({ given, then, and }) => {
    let g: THREE.BufferGeometry
    given('照人物手上的尺寸做出來（邊高 1.55 公分、厚 6 公釐）', () => { g = rimmedOblong(OBON_FIG.w, OBON_FIG.d, OBON_FIG.h, OBON_FIG.t, OBON_FIG.corner) })
    then('外緣的長、寬、高跟設定的一樣', () => {
      g.computeBoundingBox()
      const b = g.boundingBox!
      expect(b.max.x - b.min.x).toBeCloseTo(OBON_FIG.w, 6)
      expect(b.max.z - b.min.z).toBeCloseTo(OBON_FIG.d, 6)
      expect(b.min.y).toBeCloseTo(0, 6)
      expect(b.max.y).toBeCloseTo(OBON_FIG.h, 6)
    })
    and('是封閉的實心，面都朝外（體積為正，跟底板加一圈邊算出來的差不到一成）', () => {
      const p = g.getAttribute('position'), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
      let vol = 0
      for (let i = 0; i < p.count; i += 3) {
        a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2)
        vol += a.dot(b.clone().cross(c)) / 6
      }
      const { w, d, t, corner } = OBON_FIG
      const area = w * d - (4 - Math.PI) * corner * corner, rim = 2 * (w + d) * t * (OBON_FIG.h - t)
      expect(vol).toBeGreaterThan(0)
      expect(Math.abs(vol - (area * t + rim)) / (area * t + rim)).toBeLessThan(0.1)
    })
    and('三角形數跟圓托盤一樣（156），底面與托盤面是一格一格的梯子，沒有從中心放射的扇形', () => {
      expect(g.getAttribute('position').count / 3).toBe(rimmedTray(0.1, 0.02, 0.006).getAttribute('position').count / 3)
    })
  })
})
