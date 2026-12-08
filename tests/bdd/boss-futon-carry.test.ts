import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { LIFT_BEATS, RISE_S, RISE_TOTAL, STOW_S, behindDoorS, changeS, liftPose, riseBeat, stowS } from '@/game/staff/bossStamina'
import { CARRY_CLEAR, CARRY_OUTS, carryPoses, carryWay, stackHits, type Doorway, type Flat, type Floor, type Gait, type Stack } from '@/game/staff/carryWay'

// (item 1364, the owner's 「折好的被子改成抱著走」)
const ks = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n)

feature('老闆起床折好被子，抱著走去員工門收好', () => {
  scenario('起床的順序：坐起、站起、折被、抱起被子，然後才出發', ({ then, and }) => {
    then('折完被子之後才抱起來', () => {
      const fold = RISE_S.sit + RISE_S.stand
      expect(riseBeat(fold + RISE_S.fold / 2).phase).toBe('fold')
      expect(riseBeat(fold + RISE_S.fold + RISE_S.lift / 2).phase).toBe('lift')
    })
    and('抱好了才算起床完、出發去員工門', () => {
      expect(riseBeat(RISE_TOTAL - 0.01).phase).toBe('lift')
      expect(riseBeat(RISE_TOTAL + 0.01).phase).toBe('done')
    })
    and('每一段依序出現，不跳、不倒回', () => {
      const order = ['sit', 'stand', 'fold', 'lift', 'done']
      let at = 0
      for (const k of ks(400)) {
        const i = order.indexOf(riseBeat(k * (RISE_TOTAL + 0.5)).phase)
        expect(i).toBeGreaterThanOrEqual(at)
        expect(i - at).toBeLessThanOrEqual(1)
        at = i
      }
      expect(at).toBe(order.length - 1)
    })
    and('抱起來要花一點時間，看得出是抱起來的', () => { expect(RISE_S.lift).toBeGreaterThanOrEqual(0.8) })
  })

  scenario('抱起被子：手先伸到被子遠端，再挺腰抬起，最後收到肚子前', ({ then, and }) => {
    then('依序是伸手、抬起、收進懷裡', () => {
      expect(liftPose(LIFT_BEATS.reach / 2).phase).toBe('reach')
      expect(liftPose(LIFT_BEATS.reach + LIFT_BEATS.up / 2).phase).toBe('up')
      expect(liftPose(LIFT_BEATS.reach + LIFT_BEATS.up + LIFT_BEATS.hug / 2).phase).toBe('hug')
      expect(liftPose(1)).toEqual({ phase: 'hug', grip: 1, bend: 0, up: 1, hug: 1 })
      expect(liftPose(0)).toMatchObject({ grip: 0, bend: 1, up: 0, hug: 0 })
    })
    and('手還沒抓好，被子不會離地', () => {
      for (const k of ks(200)) { const p = liftPose(k); if (p.grip < 1) expect(p.up).toBe(0) }
    })
    and('腰挺直多少，被子就抬起多少：彎著腰抓、一邊挺直一邊抬', () => {
      for (const k of ks(200)) { const p = liftPose(k); expect(p.bend + p.up).toBeCloseTo(1, 9) }
    })
    and('被子抬到手的高度之前，不會往肚子收', () => {
      for (const k of ks(200)) { const p = liftPose(k); if (p.up < 1) expect(p.hug).toBe(0) }
    })
    and('動作只往前、不倒回：手越伸越到位、越抬越高、越收越近', () => {
      let was = liftPose(0)
      for (const k of ks(400)) {
        const p = liftPose(k)
        expect(p.grip).toBeGreaterThanOrEqual(was.grip)
        expect(p.up).toBeGreaterThanOrEqual(was.up)
        expect(p.hug).toBeGreaterThanOrEqual(was.hug)
        expect(p.bend).toBeLessThanOrEqual(was.bend)
        was = p
      }
    })
    and('每一刻的數值都在 0 到 1 之間', () => {
      for (const k of [-0.5, ...ks(50), 1.5]) {
        const p = liftPose(k)
        for (const v of [p.grip, p.bend, p.up, p.hug]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1) }
      }
    })
  })

  scenario('進了員工門把被子收好：要換衣服就跟換衣服一起，沒要換就收好馬上出來', ({ then, and }) => {
    then('要換衣服：在門後的時間就是換衣服的時間（被子順手收好）', () => {
      expect(behindDoorS(true, false)).toBe(changeS(false))
      expect(behindDoorS(true, true)).toBe(changeS(true))
    })
    and('穿工作服睡的（沒換衣服）：只收被子，比換衣服快，但不是一瞬間', () => {
      expect(behindDoorS(false, false)).toBe(stowS(false))
      expect(stowS(false)).toBeLessThan(changeS(false))
      expect(stowS(false)).toBeGreaterThan(0)
      expect(STOW_S).toBeGreaterThanOrEqual(0.5)
    })
    and('被叫的時候（店要開、有人要用火爐）收得更快，但不省掉', () => {
      expect(stowS(true)).toBeLessThan(stowS(false))
      expect(stowS(true)).toBeGreaterThan(0)
      expect(behindDoorS(false, true)).toBe(stowS(true))
    })
  })
})

// (item 1364: his way to the staff's door with the stack in his arms, on a floor of rectangles: the staff's wall along x at z 0, its doorway's
// middle at x 0, the room out at z > 0; he's coming along the wall from x 4.8 facing -x, as from his futon's foot)
type Rect = { x0: number; x1: number; z0: number; z1: number }
const BODY = 0.26
const floorOf = (rects: Rect[], room: Rect): Floor => {
  const taken = (p: Flat, h: number) => rects.some((r) => p.x + h > r.x0 && p.x - h < r.x1 && p.z + h > r.z0 && p.z - h < r.z1)
  const free = (p: Flat) => p.x > room.x0 + BODY && p.x < room.x1 - BODY && p.z > room.z0 + BODY && p.z < room.z1 - BODY && !taken(p, BODY)
  const route = (a: Flat, b: Flat) => {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.05)
    for (let i = 1; i < n; i++) if (!free({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n })) return null
    return [a, b]
  }
  return { taken, free, route }
}
const WALL: Rect = { x0: -9, x1: 9, z0: -0.4, z1: 0 }
const DOOR: Doorway = { wall: { x: 0, z: 0 }, out: { x: 0, z: 1 } }
const STACK: Stack = { near: 0.48, far: 1.45, half: 0.595 }
const turnLike = (cur: number, want: number, dt: number) => {
  const d = Math.atan2(Math.sin(want - cur), Math.cos(want - cur)), most = 6 * dt
  return cur + Math.max(-most, Math.min(most, d * (1 - Math.exp(-dt * 8))))
}
const GAIT: Gait = { look: 0.9, speed: 0.9, turn: turnLike, square: 0.05 }
const RUN: Gait = { ...GAIT, speed: 1.92 }
const HERE: Flat = { x: 4.8, z: 1.64 }, FACING = -Math.PI / 2, OUT0 = 1.95
const IN_YAW = Math.atan2(-DOOR.out.x, -DOOR.out.z)
// (the corner by the door as the shop has it: the side wall round it 1.3 off the doorway's line, a potted bamboo in the corner beside the
// doorway (on the map up to his height: its pot, and its leaves over it out to 0.27 off the doorway's line))
const SIDE_WALL: Rect = { x0: -4, x1: -1.3, z0: -0.4, z1: 8 }
const BAMBOO: Rect = { x0: -1.37, x1: -0.27, z0: 0.3, z1: 1.3 }
const ROOM: Rect = { x0: -6, x1: 7, z0: 0, z1: 8 }
// (a stool by his futon's foot, as the shop has one: 0.75 on from where he stands to set off and 1.08 out into the room, its cushion 0.82
// across)
const STOOL: Rect = { x0: 4.05 - 0.41, x1: 4.05 + 0.41, z0: 2.72 - 0.41, z1: 2.72 + 0.41 }
// (the bar's rounded end beside his way, as the shop has it: 0.4 off the straight line from where he sets off to where he comes round to the
// doorway, his body clear of it, the stack's side not)
const COUNTER_END: Rect = { x0: 3.2, x1: 4.4, z0: 3.03, z1: 4.5 }
/** his own steps along `pts`, every tenth of each stretch, on the floor's free squares */
const allFree = (floor: Floor, pts: Flat[]) => {
  for (let i = 1; i < pts.length; i++) for (let k = 0; k <= 10; k++) {
    const a = pts[i - 1], b = pts[i]
    if (!floor.free({ x: a.x + ((b.x - a.x) * k) / 10, z: a.z + ((b.z - a.z) * k) / 10 })) return false
  }
  return true
}

feature('老闆抱著被子走去員工門：先想好在哪裡轉向門口，抱著的被子一路不掃到東西', () => {
  scenario('門前空空的：走到門前停下、原地轉向門口，跟以前一樣', ({ given, when, then, and }) => {
    let floor: Floor, way: ReturnType<typeof carryWay>
    given('員工門前和旁邊都沒有東西', () => { floor = floorOf([WALL], ROOM) })
    when('他抱著被子出發去員工門', () => { way = carryWay(HERE, FACING, DOOR, STACK, GAIT, floor, OUT0) })
    then('就在門前最近的那一點轉身，不繞路', () => {
      expect(way).not.toBeNull()
      expect(way!.out).toBe(OUT0)
      expect(way!.arc).toBe(false)
    })
    and('一路上被子底下都是空的', () => { expect(way!.hits).toBe(0) })
  })

  scenario('門在牆角、門邊有盆竹子：不在門前原地轉，改從房間這頭繞過來正對門口', ({ given, when, then, and }) => {
    let floor: Floor, way: ReturnType<typeof carryWay>
    given('門的一邊 1.3 公尺就是側牆（廁所門那面），門邊牆角有盆竹子', () => { floor = floorOf([WALL, SIDE_WALL, BAMBOO], { ...ROOM, x0: -1.3 }) })
    when('他抱著被子出發去員工門', () => { way = carryWay(HERE, FACING, DOOR, STACK, GAIT, floor, OUT0) })
    then('以前的走法（走到門前 1.95 公尺處原地轉身）被子會撞到東西，所以不那樣走', () => {
      const poses = carryPoses([HERE, { x: 0, z: OUT0 }], FACING, IN_YAW, GAIT)
      expect(stackHits(poses, STACK, DOOR, OUT0, floor)).toBeGreaterThan(0)
      expect(way).not.toBeNull()
      expect(way!.out > OUT0 || way!.arc).toBe(true)
    })
    and('選的走法一路上被子底下都是空的（照他實際邊走邊轉的樣子算）', () => {
      expect(way!.hits).toBe(0)
      expect(stackHits(carryPoses(way!.pts, FACING, IN_YAW, GAIT), STACK, DOOR, way!.out, floor)).toBe(0)
    })
    and('最後停在門口正前方那條線上，從那裡直直走進去', () => {
      const end = way!.pts[way!.pts.length - 1]
      expect(end.x).toBeCloseTo(0, 6)
      expect(end.z).toBeCloseTo(way!.out, 6)
      expect(way!.out).toBeLessThanOrEqual(OUT0 + CARRY_OUTS[CARRY_OUTS.length - 1] + 1e-9)
    })
    and('他自己走的每一步都踩在空地上', () => { expect(allFree(floor, way!.pts)).toBe(true) })
  })

  scenario('被子腳邊有張圓凳：起步時不直接轉向門口，被子不掃到凳子', ({ given, when, then, and }) => {
    let floor: Floor, way: ReturnType<typeof carryWay>
    given('同一個牆角、同一盆竹子，被子腳邊靠房間那側還有一張圓凳', () => { floor = floorOf([WALL, SIDE_WALL, BAMBOO, STOOL], { ...ROOM, x0: -1.3 }) })
    when('他抱著被子出發去員工門', () => { way = carryWay(HERE, FACING, DOOR, STACK, GAIT, floor, OUT0) })
    then('一起步就直直走向門口那條線的話（他自己走得過去），被子側邊會掃到凳子', () => {
      expect(way).not.toBeNull()
      const straight = [HERE, { x: 0, z: way!.out }]
      expect(floor.route(straight[0], straight[1])).not.toBeNull()
      expect(stackHits(carryPoses(straight, FACING, IN_YAW, GAIT), STACK, DOOR, way!.out, floor)).toBeGreaterThan(0)
    })
    and('他選的走法一路上被子底下都是空的', () => {
      expect(way!.hits).toBe(0)
      expect(stackHits(carryPoses(way!.pts, FACING, IN_YAW, GAIT), STACK, DOOR, way!.out, floor)).toBe(0)
    })
    and('他自己走的每一步都踩在空地上', () => { expect(allFree(floor, way!.pts)).toBe(true) })
  })

  scenario('路邊有吧台的圓弧端：走的路離它留出被子的寬度，被子不擦進檯面', ({ given, when, then, and }) => {
    let floor: Floor, way: ReturnType<typeof carryWay>
    given('同一個牆角、同一盆竹子，從他出發的地方往門口去的路邊，有吧台的一端', () => { floor = floorOf([WALL, SIDE_WALL, BAMBOO, COUNTER_END], { ...ROOM, x0: -1.3 }) })
    when('他抱著被子出發去員工門', () => { way = carryWay(HERE, FACING, DOOR, STACK, GAIT, floor, OUT0) })
    then('只顧他自己走得過去的路（直直走過去，離吧台 0.4 公尺），被子側邊會擦進檯面', () => {
      expect(way).not.toBeNull()
      expect(way!.arc).toBe(true)
      const arc = way!.pts.slice(-10)
      expect(floor.route(HERE, arc[0])).not.toBeNull()
      expect(stackHits(carryPoses([HERE, ...arc], FACING, IN_YAW, GAIT), STACK, DOOR, way!.out, floor)).toBeGreaterThan(0)
    })
    and('他選的路離吧台留出被子的寬度，一路被子底下都是空的', () => {
      expect(way!.hits).toBe(0)
      expect(stackHits(carryPoses(way!.pts, FACING, IN_YAW, GAIT), STACK, DOOR, way!.out, floor)).toBe(0)
      expect(Math.max(...CARRY_CLEAR)).toBeGreaterThan(STACK.half)
    })
    and('他自己走的每一步都踩在空地上', () => { expect(allFree(floor, way!.pts)).toBe(true) })
  })

  scenario('趕時間跑著去：轉得比較慢跟不上，一樣要整路不掃到東西', ({ given, when, then }) => {
    let floor: Floor, way: ReturnType<typeof carryWay>
    given('同一個牆角、同一盆竹子', () => { floor = floorOf([WALL, SIDE_WALL, BAMBOO], { ...ROOM, x0: -1.3 }) })
    when('他抱著被子跑去員工門', () => { way = carryWay(HERE, FACING, DOOR, STACK, RUN, floor, OUT0) })
    then('照跑步的速度算，被子底下一路都是空的', () => {
      expect(way).not.toBeNull()
      expect(way!.hits).toBe(0)
      expect(stackHits(carryPoses(way!.pts, FACING, IN_YAW, RUN), STACK, DOOR, way!.out, floor)).toBe(0)
    })
  })

  scenario('怎麼走都會碰到：還是要走，挑碰到最少的那條', ({ given, when, then }) => {
    let floor: Floor, way: ReturnType<typeof carryWay>
    given('門前整片都堆滿東西（只留他走的路）', () => {
      const junk: Rect[] = []
      for (let x = -5; x <= 5; x += 0.7) for (let z = 1.2; z <= 6; z += 0.7) if (Math.abs(x) > 0.45 && Math.abs(z - 1.64) > 0.45) junk.push({ x0: x - 0.05, x1: x + 0.05, z0: z - 0.05, z1: z + 0.05 })
      floor = floorOf([WALL, ...junk], ROOM)
    })
    when('他抱著被子出發去員工門', () => { way = carryWay(HERE, FACING, DOOR, STACK, GAIT, floor, OUT0) })
    then('一樣有路走，只是挑碰到最少的', () => {
      expect(way).not.toBeNull()
      expect(way!.hits).toBeGreaterThan(0)
    })
  })

  scenario('邊走邊轉：臉朝向的方向一點一點轉，最後正對門口', ({ then, and }) => {
    const pts: Flat[] = [HERE, { x: 1, z: 2.95 }, { x: 0, z: 1.95 }]
    const poses = carryPoses(pts, FACING, IN_YAW, GAIT)
    then('最後正對門口（差不到 0.05 弧度）、停在終點', () => {
      const last = poses[poses.length - 1]
      expect(Math.abs(Math.atan2(Math.sin(last.yaw - IN_YAW), Math.cos(last.yaw - IN_YAW)))).toBeLessThan(0.05)
      expect(last.p.x).toBeCloseTo(0, 9)
      expect(last.p.z).toBeCloseTo(1.95, 9)
    })
    and('每一小步轉的角度都不大（不會一下子甩過去）', () => {
      for (let i = 1; i < poses.length; i++) expect(Math.abs(Math.atan2(Math.sin(poses[i].yaw - poses[i - 1].yaw), Math.cos(poses[i].yaw - poses[i - 1].yaw)))).toBeLessThan(0.2)
    })
  })
})
