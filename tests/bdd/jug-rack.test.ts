import { expect } from 'vitest'
import { RACK_FOOT, RACK_MOST, RACK_PLACES, rackBack, rackEmpties, rackFits, rackFull, rackNext } from '@/game/stock/jugRack'
import { JUG, JUG_PACK, JUG_START, jugRestock } from '@/game/stock/jugStock'
import { RACK_ABOUT, RACK_BACK_S, RACK_BY_POST, RACK_HELD, RACK_LET, RACK_OVER, RACK_ROUND, RACK_S, RACK_STEP, RACK_TURN, SWAP, rackAt, rackBackAt, rackLeft, rackPose } from '@/game/staff/jugSwap'
import { ease } from '@/game/staff/binRound'
import { GRILL_COUNTERS, STORE, WALL_OUT, storeOf } from '@/shops/grill/bar'
import { turnClear, turnEase } from '@/shops/grill/staff/commuteWalk'
import { tipIn } from '@/data/tipText'
import { feature, scenario } from './bdd'

// (item 1810, the owner's 「倉庫若有飲水機水桶，要實際畫上，然後記得，只要是可以互動的物件，均有邊線。」)
// (the staff's size in the room, a bottle's height and radius in the room: guestbar/fixedSizes, waterDispenser.glb at DISP_SCALE)
const STAFF = 0.8227, H = 0.363, R = 0.1184
type P = [number, number]
type Box = { name: string; out: P; up: P }
/** a bottle at a moment of being taken off place `k`: its section's corners out from the wall and up (the room's), and him: how far out he stands */
function at(k: number, t: number) {
  const y = RACK_PLACES[k].y, p = rackAt(rackPose(), t, y / STAFF, R / STAFF), b = p.bottle
  const lay = RACK_FOOT + H / 2, stand = lay + p.stand * STAFF
  const mid: P = [stand - b.at[2] * STAFF, b.at[1] * STAFF]
  // (his +z is toward the wall: the neck's way out from it, and up)
  const neck: P = [-Math.sin(b.turn), Math.cos(b.turn)], side: P = [neck[1], -neck[0]]
  const corners = ([[1, 1], [1, -1], [-1, -1], [-1, 1]] as const).map(([a, c]): P => [mid[0] + (neck[0] * a * H) / 2 + side[0] * c * R, mid[1] + (neck[1] * a * H) / 2 + side[1] * c * R])
  return { p, mid, neck, side, corners, stand }
}
/** how far apart a turned rectangle and an upright box are along the axis that parts them most (under 0: into each other by that) */
function gap(q: ReturnType<typeof at>, b: Box) {
  const box: P[] = [[b.out[0], b.up[0]], [b.out[1], b.up[0]], [b.out[1], b.up[1]], [b.out[0], b.up[1]]]
  let best = -Infinity
  for (const n of [[1, 0], [0, 1], q.neck, q.side] as P[]) {
    const of = (v: P[]) => { const d = v.map((c) => c[0] * n[0] + c[1] * n[1]); return [Math.min(...d), Math.max(...d)] }
    const [a0, a1] = of(q.corners), [b0, b1] = of(box)
    best = Math.max(best, a0 - b1, b0 - a1)
  }
  return best
}
/** what's by each place's way out (item 1820's rack on the floor, two by two: blender/jugrack.py): its own bars, the other tier's, the bottle in
 * that tier in its column (its body, its neck), the shelf on top with the spare candles, the floor */
const LOW = RACK_PLACES[0].y, HIGH = RACK_PLACES[2].y
const bars = (y: number, name: string): Box => ({ name, out: [0.03, 0.272], up: [y - 0.142, y - 0.126] })
const lying = (y: number, name: string): Box[] => [{ name, out: [0.012, 0.307], up: [y - R, y + R] }, { name: name + '的瓶口', out: [0.307, 0.375], up: [y - 0.033, y + 0.033] }]
const SHELF: Box = { name: '頂板', out: [0.008, 0.252], up: [0.583, 0.613] }, FLOOR: Box = { name: '地板', out: [-1, 2], up: [-0.1, 0] }
const LOW_WAY = [bars(LOW, '下層的橫桿'), bars(HIGH, '上層的橫桿'), ...lying(HIGH, '上層的水桶'), SHELF, FLOOR]
const HIGH_WAY = [bars(HIGH, '上層的橫桿'), bars(LOW, '下層的橫桿'), ...lying(LOW, '下層的水桶'), SHELF, FLOOR]
const BY: Box[][] = [LOW_WAY, LOW_WAY, HIGH_WAY, HIGH_WAY]
const TIMES = Array.from({ length: Math.round(RACK_S * 120) + 1 }, (_, i) => i / 120)

/** (item 1820) the stock room by its doorway in plan (along the shop's wall, in from its face), as drawn: the doorway's post, the fridge's side and the
 * step at the fridges' foot the other side of it, the beer crates beside the rack; and the rack's middle along, how far in the wall it's on is */
const ROOM = storeOf(GRILL_COUNTERS)!, RACK_ALONG = -1.858, RACK_WALL = 1.143
type Plan = { name: string; along: P; deep: P }
const BY_DOOR: Plan[] = [
  { name: '門柱', along: [ROOM.door[0] - STORE.post, ROOM.door[0]], deep: [0, WALL_OUT + 0.006] },
  { name: '冰箱的側面和木檻', along: [ROOM.door[1] + STORE.post, 0.4], deep: [0, WALL_OUT + 0.004] },
  { name: '啤酒籃', along: [-1.503, -1.203], deep: [0.77, 1.14] },
  { name: '架上的瓶口', along: [RACK_ALONG - 0.16, RACK_ALONG + 0.16], deep: [RACK_WALL - 0.375, RACK_WALL] },
]
/** how far a round thing is from the nearest of them (under 0: into it by that) */
const clearBy = (p: P, r: number, of = BY_DOOR) => Math.min(...of.map((b) => {
  const x = Math.max(b.along[0] - p[0], p[0] - b.along[1]), z = Math.max(b.deep[0] - p[1], p[1] - b.deep[1])
  return (x > 0 && z > 0 ? Math.hypot(x, z) : Math.max(x, z)) - r
}))
/** the ways he faces in there: to the rack, past the doorway's post */
const RACKWARD = Math.PI / 2, POSTWARD = Math.PI
/** a bottle hugged before him stood at `p` facing `a`: how far it and his hands at its sides are from all of that; how far he is, and from the post
 * his head (0.25 round, a headband's knot 0.31 behind him; over the step at the fridges' foot it's open) */
function hugged(p: P, a: number) {
  const f: P = [Math.cos(a), Math.sin(a)], m: P = [p[0] + f[0] * SWAP.carry[2] * STAFF, p[1] + f[1] * SWAP.carry[2] * STAFF], w = R + SWAP.grip * STAFF, post = [BY_DOOR[0]]
  return { held: Math.min(clearBy(m, R + 0.002), ...[-w, w].map((x) => clearBy([m[0] - f[1] * x, m[1] + f[0] * x], 0.048))),
    him: Math.min(clearBy(p, 0.216), clearBy(p, 0.25, post), clearBy([p[0] - f[0] * 0.31, p[1] - f[1] * 0.31], 0, post)) }
}
/** where he stands with the bottle of place `k` in his arms, before the rack */
const before = (k: number): P => {
  const p = rackAt(rackPose(), RACK_S, RACK_PLACES[k].y / STAFF, R / STAFF, RACK_PLACES[k].x < 0 ? RACK_BY_POST : 0)
  return [RACK_ALONG + RACK_PLACES[k].x + p.aside * STAFF, RACK_WALL - RACK_FOOT - H / 2 - p.stand * STAFF]
}
/** along a way at a walk, faced as `facing` has it, `dt` a frame: the nearest it all comes to any of that */
function walked(way: P[], dt: number, a: number, facing: (was: number, going: number, p: P) => number) {
  let held = Infinity, him = Infinity
  for (let i = 1; i < way.length; i++) {
    const [u, v] = [way[i - 1], way[i]], len = Math.hypot(v[0] - u[0], v[1] - u[1])
    for (let d = 0; d < len;) {
      d = Math.min(len, d + dt)
      const p: P = [u[0] + ((v[0] - u[0]) * d) / len, u[1] + ((v[1] - u[1]) * d) / len]
      a = facing(a, Math.atan2(v[1] - u[1], v[0] - u[0]), p)
      const n = hugged(p, a); held = Math.min(held, n.held); him = Math.min(him, n.him)
    }
  }
  return { held, him, a }
}
const AISLE: P = [ROOM.mid, -0.42], DOORWAY: P = [ROOM.mid, 0.1], FRAMES = [1 / 60, 1 / 20]
/** off with a full one of place `k`: over to where he turns about, round to the doorway, out */
function outWith(k: number, dt: number) {
  const from = before(k), round: P = [ROOM.mid + RACK_ROUND.along, RACK_ROUND.in], outward = Math.atan2(DOORWAY[1] - round[1], DOORWAY[0] - round[0])
  let a = RACKWARD, held = Infinity, him = Infinity
  for (let s = 0; s < RACK_ABOUT[1];) {
    s = Math.min(RACK_ABOUT[1], s + dt)
    const e = ease(s / RACK_OVER)
    a = turnClear(a, s < RACK_ABOUT[0] ? RACKWARD : outward, POSTWARD, dt)
    const n = hugged([from[0] + (round[0] - from[0]) * e, from[1] + (round[1] - from[1]) * e], a); held = Math.min(held, n.held); him = Math.min(him, n.him)
  }
  const w = walked([round, DOORWAY, AISLE], dt, a, (was, going) => turnClear(was, going, POSTWARD, dt))
  return { held: Math.min(held, w.held), him: Math.min(him, w.him), short: Math.abs(Math.atan2(Math.sin(a - outward), Math.cos(a - outward))) }
}

feature('倉庫的水桶架：庫存幾桶，就真的擺幾桶', () => {
  scenario('庫存幾桶，架上就擺幾桶；倉儲抱走一桶，架上馬上少一桶', ({ given, then, and }) => {
    given('新開的店有 2 桶備用', () => { expect(JUG_START).toBe(2) })
    then('架上擺 0、1、2、3、4 桶，跟庫存一樣', () => { expect([0, 1, 2, 3, 4].map((n) => rackFull(n))).toEqual([0, 1, 2, 3, 4]) })
    and('抱在手上、還沒換上去的那一桶，架上已經沒有了', () => { expect(rackFull(2, 1)).toBe(1) })
    and('換上去、庫存扣掉以後，架上的數量不變', () => { expect(rackFull(1)).toBe(rackFull(2, 1)) })
    and('拿的是最後放上去的那一桶', () => { expect(rackNext(2)).toBe(1); expect(rackNext(0)).toBe(-1) })
  })
  scenario('換下來的空桶放回架上，等下次送水時收走', ({ given, when, then, and }) => {
    given('2 桶備用，換掉一桶', (w) => { w.stock = 1; w.empties = 0 })
    when('空桶放回架上', (w) => { w.at = rackBack(w.stock as number, w.empties as number); w.empties = (w.empties as number) + 1 })
    then('放在另一頭（下層），不佔滿桶的位子', (w) => { expect(w.at).toBe(RACK_MOST - 1) })
    and('再換一桶，空桶往上放一格，原本那個不用搬', () => { expect(rackBack(0, 1)).toBe(RACK_MOST - 2) })
    and('不管怎麼換，滿的跟空的不會疊在同一格', () => {
      for (let stock = 0; stock <= RACK_MOST; stock++) for (let e = 0; e + stock <= RACK_MOST; e++) {
        const k = rackBack(stock, e)
        if (stock + e === RACK_MOST) expect(k).toBe(-1)
        else { expect(k).toBeGreaterThanOrEqual(stock); expect(k).toBeLessThan(RACK_MOST - e) }
      }
    })
    and('新的水送來，空桶一起收走', () => { expect(rackEmpties(2, 0, 2)).toBe(0) })
    and('只是又用掉一桶，空桶還在', () => { expect(rackEmpties(1, 2, 1)).toBe(1) })
  })
  scenario('架上最多 4 桶，放不下就不能再訂', ({ then, and }) => {
    then('2 桶的時候還能訂一組（2 桶），不能訂兩組', () => { expect(rackFits(2, 1)).toBe(true); expect(rackFits(2, 2)).toBe(false) })
    and('空的時候可以一次訂兩組', () => { expect(rackFits(0, 2)).toBe(true) })
    and('3 桶、4 桶就不能再訂了', () => { expect(rackFits(3, 1)).toBe(false); expect(rackFits(4, 1)).toBe(false) })
    and('倉儲自己訂的一組，架上一定放得下', () => {
      for (let n = 0; n <= RACK_MOST; n++) for (const o of jugRestock({ [JUG]: n })) expect(rackFits(n, o.n / JUG_PACK.jugs)).toBe(true)
    })
  })
  scenario('從落地的架子抱起來的一路，水桶不碰到架子、另一層的水桶、頂板、地板，也不碰到他自己的臉', ({ then, and }) => {
    then('兩層四個位子，上下都放著桶，從抽出來到抱在手上，每一刻都離它們 5 毫米以上', () => {
      RACK_PLACES.forEach((_, k) => {
        for (const t of TIMES) {
          if (t < RACK_HELD) continue
          const q = at(k, t)
          for (const b of BY[k]) expect(gap(q, b), `第 ${k} 格 ${t.toFixed(2)} 秒：${b.name}`).toBeGreaterThan(0.005)
        }
      })
    })
    and('桶口離他的臉（頭中心 0.8 高、半徑 0.27）一直有 3 公分以上', () => {
      RACK_PLACES.forEach((_, k) => {
        for (const t of TIMES) {
          if (t < RACK_HELD) continue
          // (its neck: 0.024 round, his frame's units; the shoulder's corner is rounded off well inside the section)
          const b = rackAt(rackPose(), t, RACK_PLACES[k].y / STAFF, R / STAFF).bottle, n = H / 2 / STAFF
          const tip: P = [b.at[2] + n * Math.sin(b.turn), b.at[1] + n * Math.cos(b.turn)]
          expect((Math.hypot(tip[0], tip[1] - 0.8) - 0.27 - 0.03) * STAFF, `第 ${k} 格 ${t.toFixed(2)} 秒`).toBeGreaterThan(0.03)
        }
      })
    })
    and('他彎腰去拿低的，臉也不碰到（頭跟著彎下來，繞著腰轉）', () => {
      RACK_PLACES.forEach((_, k) => {
        for (const t of TIMES) {
          if (t < RACK_HELD) continue
          const p = rackAt(rackPose(), t, RACK_PLACES[k].y / STAFF, R / STAFF), n = H / 2 / STAFF, b = p.bottle
          const tip: P = [b.at[2] + n * Math.sin(b.turn), b.at[1] + n * Math.cos(b.turn)], head: P = [0.47 * Math.sin(p.lean), 0.33 + 0.47 * Math.cos(p.lean)]
          expect((Math.hypot(tip[0] - head[0], tip[1] - head[1]) - 0.27 - 0.03) * STAFF, `第 ${k} 格 ${t.toFixed(2)} 秒`).toBeGreaterThan(0.03)
        }
      })
    })
    and('手伸進架子放桶的時候，他的臉也不碰到另一層的瓶口（累了、剛走到，會再多彎一點）', () => {
      // (his nose's tip, bent about his waist (0.33 up): StaffFigure bends him by the lean and by 0.13 worn out, 0.15 of his walk still)
      const nose = (a: number): P => [0.302 * Math.cos(a) + 0.429 * Math.sin(a), 0.33 + 0.429 * Math.cos(a) - 0.302 * Math.sin(a)]
      RACK_PLACES.forEach((_, k) => {
        for (const t of TIMES) {
          if (t < RACK_STEP || t > RACK_HELD + 0.1) continue
          const { p, stand } = at(k, t)
          for (const more of [0, 0.13, 0.28]) {
            const [z, y] = nose(p.lean + more), tip: P = [stand - z * STAFF, y * STAFF]
            for (const b of lying(k < 2 ? HIGH : LOW, '另一層的水桶')) {
              const off = Math.max(b.out[0] - tip[0], tip[0] - b.out[1], b.up[0] - tip[1], tip[1] - b.up[1])
              expect(off, `第 ${k} 格 ${t.toFixed(2)} 秒，多彎 ${more}：${b.name}`).toBeGreaterThan(0.005)
            }
          }
        }
      })
    })
    and('他退後的時候背不碰到門簾（架子靠牆的那面到門口的門簾 1.1，他站的位置離牆不超過 0.9）', () => {
      RACK_PLACES.forEach((_, k) => { for (const t of TIMES) if (t >= RACK_STEP) expect(at(k, t).stand).toBeLessThan(0.9) })
    })
    and('低的那層他彎下腰去拿，高的那層只略略彎，抱起來就站直了', () => {
      const bend = (k: number, t: number) => rackAt(rackPose(), t, RACK_PLACES[k].y / STAFF, R / STAFF).lean
      expect(bend(0, RACK_HELD)).toBeGreaterThan(0.25)
      expect(bend(2, RACK_HELD)).toBeGreaterThan(0.05)
      expect(bend(2, RACK_HELD)).toBeLessThan(0.2)
      for (const k of [0, 2]) expect(bend(k, RACK_S)).toBeCloseTo(0, 9)
    })
  })
  scenario('拿水桶的動作連續，手搆得到，最後就是平常抱著走的姿勢', ({ then, and }) => {
    then('水桶的位置、角度每 1/120 秒只動一點點', () => {
      RACK_PLACES.forEach((pl) => {
        let was: number[] | null = null
        for (const t of TIMES) {
          const p = rackAt(rackPose(), t, pl.y / STAFF, R / STAFF), now = [...p.bottle.at, p.bottle.turn * 0.2, p.stand, p.lean]
          if (was) now.forEach((v, i) => expect(Math.abs(v - was![i])).toBeLessThan(0.03))
          was = now
        }
      })
    })
    and('兩隻手都在肩膀 0.7 以內', () => {
      RACK_PLACES.forEach((pl) => {
        for (const t of TIMES) {
          const h = rackAt(rackPose(), t, pl.y / STAFF, R / STAFF).hands
          if (h) expect(Math.hypot(h.left[0] + 0.2, h.left[1] - 0.5, h.left[2] - 0.05)).toBeLessThan(0.7)
        }
      })
    })
    and('一開始躺在架上、口朝他；最後直立在手上', () => {
      const a = rackAt(rackPose(), RACK_HELD, 1, 0.13), at0 = [...a.bottle.at], turn = a.bottle.turn, b = rackAt(rackPose(), RACK_S, 1, 0.13)
      expect(turn).toBeCloseTo(-Math.PI / 2, 6)
      expect(at0[1]).toBeCloseTo(1, 6)
      expect(b.bottle.at).toEqual([...SWAP.carry])
      expect(b.bottle.turn).toBeCloseTo(0, 9)
      expect(b.lean).toBeCloseTo(0, 9)
    })
  })
  scenario('抱著水桶進出倉庫的門口：桶子和手不擦到門柱、冰箱、啤酒籃和架上的瓶口', ({ given, then, and }) => {
    given('邊走邊轉的話，桶子會撞進門柱或冰箱的側面 9 公分以上', () => {
      for (const k of [1, 0]) expect(walked([before(k), [ROOM.mid + 0.1, 0.44], DOORWAY, AISLE], 1 / 60, RACKWARD, (was, going) => turnEase(was, going, 1 / 60)).held, `第 ${k} 格`).toBeLessThan(-0.09)
    })
    then('從哪一格抱起來都一樣：先在門口那邊轉好身再走，一路離它們 1 公分以上', () => {
      RACK_PLACES.forEach((_, k) => { for (const dt of FRAMES) expect(outWith(k, dt).held, `第 ${k} 格`).toBeGreaterThan(0.01) })
    })
    and('出發的時候已經面向門口', () => { for (const dt of FRAMES) expect(outWith(1, dt).short).toBeLessThan(0.2) })
    and('抱空桶回來，一進門就面向架子直直走過去，也離 1 公分以上', () => {
      RACK_PLACES.forEach((_, k) => { for (const dt of FRAMES) expect(walked([AISLE, DOORWAY, before(k)], dt, RACKWARD, (was) => turnEase(was, RACKWARD, dt)).held, `第 ${k} 格`).toBeGreaterThan(0.01) })
    })
    and('他自己的身體、頭和頭巾的結也不碰到門柱，靠門柱那排抽出來時站開一點', () => {
      RACK_PLACES.forEach((_, k) => { for (const dt of FRAMES) {
        expect(outWith(k, dt).him, `第 ${k} 格`).toBeGreaterThan(0)
        expect(walked([AISLE, DOORWAY, before(k)], dt, RACKWARD, (was) => turnEase(was, RACKWARD, dt)).him, `放回第 ${k} 格`).toBeGreaterThan(0)
      } })
    })
  })
  scenario('放回空桶：放開以後，手收回身側才轉身走開', ({ given, then, and }) => {
    const letGo = RACK_TURN + RACK_S - RACK_STEP
    given('手從架子收回身側要 0.3 秒', () => { expect(RACK_LET).toBeGreaterThanOrEqual(0.3) })
    then('這段時間他站在原地，沒有轉身', () => {
      const stood = rackAt(rackPose(), RACK_STEP, 0.2, R / STAFF).stand
      for (let s = letGo + 0.005; s < letGo + RACK_LET - 0.005; s += 1 / 120) {
        const p = rackAt(rackPose(), rackBackAt(s), 0.2, R / STAFF)
        expect(p.hands).toBeNull(); expect(p.stand).toBeCloseTo(stood, 3); expect(rackBackAt(s)).toBeCloseTo(RACK_STEP, 3); expect(rackLeft(s)).toBe(false)
      }
    })
    and('然後才轉身走回自己的位子', () => { expect(rackLeft(letGo + RACK_LET + 0.01)).toBe(true); expect(rackBackAt(RACK_BACK_S)).toBeCloseTo(0, 9) })
    and('整段放回的動作不跳', () => { for (let s = 0; s < RACK_BACK_S; s += 1 / 120) expect(Math.abs(rackBackAt(s + 1 / 120) - rackBackAt(s))).toBeLessThan(1 / 120 + 1e-5) })
  })
  scenario('指到架子的說明，三種語言都有', ({ then }) => {
    then('備用幾桶、空桶幾個、沒有了要訂水', () => {
      const hint = '備用 1 桶｜空桶 1 個，下次送水時收走｜點一下看耗材'
      expect(tipIn('備用桶裝水', 'ja')).toBe('予備のウォーターボトル')
      expect(tipIn('備用桶裝水', 'en')).toBe('Spare water bottles')
      for (const lang of ['ja', 'en'] as const) for (const s of [hint, '沒有備用桶了：點一下訂水']) expect(tipIn(s, lang)).not.toMatch(/桶|點一下/)
    })
  })
})
