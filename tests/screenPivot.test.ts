import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { pivotShift, pointUnder } from '@/scene/interact/screenPivot'

// (item 1681, the owner's 「轉模型的時候記得要在畫面正中間的中心點，這樣轉才順。」)
// A camera framed as the game's is (its projection's centre shifted to the stage's middle, 318 px left on a 1600 px window), turned as the
// orbit controls turn it (round its target), then carried by pivotShift: the point under the middle of the screen stays there.
function framed() {
  const cam = new THREE.PerspectiveCamera(35, 1600 / 900, 0.1, 200)
  cam.setViewOffset(1600, 900, 800 - 480, 0, 1600, 900)
  cam.updateProjectionMatrix()
  const target = new THREE.Vector3(0.5, 0.9, -1.2)
  cam.position.set(18, 22, 16).add(target)
  cam.lookAt(target)
  cam.updateMatrixWorld(true)
  return { cam, target }
}
const pixelOf = (cam: THREE.PerspectiveCamera, p: THREE.Vector3) => {
  cam.updateMatrixWorld(true)
  const v = p.clone().project(cam)
  return [((v.x + 1) / 2) * 1600, ((1 - v.y) / 2) * 900]
}
/** as OrbitControls does: the offset turned in its sphere, the camera looking at the target again */
function orbit(cam: THREE.PerspectiveCamera, target: THREE.Vector3, dTheta: number, dPhi: number) {
  const s = new THREE.Spherical().setFromVector3(cam.position.clone().sub(target))
  s.theta += dTheta
  s.phi = THREE.MathUtils.clamp(s.phi + dPhi, 0.01, Math.PI * 0.45)
  cam.position.setFromSpherical(s).add(target)
  cam.lookAt(target)
}

describe('轉視角以畫面正中間為軸心（第 1681 項）', () => {
  it('畫面正中間那一點在目標的深度上，畫出來就在畫面正中間', () => {
    const { cam, target } = framed()
    expect(pixelOf(cam, target)[0]).toBeCloseTo(480, 3)
    const p = pointUnder(cam.position, target, cam.projectionMatrixInverse, 0, 0, new THREE.Vector3())
    const [x, y] = pixelOf(cam, p)
    expect(x).toBeCloseTo(800, 3)
    expect(y).toBeCloseTo(450, 3)
  })
  it('一點一點轉（左右、上下、一起），那一點一直在畫面正中間', () => {
    const { cam, target } = framed()
    const p = pointUnder(cam.position, target, cam.projectionMatrixInverse, 0, 0, new THREE.Vector3())
    const from = new THREE.Vector3(), to = new THREE.Vector3(), d = new THREE.Vector3()
    let worst = 0
    for (let i = 0; i < 60; i++) {
      from.subVectors(cam.position, target)
      orbit(cam, target, 0.03, i % 3 === 0 ? 0.01 : -0.004)
      to.subVectors(cam.position, target)
      pivotShift(target, p, from, to, d)
      cam.position.add(d)
      target.add(d)
      cam.lookAt(target)
      const [x, y] = pixelOf(cam, p)
      worst = Math.max(worst, Math.hypot(x - 800, y - 450))
    }
    expect(worst).toBeLessThan(0.01)
  })
  it('不帶的話（原本），那一點轉一下就跑掉好幾十像素', () => {
    const { cam, target } = framed()
    const p = pointUnder(cam.position, target, cam.projectionMatrixInverse, 0, 0, new THREE.Vector3())
    orbit(cam, target, 0.3, 0)
    const [x, y] = pixelOf(cam, p)
    expect(Math.hypot(x - 800, y - 450)).toBeGreaterThan(50)
  })
  it('只平移時（攝影機與目標一起移，偏移不變），不帶', () => {
    const { cam, target } = framed()
    const p = pointUnder(cam.position, target, cam.projectionMatrixInverse, 0, 0, new THREE.Vector3())
    const from = cam.position.clone().sub(target)
    expect(pivotShift(target, p, from, from.clone(), new THREE.Vector3()).length()).toBeLessThan(1e-9)
  })
  it('軌道自己拉近拉遠（觸控雙指）時也帶著（第 1758 項）：那一點還在畫面正中間', () => {
    const { cam, target } = framed()
    const p = pointUnder(cam.position, target, cam.projectionMatrixInverse, 0, 0, new THREE.Vector3())
    const from = cam.position.clone().sub(target)
    // (as OrbitControls brings it in: along its line to the target, 0.7 as far, and turned a little as the fingers go round)
    const s = new THREE.Spherical().setFromVector3(from)
    s.radius *= 0.7
    s.theta += 0.2
    const to = new THREE.Vector3().setFromSpherical(s)
    cam.position.copy(target).add(to)
    const d = pivotShift(target, p, from, to, new THREE.Vector3())
    cam.position.add(d)
    target.add(d)
    cam.lookAt(target)
    const [x, y] = pixelOf(cam, p)
    expect(Math.hypot(x - 800, y - 450)).toBeLessThan(0.01)
  })
})
