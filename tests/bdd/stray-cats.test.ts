import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CAT_COATS, DOOR_CLEAR, DRY_S, FIRST_CAT, OUT_PACE, PEEK_S, PIVOT_BACK, RAIN_DRY, RAIN_WET, RUN_NEAR, SHAKE_S, SHELTER_NEAR, SHELTER_S,
  STOP_GAP, TURN_S, WALL_OFF, boardUnder, boardWays, catGap, catWay, catWet, catYield, dryWays, underBoard, wayToShelter, hopAt, hopLeap, planCatVisit, planRainVisit, rainCover, shelterMost,
  shelterNext, shelterYaw, stepTop, stopReach, wayFromShelter, wayLen, wayOff, type CatFront, type CatSteps, type CatStreet, type CatVisit,
  type CatWay, type ShelterStage } from '@/game/world/strayCats'
import { PERCH, lidAt, perchSpots } from '@/game/world/catPlay'
import { rainGear } from '@/game/world/weather'

// (item 1192, the owner's, 2026-12-06: 「外面偶爾會有野貓經過」)
/** a seeded random (mulberry32) */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
/** a street as the shop has it (the floor's frame): its front at z 0, the gravel bed 0.83 out, the curb's edge 0.88, the earth on to 1.3; the
 * building (its plinth) from x -6.1 to 0.93, the door's way -0.7 to 0.5, the dumpster at -5.6 to -4.6, the bamboo's pot past the far corner */
const ST: CatStreet = { laneZ: 1.09, curbZ: 0.88, sideX: [-6.3, 1.34], backZ: -1.2, round: 0.2, door: [-0.7, 0.5], bins: [-5.6, -4.6], sniffZ: 0.96 }
const BUILDING = { x: [-6.1, 0.93] as const, front: 0 }
/** every point a way passes through, a few centimetres apart */
function along(pts: { x: number; z: number }[]) {
  const out: { x: number; z: number }[] = []
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.03))
    for (let k = 0; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n })
  }
  return out
}
const visits = (n: number, seed: number): CatVisit[] => { const r = seeded(seed); return Array.from({ length: n }, () => planCatVisit(r, ST)) }
/** (item 1367) the same street with the dumpster's lids over the bins (its front where the cat sniffs it from, less 0.19; its model's lids at
 * the shop's scale: tests/bdd/cat-play) */
const LID = lidAt({ x1: 0.935, zb: -0.535, zf: 0.63, yb: 1.295, yf: 1.245, t: 0.05, beads: [0.2106, -0.1855], beadHz: 0.03, beadH: 0.012, handleX: 0.4695, handleHx: 0.11,
  handleZ: [0.538, 0.562], handleH: 0.046 }, [-5.1, 0.0085, 0.77 - 0.65 * 0.558], 0.558)
const ST_LID: CatStreet = { ...ST, lid: LID }

feature('外面偶爾會有野貓經過（第 1192 項）', () => {
  scenario('偶爾才經過，晚上比白天常來', ({ given, when, then, and }) => {
    given('一個固定的亂數', (w) => { w.r = seeded(1192) })
    when('連著排 30 天的貓', (w) => {
      const at: number[] = []
      let t = FIRST_CAT[0]
      while (t < 30 * 1440) { at.push(t); t += catGap(t % 1440, w.r) }
      w.at = at
    })
    then('平均一天來 4 到 8 隻', (w) => {
      const perDay = w.at.length / 30
      expect(perDay).toBeGreaterThanOrEqual(4)
      expect(perDay).toBeLessThanOrEqual(8)
    })
    and('晚上（18:30～05:00）每小時來的比白天（06:30～17:00）多', (w) => {
      const m = (t: number) => t % 1440
      const night = w.at.filter((t: number) => m(t) >= 18.5 * 60 || m(t) < 5 * 60).length / (10.5 * 30)
      const day = w.at.filter((t: number) => m(t) >= 6.5 * 60 && m(t) < 17 * 60).length / (10.5 * 30)
      expect(night).toBeGreaterThan(day)
    })
  })
  scenario('第一隻不會等太久', ({ then }) => {
    then('遊戲開始後一個遊戲小時內就會來', () => { expect(FIRST_CAT[1]).toBeLessThanOrEqual(60) })
  })
  scenario('不進店裡、不踩碎石，只走店外的泥土路', ({ given, then }) => {
    given('400 隻貓各自的路', (w) => { w.ways = visits(400, 7).map((v) => catWay(v, ST).pts) })
    then('店面那一段都在路緣石外，兩側都在建物外', (w) => {
      for (const way of w.ways) for (const p of along(way)) {
        if (p.x > BUILDING.x[0] - 0.15 && p.x < BUILDING.x[1] + 0.15) expect(p.z).toBeGreaterThanOrEqual(ST.curbZ)
        else expect(p.x < BUILDING.x[0] - 0.15 || p.x > BUILDING.x[1] + 0.15).toBe(true)
      }
    })
  })
  scenario('有時停下來：嗅垃圾桶、坐在門邊看、理毛、張望（第 1367 項：玩葉子、打滾）', ({ given, then, and }) => {
    given('400 隻貓', (w) => { w.vs = visits(400, 11) })
    then('六種都有，一隻最多停兩次', (w) => {
      const kinds = new Set(w.vs.flatMap((v: CatVisit) => v.stops.map((s) => s.kind)))
      expect([...kinds].sort()).toEqual(['groom', 'look', 'play', 'roll', 'sit', 'sniff'])
      for (const v of w.vs) expect(v.stops.length).toBeLessThanOrEqual(2)
      expect(new Set(w.vs.map((v: CatVisit) => v.coat)).size).toBe(CAT_COATS.length)
    })
    and('坐下、理毛、張望都不在門口的路上（不擋客人）；玩葉子、打滾的整段也不在', (w) => {
      for (const v of w.vs) for (const s of v.stops) if (s.kind !== 'sniff') {
        const [below, above] = stopReach(s.kind, v.from)
        expect(s.x + above <= ST.door[0] - DOOR_CLEAR + 1e-9 || s.x - below >= ST.door[1] + DOOR_CLEAR - 1e-9).toBe(true)
      }
    })
    and('玩葉子、打滾的那段離其他停的地方 0.3 以上，在牠走得到的地方（不在轉角外）', (w) => {
      for (const v of w.vs) for (const s of v.stops) if (s.kind === 'play' || s.kind === 'roll') {
        const [below, above] = stopReach(s.kind, v.from)
        for (const o of v.stops) if (o !== s) expect(o.x < s.x - below - STOP_GAP + 1e-9 || o.x > s.x + above + STOP_GAP - 1e-9).toBe(true)
        expect(s.x - below).toBeGreaterThanOrEqual(ST.sideX[0] + ST.round - 1e-9)
        expect(s.x + above).toBeLessThanOrEqual(ST.sideX[1] - ST.round + 1e-9)
      }
    })
    and('嗅的是子母垃圾桶前，坐著看的是門邊', (w) => {
      for (const v of w.vs) for (const s of v.stops) {
        if (s.kind === 'sniff') { expect(s.x).toBeGreaterThan(ST.bins[0]); expect(s.x).toBeLessThan(ST.bins[1]) }
        if (s.kind === 'sit') expect(Math.min(Math.abs(s.x - ST.door[0]), Math.abs(s.x - ST.door[1]))).toBeLessThan(DOOR_CLEAR + 0.2)
      }
    })
  })
  // (item 1367, the owner's, 2026-12-08: 「貓咪走路太呆版有時候會跑、跳或是跳上垃圾桶上」)
  scenario('有時跳上子母垃圾桶蓋上坐一會兒（取代嗅垃圾桶）；沒有蓋子可跳的街就不會（第 1367 項）', ({ given, then, and }) => {
    given('有子母垃圾桶蓋的街，400 隻貓', (w) => { const r = seeded(1367); w.vs = Array.from({ length: 400 }, () => planCatVisit(r, ST_LID)) })
    then('有的跳上去，也還有的只是嗅一嗅', (w) => {
      const n = (k: string) => w.vs.filter((v: CatVisit) => v.stops.some((s) => s.kind === k)).length
      expect(n('perch')).toBeGreaterThan(20)
      expect(n('sniff')).toBeGreaterThan(20)
    })
    and('坐的位置都是蓋子上可以坐的地方，坐 10 到 18 秒', (w) => {
      const spots = perchSpots(LID)
      for (const v of w.vs) for (const s of v.stops) if (s.kind === 'perch') {
        expect(spots.some((x) => Math.abs(x - s.x) < 1e-9)).toBe(true)
        expect(s.secs).toBeGreaterThanOrEqual(10)
        expect(s.secs).toBeLessThanOrEqual(18)
      }
    })
    and('牠的路走到起跳的地方（蓋子前緣外，泥土上）停下，再走回路上', (w) => {
      const v = w.vs.find((q: CatVisit) => q.stops.some((s) => s.kind === 'perch'))!
      const i = v.stops.findIndex((s) => s.kind === 'perch'), way = catWay(v, ST_LID)
      let d = 0, at: { x: number; z: number } | null = null
      for (let k = 1; k < way.pts.length; k++) {
        d += Math.hypot(way.pts[k].x - way.pts[k - 1].x, way.pts[k].z - way.pts[k - 1].z)
        if (Math.abs(d - way.stopAt[i]) < 1e-9) at = way.pts[k]
      }
      expect(at).not.toBeNull()
      expect(at!.x).toBeCloseTo(v.stops[i].x, 9)
      expect(at!.z).toBeCloseTo(LID.front + PERCH.from, 9)
      expect(at!.z).toBeGreaterThan(ST_LID.curbZ)
    })
    and('沒有蓋子的街（舊的、或量不到）照舊只嗅，抽的亂數也一樣', () => {
      const a = seeded(5), b = seeded(5)
      for (let i = 0; i < 50; i++) expect(planCatVisit(a, ST)).toEqual(planCatVisit(b, { ...ST, lid: null }))
      expect(visits(400, 11).some((v) => v.stops.some((s) => s.kind === 'perch'))).toBe(false)
    })
  })
  scenario('往回走的貓不會穿過門口', ({ given, then }) => {
    given('400 隻貓裡往回走的', (w) => { w.back = visits(400, 23).filter((v) => v.to === v.from) })
    then('從垃圾桶那頭來的停在門口前就回頭，從門那頭來的不往垃圾桶那頭過門口', (w) => {
      expect(w.back.length).toBeGreaterThan(20)
      for (const v of w.back) for (const p of catWay(v, ST).pts) {
        if (v.from === 0) expect(p.x).toBeLessThanOrEqual(ST.door[0] - DOOR_CLEAR + 1e-9)
        else expect(p.x).toBeGreaterThanOrEqual(ST.door[1] + DOOR_CLEAR - 1e-9)
      }
    })
  })
  scenario('遇到人會讓：前面有人就等，人靠太近就跑', ({ given, then, and, but }) => {
    given('一隻往門口走的貓', (w) => { w.cat = { x: -1.5, z: 1.09 }; w.dir = { x: 1, z: 0 } })
    then('前面半公尺有客人要過馬路進門：停下來等', (w) => { expect(catYield(w.cat, w.dir, [{ x: -1.05, z: 1.2 }])).toBe('wait') })
    and('客人走到身邊：跑開', (w) => { expect(catYield(w.cat, w.dir, [{ x: -1.5 + RUN_NEAR * 0.8, z: 1.09 }])).toBe('run') })
    but('人在後面或離得遠：照走', (w) => {
      expect(catYield(w.cat, w.dir, [{ x: -2.1, z: 1.09 }])).toBe('go')
      expect(catYield(w.cat, w.dir, [{ x: -1.2, z: 2.0 }])).toBe('go')
      expect(catYield(w.cat, w.dir, [])).toBe('go')
    })
  })
})

// (item 1281, the owner's, 2026-12-07: 「下雨時，貓咪會快速跑到屋內或是掩體處」; item 1615, 2026-12-13: 「貓咪躲雨應該是跑到階梯上，然後它應該
// 是沿著邊邊走。」)
/** the street before the shop as it's laid out (the floor's frame, guestbar/floors' catStreet; measured, tests/e2e/_steps1615m.mjs): the
 * building's front at 3.7155, the door's way 0.42 to 1.657 */
const SHOP: CatStreet = { laneZ: 4.8055, curbZ: 4.5955, sideX: [-4.909, 2.422], backZ: 2.7155, round: 0.2, door: [0.42, 1.657], bins: [-4.509, -3.465],
  sniffZ: 4.6955, front: 3.7155 }
/** the way in's two steps (floors' ShopBase): the upper's tread from its riser's band out to 3.9255, 0.225 over the gravel; the lower's on out
 * to 4.1355 */
const STEPS: CatSteps = { x: [0.422, 1.655], back: 3.729, mid: 3.9255, foot: 4.1355, top: [-0.2283, -0.3407], ground: -0.4535 }
/** what stands before the shop between the bins and the steps (floors' catStreet, measured): the plinth's foot, the recycling cart's end (and
 * 0.12 on), the menu board (an A-frame), the stone lantern's base, the bamboo's pot */
const FRONT: CatFront = { wall: 3.8155, from: -2.198, board: { x: -0.4676, z: 4.172, turn: 0.35, feet: [0.219, 0.216], foot: 0.022 },
  lantern: { x: [0.045, 0.374], z: [3.851, 4.18] }, pot: { x: [1.775, 2.022], z: [3.7655, 4.0585] }, bike: -1.01 }
/** (item 2032) the owner's scooter on its stand before the board, up to a cat's height (its own triangles): its front wheel, and the rest of it to its tail */
const BIKE = [{ x: [-1.93, -1.6], z: [4.099, 4.24] }, { x: [-1.6, -1.01], z: [4.029, 4.309] }] as const
/** (with item 1664) where the customers go up and down the steps: the middle of the sliding door's open way (bar's DOOR_LANE.x in the
 * doorway's frame, in the floor's: guestbar/floors' doorWay), half its open way across (its two leaves' open way 0.56, item 415): slid open on
 * its north side (DOOR_LANE.x 0.149, the steps' right half from the street), on its south side (item 1664's, -0.431, the left half) */
const DOOR_N = 1.3014, DOOR_S = 0.7214, OPEN_HALF = 0.28
/** the street with its dry spots up on the steps, as the shop has it (both ends: the customers up the steps' middle) */
const WET: CatStreet = { ...SHOP, steps: STEPS }
WET.dry = dryWays(WET, STEPS, FRONT)
const NEAR = WET.dry.find((d) => d.face === 1)!, FAR = WET.dry.find((d) => d.face === -1)!
/** the eave over the door (along the front, and its drip line); on the gravel the recycling cart and the stepping stone in the middle of the way
 * in; the gravel's curb at the bed's end past the pot (its inner face); the iron stays between the menu board's legs, either side of its
 * middle across it (0.3 up: a cat under them) */
const EAVE = { x: [0.24, 1.83] as const, drip: 4.367 }
const CART = { x: [-3.385, -2.318] as const, z: [3.831, 4.223] as const }, STONE = { x: [0.879, 1.196] as const, z: [4.233, 4.464] as const }
const BED_END = 2.081, STAYS = 0.137
/** the menu board's four feet (the floor's frame) */
const FEET = ([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([i, k]) => {
  const B = FRONT.board, c = Math.cos(B.turn), s = Math.sin(B.turn), dx = i * B.feet[0], dz = k * B.feet[1]
  return { x: B.x + dx * c + dz * s, z: B.z - dx * s + dz * c }
})
/** a point in the menu board's own frame (x across it, z front to back) */
const onBoard = (p: { x: number; z: number }) => {
  const B = FRONT.board, c = Math.cos(B.turn), s = Math.sin(B.turn), dx = p.x - B.x, dz = p.z - B.z
  return { x: dx * c - dz * s, z: dx * s + dz * c }
}
/** a cat as it's drawn (the floor's units, tests/e2e/_steps1615a.mjs): half its width; low down (under the riser's height) as it walks, its rump
 * behind its root and its forepaws' toes ahead of it, its paws either side of its middle */
const HALF_W = 0.043, LOW = { rump: 0.15, toes: 0.1, paws: 0.03 }
/** sat (shelterYaw), its outline low down in its own frame (x across, + its left; z along, + ahead), facing toward the door's end: its tail
 * laid round at its rump on its right, the street's side (facing back the other way, on its left: the same side) */
const SAT = [[-0.06, -0.2], [-0.088, -0.175], [-0.091, -0.15], [-0.043, -0.075], [-0.035, 0.1], [0.035, 0.1], [0.043, -0.05], [0.038, -0.1],
  [0.012, -0.15], [-0.026, -0.2]] as const
/** where a point of the cat (its own frame) is, the cat at `p` facing `yaw` */
const place = (p: { x: number; z: number }, yaw: number, x: number, z: number) =>
  ({ x: p.x + x * Math.cos(yaw) + z * Math.sin(yaw), z: p.z - x * Math.sin(yaw) + z * Math.cos(yaw) })
/** how far a point is from a box (0 in it) */
const offBox = (p: { x: number; z: number }, b: { x: readonly [number, number]; z: readonly [number, number] }) =>
  Math.hypot(Math.max(b.x[0] - p.x, 0, p.x - b.x[1]), Math.max(b.z[0] - p.z, 0, p.z - b.z[1]))
/** a way's points a couple of centimetres apart, each with its length along it */
function walked(pts: { x: number; z: number }[]) {
  const out: { x: number; z: number; d: number }[] = []
  let d = 0
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(l / 0.02))
    for (let k = 0; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n, d: d + (l * k) / n })
    d += l
  }
  return out
}
/** the point `d` along a way */
function pointAtD(pts: { x: number; z: number }[], d: number) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.z - a.z)
    if (d <= l + 1e-9 || i === pts.length - 1) {
      const k = l > 0 ? Math.min(1, Math.max(0, d / l)) : 0
      return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }
    }
    d -= l
  }
  return pts[0]
}
/** a way's points on the gravel and the earth (not in a leap, not up on the steps) */
const onGround = (w: CatWay) =>
  walked(w.pts).filter((p) => !w.hops.some((h) => p.d > h.at + 1e-6 && p.d < h.to - 1e-6) && stepTop(STEPS, p.x, p.z) === -Infinity)
/** how far a cat's side keeps clear at a point of its way of what stands on the gravel before the shop (the menu board's feet, the stone
 * lantern, the recycling cart, the stepping stone, the bamboo's pot: `things`), and of the plinth's foot along the front (`wall`: not
 * along the side strips, past the building's ends) */
function clearOf(p: { x: number; z: number }) {
  const front = p.x > SHOP.sideX[0] + SHOP.round && p.x < SHOP.sideX[1] - SHOP.round
  const things = Math.min(...FEET.map((f) => Math.hypot(p.x - f.x, p.z - f.z) - (HALF_W + FRONT.board.foot)),
    offBox(p, FRONT.lantern) - HALF_W, offBox(p, CART) - HALF_W, offBox(p, STONE) - HALF_W, offBox(p, FRONT.pot) - HALF_W, ...BIKE.map((b) => offBox(p, b) - HALF_W))
  return { things, wall: front ? p.z - (FRONT.wall + HALF_W) : Infinity }
}
/** clear of what stands on the gravel by 3 cm and more, of the plinth's foot by 1 cm (its face leaning back from there) */
const clears = (p: { x: number; z: number }) => { const c = clearOf(p); return c.things > 0.03 - 1e-9 && c.wall > 0.01 }
/** (item 1615) a cat trotting along a way to the steps as the shop has it (guestbar/strayCat: at RAIN_TROT, 0.62 a second; its heading eased
 * toward its way's at 10 a second, so it comes round a little after its way does), up to where it leaps: at each frame its nose (NOSE
 * ahead of its root), its rump (LOW.rump behind) and its tail's tip (TAIL behind, trailing straight back) */
const NOSE = 0.19, TAIL = 0.27
function trotted(w: CatWay) {
  const pts = w.pts, cum = [0], out: { nose: { x: number; z: number }; rump: { x: number; z: number }; tail: { x: number; z: number } }[] = []
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z))
  const end = w.hops.length ? w.hops[0].at : cum[cum.length - 1], dt = 1 / 60
  let yaw = NaN
  for (let s = 0; s <= end; s += 0.62 * dt) {
    let i = 1
    while (i < pts.length - 1 && cum[i] < s) i++
    const a = pts[i - 1], b = pts[i], k = Math.min(1, Math.max(0, (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1e-9)))
    const p = { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }, to = Math.atan2(b.x - a.x, b.z - a.z)
    if (Number.isNaN(yaw)) yaw = to
    let d = to - yaw
    while (d > Math.PI) d -= 2 * Math.PI
    while (d < -Math.PI) d += 2 * Math.PI
    yaw += d * (1 - Math.exp(-dt * 10))
    out.push({ nose: place(p, yaw, 0, NOSE), rump: place(p, yaw, 0, -LOW.rump), tail: place(p, yaw, 0, -TAIL) })
  }
  return out
}
/** (item 1615) the plinth's face where a cat's nose is (some 0.12 up): this far in from its foot, leaning back (floors' PLINTH_LEAN) */
const FACE_IN = 0.039
/** (item 1615) the menu board's legs where a cat's tail is (0.2 up), leaning in toward its middle from its feet (its own frame: in 1.7 cm
 * across it, 4.4 cm front to back; menuBoard.glb) */
const LEGS = ([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([i, k]) => {
  const B = FRONT.board, c = Math.cos(B.turn), s = Math.sin(B.turn), dx = i * (B.feet[0] - 0.017), dz = k * (B.feet[1] - 0.044)
  return { x: B.x + dx * c + dz * s, z: B.z - dx * s + dz * c }
})
/** a run of shelterNext, a tenth of a second at a time, as the rain says at each moment (wet or not), from arriving: each stage it's at, with
 * when it came to it */
function sitOut(rainAt: (t: number) => boolean, secs: number, most = 60) {
  const seen: { stage: string; at: number }[] = []
  let stage: ShelterStage = 'go', t = 0, dry = 0
  for (let k = 0, now = 0; k <= secs * 10; k++, now = k / 10) {
    const wet = rainAt(now)
    dry = wet ? 0 : dry + 0.1
    const next = shelterNext(stage, { t, there: true, wet, dryFor: dry, most })
    if (next !== stage) { seen.push({ stage: next, at: now }); if (next === 'out' || next === 'leave') return seen; stage = next; t = 0 } else t += 0.1
  }
  return seen
}

feature('下雨時，野貓會快速跑到屋簷下或轉過店角離開（第 1281 項）', () => {
  scenario('雨下到客人撐傘的程度貓才躲；要小很多才算停，不會一下躲一下出來', ({ then, and }) => {
    then('客人開始撐傘的雨量，貓也開始躲', () => {
      for (let id = 0; id < 60; id++) expect(rainGear(id, RAIN_WET - 0.001)).toBeNull()
      expect(Array.from({ length: 60 }, (_, id) => rainGear(id, RAIN_WET)).some((g) => g === 'umbrella')).toBe(true)
      expect(catWet(RAIN_WET - 0.001, false)).toBe(false)
      expect(catWet(RAIN_WET, false)).toBe(true)
    })
    and('躲了以後雨變小一點還是算在下，要小於 RAIN_DRY 才停', () => {
      // (item 1764: between the two, as they are now: RAIN_WET is the customers' umbrellas' RAIN_GEAR, 0.03)
      expect(catWet((RAIN_WET + RAIN_DRY) / 2, true)).toBe(true)
      expect(catWet(RAIN_DRY - 0.001, true)).toBe(false)
      expect(RAIN_DRY).toBeLessThan(RAIN_WET)
    })
  })
  scenario('離屋簷遠的貓，轉過最近的店角離開（回能鑽進去的屋子）', ({ then, and }) => {
    then('靠垃圾桶那頭的貓：往那頭的店角跑，不往門口來', () => {
      const p = { x: -4.6, z: SHOP.laneZ }, c = rainCover(WET, p)
      expect(c.under).toBe(false)
      expect(c.pts[c.pts.length - 1]).toEqual({ x: SHOP.sideX[0], z: SHOP.backZ })
      for (const q of c.pts) expect(q.x).toBeLessThanOrEqual(p.x + 1e-9)
    })
    and('門的另一頭、靠店角的貓：轉過那頭的店角', () => {
      const c = rainCover(WET, { x: 2.3, z: SHOP.laneZ })
      expect(c.under).toBe(false)
      expect(c.pts[c.pts.length - 1]).toEqual({ x: SHOP.sideX[1], z: SHOP.backZ })
    })
    and('還在側邊泥土帶上的貓（兩頭都是，第 1615 項：門那頭的曾經沿著整個店前跑到另一頭）：直接順著側邊往外，不再轉進來淋雨', () => {
      for (const s of [0, 1] as const) for (const z of [3.2, 4.4]) {
        const c = rainCover(WET, { x: SHOP.sideX[s], z })
        expect(c.under).toBe(false)
        expect(c.face).toBe(s === 1 ? 1 : -1)
        expect(c.pts).toEqual([{ x: SHOP.sideX[s], z }, { x: SHOP.sideX[s], z: SHOP.backZ }])
      }
    })
    and('店前沒有可躲的地方時，一律轉過最近的店角', () => {
      for (const x of [-3, -1, 0, 1]) expect(rainCover(SHOP, { x, z: SHOP.laneZ }).under).toBe(false)
    })
  })
  scenario('躲雨的樣子：踏步轉正、甩水、坐著看雨；雨停一陣子才起來張望，慢慢走出來', ({ when, then, and }) => {
    when('牠跑到屋簷下時正下著雨，20 秒後雨停', (w) => { w.seen = sitOut((t) => t < 20, 60) })
    then('先轉正、再甩水、再坐下', (w) => {
      expect(w.seen.slice(0, 3).map((s: { stage: string }) => s.stage)).toEqual(['turn', 'shake', 'sit'])
      expect(w.seen[1].at).toBeCloseTo(TURN_S, 0)
      expect(w.seen[2].at - w.seen[1].at).toBeCloseTo(SHAKE_S, 0)
    })
    and(`雨停後還坐著，過了 ${DRY_S} 秒才起來張望，再過一下才走出來`, (w) => {
      const peek = w.seen.find((s: { stage: string }) => s.stage === 'peek'), out = w.seen.find((s: { stage: string }) => s.stage === 'out')
      expect(peek.at).toBeGreaterThanOrEqual(20 + DRY_S - 0.15)
      expect(out.at - peek.at).toBeCloseTo(PEEK_S, 0)
    })
    and('走出來比平常走路慢', () => { expect(OUT_PACE).toBeLessThan(1) })
    and('張望時又下起雨：坐回去，不出來', () => {
      const seen = sitOut((t) => t < 10 || (t > 15.5 && t < 40), 60)
      expect(seen.map((s) => s.stage)).toEqual(['turn', 'shake', 'sit', 'peek', 'sit', 'peek', 'out'])
    })
  })
  scenario('雨一直下：躲一陣子就小跑離開，不會躲一整晚', ({ then, and }) => {
    then('一直下雨時，坐到 most 秒就離開', () => {
      const seen = sitOut(() => true, 200, 70)
      expect(seen[seen.length - 1].stage).toBe('leave')
      expect(seen[seen.length - 1].at).toBeCloseTo(TURN_S + SHAKE_S + 70, 0)
    })
    and('每隻躲的時間在 SHELTER_S 之間（約一分鐘）', () => {
      const r = seeded(1281)
      for (let i = 0; i < 200; i++) {
        const m = shelterMost(r)
        expect(m).toBeGreaterThanOrEqual(SHELTER_S[0])
        expect(m).toBeLessThanOrEqual(SHELTER_S[1])
      }
    })
  })
  scenario('躲雨時比較不怕人：客人照常從中間進出門口不會把牠趕進雨裡，走到牠跟前才跑', ({ given, then, and, but }) => {
    given('坐在最上面一階兩端躲雨的貓', (w) => {
      w.cats = WET.dry!.map((d) => ({ at: d.sit, dir: { x: Math.sin(shelterYaw(d.face)), z: Math.cos(shelterYaw(d.face)) } }))
      w.mid = (SHOP.door[0] + SHOP.door[1]) / 2
    })
    then('客人沿著進門的路中間從路上走到門口：不跑', (w) => {
      for (const c of w.cats) for (const p of walked([{ x: w.mid, z: SHOP.laneZ }, { x: w.mid, z: STEPS.back }]))
        expect(catYield(c.at, c.dir, [p], SHELTER_NEAR)).not.toBe('run')
    })
    but('同樣的距離，在路上走的貓會跑', (w) => {
      for (const c of w.cats) expect(catYield(c.at, c.dir, [{ x: w.mid, z: c.at.z }])).toBe('run')
    })
    and('有人走到牠跟前：還是跑', (w) => {
      for (const c of w.cats) expect(catYield(c.at, c.dir, [{ x: c.at.x + SHELTER_NEAR * 0.8, z: c.at.z }], SHELTER_NEAR)).toBe('run')
      expect(SHELTER_NEAR).toBeLessThan(RUN_NEAR)
    })
  })
  scenario('下雨時才來的貓：路上不停，從自己那頭的側邊進來，跑到石階上躲；店前沒有可躲的地方就直接走過', ({ given, then, and }) => {
    given('下雨時來的 200 隻貓', (w) => { const r = seeded(77); w.ws = Array.from({ length: 200 }, () => planRainVisit(r, WET)) })
    then('都不停、不討魚，從自己那頭的側邊進來，終點是石階上躲雨的位置', (w) => {
      for (const { v, pts, under, face } of w.ws) {
        expect(v.stops).toEqual([])
        expect(v.beg).toBeFalsy()
        expect(pts[0]).toEqual({ x: SHOP.sideX[v.from], z: SHOP.backZ })
        expect(under).toBe(true)
        expect(pts[pts.length - 1]).toEqual(WET.dry!.find((d) => d.face === face)!.sit)
      }
    })
    and('沒有可躲的地方時照平常的路走過，不停下來', () => {
      const r = seeded(78)
      for (let i = 0; i < 50; i++) {
        const { v, pts, under } = planRainVisit(r, SHOP)
        expect(under).toBe(false)
        expect(v.stops).toEqual([])
        expect(pts[pts.length - 1]).toEqual({ x: SHOP.sideX[v.to], z: SHOP.backZ })
      }
    })
  })
})

feature('貓咪躲雨跑到階梯上，沿著邊邊走（第 1615 項）', () => {
  scenario('下雨時貓會跑到門口最上面一階坐下', ({ given, then, and }) => {
    given('門口一帶路上各處的貓', (w) => { w.from = [-1.6, -0.9, -0.3, 0.3, 0.8, 1.2, 1.6].map((x) => ({ x, z: SHOP.laneZ })) })
    then('都跑到最上面一階的一端坐下', (w) => {
      for (const p of w.from) {
        const c = rainCover(WET, p), end = c.pts[c.pts.length - 1]
        expect(c.under).toBe(true)
        expect(end).toEqual(WET.dry!.find((d) => d.face === c.face)!.sit)
        expect(stepTop(STEPS, end.x, end.z)).toBe(STEPS.top[0])
      }
    })
    and('坐著的整隻貓（連尾巴）都在最上面一階上：離後面的立面 3 公分以上、離階緣 1.5 公分以上、離石階兩端 2 公分以上；在屋簷下，離滴水線 40 公分以上', () => {
      for (const d of WET.dry!) {
        const y = shelterYaw(d.face)
        for (const [x, z] of SAT) {
          const q = place(d.sit, y, d.face * x, z)
          expect(q.z).toBeGreaterThan(STEPS.back + 0.03)
          expect(q.z).toBeLessThan(STEPS.mid - 0.015)
          expect(q.x).toBeGreaterThan(STEPS.x[0] + 0.02)
          expect(q.x).toBeLessThan(STEPS.x[1] - 0.02)
          expect(q.x).toBeGreaterThan(EAVE.x[0])
          expect(q.x).toBeLessThan(EAVE.x[1])
          expect(q.z).toBeLessThan(EAVE.drip - 0.4)
        }
      }
    })
    and('左端靠石燈籠、右端靠竹子的盆，都朝石階中間沿著石階坐、稍微朝外', () => {
      const mid = (SHOP.door[0] + SHOP.door[1]) / 2
      expect(NEAR.sit.x).toBeLessThan(mid)
      expect(FAR.sit.x).toBeGreaterThan(mid)
      for (const f of [1, -1] as const) {
        const y = shelterYaw(f)
        expect(Math.sign(y)).toBe(f)
        expect(Math.abs(y)).toBeGreaterThan(1.3)
        expect(Math.abs(y)).toBeLessThan(Math.PI / 2)
      }
    })
    and('客人從石階正中間進出時（兩端一樣遠），從垃圾桶那頭來的坐左端，從門那頭來的坐右端', () => {
      const r = seeded(1615)
      for (let i = 0; i < 100; i++) {
        const w = planRainVisit(r, WET)
        expect(w.face).toBe(w.v.from === 0 ? 1 : -1)
      }
    })
  })
  scenario('躲雨的貓沿著牆腳走，不穿過看板和石燈籠', ({ given, then, and }) => {
    given('下雨時從兩頭來的貓的路，和門口一帶路上的貓躲雨的路', (w) => {
      const r = seeded(16150)
      w.ways = [...Array.from({ length: 60 }, () => planRainVisit(r, WET)),
        ...[-1.6, -0.9, -0.3, 0, 0.2, 0.3, 0.8, 1.2, 1.6, 1.9].map((x) => rainCover(WET, { x, z: SHOP.laneZ }))]
    })
    then('從垃圾桶那頭來的：過了回收車就斜著彎進牆腳（只往裡、不再往外），貼著牆腳走（離石基腳 6.5 公分，貓的側身離它 2 公分以上），一直到看板前', (w) => {
      const W = NEAR.way, wz = FRONT.wall + WALL_OFF, i = W.findIndex((p) => Math.abs(p.z - wz) < 1e-9)
      const ws = w.ways.filter((c: { v?: CatVisit }) => c.v?.from === 0)
      expect(ws.length).toBeGreaterThan(10)
      expect(W[i + 1].z).toBeCloseTo(wz, 9)
      expect(W[i + 1].x - W[i].x).toBeGreaterThan(0.3)
      expect(W[i + 1].x - (CART.x[1] + 0.5)).toBeGreaterThan(0.5)
      for (const c of ws) {
        const pts = onGround(c).filter((p) => p.x > CART.x[1] && p.x < W[i + 1].x + 1e-6 && p.z < SHOP.curbZ)
        expect(pts.length).toBeGreaterThan(40)
        let z = Infinity
        for (const p of pts) {
          expect(p.z).toBeLessThanOrEqual(z + 1e-9)
          z = p.z
          expect(p.z - FRONT.wall).toBeGreaterThan(HALF_W + 0.02 - 1e-9)
          if (p.x > W[i].x - 1e-9) expect(p.z - FRONT.wall).toBeLessThan(WALL_OFF + 1e-9)
          if (p.x > CART.x[1] + 0.5) expect(p.z - FRONT.wall).toBeLessThan(0.25)
        }
      }
    })
    and('看板後面那隻腳離石基太近，貓過不去：從看板底下、兩片板子中間穿過（在鐵撐條下）', (w) => {
      const back = FEET.reduce((a, b) => (b.z < a.z ? b : a))
      expect(back.z - FRONT.board.foot - (FRONT.wall + 0.017)).toBeLessThan(2 * HALF_W)
      const B = FRONT.board
      let under = 0
      for (const c of w.ways) for (const p of onGround(c)) {
        const o = onBoard(p)
        if (Math.abs(o.x) > B.feet[0] + B.foot) continue
        expect(Math.abs(o.z) + HALF_W < STAYS || Math.abs(o.z) - HALF_W > B.feet[1] + B.foot).toBe(true)
        if (Math.abs(o.z) < STAYS) under++
      }
      expect(under).toBeGreaterThan(100)
    })
    and('一路上離看板的腳、石燈籠、回收車、踏石、竹子的盆 3 公分以上、石基 1 公分以上（貓的側身），石階只用跳的上去', (w) => {
      for (const c of w.ways) {
        for (const p of onGround(c)) expect(clears(p)).toBe(true)
        for (const p of walked(c.pts)) {
          if (c.hops.some((h: { at: number; to: number }) => p.d > h.at + 1e-6 && p.d < h.to - 1e-6)) continue
          const t = stepTop(STEPS, p.x, p.z)
          if (t > -Infinity) expect(t).toBe(STEPS.top[0])
          else if (p.x > STEPS.x[0] - HALF_W && p.x < STEPS.x[1] + HALF_W) expect(p.z).toBeGreaterThan(STEPS.foot + HALF_W + 0.02)
        }
      }
    })
    and('沿著石燈籠的正面走到石階端（離它 12 公分內）；從門那頭來的沿著碎石地盡頭的路緣進來（側身離它 2 公分以上），在竹子的盆前面彎向石階', (w) => {
      const W = NEAR.way, along = walked([W[W.length - 2], W[W.length - 1]]).filter((p) => p.x > FRONT.lantern.x[0] && p.x < FRONT.lantern.x[1])
      expect(along.length).toBeGreaterThan(10)
      for (const p of along) expect(p.z - FRONT.lantern.z[1]).toBeLessThan(0.12)
      for (const c of w.ways) for (const p of onGround(c)) {
        if (p.z > SHOP.curbZ || p.x < SHOP.sideX[0] + SHOP.round || p.x > SHOP.sideX[1] - SHOP.round) continue
        expect(p.x).toBeLessThan(BED_END - HALF_W - 0.02)
      }
      expect(FAR.way[0].x).toBe(FAR.way[1].x)
      expect(FRONT.pot.x[0] - FAR.way[1].x).toBeLessThan(0)
    })
  })
  scenario('小跑轉彎時身體比路慢一點轉過來（第 1615 項：上一版直直衝向牆腳再轉，頭鑽進石基 6 公分；尾巴掃到看板的腳；直直衝到竹子的盆前、石燈籠的角再轉，頭鑽進去）', ({ given, then }) => {
    given('下雨時從兩頭來的貓的路，和門口一帶路上的貓躲雨的路', (w) => {
      const r = seeded(16151)
      w.ways = [...Array.from({ length: 40 }, () => planRainVisit(r, WET)),
        ...[-1.6, -0.9, -0.3, 0.3, 0.8, 1.2, 1.6].map((x) => rainCover(WET, { x, z: SHOP.laneZ }))]
    })
    then('鼻子離石基的斜面 1 公分以上、不碰回收車、石燈籠、竹子的盆；屁股離回收車、看板的腳、石燈籠、竹子的盆、踏石 1 公分以上（貓的側身），尾巴尖離看板的腳 2 公分以上', (w) => {
      const front = (p: { x: number; z: number }) => p.x > SHOP.sideX[0] + SHOP.round && p.x < SHOP.sideX[1] - SHOP.round &&
        (p.x < STEPS.x[0] || p.x > STEPS.x[1])
      let n = 0
      for (const c of w.ways) for (const { nose, rump, tail } of trotted(c)) {
        n++
        if (front(nose)) expect(nose.z - (FRONT.wall - FACE_IN)).toBeGreaterThan(0.01)
        for (const b of [CART, FRONT.lantern, FRONT.pot, ...BIKE]) expect(offBox(nose, b)).toBeGreaterThan(0.01)
        for (const b of [CART, FRONT.lantern, FRONT.pot, STONE, ...BIKE]) expect(offBox(rump, b) - HALF_W).toBeGreaterThan(0.01)
        for (const b of BIKE) expect(offBox(tail, b)).toBeGreaterThan(0.02)
        for (const f of FEET) expect(Math.hypot(rump.x - f.x, rump.z - f.z) - FRONT.board.foot - HALF_W).toBeGreaterThan(0.01)
        for (const f of [...FEET, ...LEGS]) expect(Math.hypot(tail.x - f.x, tail.z - f.z) - FRONT.board.foot).toBeGreaterThan(0.02)
      }
      expect(n).toBeGreaterThan(1000)
    })
  })
  scenario('上兩階：從碎石地一躍跳上最上面一階，在空中轉成沿著石階，落在石階上', ({ given, then, and }) => {
    given('從兩頭去躲雨的貓', (w) => { w.ways = [rainCover(WET, { x: -1.6, z: SHOP.laneZ }), rainCover(WET, { x: 1.6, z: SHOP.laneZ })] })
    then('路上只跳一次：從碎石地跳到最上面一階（兩階一起）', (w) => {
      for (const c of w.ways) {
        expect(c.hops.length).toBe(1)
        const h = c.hops[0], a = pointAtD(c.pts, h.at), b = pointAtD(c.pts, h.to)
        expect(h.y0).toBe(STEPS.ground)
        expect(h.y1).toBe(STEPS.top[0])
        expect(stepTop(STEPS, a.x, a.z)).toBe(-Infinity)
        expect(stepTop(STEPS, b.x, b.z)).toBe(STEPS.top[0])
      }
    })
    and('起跳時對著要跳的方向，前腳離下面一階的立面 2 公分以上；落地後沿著石階走到位置', (w) => {
      for (const c of w.ways) {
        const h = c.hops[0], a = pointAtD(c.pts, h.at), b = pointAtD(c.pts, h.to), end = c.pts[c.pts.length - 1]
        const y = Math.atan2(b.x - a.x, b.z - a.z)
        for (const s of [-1, 1]) expect(place(a, y, s * LOW.paws, LOW.toes).z).toBeGreaterThan(STEPS.foot + 0.02)
        expect(Math.abs(end.z - b.z)).toBeLessThan(0.005)
        expect(Math.abs(end.x - b.x)).toBeGreaterThan(0.02)
      }
    })
    and('整個跳躍的弧線都在石階上方，不穿過階緣', (w) => {
      for (const c of w.ways) {
        const h = c.hops[0], l = hopLeap(h)
        for (let k = 0; k <= 60; k++) {
          const a = hopAt(l, (l.T * k) / 60), p = pointAtD(c.pts, a.s)
          expect(a.y).toBeGreaterThanOrEqual(Math.max(STEPS.ground, stepTop(STEPS, p.x, p.z)) - 1e-3)
        }
      }
    })
  })
  scenario('雨停了再下來離開：前半身以後腳為軸轉向階緣，跳下碎石地，走到路上往前離開', ({ then, and }) => {
    then('先以後腳為軸把前半身轉向外：屁股離後面的立面 1 公分以上，前腳最多超出階緣 1 公分，不在石階上迴轉', () => {
      for (const f of [1, -1] as const) {
        const w = wayFromShelter(WET, f), d = f === 1 ? NEAR : FAR
        expect(w.pts[0]).toEqual(d.sit)
        expect(w.pivots.length).toBe(1)
        const v = w.pivots[0], h = v.hind, y0 = shelterYaw(f)
        expect(Math.hypot(d.sit.x - h.x, d.sit.z - h.z)).toBeCloseTo(PIVOT_BACK, 3)
        const pts = walked(w.pts).filter((q) => q.d <= v.to + 1e-9)
        expect(Math.hypot(pts[pts.length - 1].x - h.x, pts[pts.length - 1].z - h.z)).toBeCloseTo(PIVOT_BACK, 3)
        for (const p of pts) {
          const y = Math.hypot(p.x - h.x, p.z - h.z) < 1e-6 ? y0 : Math.atan2(p.x - h.x, p.z - h.z)
          expect(Math.abs(y - y0)).toBeLessThan(Math.PI / 2)
          for (const s of [-1, 1]) {
            expect(place(p, y, s * HALF_W, -LOW.rump).z).toBeGreaterThan(STEPS.back + 0.01)
            expect(place(p, y, s * LOW.paws, LOW.toes).z).toBeLessThan(STEPS.mid + 0.01)
          }
        }
      }
    })
    and('再從最上面一階一躍跳下碎石地（兩階一起），落地時屁股離下面一階 2 公分以上，弧線不穿過階緣', () => {
      for (const f of [1, -1] as const) {
        const w = wayFromShelter(WET, f)
        expect(w.hops.length).toBe(1)
        const h = w.hops[0], a = pointAtD(w.pts, h.at), b = pointAtD(w.pts, h.to)
        expect(h.y0).toBe(STEPS.top[0])
        expect(h.y1).toBe(STEPS.ground)
        expect(stepTop(STEPS, a.x, a.z)).toBe(STEPS.top[0])
        expect(stepTop(STEPS, b.x, b.z)).toBe(-Infinity)
        expect(b.z - LOW.rump).toBeGreaterThan(STEPS.foot + 0.02)
        const l = hopLeap(h)
        for (let k = 0; k <= 60; k++) {
          const q = hopAt(l, (l.T * k) / 60), p = pointAtD(w.pts, q.s)
          expect(q.y).toBeGreaterThanOrEqual(Math.max(STEPS.ground, stepTop(STEPS, p.x, p.z)) - 1e-3)
        }
      }
    })
    and('跳下來以後走到路上，不碰踏石、石燈籠，往牠朝的那頭轉過店角離開', () => {
      for (const f of [1, -1] as const) {
        const w = wayFromShelter(WET, f)
        for (const p of onGround(w)) expect(clears(p)).toBe(true)
        expect(w.pts[w.pts.length - 1]).toEqual({ x: SHOP.sideX[f === 1 ? 1 : 0], z: SHOP.backZ })
      }
    })
  })
  scenario('要下來時又下起雨：在石階上以後腳為軸轉回去坐好；被放到石階中間的貓沿著石階走到近的那一端，朝走的方向坐，都不在石階上迴轉', ({ then, and }) => {
    then('轉向階緣後又下雨：照原路轉回去，屁股不碰立面', () => {
      for (const f of [1, -1] as const) {
        const out = wayFromShelter(WET, f), p = out.pts[1], h0 = out.pivots[0].hind, back = rainCover(WET, p, Math.atan2(p.x - h0.x, p.z - h0.z))
        const d = f === 1 ? NEAR : FAR
        expect(back.under).toBe(true)
        expect(back.face).toBe(f)
        expect(back.pts[back.pts.length - 1]).toEqual(d.sit)
        expect(back.hops.length).toBe(0)
        expect(back.pivots.length).toBe(1)
        const h = back.pivots[0].hind
        for (const q of walked(back.pts)) {
          const y = Math.atan2(q.x - h.x, q.z - h.z)
          for (const k of [-1, 1]) expect(place(q, y, k * HALF_W, -LOW.rump).z).toBeGreaterThan(STEPS.back + 0.01)
        }
      }
    })
    and('跳下來、往外走時又下雨：從石階前的碎石直接走回那一端起跳的地方，再跳上去坐好（不先繞到路上）', () => {
      for (const f of [1, -1] as const) {
        const out = wayFromShelter(WET, f), down = out.pts[2]
        for (const p of [down, { x: down.x, z: (down.z + SHOP.curbZ) / 2 }]) {
          const c = rainCover(WET, p), d = f === 1 ? NEAR : FAR
          expect(c.under).toBe(true)
          expect(c.face).toBe(f)
          expect(c.pts[c.pts.length - 1]).toEqual(d.sit)
          expect(c.hops.length).toBe(1)
          expect(Math.max(...c.pts.map((q) => q.z))).toBeLessThanOrEqual(p.z + 1e-9)
          expect(wayLen(c.pts)).toBeLessThan(0.9)
          for (const q of onGround(c)) expect(clears(q)).toBe(true)
        }
      }
    })
    and('放在石階中間：走到近的那一端坐下，朝著走的方向（坐好的整隻貓還在石階上），出來時也照那個方向', () => {
      for (const [x, f] of [[0.95, -1], [1.15, 1]] as const) {
        const c = rainCover(WET, { x, z: 3.83 }), end = c.pts[c.pts.length - 1]
        expect(c.under).toBe(true)
        expect(c.face).toBe(f)
        expect(c.hops.length).toBe(0)
        expect(stepTop(STEPS, end.x, end.z)).toBe(STEPS.top[0])
        const y = shelterYaw(c.face)
        for (const [sx, sz] of SAT) {
          const q = place(end, y, c.face * sx, sz)
          expect(q.z).toBeGreaterThan(STEPS.back + 0.03)
          expect(q.z).toBeLessThan(STEPS.mid - 0.015)
          expect(q.x).toBeGreaterThan(STEPS.x[0] + 0.02)
          expect(q.x).toBeLessThan(STEPS.x[1] - 0.02)
        }
        const out = wayFromShelter(WET, c.face, end, y)
        expect(out.pts[out.pts.length - 1]).toEqual({ x: SHOP.sideX[f === 1 ? 1 : 0], z: SHOP.backZ })
        for (const q of onGround(out)) expect(clears(q)).toBe(true)
      }
    })
  })
  scenario('躲雨時有人走到跟前：從石階上也是先轉向外、跳下來再跑；在牆腳的路上就退回或往前到能出去的地方，不穿過看板', ({ then, and }) => {
    then('在石階上：先以後腳為軸轉向外、跳下碎石地，再往遠離那人的那頭跑', () => {
      for (const d of WET.dry!) for (const side of [0, 1] as const) {
        const w = wayOff(WET, d.sit, side, shelterYaw(d.face))
        expect(w.pivots.length).toBe(1)
        expect(w.hops.length).toBe(1)
        expect(w.hops[0].y0).toBe(STEPS.top[0])
        expect(w.pts[w.pts.length - 1]).toEqual({ x: SHOP.sideX[side], z: SHOP.backZ })
      }
    })
    and('在彎進牆腳的弧上、牆腳、看板底下、石燈籠前、竹子的盆前的貓：不跳、不碰任何東西，出到路上再跑', () => {
      const W = NEAR.way, wz = FRONT.wall + WALL_OFF, i = W.findIndex((p) => Math.abs(p.z - wz) < 1e-9)
      for (const p of [W[3], { x: (W[i].x + W[i + 1].x) / 2, z: wz }, W[i + 1], { x: FRONT.board.x, z: FRONT.board.z }, W[W.length - 2],
        FAR.way[4], FAR.way[FAR.way.length - 2]]) {
        for (const side of [0, 1] as const) {
          const w = wayOff(WET, p, side)
          expect(w.hops.length).toBe(0)
          for (const q of onGround(w)) expect(clears(q)).toBe(true)
          expect(w.pts[w.pts.length - 1]).toEqual({ x: SHOP.sideX[side], z: SHOP.backZ })
        }
      }
    })
  })
  scenario('貓躲雨的那一端不在客人進出的走道上：拉門開在哪一邊，就躲另一端（第 1664 項拉門改開南邊）', ({ given, then, and }) => {
    given('拉門往北開（客人走石階右半邊）與往南開（客人走左半邊）的店面', (w) => {
      w.shops = ([[DOOR_N, 1], [DOOR_S, -1]] as const).map(([way, face]) => {
        const st: CatStreet = { ...SHOP, steps: STEPS, doorWay: way }
        st.dry = dryWays(st, STEPS, FRONT)
        return { st, way, face }
      })
    })
    then('只躲離客人走道遠的那一端：往北開躲左端（石燈籠那端，店主圈的那裡），往南開躲右端（竹子的盆那端），都在最上面一階', (w) => {
      for (const { st, face } of w.shops) {
        expect(st.dry!.map((d: { face: number }) => d.face)).toEqual([face])
        expect(st.dry![0].sit).toEqual((face === 1 ? NEAR : FAR).sit)
        expect(stepTop(STEPS, st.dry![0].sit.x, st.dry![0].sit.z)).toBe(STEPS.top[0])
      }
    })
    and('坐的地方離客人走道 SHELTER_NEAR 以上：客人沿著拉門開著的兩邊、中間從路上走上石階到門口，牠都不跑', (w) => {
      for (const { st, way } of w.shops) {
        const d = st.dry![0], dir = { x: Math.sin(shelterYaw(d.face)), z: Math.cos(shelterYaw(d.face)) }
        expect(Math.abs(d.sit.x - way) - OPEN_HALF).toBeGreaterThan(SHELTER_NEAR)
        for (const x of [way - OPEN_HALF, way, way + OPEN_HALF]) for (const p of walked([{ x, z: SHOP.laneZ }, { x, z: STEPS.back }]))
          expect(catYield(d.sit, dir, [p], SHELTER_NEAR)).not.toBe('run')
      }
    })
    and('兩頭來的貓都躲那一端，雨停了從那裡出去；從路上轉進碎石地以後（石階上也是）都離客人走道 SHELTER_NEAR 以上，只在路上橫過客人走的路', (w) => {
      for (const { st, way, face } of w.shops) {
        const clear = (wy: CatWay) => { for (const p of walked(wy.pts)) if (p.z < SHOP.curbZ) expect(Math.abs(p.x - way) - OPEN_HALF).toBeGreaterThan(SHELTER_NEAR) }
        const r = seeded(1664), from = new Set<number>()
        for (let i = 0; i < 60; i++) {
          const v = planRainVisit(r, st)
          expect(v.under).toBe(true)
          expect(v.face).toBe(face)
          expect(v.pts[v.pts.length - 1]).toEqual(st.dry![0].sit)
          clear(v)
          from.add(v.v.from)
        }
        expect([...from].sort()).toEqual([0, 1])
        for (const x of [-1.6, -0.9, -0.3, 0.3, 0.8, 1.2, 1.6]) {
          const c = rainCover(st, { x, z: SHOP.laneZ })
          if (c.under) expect(c.pts[c.pts.length - 1]).toEqual(st.dry![0].sit)
          clear(c)
        }
        clear(wayFromShelter(st, face))
        for (const side of [0, 1] as const) clear(wayOff(st, st.dry![0].sit, side, shelterYaw(face)))
      }
    })
  })
})

// (item 1974, the owner's 「貓咪除了會在階梯以外也會在菜單勘板下避雨」)
const BRD: CatStreet = { ...WET, dry: WET.dry!.filter((d) => d.face === 1), board: boardUnder(FRONT), boards: boardWays(WET, STEPS, FRONT) }
feature('下雨時，貓除了階梯，也會鑽到菜單看板下（第 1974 項）', () => {
  scenario('鑽進看板兩片板子中間趴下，頭在看板的一頭往外看', ({ given, then, and, but }) => {
    given('下雨時從兩頭來的、在門口路上的、在階梯上的貓，要去看板下', (w) => {
      const r = seeded(19740)
      w.ways = [...Array.from({ length: 40 }, () => planRainVisit(r, BRD, true)),
        ...[-1.6, -0.9, -0.3, 0, 0.3, 0.8, 1.2, 1.6].map((x) => rainCover(BRD, { x, z: SHOP.laneZ }, 0, true)).filter((c) => c.under),
        wayToShelter(BRD, BRD.dry![0].sit, true, shelterYaw(1))!]
    })
    then('每一條路都到看板下面，整隻貓在四隻腳中間，不碰到板子', (w) => {
      expect(w.ways.length).toBeGreaterThan(44)
      for (const c of w.ways) {
        const p = c.pts[c.pts.length - 1], yaw = c.yaw as number
        expect(c.board).toBe(true)
        expect(underBoard(BRD, p)).toBe(true)
        for (const s of [-LOW.rump, 0, NOSE - 0.03]) expect(Math.abs(onBoard(place(p, yaw, 0, s)).z) + HALF_W).toBeLessThan(STAYS)
      }
    })
    and('鼻子剛好在看板的邊上（頭看得到），屁股還在裡面', (w) => {
      for (const c of w.ways) {
        const p = c.pts[c.pts.length - 1], yaw = c.yaw as number
        expect(Math.abs(onBoard(place(p, yaw, 0, NOSE)).x)).toBeGreaterThan(0.22)
        expect(Math.abs(onBoard(place(p, yaw, 0, -LOW.rump)).x)).toBeLessThan(FRONT.board.feet[0] - 0.05)
      }
    })
    and('趴著的方向就是走進來的方向，不用在裡面轉身', (w) => {
      for (const c of w.ways) {
        const n = c.pts.length, a = c.pts[n - 2], b = c.pts[n - 1], d = Math.atan2(b.x - a.x, b.z - a.z) - (c.yaw as number)
        expect(Math.abs(Math.atan2(Math.sin(d), Math.cos(d)))).toBeLessThan(0.02)
      }
    })
    but('一路上不碰看板的腳、石燈籠、回收車、踏石、竹子的盆，和停在看板旁的機車（第 2032 項：從車尾和看板中間過）', (w) => {
      let least = Infinity, tails = Infinity
      for (const c of w.ways) {
        for (const p of onGround(c)) least = Math.min(least, clearOf(p).things)
        for (const { nose, rump, tail } of trotted(c.hops.length ? { ...c, pts: c.pts.slice(2), hops: [] } : c)) {
          for (const b of [CART, FRONT.lantern, FRONT.pot, ...BIKE]) expect(offBox(nose, b)).toBeGreaterThan(0.01)
          for (const b of [CART, FRONT.lantern, FRONT.pot, STONE, ...BIKE]) expect(offBox(rump, b) - HALF_W).toBeGreaterThan(0)
          for (const b of BIKE) expect(offBox(tail, b)).toBeGreaterThan(0.02)
          for (const f of FEET) expect(Math.hypot(rump.x - f.x, rump.z - f.z) - FRONT.board.foot - HALF_W).toBeGreaterThan(0)
          for (const f of [...FEET, ...LEGS]) tails = Math.min(tails, Math.hypot(tail.x - f.x, tail.z - f.z) - FRONT.board.foot)
        }
      }
      expect(least).toBeGreaterThan(0.02)
      expect(tails).toBeGreaterThan(0.01)
    })
  })

  scenario('雨停了，或有人走到跟前：從臉朝的那一頭出去，不在看板下掉頭', ({ given, then, and }) => {
    given('趴在看板下、朝兩頭的貓', (w) => { w.lain = BRD.boards!.map((d) => ({ d, out: wayFromShelter(BRD, d.face, d.sit, d.yaw), off: [0, 1].map((s) => wayOff(BRD, d.sit, s as 0 | 1, d.yaw)) })) })
    then('先往臉朝的方向走出來', (w) => {
      for (const { d, out, off } of w.lain) for (const c of [out, ...off]) {
        const a = c.pts[0], b = c.pts[1]
        expect(Math.sign(b.x - a.x)).toBe(d.face)
      }
    })
    and('走到路上再離開，不穿過看板的腳、石燈籠和機車', (w) => {
      for (const { out, off } of w.lain) for (const c of [out, ...off]) {
        for (const p of onGround(c)) expect(clearOf(p).things).toBeGreaterThan(0.02)
        for (const { nose, rump } of trotted(c)) for (const b of BIKE) expect(Math.min(offBox(nose, b), offBox(rump, b) - HALF_W)).toBeGreaterThan(0.02)
        const end = c.pts[c.pts.length - 1]
        expect(Math.min(...SHOP.sideX.map((x) => Math.abs(end.x - x)))).toBeLessThan(1e-6)
      }
    })
  })

  scenario('沒有看板的街（或沒說要去看板下），照舊上階梯', ({ then, and }) => {
    then('沒有看板：上階梯', () => expect(wayToShelter({ ...BRD, boards: null }, { x: -1.6, z: SHOP.laneZ }, true)!.board).toBeUndefined())
    and('沒說要去看板下：上階梯', () => expect(wayToShelter(BRD, { x: -1.6, z: SHOP.laneZ })!.hops).toHaveLength(1))
  })
})
