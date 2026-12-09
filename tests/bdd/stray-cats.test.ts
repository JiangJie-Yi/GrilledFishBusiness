import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CAT_COATS, DOOR_CLEAR, DRY_S, FIRST_CAT, OUT_PACE, PEEK_S, RAIN_DRY, RAIN_WET, RUN_NEAR, SHAKE_S, SHELTER_NEAR, SHELTER_S, STOP_GAP, TURN_S, catGap, catWay,
  catWet, catYield, planCatVisit, planRainVisit, rainCover, shelterMost, shelterNext, shelterYaw, stopReach, wayFromShelter, type CatStreet, type CatVisit,
  type ShelterStage } from '@/game/world/strayCats'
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

// (item 1281, the owner's, 2026-12-07: 「下雨時，貓咪會快速跑到屋內或是掩體處」)
/** the same street, with the eave over the door as the shop has it (measured in the floor's frame, tests/e2e/_rain1281.mjs, here from the
 * door's way and the front): the doorway's two steps out 0.42 from the front across the whole way in, the eave over it from 0.18 short of
 * the way's near side to 0.17 past its far side, its drip line 0.65 out; the stone lantern on the gravel left of the steps, the stepping
 * stone in the middle of the way in; the dry spot before the steps' left end (floors.tsx) */
const WET: CatStreet = { ...ST, shelter: { x: ST.door[0] + 0.15, z: 0.42 + 0.12 } }
const EAVE = { x: [ST.door[0] - 0.178, ST.door[1] + 0.171] as const, drip: 0.651 }, STEPS_FOOT = 0.42
const LANTERN = { x: [ST.door[0] - 0.425, ST.door[0] - 0.096] as const, z: [0.195, 0.524] as const }
const STONE = { x: [ST.door[0] + 0.46, ST.door[0] + 0.78] as const, z: [0.504, 0.744] as const }
/** a cat's half width (the floor's units, as it's drawn: tests/e2e/_rain1281.mjs); sat along the steps turned out a little (strayCats'
 * shelterYaw), how far it reaches either way along them from its middle (its head one way, its rump and its tail laid round the other) and
 * either way across them (tests/e2e/_rain1281fit.mjs: 0.186 and 0.203 along, 0.07 and 0.071 across) */
const HALF_W = 0.06, SAT = { along: 0.205, across: 0.072 }
const inBox = (p: { x: number; z: number }, b: { x: readonly [number, number]; z: readonly [number, number] }, pad: number) =>
  p.x > b.x[0] - pad && p.x < b.x[1] + pad && p.z > b.z[0] - pad && p.z < b.z[1] + pad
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
      expect(catWet(RAIN_WET - 0.02, true)).toBe(true)
      expect(catWet(RAIN_DRY - 0.001, true)).toBe(false)
      expect(RAIN_DRY).toBeLessThan(RAIN_WET)
    })
  })
  scenario('門口一帶的貓躲到屋簷下：石階前的碎石上，不碰石階、石燈籠、踏石', ({ given, then, and }) => {
    given('店前路上、門口兩邊各處的貓', (w) => { w.from = [-2.4, -1.6, -1.0, -0.6, -0.2, 0.3].map((x) => ({ x, z: ST.laneZ })) })
    then('都往屋簷下跑，終點就是躲雨的位置', (w) => {
      for (const p of w.from) {
        const c = rainCover(WET, p)
        expect(c.under).toBe(true)
        expect(c.pts[c.pts.length - 1]).toEqual(WET.shelter)
      }
    })
    and('坐在那裡整隻貓（連尾巴）都在屋簷下：石階前 3 公分以上、滴水線內，不碰石燈籠、踏石', () => {
      const sh = WET.shelter!
      expect(sh.x - SAT.along).toBeGreaterThan(EAVE.x[0])
      expect(sh.z - SAT.across).toBeGreaterThan(STEPS_FOOT + 0.03)
      expect(sh.z + SAT.across).toBeLessThan(EAVE.drip)
      expect(sh.x - SAT.along).toBeGreaterThan(LANTERN.x[1] + 0.03)
      expect(sh.x + SAT.along).toBeLessThan(STONE.x[0] - 0.03)
    })
    and('一路上不碰石燈籠、碎石上的踏石，鼻子不撞石階', (w) => {
      for (const p0 of w.from) {
        for (const p of along(rainCover(WET, p0).pts)) {
          expect(inBox(p, LANTERN, HALF_W)).toBe(false)
          expect(inBox(p, STONE, HALF_W)).toBe(false)
          if (p.x > ST.door[0] - HALF_W && p.x < ST.door[1] + HALF_W) expect(p.z).toBeGreaterThan(STEPS_FOOT + 0.1)
        }
      }
    })
    and('坐的位置離進門的路中間夠遠，進出的客人不會一直把牠嚇跑', () => {
      expect(Math.abs(WET.shelter!.x - (ST.door[0] + ST.door[1]) / 2)).toBeGreaterThan(RUN_NEAR)
    })
  })
  scenario('屋簷太窄，牠沿著石階側坐：朝進來的方向、稍微朝外；出來時照牠朝的方向往前走，不在屋簷下轉身', ({ given, then, and }) => {
    given('從門口兩邊來的貓', (w) => { w.from = [-2.4, -1.6, -1.0, -0.6, -0.2, 0.3].map((x) => ({ x, z: ST.laneZ })) })
    then('最後一段沿著石階走進位置，坐的方向就是那個方向', (w) => {
      for (const p of w.from) {
        const c = rainCover(WET, p), a = c.pts[c.pts.length - 2], b = c.pts[c.pts.length - 1]
        expect(Math.sign(b.x - a.x)).toBe(c.face)
        expect(Math.abs(b.x - a.x)).toBeGreaterThan(Math.abs(b.z - a.z))
      }
      expect(rainCover(WET, { x: -2.4, z: ST.laneZ }).face).toBe(1)
      expect(rainCover(WET, { x: 0.3, z: ST.laneZ }).face).toBe(-1)
    })
    and('坐的時候沿著石階、稍微轉向外面（不是正對著外面，也不是面對石階）', () => {
      for (const f of [1, -1] as const) {
        const y = shelterYaw(f)
        expect(Math.sign(y)).toBe(f)
        expect(Math.abs(y)).toBeGreaterThan(1.0)
        expect(Math.abs(y)).toBeLessThan(Math.PI / 2)
      }
    })
    and('出來的路從位置往牠朝的方向走（第一段跟坐的方向差不到 1 弧度），不碰石燈籠、踏石、石階，轉過那頭的店角', () => {
      for (const f of [1, -1] as const) {
        const pts = wayFromShelter(WET, f), y = shelterYaw(f)
        expect(pts[0]).toEqual(WET.shelter)
        const a = pts[0], b = pts[1], h = Math.atan2(b.x - a.x, b.z - a.z)
        expect(Math.abs(h - y)).toBeLessThan(1)
        for (const p of along(pts)) {
          expect(inBox(p, LANTERN, HALF_W)).toBe(false)
          expect(inBox(p, STONE, HALF_W)).toBe(false)
          if (p.x > ST.door[0] - HALF_W && p.x < ST.door[1] + HALF_W) expect(p.z).toBeGreaterThan(STEPS_FOOT + 0.1)
        }
        expect(pts[pts.length - 1]).toEqual({ x: ST.sideX[f === 1 ? 1 : 0], z: ST.backZ })
      }
    })
  })
  scenario('離屋簷遠的貓，轉過最近的店角離開（回能鑽進去的屋子）', ({ then, and }) => {
    then('靠垃圾桶那頭的貓：往那頭的店角跑，不往門口來', () => {
      const p = { x: -5.7, z: ST.laneZ }, c = rainCover(WET, p)
      expect(c.under).toBe(false)
      expect(c.pts[c.pts.length - 1]).toEqual({ x: ST.sideX[0], z: ST.backZ })
      for (const q of c.pts) expect(q.x).toBeLessThanOrEqual(p.x + 1e-9)
    })
    and('門的另一頭、靠店角的貓：轉過那頭的店角', () => {
      const c = rainCover(WET, { x: 1.0, z: ST.laneZ })
      expect(c.under).toBe(false)
      expect(c.pts[c.pts.length - 1]).toEqual({ x: ST.sideX[1], z: ST.backZ })
    })
    and('還在側邊泥土帶上的貓：直接順著側邊往外，不再轉進來淋雨', () => {
      for (const z of [-0.5, 0.7]) {
        const c = rainCover(WET, { x: ST.sideX[0], z })
        expect(c.under).toBe(false)
        expect(c.pts).toEqual([{ x: ST.sideX[0], z }, { x: ST.sideX[0], z: ST.backZ }])
      }
    })
    and('店前沒有屋簷可躲時，一律轉過最近的店角', () => {
      for (const x of [-3, -1, 0]) expect(rainCover(ST, { x, z: ST.laneZ }).under).toBe(false)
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
  scenario('躲在屋簷下比較不怕人：客人照常從旁邊進出門口不會把牠趕進雨裡，走到牠跟前才跑', ({ given, then, and, but }) => {
    given('一隻坐在屋簷下躲雨的貓', (w) => { w.cat = WET.shelter!; w.dir = { x: 1, z: 0 } })
    then('客人沿著進門的路從牠旁邊走過（最近離牠 0.35）：不跑', (w) => {
      for (const p of along([{ x: w.cat.x + 0.35, z: ST.laneZ }, { x: w.cat.x + 0.35, z: STEPS_FOOT }]))
        expect(catYield(w.cat, w.dir, [p], SHELTER_NEAR)).not.toBe('run')
    })
    but('同樣的距離，在路上走的貓會跑', (w) => { expect(catYield(w.cat, w.dir, [{ x: w.cat.x + 0.35, z: w.cat.z }])).toBe('run') })
    and('有人走到牠跟前：還是跑', (w) => {
      expect(catYield(w.cat, w.dir, [{ x: w.cat.x + SHELTER_NEAR * 0.8, z: w.cat.z }], SHELTER_NEAR)).toBe('run')
      expect(SHELTER_NEAR).toBeLessThan(RUN_NEAR)
    })
  })
  scenario('下雨時才來的貓：路上不停，從側邊直接到屋簷下；沒有屋簷就直接走過', ({ given, then, and }) => {
    given('下雨時來的 200 隻貓', (w) => { const r = seeded(77); w.ws = Array.from({ length: 200 }, () => planRainVisit(r, WET)) })
    then('都不停、不討魚，從自己那頭的側邊進來，終點是屋簷下', (w) => {
      for (const { v, pts, under } of w.ws) {
        expect(v.stops).toEqual([])
        expect(v.beg).toBeFalsy()
        expect(pts[0]).toEqual({ x: ST.sideX[v.from], z: ST.backZ })
        expect(under).toBe(true)
        expect(pts[pts.length - 1]).toEqual(WET.shelter)
      }
    })
    and('沒有屋簷時照平常的路走過，不停下來', () => {
      const r = seeded(78)
      for (let i = 0; i < 50; i++) {
        const { v, pts, under } = planRainVisit(r, ST)
        expect(under).toBe(false)
        expect(v.stops).toEqual([])
        expect(pts[pts.length - 1]).toEqual({ x: ST.sideX[v.to], z: ST.backZ })
      }
    })
  })
})
