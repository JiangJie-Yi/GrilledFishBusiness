// (item 2032, the owner's 「這邊新增一台摩托車(紅框)，好天氣時，老闆會騎著機車外出採買生鮮食」) the scooter before the shop: where it stands, how it's taken out and brought in
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { groundTop } from '@/game/world/doorGround'
import { parking } from '@/game/world/yard'
import { KEEPS, PACE, roadOf, TRUCK } from '@/game/stock/vanRun'
import { driverDoes, kerbOf, newDriver, PATIENCE, ROOM, stepIns, type Toot } from '@/game/stock/vanHorn'
import {
  AT_BOX, AT_HELMET, BESIDE, BIKE, CATCHES, CROSS, DOFF, emptyHanded, HEAVED, HEAVES, HOLDS, KICKS, LEANT, LEAP, OUTLINE, RIDE, SAT, STAND_AT, STOOD, TAKES, TIES, TOSS, TURN, WAITS, boxGone, fits, follow, heave, landsOn, leanOf, lengthOf,
  newPose, nextOf, nodOf, onAfter, onBike, partOf, rollTo, standIn, steerOf, thrown, waysOf, wheelUp, type Pose, type RideStep, type Roll, type Ways,
} from '@/game/stock/scooterRide'
import { PHASES } from '@/game/stock/marketTrip'

// (as the shop's front lies in the room floor's frame: tests/e2e/_2032pos.mjs)
const FRONT = 3.9164, CURB = 4.7964, ENDS = [-5, 2.9] as const, DOOR = 1.3014
const PARK = parking({ left: ENDS[0], front: FRONT, curb: CURB, board: -0.6876 })
/** the menu board: its middle, its turn, half as wide and half as deep as its feet stand; its two boards come together so high (over the gravel, `up`), its little roof wider than they are (`eaves`) */
const BOARD = { x: -0.4676, z: 4.3722, turn: 0.35, w: 0.24, d: 0.235, up: 0.8, eaves: 0.285 }
/** the way in's own frame starts here in it (game/world/doorGround's) */
const IN = [1.1524, 3.4572] as const
const top = (x: number, z: number) => groundTop(x - IN[0], z - IN[1])
const ways = () => waysOf(standIn(PARK.scooter), CURB, ENDS, DOOR)

/** points round what it takes up, every so often along it, from above */
function rim(p: Pose): [number, number][] {
  const out: [number, number][] = []
  for (const [a, b, h] of OUTLINE) {
    for (let i = 0; i <= 12; i++) for (const s of [-h, h]) out.push(onBike(p, a + ((b - a) * i) / 12, s))
    for (let i = 1; i < 8; i++) for (const e of [a, b]) out.push(onBike(p, e, h * (i / 4 - 1)))
  }
  return out
}
const inRect = (x: number, z: number, r: readonly number[]) => Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - z, 0, z - r[3]))
const toBoard = (x: number, z: number, up = 0) => {
  const c = Math.cos(BOARD.turn), s = Math.sin(BOARD.turn), dx = x - BOARD.x, dz = z - BOARD.z, roof = up > BOARD.up - 0.02
  return Math.hypot(Math.max(0, Math.abs(c * dx - s * dz) - (roof ? BOARD.eaves : BOARD.w)), Math.max(0, Math.abs(s * dx + c * dz) - (roof ? 0.135 : BOARD.d - 0.17 * (up / BOARD.up))))
}
const nearest = (poses: Pose[], far: (x: number, z: number) => number) => Math.min(...poses.flatMap((p) => rim(p).map(([x, z]) => far(x, z))))
const along = (w: Ways, which: 'push' | 'ride' | 'home', to = Infinity) => {
  const from = which === 'push' ? w.stand : which === 'ride' ? w.off : w.from, way = w[which], n = 120, len = Math.min(to, lengthOf(way))
  return Array.from({ length: n + 1 }, (_, i) => { const p = newPose(); follow(from, way, (len * i) / n, p); return p })
}
const heaved = (w: Ways) => Array.from({ length: 81 }, (_, i) => { const p = newPose(); heave(w, i / 80, p); return p })
/** his arm as he's drawn: his shoulder, so far to a side of him and so high; how far the middle of his hand goes from it, to a side or up, and out before him. The curb's stone he stands on by it, over
 * the gravel under its wheels */
const ARM = { side: 0.176, up: 0.399, most: 0.28, ahead: 0.37 }, STONE = 0.032
type Place = { along: number; left: number; up: number }
/** a place on it as it's leant on its stand, to his side */
const leant = ({ along, left, up }: Place): Place => ({ along, left: left * Math.cos(LEANT) + up * Math.sin(LEANT), up: up * Math.cos(LEANT) - left * Math.sin(LEANT) })
/** his helmet: so far from its middle to its rim; the box's lid, open: its hinge so far behind the rear axle, its top edge so far behind that and so high */
const HAT = 0.218, LID = { hinge: 0.347, back: 0.077, up: 0.8, half: 0.167 }
/** how much of his arm's length his hand has to go to it, stood in the bike's frame facing it (`turn`: from square to it toward its front, `lean`: so far forward, radians; `off` the stone, on his toes;
 * `tall`: drawn up by so much) */
const reach = (at: { along: number; left: number }, hand: 1 | -1, to: Place, { turn = 0, lean = 0, off = 0, tall = 0 }) => {
  // (facing the bike from its left, his left hand's toward its front)
  const c = Math.cos(turn), s = Math.sin(turn), high = ARM.up * (1 + tall), on = Math.sin(lean) * high
  const a = to.along - (at.along + hand * c * ARM.side + s * on), l = to.left - (at.left + hand * s * ARM.side - c * on)
  return Math.hypot((c * a + s * l) / ARM.most, (to.up - STONE - off - high * Math.cos(lean)) / ARM.most, (s * a - c * l) / ARM.ahead)
}

feature('門口的機車：停著、牽出去、騎回來（第 2032 項）', () => {
  scenario('停在菜單板旁的紅框裡，不碰到菜單板、牆和人行道外的車', ({ given, then, and }) => {
    given('機車停好', (w) => { w.w = ways() })
    then('車身在停車格裡，只有車頭往左多出一點，讓開菜單板', (w) => {
      const b = PARK.scooter
      expect(inRect(...onBike(w.w.stand, STOOD.along[0], 0), b)).toBe(0)
      expect(inRect(...onBike(w.w.stand, STOOD.along[1], 0), b)).toBeLessThan(0.1)
      // (and it's mounted right there)
      expect(w.w.stand.x - IN[0]).toBeCloseTo(STAND_AT[0], 2); expect(w.w.stand.z - IN[1]).toBeCloseTo(STAND_AT[1], 2)
    })
    and('斜著停、箱子上放著安全帽，也不伸出緣石外：路邊的人從旁邊走得過去', (w) => {
      const [, out] = onBike(w.w.stand, 0, STOOD.left[1]), [, back] = onBike(w.w.stand, 0, STOOD.left[0])
      expect(out).toBeLessThanOrEqual(CURB)
      expect(back).toBeGreaterThan(PARK.scooter[1])
    })
    and('離菜單板至少 5 公分（實際大小），離牆留得下一隻貓走', (w) => {
      expect(nearest([w.w.stand], toBoard)).toBeGreaterThan(0.03)
      expect(onBike(w.w.stand, 0, STOOD.left[0])[1] - FRONT).toBeGreaterThan(0.3)
    })
    and('箱子上的安全帽、往後掀開的箱蓋，也不碰到菜單板和它的小屋頂', (w) => {
      const rim = leant(HOLDS.rim), hat = onBike(w.w.stand, rim.along, rim.left - HAT)
      expect(toBoard(...hat, rim.up) - HAT).toBeGreaterThan(0.02)
      for (const s of [-1, 0, 1]) for (const up of [0.6, LID.up]) {
        const q = leant({ along: -LID.hinge - LID.back, left: s * LID.half, up })
        expect(toBoard(...onBike(w.w.stand, q.along, q.left), q.up)).toBeGreaterThan(0.02)
      }
    })
  })

  scenario('牽出去、騎走：小貨車停在旁邊也過得去', ({ given, when, then, and }) => {
    given('小貨車停在它的位置卸貨', (w) => { w.w = ways(); w.van = PARK.truck })
    when('老闆把車牽下碎石地、騎到路口', (w) => { w.out = [...along(w.w, 'push'), ...along(w.w, 'ride')] })
    then('車身離貨車、菜單板、牆都有空隙', (w) => {
      expect(nearest(w.out, (x, z) => inRect(x, z, w.van))).toBeGreaterThan(0.08)
      expect(nearest(w.out, toBoard)).toBeGreaterThan(0.03)
      expect(Math.min(...w.out.flatMap((p: Pose) => rim(p).map(([, z]) => z)))).toBeGreaterThan(FRONT + 0.14)
    })
    and('最後順著路往右，整台出了畫面才算離開', (w) => {
      const end = newPose()
      follow(w.w.off, w.w.ride, w.w.gone, end)
      expect(end.yaw).toBeCloseTo(Math.PI / 2, 5)
      expect(end.z).toBeCloseTo(CURB + TURN.road, 5)
      expect(onBike(end, -BIKE.tail, 0)[0]).toBeGreaterThan(ENDS[1] + 0.3)
    })
    and('整條路接得起來，沒有一格跳開或突然轉向', (w) => {
      const all: Pose[] = w.out
      for (let i = 1; i < all.length; i++) {
        expect(Math.hypot(all[i].x - all[i - 1].x, all[i].z - all[i - 1].z)).toBeLessThan(0.06)
        expect(Math.abs(all[i].yaw - all[i - 1].yaw)).toBeLessThan(0.05)
      }
    })
  })

  scenario('騎回來：靠店這邊進來、車頭停上碎石地，再把車尾提兩下擺正', ({ given, when, then, and }) => {
    given('他從路口騎進來，小貨車停在旁邊', (w) => { w.w = ways(); w.van = PARK.truck })
    when('騎到門口，下車把車尾甩正', (w) => { w.home = [...along(w.w, 'home'), ...heaved(w.w)] })
    then('車身離貨車、菜單板、牆都有空隙', (w) => {
      expect(nearest(w.home, (x, z) => inRect(x, z, w.van))).toBeGreaterThan(0.08)
      expect(nearest(w.home, toBoard)).toBeGreaterThan(0.03)
      expect(Math.min(...w.home.flatMap((p: Pose) => rim(p).map(([, z]) => z)))).toBeGreaterThan(FRONT + 0.2)
    })
    and('最後就停在原來的位置，一點都不差', (w) => {
      const p = newPose(), up = heave(w.w, 1, p)
      expect(p.x).toBeCloseTo(w.w.stand.x, 6); expect(p.z).toBeCloseTo(w.w.stand.z, 6); expect(p.yaw).toBeCloseTo(w.w.stand.yaw, 6)
      expect(up).toBeCloseTo(0, 6)
    })
    and('甩車尾時前輪不動，車尾提得比緣石高，第一下就過緣石', (w) => {
      const q = newPose()
      let most = 0
      for (let i = 0; i <= 200; i++) {
        most = Math.max(most, heave(w.w, i / 200, q))
        const [fx, fz] = onBike(q, BIKE.base, 0)
        expect(fx).toBeCloseTo(w.w.pivot[0], 6); expect(fz).toBeCloseTo(w.w.pivot[1], 6)
      }
      expect(most).toBeCloseTo(HEAVED, 3)
      expect(HEAVED).toBeGreaterThan(-0.418 - -0.462)
      heave(w.w, 1 / HEAVES, q)
      expect(q.z).toBeLessThan(CURB - 0.05)
    })
  })

  scenario('門前有人過路：車頭停在線外等，兩個方向都一樣', ({ given, then, and }) => {
    given('門口的路', (w) => { w.w = ways() })
    then('出門時停在左邊的線外', (w) => {
      const p = newPose()
      follow(w.w.off, w.w.ride, w.w.hold, p)
      expect(Math.max(...rim(p).map(([x]) => x))).toBeLessThan(DOOR - CROSS.half)
      follow(w.w.off, w.w.ride, w.w.past, p)
      expect(Math.min(...rim(p).map(([x]) => x))).toBeGreaterThan(DOOR + CROSS.half - 0.01)
    })
    and('回來時停在右邊的線外，熄火也在過了門口以後', (w) => {
      const p = newPose()
      follow(w.w.from, w.w.home, w.w.homeHold, p)
      expect(Math.min(...rim(p).map(([x]) => x))).toBeGreaterThan(DOOR + CROSS.half)
      follow(w.w.from, w.w.home, w.w.homePast, p)
      expect(Math.max(...rim(p).map(([x]) => x))).toBeLessThan(DOOR - CROSS.half + 0.01)
      expect(w.w.coast).toBeGreaterThan(w.w.homeHold)
    })
    and('小貨車等人的那條線跟機車的一樣寬', () => {
      expect(CROSS.half).toBe(KEEPS.half)
      expect(roadOf([ENDS[0], ENDS[1]], [PARK.truck[0], PARK.truck[2]], DOOR).cross).toEqual([DOOR - CROSS.half, DOOR + CROSS.half])
      expect(TRUCK.half).toBeGreaterThan(BIKE.half)
      expect(PACE.road).toBeGreaterThan(RIDE.road)
    })
  })

  // (the owner's 「當排隊的人潮有擋到送貨車輛時，車子會按喇叭。」, and so for him too: the supplier's driver's own rule, game/stock/vanHorn)
  scenario('門口有人排隊擋到路：在人前停住、短短按一聲，他們靠邊讓開才騎過去', ({ given, when, then, and }) => {
    given('三個人排在門口，後面兩個站在路上，他騎車回來', (w) => {
      w.w = ways()
      w.line = [4.3, 4.9, 5.5].map((z, k) => ({ k, x: DOOR, z }))
      w.nose = w.w.from.x - w.w.homeHold - BIKE.nose
    })
    then('車頭停在門口線外，離排隊的人半公尺以上', (w) => { expect((w.nose - DOOR - ROOM.body) / 0.59).toBeGreaterThan(0.5) })
    when('他停著等', (w) => {
      const d = newDriver()
      w.toots = [] as [number, Toot][]
      for (let t = 0; t < 4; t += 1 / 60) { const x = driverDoes(d, 'stood', true, 16 * 60, 1 / 60); if (x) w.toots.push([t, x]) }
    })
    then('等一下才按，第一聲是短的', (w) => { expect(w.toots[0][0]).toBeGreaterThan(PATIENCE.stood - 0.1); expect(w.toots[0][1].kind).toBe('short') })
    and('他們先往他前進的那一邊讓，讓出來的位置碰不到車把，也碰不到前輪', (w) => {
      // (as wide a berth off his near side as off a truck's: its middle that much further out)
      const lane = w.w.from.z - BIKE.half + TRUCK.half, at = stepIns(w.line.slice(1), [w.line[0]], lane, [0.85, 2.62], -1)
      const to = [...at.values()] as { x: number; z: number }[]
      expect(to).toHaveLength(2)
      expect(to[0].x).toBeLessThan(DOOR)
      for (const p of to) { expect(p.z).toBeCloseTo(kerbOf(lane), 6); expect(w.w.from.z - BIKE.half - p.z - ROOM.body).toBeGreaterThan(0.15); expect(w.nose - p.x - ROOM.body).toBeGreaterThan(0.05) }
      expect(Math.hypot(to[0].x - to[1].x, to[0].z - to[1].z)).toBeGreaterThan(0.38)
    })
  })

  scenario('輪子過緣石：不陷進去，也不會浮起來', ({ given, then, and }) => {
    given('碎石地 −0.45、緣石頂 −0.418、路邊的土 −0.462', (w) => { w.w = ways() })
    then('一路上輪子的每一點都不低於地面，最低的一點剛好碰到地', (w) => {
      for (const p of [...along(w.w, 'push'), ...along(w.w, 'home')]) for (const at of [0, BIKE.base]) {
        const [x, z] = onBike(p, at, 0), sin = Math.sin(p.yaw), cos = Math.cos(p.yaw), up = wheelUp(top, x, z, sin, cos)
        let low = Infinity
        for (let i = -20; i <= 20; i++) {
          const d = (i / 20) * BIKE.r * 0.96
          low = Math.min(low, up + BIKE.r - Math.sqrt(BIKE.r ** 2 - d * d) - top(x + sin * d, z + cos * d))
        }
        expect(low).toBeGreaterThan(-0.008)
        expect(low).toBeLessThan(0.004)
      }
    })
    and('在平地上就是地面的高度', () => { expect(wheelUp(() => -0.462, 0, 6, 0, 1)).toBeCloseTo(-0.462, 9) })
  })

  scenario('老闆站在街這一側，手短也搆得到把手、座墊、箱蓋和安全帽，手不伸長', ({ given, then, and }) => {
    given('他的手臂就那麼長（肩膀 0.4 高，手往旁邊、往上 0.28，往前 0.37）', () => {})
    then('牽車時一手握把手的尾端、一手扶座墊，身體只微微前傾', () => {
      expect(reach(BESIDE, 1, { ...HOLDS.grip, left: HOLDS.grip.left + 0.025, up: HOLDS.grip.up - 0.02 }, { turn: 0.3, lean: 0.12 })).toBeLessThan(1)
      expect(reach(BESIDE, -1, HOLDS.seat, { turn: 0.3, lean: 0.12 })).toBeLessThan(1)
    })
    and('車靠著側柱往他這邊斜，站著就搆得到箱蓋的前角（左手掀開）和旁邊（右手拉回來）', () => {
      expect(reach(AT_BOX, 1, leant(HOLDS.lid), { lean: 0.07 })).toBeLessThan(1)
      expect(reach(AT_BOX, -1, leant(HOLDS.shut), { lean: 0.07 })).toBeLessThan(1)
    })
    and('箱子上的安全帽兩手拿得到邊；舉不過頭，就小跳一下拋上去，人先落地，帽子才落到頭上', () => {
      for (const hand of [1, -1] as const) expect(reach(AT_HELMET, hand, { ...leant(HOLDS.rim), along: HOLDS.rim.along + hand * 0.13 }, { lean: 0.045 })).toBeLessThan(1)
      expect(TOSS.hold).toBeLessThan(LEAP.from)
      expect(TOSS.go).toBeGreaterThan(LEAP.from); expect(TOSS.go).toBeLessThan(LEAP.to)
      expect(LEAP.to).toBeLessThan(TOSS.land - 0.1)
    })
    and('坐上去，兩手搭得到兩邊的把手', () => {
      expect(Math.hypot((HOLDS.grip.left - ARM.side) / ARM.most, (HOLDS.grip.up - SAT.up - ARM.up) / ARM.most, (HOLDS.grip.along - SAT.along) / ARM.ahead)).toBeLessThan(1)
    })
    and('他不會站進車裡，也不會站到緣石外的車道上', (w) => {
      const v = ways()
      w.v = v
      for (const spot of [BESIDE, AT_BOX, AT_HELMET]) {
        const [, z] = onBike(v.stand, spot.along, spot.left)
        expect(z).toBeLessThan(PARK.truck[1] - 0.2)
        const hits = OUTLINE.filter(([a, b]) => spot.along > a - 0.1 && spot.along < b + 0.1).map(([, , h]) => spot.left - h)
        expect(Math.min(...hits)).toBeGreaterThan(0.2)
      }
    })
  })

  scenario('騎起來：×1、×3、一格很長，都停在同一個地方，不會衝過頭', ({ given, when, then, and }) => {
    given('從停的地方騎到線外', (w) => { w.w = ways() })
    when('用三種長短的格子走', (w) => {
      w.ends = [1 / 60, 3 / 60, 0.25].map((dt) => {
        const r: Roll = { s: 0, v: 0, a: 0 }
        let t = 0, top_ = 0
        while (!rollTo(r, w.w.hold, RIDE.road, dt) && t < 60) { t += dt; top_ = Math.max(top_, r.v); expect(r.s).toBeLessThanOrEqual(w.w.hold + 1e-6) }
        return { s: r.s, t, top: top_ }
      })
    })
    then('都停在線外同一點', (w) => { for (const e of w.ends) expect(e.s).toBeCloseTo(w.w.hold, 2) })
    and('花的時間差不多，速度不超過騎車的速度', (w) => {
      expect(Math.abs(w.ends[0].t - w.ends[2].t)).toBeLessThan(0.4)
      for (const e of w.ends) expect(e.top).toBeLessThanOrEqual(RIDE.road + 1e-6)
    })
    and('出門從牽車到看不見、回來從路口到停下，各不到八秒', (w) => {
      const run = (len: number, top_: number) => { const r: Roll = { s: 0, v: 0, a: 0 }; let t = 0; while (!rollTo(r, len, top_, 1 / 60) && t < 60) t += 1 / 60; return t }
      expect(run(lengthOf(w.w.push), RIDE.hand) + run(w.w.gone, RIDE.road)).toBeLessThan(8)
      expect(run(lengthOf(w.w.home), RIDE.road)).toBeLessThan(8)
    })
  })

  scenario('一步接一步：拿鑰匙、戴安全帽、牽車、發動、騎走；回來停好、抱出魚箱、脫安全帽、進門、掛鑰匙、把魚倒進冰盒', ({ given, then, and }) => {
    const inOrder = () => { const all: RideStep[] = ['till']; for (let s = nextOf('till'); s; s = nextOf(s)) all.push(s); return all }
    given('從離開爐台那一步數起', (w) => { w.all = inOrder() })
    then('每一步剛好一次，最後回到爐台', (w) => {
      expect(new Set(w.all).size).toBe(w.all.length)
      expect(w.all[w.all.length - 1]).toBe('back')
      const at = (s: RideStep) => w.all.indexOf(s)
      for (const [a, b] of [['key', 'out'], ['helmet', 'push'], ['mount', 'start'], ['start', 'ride'], ['come', 'off'], ['stand', 'lid'], ['lid', 'lift'], ['lift', 'shut'], ['shut', 'doff'], ['doff', 'in'], ['hang', 'carry'], ['carry', 'tip'], ['tip', 'down']] as const) expect(at(a)).toBeLessThan(at(b))
    })
    and('跟市集那趟的階段對得上：出門、不在、回來、搬進來、到家', (w) => {
      const parts = (w.all as RideStep[]).map(partOf).filter((p, i, a) => p !== a[i - 1])
      expect(parts).toEqual(['leaving', 'away', 'coming', 'unloading', 'home'])
    })
    and('跳過時間或重新整理，從那個階段的開頭接著做；已經到家就不用做', () => {
      expect(PHASES.map((p) => landsOn(p))).toEqual([null, 'till', 'away', 'heard', 'lid'])
    })
    and('魚一倒進冰盒就算到家了，手上的空箱還是照樣放好才回爐台', () => {
      for (const s of ['tip', 'aside', 'down'] as const) { expect(fits(s, 'unloading')).toBe(true); expect(fits(s, 'home')).toBe(true) }
      expect(fits('back', 'home')).toBe(true)
      expect(fits('carry', 'home')).toBe(false)
      expect(fits('in', 'home')).toBe(false)
      expect(fits('till', 'home')).toBe(false)
    })
    and('在車旁邊做的事不拖：出門到看左右不到九秒，回來下車到抱著魚箱脫好安全帽不到八秒', () => {
      const sum = (steps: readonly (keyof typeof TAKES)[]) => steps.reduce((n, s) => n + TAKES[s], 0)
      expect(sum(['helmet', 'upright', 'mount', 'start', 'look']) + (TURN.out * TURN.round) / RIDE.hand).toBeLessThan(9)
      expect(sum(['off', 'heave', 'stand', 'lid', 'lift', 'shut', 'doff'])).toBeLessThan(8)
    })
    and('被擋住時等一下就慢慢過去；人就在輪子前面時再等，最多半分鐘，不會卡住', () => {
      for (const s of [WAITS.cross, WAITS.van]) expect(s).toBeLessThan(20)
      expect(WAITS.by).toBeGreaterThan(0)
      expect(WAITS.by).toBeLessThan(RIDE.road / 2)
      expect(onAfter(0, 1, 9, Infinity, () => 0)).toEqual([9, false])
      expect(onAfter(3, 1, 9, 2, () => 9)).toEqual([2, false])
      expect(onAfter(WAITS.cross + 1, 1, 9, 2, () => Infinity)).toEqual([9, true])
      expect(onAfter(WAITS.cross + 1, 1, 9, 2, () => 0.5)).toEqual([1, true])
      expect(onAfter(WAITS.most + 1, 1, 9, 2, () => 0.5)).toEqual([9, true])
      expect(WAITS.most).toBeLessThanOrEqual(30)
      expect(WAITS.near).toBeGreaterThan(BIKE.half)
    })
  })

  scenario('什麼都沒買就回來：不開袋子、手上不會有箱子，安全帽放好、鑰匙掛回去就去顧爐', ({ given, then, and }) => {
    given('一趟沒花錢，也沒遇到特別的魚', (w) => { w.crate = { goods: {}, special: null, paid: 0 } })
    then('算是空手回來；買了一點東西、或帶了特別的魚就不是', (w) => {
      expect(emptyHanded(w.crate)).toBe(true)
      expect(emptyHanded({ goods: { squid: 0 }, special: null, paid: 0 })).toBe(true)
      expect(emptyHanded({ goods: { squid: 6 }, special: null, paid: 720 })).toBe(false)
      expect(emptyHanded({ goods: {}, special: { id: 'kinki', kg: 1.2 }, paid: 900 })).toBe(false)
      expect(emptyHanded(null)).toBe(false)
    })
    and('停好以後直接脫安全帽、進門、掛鑰匙、回爐台，沒有一步是搬魚箱', () => {
      const all: RideStep[] = ['stand']
      for (let s = nextOf('stand', true); s; s = nextOf(s, true)) all.push(s)
      expect(all).toEqual(['stand', 'doff', 'in', 'hang', 'back'])
    })
    and('出門到停好那一段跟平常一樣', () => {
      for (let s: RideStep | null = 'till'; s && s !== 'stand'; s = nextOf(s)) expect(nextOf(s, true)).toBe(nextOf(s))
    })
    and('跳過時間落在「搬進來」時，從脫安全帽開始', () => {
      expect(landsOn('unloading', true)).toBe('doff')
      for (const p of PHASES) if (p !== 'unloading') expect(landsOn(p, true)).toBe(landsOn(p))
    })
  })

  scenario('市集的空箱放在店裡，隔天早上跟垃圾一起收走', ({ given, then, and }) => {
    const at = (day: number, h: number, m = 0) => day * 1440 + h * 60 + m
    given('第 3 天 16:24 放下', (w) => { w.put = at(3, 16, 24) })
    then('當天晚上、過了午夜都還在', (w) => { for (const now of [at(3, 16, 30), at(3, 23, 59), at(4, 2, 30), at(4, 3, 59)]) expect(boxGone(w.put, now)).toBe(false) })
    and('凌晨四點以後就不在了，跳到隔天也一樣', (w) => { for (const now of [at(4, 4), at(4, 16), at(7, 1)]) expect(boxGone(w.put, now)).toBe(true) })
  })

  scenario('踩兩下才發動；安全帽拋起來剛好落在頭上，回來兩手抱著魚，點個頭把它甩回箱子上', ({ given, then, and }) => {
    given('短手舉不過頭：安全帽用拋的、用甩的', () => {})
    then('第一下沒著，第二下踩完才著，著了還催兩下油門才走', () => {
      expect(KICKS.length).toBe(2)
      expect(CATCHES).toBeGreaterThan(KICKS[1])
      expect(TAKES.start - CATCHES).toBeGreaterThan(0.6)
    })
    and('拋上去：從手上出發，先飛過頭頂再落下，落點就是頭的高度', () => {
      expect(thrown(0.7, 0.8, TOSS.over, 0)).toBeCloseTo(0.7, 9)
      expect(thrown(0.7, 0.8, TOSS.over, 1)).toBeCloseTo(0.8, 9)
      const most = Math.max(...Array.from({ length: 101 }, (_, i) => thrown(0.7, 0.8, TOSS.over, i / 100)))
      expect(most).toBeCloseTo(0.8 + TOSS.over, 2)
      expect(thrown(0.7, 0.8, TOSS.over, 0.95)).toBeGreaterThan(0.8)
    })
    and('先抓住、拋出、落在頭上、才扣帶子', () => {
      const up = [0, TOSS.hold, TOSS.go, TOSS.land, TOSS.strap, TAKES.helmet]
      for (let i = 1; i < up.length; i++) expect(up[i]).toBeGreaterThan(up[i - 1])
    })
    and('停好車就先解帶子；箱蓋蓋上才甩，落在箱蓋上、扶穩了才走', () => {
      expect(DOFF.undone).toBeLessThan(TAKES.stand)
      const off = [0, DOFF.go, DOFF.land, DOFF.still, TAKES.doff]
      for (let i = 1; i < off.length; i++) expect(off[i]).toBeGreaterThan(off[i - 1])
    })
    and('頭巾要兩隻手綁：東西放好、走回爐台的路上才戴，走到以前就綁好', () => {
      const ties = [0, TIES.from, TIES.on, TIES.tied]
      for (let i = 1; i < ties.length; i++) expect(ties[i]).toBeGreaterThan(ties[i - 1])
      expect(TIES.tied).toBeLessThan(1.5)
    })
  })

  scenario('過彎往裡面傾，起步車頭微抬，煞車車頭微沉', ({ then, and }) => {
    then('左彎往左傾、右彎往右傾，直線不傾；越快傾越多', () => {
      expect(leanOf(2, 0.5)).toBeGreaterThan(0)
      expect(leanOf(2, -0.5)).toBeLessThan(0)
      expect(leanOf(2, 0)).toBe(0)
      expect(leanOf(2, 0.5)).toBeGreaterThan(leanOf(1, 0.5))
    })
    and('把手轉的方向跟彎的方向一樣，再緊也不會轉過頭', () => {
      expect(steerOf(0.5)).toBeGreaterThan(0)
      expect(Math.abs(steerOf(10))).toBeLessThanOrEqual(0.8)
    })
    and('車頭只抬一點點', () => {
      expect(nodOf(RIDE.up)).toBeGreaterThan(0.02)
      expect(nodOf(RIDE.up)).toBeLessThan(0.08)
      expect(nodOf(-RIDE.brake)).toBeLessThan(0)
    })
  })
})
