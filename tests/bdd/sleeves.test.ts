import * as THREE from 'three'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { SKIN_NORMAL } from '@/scene/people/rigidSkin'
import { addSleeves, armOf, clothAt, reachArm, SLEEVE_ARM } from '@/scene/people/sleeves'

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

feature('袖子抽長到手腕的時候，明暗不變淡（第 1951 項）', () => {
  scenario('手伸出去拿手機，袖子抽到兩倍多長，袖面還是朝著原來該朝的方向', ({ given, when, then, and }) => {
    given('一位員工，袖子在平常的位置', (w) => {
      const f = staff()
      w.f = f; w.rest = f.arms[1].matrixWorld.clone().invert()
    })
    when('右手伸到身體前面拿著手機', (w) => {
      const f = w.f as ReturnType<typeof staff>
      f.hands.R.position.set(0.12, 0.4, 0.5); reachArm(f.hands.R, 1)
      f.root.updateMatrixWorld(true)
      w.skin = new THREE.Matrix4().multiplyMatrices(f.arms[1].matrixWorld, w.rest as THREE.Matrix4)
    })
    then('袖子真的抽長了', (w) => { expect((w.f as ReturnType<typeof staff>).arms[1].scale.y).toBeGreaterThan(2) })
    and('袖面抽長以後，它的朝向還是跟袖面垂直；照三原本的算法會倒向袖口', (w) => {
      const e = (w.skin as THREE.Matrix4).elements, A = [0, 4, 8].map((i) => new THREE.Vector3(e[i], e[i + 1], e[i + 2])), c = new THREE.Vector3()
      const along = new THREE.Vector3().fromArray(armOf(1).a), out = new THREE.Vector3().crossVectors(along, new THREE.Vector3(0, 0, 1)).normalize()
      // (a face of the sleeve, which widens down it: a quarter of its way out is along it)
      const tangent = along.clone().add(out.clone().multiplyScalar(0.25)).normalize(), normal = out.clone().addScaledVector(along, -0.25).normalize()
      const moved = (v: THREE.Vector3) => new THREE.Vector3().addScaledVector(A[0], v.x).addScaledVector(A[1], v.y).addScaledVector(A[2], v.z)
      const its = new THREE.Vector3().addScaledVector(c.crossVectors(A[1], A[2]).clone(), normal.x).addScaledVector(c.crossVectors(A[2], A[0]).clone(), normal.y).addScaledVector(c.crossVectors(A[0], A[1]).clone(), normal.z).normalize()
      const to = moved(tangent).normalize()
      expect(Math.abs(its.dot(to))).toBeLessThan(1e-6)
      expect(Math.abs(moved(normal).normalize().dot(to))).toBeGreaterThan(0.4)
    })
    and('畫人物的程式用的就是這個算法', () => { expect(SKIN_NORMAL).toContain('cross( skinMatrix[ 1 ].xyz, skinMatrix[ 2 ].xyz )'); expect(SKIN_NORMAL).not.toContain('vec4( objectNormal, 0.0 )') })
  })

  scenario('格子襯衫的袖子抽長，格子還是原來的大小，不會拉成長條', ({ given, when, then, and }) => {
    given('袖子平常的長度', (w) => { w.len = SLEEVE_ARM.len })
    when('抽到三倍半長，一公釐一公釐往下量布在圖上的位置', (w) => { w.at = Array.from({ length: Math.round((w.len as number) * 3.5 * 1000) }, (_, i) => clothAt(i / 1000)) })
    then('每往下一公釐，圖上也剛好走一公釐（來回重複，折返的那一格除外）', (w) => {
      const at = w.at as number[], steps = at.slice(1).map((v, i) => Math.abs(v - at[i]))
      expect(steps.filter((d) => Math.abs(d - 0.001) > 1e-6).length).toBeLessThanOrEqual(3)
    })
    and('一直用袖子自己那一段布，不會跑到腰帶或裙子的圖上', (w) => { for (const v of w.at as number[]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual((w.len as number) + 1e-9) } })
    and('沒有抽長的那一段跟以前一樣', () => { for (const d of [-0.02, 0, 0.05, 0.115]) expect(clothAt(d)).toBe(d) })
  })
})
