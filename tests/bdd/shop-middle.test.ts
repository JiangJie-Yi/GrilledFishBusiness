import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { fitAll } from '@/scene/interact/frameFit'
import { bringUnder, heldUnder, ndcOf, pivotShift, pointUnder } from '@/scene/interact/screenPivot'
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
/** turned as the orbit controls turn it (round its target), then carried round `pivot` (Scene's item 1681 listener) */
function turn(cam: THREE.PerspectiveCamera, target: THREE.Vector3, pivot: THREE.Vector3, dTheta: number, dPhi: number) {
  const from = cam.position.clone().sub(target)
  const s = new THREE.Spherical().setFromVector3(from)
  s.theta += dTheta
  s.phi = THREE.MathUtils.clamp(s.phi + dPhi, 0.01, Math.PI * 0.45)
  cam.position.setFromSpherical(s).add(target)
  const d = pivotShift(target, pivot, from, cam.position.clone().sub(target), new THREE.Vector3())
  cam.position.add(d)
  target.add(d)
  cam.lookAt(target)
}
/** the menu folded away (shut): the whole window is what's seen, its middle 320 px right of the lens's (fitAll's shift, in the frame's half
 * heights); as the projection has it (−1..1 across the canvas, scene/interact/screenPivot's seenMiddle), the canvas's own middle: 0 */
const SHIFT = (W / 2 - STAGE / 2) / (H / 2)

feature('整間店的中心在畫面正中間，轉、拉近拉遠都繞著它（第 1758 項）', () => {
  scenario('店的中心：從正上方看是外輪廓包圍盒的正中間（店主畫的十字：後院土地、貨架、玄關雨棚整棟的正中間），高度在地塊的地面下 1.5 公尺', ({ then, and }) => {
    then('左右、前後在最遠兩點的中間', () => {
      expect(footMiddle([[0, 0, 0], [2, 4, -6], [1, -2, 3]])).toEqual([1, -2, -1.5])
      for (const i of [0, 2]) {
        const v = SHOP.map((p) => p.getComponent(i))
        expect(SHOP_MIDDLE[i]).toBeCloseTo((Math.min(...v) + Math.max(...v)) / 2, 9)
      }
    })
    and('高度在最低的那一點（地塊的地面）下 1.5 公尺', () => {
      expect(MIDDLE_UNDER).toBe(1.5)
      expect(SHOP_MIDDLE[1]).toBeCloseTo(Math.min(...SHOP.map((p) => p.y)) - MIDDLE_UNDER, 9)
    })
  })

  scenario('閉店的總覽框得跟第 1515 項一樣緊：店的中心在畫面正中間，站得遠不到 3%，店畫得一樣大', ({ given, then, and }) => {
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
    then('站的遠近：第 1515 項 34.73，照店的中心多不到 3%', () => {
      expect(d0).toBeCloseTo(34.73, 1)
      expect(d / d0).toBeLessThan(1.03)
    })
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
    then('店裡的地板在 0，店的中心在它下面 3.36 公尺（地塊的地面再往下 1.5）', () => {
      expect(SHOP_FLOOR_Y).toBe(0)
      expect(SHOP_FLOOR_Y - SHOP_MIDDLE[1]).toBeCloseTo(3.364, 3)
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
    and('往低處轉到最低（81 度）：鏡頭在地板上 0.28 公尺、整塊地外面（離店的中心 23 公尺，地塊最遠的角 13.5），鑽不進石牆或地塊', () => {
      const polar = Math.PI * 0.45, camera = stop(MID, V(Math.sin(polar), Math.cos(polar), 0))
      expect(camera.y - SHOP_FLOOR_Y).toBeCloseTo(0.28, 2)
      const off = Math.hypot(camera.x - MID.x, camera.z - MID.z), plot = Math.max(...SHOP.map((p) => Math.hypot(p.x - MID.x, p.z - MID.z)))
      expect(off).toBeCloseTo(23, 0)
      expect(off).toBeGreaterThan(plot + 5)
    })
    and('看著街上、後院的東西（門口的碎石、紙箱、地塊的四個角）：上面沒有店裡的地板，照舊能靠近到 1.8', () => {
      for (const [x, y, z] of [[5.64, -1.81, -9.88], [4.38, -1.84, -11.25], [13.677, -1.864, -1.188], [-4.116, -1.861, 12.044], [-13.332, -1.864, -0.235]]) {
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

  scenario('閉店、沒有菜單板：店的中心就在整個畫面的正中間，整間都在畫面裡', ({ given, then, and }) => {
    const eye = new THREE.Vector3(), target = new THREE.Vector3()
    given('1600×900 的畫布、舞台是左邊 960、照店主轉的方向對著店的中心擺', () => {
      fitAll(SHOP, FWD, 35, W / H, FREE_ROOM, 1, eye, target, SHIFT, MID)
    })
    then('店的中心畫在 (800, 450)', () => {
      const [x, y] = px(lens(eye, target), MID)
      expect(Math.hypot(x - 800, y - 450)).toBeLessThan(0.01)
    })
    and('外輪廓每一點都在畫面裡、留著邊，至少一邊剛好貼邊（不多退）', () => {
      const cam = lens(eye, target)
      const ps = SHOP.map((p) => p.clone().project(cam))
      const fill = Math.max(...ps.map((p) => Math.abs(p.x) / (1 - FREE_ROOM.side)), ...ps.map((p) => (p.y > 0 ? p.y / (1 - FREE_ROOM.top) : -p.y / (1 - FREE_ROOM.bottom))))
      expect(fill).toBeLessThanOrEqual(1 + 1e-6)
      expect(fill).toBeCloseTo(1, 4)
    })
    and('轉的時候（第 1681 項取畫面正中間、目標深度那一點）取到的就是店的中心', () => {
      const cam = lens(eye, target)
      const p = pointUnder(cam.position, target, cam.projectionMatrixInverse, 0, 0, new THREE.Vector3())
      expect(p.distanceTo(MID)).toBeLessThan(1e-6)
    })
    and('左右、上下連轉 60 步，店的中心一直在畫面正中間（偏不到 0.01 像素）', () => {
      const cam = lens(eye, target)
      let worst = 0
      for (let i = 0; i < 60; i++) {
        turn(cam, target, MID, 0.04, i % 3 === 0 ? 0.012 : -0.005)
        const [x, y] = px(cam, MID)
        worst = Math.max(worst, Math.hypot(x - 800, y - 450))
      }
      expect(worst).toBeLessThan(0.01)
    })
  })

  scenario('營業中、菜單板在右邊：店的中心在舞台的正中間，目標就是店的中心', ({ then }) => {
    const eye = new THREE.Vector3(), target = new THREE.Vector3()
    fitAll(SHOP, FWD, 35, STAGE / H, FREE_ROOM, 1, eye, target, 0, MID)
    then('目標就是店的中心，畫在舞台中間 (480, 450)', () => {
      expect(target.distanceTo(MID)).toBeLessThan(1e-9)
      const [x, y] = px(lens(eye, target), MID)
      expect(Math.hypot(x - 480, y - 450)).toBeLessThan(0.01)
    })
  })

  scenario('滾輪拉近拉遠是朝著畫面正中間那一點，店的中心不會滑走', ({ given, when, then, and }) => {
    const eye = new THREE.Vector3(), target = new THREE.Vector3()
    given('閉店的總覽', () => { fitAll(SHOP, FWD, 35, W / H, FREE_ROOM, 1, eye, target, SHIFT, MID) })
    let cam = lens(eye, target)
    when('拉近到一半、再拉遠到 1.3 倍（Scene 的滾輪：攝影機和目標一起對著那一點縮放）', () => {
      cam = lens(eye, target)
      for (const k of [0.5, 2.6]) {
        const p = pointUnder(cam.position, target, cam.projectionMatrixInverse, 0, 0, new THREE.Vector3())
        cam.position.sub(p).multiplyScalar(k).add(p)
        target.sub(p).multiplyScalar(k).add(p)
        cam.lookAt(target)
      }
    })
    then('店的中心還在 (800, 450)', () => {
      const [x, y] = px(cam, MID)
      expect(Math.hypot(x - 800, y - 450)).toBeLessThan(0.01)
    })
    and('原本（攝影機沿著自己的視線往目標拉近）拉近到一半，店的中心就滑走上百像素', () => {
      const e = new THREE.Vector3(), t = new THREE.Vector3()
      fitAll(SHOP, FWD, 35, W / H, FREE_ROOM, 1, e, t, SHIFT, MID)
      e.sub(t).multiplyScalar(0.5).add(t)
      const [x, y] = px(lens(e, t), MID)
      expect(Math.hypot(x - 800, y - 450)).toBeGreaterThan(100)
    })
  })

  scenario('進出開發者模式換鏡頭（35 度換 40 度再換回來），店的中心留在畫面正中間', ({ given, when, then }) => {
    const eye = new THREE.Vector3(), target = new THREE.Vector3()
    given('閉店的總覽（35 度）', () => { fitAll(SHOP, FWD, 35, W / H, FREE_ROOM, 1, eye, target, SHIFT, MID) })
    let cam = lens(eye, target)
    when('鏡頭一格一格換到 40 度再換回 35 度，每一格先記下店的中心畫在哪、換完把攝影機往旁邊移回去（Scene 的鏡頭緩動）', () => {
      cam = lens(eye, target)
      const at = new THREE.Vector2()
      for (const fov of [36, 37.5, 39, 40, 38, 36, 35]) {
        ndcOf(MID, cam.position, target, cam.projectionMatrix, at)
        cam.fov = fov
        cam.updateProjectionMatrix()
        bringUnder(MID, cam.position, target, cam.projectionMatrixInverse, at.x, at.y)
        cam.lookAt(target)
      }
    })
    then('店的中心還在 (800, 450)', () => {
      const [x, y] = px(cam, MID)
      expect(Math.hypot(x - 800, y - 450)).toBeLessThan(0.01)
    })
  })

  scenario('換鏡頭時不移攝影機（原本），店的中心就往舞台中心滑四十幾像素', ({ then }) => {
    then('35 度換 40 度，店的中心從 (800, 450) 滑到 757 左右', () => {
      const eye = new THREE.Vector3(), target = new THREE.Vector3()
      fitAll(SHOP, FWD, 35, W / H, FREE_ROOM, 1, eye, target, SHIFT, MID)
      const cam = lens(eye, target)
      cam.fov = 40
      cam.updateProjectionMatrix()
      const [x] = px(cam, MID)
      expect(x).toBeCloseTo(480 + 320 * Math.tan(THREE.MathUtils.degToRad(17.5)) / Math.tan(THREE.MathUtils.degToRad(20)), 1)
      expect(800 - x).toBeGreaterThan(40)
    })
  })

  scenario('開發者模式的總覽（照它原本的遠近）往旁邊移到店的中心在畫面正中間', ({ given, then, and }) => {
    const eye = V(21.7, 15.5, 2.2), target = V(0, 0.3, -1.2)
    const was = eye.distanceTo(target)
    let cam = lens(eye, target)
    given('原本的總覽（看著 0, 0.3, -1.2），開發者模式的鏡頭 40 度', () => {
      cam = lens(eye, target, 40)
      bringUnder(MID, eye, target, cam.projectionMatrixInverse, 0, 0)
      cam = lens(eye, target, 40)
    })
    then('店的中心畫在 (800, 450)', () => {
      const [x, y] = px(cam, MID)
      expect(Math.hypot(x - 800, y - 450)).toBeLessThan(0.01)
    })
    and('方向不變、遠近差不多（只是往旁邊移），目標跟店的中心一樣深', () => {
      expect(target.clone().sub(eye).normalize().distanceTo(V(0, 0.3, -1.2).sub(V(21.7, 15.5, 2.2)).normalize())).toBeLessThan(1e-9)
      expect(Math.abs(eye.distanceTo(target) - was)).toBeLessThan(3)
      const fwd = target.clone().sub(eye).normalize()
      expect(MID.clone().sub(eye).dot(fwd)).toBeCloseTo(eye.distanceTo(target), 6)
    })
  })

  scenario('營業中按 G 進開發者模式（菜單板收起來）：店的中心滑到整個畫面的正中間，再轉也不偏', ({ given, when, then, and }) => {
    const eye = new THREE.Vector3(), target = new THREE.Vector3()
    let cam = lens(eye, target)
    given('營業中的總覽：店的中心在舞台中間 (480, 450)', () => {
      fitAll(SHOP, FWD, 35, STAGE / H, FREE_ROOM, 1, eye, target, 0, MID)
      cam = lens(eye, target)
      const [x] = px(cam, MID)
      expect(x).toBeCloseTo(480, 2)
    })
    const way = new THREE.Vector3()
    when('鏡頭換成 40 度（店的中心留在原處），同時一格一格往整個畫面的中間滑（Scene 每格滑剩下的一成，到了就停）', () => {
      cam = lens(eye, target)
      way.subVectors(target, cam.position).normalize()
      const at = new THREE.Vector2()
      for (let i = 0; i < 400; i++) {
        if (cam.fov < 40) {
          ndcOf(MID, cam.position, target, cam.projectionMatrix, at)
          cam.fov = Math.min(40, cam.fov + 0.5)
          cam.updateProjectionMatrix()
          bringUnder(MID, cam.position, target, cam.projectionMatrixInverse, at.x, at.y)
        }
        ndcOf(MID, cam.position, target, cam.projectionMatrix, at)
        const dx = 0 - at.x, dy = -at.y
        const near = dx * dx + dy * dy < 1e-6
        bringUnder(MID, cam.position, target, cam.projectionMatrixInverse, at.x + dx * (near ? 1 : 0.1), at.y + dy * (near ? 1 : 0.1))
        cam.lookAt(target)
        if (near && cam.fov >= 40) break
      }
    })
    then('店的中心畫在 (800, 450)，攝影機的方向沒變（只往旁邊移）', () => {
      const [x, y] = px(cam, MID)
      expect(Math.hypot(x - 800, y - 450)).toBeLessThan(0.05)
      expect(target.clone().sub(cam.position).normalize().distanceTo(way)).toBeLessThan(1e-9)
    })
    and('還是照著店的中心（Scene 轉的時候就繞著它）', () => {
      expect(heldUnder(MID, cam.position, target, cam.projectionMatrix, 0, 0)).toBe(true)
    })
    and('左右連轉 40 步，店的中心一直在 (800, 450)', () => {
      let worst = 0
      for (let i = 0; i < 40; i++) {
        turn(cam, target, MID, -0.05, i % 2 ? 0.01 : -0.004)
        const [x, y] = px(cam, MID)
        worst = Math.max(worst, Math.hypot(x - 800, y - 450))
      }
      expect(worst).toBeLessThan(0.05)
    })
  })

  scenario('分得出畫面還是不是照著店的中心：轉、拉近拉遠還是；平移、開發者模式按 F 看別的東西就不是了', ({ given, then, and }) => {
    const eye = new THREE.Vector3(), target = new THREE.Vector3()
    given('閉店的總覽', () => { fitAll(SHOP, FWD, 35, W / H, FREE_ROOM, 1, eye, target, SHIFT, MID) })
    const held = (cam: THREE.PerspectiveCamera, t: THREE.Vector3, any = false) => heldUnder(MID, cam.position, t, cam.projectionMatrix, 0, 0, any)
    then('剛框好：是', () => { expect(held(lens(eye, target), target)).toBe(true) })
    and('繞著它轉 20 步、再對著它拉近一半：還是', () => {
      const t = target.clone(), cam = lens(eye, t)
      for (let i = 0; i < 20; i++) turn(cam, t, MID, 0.05, 0.01)
      cam.position.sub(MID).multiplyScalar(0.5).add(MID)
      t.sub(MID).multiplyScalar(0.5).add(MID)
      cam.lookAt(t)
      expect(held(cam, t)).toBe(true)
    })
    and('攝影機和目標一起往右平移 2 公尺：不是（滑到一半的時候，左右在哪都算，上下還得在中間）', () => {
      const t = target.clone(), cam = lens(eye, t)
      const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(2)
      cam.position.add(right)
      t.add(right)
      cam.lookAt(t)
      expect(held(cam, t)).toBe(false)
      expect(held(cam, t, true)).toBe(true)
      const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1).multiplyScalar(2)
      cam.position.add(up)
      t.add(up)
      cam.lookAt(t)
      expect(held(cam, t, true)).toBe(false)
    })
    and('開發者模式按 F 看一件擺設（目標換成它、攝影機退到 6 公尺外）：不是', () => {
      const t = V(3, 0.8, 2), cam = lens(eye, t)
      const off = eye.clone().sub(target).setLength(6)
      cam.position.copy(t).add(off)
      cam.lookAt(t)
      expect(held(cam, t)).toBe(false)
      expect(held(cam, t, true)).toBe(false)
    })
  })
})
