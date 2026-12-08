import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { STAIR, climbY, hopY, stairDepth, stairTop } from '@/game/staff/stairWay'
import { STAIR_PAST, drawnInTurn, fromStair, futonTip, inStair, onStair, shadowsCast, stairWayDown, stairWayUp } from '@/shops/grill/staff/stairTrip'

// (item 1366: the owner's way up the stair behind the staff's door in his own parent's frame, as the shop has them: the door's group in the
// room at twice the world's and turned; his parent elsewhere in it, turned its own way, at its own scale)
const HALF_W = 0.41
function shop() {
  const scene = new THREE.Scene()
  const room = new THREE.Group(); room.scale.setScalar(2); room.position.set(-3, -0.94, 1); room.rotation.y = 0.63; scene.add(room)
  const door = new THREE.Group(); door.name = 'staff-door'; door.position.set(-2.5, 0, 0.3); door.rotation.y = Math.PI / 2; room.add(door)
  const par = new THREE.Group(); par.scale.setScalar(0.84); par.position.set(0.5, 0, -1); par.rotation.y = -0.4; room.add(par)
  scene.updateMatrixWorld(true)
  // (behind the door on its floor, as bossBed's way has it: 0.25 of the world back from the pane, the doorway's middle)
  const doorIn = fromStair(door, par, new THREE.Vector3(0, 0, 0.125), new THREE.Vector3())
  return { scene, door, par, doorIn }
}
const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1e-6)

feature('老闆上下員工門後的樓梯：樓梯的尺寸放到門所在的地方，換成老闆自己的座標走', () => {
  scenario('門後的一點換到樓梯的座標再換回來，還是同一點', ({ given, then }) => {
    given('店裡的員工門與老闆的座標', (w) => { Object.assign(w, shop()) })
    then('來回換一次不變', (w) => {
      const p = new THREE.Vector3(0.3, 0.2, -0.7)
      const back = fromStair(w.door, w.par, inStair(w.door, w.par, p, new THREE.Vector3()), new THREE.Vector3())
      expect(back.distanceTo(p)).toBeLessThan(1e-9)
    })
  })

  scenario('從門後走上樓：一路往裡面、沿樓梯爬高，最後穿過樓梯頂左邊的開口走到牆後', ({ given, then, and }) => {
    given('門後的那一點', (w) => { Object.assign(w, shop()); w.up = stairWayUp(w.door, w.par, w.doorIn, HALF_W) })
    then('換到樓梯的座標看，一路往裡面，不會往回', (w) => {
      const qs = [w.doorIn, ...w.up].map((p: THREE.Vector3) => inStair(w.door, w.par, p, new THREE.Vector3()))
      for (let i = 1; i < qs.length; i++) expect(qs[i].z).toBeGreaterThanOrEqual(qs[i - 1].z - 1e-9)
      w.qs = qs
    })
    and('每一點的高度就是爬到那裡的高度（樓梯頂上就是平台）', (w) => {
      for (const q of w.qs.slice(1)) near(q.y, climbY(q.z))
      near(w.qs[w.qs.length - 1].y, stairTop())
    })
    and('最後一點在左邊的牆外，離牆超過他半個身子', (w) => {
      const last = w.qs[w.qs.length - 1]
      expect(last.x).toBeLessThan(-HALF_W - STAIR_PAST + 1e-9)
      expect(last.z).toBeLessThan(stairDepth())
    })
    and('下樓走的就是同一條路倒過來（門後那點不算）', (w) => {
      const down = stairWayDown(w.door, w.par, w.doorIn, HALF_W)
      expect(down.length).toBe(w.up.length)
      for (let i = 0; i < down.length; i++) expect(down[i].distanceTo(w.up[w.up.length - 1 - i])).toBeLessThan(1e-9)
    })
  })

  scenario('站在樓梯上的高度：一階一階跳上去（hopY），在老闆自己的座標裡', ({ given, then }) => {
    given('店裡的員工門與老闆的座標', (w) => { Object.assign(w, shop()) })
    then('樓梯上每一點，換回樓梯的座標，高度就是那裡的 hopY，離門的距離就是往裡的深度', (w) => {
      for (let z = 0; z <= stairDepth(); z += 0.05) {
        const p = fromStair(w.door, w.par, new THREE.Vector3(0.02, 0, z), new THREE.Vector3())
        const o = onStair(w.door, w.par, p, { y: 0, back: 0 })
        near(o.back, z)
        near(inStair(w.door, w.par, new THREE.Vector3(p.x, o.y, p.z), new THREE.Vector3()).y, hopY(z))
      }
    })
  })

  scenario('抱著被子上樓：被子沿著前面的樓梯斜抬，平地與平台上放平', ({ given, then, and }) => {
    given('店裡的員工門與老闆的座標，他面朝樓梯上去的方向', (w) => {
      Object.assign(w, shop())
      const a = fromStair(w.door, w.par, new THREE.Vector3(0, 0, 0), new THREE.Vector3()), b = fromStair(w.door, w.par, new THREE.Vector3(0, 0, 1), new THREE.Vector3())
      w.yaw = Math.atan2(b.x - a.x, b.z - a.z)
      // (in his arms from 0.48 to 1.5 out before him, the world's)
      w.tip = (z: number, yaw = w.yaw) => futonTip(w.door, w.par, fromStair(w.door, w.par, new THREE.Vector3(0, 0, z), new THREE.Vector3()), yaw, 0.48, 1.5)
    })
    then('樓梯中段，被子抬到跟樓梯一樣斜', (w) => { near(w.tip(1.5), Math.atan2(STAIR.rise, STAIR.run)) })
    and('門後還沒到樓梯（被子還伸不到第一階）放平；平台上放平', (w) => {
      near(w.tip(-0.5), 0)
      near(w.tip(stairDepth() - 0.8), 0)
    })
    and('剛到樓梯口，被子前端先抬起一些，不到整段斜度', (w) => {
      const t = w.tip(0.1)
      expect(t).toBeGreaterThan(0.05)
      expect(t).toBeLessThan(Math.atan2(STAIR.rise, STAIR.run))
    })
    and('橫著樓梯（面朝牆）時不抬', (w) => { near(w.tip(1.5, w.yaw + Math.PI / 2), 0) })
  })

  scenario('上樓時老闆跟樓梯一起排順序畫，影子關掉；回來後恢復原樣', ({ given, when, then, and }) => {
    given('老闆的身體：一個群組，裡面還有群組和會投影的網格', (w) => {
      const him = new THREE.Group(), inner = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial())
      body.castShadow = true; body.renderOrder = 3
      inner.add(body); him.add(inner)
      Object.assign(w, { him, inner, body })
    })
    when('上樓（排在樓梯之後、影子關掉）', (w) => { drawnInTurn(w.him, 2002); shadowsCast(w.him, false) })
    then('他的每個群組都排在那個順序，網格自己的順序不動；不投影', (w) => {
      expect(w.him.renderOrder).toBe(2002); expect(w.inner.renderOrder).toBe(2002); expect(w.body.renderOrder).toBe(3)
      expect(w.body.castShadow).toBe(false)
    })
    and('回來後全部恢復原樣', (w) => {
      drawnInTurn(w.him, 0); shadowsCast(w.him, true)
      expect(w.him.renderOrder).toBe(0); expect(w.inner.renderOrder).toBe(0); expect(w.body.castShadow).toBe(true)
    })
  })
})
