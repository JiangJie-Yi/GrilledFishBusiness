import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { fitAll, leanOf } from '@/scene/interact/frameFit'
import { keepPivot } from '@/scene/interact/orbitGuard'
import { standAt, standing, yawOf, type Framed } from '@/scene/interact/shopFrame'
import { FREE_ROOM } from '@/data/views'
import { FACES, UP_LINE, UP_MIDDLE, UP_PAN, WALL_H, wallsAway, type P3 } from '@/game/staff/dormView'
import { DESK_CUSHION, ROOM, SLEEP, SPOTS, STAIR_TOP, TABLE, seatOf } from '@/game/staff/dormPlaces'

// (item 2016, the owner's 「然後2樓視角要跟一樓一樣可以360度轉。」, the third time after items 426 and 1640)
const V = ([x, y, z]: P3) => new THREE.Vector3(x, y, z)
const LINE = UP_LINE.map(V), MID = V(UP_MIDDLE)
const DEG = Math.PI / 180, FOV = 40
/** the view as it comes in: from the open front, 29.4 degrees down (data/views' `back` 11 and `up` 6.2) */
const FWD = new THREE.Vector3(0, -6.2, -11).normalize()
/** the window, the stage the lens is set on its left 60%, no board out: the whole window's what's seen */
const W = 1920, H = 911, STAGE = 1152
const SHIFT = (W / 2 - STAGE / 2) / (H / 2)
const lens = () => {
  const cam = new THREE.PerspectiveCamera(FOV, W / H, 0.1, 1000)
  cam.setViewOffset(W, H, W / 2 - STAGE / 2, 0, W, H)
  cam.updateProjectionMatrix()
  return cam
}
const framedNow = () => {
  const eye = new THREE.Vector3(), target = new THREE.Vector3()
  const off = fitAll(LINE, FWD, FOV, W / H, FREE_ROOM, 1, eye, target, SHIFT, MID)
  const f: Framed = { off, yaw: yawOf(eye, target), lean: leanOf(LINE, MID, FWD, off, Math.tan((FOV / 2) * DEG) * SHIFT), at: MID }
  return { f, eye, target }
}
const px = (cam: THREE.PerspectiveCamera, eye: THREE.Vector3, target: THREE.Vector3, p: THREE.Vector3) => {
  cam.position.copy(eye); cam.lookAt(target); cam.updateMatrixWorld(true)
  const v = p.clone().project(cam)
  return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]
}
/** the walls that can be taken away, each the upright piece of its inner face's plane: across (`by` x or z at `at`), from `a` to `b` along the other, up to `h` */
const WALLS = [
  { id: 'left', by: 'x', at: FACES.left, a: ROOM.z0, b: ROOM.z1, h: WALL_H }, { id: 'right', by: 'x', at: FACES.right, a: ROOM.z0, b: ROOM.z1, h: WALL_H },
  { id: 'back', by: 'z', at: FACES.back, a: ROOM.x0, b: ROOM.x1, h: WALL_H }, { id: 'front', by: 'z', at: FACES.front, a: ROOM.x0, b: ROOM.x1, h: WALL_H },
  // (item 2031: the closet's doors, between the left wall and where they sleep)
  { id: 'closet', by: 'x', at: SLEEP.x0, a: ROOM.z0, b: SLEEP.curtain, h: WALL_H },
] as const
/** what's to be seen from anywhere: those sat round the table, stood at the stair's head, before the television, on the mats at the front; (item 2031) in the kitchen, at the owner's desk, at the brazier, at
 * the washing machine; and from its front and its left where they sleep (behind the bathroom from the right) */
const SEEN: THREE.Vector3[] = [...[0, 1, 2, 3].map((k) => seatOf(k as 0 | 1 | 2 | 3)), STAIR_TOP, SPOTS.shelf, SPOTS.mat, TABLE, SPOTS.kettle, SPOTS.fridge, DESK_CUSHION, SPOTS.brazier, SPOTS.washer, SPOTS.closet]
  .map((p) => new THREE.Vector3(p.x, 0.5, p.z))
/** the camera, `off` from the middle, `yaw` round and `up` from the level (degrees) */
const eyeAt = (off: number, yaw: number, up: number) => MID.clone().add(new THREE.Vector3(Math.sin(yaw * DEG) * Math.cos(up * DEG), Math.sin(up * DEG), Math.cos(yaw * DEG) * Math.cos(up * DEG)).multiplyScalar(off))

feature('二樓的視角跟一樓一樣，360 度轉、拉近拉遠、滑動（第 2016 項）', () => {
  scenario('轉一整圈、從平看到俯看：看得到房間裡每一個人待的地方，擋在中間的牆都拿掉', ({ given, then, and }) => {
    const { f } = framedNow(), hits: string[] = [], bare: string[] = []
    given('每 5 度一個方向、仰角 9～75 度、框好的距離與拉近一半', () => {
      for (const off of [f.off, f.off / 2]) for (let yaw = 0; yaw < 360; yaw += 5) for (const up of [9, 20, 29.4, 50, 75]) {
        const eye = eyeAt(off, yaw, up), away = wallsAway(eye.x, eye.z)
        for (const w of WALLS) {
          if (away[w.id]) continue
          for (const p of SEEN) {
            const e = w.by === 'x' ? eye.x : eye.z, q = w.by === 'x' ? p.x : p.z, k = (w.at - e) / (q - e)
            if (!(k > 0 && k < 1)) continue
            const at = eye.clone().lerp(p, k), along = w.by === 'x' ? at.z : at.x
            if (at.y < w.h && along > w.a && along < w.b) hits.push(`${w.id} ${yaw}° ${up}° (${p.x}, ${p.z})`)
          }
        }
        // (out past at least one of them, those beyond the room are there: never open to nothing behind it)
        const far = { left: Math.sin(yaw * DEG) > 0.35, right: Math.sin(yaw * DEG) < -0.35, back: Math.cos(yaw * DEG) > 0.35, front: Math.cos(yaw * DEG) < -0.35, closet: Math.sin(yaw * DEG) > 0.35 && Math.cos(yaw * DEG) > 0 }
        for (const w of WALLS) if (far[w.id] && away[w.id]) bare.push(`${w.id} ${yaw}° ${up}°`)
      }
    })
    then('沒有一面留著的牆擋在鏡頭和人中間', () => { expect(hits).toEqual([]) })
    and('房間另一邊的牆都在（從後面看出去不是空的）', () => { expect(bare).toEqual([]) })
  })

  // (item 2031: the room over twice as big, its middle 8.2 m off; before 6.31, 7.4 at the most)
  scenario('一上樓整個房間就在看得到的正中間；房間大了一倍多，只比以前遠三成', ({ given, then, and }) => {
    const { f, eye, target } = framedNow(), cam = lens()
    let xs: number[] = [], ys: number[] = []
    given('1920×911、菜單沒開', () => { const ps = LINE.map((p) => px(cam, eye, target, p)); xs = ps.map((p) => p[0]); ys = ps.map((p) => p[1]) })
    then('房間、壁櫥、浴室、陽台都在畫面裡，左右留的一樣多', () => {
      expect(Math.min(...ys)).toBeGreaterThan(0); expect(Math.max(...ys)).toBeLessThan(H)
      expect(Math.min(...xs)).toBeGreaterThan(0); expect(Math.max(...xs)).toBeLessThan(W)
      expect(Math.abs(Math.min(...xs) - (W - Math.max(...xs)))).toBeLessThan(2)
    })
    and('以前離看的地方 6.31 公尺', () => { expect(f.off).toBeGreaterThan(5); expect(f.off).toBeLessThan(6.31 * 1.32) })
  })

  scenario('轉到哪、拉多近，房間的中間一直在畫面正中間，轉回來就是原來的畫面', ({ given, when, then, and }) => {
    const { f, eye, target } = framedNow(), cam = lens(), e = eye.clone(), t = target.clone()
    const go = (yaw: number, up: number, off: number) => {
      e.copy(eyeAt(1, yaw, up)); t.copy(MID)
      standAt(f, e, t, off, cam.projectionMatrix, cam.projectionMatrixInverse, 0)
    }
    given('照一樓的規則站', () => { expect(standing(f, eye, target, cam.projectionMatrix, 0)).toBe(true) })
    then('每 15 度、近到 0.9 公尺：中間的那一點離畫面正中間不到 1 px（正面剛框好時除外：左右置中）', () => {
      for (let yaw = 75; yaw <= 285; yaw += 15) for (const up of [9, 29.4, 60, 89]) for (const off of [f.off, 4, 0.9]) {
        go(yaw, up, off)
        const [x, y] = px(cam, e, t, MID)
        expect(Math.hypot(x - W / 2, y - H / 2), `${yaw}° ${up}° ${off}`).toBeLessThan(1)
      }
    })
    when('轉回正面、拉回原來的遠近', () => { go(0, Math.atan2(6.2, 11) / DEG, f.off) })
    and('跟剛上樓時同一個地方', () => { expect(e.distanceTo(eye)).toBeLessThan(1e-6); expect(t.distanceTo(target)).toBeLessThan(1e-6) })
  })

  scenario('用右鍵滑動：滑到房間外面就停在邊上，不會把房間甩出畫面', ({ then }) => {
    then('滑再遠，繞著轉的那一點都在房間（含壁櫥、浴室）的範圍裡', () => {
      const box = new THREE.Box3(V(UP_PAN[0]), V(UP_PAN[1])), at = MID.clone()
      for (const by of [[9, 0, 0], [-20, 3, 0], [0, -5, 8], [2, 0, -30]] as const) {
        keepPivot(at, at.clone().add(new THREE.Vector3(...by)), box, at)
        expect(box.containsPoint(at)).toBe(true)
      }
    })
  })
})
