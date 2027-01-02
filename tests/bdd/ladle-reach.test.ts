import { expect, vi } from 'vitest'
import * as THREE from 'three'
import { RICE_BEATS, SOUP_BEATS, beatsLength } from '@/game/kitchen/sides'
import { GRILL_SCALE, KITCHEN_DROP } from '@/shops/grill/bar'
import { alongArm, AT_THE_POT, CARRYING, FILL_POT, FILLING, movedBy, NEAR_ENOUGH, newReach, POT_OFF, reachFor, type Placed } from '@/game/staff/shortArm'
import { BOWL_HELD, LADLE_SCALE, STIR_SIDE, ladleRest, riceFillPose, soupFillPose, type FillAt } from '@/shops/grill/kitchen/SideBowls'
import { feature, scenario } from './bdd'

// (item 2044, what was left of the owner's 「手臂還是會伸長，這部份老闆跟客人都有」) the rice and the soup filled with arms as short as they are: the ladle's grip was over their head and before
// their eyes, a third of their height past their arm, and their hands began and ended by their knees
vi.mock('@react-three/drei', () => ({ useGLTF: Object.assign(() => ({}), { preload: () => {} }), Html: () => null }))

const V = (...a: number[]) => new THREE.Vector3(a[0], a[1], a[2])
const FACE = V(0.8083, 0, -0.5888), RIGHT = V(0.5888, 0, 0.8083), GROUND = -KITCHEN_DROP / GRILL_SCALE, LOW = 0.576
/** the cooker and the pot as they stand in the shop (measured, the bar's frame) */
const RICE: FillAt = { top: V(0.0094, 0.7935, -1.7828), face: FACE, right: RIGHT, r: 0.2213, low: LOW, ground: GROUND, stand: V(-0.3827, 0, -1.4972), put: V(0.1838, LOW, -1.5432),
  paddle: { grip: V(-0.0184, 0.8136, -1.6061), q: new THREE.Quaternion(0.7558, -0.0508, 0.059, 0.6502) } }
const SOUP: FillAt = { top: V(-0.2088, 0.826, -2.0652), face: FACE, right: RIGHT, r: 0.1575, surface: 0.7863, floor: 0.6233, rimTop: 0.827, rimR: () => 0.1575, low: LOW, ground: GROUND,
  stand: V(-0.5927, 0, -1.7856), open: RIGHT.clone(), put: V(-0.3916, LOW, -2.3163) }
/** (the bowls: models/sidebowls.glb's ChawanBody and WanBody) */
const BOWL_R = 0.052
/** how big they're drawn there, their two shoulders in their own measure */
const U = 0.8225, UNIT: Placed = [U, 0, 0, 0, 0, U, 0, 0, 0, 0, U, 0, 0, 0, 0, 1], SHOULDERS = [{ x: -0.21, y: 0.47, z: 0 }, { x: 0.21, y: 0.47, z: 0 }]
/** their wrist with the hand's middle there, the right's (0) or the left's (1): over it as it hangs, behind it along the arm as it's out at something (shortArm's alongArm) */
const wrist = (p: { x: number; y: number; z: number }, i: number) => {
  const o = new THREE.Vector3(0, 0.062 * U, 0), s = SHOULDERS[i], R = alongArm({ x: s.x * U, y: s.y * U, z: s.z * U }, p, o, U, 1, { x: 1, y: 0, z: 0, a: 0 })
  return o.applyAxisAngle(V(R.x, R.y, R.z), R.a).add(V(p.x, p.y, p.z))
}
/** a place as they have it: to their left, up off the floor they're on, before them */
const own = (W: FillAt, p: THREE.Vector3) => { const d = p.clone().sub(W.stand); return { x: -d.dot(W.right), y: d.y - GROUND, z: d.dot(W.face) } }
type Row = { beat: string; short: number; high: number; low: number; clear: number; face: number }
/** how far their face (round, its middle over their neck) is off the outside of what they fill it from, its rim as high as it is */
const faceOff = (W: FillAt, q: ReturnType<typeof newReach>) => {
  const n = movedBy(q, UNIT, U, 0, 0.5, 0, { x: 0, y: 0, z: 0 }), a = q.lz * 0.35, c = own(W, W.top), up = n.y / U + 0.29 * Math.cos(a), far = Math.hypot(n.x - c.x, n.z + 0.29 * U * Math.sin(a) - c.z) / U - (W.r + 0.008) / U
  return (up > c.y / U ? Math.hypot(Math.max(0, far), up - c.y / U) : far) - 0.27
}
/** (item 2045) where they come to a stand for it: for the soup a little short of its place, up to it as they fill */
const stoodAt = (W: FillAt, rice: boolean): FillAt => (rice ? W : { ...W, stand: W.stand.clone().addScaledVector(W.face, -POT_OFF) })
const through = (W: FillAt, rice: boolean): Row[] => {
  const out: Row[] = [], B = stoodAt(W, rice)
  // (from just after they've let go of what they came with: where their hands were as they carried it is the walk's)
  for (let t = 0.06; t < beatsLength(rice ? RICE_BEATS : SOUP_BEATS); t += 0.02) {
    const P = rice ? riceFillPose(W, t) : soupFillPose(W, t), l = own(B, P.left), r = own(B, P.right), q = newReach()
    // (the two at once, as they are: each by itself was had, and the one on a bowl off to a side kept the other from the ladle)
    out.push({ beat: P.beat, short: reachFor(SHOULDERS, [wrist(r, 0), wrist(l, 1)], UNIT, U, rice ? FILLING : FILL_POT, q) / U, face: faceOff(B, q), high: Math.max(l.y, r.y) / U, low: Math.min(l.y, r.y) / U,
      clear: P.bowl && ['scoop', 'pat', 'dip', 'pour'].includes(P.beat) ? P.bowl.clone().sub(W.top).setY(0).length() - W.r - BOWL_R : 1 })
  }
  return out
}

feature('盛飯、盛湯：手短短的也握得到', () => {
  scenario('盛一碗飯、盛一碗湯，手都靠到飯匙、湯杓旁邊', ({ given, when, then, and }) => {
    let rows: Record<'飯' | '湯', Row[]>
    given('電鍋、湯鍋照店裡的位置擺著，人站在廚房的地板上', () => { expect(own(SOUP, SOUP.top).y / U).toBeCloseTo(0.907, 2); expect((LOW - GROUND) / U).toBeCloseTo(FILLING.top, 1) })
    when('一格一格做完整個動作', () => { rows = { 飯: through(RICE, true), 湯: through(SOUP, false) } })
    // (the pot's rim is as high as their nose: an arm's length short of it by half a palm, a palm at the worst. 0.15 to 0.27 of it on the average before item 2044)
    then('兩隻手同時算，平均差不到一個手掌', () => { for (const [k, most] of [['飯', 0.09], ['湯', 0.135]] as const) expect(rows[k].reduce((a, r) => a + r.short, 0) / rows[k].length, k).toBeLessThan(most) })
    and('最遠的那一下也在兩個手掌以內', () => { for (const k of ['飯', '湯'] as const) expect(Math.max(...rows[k].map((r) => r.short)), k).toBeLessThan(0.28) })
    and('手不會舉過頭頂，也不會垂到膝蓋以下', () => { for (const k of ['飯', '湯'] as const) { expect(Math.max(...rows[k].map((r) => r.high)), k).toBeLessThan(1.1); expect(Math.min(...rows[k].map((r) => r.low)), k).toBeGreaterThan(0.2) } })
  })
  scenario('湯鍋的鍋緣跟外場的眉毛一樣高：盛湯時臉不會伸進鍋子裡（第 2045 項）', ({ given, when, then, and }) => {
    let rows: Row[]
    given('外場站在湯鍋前面', () => { expect(AT_THE_POT.top).toBeCloseTo(0.907, 1) })
    when('舀兩杓湯', () => { rows = through(SOUP, false) })
    then('手還是靠得到湯杓', () => { expect(Math.max(...rows.map((r) => r.short))).toBeLessThan(0.28) })
    and('整個過程臉都在鍋子外面，離鍋壁一指以上', () => { expect(Math.min(...rows.map((r) => r.face))).toBeGreaterThan(0.03) })
    and('端著托盤走到鍋子前、端著湯離開時身子會往前傾一點，臉離鍋壁還有半個手掌以上', () => {
      const q = newReach(); q.lz = CARRYING.lean
      expect(faceOff(stoodAt(SOUP, false), q)).toBeGreaterThan(0.06)
      expect(faceOff(stoodAt(SOUP, false), q) - faceOff(SOUP, q)).toBeGreaterThan(0.05)
    })
  })
  scenario('碗端在左手裡盛，右手才空得出來', ({ given, when, then, and }) => {
    let rows: Row[]
    given('電鍋、湯鍋照店裡的位置擺著', () => { expect(BOWL_HELD.left).toBeGreaterThan(0) })
    when('挖兩匙飯、舀兩杓湯', () => { rows = [...through(RICE, true), ...through(SOUP, false)].filter((r) => r.clear < 1) })
    then('碗一直在手上', () => { expect(rows.length).toBeGreaterThan(100) })
    and('碗碰不到電鍋，也碰不到湯鍋', () => { expect(Math.min(...rows.map((r) => r.clear))).toBeGreaterThan(0.01) })
  })
  scenario('湯杓放在鍋裡，握把朝著盛湯的人', ({ given, then, and }) => {
    let R: ReturnType<typeof ladleRest>
    given('沒有人在盛湯', () => { R = ladleRest(SOUP) })
    then('杓子整個在鍋子裡面，沒有碰到鍋壁', () => { expect(R.cup.clone().sub(SOUP.top).setY(0).length()).toBeLessThan(0.1575 - 0.028 * LADLE_SCALE) })
    and('在沒蓋鍋蓋的那一半', () => { expect(R.cup.clone().sub(SOUP.top).dot(SOUP.open!)).toBeGreaterThan(0.028 * LADLE_SCALE) })
    and('握把在鍋緣外面、靠人的這一邊，伸手就拿得到', () => {
      const g = own(SOUP, R.grip)
      expect(SOUP.top.clone().sub(R.grip).dot(FACE)).toBeGreaterThan(0.1575 - 0.01)
      expect(reachFor(SHOULDERS, [wrist(g, 0), null], UNIT, U, FILLING, newReach()) / U).toBeLessThan(NEAR_ENOUGH + 0.03)
    })
  })
  scenario('攪味噌湯，兩隻手不交叉', ({ given, when, then, and }) => {
    let l: ReturnType<typeof own>, r: ReturnType<typeof own>
    given('三廚站在湯鍋前', () => { expect(STIR_SIDE).toBeGreaterThan(0) })
    when('右手握杓、左手扶鍋緣', () => {
      r = own(SOUP, SOUP.top.clone().addScaledVector(FACE, -0.1575).addScaledVector(RIGHT, STIR_SIDE).setY(SOUP.rimTop! + 0.045))
      l = own(SOUP, SOUP.top.clone().addScaledVector(FACE, -0.2075).addScaledVector(RIGHT, -STIR_SIDE).setY(SOUP.rimTop! + 0.01))
    })
    then('左手在左邊、右手在右邊', () => { expect(l.x).toBeGreaterThan(r.x) })
    and('兩隻手離鍋緣都在一個手掌上下', () => { expect(reachFor(SHOULDERS, [wrist(r, 0), wrist(l, 1)], UNIT, U, AT_THE_POT, newReach()) / U).toBeLessThan(0.17) })
  })
})
