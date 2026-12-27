import { readFileSync } from 'node:fs'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { doorStandY, WALK_LEAN } from '@/game/world/doorGround'
import { PAY_ARM_MOST, PAY_AT_X, PAY_FOOT_X, PAY_ROUND, PAY_SHORT, PAY_STEP, PAY_STEP_Z, PAY_TURN, PAY_TWIST, payNearer, payReach, payStepRoom, payStepTop } from '@/game/world/payStep'
import { GRILL_COUNTERS, TILL, doorAt, inGenkan, payOf, payYaw } from '@/shops/grill/bar'

// (item 1953, the owner's 「我看客人都要身很長的手來結帳，看要不要上台階，如果還太遠就加一個小台階。」) In the way in's own frame (game/world/payStep)
/** how big they're drawn: a grown-up, an elementary schooler (guestbar/doorStand's sizes: the staff's scale, and 0.78 of it) */
const GROWN = 0.8227, CHILD = 0.8227 * 0.78
/** the change tray as it stands on the walnut stand behind the partition, a note's hand over it (tests/e2e/_pay1953.mjs outside git); and where the hand's
 * put now, at its near edge, laying a note on it and taking the change up off it */
const TRAY = { x: -1.345, y: 0.9125, z: -0.449 }
const HAND = { x: TRAY.x + PAY_SHORT.note[1], y: TRAY.y, z: TRAY.z - PAY_SHORT.note[0] }, TAKES = { x: TRAY.x + PAY_SHORT.change[1], y: TRAY.y, z: TRAY.z - PAY_SHORT.change[0] }
/** the furthest anyone's hand goes for their own plate, and an arm at rest (scene/people/FolkFigure's ARM_MOST, ARM), in their own measure */
const FOR_FOOD = 0.66
/** the counter's marble edge on the customers' side, its top; where those paying stood before, and how high (down on the genkan's rug) */
const MARBLE = { x: -0.961, top: 0.69 }, WAS = { x: -0.581, y: -0.086, z: -0.631, turn: 0 }
/** the widest a body comes (tests/bdd/door-ground's RINGS), the flat of its bottom, how far a face comes before their middle */
const WIDE = 0.2157, FLAT = 0.066, FACE = 0.256
/** where a takeaway waits in the genkan's corner (guestbar/service's TAKEOUT_WAIT, in the way in's own frame) */
const CORNER = { x: -0.571, z: 0.019 }

feature('結帳的踏台（第 1953 項）', () => {
  scenario('結帳的客人站上踏台，離櫃檯近、也高了', ({ given, when, then, and }) => {
    const spot = { x: PAY_AT_X, z: PAY_STEP_Z }
    given('櫃檯前加了兩階的小踏台，下面一階在玄關，上面一階接到櫃檯腳邊', () => { expect(PAY_STEP.treads).toHaveLength(2) })
    when('客人站到付錢的位置', () => {
      const at = payOf(GRILL_COUNTERS).spot
      expect(at.distanceTo(doorAt(GRILL_COUNTERS, spot.x, spot.z))).toBeLessThan(1e-6)
      // (still the genkan's: their shoes are changed at its step, not at the till: GuestBar3D's stepAt)
      expect(inGenkan(GRILL_COUNTERS, at)).toBe(true)
    })
    then('整個腳底都踩在上面那一階，沒有懸空', () => {
      for (const [dx, dz] of [[FLAT, 0], [-FLAT, 0], [0, FLAT], [0, -FLAT]]) expect(payStepTop(spot.x + dx, spot.z + dz)).toBe(PAY_STEP.treads[0].top)
      expect(doorStandY(spot.x, spot.z, 'guest', 1, 0, 0)).toBeCloseTo(PAY_STEP.treads[0].top, 6)
    })
    and('比以前近、也高了一截（以前站在玄關的地上，眼睛還沒有櫃檯高）', () => {
      expect(WAS.x - spot.x).toBeGreaterThan(0.13)
      expect(PAY_STEP.treads[0].top - WAS.y).toBeGreaterThan(0.28)
      expect(PAY_STEP.treads[0].top + 0.62 * GROWN).toBeGreaterThan(MARBLE.top)
      expect(WAS.y + 0.62 * GROWN).toBeLessThan(MARBLE.top)
    })
    and('身體和臉都沒有碰到櫃檯的石板；小孩的臉小，再往前站一點，一樣沒碰到，腳也還在踏台上', () => {
      expect(spot.x - WIDE - MARBLE.x).toBeGreaterThan(0.02)
      expect(spot.x - FACE * GROWN - MARBLE.x).toBeGreaterThan(0.02)
      const x = spot.x - payNearer(CHILD / GROWN)
      expect(x).toBeLessThan(spot.x - 0.04)
      expect(x - Math.max(WIDE * 0.78, FACE * CHILD) - MARBLE.x).toBeGreaterThan(0.02)
      expect(payStepTop(x - FLAT, spot.z)).toBe(PAY_STEP.treads[0].top)
    })
  })

  scenario('手不用再伸那麼長', ({ given, then, and }) => {
    const w = { now: 0, was: 0, child: 0, childWas: 0 }
    const now = { x: PAY_AT_X, y: PAY_STEP.treads[0].top, z: PAY_STEP_Z, turn: PAY_TURN + PAY_TWIST }
    given('零錢盤的位置沒動（店主擺在平板後面），客人站上踏台、身體稍微轉向零錢盤，伸手的時候右肩跟著往前，錢放在盤子靠自己的這一邊', () => {
      const child = { ...now, x: now.x - payNearer(CHILD / GROWN) }
      w.was = payReach(WAS, TRAY, GROWN); w.childWas = payReach(WAS, TRAY, CHILD)
      w.now = Math.max(payReach(now, HAND, GROWN), payReach(now, TAKES, GROWN)); w.child = Math.max(payReach(child, HAND, CHILD), payReach(child, TAKES, CHILD))
      // (the way they're turned in the shop: between square on to the counter and straight at the tray's side of it)
      const spot = doorAt(GRILL_COUNTERS, now.x, now.z), yaw = payYaw(GRILL_COUNTERS), at = spot.clone(); at.x += Math.sin(yaw); at.z += Math.cos(yaw)
      const tray = doorAt(GRILL_COUNTERS, TRAY.x, TRAY.z), off = at.distanceTo(tray.clone().sub(spot).setLength(1).add(spot))
      expect(off).toBeLessThan(0.15)
    })
    then('大人伸手的長度剩一半多一點，跟夾自己盤子裡的菜差不多', () => {
      expect(w.was).toBeGreaterThan(1.05)
      expect(w.now / w.was).toBeLessThan(0.58)
      expect(w.now).toBeLessThan(FOR_FOOD)
    })
    and('小孩也少了四成多，搆得到，不超過手臂最長的限制', () => {
      expect(w.childWas).toBeGreaterThan(1.4)
      expect(w.child / w.childWas).toBeLessThan(0.6)
      expect(w.child).toBeLessThan(PAY_ARM_MOST)
    })
    and('頭都高過櫃檯，看得到臉', () => { expect(PAY_STEP.treads[0].top + 0.8 * CHILD).toBeGreaterThan(MARBLE.top) })
  })

  scenario('從正面一階一階走上去，再一階一階走下來', ({ given, when, then, and }) => {
    const w: { up: number[] } = { up: [] }
    given('兩階差不多高，一階不超過 25 公分（店裡的單位一格約一公尺七）', () => {
      const [top, low] = PAY_STEP.treads, up = [low.top - PAY_STEP.foot, top.top - low.top]
      expect(Math.max(...up)).toBeLessThan(0.147)
      expect(Math.abs(up[0] - up[1])).toBeLessThan(0.01)
    })
    when('客人從踏台前走到付錢的位置', () => {
      for (let x = PAY_FOOT_X; x >= PAY_AT_X; x -= 0.01) w.up.push(doorStandY(x, PAY_STEP_Z, 'guest', 1, -WALK_LEAN, 0))
    })
    then('起點還踩在玄關的地上', () => { expect(w.up[0]).toBeLessThan(PAY_STEP.foot + 0.01) })
    and('一路往上，沒有一步突然跳上去', () => {
      for (let i = 1; i < w.up.length; i++) {
        expect(w.up[i]).toBeGreaterThan(w.up[i - 1] - 0.012)
        expect(w.up[i] - w.up[i - 1]).toBeLessThan(0.03)
      }
    })
    and('在下面那一階也有踩到', () => { expect(w.up.filter((y) => Math.abs(y - PAY_STEP.treads[1].top) < 0.02).length).toBeGreaterThan(5) })
  })

  scenario('踏台不擋走道，也不擋在角落等外帶的人', ({ then, and }) => {
    const front = PAY_STEP.treads[PAY_STEP.treads.length - 1].x
    then('從門口走到座位的人碰不到它', () => { expect(-0.081 - front).toBeGreaterThan(WIDE + 0.05) })
    and('在角落等外帶的人離它還有一段', () => {
      expect(CORNER.z - PAY_STEP.z1).toBeGreaterThan(WIDE + 0.1)
    })
    and('等外帶的人要上去拿，是繞過轉角從正面上，不是從側面爬', () => {
      const corner = { x: front, z: PAY_STEP.z1 }
      expect(PAY_ROUND.x - corner.x).toBeGreaterThan(WIDE - 0.01)
      expect(doorStandY(PAY_ROUND.x, PAY_ROUND.z, 'guest', 1, 0, 0)).toBeLessThan(PAY_STEP.foot + 0.001)
    })
  })

  scenario('旁邊有人走過要讓路：站在踏台上的只挪一點點，走在旁邊的不會被擠上踏台', ({ then, and }) => {
    const front = PAY_STEP.treads[1].x, u = Math.SQRT1_2
    then('在踏台上等著拿外帶的人不會被擠進櫃檯，也不會倒退下來', () => {
      for (const x of [PAY_AT_X, -0.52]) for (const [dx, dz] of [[-1, 0], [1, 0]]) expect(payStepRoom(x, PAY_STEP_Z, dx, dz)).toBe(0)
      expect(payStepRoom(PAY_AT_X, PAY_STEP_Z, -u, u) * u).toBeLessThan(0.065)
    })
    and('往左右最多挪 0.06，整個底還在踏板上；已經偏一邊的，那一邊剩得更少', () => {
      for (const dz of [-1, 1]) {
        const over = payStepRoom(PAY_AT_X, PAY_STEP_Z, 0, dz)
        expect(over).toBeCloseTo(0.06, 9)
        for (const e of [-FLAT, FLAT]) expect(payStepTop(PAY_AT_X, PAY_STEP_Z + over * dz + e)).toBe(PAY_STEP.treads[0].top)
      }
      expect(payStepRoom(PAY_AT_X, PAY_STEP_Z + 0.04, 0, 1)).toBeCloseTo(0.02, 9)
    })
    and('走道上的人讓路，停在踏台旁邊半個身體外', () => {
      expect(payStepRoom(-0.081, -0.6, -1, 0)).toBeCloseTo(-0.081 - front - 0.19, 9)
      expect(payStepRoom(-0.7, -0.1, 0, -1)).toBeCloseTo(-0.1 - PAY_STEP.z1 - 0.19, 9)
      const t = payStepRoom(-0.081, -0.35, -u, -u)
      expect(t).toBeGreaterThan(0.1)
      expect(t).toBeLessThan(0.45)
    })
    and('碰不到踏台的方向想讓多遠都行；本來就貼著踏台走的，只能往外讓', () => {
      expect(payStepRoom(-0.081, -0.6, 1, 0)).toBe(Infinity)
      expect(payStepRoom(-0.081, 0.1, -1, 0)).toBe(Infinity)
      expect(payStepRoom(front + 0.1, PAY_STEP_Z, -1, 0)).toBe(0)
      expect(payStepRoom(front + 0.1, PAY_STEP_Z, 1, 0)).toBe(Infinity)
    })
  })

  scenario('模型照這個尺寸做', ({ given, then }) => {
    const w: { min: number[]; max: number[] } = { min: [], max: [] }
    given('踏台的模型檔', () => {
      const b = readFileSync('public/models/paystep.glb'), json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as { meshes: { primitives: { attributes: { POSITION: number } }[] }[]; accessors: { min: number[]; max: number[] }[] }
      const a = json.accessors[json.meshes[0].primitives[0].attributes.POSITION]
      w.min = a.min; w.max = a.max
    })
    then('寬、深、高都對得上', () => {
      expect(w.max[0] - w.min[0]).toBeCloseTo(PAY_STEP.z1 - PAY_STEP.z0, 3)
      expect(w.max[2] - w.min[2]).toBeCloseTo(PAY_STEP.treads[1].x - PAY_STEP.x0, 3)
      expect(w.max[1] - w.min[1]).toBeCloseTo(PAY_STEP.treads[0].top - PAY_STEP.foot, 3)
      expect(TILL.along).toBe(0.75)
    })
  })
})
