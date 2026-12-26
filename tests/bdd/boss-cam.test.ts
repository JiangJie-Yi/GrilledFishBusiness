import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import {
  CAM, CAM_OUT, CAM_UP, PIVOT, STAIR_SHOT, clearAlong, downOf, inHead, mixPose, newBossCam, newPivot, newPose, newUpCam, lookTo, newFrontSide, pushBossCam, putBehind, putPivot, reachBossCam, shortWay, stairShare, standOff,
  stepBossCam, stepFront, stepPivot, turnBossCam, turnUpCam, type BossCam, type CamBox, type CamSubject,
} from '@/game/staff/bossCam'
import { STAIR, ceilingOver, climbY, floorUnder, stairDepth, stairTop } from '@/game/staff/stairWay'

const HZ = 60, NECK = 0.47, FLOOR = -0.94, TALL = 1.9
const him = (x: number, z: number, face: number, speed = 0): CamSubject =>
  ({ x, y: NECK, z, face, speed, vx: Math.sin(face) * speed, vz: Math.cos(face) * speed, least: 0.32 })
const at = (c: BossCam, s: CamSubject) => { const o = { x: 0, y: 0, z: 0 }; standOff(c, o); return { x: s.x + o.x, y: s.y + o.y, z: s.z + o.z } }
const far = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
const inside = (b: CamBox, p: { x: number; y: number; z: number }) => p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1 && p.z > b.z0 && p.z < b.z1
/** whether a wall's between the two (or the camera in one) */
const between = (walls: CamBox[], a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => {
  const d = far(a, b)
  return walls.some((w) => inside(w, b)) || clearAlong(walls, a.x, a.y, a.z, (b.x - a.x) / d, (b.y - a.y) / d, (b.z - a.z) / d, d, true) < d - CAM.off - 1e-6
}
/** a wall along z = `z` (the camera's kept on his side of it), without end up and down */
const wall = (z: number): CamBox => ({ x0: -30, x1: 30, z0: z - 0.4, z1: z, y0: -60, y1: 60 })

feature('老闆的第三人稱鏡頭（第 1950 項，店主「老闆的鏡頭改成第三人稱，上到二樓也得有視野。」）', () => {
  scenario('一選老闆視角，鏡頭就在他背後斜上方，看得到他整個人', ({ given, when, then, and }) => {
    given('老闆站在空曠的地方，面向 +x', (w) => { w.s = him(0, 0, Math.PI / 2); w.c = newBossCam() })
    when('選了老闆視角', (w) => { putBehind(w.c, w.s, []) })
    then('鏡頭在他背後，比他的頭高', (w) => { const p = at(w.c, w.s); expect(p.x).toBeLessThan(-3); expect(Math.abs(p.z)).toBeLessThan(1e-6); expect(p.y).toBeGreaterThan(FLOOR + TALL) })
    and('離他一個手臂的距離，不是第一人稱', (w) => { expect(far(at(w.c, w.s), w.s)).toBeCloseTo(CAM.arm, 6); expect(w.c.first).toBe(false) })
    and('頭頂到腳都在畫面裡（48 度的鏡頭，上下各 24 度）', (w) => {
      const p = at(w.c, w.s), look = Math.atan2(w.s.y - p.y, Math.hypot(w.s.x - p.x, w.s.z - p.z))
      for (const y of [FLOOR, FLOOR + TALL]) expect(Math.abs(Math.atan2(y - p.y, Math.hypot(w.s.x - p.x, w.s.z - p.z)) - look)).toBeLessThan((24 * Math.PI) / 180)
    })
  })

  scenario('牆擋在中間時鏡頭平順靠近他，不穿牆，也不會跑到牆的另一邊', ({ given, when, then, and }) => {
    given('一道牆，老闆在牆前一公尺多', (w) => { w.walls = [wall(-3)]; w.c = newBossCam(); w.s = him(-6, -1.8, Math.PI / 2); putBehind(w.c, w.s, w.walls) })
    when('他沿著牆走 6 秒再轉身離開牆走 4 秒，中間玩家一直拖著鏡頭繞圈', (w) => {
      w.behind = 0; w.jump = 0; w.least = 99
      let was = at(w.c, w.s)
      for (let k = 0; k < 10 * HZ; k++) {
        const t = k / HZ, face = t < 6 ? Math.PI / 2 + 0.55 * Math.sin(t * 1.4) : 0.2
        if (t > 1 && t < 8) turnBossCam(w.c, 1.2 / HZ, 0)
        w.s = { ...w.s, face, speed: 1.6, vx: Math.sin(face) * 1.6, vz: Math.cos(face) * 1.6, x: w.s.x + (Math.sin(face) * 1.6) / HZ, z: Math.max(-2.4, w.s.z + (Math.cos(face) * 1.6) / HZ) }
        stepBossCam(w.c, w.s, w.walls, 1 / HZ)
        const p = at(w.c, w.s)
        if (between(w.walls, w.s, p)) w.behind++
        w.jump = Math.max(w.jump, far(p, was)); w.least = Math.min(w.least, w.c.arm)
        was = p
      }
    })
    then('沒有一格隔著牆看他', (w) => { expect(w.behind).toBe(0) })
    and('一格移動不超過 15 公分（世界單位），沒有瞬移', (w) => { expect(w.jump).toBeLessThan(0.15) })
    and('牆近的時候鏡頭真的靠近過他', (w) => { expect(w.least).toBeLessThan(CAM.arm - 0.5) })
  })

  scenario('高的家具擋住時只靠近一點，不會整個貼到他頭上', ({ given, when, then }) => {
    given('他背後一公尺就是一台跟天花板一樣高的飲料櫃', (w) => {
      w.boxes = [{ x0: -1, x1: 1, z0: -2.2, z1: -0.9, y0: FLOOR, y1: 2.3, soft: true }]
      w.s = him(0, 0, 0); w.c = newBossCam(); putBehind(w.c, w.s, []); w.c.yaw = 0; w.c.idle = 0
    })
    when('站著一秒', (w) => { for (let k = 0; k < HZ; k++) { w.c.idle = 0; stepBossCam(w.c, w.s, w.boxes, 1 / HZ) } })
    then('鏡頭最近停在兩公尺（世界單位）外', (w) => { expect(w.c.arm).toBeGreaterThan(CAM.soft - 0.05) })
  })

  scenario('拖曳繞著他轉，上下有限度；放開後他站著就不動，走一陣子才慢慢回到背後', ({ given, when, then, and }) => {
    given('老闆站著面向 +z，鏡頭在他背後', (w) => { w.s = him(0, 0, 0); w.c = newBossCam(); putBehind(w.c, w.s, []) })
    when('拖曳把鏡頭繞到他側面，又往上拖過頭', (w) => { turnBossCam(w.c, 1.4, 3) })
    then('繞到側面，最多往下看到限度', (w) => { expect(w.c.yaw).toBeCloseTo(1.4, 9); expect(downOf(w.c)).toBeLessThanOrEqual(CAM.high + 1e-9) })
    and('往下拖也不會低過吧台檯面', (w) => {
      turnBossCam(w.c, 0, -9)
      for (let k = 0; k < 2 * HZ; k++) stepBossCam(w.c, w.s, [], 1 / HZ)
      expect(at(w.c, w.s).y).toBeGreaterThan(0.3)
      turnBossCam(w.c, 0, 9); turnBossCam(w.c, 0, CAM.down - CAM.high)
    })
    and('他站著，放開十秒鏡頭一點都不動', (w) => {
      for (let k = 0; k < 2 * HZ; k++) stepBossCam(w.c, w.s, [], 1 / HZ)
      const was = at(w.c, w.s)
      for (let k = 0; k < 10 * HZ; k++) stepBossCam(w.c, w.s, [], 1 / HZ)
      expect(at(w.c, w.s)).toEqual(was)
    })
    and('他走起來，鏡頭用幾秒回到背後，每秒最多轉 1.15 弧度', (w) => {
      w.most = 0
      let yaw = w.c.yaw, took = 0
      for (let k = 0; k < 8 * HZ; k++) {
        w.s = { ...w.s, speed: 1.8, vx: 0, vz: 1.8, z: w.s.z + 1.8 / HZ }
        stepBossCam(w.c, w.s, [], 1 / HZ)
        w.most = Math.max(w.most, Math.abs(shortWay(w.c.yaw - yaw)) * HZ)
        yaw = w.c.yaw
        if (!took && Math.abs(yaw) < 0.1) took = k / HZ
      }
      expect(w.most).toBeLessThanOrEqual(CAM.turn + 1e-6)
      expect(took).toBeGreaterThan(1)
      expect(took).toBeLessThan(6)
    })
  })

  scenario('在爐前來回兩步，鏡頭不動；走出去就跟上', ({ given, when, then, and }) => {
    given('鏡頭繞著他的脖子', (w) => { w.p = newPivot(); putPivot(w.p, 0, NECK, 0) })
    when('他在原位左右踏 25 公分、上下起伏 5 公分', (w) => { for (let k = 0; k < 5 * HZ; k++) stepPivot(w.p, 0.25 * Math.sin(k / 12), NECK + 0.05 * Math.sin(k / 5), 0.1, 1.2, 1 / HZ) })
    then('繞著看的點一點都沒動（店裡那張圖不用重畫）', (w) => { expect([w.p.x, w.p.y, w.p.z]).toEqual([0, NECK, 0]) })
    and('他走出去三公尺，跟得上，慢不到半公尺', (w) => {
      for (let k = 0; k < 2 * HZ; k++) stepPivot(w.p, (1.8 * k) / HZ, NECK, 0, 1.8, 1 / HZ)
      expect(Math.abs(w.p.x - 1.8 * 2)).toBeLessThan(0.5)
    })
    and('停下來就停準，之後不再動', (w) => {
      for (let k = 0; k < HZ; k++) stepPivot(w.p, 3.6, NECK, 0, 0, 1 / HZ)
      const x = w.p.x
      expect(Math.abs(x - 3.6)).toBeLessThan(0.03)
      for (let k = 0; k < HZ; k++) stepPivot(w.p, 3.6 + PIVOT.slack * 0.8, NECK, 0, 0, 1 / HZ)
      expect(w.p.x).toBe(x)
    })
  })

  scenario('滾輪拉到最近再推一格，就是他自己的眼睛；往外一格回到背後', ({ given, when, then, and }) => {
    given('鏡頭在他背後', (w) => { w.s = him(0, 0, 0); w.c = newBossCam(); putBehind(w.c, w.s, []) })
    when('滾輪拉到最近', (w) => { reachBossCam(w.c, 0.1); for (let k = 0; k < HZ; k++) stepBossCam(w.c, w.s, [], 1 / HZ) })
    then('還是第三人稱，離他不到兩公尺', (w) => { expect(w.c.first).toBe(false); expect(w.c.arm).toBeLessThan(2) })
    and('再往前推一格（100 像素），換成他的眼睛', (w) => { pushBossCam(w.c, -100); expect(w.c.first).toBe(true) })
    and('觸控板一點一點推也可以', () => { const c = newBossCam(); reachBossCam(c, CAM.near); for (let k = 0; k < 12; k++) pushBossCam(c, -9); expect(c.first).toBe(true) })
    and('往外一格，回到背後', (w) => { pushBossCam(w.c, 100); expect(w.c.first).toBe(false); expect(w.c.want).toBeGreaterThan(CAM.near) })
    and('離他還遠的時候往前推，只是拉近', () => { const c = newBossCam(); expect(pushBossCam(c, -100)).toBe(false); expect(c.first).toBe(false) })
  })

  scenario('他的頭只有在鏡頭真的進到裡面時才不畫', ({ given, then, and }) => {
    // (the middle of his head to his eyes; to the outside of it, his cap's at the widest)
    const EYES = 0.47, HEAD = 0.5
    given('鏡頭在他背後最近的地方，或被牆擠得更近', (w) => { w.arms = [CAM.near, 1.5, 1.25, 1] })
    then('不管他面向哪一邊，頭都看得到（以前照離眼睛多遠算，他面向鏡頭時頭就不見，只剩身體）', (w) => {
      for (const arm of w.arms) expect(inHead(arm), `${arm}`).toBe(false)
      expect(1.25 - EYES).toBeLessThan(0.95)
    })
    and('推進他的眼睛時，穿過他的頭以前就先收起來', () => { for (let d = HEAD + 0.1; d > 0; d -= 0.05) expect(inHead(d), `${d}`).toBe(true) })
  })

  scenario('他走員工門後的樓梯：鏡頭先到門前往上看，整段都看得到他', ({ then, and }) => {
    /** how far under what's over its way (over what's under it) the line from the camera to him, `up` over his feet, passes: the least of it */
    const clear = (z: number, up: number) => {
      const y = climbY(z) + up
      let least = 99
      for (let k = 0; k <= 200; k++) {
        const u = STAIR_SHOT.z + (z - STAIR_SHOT.z) * (k / 200), v = STAIR_SHOT.y + (y - STAIR_SHOT.y) * (k / 200)
        if (Math.abs(u) < 0.06) least = Math.min(least, 1.4175 - v)
        if (u > 0.06 && u < z - 0.3) least = Math.min(least, ceilingOver(u) - v, v - floorUnder(u))
      }
      return least
    }
    then('他還沒進門，鏡頭照常跟在背後；走上去鏡頭漸漸到門前，不來回', () => {
      expect(stairShare(-0.5)).toBe(0)
      let was = 0
      for (let z = -0.5; z <= stairDepth(); z += 0.05) { const k = stairShare(z); expect(k).toBeGreaterThanOrEqual(was); was = k }
      expect(stairShare(STAIR.entry + STAIR.run * 4)).toBe(1)
    })
    and('從第一階到最上面，看他胸口的那條線不會被門楣、樓梯的天花板或階梯擋住', () => {
      for (let z = STAIR_SHOT.to; z <= stairDepth() - 0.4; z += 0.1) expect(clear(z, 0.6), `z ${z.toFixed(1)}`).toBeGreaterThan(0)
    })
    and('他到最上面時真的高了一層', () => { expect(climbY(stairDepth() - 0.4)).toBeCloseTo(stairTop(), 2) })
  })

  scenario('每晚出門點石燈籠：從街上看著店門跟他，不是貼著他的後腦看空地', ({ given, when, then, and }) => {
    const DOOR = 7.58
    /** the eaves over the way in; the shop behind its front, from the street one block; its front's side wall, as it is from inside */
    const eaves: CamBox = { x0: DOOR - 0.32, x1: DOOR + 1.64, z0: -3.73, z1: -0.32, y0: 2.34, y1: 60 }, shop: CamBox = { x0: -60, x1: DOOR + 0.24, z0: -60, z1: 60, y0: -60, y1: 60 }
    const inShop: CamBox[] = [eaves, { ...eaves, x0: DOOR - 0.12, z0: -0.84, y0: -60 }, { x0: -8.52, x1: DOOR + 0.24, z0: -3.73, z1: -3.31, y0: -60, y1: 60 }]
    given('他從爐前走出店門，走下台階到石燈籠前，再走回來', (w) => { w.way = [...Array(121)].map((_, k) => (k <= 60 ? 3.3 + k * 0.1 : 9.3 - (k - 60) * 0.1)) })
    when('看鏡頭在哪一邊', (w) => { const f = newFrontSide(); w.sides = w.way.map((x: number, k: number) => stepFront(f, x, DOOR, 0.04, k === 0)) })
    then('在店裡跟在背後，快走出門時換到街上，一跨進門就換回店裡（再晚他就被拉門的格子擋住），只換兩次', (w) => {
      const s = w.sides as boolean[], turns = s.filter((v, k) => k && v !== s[k - 1]).length
      expect([s[0], s[60], s[120], turns]).toEqual([false, true, false, 2])
      const out = w.way[s.indexOf(true)], back = w.way[s.lastIndexOf(true)]
      expect(out).toBeLessThan(DOOR); expect(out).toBeGreaterThan(DOOR - 1.2)
      expect(back).toBeLessThan(DOOR); expect(back).toBeGreaterThan(DOOR - 0.4)
    })
    and('他在門裡停下來做事，鏡頭不會來回換；剛選這個視角時照他在門裡還是門外', () => {
      const f = newFrontSide(), at = (s: number) => (s < 1.6 ? 3.6 + s * 2 : 6.8 + Math.sin(s * 3) * 0.25)
      let turns = 0, was = stepFront(f, at(0), DOOR, 0, true)
      for (let k = 1; k < HZ * 20; k++) { const now = stepFront(f, at(k / HZ), DOOR, 1 / HZ, false); if (now !== was) turns++; was = now }
      expect(turns).toBeLessThanOrEqual(2); expect(was).toBe(false)
      expect([stepFront(f, DOOR - 0.8, DOOR, 0, true), stepFront(f, DOOR + 1, DOOR, 0, true)]).toEqual([false, true])
    })
    and('街上的鏡頭朝著店面看，從他還在門裡到站在石燈籠前，都離他將近一個手臂遠，沒有被屋簷、店面擠過去', () => {
      for (const [x, z] of [[DOOR - CAM_OUT.out, -2.3], [DOOR - 0.2, -2.45], [DOOR + 0.8, -2.57], [DOOR + 1.76, -0.87]]) {
        const c = newBossCam(), s = him(x, z, CAM_OUT.yaw)
        c.down = CAM_OUT.down; putBehind(c, s, [eaves, shop])
        expect(Math.sin(c.yaw)).toBeLessThan(-0.7); expect(at(c, s).x).toBeGreaterThan(x + 3)
        expect(c.arm, 'x ' + x).toBeGreaterThan(CAM.arm * 0.85)
      }
    })
    and('把鏡頭往店裡那邊拖，只會靠近他，不會鑽進店面', () => {
      const c = newBossCam(), s = him(DOOR + 1.76, -0.87, CAM_OUT.yaw)
      putBehind(c, s, [eaves, shop]); turnBossCam(c, Math.PI, 0)
      for (let k = 0; k < HZ / 2; k++) { c.idle = 0; stepBossCam(c, s, [eaves, shop], 1 / HZ) }
      expect(at(c, s).x).toBeGreaterThan(shop.x1)
    })
    and('跨進門時從店裡看著門，他朝鏡頭走進來（拉門就在他背後，跟在背後的話放不下鏡頭）', () => {
      const front = [...inShop, { ...shop, x0: DOOR }]
      const c = newBossCam(), s = him(DOOR - CAM_OUT.in, -2.3, CAM_OUT.back)
      putBehind(c, s, front)
      expect(at(c, s).x).toBeLessThan(s.x - 3); expect(c.arm).toBeGreaterThan(CAM.arm * 0.85)
      expect(clearAlong(front, s.x, s.y, s.z, Math.cos(CAM.down), Math.sin(CAM.down), 0, CAM.arm)).toBeLessThan(CAM.tight)
    })
  })

  scenario('二樓：從敞開的那一面看進去，拖曳可以繞一整圈，高低有限度', ({ given, when, then }) => {
    given('他到了二樓', (w) => { w.c = newUpCam() })
    then('鏡頭從正面往裡看（往 -z），遠到看得見整個房間', (w) => { expect(Math.cos(w.c.yaw)).toBeCloseTo(-1, 9); expect(w.c.want).toBeGreaterThan(6) })
    when('拖曳繞了一圈半，往上拖過頭', (w) => { for (let k = 0; k < 30; k++) turnUpCam(w.c, 0.1 * Math.PI, 0.2) })
    then('到了房間背面，不會低過地板也不會正上方', (w) => { expect(Math.cos(w.c.yaw)).toBeCloseTo(1, 6); expect(w.c.down).toBe(CAM_UP.high); turnUpCam(w.c, 0, -9); expect(w.c.down).toBe(CAM_UP.low) })
  })

  scenario('從別的視角換過來，鏡頭照最短的一邊轉過去', ({ given, then, and }) => {
    given('原本看著西北，換過來要看西南，中間隔著 180 度那條線', (w) => {
      w.a = lookTo(Object.assign(newPose(), { x: 0, y: 5, z: 0 }), -1, 5, -4); w.b = lookTo(Object.assign(newPose(), { x: 2, y: 2, z: 0, fov: 40 }), 3, 2, -4)
    })
    then('中間那一格朝正後方，不是繞一大圈', (w) => { const m = mixPose(w.a, w.b, 0.5, newPose()); expect(Math.cos(m.yaw)).toBeLessThan(-0.99); expect(m.x).toBe(1); expect(m.fov).toBe(45) })
    and('走完就是要去的那一格', (w) => { const m = mixPose(w.a, w.b, 1, newPose()); expect(m.yaw).toBeCloseTo(w.b.yaw, 12); expect(m.y).toBe(2) })
  })
})
