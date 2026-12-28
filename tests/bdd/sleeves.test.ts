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
/** (`arm.t` -1, as before its first frame: the sleeve's there at once. Five seconds back, it was only with the test's own process under 5 s old, and a tenth of a second on its way with it older: it
 * failed whenever the computer was busy) */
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
    when('右手往前伸 20 公分、抬高 15 公分', () => { f.hands.R.position.set(REST.R[0] - 0.05, REST.R[1] + 0.15, REST.R[2] + 0.2); f.arms[1].arm!.t = -1 })
    then('袖口往前超過 5 公分', () => { expect(reach(f).cuff.z - was).toBeGreaterThan(0.05) })
  })
  scenario('彎腰的時候，袖子的肩膀跟著腰一起往前', ({ given, when, then }) => {
    let f: ReturnType<typeof staff>, was: THREE.Vector3
    given('員工站著', () => { f = staff(); was = reach(f).shoulder })
    when('腰往前彎 0.7 弧度，手也跟著往前到地上', () => {
      f.waist.rotation.x = 0.7
      f.hands.R.position.set(REST.R[0], 0.1, 0.35)
      f.arms[1].arm!.t = -1
    })
    then('肩膀往前超過 10 公分，袖口離手腕比站著時近', () => {
      const r = reach(f)
      expect(r.shoulder.z - was.z).toBeGreaterThan(0.1)
      const straight = staff(); straight.hands.R.position.set(REST.R[0], 0.1, 0.35); straight.arms[1].arm!.t = -1
      expect(r.gap).toBeLessThan(reach(straight).gap + 1e-6)
    })
  })
})

feature('袖子抽長到手腕的時候，明暗不變淡（第 1951 項）', () => {
  scenario('手伸出去拿手機，袖子抽到最長（第 2040 項：不到兩倍），袖面還是朝著原來該朝的方向', ({ given, when, then, and }) => {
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
    then('袖子真的抽長了，但不到兩倍', (w) => { const y = (w.f as ReturnType<typeof staff>).arms[1].scale.y; expect(y).toBeGreaterThan(1.7); expect(y).toBeLessThan(1.8) })
    and('袖面抽長以後，它的朝向還是跟袖面垂直；照三原本的算法會倒向袖口', (w) => {
      const e = (w.skin as THREE.Matrix4).elements, A = [0, 4, 8].map((i) => new THREE.Vector3(e[i], e[i + 1], e[i + 2])), c = new THREE.Vector3()
      const along = new THREE.Vector3().fromArray(armOf(1).a), out = new THREE.Vector3().crossVectors(along, new THREE.Vector3(0, 0, 1)).normalize()
      // (a face of the sleeve, which widens down it: a quarter of its way out is along it)
      const tangent = along.clone().add(out.clone().multiplyScalar(0.25)).normalize(), normal = out.clone().addScaledVector(along, -0.25).normalize()
      const moved = (v: THREE.Vector3) => new THREE.Vector3().addScaledVector(A[0], v.x).addScaledVector(A[1], v.y).addScaledVector(A[2], v.z)
      const its = new THREE.Vector3().addScaledVector(c.crossVectors(A[1], A[2]).clone(), normal.x).addScaledVector(c.crossVectors(A[2], A[0]).clone(), normal.y).addScaledVector(c.crossVectors(A[0], A[1]).clone(), normal.z).normalize()
      const to = moved(tangent).normalize()
      expect(Math.abs(its.dot(to))).toBeLessThan(1e-6)
      expect(Math.abs(moved(normal).normalize().dot(to))).toBeGreaterThan(0.3)
    })
    and('畫人物的程式用的就是這個算法', () => { expect(SKIN_NORMAL).toContain('cross( skinMatrix[ 1 ].xyz, skinMatrix[ 2 ].xyz )'); expect(SKIN_NORMAL).not.toContain('vec4( objectNormal, 0.0 )') })
  })

  scenario('手伸過櫃檯付錢，手肘是彎的，不是一根直直的管子（第 1953 項）', ({ given, when, then, and }) => {
    /** 袖子最寬的那一圈（手肘）與袖口（手腕），在人物身上的位置 */
    const RING = 0.05, at = (o: THREE.Object3D, d: number) => new THREE.Vector3(0, -d, 0).applyMatrix4(o.matrixWorld)
    // (第 2012 項：手離肩膀不超過一條手臂長，其餘的是身體過去)
    given('客人的手伸到櫃檯上的零錢盤：比肩膀高、在前面', (w) => {
      const f = (w.f = staff())
      f.hands.L.position.set(-0.11, 0.52, 0.19)
      reachArm(f.hands.L, 1, undefined, 0.18, 0.55)
    })
    when('袖子跟著手伸出去', (w) => {
      const f = w.f as ReturnType<typeof staff>, arm = f.arms[0]
      f.root.updateMatrixWorld(true)
      w.shoulder = new THREE.Vector3().setFromMatrixPosition(arm.matrixWorld); w.elbow = at(arm, RING); w.cuff = at(arm.children[0], SLEEVE_ARM.len)
      w.wrist = new THREE.Vector3(-0.11, 0.52 + 0.062, 0.19)
    })
    then('手肘在肩膀到手腕那條直線的外側偏上，離開大約兩成', (w) => {
      const s = w.shoulder as THREE.Vector3, e = w.elbow as THREE.Vector3, c = w.cuff as THREE.Vector3
      const u = c.clone().sub(s), d = u.length(), off = e.clone().sub(s).addScaledVector(u.normalize(), -e.clone().sub(s).dot(u))
      expect(off.length() / d).toBeCloseTo(0.18, 2)
      expect(off.x).toBeLessThan(0)
      expect(off.y).toBeGreaterThan(0)
    })
    and('袖口還是接在手腕上，手臂的長度沒有因為彎而多多少', (w) => {
      const s = w.shoulder as THREE.Vector3, e = w.elbow as THREE.Vector3, c = w.cuff as THREE.Vector3
      expect(c.distanceTo(w.wrist as THREE.Vector3)).toBeCloseTo(0.045, 3)
      expect((s.distanceTo(e) + e.distanceTo(c)) / s.distanceTo(c)).toBeLessThan(1.09)
    })
    and('上臂與前臂的長短跟袖子本來的一樣，布不會一段鬆一段緊', (w) => {
      const s = w.shoulder as THREE.Vector3, e = w.elbow as THREE.Vector3, c = w.cuff as THREE.Vector3
      expect(s.distanceTo(e) / e.distanceTo(c)).toBeCloseTo(RING / (SLEEVE_ARM.len - RING), 2)
    })
    and('手收回來，袖口回到袖子的尾端，跟沒伸過一樣', (w) => {
      const f = w.f as ReturnType<typeof staff>, arm = f.arms[0]
      reachArm(f.hands.L, 0)
      f.hands.L.position.fromArray(REST.L)
      for (let i = 0; i < 400; i++) f.root.updateMatrixWorld(true)
      expect(arm.scale.y).toBe(1)
      expect(at(arm.children[0], SLEEVE_ARM.len).distanceTo(at(arm, SLEEVE_ARM.len))).toBeLessThan(1e-6)
    })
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
