import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DOOR_TREADS } from '@/game/staff/doorSteps'
import { type Body, DOOR_GROUND, DOOR_STOPS, LEAN_KEPT, SHOES_Y, SHOE_ROW, STEP_Y_RATE, TILL_EDGE, WALK_LEAN, atDoorGround, doorStandY, hungOn, hungStandY, settleTo, shadeAt, soleUp, tillOff } from '@/game/world/doorGround'
import { PAY_AT_X, PAY_STEP, PAY_STEP_Z } from '@/game/world/payStep'
import { ALONG, BENCH2_ALONG, BENCH_EACH, BENCH_PLACE, DOOR_LANE, GRILL_COUNTERS, doorAt, doorOf, genkanY } from '@/shops/grill/bar'

// (item 1431: the customers and the staff over the door's two stone steps, the genkan's edges: up to 0.24 in the stone. The way in's own frame and
// units: x along the front, the till at its -x end; z out to the street; half the world's)
/**
 * Their bottoms as modelled (tests/e2e/_rings1431.mjs outside git), a grown-up's: rings of them round their middle, [how far out, how far up off
 * their feet], straight between one and the next
 */
const RINGS: Record<Body, [number, number][]> = {
  guest: [[0.0659, 0.0082], [0.1729, 0.0716], [0.2025, 0.1325], [0.2157, 0.2453]],
  staff: [[0.0659, 0.0082], [0.1276, 0.0305], [0.1729, 0.0716], [0.2099, 0.1737], [0.2157, 0.2453]],
}
/** the ground as drawn (tests/e2e/_tops1431.mjs outside git): [from x, to x, from z, to z, how high], the highest first */
const F = 99
// (item 1953: the small step before the till over them: tests/bdd/pay-step holds its model to these)
const DRAWN: [number, number, number, number, number][] = [
  ...PAY_STEP.treads.map((t): [number, number, number, number, number] => [PAY_STEP.x0, t.x, PAY_STEP.z0, PAY_STEP.z1, t.top]),
  [-F, F, -0.889, -0.834, 0.006], [-F, -0.712, -0.834, 0.46, 0.006], [-F, F, -F, -0.889, 0.004], [-F, F, 0.386, 0.431, -0.0852], [-0.705, 0.24, -0.83, -0.11, -0.088],
  [-F, F, -0.834, 0.386, -0.0903], [-F, F, 0.431, 0.461, -0.096], [-F, F, 0.461, 0.471, -0.116], [-0.73, 0.505, 0.471, 0.671, -0.2283], [-0.73, 0.505, 0.671, 0.881, -0.3407],
  [-F, 0.585, 1.291, 1.341, -0.4163], [0.535, 0.585, 0.6, 1.341, -0.4163], [-0.265, 0.04, 0.975, 1.205, -0.4415], [-0.22, 0.075, 1.38, 1.605, -0.4415],
  [-F, 0.535, 0.471, 1.291, -0.4535], [-F, F, -F, F, -0.462],
]
/** (item 1953) whether that's within so far of the small step before the till: only those paying go there, up it by its front and down it the same way */
const byStep = (x: number, z: number, far: number) => Math.hypot(Math.max(0, x - PAY_STEP.treads[1].x), Math.max(0, PAY_STEP.z0 - z, z - PAY_STEP.z1)) < far
const drawn = (x: number, z: number) => DRAWN.find((s) => x >= s[0] && x <= s[1] && z >= s[2] && z <= s[3])![4]
/** a body's bottom on a net of points: how far out along x and z, how far up */
const net = (body: Body, size: number) => {
  const pts: [number, number, number][] = [[0, 0, RINGS[body][0][1] * size]], rings = RINGS[body]
  for (let r = 0.012; r < 0.2157; r += r < 0.06 ? 0.018 : 0.0075) {
    const i = Math.max(1, rings.findIndex((q) => q[0] >= r)), a = rings[i - 1], b = rings[i]
    const up = r <= a[0] ? a[1] : a[1] + ((b[1] - a[1]) * (r - a[0])) / (b[0] - a[0])
    for (let k = 0; k < 24; k++) pts.push([r * size * Math.cos((k * Math.PI) / 12), r * size * Math.sin((k * Math.PI) / 12), up * size])
  }
  return pts
}
/** how far their bottom's over the ground where it's nearest to it, stood `y` high at (x, z); less than 0: that far into it. Leant, all of them turned
 * about their feet that way: their front lower, their back higher, what's further up them further over */
const clear = (pts: [number, number, number][], x: number, z: number, y: number, leanX: number, leanZ: number) => {
  const lean = Math.hypot(leanX, leanZ), ux = lean ? leanX / lean : 0, uz = lean ? leanZ / lean : 0, sin = Math.sin(lean), cos = Math.cos(lean)
  let c = Infinity
  for (const [dx, dz, up] of pts) {
    const on = dx * ux + dz * uz, go = on * (cos - 1) + up * sin
    c = Math.min(c, y + up * cos - on * sin - drawn(x + dx + go * ux, z + dz + go * uz))
  }
  return c
}
/** who walks there: whose bottom, how big, how far they lean forward (radians) and how fast they go */
const WHO: [string, Body, number, number, number][] = [
  ['客人', 'guest', 1, WALK_LEAN, 1.32], ['老奶奶', 'guest', 0.93, WALK_LEAN, 0.73], ['小孩', 'guest', 0.78, WALK_LEAN, 1.78],
  ['員工', 'staff', 1, WALK_LEAN, 1.1], ['趕時間的員工', 'staff', 1, 0.15, 1.1], ['累了的員工', 'staff', 1, 0.21, 1.1], ['又累又趕的員工', 'staff', 1, 0.28, 1.1],
]
/** from the room's floor to the street and back, across the width of the way in */
const ways = (f: (z: number, x: number, dir: 1 | -1) => void, xs = [-0.12, DOOR_LANE.x, 0.36]) => {
  for (const dir of [1, -1] as const) for (const x of xs) for (let z = -1.1; z <= 1.8; z += 0.01) f(z, x, dir)
}
const STEP = 0.1125
/** how far in they may be drawn and it's nothing (2 mm: anyone walking on the room's floor leans their front edge that far into it) */
const HAIR = 0.002
/** where one stands, drawn off the till's edge, and how high */
const stood = (x: number, z: number, body: Body, size: number, leanX = 0, leanZ = 0) => {
  const at = Math.max(x, tillOff(z, doorStandY(x, z, body, size, leanX, leanZ), body, size, leanX))
  return { x: at, y: doorStandY(at, z, body, size, leanX, leanZ) }
}
/** the takeaway waiting in the genkan's corner by the till, as they come up to it, and one paying (guestbar/service's TAKEOUT_WAIT, bar's payOf) */
const TILL_PLACES: [string, number, number][] = [['等外帶的人', -0.58, 0.02], ['到收銀台前拿外帶的人', -0.66, 0.02], ['付錢的人', PAY_AT_X, PAY_STEP_Z]]

/**
 * What hangs low on some customers, its underside as modelled (tests/e2e/_hung1431.mjs outside git): whose, what, how big they're drawn, and a grown-up's at points
 * of it: [how far to their left, how far up off their feet], [how far before them, how much further up it is there]
 */
const HANGS: [string, string, number, [number, number][], [number, number][]][] = [
  ['樂團青年的吉他袋', 'guitar', 1, [[-0.135, 0.138], [-0.12, 0.123], [-0.105, 0.108], [-0.09, 0.1], [-0.075, 0.09], [-0.06, 0.081], [-0.045, 0.076], [-0.03, 0.083], [0, 0.078], [0.015, 0.077],
    [0.03, 0.079], [0.045, 0.082], [0.06, 0.086], [0.075, 0.097], [0.09, 0.112], [0.105, 0.144]], [[-0.306, 0], [-0.28, 0], [-0.253, 0], [-0.226, 0], [-0.2, 0]]],
  ['小孩的書包', 'randoseru', 0.78, [[-0.105, 0.16], [-0.05, 0.16], [0, 0.16], [0.05, 0.16], [0.105, 0.16]], [[-0.369, 0.04], [-0.34, 0.033], [-0.32, 0.016], [-0.28, 0.008], [-0.24, 0], [-0.22, 0.016]]],
  ['大學生的背包', 'backpack', 1, [[-0.13, 0.2], [-0.08, 0.165], [0, 0.165], [0.08, 0.165], [0.13, 0.2]], [[-0.32, 0.05], [-0.3, 0.03], [-0.28, 0.01], [-0.26, 0], [-0.24, 0.01], [-0.22, 0.03]]],
]
/** how far what hangs on one is over the ground where it's nearest to it, stood `y` high at (x, z), facing (fx, fz), leant (leanX, leanZ); less than 0: in it.
 * Stood, their weight on either foot or on both (FolkFigure's WEIGHT_SWAY: 0.035 over to that side); walking, rolled twice as far at each step, but up with it */
const hangClear = ([, , size, across, along]: (typeof HANGS)[number], x: number, z: number, y: number, fx: number, fz: number, leanX: number, leanZ: number, walks = false) => {
  const lean = Math.hypot(leanX, leanZ), ux = lean ? leanX / lean : 0, uz = lean ? leanZ / lean : 0, sin = Math.sin(lean), cos = Math.cos(lean)
  let c = Infinity
  for (const foot of [-1, 0, 1]) {
    const roll = foot * (walks ? 0.07 : 0.035), bob = walks ? Math.abs(foot) * 0.035 * 0.8227 : 0
    for (const [px, up0] of across) for (const [pz, more] of along) {
      const side = px - (up0 + more) * roll, up = size * (up0 + more + px * roll + bob), dx = size * (side * fz + pz * fx), dz = size * (pz * fz - side * fx)
      const on = dx * ux + dz * uz, go = on * (cos - 1) + up * sin
      c = Math.min(c, y + up * cos - on * sin - drawn(x + dx + go * ux, z + dz + go * uz))
    }
  }
  return c
}

/** where one for the bench goes to up out of the genkan, a step out before their place on it (GuestBar3D's BENCH_BEFORE, 0.42 out) */
const beforeBench = (k: number) => {
  const { x, z, yaw, pitch } = BENCH_PLACE, on = ((k % BENCH_EACH) - (BENCH_EACH - 1) / 2) * pitch + (k < BENCH_EACH ? 0 : BENCH2_ALONG)
  const d = doorOf(GRILL_COUNTERS), a = ALONG.clone().normalize()
  const rx = x + Math.cos(yaw) * on + Math.sin(yaw) * 0.42 - d.x, rz = z - Math.sin(yaw) * on + Math.cos(yaw) * 0.42 - d.z
  return { x: rx * a.z - rz * a.x, z: rx * a.x + rz * a.z }
}
type At = { x: number; z: number }
/** how near one walking straight from `p` to `q` comes to someone at `o` */
const passes = (p: At, q: At, o: At) => {
  const vx = q.x - p.x, vz = q.z - p.z, t = Math.min(1, Math.max(0, ((o.x - p.x) * vx + (o.z - p.z) * vz) / (vx * vx + vz * vz)))
  return Math.hypot(p.x + vx * t - o.x, p.z + vz * t - o.z)
}
/** where the pair of one at each place on the benches stands, and they with it */
const PAIRS = SHOE_ROW.map(([aside, on]) => ({ x: -0.085 - aside, z: -0.834 + DOOR_STOPS.shoes - 0.04 + on }))

feature('客人與員工走門口的石階、上下玄關，身體都不吃進石頭（第 1431 項）', () => {
  scenario('圓底底下的每一點都不在石頭裡，也不浮在半空', ({ then, and }) => {
    then('從店裡的地板到街上，出去（後面擦過上一級的邊）與進來（前面迎著下一級），整個底都在地面以上', () => {
      for (const [who, body, size, lean] of WHO) {
        const pts = net(body, size)
        ways((z, x, dir) => expect(clear(pts, x, z, doorStandY(x, z, body, size, 0, dir * lean), 0, dir * lean), `${who} ${dir > 0 ? '出去' : '進來'} x ${x} z ${z.toFixed(2)}`)
          .toBeGreaterThanOrEqual(-HAIR))
      }
    })
    and('跨下去、跳上來的那一下，底離地面也不到四分之一級石階（累了、趕時間而彎著腰的員工不到一半）', () => {
      for (const [who, body, size, lean] of WHO) {
        const pts = net(body, size)
        ways((z, x, dir) => expect(clear(pts, x, z, doorStandY(x, z, body, size, 0, dir * lean), 0, dir * lean), `${who} ${dir > 0 ? '出去' : '進來'} x ${x} z ${z.toFixed(2)}`)
          .toBeLessThanOrEqual(lean > WALK_LEAN ? STEP / 2 : STEP / 4))
      }
    })
    and('剛起步還沒傾過去、剛停下正要站直，也都不在石頭裡', () => {
      for (const [who, body, size] of WHO.slice(0, 4)) {
        const pts = net(body, size)
        for (const was of [0, 0.02, 0.05, WALK_LEAN]) ways((z, x, dir) => {
          // (the height goes by how they were leant the frame before, a walk's at least for their front; they're drawn an eighth straighter by now)
          const y = doorStandY(x, z, body, size, 0, dir * WALK_LEAN, (LEAN_KEPT * was) / WALK_LEAN), is = was * 0.875
          expect(clear(pts, x, z, y, 0, dir * is), `${who} 前一格前傾 ${was} ${dir > 0 ? '出去' : '進來'} x ${x} z ${z.toFixed(2)}`).toBeGreaterThanOrEqual(-HAIR)
        })
      }
    })
  })

  scenario('背上掛得低的東西（吉他袋最低），下石階時也不吃進上一級', ({ then, and }) => {
    // (as far over as the whole of it's still before the door, not its wall)
    const WITHIN = [-0.12, DOOR_LANE.x, 0.24]
    /** how high one with it stands, leant at the most so far and at the least so far */
    const high = ([, thing, size]: (typeof HANGS)[number], x: number, z: number, fx: number, fz: number, lx: number, lz: number, sx = LEAN_KEPT * lx, sz = LEAN_KEPT * lz) => {
      const h = hungOn([thing])!
      return Math.max(doorStandY(x, z, 'guest', size, lx, lz), hungStandY(x, z, h, size, fx, fz, lx, lz), hungStandY(x, z, h, size, fx, fz, sx, sz))
    }
    then('從店裡的地板到街上，出去與進來，底下的每一點都在地面以上；剛停下正要站直也一樣', () => {
      for (const h of HANGS) ways((z, x, dir) => {
        const at = `${h[0]} ${dir > 0 ? '出去' : '進來'} x ${x} z ${z.toFixed(2)}`
        expect(hangClear(h, x, z, high(h, x, z, 0, dir, 0, dir * WALK_LEAN), 0, dir, 0, dir * WALK_LEAN, true), at).toBeGreaterThanOrEqual(-HAIR)
        for (const was of [0, 0.03, 0.06]) expect(hangClear(h, x, z, high(h, x, z, 0, dir, 0, dir * WALK_LEAN, 0, dir * LEAN_KEPT * was), 0, dir, 0, dir * was * 0.875), `${at}，前一格前傾 ${was}`)
          .toBeGreaterThanOrEqual(-HAIR)
      }, WITHIN)
    })
    and('在玄關裡往哪邊轉身、站著換腳、脫鞋時彎下去，也碰不到木框、門檻與門軌', () => {
      // (bent over their shoes, all of them tipped toward the bar's +z whichever way they face: seats' g.rotation.x, 0.16 to 0.28)
      const a = ALONG.clone().normalize()
      for (const h of HANGS) for (let k = 0; k < 24; k++) for (const [lean, tip] of [[0, 0], [WALK_LEAN, 0], [0, 0.16], [0, 0.28]]) {
        const fx = Math.sin((k * Math.PI) / 12), fz = Math.cos((k * Math.PI) / 12), lx = lean * fx - tip * a.x, lz = lean * fz + tip * a.z
        for (let x = -0.3; x <= 0.2; x += 0.1) for (let z = -0.7; z <= 0.3; z += 0.02) {
          if (byStep(x, z, 0.36)) continue
          const y = high(h, x, z, fx, fz, lx, lz, LEAN_KEPT * lean * fx - tip * a.x, LEAN_KEPT * lean * fz + tip * a.z)
          expect(hangClear(h, x, z, y, fx, fz, lx, lz, lean > 0), `${h[0]} 轉 ${k * 15} 度、前傾 ${lean}、彎 ${tip} x ${x.toFixed(1)} z ${z.toFixed(2)}`).toBeGreaterThanOrEqual(-HAIR)
        }
      }
    })
    and('只在它還掛在上一級上面時多高一點：最多 0.07（一級石階 0.11）；進來時它在身後較低的那邊，跟沒背一樣', () => {
      for (const h of HANGS) ways((z, x, dir) => {
        const more = high(h, x, z, 0, dir, 0, dir * WALK_LEAN) - doorStandY(x, z, 'guest', h[2], 0, dir * WALK_LEAN)
        expect(more, `${h[0]} ${dir > 0 ? '出去' : '進來'} x ${x} z ${z.toFixed(2)}`).toBeLessThanOrEqual(dir > 0 ? 0.07 : 1e-9)
      }, WITHIN)
    })
    and('沒有這些東西的人，什麼都沒有掛著', () => expect(hungOn(['glasses', 'towel', 'obibow', 'ecobag', 'kachibag'])).toBeNull())
  })

  scenario('累了的員工在門口轉身道別，彎得再深也站得住', ({ then, and }) => {
    /** every way they may be turned, leant so far */
    const turned = (lean: number, f: (lx: number, lz: number) => void) => { for (let k = 0; k < 16; k++) f(lean * Math.cos((k * Math.PI) / 8), lean * Math.sin((k * Math.PI) / 8)) }
    const LEANS = [0.3, 0.4, 0.5, 0.57, 0.65, 0.8]
    then('從店裡到街上，彎到 0.8 以內，哪裡都算得出高度，也不比腳下的地面低', () => {
      for (const body of ['guest', 'staff'] as const) for (const lean of LEANS) turned(lean, (lx, lz) => {
        for (let x = -0.7; x < 0.5; x += 0.1) for (let z = -1.1; z < 1.8; z += 0.02) {
          const y = doorStandY(x, z, body, 1, lx, lz), at = `${body} 前傾 ${lean} x ${x.toFixed(2)} z ${z.toFixed(2)}`
          expect(Number.isFinite(y), at).toBe(true)
          expect(y, at).toBeGreaterThanOrEqual(drawn(x, z) - 0.008)
          expect(Number.isNaN(tillOff(z, y, body, 1, lx)), at).toBe(false)
        }
      })
    })
    and('道別的地方（拉門裡面），整個底都在玄關的石頭與門軌以上，也沒有浮起來', () => {
      for (const lean of [0.1, 0.2, ...LEANS]) turned(lean, (lx, lz) => {
        const c = clear(net('staff', 1), DOOR_LANE.x, 0.3, doorStandY(DOOR_LANE.x, 0.3, 'staff', 1, lx, lz), lx, lz)
        expect(c, `前傾 ${lean}`).toBeGreaterThanOrEqual(-HAIR)
        expect(c, `前傾 ${lean}`).toBeLessThan(0.03)
      })
    })
  })

  scenario('每一級都踩得到，中間走到邊上時還在上一級', ({ then, and }) => {
    const treads = [-0.228, -0.341]
    then('進來和出去，兩級石階上都有一段（至少 0.05）是平平地站在那一級上', () => {
      for (const [who, body, size, lean] of WHO.slice(0, 5)) for (const dir of [1, -1]) for (const top of treads) {
        let long = 0
        for (let z = 0.3; z < 1.2; z += 0.002) if (Math.abs(doorStandY(DOOR_LANE.x, z, body, size, 0, dir * lean) - top) < 0.012) long += 0.002
        expect(long, `${who} ${dir > 0 ? '出去' : '進來'} 頂面 ${top}`).toBeGreaterThan(0.05)
      }
    })
    and('中間走到每一級的邊上時，至少還跟那一級一樣高', () => {
      for (const [who, body, size, lean] of WHO) for (const dir of [1, -1]) for (const [edge, top] of [[-0.834, 0], [0.671, -0.228], [0.881, -0.341]]) {
        expect(doorStandY(DOOR_LANE.x, edge, body, size, 0, dir * lean), `${who} 邊 ${edge}`).toBeGreaterThanOrEqual(top - 1e-9)
      }
    })
    and('離邊夠遠的地方就站在地面上：店裡的地板、玄關、碎石、街上', () => {
      for (const [z, top] of [[-1.15, 0], [-0.4, -0.086], [0.15, -0.0925], [1.12, -0.45], [2, -0.462]]) {
        for (const [who, body, size] of WHO) expect(doorStandY(DOOR_LANE.x, z, body, size, 0, 0), `${who} z ${z}`).toBeCloseTo(top, 9)
      }
    })
  })

  scenario('上去馬上上去，下來慢慢下來：再慢的一格也不會陷進石頭，也不會一次掉兩級', ({ given, then, and }) => {
    given('一般與兩倍速，順的（每秒 60 格）、慢的（每秒 20 格）和最慢的一格（0.1 秒）', (w) => { w.frames = [1 / 60, 1 / 20, 0.1].flatMap((dt) => [dt, dt * 2]) })
    /** they walk the way at their own speed, shown frame by frame as GuestBar3D does */
    const walk = (who: (typeof WHO)[number], dir: 1 | -1, dt: number, f: (z: number, y: number, was: number, to: number) => void) => {
      const [, body, size, lean, speed] = who, from = dir > 0 ? -1.1 : 1.8
      let y = doorStandY(DOOR_LANE.x, from, body, size, 0, dir * lean)
      for (let z = from; Math.abs(z - from) < 2.9; z += dir * speed * dt) {
        const to = doorStandY(DOOR_LANE.x, z, body, size, 0, dir * lean), was = y
        y = settleTo(was, to, dt)
        f(z, y, was, to)
      }
    }
    then('每一格都不比該站的高度低', (w) => {
      for (const dt of w.frames) for (const who of WHO) for (const dir of [1, -1] as const) walk(who, dir, dt, (z, y, _, to) => expect(y, `${who[0]} z ${z}`).toBeGreaterThanOrEqual(to))
    })
    and('往下的每一格都不超過那一格該下的量，最慢的一格也不到兩級加一點', (w) => {
      for (const dt of w.frames) for (const who of WHO) walk(who, 1, dt, (z, y, was) => {
        expect(was - y, `${who[0]} z ${z}`).toBeLessThanOrEqual(STEP_Y_RATE * dt + 1e-9)
        if (dt <= 0.1) expect(was - y, `${who[0]} z ${z}`).toBeLessThan(STEP * 1.1)
      })
    })
    and('順的時候，因為慢慢下來而多留在半空的不到四分之一級', () => {
      for (const who of WHO) walk(who, 1, 1 / 60, (z, y, _, to) => expect(y - to, `${who[0]} z ${z.toFixed(3)}`).toBeLessThan(who[4] > 1.4 ? STEP / 2 : STEP / 4))
    })
  })

  scenario('玄關靠收銀台那一側是店裡地板的邊：站在旁邊的人離開它一點，身體不嵌進去', ({ then, and }) => {
    then('等外帶的、拿外帶的、付錢的，站著、看手機、鞠躬，整個底都在石頭與地毯以上，也不在那道邊裡', () => {
      for (const [who, x, z] of TILL_PLACES) for (const size of [1, 0.93, 0.78]) for (const lean of [0, 0.06, 0.16, 0.24]) for (const a of [0, 0.5, -0.5]) {
        const lx = -lean * Math.cos(a), lz = lean * Math.sin(a), s = stood(x, z, 'guest', size, lx, lz)
        expect(clear(net('guest', size), s.x, z, s.y, lx, lz), `${who} ${size} 前傾 ${lean} 轉 ${a}`).toBeGreaterThanOrEqual(-HAIR)
      }
    })
    and('只挪一點點：站著的大人不到 0.14，鞠躬鞠到最低不到 0.19，本來就離得夠遠的人不挪', () => {
      for (const [who, x, z] of TILL_PLACES) {
        expect(stood(x, z, 'guest', 1).x - x, who).toBeLessThan(0.14)
        expect(stood(x, z, 'guest', 1, -0.24).x - x, who).toBeLessThan(0.19)
      }
      for (const z of [-0.6, -0.2, 0.3]) expect(stood(-0.4, z, 'guest', 1, -0.24).x, `z ${z}`).toBe(-0.4)
    })
    and('上到店裡地板的人不挪，從玄關走上去的路上也不會忽然跳開', () => {
      expect(tillOff(-0.86, 0.002, 'staff', 1, 0)).toBe(-Infinity)
      // (the staff's way in: up out of the genkan by the till's corner)
      let was: number | undefined
      for (let t = 0; t <= 1; t += 0.01) {
        const x = -0.44 - 0.2 * t, z = -0.6 - 0.28 * t, s = stood(x, z, 'staff', 1, -0.05, -0.06)
        if (was !== undefined) expect(Math.abs(s.x - was), `z ${z.toFixed(3)}`).toBeLessThan(0.012)
        was = s.x
      }
    })
  })

  scenario('停下來的地方，整個底都在同一級上，前後都不碰石頭', ({ then, and }) => {
    const flat = (name: string, x: number, z: number, top: number, leans: [number, number][]) => {
      for (const size of [1, 0.93, 0.78]) for (const [lx, lz] of leans) {
        const s = stood(x, z, 'guest', size, lx, lz)
        expect(Math.abs(s.y - top), `${name} ${size}`).toBeLessThan(0.012)
        expect(clear(net('guest', size), s.x, z, s.y, lx, lz), `${name} ${size} 前傾 ${lx} ${lz}`).toBeGreaterThanOrEqual(-HAIR)
      }
    }
    then('進門前停在下面那級石階上等門拉開，前面碰不到上面那級', () => { flat('門口', DOOR_LANE.x, DOOR_LANE.wait + DOOR_STOPS.back, -0.341, [[0, 0], [0, -WALK_LEAN]]) })
    and('門外旁邊等外帶的第二位站在街上的土上，碰不到碎石的石邊', () => {
      flat('門外', DOOR_LANE.x + DOOR_STOPS.aside, DOOR_STOPS.street, -0.462, [[0, 0], [-0.04, -0.05], [-0.06, 0], [0, -0.06]])
    })
    and('候位的人在玄關的地毯上脫鞋，前面碰不到店裡地板的邊', () => {
      PAIRS.forEach((p, k) => flat(`第 ${k + 1} 雙`, p.x, p.z, -0.086, [[0, 0], [-0.13, -0.1], [-0.16, 0], [0, -0.16]]))
    })
    and('脫了鞋走去長凳，不從付錢的人身上穿過去：最靠近的一雙留給第六位，長凳坐滿才用得到', () => {
      const pay = { x: stood(PAY_AT_X, PAY_STEP_Z, 'guest', 1).x, z: PAY_STEP_Z }
      PAIRS.forEach((p, k) => expect(passes(p, beforeBench(k), pay), `第 ${k + 1} 位`).toBeGreaterThan(k < 5 ? 0.21 : 0.17))
    })
    and('六雙鞋（寬 0.16、長 0.17）整雙放在地毯上或整雙放在石地上，彼此不疊在一起，也不碰到結帳的踏台', () => {
      for (const p of PAIRS) for (const [dx, dz] of [[-0.08, -0.085], [0.08, -0.085], [-0.08, 0.085], [0.08, 0.085]]) {
        expect(Math.max(SHOES_Y, genkanY(GRILL_COUNTERS, doorAt(GRILL_COUNTERS, p.x + dx, p.z + dz))) - drawn(p.x + dx, p.z + dz), `${p.x} ${p.z}`).toBeCloseTo(0.002, 3)
        expect(drawn(p.x + dx, p.z + dz), `${p.x} ${p.z} 整雙在同一種地上`).toBe(drawn(p.x, p.z))
        expect(drawn(p.x + dx, p.z + dz), `${p.x} ${p.z} 在玄關的地上`).toBeLessThan(-0.08)
      }
      SHOE_ROW.forEach(([a, b], i) => SHOE_ROW.slice(i + 1).forEach(([c, d], j) => expect(Math.abs(a - c) >= 0.165 || Math.abs(b - d) >= 0.175, `第 ${i + 1} 與第 ${i + j + 2} 雙`).toBe(true)))
    })
  })

  scenario('腳下的影子鋪在正下方那一級上，不懸空、也不埋進石頭', ({ then, and }) => {
    /** how far a soft shadow lies over where it's put (scene/effects/BlobShadow) */
    const OVER = 0.008
    then('從店裡到街上，影子都在畫出來的地面以上，離地不到 0.03', () => {
      for (const x of [-0.12, DOOR_LANE.x, 0.36]) for (let z = -1.1; z < 2; z += 0.004) {
        // (but over two edges narrower than the shadow: the band of stone under the sill, a centimetre, theirs on the upper step already; the bed's curb,
        // a quarter of it, theirs as high as the stepping stones either side, as the owner's)
        if ((z > 0.46 && z < 0.472) || (z > 1.285 && z < 1.345)) continue
        const over = shadeAt(x, z) + OVER - drawn(x, z)
        expect(over, `x ${x} z ${z.toFixed(3)}`).toBeGreaterThan(0)
        expect(over, `x ${x} z ${z.toFixed(3)}`).toBeLessThan(0.03)
      }
    })
    and('跨下一級的時候，影子已經在下面那一級，人還擱在上面那一級', () => {
      const z = 0.7, y = doorStandY(DOOR_LANE.x, z, 'guest', 1, 0, WALK_LEAN)
      expect(shadeAt(DOOR_LANE.x, z)).toBeCloseTo(-0.341, 9)
      expect(y).toBeGreaterThan(-0.25)
    })
  })

  scenario('跟老闆走的、原本算高度的是同一組石階：石階改了，這裡也要跟著改', ({ then, and }) => {
    then('每一級的中間，高度跟原本的算法一樣（差不到 0.015）', () => {
      const at = (z: number) => genkanY(GRILL_COUNTERS, doorAt(GRILL_COUNTERS, DOOR_LANE.x, z))
      for (const z of [-1, -0.5, 0.2, 0.56, 0.76, 1.1, 1.5, 2.15]) expect(Math.abs(doorStandY(DOOR_LANE.x, z, 'guest', 0.2, 0, 0) - at(z)), `z ${z}`).toBeLessThan(0.015)
    })
    and('兩級石階的邊跟老闆走的在同一個地方（差不到 0.02），一樣高', () => {
      for (const top of [-0.228, -0.341]) {
        const his = DOOR_TREADS.find((t) => Math.abs(t.top - top) < 0.005)!, mine = DOOR_GROUND.find((s) => s.top === top)!
        expect(Math.abs(his.to - mine.z1), `頂面 ${top}`).toBeLessThan(0.02)
      }
    })
    and('出了這一塊（店裡、街上），高度跟原本的接得起來', () => {
      for (const [x, z] of [[0.1, -1.15], [-0.6, -1.15], [0.149, 2.6], [1.1, 0.8], [1.1, 1.6], [-1.1, 1.8]]) {
        expect(Math.abs(doorStandY(x, z, 'guest', 1, 0, 0) - genkanY(GRILL_COUNTERS, doorAt(GRILL_COUNTERS, x, z))), `x ${x} z ${z}`).toBeLessThan(0.003)
      }
      for (const body of ['guest', 'staff'] as const) {
        expect(atDoorGround(0.1, -1.2, body)).toBe(false)
        expect(atDoorGround(0.1, 0, body)).toBe(true)
      }
    })
    and('員工沿著玄關的木框走到收銀台旁再走回來，一路都在木框與地板上，不會往下頓一下，累了、趕時間也一樣', () => {
      const pts = net('staff', 1)
      for (const lean of [0, WALK_LEAN, 0.15, 0.21, 0.28]) for (const dir of [1, -1]) for (const z of [-1.1, -1, -0.92, -0.88, -0.858, -0.84]) {
        for (let x = -1.04; x < 0.3; x += 0.005) {
          // (item 1953: the small step before the till's there now, against the counter: none of them goes by within a body of it (tests/bdd/pay-step))
          if (byStep(x, z, 0.24)) continue
          const y = atDoorGround(x, z, 'staff') ? doorStandY(x, z, 'staff', 1, dir * lean, 0) : genkanY(GRILL_COUNTERS, doorAt(GRILL_COUNTERS, x, z)), at = `x ${x.toFixed(3)} z ${z} 傾 ${dir * lean}`
          expect(clear(pts, x, z, y, dir * lean, 0), at).toBeGreaterThan(-HAIR)
          expect(y, at).toBeLessThan(0.02)
        }
      }
    })
    and('收銀台那一側的地板上只有員工會站，客人讓路讓到邊上也還是在玄關裡', () => {
      expect(atDoorGround(TILL_EDGE.x - 0.01, 0, 'staff')).toBe(false)
      expect(atDoorGround(TILL_EDGE.x - 0.01, 0, 'guest')).toBe(true)
      expect(stood(TILL_EDGE.x - 0.01, 0, 'guest', 1).y).toBeLessThan(-0.08)
    })
  })

  scenario('每個人的底', ({ then, and }) => {
    then('都比量到的外形低一點點，離中間越遠越高', () => {
      for (const body of ['guest', 'staff'] as const) for (const size of [1, 0.93, 0.78]) {
        for (const [r, up] of RINGS[body]) expect(up * size - soleUp(body, size, r * size, 0), `${body} ${size} ${r}`).toBeGreaterThan(0.002 * size)
        for (let d = 0; d < 0.4; d += 0.005) expect(soleUp(body, size, 0, d + 0.005)).toBeGreaterThanOrEqual(soleUp(body, size, 0, d))
      }
    })
    and('往前傾的時候，前面比較低、後面比較高，側面不變', () => {
      for (const body of ['guest', 'staff'] as const) for (const d of [0.05, 0.1, 0.16, 0.2]) {
        expect(soleUp(body, 1, 0, d, 0, 0.2)).toBeLessThan(soleUp(body, 1, 0, d))
        expect(soleUp(body, 1, 0, -d, 0, 0.2)).toBeGreaterThan(soleUp(body, 1, 0, d))
        expect(Math.abs(soleUp(body, 1, d, 0, 0, 0.08) - soleUp(body, 1, d, 0)), `${body} ${d}`).toBeLessThan(0.002)
      }
    })
    and('地面從高到低排好', () => { DOOR_GROUND.forEach((s, i) => { if (i > 1) expect(s.top).toBeLessThanOrEqual(DOOR_GROUND[i - 1].top) }) })
  })
})
