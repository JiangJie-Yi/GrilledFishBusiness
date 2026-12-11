import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { shoeStand, outlineOf, type CabDoor, type CabRoom, type ShoeStand } from '@/game/guests/shoeStand'

// (item 1463: bowing to their cubby they leant back or aside (their whole group tipped over the bar's x), and bowed the right way their heads went
// into the cupboard: where they stand is worked out with how they bow)

/** a figure as the customers are made (its own units: feet at 0, facing +z): a round body 0.26 out to its neck at 0.55, a head 0.3 round about 0.8
 * up, its mitts at its sides; points over each part's surface */
function figure(): Float32Array {
  const p: number[] = []
  for (let y = 0; y <= 0.55; y += 0.025) for (let k = 0; k < 24; k++) { const a = (k / 24) * 2 * Math.PI; p.push(0.26 * Math.sin(a), y, 0.26 * Math.cos(a)) }
  const ball = (cx: number, cy: number, cz: number, r: number) => {
    for (let i = 0; i <= 12; i++) for (let k = 0; k < 24; k++) {
      const t = (i / 12) * Math.PI, a = (k / 24) * 2 * Math.PI
      p.push(cx + r * Math.sin(t) * Math.sin(a), cy + r * Math.cos(t), cz + r * Math.sin(t) * Math.cos(a))
    }
  }
  ball(0, 0.8, 0, 0.3)
  ball(-0.31, 0.26, 0.05, 0.065)
  ball(0.31, 0.26, 0.05, 0.065)
  return new Float32Array(p)
}
const FIG = figure()
const OUTLINE = outlineOf(FIG, () => true)
/** a grown-up's size in the room, and a child's */
const GROWN = 0.82, CHILD = 0.64
/** the cupboard (the room's units): 0.86 along, 0.22 deep, 0.525 high, a vase with its flowers on its top; a lower door hinged at -0.2 opening
 * toward the room, its free edge 0.19 along at +u, its handle near that edge */
const ROOM: CabRoom = { body: { u0: -0.43, u1: 0.43, v0: -0.22, v1: 0, y0: 0, y1: 0.525 }, on: [{ u: 0, v: -0.1, r: 0.1, y0: 0.525, y1: 0.9 }] }
const DOOR_L: CabDoor = { hu: -0.2, hv: -0.02, side: 1, w: 0.1935, t: 0.02, y0: 0.084, y1: 0.29, swing: (75 * Math.PI) / 180 }
const HANDLE_L = -0.2 + 0.155
const DOOR_R: CabDoor = { ...DOOR_L, hu: 0.2, side: -1 }
const HANDLE_R = 0.2 - 0.155
const BOW = 0.16, CLEAR = 0.012

/** the figure's points stood there, bowed so far (worked out here on its own: three's turn about y to face the way, then leant forward from its feet) */
function placed(st: ShoeStand, scale: number, bow: number) {
  const yaw = Math.atan2(st.fu, st.fv), out: [number, number, number][] = []
  for (let i = 0; i < FIG.length; i += 3) {
    const x = FIG[i] * scale, y = FIG[i + 1] * scale, z = FIG[i + 2] * scale
    const yb = y * Math.cos(bow) - z * Math.sin(bow), zb = z * Math.cos(bow) + y * Math.sin(bow)
    out.push([st.u + x * Math.cos(yaw) + zb * Math.sin(yaw), yb, st.v - x * Math.sin(yaw) + zb * Math.cos(yaw)])
  }
  return out
}
/** how many of those points are in the cupboard or on its top */
function inCupboard(pts: [number, number, number][]) {
  const b = ROOM.body
  return pts.filter(([u, y, v]) => (u > b.u0 && u < b.u1 && v > b.v0 && v < b.v1 && y > b.y0 && y < b.y1)
    || ROOM.on.some((r) => y > r.y0 && y < r.y1 && Math.hypot(u - r.u, v - r.v) < r.r)).length
}
/** how many are in the door's leaf turned `t` open from shut */
function inLeaf(pts: [number, number, number][], d: CabDoor, t: number) {
  return pts.filter(([u, y, v]) => {
    if (y < d.y0 || y > d.y1) return false
    const a = (u - d.hu) * d.side, b = v - d.hv, a1 = a * Math.cos(t) + b * Math.sin(t), b1 = -a * Math.sin(t) + b * Math.cos(t)
    return a1 > 0 && a1 < d.w && b1 > 0 && b1 < d.t
  }).length
}
/** how many are in the door's leaf at any of its turns from shut to open, every 5 degrees */
function inDoorWay(pts: [number, number, number][], d: CabDoor) {
  let n = 0
  for (let deg = 0; deg <= 75; deg += 5) n += inLeaf(pts, d, (deg * Math.PI) / 180)
  return n
}
/** their breadth, mitts and all, at a size: twice the furthest the outline comes out from their middle */
const breadth = (scale: number) => {
  let r = 0
  for (let i = 0; i < OUTLINE.length; i += 3) r = Math.max(r, Math.hypot(OUTLINE[i], OUTLINE[i + 2]))
  return 2 * r * scale
}

feature('鞋櫃前開櫃門、放鞋時站的位置', () => {
  scenario('站在櫃門把手那一側，門甩開時不會打到人', ({ given, when, then, and }) => {
    const w: { st: ShoeStand | null } = { st: null }
    given('一扇往右邊打開的下層櫃門（鉸鏈在左，把手靠右邊）', () => {})
    when('大人要在這一格放鞋', () => { w.st = shoeStand(ROOM, DOOR_L, HANDLE_L, OUTLINE, GROWN, BOW, CLEAR) })
    then('站的位置在把手的右邊（門開過來的另一邊）', () => expect(w.st!.u).toBeGreaterThan(HANDLE_L))
    and('門從關到全開的每個角度，都沒有碰到站著的人', () => expect(inDoorWay(placed(w.st!, GROWN, 0), DOOR_L)).toBe(0))
    and('人面向把手', () => {
      const l = Math.hypot(HANDLE_L - w.st!.u, w.st!.v)
      expect(w.st!.fu).toBeCloseTo((HANDLE_L - w.st!.u) / l, 5)
      expect(w.st!.fv).toBeCloseTo(-w.st!.v / l, 5)
    })
  })

  scenario('往前彎到最深，頭和身體都不進鞋櫃，也不碰櫃上的花瓶', ({ given, when, then, and }) => {
    const w: { st: ShoeStand | null } = { st: null }
    given('鞋櫃上擺著插花的花瓶', () => {})
    when('大人要在下層這一格放鞋', () => { w.st = shoeStand(ROOM, DOOR_L, HANDLE_L, OUTLINE, GROWN, BOW, CLEAR) })
    then('照原本的深度彎腰', () => expect(w.st!.bow).toBe(BOW))
    and('彎到一半、彎到最深，都沒有一點在鞋櫃或花瓶裡', () => {
      expect(inCupboard(placed(w.st!, GROWN, BOW / 2))).toBe(0)
      expect(inCupboard(placed(w.st!, GROWN, BOW))).toBe(0)
    })
    and('站直的時候也沒有', () => expect(inCupboard(placed(w.st!, GROWN, 0))).toBe(0))
  })

  scenario('彎下去時也不碰到開到底的櫃門', ({ given, when, then }) => {
    const w: { st: ShoeStand | null } = { st: null }
    given('櫃門開到底（75 度），人彎下去放鞋', () => {})
    when('大人要在這一格放鞋', () => { w.st = shoeStand(ROOM, DOOR_L, HANDLE_L, OUTLINE, GROWN, BOW, CLEAR) })
    then('彎到一半、彎到最深，都沒有一點在開著的門板裡', () => {
      expect(inLeaf(placed(w.st!, GROWN, w.st!.bow / 2), DOOR_L, DOOR_L.swing)).toBe(0)
      expect(inLeaf(placed(w.st!, GROWN, w.st!.bow), DOOR_L, DOOR_L.swing)).toBe(0)
    })
  })

  scenario('彎腰時站的地方，離把手不比站直時遠太多', ({ given, when, then }) => {
    const w: { straight: ShoeStand | null; bowed: ShoeStand | null } = { straight: null, bowed: null }
    given('同一格鞋櫃', () => {})
    when('大人站直、彎腰時各站在哪裡', () => {
      w.straight = shoeStand(ROOM, DOOR_L, HANDLE_L, OUTLINE, GROWN, 0, CLEAR)
      w.bowed = shoeStand(ROOM, DOOR_L, HANDLE_L, OUTLINE, GROWN, BOW, CLEAR)
    })
    then('彎腰時離把手最多比站直時遠八分之一個身寬', () => {
      const reach = (s: ShoeStand) => Math.hypot(s.u - HANDLE_L, s.v)
      expect(reach(w.bowed!)).toBeLessThanOrEqual(reach(w.straight!) + breadth(GROWN) / 8 + 1e-9)
    })
  })

  scenario('門往另一邊開，就站另一邊', ({ given, when, then, and }) => {
    const w: { st: ShoeStand | null } = { st: null }
    given('一扇往左邊打開的櫃門（鉸鏈在右）', () => {})
    when('大人要在這一格放鞋', () => { w.st = shoeStand(ROOM, DOOR_R, HANDLE_R, OUTLINE, GROWN, BOW, CLEAR) })
    then('站在把手的左邊', () => expect(w.st!.u).toBeLessThan(HANDLE_R))
    and('門甩開時一樣不會打到人', () => expect(inDoorWay(placed(w.st!, GROWN, 0), DOOR_R)).toBe(0))
  })

  scenario('小孩個子小，站得比大人靠近', ({ given, when, then }) => {
    const w: { grown: ShoeStand | null; child: ShoeStand | null } = { grown: null, child: null }
    given('同一格鞋櫃', () => {})
    when('大人和小孩各要在這一格放鞋', () => {
      w.grown = shoeStand(ROOM, DOOR_L, HANDLE_L, OUTLINE, GROWN, BOW, CLEAR)
      w.child = shoeStand(ROOM, DOOR_L, HANDLE_L, OUTLINE, CHILD, BOW, CLEAR)
    })
    then('小孩離把手比較近', () => {
      const reach = (s: ShoeStand) => Math.hypot(s.u - HANDLE_L, s.v)
      expect(reach(w.child!)).toBeLessThan(reach(w.grown!))
    })
  })

  scenario('腳只能站在玄關地上，退不夠遠時就彎淺一點', ({ given, when, then, and }) => {
    const w: { room: CabRoom; st: ShoeStand | null } = { room: ROOM, st: null }
    given('玄關的地只到鞋櫃前面一小段（再往外是台階），站直剛好夠', () => {
      // (room to stand up straight where they'd stand to, no further out nor along)
      const straight = shoeStand(ROOM, DOOR_L, HANDLE_L, OUTLINE, GROWN, 0, CLEAR)!
      w.room = { ...ROOM, feet: (u, v) => Math.abs(u - straight.u) < 0.03 && v <= straight.v + 0.01 }
    })
    when('大人要在這一格放鞋', () => { w.st = shoeStand(w.room, DOOR_L, HANDLE_L, OUTLINE, GROWN, BOW, CLEAR) })
    then('站的地方在玄關地上', () => expect(w.room.feet!(w.st!.u, w.st!.v)).toBe(true))
    and('彎得比原本淺', () => expect(w.st!.bow).toBeLessThan(BOW))
    and('彎下去也不進鞋櫃', () => expect(inCupboard(placed(w.st!, GROWN, w.st!.bow))).toBe(0))
  })

  scenario('彎腰時不站到玄關的走道上，站不下就彎淺一點', ({ given, when, then, and }) => {
    const w: { most: number; st: ShoeStand | null } = { most: 0, st: null }
    given('彎到最深要站的地方，比走道邊還外面', () => {
      const deep = shoeStand(ROOM, DOOR_L, HANDLE_L, OUTLINE, GROWN, BOW, CLEAR)!, straight = shoeStand(ROOM, DOOR_L, HANDLE_L, OUTLINE, GROWN, 0, CLEAR)!
      w.most = (deep.v + straight.v) / 2
    })
    when('彎著腰最遠只能站到走道邊', () => { w.st = shoeStand(ROOM, DOOR_L, HANDLE_L, OUTLINE, GROWN, BOW, CLEAR, w.most) })
    then('腳在走道邊以內', () => expect(w.st!.v).toBeLessThanOrEqual(w.most))
    and('彎得比原本淺', () => expect(w.st!.bow).toBeLessThan(BOW))
    and('彎下去不進鞋櫃，門甩開時也不碰到人', () => {
      expect(inCupboard(placed(w.st!, GROWN, w.st!.bow))).toBe(0)
      expect(inDoorWay(placed(w.st!, GROWN, 0), DOOR_L)).toBe(0)
    })
  })

  scenario('連站直都要站到走道上時，照站直要的地方站，不會沒地方站', ({ given, when, then, and }) => {
    const w: { straight: ShoeStand | null; st: ShoeStand | null } = { straight: null, st: null }
    given('彎著腰一點都不能離開鞋櫃', () => { w.straight = shoeStand(ROOM, DOOR_L, HANDLE_L, OUTLINE, GROWN, 0, CLEAR) })
    when('大人要在這一格放鞋', () => { w.st = shoeStand(ROOM, DOOR_L, HANDLE_L, OUTLINE, GROWN, BOW, CLEAR, 0) })
    then('不彎腰', () => expect(w.st!.bow).toBe(0))
    and('站在站直時要站的地方', () => {
      expect(w.st!.u).toBeCloseTo(w.straight!.u, 6)
      expect(w.st!.v).toBeCloseTo(w.straight!.v, 6)
    })
  })
})
