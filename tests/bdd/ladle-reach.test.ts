import { expect, vi } from 'vitest'
import * as THREE from 'three'
import { RICE_BEATS, SOUP_BEATS, beatsLength } from '@/game/kitchen/sides'
import { AT_THE_POT, AT_WORK, NEAR_ENOUGH, newReach, reachFor, type Placed } from '@/game/staff/shortArm'
import { LADLE_SCALE, STIR_SIDE, ladleRest, riceFillPose, soupFillPose, type FillAt } from '@/shops/grill/kitchen/SideBowls'
import { feature, scenario } from './bdd'

// (item 2044, what was left of the owner's 「手臂還是會伸長，這部份老闆跟客人都有」) the rice and the soup filled with arms as short as they are: the ladle's grip was over their head and before
// their eyes, a third of their height past their arm, and their hands began and ended by their knees
vi.mock('@react-three/drei', () => ({ useGLTF: Object.assign(() => ({}), { preload: () => {} }), Html: () => null }))

const V = (...a: number[]) => new THREE.Vector3(a[0], a[1], a[2])
const FACE = V(0.8083, 0, -0.5888), RIGHT = V(0.5888, 0, 0.8083), GROUND = 0.186, LOW = 0.576
/** the cooker and the pot as they stand in the shop (measured, the bar's frame) */
const RICE: FillAt = { top: V(0.0094, 0.7935, -1.7828), face: FACE, right: RIGHT, r: 0.2213, low: LOW, ground: GROUND, stand: V(-0.3827, 0, -1.4972), put: V(0.1838, LOW, -1.5432),
  paddle: { grip: V(-0.0184, 0.8136, -1.6061), q: new THREE.Quaternion(0.7558, -0.0508, 0.059, 0.6502) } }
const SOUP: FillAt = { top: V(-0.2088, 0.826, -2.0652), face: FACE, right: RIGHT, r: 0.1575, surface: 0.7863, floor: 0.6233, rimTop: 0.827, rimR: () => 0.1575, low: LOW, ground: GROUND,
  stand: V(-0.5927, 0, -1.7856), open: RIGHT.clone(), put: V(-0.3916, LOW, -2.3163) }
/** how big they're drawn there, their two shoulders in their own measure */
const U = 0.8227, UNIT: Placed = [U, 0, 0, 0, 0, U, 0, 0, 0, 0, U, 0, 0, 0, 0, 1], SHOULDERS = [{ x: 0.2, y: 0.6, z: 0.02 }, { x: -0.2, y: 0.6, z: 0.02 }]
/** a place as they have it: to their left, up off the floor they're on, before them */
const own = (W: FillAt, p: THREE.Vector3) => { const d = p.clone().sub(W.stand); return { x: -d.dot(W.right), y: d.y - GROUND, z: d.dot(W.face) } }
type Row = { beat: string; short: number; high: number; low: number }
const through = (W: FillAt, rice: boolean): Row[] => {
  const out: Row[] = []
  for (let t = 0; t < beatsLength(rice ? RICE_BEATS : SOUP_BEATS); t += 0.02) {
    const P = rice ? riceFillPose(W, t) : soupFillPose(W, t), l = own(W, P.left), r = own(W, P.right)
    const past = (a: typeof l | null, b: typeof l | null) => reachFor(SHOULDERS, [a, b], UNIT, U, AT_WORK, newReach()) / U
    out.push({ beat: P.beat, short: Math.max(past(l, null), past(null, r)), high: Math.max(l.y, r.y) / U, low: Math.min(l.y, r.y) / U })
  }
  return out
}

feature('盛飯、盛湯：手短短的也握得到', () => {
  scenario('盛一碗飯、盛一碗湯，從頭到尾手都握得到', ({ given, when, then, and }) => {
    let rows: Record<'飯' | '湯', Row[]>
    given('電鍋、湯鍋照店裡的位置擺著，人站在廚房的地板上', () => { expect(own(SOUP, SOUP.top).y / U).toBeCloseTo(0.778, 2) })
    when('一格一格做完整個動作', () => { rows = { 飯: through(RICE, true), 湯: through(SOUP, false) } })
    then('飯匙、湯杓、碗離手都不超過一個手掌', () => { for (const k of ['飯', '湯'] as const) expect(Math.max(...rows[k].map((r) => r.short)), k).toBeLessThan(NEAR_ENOUGH + 0.012) })
    and('大半的時間是真的握著（平均差不到百分之三個身高）', () => { for (const k of ['飯', '湯'] as const) expect(rows[k].reduce((a, r) => a + r.short, 0) / rows[k].length, k).toBeLessThan(0.03) })
    and('手不會舉過頭頂，也不會垂到膝蓋以下', () => { for (const k of ['飯', '湯'] as const) { expect(Math.max(...rows[k].map((r) => r.high)), k).toBeLessThan(1); expect(Math.min(...rows[k].map((r) => r.low)), k).toBeGreaterThan(0.2) } })
  })
  scenario('湯杓放在鍋裡，握把朝著盛湯的人', ({ given, then, and }) => {
    let R: ReturnType<typeof ladleRest>
    given('沒有人在盛湯', () => { R = ladleRest(SOUP) })
    then('杓子整個在鍋子裡面，沒有碰到鍋壁', () => { expect(R.cup.clone().sub(SOUP.top).setY(0).length()).toBeLessThan(0.1575 - 0.028 * LADLE_SCALE) })
    and('在沒蓋鍋蓋的那一半', () => { expect(R.cup.clone().sub(SOUP.top).dot(SOUP.open!)).toBeGreaterThan(0.028 * LADLE_SCALE) })
    and('握把在鍋緣外面、靠人的這一邊，伸手就拿得到', () => {
      const g = own(SOUP, R.grip)
      expect(SOUP.top.clone().sub(R.grip).dot(FACE)).toBeGreaterThan(0.1575 - 0.01)
      expect(reachFor(SHOULDERS, [null, g], UNIT, U, AT_WORK, newReach()) / U).toBeLessThan(0.02)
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
    and('兩隻手都搆得到', () => { expect(reachFor(SHOULDERS, [l, r], UNIT, U, AT_THE_POT, newReach()) / U).toBeLessThan(NEAR_ENOUGH) })
  })
})
