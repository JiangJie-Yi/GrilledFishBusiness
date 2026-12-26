import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { LET_GO_PX, PAN_BOX, keepPivot, lensRatio, letsGo } from '@/scene/interact/orbitGuard'
import { SHOP_OUTLINE, VIEW_SPOTS } from '@/data/views'

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

feature('鏡頭轉不動時不用按 Reset（第 1641 項）', () => {
  scenario('固定視角按住拖超過 6 像素，就放開成自由視角', ({ given, when, then }) => {
    given('在櫃檯這種固定視角，按下去由鏡頭接手（不是按在能搬的東西上）', (w) => { w.press = { fixed: true, follow: false, taken: true } })
    when('拖了 40 像素', (w) => { w.go = letsGo({ ...w.press, moved: 40 }) })
    then('視角放開成自由視角，這一拖接著轉', (w) => { expect(w.go).toBe(true) })
  })

  scenario('只點一下（移動不到 6 像素）視角不變', ({ when, then }) => {
    when('按下去手抖了 3 像素就放開', (w) => { w.go = letsGo({ fixed: true, follow: false, taken: true, moved: 3 }) })
    then('還是原本的固定視角，點的東西照樣作用', (w) => { expect(w.go).toBe(false); expect(LET_GO_PX).toBe(6) })
  })

  scenario('按在能搬的東西上（老闆、貓、飲料、盤子），拖曳是搬東西，視角不放開', ({ when, then }) => {
    when('搬東西的先把鏡頭關掉，鏡頭沒有接手這一按', (w) => { w.go = letsGo({ fixed: true, follow: false, taken: false, moved: 200 }) })
    then('視角不放開', (w) => { expect(w.go).toBe(false) })
  })

  scenario('老闆視角不放開（拖曳是繞著他轉）；自由視角本來就能轉', ({ then, and }) => {
    then('老闆視角拖曳不放開', () => { expect(letsGo({ fixed: true, follow: true, taken: true, moved: 200 })).toBe(false) })
    and('自由視角沒有要放開的', () => { expect(letsGo({ fixed: false, follow: false, taken: true, moved: 200 })).toBe(false) })
    and('跟著走的只有老闆視角', () => { expect(VIEW_SPOTS.filter((v) => v.follow).map((v) => v.id)).toEqual(['boss']) })
  })

  scenario('平移的轉軸留在店的範圍內：往地板下、往街上拖，停在邊上', ({ given, when, then, and }) => {
    given('轉軸在店中間', (w) => { w.prev = V(0, 0.3, -1.2) })
    when('右鍵往下拖，轉軸要跑到地面下 3 公尺、街上 30 公尺外', (w) => { w.to = keepPivot(w.prev, V(40, -5, 6), PAN_BOX) })
    then('停在地面', (w) => { expect(w.to.y).toBeCloseTo(PAN_BOX.min.y, 9) })
    and('停在店地外一公尺', (w) => { expect(w.to.x).toBeCloseTo(PAN_BOX.max.x, 9) })
    and('沒碰到邊的那一軸照常移動', (w) => { expect(w.to.z).toBe(6) })
    and('範圍就是店地加一公尺、地面到最高的屋頂', () => {
      const ys = SHOP_OUTLINE.map((p) => p[1]), xs = SHOP_OUTLINE.map((p) => p[0])
      expect(PAN_BOX.min.y).toBeCloseTo(Math.min(...ys), 9)
      expect(PAN_BOX.max.y).toBeCloseTo(Math.max(...ys), 9)
      expect(PAN_BOX.max.x).toBeCloseTo(Math.max(...xs) + 1, 9)
    })
  })

  scenario('原本就在範圍外的轉軸可以拖回來，不能再往外', ({ given, then, and }) => {
    given('某個視角自己看的點在店地外（例如二樓另一間）', (w) => { w.prev = V(30, 2, 0) })
    then('往店的方向拖得動', (w) => { expect(keepPivot(w.prev, V(28, 2, 0), PAN_BOX).x).toBe(28) })
    and('再往外拖停住', (w) => { expect(keepPivot(w.prev, V(33, 2, 0), PAN_BOX).x).toBe(30) })
    and('沒動的話一點都不改', (w) => { expect(keepPivot(w.prev, w.prev, PAN_BOX).distanceTo(w.prev)).toBe(0) })
  })

  scenario('放開成自由視角時換鏡頭焦段，攝影機沿著視線退後或靠近，看的東西一樣大', ({ when, then, and }) => {
    when('廁所視角的 45 度換成自由視角的 35 度', (w) => { w.k = lensRatio(45, 35) })
    then('退後約三成', (w) => { expect(w.k).toBeGreaterThan(1.3); expect(w.k).toBeLessThan(1.32) })
    and('看的點那一圈在畫面上的大小不變', (w) => {
      const d = 6, half = (fov: number, dist: number) => 1 / (dist * Math.tan(THREE.MathUtils.degToRad(fov) / 2))
      expect(half(35, d * w.k)).toBeCloseTo(half(45, d), 12)
    })
    and('一點一點換、每一步相乘，跟一次換完一樣', () => { expect(lensRatio(45, 40) * lensRatio(40, 35)).toBeCloseTo(lensRatio(45, 35), 12) })
    and('焦段一樣不動', () => { expect(lensRatio(35, 35)).toBe(1) })
  })
})
