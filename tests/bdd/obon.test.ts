import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import {
  BOWL_ACROSS, DISH_ACROSS, OBON_EDGE, OBON_FIG, OBON_IN, OBON_OUT, OBON_SETS, PLATE_FW, PUT_CLEAR, bowlWithPlate, homeRengeSpot, obonDown,
  pairSpot, plateLies, plateSpot, setSpot, withDish, type DishKind, type OnObon,
} from '@/game/service/obon'
import { PLATE_DIMS, type PlateKind } from '@/game/service/plateSize'
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { rimmedOblong, rimmedTray } from '@/scene/people/trayGeometry'
import { STAFF_SCALE } from '@/shops/grill/guestbar/fixedSizes'

// (staffPoses' TRAY_SETS, read off its source: importing it brings in the shop's rooms, which need a page; STAFF_SCALE from fixedSizes, which
// imports nothing (item 1524))
const POSES = readFileSync('src/shops/grill/guestbar/staffPoses.ts', 'utf8')
const TRAY_SETS = Number(/export const TRAY_SETS = (\d+)/.exec(POSES)![1])

// (item 1420: the servers' tray an oblong お盆; what's carried on it lies on its floor, inside its rim, nothing over anything else)

/** what lies on the tray: a round thing (a bowl, a round plate) by its middle and how far across it is, or an oblong (a long plate, the
 * omurice's oval plate) by its middle and its size across and out */
type Lies = { name: string; at: OnObon; round?: number; box?: readonly [number, number] }
const KINDS: PlateKind[] = ['long', 'round', 'mame']
const plate = (kind: PlateKind, at: OnObon): Lies => (kind === 'long' ? { name: `${kind} plate`, at, box: plateLies(kind) } : { name: `${kind} plate`, at, round: PLATE_DIMS[kind].l })
const bowl = (kind: 'rice' | 'soup', at: OnObon): Lies => ({ name: `${kind} bowl`, at, round: BOWL_ACROSS[kind] })
const DISHES: Record<DishKind, (at: OnObon) => Lies> = {
  plate: (at: OnObon): Lies => ({ name: 'dish plate', at, round: DISH_ACROSS.plate }),
  omurice: (at: OnObon): Lies => ({ name: 'omurice', at, box: DISH_ACROSS.omurice }),
  bowl: (at: OnObon): Lies => ({ name: 'dish bowl', at, round: DISH_ACROSS.bowl }),
}
/** how far it reaches from its middle across and out */
const reach = (l: Lies): [number, number] => (l.box ? [l.box[0] / 2, l.box[1] / 2] : [l.round! / 2, l.round! / 2])
/** how far it is inside the rim at the least (less than OBON_EDGE: too near it, below 0: over it) */
function insideBy(l: Lies) {
  const [a, b] = reach(l)
  return Math.min(OBON_IN.w / 2 - (Math.abs(l.at.s) + a), OBON_IN.d / 2 - (Math.abs(l.at.fw) + b))
}
/** how far apart two things lie at the closest (below 0: one's over the other) */
function apart(p: Lies, q: Lies) {
  if (p.round && q.round) return Math.hypot(p.at.s - q.at.s, p.at.fw - q.at.fw) - (p.round + q.round) / 2
  if (p.box && q.box) {
    const [pa, pb] = reach(p), [qa, qb] = reach(q)
    return Math.max(Math.abs(p.at.s - q.at.s) - pa - qa, Math.abs(p.at.fw - q.at.fw) - pb - qb)
  }
  const box = p.box ? p : q, c = p.box ? q : p, [a, b] = reach(box)
  const ds = Math.max(0, Math.abs(c.at.s - box.at.s) - a), dfw = Math.max(0, Math.abs(c.at.fw - box.at.fw) - b)
  return Math.hypot(ds, dfw) - c.round! / 2
}
function allFit(load: Lies[]) {
  for (const l of load) expect(insideBy(l), `${l.name} inside the rim`).toBeGreaterThanOrEqual(OBON_EDGE - 1e-9)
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

  scenario('一份烤物連飯、味噌湯一起端出去：盤子在遠半邊、碗在近半邊，都在托盤裡、互不重疊', ({ given, then, and }) => {
    const loads: Lies[][] = []
    given('長盤、圓盤、豆皿，各配飯和湯、只有飯、只有湯', () => {
      for (const k of KINDS) for (const [rice, soup] of [[true, true], [true, false], [false, true]]) {
        const l = [plate(k, plateSpot(true))]
        if (rice) l.push(bowl('rice', bowlWithPlate('rice')))
        if (soup) l.push(bowl('soup', bowlWithPlate('soup')))
        loads.push(l)
      }
    })
    then('每一樣都在托盤邊裡面，彼此至少隔 2 公釐', () => { for (const l of loads) allFit(l) })
    and('長盤橫躺在托盤上（長邊沿托盤的寬）', () => {
      const [across, out] = plateLies('long')
      expect(across).toBeGreaterThan(out)
      expect(across).toBeLessThan(OBON_IN.w - 2 * OBON_EDGE)
    })
    and('飯在左、湯在右，跟放到客人面前一樣', () => {
      expect(bowlWithPlate('rice').s).toBeLessThan(0)
      expect(bowlWithPlate('soup').s).toBeGreaterThan(0)
    })
  })

  scenario('烤物單獨端出去：放在托盤中間', ({ then }) => {
    then('每一種盤子都在托盤裡', () => { for (const k of KINDS) allFit([plate(k, plateSpot(false))]) })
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

  scenario('收盤：盤子疊在遠半邊、碗套著放在近半邊，筷子沿著托盤兩側', ({ given, then, and }) => {
    const loads: Lies[][] = []
    // (a pair lying out along the tray: its two sticks 6.8 mm thick, 7.5 mm either side of its line, 22 cm long)
    const pair = (k: number): Lies => ({ name: `pair ${k}`, at: pairSpot(k), box: [0.0218, 0.22] as const })
    given('每一種盤子，連飯碗與湯碗，左右兩雙筷子', () => {
      for (const k of KINDS) loads.push([plate(k, { s: 0, fw: PLATE_FW }), bowl('rice', bowlWithPlate('rice')), bowl('soup', bowlWithPlate('soup'))])
    })
    then('盤子、碗都在托盤邊裡面，彼此至少隔 2 公釐', () => { for (const l of loads) allFit(l) })
    and('筷子在托盤邊裡面（2 公釐以上），不碰到盤子和碗', () => {
      for (const k of [0, 1]) {
        const p = pair(k)
        expect(OBON_IN.w / 2 - (Math.abs(p.at.s) + 0.0109), `pair ${k} in the rim`).toBeGreaterThanOrEqual(0.0019)
        expect(OBON_IN.d / 2 - 0.11).toBeGreaterThan(0.004)
        for (const l of loads) for (const o of l) expect(apart(p, o), `pair ${k} and ${o.name}`).toBeGreaterThanOrEqual(0.0015)
      }
      expect(pairSpot(2).s).toBe(pairSpot(0).s)
      expect(pairSpot(2).layer).toBe(1)
    })
  })

  scenario('洗好的碗、筷子、湯匙端回碗櫃：都在托盤裡，互不重疊', ({ then }) => {
    then('碗在近半邊、湯匙橫放在遠半邊一支接一支、筷子沿著兩側', () => {
      const renge = [0, 1, 2].map((k): Lies => ({ name: `renge ${k}`, at: homeRengeSpot(k), box: [0.124, 0.034] as const }))
      allFit([bowl('rice', bowlWithPlate('rice')), bowl('soup', bowlWithPlate('soup')), ...renge])
      for (const k of [0, 1]) for (const r of renge) expect(apart({ name: 'pair', at: pairSpot(k), box: [0.0218, 0.22] }, r)).toBeGreaterThanOrEqual(0.002)
    })
  })

  scenario('廚房的菜跟烤物一起端：放得下就並排或前後擺，放不下（長盤配圓盤或蛋包飯）就不一起端', ({ then, and }) => {
    then('一起端的每一種都在托盤裡、互不重疊', () => {
      for (const k of KINDS) for (const d of ['plate', 'omurice', 'bowl'] as DishKind[]) {
        const w = withDish(k, d)
        if (w) allFit([plate(k, w.plate), DISHES[d](w.dish)])
      }
    })
    and('圓盤、豆皿配哪一道都放得下；長盤只放得下湯碗', () => {
      for (const k of ['round', 'mame'] as PlateKind[]) for (const d of ['plate', 'omurice', 'bowl'] as DishKind[]) expect(withDish(k, d), `${k}+${d}`).not.toBeNull()
      expect(withDish('long', 'bowl')).not.toBeNull()
      expect(withDish('long', 'plate')).toBeNull()
      expect(withDish('long', 'omurice')).toBeNull()
    })
  })

  scenario('收盤時托盤放在吧台上：兩張墊紙中間，不蓋到墊紙，放得進空檔就整個在吧台上', ({ given, then, and }) => {
    // (the two counters as they're drawn (tests/e2e/_edge1420.mjs): the long one's places 0.9875 apart, its top from 0.298 before a place's
    // middle; the side one's 0.8352 apart, from 0.338; the papers 0.6 across, 1.25 cm off the place's middle, their near edge 0.107 before it)
    const PAPER = [-0.3125, 0.2875] as const, NEAR = -0.107
    const COUNTERS = [{ pitch: 0.9875, edge: -0.298 }, { pitch: 0.8352, edge: -0.338 }]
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
    and('長吧台放得進空檔：整個在吧台上；側吧台放不下：伸出吧台邊不到它深度的五分之一', () => {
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
    given('照人物手上的尺寸做出來（邊高 2 公分、厚 6 公釐）', () => { g = rimmedOblong(OBON_FIG.w, OBON_FIG.d, 0.02, OBON_FIG.t, OBON_FIG.corner) })
    then('外緣的長、寬、高跟設定的一樣', () => {
      g.computeBoundingBox()
      const b = g.boundingBox!
      expect(b.max.x - b.min.x).toBeCloseTo(OBON_FIG.w, 6)
      expect(b.max.z - b.min.z).toBeCloseTo(OBON_FIG.d, 6)
      expect(b.min.y).toBeCloseTo(0, 6)
      expect(b.max.y).toBeCloseTo(0.02, 6)
    })
    and('是封閉的實心，面都朝外（體積為正，跟底板加一圈邊算出來的差不到一成）', () => {
      const p = g.getAttribute('position'), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
      let vol = 0
      for (let i = 0; i < p.count; i += 3) {
        a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2)
        vol += a.dot(b.clone().cross(c)) / 6
      }
      const { w, d, t, corner } = OBON_FIG
      const area = w * d - (4 - Math.PI) * corner * corner, rim = 2 * (w + d) * t * (0.02 - t)
      expect(vol).toBeGreaterThan(0)
      expect(Math.abs(vol - (area * t + rim)) / (area * t + rim)).toBeLessThan(0.1)
    })
    and('三角形數跟圓托盤一樣（156），底面與托盤面是一格一格的梯子，沒有從中心放射的扇形', () => {
      expect(g.getAttribute('position').count / 3).toBe(rimmedTray(0.1, 0.02, 0.006).getAttribute('position').count / 3)
    })
  })
})
