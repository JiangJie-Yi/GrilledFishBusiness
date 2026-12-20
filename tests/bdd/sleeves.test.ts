import * as THREE from 'three'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { addSleeves, armOf, SLEEVE_ARM } from '@/scene/people/sleeves'

/** the figures' body round (boss.py's and folk.py's PROFILE, its heights x 1.24), as scene/people/sleeves' bodyRound gives it */
const BODY = [0, 0, 0.0099, 0.08, 0.0372, 0.155, 0.0868, 0.21, 0.2108, 0.2546, 0.2976, 0.262, 0.4836, 0.225, 0.5456, 0.19, 0.5828, 0.14]
const REST = { L: [-0.31, 0.26, 0.05], R: [0.31, 0.26, 0.05] }
const WY = 0.25

/** a staff figure's frame (scene/people/StaffFigure): hands on the body resting where they hang, the sleeves on the waist (which stoops) */
function staff() {
  const root = new THREE.Group()
  const hands = { L: new THREE.Group(), R: new THREE.Group() }
  for (const s of ['L', 'R'] as const) { hands[s].name = `hand${s}`; hands[s].position.fromArray(REST[s]); root.add(hands[s]) }
  const waist = new THREE.Group()
  waist.position.set(0, WY, 0)
  root.add(waist)
  const arms = addSleeves(waist, BODY.map((v, i) => (i % 2 ? v : v - WY)), { name: (s) => `arm${s}`, hand: (s) => `hand${s}`,
    rest: (s) => REST[s], from: [0, WY, 0] })
  root.updateMatrixWorld(true)
  return { root, hands, waist, arms }
}
/** where the right sleeve's cuff is in the world, and how far that is from its hand's wrist (the hand's rest wrist carried as it is) */
function reach(f: ReturnType<typeof staff>) {
  f.root.updateMatrixWorld(true)
  const arm = f.arms[1], cuff = new THREE.Vector3(0, -SLEEVE_ARM.len, 0).applyMatrix4(arm.matrixWorld)
  const W = armOf(1).W, wrist = new THREE.Vector3(W[0] - REST.R[0], W[1] - REST.R[1], W[2] - REST.R[2]).applyMatrix4(f.hands.R.matrixWorld)
  return { cuff, wrist, gap: cuff.distanceTo(wrist), shoulder: new THREE.Vector3().setFromMatrixPosition(arm.matrixWorld) }
}

feature('員工與客人的短袖跟著手擺（第 1729 項）', () => {
  scenario('手垂著的時候，袖子就是做出來的樣子', ({ given, then }) => {
    let f: ReturnType<typeof staff>
    given('員工站著、手垂著', () => { f = staff() })
    then('袖子沒轉，袖口在做出來的位置', () => {
      const q0 = new THREE.Quaternion().fromArray(armOf(1).q0)
      expect(f.arms[1].quaternion.angleTo(q0)).toBeLessThan(1e-4)
      expect(f.arms[1].position.y + WY).toBeCloseTo(SLEEVE_ARM.T[1], 5)
    })
  })
  scenario('手往前伸，袖口跟著往前', ({ given, when, then }) => {
    let f: ReturnType<typeof staff>, was: number
    given('員工站著', () => { f = staff(); was = reach(f).cuff.z })
    when('右手往前伸 20 公分、抬高 15 公分', () => { f.hands.R.position.set(REST.R[0] - 0.05, REST.R[1] + 0.15, REST.R[2] + 0.2); f.arms[1].arm!.t -= 5 })
    then('袖口往前超過 5 公分', () => { expect(reach(f).cuff.z - was).toBeGreaterThan(0.05) })
  })
  scenario('彎腰的時候，袖子的肩膀跟著腰一起往前', ({ given, when, then }) => {
    let f: ReturnType<typeof staff>, was: THREE.Vector3
    given('員工站著', () => { f = staff(); was = reach(f).shoulder })
    when('腰往前彎 0.7 弧度，手也跟著往前到地上', () => {
      f.waist.rotation.x = 0.7
      f.hands.R.position.set(REST.R[0], 0.1, 0.35)
      f.arms[1].arm!.t -= 5
    })
    then('肩膀往前超過 10 公分，袖口離手腕比站著時近', () => {
      const r = reach(f)
      expect(r.shoulder.z - was.z).toBeGreaterThan(0.1)
      const straight = staff(); straight.hands.R.position.set(REST.R[0], 0.1, 0.35); straight.arms[1].arm!.t -= 5
      expect(r.gap).toBeLessThan(reach(straight).gap + 1e-6)
    })
  })
})
