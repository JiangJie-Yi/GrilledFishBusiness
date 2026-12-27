import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { fitAll, type FitRoom } from '@/scene/interact/frameFit'
import { FREE_ROOM, SHOP_OUTLINE } from '@/data/views'

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
/** the shop's outline as measured (data/views), and the way the free view looks (its camera as the owner turned it, measured in the game;
 * item 1515, as their picture has it) */
const SHOP = SHOP_OUTLINE.map(([x, y, z]) => V(x, y, z))
/** the shop as it stood in the owner's picture (item 1515): the ground's corners where they were before item 1976 ran it out before and behind the
 * shop and put the street lamp up (SHOP_OUTLINE's first seven) */
const SHOP_1515 = [...[[13.677, -1.864, -1.188], [12.529, -1.861, -0.08], [-4.116, -1.861, 12.044], [-4.423, -1.864, 11.995], [-13.332, -1.864, -0.235], [4.768, -1.864, -13.419]].map(([x, y, z]) => V(x, y, z)), ...SHOP.slice(7)]
const FWD = V(-0.785, -0.6178, 0.0465).normalize()
/** a box of a shop: 12 by 9 and 3.5 high, turned 36 degrees round as the room is */
const BOX = (() => {
  const turn = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), THREE.MathUtils.degToRad(36))
  const out: THREE.Vector3[] = []
  for (const x of [-6, 6]) for (const z of [-4.5, 4.5]) for (const y of [-1.2, 2.3]) out.push(V(x, y, z).applyQuaternion(turn).add(V(-2.9, 0, 1.2)))
  return out
})()
const ROOM: FitRoom = { side: 0.04, top: 0.1, bottom: 0.05 }
/** where each point lands in a frame (-1 to 1 across and up), seen from `eye` looking at `target` with a `fov` lens, `aspect` wide */
const seen = (points: THREE.Vector3[], eye: THREE.Vector3, target: THREE.Vector3, aspect: number, fov = 35) => {
  const cam = new THREE.PerspectiveCamera(fov, aspect, 0.1, 1000)
  cam.position.copy(eye)
  cam.lookAt(target)
  cam.updateMatrixWorld()
  return points.map((p) => p.clone().project(cam))
}
/** how full the frame is either way: 1 right up to the room left round it */
const fill = (ps: THREE.Vector3[], room: FitRoom) => ({
  left: Math.max(...ps.map((p) => -p.x)) / (1 - room.side), right: Math.max(...ps.map((p) => p.x)) / (1 - room.side),
  top: Math.max(...ps.map((p) => p.y)) / (1 - room.top), bottom: Math.max(...ps.map((p) => -p.y)) / (1 - room.bottom),
})
const fit = (points: THREE.Vector3[], aspect: number, room = ROOM, share = 1, fwd = FWD, shift = 0) => {
  const eye = new THREE.Vector3(), target = new THREE.Vector3()
  const off = fitAll(points, fwd, 35, aspect, room, share, eye, target, shift)
  return { eye, target, off }
}

feature('自由視角看得到整間店（第 1492 項）', () => {
  scenario('店主的視窗 1920×911：店放進左邊 60% 的舞台，整間都在、四周留邊', ({ given, then, and }) => {
    let f = fit(SHOP, 1152 / 911, FREE_ROOM)
    given('舞台 1152×911、35 度的鏡頭、店主轉的方向', () => { f = fit(SHOP, 1152 / 911, FREE_ROOM) })
    then('店的外輪廓每一點都在舞台裡，左右留 4%、上面 10%、下面 6%', () => {
      const n = fill(seen(SHOP, f.eye, f.target, 1152 / 911), FREE_ROOM)
      for (const v of Object.values(n)) expect(v).toBeLessThanOrEqual(1 + 1e-6)
    })
    and('上下剛好貼著留的邊（不多退，店不會小得浪費畫面），左右置中', () => {
      const n = fill(seen(SHOP, f.eye, f.target, 1152 / 911), FREE_ROOM)
      expect(Math.max(n.top, n.bottom)).toBeCloseTo(1, 5)
      expect(Math.abs(n.left - n.right)).toBeLessThan(0.08)
    })
    and('鏡頭退到 38 左右（第 1492 項那時 35、更早 23.1，切掉了店的前面、門口的屋簷和後牆的頂；第 1976 項門前與後院的地加深，再退 3）', () => {
      expect(f.off).toBeGreaterThan(35)
      expect(f.off).toBeLessThan(40)
    })
  })

  scenario('右邊沒有菜單板時（閉店，或營業中收起來），店放在整個畫面的正中間、上下留邊，跟店主擺的那張一樣（第 1515 項）；鏡頭還是對著左邊舞台的中心，菜單板進出時畫面不會滑', ({ given, then, and }) => {
    // (the canvas 1920x911, the stage its left 1152 (60%): the lens's middle at the stage's, x 576)
    const SHIFT = (960 - 576) / (911 / 2)
    let f = fit(SHOP, 1920 / 911, FREE_ROOM, 1, FWD, SHIFT)
    const onScreen = (f0 = f, shop = SHOP) => {
      const f = f0
      const cam = new THREE.PerspectiveCamera(35, 1920 / 911, 0.1, 1000)
      cam.setViewOffset(1920, 911, 960 - 576, 0, 1920, 911)
      cam.updateProjectionMatrix()
      cam.position.copy(f.eye)
      cam.lookAt(f.target)
      cam.updateMatrixWorld()
      const ps = shop.map((p) => p.clone().project(cam))
      return { l: Math.min(...ps.map((p) => p.x)), r: Math.max(...ps.map((p) => p.x)), b: Math.min(...ps.map((p) => p.y)), t: Math.max(...ps.map((p) => p.y)) }
    }
    given('畫布 1920×911、舞台是左邊的 1152、右邊沒有菜單板', () => { f = fit(SHOP, 1920 / 911, FREE_ROOM, 1, FWD, SHIFT) })
    then('店的外輪廓整個在畫面裡，上面留 10%、下面留 6%', () => {
      const s = onScreen()
      expect(s.t).toBeCloseTo(1 - FREE_ROOM.top, 3)
      expect(s.b).toBeGreaterThanOrEqual(-(1 - FREE_ROOM.bottom) - 1e-6)
      expect(s.l).toBeGreaterThan(-1)
      expect(s.r).toBeLessThan(1)
    })
    and('店在整個畫面的中間（不是擠在左邊 60%，右邊空著），跟店主那張一樣稍微偏左 2.4%', () => {
      const s = onScreen()
      expect((s.l + s.r) / 2).toBeCloseTo(-FREE_ROOM.lean, 2)
    })
    and('那張照片裡的店（門前與後院的地還沒加深）用同一套規則框，跟店主擺的差不到畫面的 1%（左 -0.611、右 0.563、下 -0.940、上 0.904）', () => {
      const s = onScreen(fit(SHOP_1515, 1920 / 911, FREE_ROOM, 1, FWD, SHIFT), SHOP_1515)
      expect(Math.abs(s.l - -0.611)).toBeLessThan(0.01)
      expect(Math.abs(s.r - 0.563)).toBeLessThan(0.01)
      expect(Math.abs(s.b - -0.94)).toBeLessThan(0.01)
      expect(Math.abs(s.t - 0.904)).toBeLessThan(0.01)
    })
    and('站的遠近跟菜單打開時一樣（上下先貼邊），只是往旁邊移', () => {
      expect(f.off).toBeCloseTo(fit(SHOP, 1152 / 911, FREE_ROOM).off, 1)
    })
  })

  scenario('鏡頭照給的方向看，看著店的正中間', ({ then, and }) => {
    const f = fit(BOX, 16 / 9)
    then('從鏡頭到它看的那一點，就是給的方向', () => { expect(f.target.clone().sub(f.eye).normalize().distanceTo(FWD)).toBeLessThan(1e-9) })
    and('看的那一點在店前後的正中間', () => {
      const z = BOX.map((p) => p.dot(FWD))
      expect(f.target.dot(FWD)).toBeCloseTo((Math.min(...z) + Math.max(...z)) / 2, 6)
    })
  })

  scenario('視窗越窄退得越遠，每種形狀都看得到全部', ({ then, and }) => {
    const shapes = [2.4, 16 / 9, 1.6, 4 / 3, 1, 0.75, 0.45]
    then('越窄的退得越遠（或一樣遠）', () => {
      const offs = shapes.map((a) => fit(SHOP, a).off)
      for (let i = 1; i < offs.length; i++) expect(offs[i]).toBeGreaterThanOrEqual(offs[i - 1] - 1e-9)
    })
    and('每一種都整間在畫面裡，一邊剛好貼邊', () => {
      for (const a of shapes) {
        const f = fit(SHOP, a), n = fill(seen(SHOP, f.eye, f.target, a), ROOM)
        for (const v of Object.values(n)) expect(v).toBeLessThanOrEqual(1 + 1e-6)
        expect(Math.max(...Object.values(n))).toBeCloseTo(1, 5)
      }
    })
  })

  scenario('選單打開時的舞台只佔畫布的一部分，店放進舞台裡', ({ given, then }) => {
    let f = fit(BOX, 1400 / 700, ROOM, 700 / 911)
    given('畫布 1920×911，舞台寬 1400、高 700，鏡頭的中心對著舞台的中心', () => { f = fit(BOX, 1400 / 700, ROOM, 700 / 911) })
    then('每一角都在舞台的範圍裡', () => {
      // (seen through the whole canvas's lens: the stage is 1400 of its 1920 across and 700 of its 911 up, about the same middle)
      for (const p of seen(BOX, f.eye, f.target, 1920 / 911)) {
        expect(Math.abs(p.x) * 1920).toBeLessThanOrEqual(1400 * (1 - ROOM.side) + 1e-6)
        expect(p.y * 911).toBeLessThanOrEqual(700 * (1 - ROOM.top) + 1e-6)
        expect(-p.y * 911).toBeLessThanOrEqual(700 * (1 - ROOM.bottom) + 1e-6)
      }
    })
  })
})
