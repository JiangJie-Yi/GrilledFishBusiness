import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { fitAll, leanOf } from '@/scene/interact/frameFit'
import { bringUnder } from '@/scene/interact/screenPivot'
import { standAt, standing, yawOf, type Framed } from '@/scene/interact/shopFrame'
import { nearOver, underShop } from '@/scene/interact/orbitGuard'
import { FREE_ROOM, MIDDLE_UNDER, SHOP_FLOOR_Y, SHOP_MIDDLE, SHOP_OUTLINE, footMiddle } from '@/data/views'

// (item 1758, the owner's 「整個模型的 Center Pointer 應為正中間」「這樣模型在轉才不會有偏差」「pointer center 要在正中心，我在旋轉才不會偏移太多」)
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const SHOP = SHOP_OUTLINE.map(([x, y, z]) => V(x, y, z))
const MID = V(...SHOP_MIDDLE)
/** the free view's way (item 1515, measured in the game) */
const FWD = V(-0.785, -0.6178, 0.0465).normalize()
/** the canvas 1600x900, the stage its left 60% (960): the lens's middle at the stage's */
const W = 1600, H = 900, STAGE = 960
function lens(eye: THREE.Vector3, target: THREE.Vector3, fov = 35) {
  const cam = new THREE.PerspectiveCamera(fov, W / H, 0.1, 1000)
  cam.setViewOffset(W, H, W / 2 - STAGE / 2, 0, W, H)
  cam.updateProjectionMatrix()
  cam.position.copy(eye)
  cam.lookAt(target)
  cam.updateMatrixWorld(true)
  return cam
}
const px = (cam: THREE.PerspectiveCamera, p: THREE.Vector3) => {
  cam.updateMatrixWorld(true)
  const v = p.clone().project(cam)
  return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]
}
/** the menu folded away (shut): the whole window is what's seen, its middle 320 px right of the lens's (fitAll's shift, in the frame's half
 * heights); as the projection has it (−1..1 across the canvas, scene/interact/screenPivot's seenMiddle), the canvas's own middle: 0 */
const SHIFT = (W / 2 - STAGE / 2) / (H / 2)

feature('整間店的中心在畫面正中間，轉、拉近拉遠都繞著它（第 1758 項）', () => {
  scenario('店的中心：從正上方看是外輪廓包圍盒的正中間（店主畫的十字：後院土地、貨架、玄關雨棚整棟的正中間），高度在地塊的地面下 2.5 公尺（第 1976 項門前與後院的地加深，原本 1.5）', ({ then, and }) => {
    then('左右、前後在最遠兩點的中間', () => {
      expect(footMiddle([[0, 0, 0], [2, 4, -6], [1, -2, 3]])).toEqual([1, -2, -1.5])
      for (const i of [0, 2]) {
        const v = SHOP.map((p) => p.getComponent(i))
        expect(SHOP_MIDDLE[i]).toBeCloseTo((Math.min(...v) + Math.max(...v)) / 2, 9)
      }
    })
    and('高度在最低的那一點（地塊的地面）下 2.5 公尺', () => {
      expect(MIDDLE_UNDER).toBe(2.5)
      expect(SHOP_MIDDLE[1]).toBeCloseTo(Math.min(...SHOP.map((p) => p.y)) - MIDDLE_UNDER, 9)
    })
  })

  scenario('閉店的總覽框得跟第 1515 項的做法一樣緊：照店的中心框，站得遠不到 5%，店畫得一樣大', ({ given, then, and }) => {
    const eye = new THREE.Vector3(), target = new THREE.Vector3(), e0 = new THREE.Vector3(), t0 = new THREE.Vector3()
    let d = 0, d0 = 0
    /** the outline's picture's width and height (px) */
    const size = (cam: THREE.PerspectiveCamera) => {
      const ps = SHOP.map((p) => px(cam, p))
      return [Math.max(...ps.map((p) => p[0])) - Math.min(...ps.map((p) => p[0])), Math.max(...ps.map((p) => p[1])) - Math.min(...ps.map((p) => p[1]))]
    }
    given('1600×900、閉店：照第 1515 項框（外輪廓的邊）和照店的中心框', () => {
      d0 = fitAll(SHOP, FWD, 35, W / H, FREE_ROOM, 1, e0, t0, SHIFT)
      d = fitAll(SHOP, FWD, 35, W / H, FREE_ROOM, 1, eye, target, SHIFT, MID)
    })
    then('站的遠近：照外輪廓的邊框 37.89（門前與後院的地加深以前 34.73），照店的中心多不到 5%', () => {
      expect(d0).toBeCloseTo(37.89, 1)
      expect(d / d0).toBeLessThan(1.05)
    })
    and('整塊地都看得到，店只比地加深以前小一成', () => { expect(d).toBeLessThan(35.73 * 1.11) })
    and('店在畫面上至少一樣高、一樣寬的 99%', () => {
      const [w, h] = size(lens(eye, target)), [w0, h0] = size(lens(e0, t0))
      expect(h / h0).toBeGreaterThan(0.99)
      expect(w / w0).toBeGreaterThan(0.99)
    })
    and('中心放在地面上（十字正下方的地面）要站遠一成以上', () => {
      const e = new THREE.Vector3(), t = new THREE.Vector3()
      expect(fitAll(SHOP, FWD, 35, W / H, FREE_ROOM, 1, e, t, SHIFT, V(...footMiddle(SHOP_OUTLINE))) / d0).toBeGreaterThan(1.1)
    })
  })

  scenario('店的中心在地板下：拉近、往低處轉，鏡頭停在店裡的地板上，跟中心在地板上的時候一樣高（不鑽到地板底下）', ({ then, and }) => {
    /** where the camera stops brought all the way in, looking at `look` from the way `way` (a unit vector, up from it) */
    const stop = (look: THREE.Vector3, way: THREE.Vector3) => look.clone().addScaledVector(way, nearOver(1.8, 10, 10 * way.y, SHOP_FLOOR_Y - look.y))
    then('店裡的地板在 0，店的中心在它下面 4.36 公尺（地塊的地面再往下 2.5）', () => {
      expect(SHOP_FLOOR_Y).toBe(0)
      expect(SHOP_FLOOR_Y - SHOP_MIDDLE[1]).toBeCloseTo(4.364, 3)
    })
    and('不論從多高的角度看，最近的地方鏡頭離地板都是 1.8 乘上視線往上的比例', () => {
      for (const polar of [0, 0.4, 0.91, 1.2, Math.PI * 0.45]) {
        const camera = stop(MID, V(Math.sin(polar), Math.cos(polar), 0))
        expect(camera.y - SHOP_FLOOR_Y).toBeCloseTo(1.8 * Math.cos(polar), 9)
      }
    })
    and('閉店的總覽（往下看 38 度）滾輪拉到底：鏡頭停在地板上 1.1 公尺；照地塊的地面量（上一版）停在地板下 0.75 公尺，看到的是地板的底面', () => {
      const eye = new THREE.Vector3(), target = new THREE.Vector3()
      fitAll(SHOP, FWD, 35, W / H, FREE_ROOM, 1, eye, target, SHIFT, MID)
      const way = eye.clone().sub(target).normalize()
      expect(stop(target, way).y - SHOP_FLOOR_Y).toBeCloseTo(1.11, 2)
      const ground = SHOP_MIDDLE[1] + MIDDLE_UNDER
      const was = target.clone().addScaledVector(way, nearOver(1.8, 10, 10 * way.y, ground - target.y))
      expect(was.y - SHOP_FLOOR_Y).toBeCloseTo(-0.75, 2)
    })
    and('往低處轉到最低（81 度）：鏡頭在地板上 0.28 公尺、整塊地外面（離店的中心 29 公尺，地塊最遠的角 15.5），鑽不進石牆或地塊', () => {
      const polar = Math.PI * 0.45, camera = stop(MID, V(Math.sin(polar), Math.cos(polar), 0))
      expect(camera.y - SHOP_FLOOR_Y).toBeCloseTo(0.28, 2)
      const off = Math.hypot(camera.x - MID.x, camera.z - MID.z), plot = Math.max(...SHOP.map((p) => Math.hypot(p.x - MID.x, p.z - MID.z)))
      expect(off).toBeCloseTo(29.3, 1)
      expect(off).toBeGreaterThan(plot + 5)
    })
    and('看著街上、後院的東西（門口的碎石、紙箱、地塊的四個角）：上面沒有店裡的地板，照舊能靠近到 1.8', () => {
      for (const [x, y, z] of [[5.64, -1.81, -9.88], [4.38, -1.84, -11.25], [15.294, -1.864, -2.366], [-6.298, -1.861, 13.634], [-15.514, -1.864, 1.355]]) {
        expect(underShop(x, z)).toBe(0)
        expect(nearOver(1.8, 10, 6, (SHOP_FLOOR_Y - y) * underShop(x, z))).toBe(1.8)
      }
    })
    and('店的中心、廚房、座位在地板下面：整段算；軸心從街上滑進牆下，慢慢退開，不會一下跳開', () => {
      expect(underShop(MID.x, MID.z)).toBe(1)
      let last = 0
      for (let k = 0; k <= 60; k++) {
        const u = underShop(5.64 + (MID.x - 5.64) * (k / 60), -9.88 + (MID.z + 9.88) * (k / 60))
        expect(u).toBeGreaterThanOrEqual(last)
        expect(u - last).toBeLessThan(0.13)
        last = u
      }
      expect(last).toBe(1)
    })
    and('看著地板上或更高的東西：照舊 1.8', () => {
      expect(nearOver(1.8, 10, 6, 0)).toBe(1.8)
      expect(nearOver(1.8, 10, 6, -2)).toBe(1.8)
    })
  })

  // ---- (第 1809 項，店主：「我發現按數字鍵1的時候，模型可以置中些」「縮放感會一值偏移，有點怪」) 框好、轉、拉近拉遠、換鏡頭都照 scene/interact/shopFrame 的規則擺
  /** the shut shop's overview, framed (no board), and what the rule goes by */
  const shut = (fov = 35) => {
    const eye = new THREE.Vector3(), target = new THREE.Vector3()
    const off = fitAll(SHOP, FWD, 35, W / H, FREE_ROOM, 1, eye, target, SHIFT, MID)
    const f: Framed = { off, yaw: yawOf(eye, target), lean: leanOf(SHOP, MID, FWD, off, Math.tan(THREE.MathUtils.degToRad(35) / 2) * SHIFT) }
    return { cam: lens(eye, target, fov), target, f, eye }
  }
  type Shut = ReturnType<typeof shut>
  /** put where the rule has it, `off` from the point, as Scene does each time it's been turned or zoomed */
  const put = ({ cam, target, f }: Shut, off = cam.position.distanceTo(target), seenX = 0) => {
    standAt(f, cam.position, target, off, cam.projectionMatrix, cam.projectionMatrixInverse, seenX)
    cam.lookAt(target)
  }
  /** turned by the orbit controls (round their target), then put where the rule has it */
  const spin = (s: Shut, dTheta: number, dPhi: number) => {
    const o = new THREE.Spherical().setFromVector3(s.cam.position.clone().sub(s.target))
    o.theta += dTheta
    o.phi = THREE.MathUtils.clamp(o.phi + dPhi, 0.01, Math.PI * 0.45)
    s.cam.position.setFromSpherical(o).add(s.target)
    put(s)
  }
  /** the outline's picture's edges (px) */
  const edges = (cam: THREE.PerspectiveCamera) => {
    const ps = SHOP.map((p) => px(cam, p)), xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1])
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), foot: Math.max(...ys) }
  }
  const FLOOR = V(SHOP_MIDDLE[0], SHOP_FLOOR_Y, SHOP_MIDDLE[2])

  scenario('按 1（閉店、沒有菜單板）：整間店在畫面左右正中間，兩邊留得一樣多', ({ given, then, and }) => {
    const w = {} as { s: Shut }
    given('1600×900 的畫布、舞台是左邊 960', () => { w.s = shut() })
    then('外輪廓左邊、右邊留的空白一樣寬（差不到 0.01 像素）', () => { const e = edges(w.s.cam); expect(e.left - (W - e.right)).toBeCloseTo(0, 2) })
    and('上下照舊：店的中心在畫面的正中間那條橫線上，整間都在畫面裡、至少一邊剛好貼邊', () => {
      expect(px(w.s.cam, MID)[1]).toBeCloseTo(450, 2)
      const ps = SHOP.map((p) => p.clone().project(w.s.cam))
      const fill = Math.max(...ps.map((p) => Math.abs(p.x) / (1 - FREE_ROOM.side)), ...ps.map((p) => (p.y > 0 ? p.y / (1 - FREE_ROOM.top) : -p.y / (1 - FREE_ROOM.bottom))))
      expect(fill).toBeLessThanOrEqual(1 + 1e-6)
      expect(fill).toBeCloseTo(1, 4)
    })
    and('原本把店的中心擺在正中間：店偏右三十像素以上', () => {
      const s = shut(), t = s.target.clone(), cam = lens(s.eye, t)
      bringUnder(MID, cam.position, t, cam.projectionMatrixInverse, 0, 0)
      cam.lookAt(t)
      const e = edges(cam)
      expect((e.left + e.right) / 2 - 800).toBeGreaterThan(30)
    })
    and('框好的就是規則擺的那一處（一放手、一轉都不會跳）', () => {
      const was = w.s.cam.position.clone()
      expect(standing(w.s.f, w.s.cam.position, w.s.target, w.s.cam.projectionMatrix, 0)).toBe(true)
      put(w.s)
      expect(w.s.cam.position.distanceTo(was)).toBeLessThan(1e-6)
    })
  })

  scenario('營業中、菜單板在右邊：整間店在舞台的左右正中間', ({ then }) => {
    const eye = new THREE.Vector3(), target = new THREE.Vector3()
    fitAll(SHOP, FWD, 35, STAGE / H, FREE_ROOM, 1, eye, target, 0, MID)
    then('舞台 0～960，兩邊留得一樣多', () => { const e = edges(lens(eye, target)); expect(e.left - (STAGE - e.right)).toBeCloseTo(0, 2) })
  })

  scenario('左右轉：繞著店的中心轉，轉開以後中心就在畫面正中間，轉回來跟原來一模一樣', ({ given, when, then, and }) => {
    const w = {} as { s: Shut; was: THREE.Vector3; seen: number[] }
    given('閉店的總覽', () => { w.s = shut(); w.was = w.s.cam.position.clone() })
    when('一次 3 度，往左轉一整圈', () => { w.seen = []; for (let i = 0; i < 120; i++) { spin(w.s, Math.PI / 60, 0); w.seen.push(px(w.s.cam, MID)[0] - 800) } })
    then('轉開 60 度以後，店的中心在畫面正中間（不到 0.01 像素），一直到再轉回來前 60 度', () => { for (const x of w.seen.slice(20, 99)) expect(Math.abs(x)).toBeLessThan(0.01) })
    and('轉開的那 60 度，中心是慢慢移過去的：每轉 1 度 2 像素左右', () => { for (let i = 1; i < 120; i++) expect(Math.abs(w.seen[i] - w.seen[i - 1])).toBeLessThan(7.5) })
    and('轉完一圈回到原來的位置，沒有累積偏移', () => { expect(w.s.cam.position.distanceTo(w.was)).toBeLessThan(1e-6) })
  })

  scenario('滾輪拉近：對著店的地板中心拉近，不會往上滑走；拉回來回到原位', ({ given, when, then, and }) => {
    const w = {} as { s: Shut; was: THREE.Vector3; seen: number[] }
    const offOf = (s: Shut) => { const [x, y] = px(s.cam, FLOOR); return Math.hypot(x - 800, y - 450) }
    given('閉店的總覽，地板的中心離畫面正中間一百多像素（店框在畫面裡，中心比較高）', () => { w.s = shut(); w.was = w.s.cam.position.clone(); w.seen = [offOf(w.s)]; expect(w.seen[0]).toBeLessThan(160) })
    when('一格一格拉近到 6 公尺', () => { for (let off = w.s.f.off * 0.9; off > 6; off *= 0.9) { put(w.s, off); w.seen.push(offOf(w.s)) } })
    then('一路上地板的中心都沒有離得更遠，拉近一點之後就在正中間附近', () => {
      expect(Math.max(...w.seen)).toBeLessThan(w.seen[0] + 1)
      for (let i = 1; i < w.seen.length && w.seen[i] > 60; i++) expect(w.seen[i]).toBeLessThanOrEqual(w.seen[i - 1] + 1)
      expect(Math.min(...w.seen)).toBeLessThan(25)
    })
    and('要是對著地板下那一點拉近：到 9.5 公尺時已經滑開四百像素以上', () => {
      const s = shut(), k = 9.5 / s.f.off
      s.cam.position.sub(MID).multiplyScalar(k).add(MID)
      s.target.sub(MID).multiplyScalar(k).add(MID)
      s.cam.lookAt(s.target)
      expect(offOf(s)).toBeGreaterThan(400)
    })
    and('拉回原來的遠近：跟一開始一模一樣', () => { put(w.s, w.s.f.off); expect(w.s.cam.position.distanceTo(w.was)).toBeLessThan(1e-6) })
  })

  scenario('進出開發者模式換鏡頭（35 度換 40 度再換回來）、選單收起來：店都在畫面正中間，換回來跟原來一樣', ({ given, when, then, and }) => {
    const w = {} as { s: Shut; was: THREE.Vector3 }
    given('閉店的總覽（35 度）', () => { w.s = shut(); w.was = w.s.cam.position.clone() })
    when('鏡頭一格一格換到 40 度', () => { for (const fov of [36, 37.5, 39, 40]) { w.s.cam.fov = fov; w.s.cam.updateProjectionMatrix(); put(w.s) } })
    then('店左右還是置中（差不到半個像素），中心還在那條橫線上', () => {
      const e = edges(w.s.cam)
      expect(Math.abs((e.left + e.right) / 2 - 800)).toBeLessThan(8)
      expect(px(w.s.cam, MID)[1]).toBeCloseTo(450, 2)
    })
    and('換回 35 度：跟原來一樣', () => {
      for (const fov of [38, 36, 35]) { w.s.cam.fov = fov; w.s.cam.updateProjectionMatrix(); put(w.s) }
      expect(w.s.cam.position.distanceTo(w.was)).toBeLessThan(1e-6)
    })
    and('菜單板出來，看得到的中間往左移：店跟著慢慢滑過去，方向不變', () => {
      const way = w.s.target.clone().sub(w.s.cam.position).normalize()
      let seen = 0
      const to = STAGE / W - 1
      for (let i = 0; i < 200; i++) { seen += (to - seen) * 0.1; put(w.s, undefined, seen) }
      const e = edges(w.s.cam)
      expect(Math.abs((e.left + e.right) / 2 - 480)).toBeLessThan(40)
      expect(w.s.target.clone().sub(w.s.cam.position).normalize().distanceTo(way)).toBeLessThan(1e-9)
    })
  })

  scenario('分得出畫面還是不是照著店的中心：轉、拉近拉遠還是；平移、開發者模式按 F 看別的東西就不是了', ({ given, then, and }) => {
    const w = {} as { s: Shut }
    const held = (s: Shut, any = false) => standing(s.f, s.cam.position, s.target, s.cam.projectionMatrix, 0, any)
    given('閉店的總覽', () => { w.s = shut() })
    then('剛框好：是', () => { expect(held(w.s)).toBe(true) })
    and('轉 20 步、再拉近一半：還是', () => { for (let i = 0; i < 20; i++) spin(w.s, 0.05, 0.01); put(w.s, w.s.f.off / 2); expect(held(w.s)).toBe(true) })
    and('攝影機和目標一起往右平移 2 公尺：不是（滑到一半的時候，左右在哪都算，上下還得在中間）', () => {
      const s = shut(), by = (n: 0 | 1) => { const d = new THREE.Vector3().setFromMatrixColumn(s.cam.matrixWorld, n).multiplyScalar(2); s.cam.position.add(d); s.target.add(d); s.cam.lookAt(s.target) }
      by(0)
      expect(held(s)).toBe(false)
      expect(held(s, true)).toBe(true)
      by(1)
      expect(held(s, true)).toBe(false)
    })
    and('開發者模式按 F 看一件擺設（目標換成它、攝影機退到 6 公尺外）：不是', () => {
      const s = shut(), off = s.cam.position.clone().sub(s.target).setLength(6)
      s.target.set(3, 0.8, 2)
      s.cam.position.copy(s.target).add(off)
      s.cam.lookAt(s.target)
      expect(held(s)).toBe(false)
      expect(held(s, true)).toBe(false)
    })
  })
})
