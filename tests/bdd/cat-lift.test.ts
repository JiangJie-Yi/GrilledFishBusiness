import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import {
  DROP_STEP, G, HOLD_HIGH, HOLD_LOW, LIFT_ROOM, SWING_ACC, besideRay, dropAt, holdAt, nearestSeen, onRay, rejoin, roomAt, swingStep, type CatRay, type HeldPoint,
  type Swing, type Unseen,
} from '@/game/world/catLift'

// (item 1376, the owner's, 2026-12-09: 「野貓可以手動拖曳，cursor會呈現手的符號」「就是另外設計過的那種」「可以把貓拎起來」)
// (a strip of earth from x 0 to 10, z 1 to 2 (the building's and the gravel's side z < 1, the road's z > 2), a pot on it at (5, 1.5), 0.2 round)
const POT = { x: 5, z: 1.5, r: 0.2 }
const earth = (x: number, z: number) => x >= 0 && x <= 10 && z >= 1 && z <= 2 && Math.hypot(x - POT.x, z - POT.z) > POT.r
// (the street seen low from out over the road: along it 100 pixels a unit across the screen, out toward the road only 40 up it)
const seenOf = (x: number, z: number): [number, number] => [100 * x, 500 - 40 * z]
const low: Unseen = (sx, sy, out) => { out.x = sx / 100; out.z = (500 - sy) / 40; return true }
/** where it's held after a few frames of the pointer held at `aim`: where it's to be (nearestSeen), carried there over the ground (holdAt) */
const follow = (from: { x: number; z: number }, aim: [number, number], frames = 6) => {
  let p = from
  const to = { x: 0, z: 0 }
  for (let i = 0; i < frames; i++) if (nearestSeen(earth, aim, low, to)) p = holdAt(earth, p, to)
  return p
}
const offBy = (p: { x: number; z: number }, aim: [number, number]) => { const s = seenOf(p.x, p.z); return Math.hypot(s[0] - aim[0], s[1] - aim[1]) }
// (flat ground; the pointer's ray from the eye through a point of the street; how far a point is off a ray)
const flat = () => 0
const rayTo = (eye: [number, number, number], at: [number, number, number]): CatRay => {
  const d = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]], n = Math.hypot(d[0], d[1], d[2])
  return { ox: eye[0], oy: eye[1], oz: eye[2], dx: d[0] / n, dy: d[1] / n, dz: d[2] / n }
}
const offRay = (r: CatRay, p: HeldPoint) => {
  const vx = p.x - r.ox, vy = p.y - r.oy, vz = p.z - r.oz, t = vx * r.dx + vy * r.dy + vz * r.dz
  return Math.hypot(vx - t * r.dx, vy - t * r.dy, vz - t * r.dz)
}

feature('野貓可以拎起來，拖到別處放下（第 1376 項）', () => {
  scenario('放在牠走得到的土上：就放在那裡', ({ given, then }) => {
    let p: ReturnType<typeof dropAt> = null
    given('在土的中間 (3, 1.5) 放手', () => { p = dropAt(earth, { x: 3, z: 1.5 }) })
    then('放在 (3, 1.5)', () => { expect(p).toEqual({ x: 3, z: 1.5 }) })
  })
  scenario('放在牠不能站的地方（碎石、屋前、花盆上）：放到最近牠能站的一點', ({ then, and }) => {
    then('在屋前的碎石上 (3, 0.7) 放手，放到土的邊上，旁邊留得下牠的身體', () => {
      const p = dropAt(earth, { x: 3, z: 0.7 })!
      expect(p.z).toBeGreaterThanOrEqual(1 + LIFT_ROOM - 1e-9)
      expect(Math.hypot(p.x - 3, p.z - 0.7)).toBeLessThan(0.3 + LIFT_ROOM + DROP_STEP + 1e-6)
      expect(roomAt(earth, p)).toBe(true)
    })
    and('在花盆上放手，放到花盆旁邊，不在花盆裡', () => {
      const p = dropAt(earth, { x: 5.05, z: 1.5 })!
      expect(Math.hypot(p.x - POT.x, p.z - POT.z)).toBeGreaterThan(POT.r + LIFT_ROOM - 1e-9)
      expect(Math.hypot(p.x - 5.05, p.z - 1.5)).toBeLessThan(POT.r + LIFT_ROOM + DROP_STEP)
    })
    and('附近都沒有牠能站的地方：不放下', () => { expect(dropAt(earth, { x: 3, z: -5 })).toBeNull() })
  })
  scenario('拎著走：碰到屋前就停在那裡，沿著邊滑過去，不會拖進牆裡或花盆裡', ({ then, and }) => {
    then('從 (3, 1.5) 往屋裡 (3, 0.5) 拖：停在土的邊上', () => {
      const p = holdAt(earth, { x: 3, z: 1.5 }, { x: 3, z: 0.5 })
      expect(p.x).toBeCloseTo(3, 6)
      expect(p.z).toBeGreaterThanOrEqual(1 + LIFT_ROOM - 1e-9)
      expect(p.z).toBeLessThan(1 + LIFT_ROOM + 0.01)
    })
    and('斜著往屋裡 (4, 0.5) 拖：沿著邊滑到 x 4', () => {
      const p = holdAt(earth, { x: 3, z: 1.5 }, { x: 4, z: 0.5 })
      expect(p.x).toBeCloseTo(4, 2)
      expect(p.z).toBeLessThan(1 + LIFT_ROOM + 0.01)
      expect(roomAt(earth, p)).toBe(true)
    })
    and('拖過花盆：停在花盆前，不穿過去', () => {
      const p = holdAt(earth, { x: 4.4, z: 1.5 }, { x: 5.6, z: 1.5 })
      expect(p.x).toBeLessThan(POT.x - POT.r - LIFT_ROOM + 1e-9)
      expect(p.x).toBeGreaterThan(POT.x - POT.r - LIFT_ROOM - 0.01)
    })
  })
  scenario('鏡頭低的時候指到牠不能去的地方：牠停在畫面上離游標最近、牠能待的地方，跟著游標走', ({ then, and }) => {
    then('指著牠走得到的地方 (3.6, 1.7)：就在游標下（差不到 1 像素）', () => {
      const aim = seenOf(3.6, 1.7), p = follow({ x: 3, z: 1.5 }, aim)
      expect(offBy(p, aim)).toBeLessThan(1)
      expect(roomAt(earth, p)).toBe(true)
    })
    and('指到外面的路上 (6, 2.6)：停在土的路邊、游標正下方（不是停在往那裡的半路上）', () => {
      const aim = seenOf(6, 2.6), p = follow({ x: 3, z: 1.5 }, aim)
      expect(p.x).toBeCloseTo(6, 1)
      expect(p.z).toBeGreaterThan(2 - LIFT_ROOM - 0.01)
      expect(roomAt(earth, p)).toBe(true)
      // (the nearest it can be on the screen: up the screen from its edge to the pointer, 40 pixels a unit)
      expect(offBy(p, aim)).toBeLessThan(40 * (2.6 - (2 - LIFT_ROOM)) + 1)
    })
    and('指著花盆：停在花盆邊上畫面離游標最近的地方（盆前），不在盆裡', () => {
      const aim = seenOf(5, 1.5), p = follow({ x: 4.5, z: 1.5 }, aim)
      // (its room looked at eight ways round it: clear of the pot by its room at least between two of those, cos 22.5 degrees of it)
      expect(Math.hypot(p.x - POT.x, p.z - POT.z)).toBeGreaterThan(POT.r + LIFT_ROOM * Math.cos(Math.PI / 8) - 1e-6)
      expect(offBy(p, aim)).toBeLessThan(40 * (POT.r + LIFT_ROOM) + 2)
    })
  })
  scenario('鏡頭低的時候按在牠身上（貼地）拎起來：吊在游標的射線上，或留在原來的遠近，不會被拉到路邊', ({ then, and }) => {
    const p: HeldPoint = { x: 0, y: 0, z: 0 }
    then('從路的上方 (3, 3, 4.5) 看，按在牠身上 (3, 0.3, 1.5)：吊在那條射線上，後頸離地在能吊的高度內，腳下是牠能站的土，取最靠近牠原來的那一點', () => {
      const ray = rayTo([3, 3, 4.5], [3, 0.3, 1.5])
      expect(onRay(earth, flat, ray, { x: 3, z: 1.5 }, p)).toBe(true)
      expect(offRay(ray, p)).toBeLessThan(1e-9)
      expect(p.y).toBeGreaterThanOrEqual(HOLD_LOW - 1e-9)
      expect(p.y).toBeLessThanOrEqual(HOLD_HIGH + 1e-9)
      expect(roomAt(earth, p)).toBe(true)
      // (the ray's at HOLD_LOW over the ground at z 4.5 - (3 - HOLD_LOW) / 0.9: the nearest to where it's held, a step of the ray on at most)
      const z = 4.5 - (3 - HOLD_LOW) / 0.9
      expect(p.z).toBeGreaterThanOrEqual(z - 1e-9)
      expect(p.z).toBeLessThan(z + 0.031)
    })
    and('鏡頭更低 (3, 1.2, 4.5)：射線經過土的上方時已經低過能吊的高度，沿射線吊不住', () => {
      expect(onRay(earth, flat, rayTo([3, 1.2, 4.5], [3, 0.3, 1.5]), { x: 3, z: 1.5 }, p)).toBe(false)
    })
    and('那就留在原來的遠近、吊在最低能吊的高度，左右跟著游標', () => {
      expect(besideRay(earth, flat, rayTo([3, 1.2, 4.5], [3, 0.3, 1.5]), { x: 3, z: 1.5 }, p)).toBe(true)
      expect(p.x).toBeCloseTo(3, 9); expect(p.z).toBeCloseTo(1.5, 9); expect(p.y).toBeCloseTo(HOLD_LOW, 9)
      expect(besideRay(earth, flat, rayTo([3, 1.2, 4.5], [4, 0.3, 1.5]), { x: 3, z: 1.5 }, p)).toBe(true)
      expect(p.x).toBeCloseTo(4, 9); expect(p.z).toBeCloseTo(1.5, 9); expect(p.y).toBeCloseTo(HOLD_LOW, 9)
    })
    and('游標在能吊的高度以上：不用這一步（照手的高度那一步）', () => {
      expect(besideRay(earth, flat, rayTo([3, 1.2, 4.5], [3, 1.0, 1.5]), { x: 3, z: 1.5 }, p)).toBe(false)
    })
  })
  scenario('拎著晃：手往前快速移動時身體往後盪，手停下來就慢慢盪回垂下的樣子', ({ given, when, then, and }) => {
    const rest = 1.15
    const s: Swing = { a: rest, v: 0 }
    let most = 0
    given('牠垂在手下面', () => { expect(s.a).toBe(rest) })
    when('手一直往前加速（每秒每秒 3）三秒', () => { for (let t = 0; t < 3; t += 1 / 60) { swingStep(s, 3, 1 / 60, rest); most = Math.max(most, Math.abs(s.a - rest)) } })
    then('身體往後盪，停在重力與加速度的角度', () => { expect(s.a).toBeCloseTo(rest - Math.atan(3 / G), 2) })
    and('盪過頭也不會轉一圈', () => { expect(most).toBeLessThan(2 * Math.atan(3 / G) + 1e-6) })
    when('手停下來兩秒半', () => { for (let t = 0; t < 2.5; t += 1 / 60) swingStep(s, 0, 1 / 60, rest) })
    then('回到垂下的樣子', () => { expect(Math.abs(s.a - rest)).toBeLessThan(0.05) })
    when('手猛地一甩（每秒每秒 200，滑鼠一下停住）', () => { for (let t = 0; t < 0.1; t += 1 / 60) swingStep(s, 200, 1 / 60, rest) })
    and('再放兩秒', () => { most = 0; for (let t = 0; t < 2; t += 1 / 60) { swingStep(s, 0, 1 / 60, rest); most = Math.max(most, Math.abs(s.a - rest)) } })
    then('盪得再大也不超過 45 度', () => { expect(most).toBeLessThan(Math.PI / 4) ; expect(Math.atan(SWING_ACC / G)).toBeLessThan(0.45) })
  })
  scenario('放下後接回原本的路：走到原路最近的一點接上，後面還沒做的停留照做', ({ given, then, and }) => {
    // (its way along the earth from (0, 1.5) to (10, 1.5), its stops at 2, 5 and 8 along it; at its second (5) when it's taken up: next 2)
    const way = [{ x: 0, z: 1.5 }, { x: 10, z: 1.5 }]
    let w: ReturnType<typeof rejoin> | null = null
    given('在 (6.5, 1.1) 放下（原路在 5 的地方被拎起來）', () => { w = rejoin(way, 5, [2, 5, 8], 2, { x: 6.5, z: 1.1 }, earth) })
    then('從放下的地方直走到原路上 6.5 那一點，接著往前走', () => {
      expect(w!.pts[0]).toEqual({ x: 6.5, z: 1.1 })
      expect(w!.pts[1].x).toBeCloseTo(6.5, 6)
      expect(w!.pts[1].z).toBeCloseTo(1.5, 6)
      expect(w!.pts[w!.pts.length - 1]).toEqual({ x: 10, z: 1.5 })
    })
    and('8 那一站照樣停，在新路上的 1.9（0.4 走回原路，再 1.5）', () => {
      expect(w!.first).toBe(2)
      expect(w!.stopAt).toHaveLength(1)
      expect(w!.stopAt[0]).toBeCloseTo(0.4 + 1.5, 6)
    })
  })
  scenario('原路最近的那一點中間隔著花盆：接到繞得過去的最近一點，不穿過花盆', ({ then }) => {
    const way = [{ x: 0, z: 1.5 }, { x: 10, z: 1.5 }]
    then('在花盆後面 (5, 1.1) 放下，接上的那一段不碰到花盆', () => {
      const w = rejoin(way, 2, [], 0, { x: 5, z: 1.1 }, earth)
      const a = w.pts[0], b = w.pts[1]
      for (let i = 0; i <= 40; i++) {
        const x = a.x + ((b.x - a.x) * i) / 40, z = a.z + ((b.z - a.z) * i) / 40
        expect(Math.hypot(x - POT.x, z - POT.z)).toBeGreaterThan(POT.r)
      }
      expect(b.z).toBeCloseTo(1.5, 6)
    })
  })
})
