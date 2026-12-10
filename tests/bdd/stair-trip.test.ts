import { expect, vi } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { STAIR, STAIR_GAIT, climbY, heelLift, hopY, stairDepth, stairTop } from '@/game/staff/stairWay'
import { NOD_S } from '@/game/staff/commute'
import { STAIR_DRAWN, STAIR_PAST, atStair, carryTiltAt, drawnInTurn, fromStair, heelLiftAt, inStair, onStair, shadowsCast, stairSeenNow, stairTurn, stairWayDown, stairWayUp } from '@/shops/grill/staff/stairTrip'
import { makeTrip, tripStep, type TripPose } from '@/shops/grill/staff/commuteWalk'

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

  scenario('抱著被子上樓：沿著樓梯往後仰、被子翹起，門前與平台上放平（被子的大小照世界的，換成門的單位）', ({ given, then, and }) => {
    given('店裡的員工門（門的群組在世界是兩倍大），被子從他腳前 0.48 起、長 0.84（世界的，老闆的 HELD.near、HELD_LONG）', (w) => {
      Object.assign(w, shop())
      w.tilt = (z: number) => carryTiltAt(w.door, z, 0.48, 0.84)
    })
    then('樓梯中段整個仰、整個翹', (w) => { near(w.tilt(1.5), 1) })
    and('離門還有一步多時是平的；走上平台後是平的', (w) => {
      near(w.tilt(-0.6), 0)
      near(w.tilt(stairDepth() - 0.8), 0)
    })
    and('剛到樓梯口，被子前端伸到第一階上時只仰一部分', (w) => {
      const t = w.tilt(-0.2)
      expect(t).toBeGreaterThan(0.1)
      expect(t).toBeLessThan(0.9)
    })
  })

  scenario('往後仰時身體墊高（第 1440 項）：墊多少照樓梯的單位算，換成老闆自己的座標', ({ given, then, and }) => {
    given('店裡的員工門，老闆站在自己的座標裡（大小跟門不同）', (w) => {
      Object.assign(w, shop())
      w.him = new THREE.Group(); w.par.add(w.him); w.scene.updateMatrixWorld(true)
    })
    then('換成世界的大小，就是樓梯上算的那麼高（門的群組是世界的兩倍）', (w) => {
      for (const [z, lean] of [[-0.1, -0.25], [0.1, -0.34], [0.2, -0.35], [0.1, 0.26]]) {
        expect(heelLift(lean, z)).toBeGreaterThan(0.005)
        near(heelLiftAt(w.door, w.him, z, lean) * w.him.getWorldScale(new THREE.Vector3()).y, heelLift(lean, z) * 2)
      }
    })
    and('抱著被子上樓的跳法，起跳比較早：照那個跳法的高度墊，墊到跳得夠高為止', (w) => {
      const lift = (z: number) => heelLift(-0.35, z, STAIR_GAIT.load)
      for (const z of [0.2, 0.3, 0.31]) {
        expect(lift(z)).toBeGreaterThan(0.002)
        near(heelLiftAt(w.door, w.him, z, -0.35, STAIR_GAIT.load) * w.him.getWorldScale(new THREE.Vector3()).y, lift(z) * 2)
      }
      expect(lift(0.31)).toBeLessThan(lift(0.2))
      expect(lift(0.33)).toBe(0)
    })
    and('站直、在樓梯上都不墊', (w) => {
      near(heelLiftAt(w.door, w.him, 0.1, 0), 0)
      near(heelLiftAt(w.door, w.him, 1.5, -0.35), 0)
    })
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

// (item 1391: the stair's pane drawn as all at the door have it, the owner's and those of the staff who live upstairs, each saying so each frame)
feature('員工門後的樓梯：門口有誰（老闆、住宿的員工）一起算，樓梯圖照合計畫', () => {
  scenario('老闆與一位住宿的員工都在門口：一個走了，另一個還在，樓梯圖照樣畫；兩個都走了才不畫', ({ given, when, then, and }) => {
    given('老闆還半個身子在房間裡，住宿的員工已經整個人進門上樓', () => {
      atStair('owner', true, false); atStair('crew-a', true, true)
    })
    then('有人在門口，也有人整個人進門了', () => {
      const s = stairSeenNow()
      expect(s.through).toBe(true); expect(s.deep).toBe(true)
    })
    when('員工上到樓梯頂、不見了', () => { atStair('crew-a', false, false) })
    then('老闆還在門口：樓梯圖照樣畫，但沒有人整個人進門', () => {
      const s = stairSeenNow()
      expect(s.through).toBe(true); expect(s.deep).toBe(false)
    })
    and('老闆也走開了：不畫', () => {
      atStair('owner', false, false)
      const s = stairSeenNow()
      expect(s.through).toBe(false); expect(s.deep).toBe(false)
    })
  })

  scenario('說了在門口之後就沒再說的（中途重畫、離開畫面），門過了兩格就不算', ({ given, when, then }) => {
    given('一位住宿的員工在樓梯上說了一次', () => {
      atStair('crew-b', true, true)
      expect(stairSeenNow(true).deep).toBe(true)
    })
    when('門又過了兩格，他都沒再說', () => { stairSeenNow(true); stairSeenNow(true) })
    then('不算在門口了', () => {
      const s = stairSeenNow()
      expect(s.through).toBe(false); expect(s.deep).toBe(false)
    })
  })

  scenario('畫面卡了一下（一格 0.32 秒，有人進來上班的那一格）：每格都還在說的人照樣算在門口（照門的格數算，不照時鐘）', ({ given, when, then }) => {
    let now = 5000
    given('一位住宿的員工整個人進門、在樓梯上', () => {
      vi.spyOn(performance, 'now').mockImplementation(() => now)
      atStair('crew-c', true, true)
      expect(stairSeenNow(true).deep).toBe(true)
    })
    when('下一格過了 0.32 秒才到，門先問', () => { now += 320 })
    then('他還算在門口、整個人進門（以前照時鐘 0.25 秒，那一格大家都不算，門口沒卡住、進了門的人被門板擋住）', () => {
      const s = stairSeenNow(true)
      expect(s.through).toBe(true); expect(s.deep).toBe(true)
      atStair('crew-c', false, false)
      vi.restoreAllMocks()
    })
  })

  scenario('畫的順序：半個身子還在房間裡的排在門口卡住之前，整個人進門的排在之後', ({ then }) => {
    then('半個身子的在樓梯圖與深度之後（+2），整個人進門的在門口卡住之後（+4）', () => {
      expect(stairTurn(false)).toBe(STAIR_DRAWN + 2)
      expect(stairTurn(true)).toBe(STAIR_DRAWN + 4)
    })
  })
})

// (item 1391: those who live upstairs up the stair behind the staff's door as the shop shuts, down it as it opens: commuteWalk's trip with
// its stair, a way along the world's z: from the room to the door's plane (z 2), a step behind it, then up and on)
feature('住宿的員工走員工門後的樓梯上下班：在門口點頭，之後真的走上樓，不在門後淡出；下樓也不淡入', () => {
  const way = () => [new THREE.Vector3(0, 0, 5), new THREE.Vector3(0, 0, 2), new THREE.Vector3(0, 0, 1.7), new THREE.Vector3(0, 1.2, 0.2), new THREE.Vector3(-0.8, 1.2, 0.2)]
  const run = (tr: ReturnType<typeof makeTrip>, most = 2000) => {
    const poses: TripPose[] = []
    for (let i = 0; i < most && !tr.done; i++) poses.push(tripStep(tr, 1 / 60, 1.6, (v) => v.clone()))
    return poses
  }
  scenario('下班上樓：走到門口那一點轉回房間點個頭，再一路走到樓梯頂，從頭到尾都看得到', ({ given, when, then, and }) => {
    given('一條穿過員工門、接著上樓梯的路（門那一點是第 2 點）', (w) => { w.tr = makeTrip('crew-up', 'out', way(), 0, 1, 1) })
    when('一格一格走完', (w) => { w.poses = run(w.tr) })
    then('走完了，停在樓梯頂', (w) => {
      expect(w.tr.done).toBe(true)
      expect(w.tr.d).toBeCloseTo(w.tr.len, 6)
    })
    and('點頭是在門口那一點，面向房間', (w) => {
      const nods = (w.poses as TripPose[]).filter((p) => p.nod > 0)
      expect(nods.length).toBeGreaterThan(NOD_S * 60 * 0.5)
      for (const p of nods) { expect(p.p.distanceTo(new THREE.Vector3(0, 0, 2))).toBeLessThan(1e-9); expect(Math.cos(p.yaw!)).toBeGreaterThan(0.99) }
    })
    and('走完以前每一格都整個看得到（沒有淡出）', (w) => {
      const poses = w.poses as TripPose[]
      for (const p of poses.slice(0, -1)) { expect(p.vis).toBe(1); expect(p.shown).toBe(true) }
    })
  })
  scenario('上班下樓：從樓梯頂走下來、穿過門，從頭到尾都看得到，沒有淡入', ({ given, when, then, and }) => {
    given('同一條路倒過來（門那一點是倒數第 2 點）', (w) => { const wy = way().reverse(); w.tr = makeTrip('crew-down', 'in', wy, 0, 1, wy.length - 2) })
    when('一格一格走完', (w) => { w.poses = run(w.tr) })
    then('走到自己的位置', (w) => { expect(w.tr.done).toBe(true) })
    and('每一格都整個看得到', (w) => {
      for (const p of w.poses as TripPose[]) { expect(p.vis).toBe(1); expect(p.shown).toBe(true) }
    })
  })
})
