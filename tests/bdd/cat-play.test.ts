import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { LEAF, PAW_AHEAD, PERCH, PLAY_BEATS, PLAY_RUN, PLAY_S, ROLL_BEATS, ROLL_ORDER, ROMP, catRomp, leapAt, leapDown, leapUp, lidAt, lidOf,
  lidPlain, lidTop, perchSpots, playAt, rollAt, rollLen, rompPace, type Leap, type LidModel } from '@/game/world/catPlay'

// (item 1367, the owner's, 2026-12-08: 「貓咪走路太呆版有時候會跑、跳或是跳上垃圾桶上」「玩耍或是在地上打滾給老闆摸」)
/** a seeded random (mulberry32) */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
/** the dumpster's lids as its model has them (blender/dumpster.py: its metres), and where it stands on the street as the shop has it (the
 * floor's frame: guestbar/floors' dumpAt, its scale; the earth past the curb, the gravel it stands on, the curb between) */
const MODEL: LidModel = { x1: 0.935, zb: -0.535, zf: 0.63, yb: 1.295, yf: 1.245, t: 0.05, beads: [0.2106, -0.1855], beadHz: 0.03, beadH: 0.012, handleX: 0.4695,
  handleHx: 0.11, handleZ: [0.538, 0.562], handleH: 0.046 }
const SCALE = (0.52 * 1.131) / 1.054, EARTH = -0.462, GRAVEL = -0.4535, CURB = [4.5455, 4.5955] as const, CURB_TOP = GRAVEL + 0.035
const LID = lidAt(MODEL, [-3.987, GRAVEL, 4.155], SCALE)
/** a cat as a few points (the street's units, from where it stands: ahead along its heading, up): its nose, chest, forepaws, hind paws,
 * belly, rump, hocks, crown, back and its tail's root (a sitting or standing cat's, near enough: tests/e2e/_cat1367.mjs measures its mesh) */
const BODY: [number, number][] = [[0.19, 0.12], [0.1, 0.03], [0.15, 0], [-0.15, 0], [0, 0.04], [-0.09, 0.07], [-0.12, 0.03], [0.16, 0.2], [0, 0.15], [-0.16, 0.1]]
/** how far a point is over what's under it (- in it): the lids and the dumpster under them (its front as far out as their front edge, all the
 * way down), the curb, the gravel, the earth */
function over(z: number, y: number) {
  let d = y - (z < CURB[1] ? GRAVEL : EARTH)
  if (z >= LID.back && z <= LID.front) d = Math.min(d, y - lidPlain(LID, z))
  if (z >= CURB[0] && z <= CURB[1]) d = Math.min(d, y - CURB_TOP)
  return d
}
/** the least any of it is over what's under it through a leap (heading `dir` along z), leaving out its first and last 2% (on the ground there) */
function leapClear(l: Leap, dir: 1 | -1) {
  let worst = Infinity
  for (let i = 12; i <= 588; i++) {
    const a = leapAt(l, (l.T * i) / 600)
    const low = Math.min(...BODY.map(([f, u]) => f * Math.sin(a.th) + u * Math.cos(a.th)))
    for (const [f, u] of BODY) worst = Math.min(worst, over(a.z + dir * (f * Math.cos(a.th) - u * Math.sin(a.th)), a.y - low + f * Math.sin(a.th) + u * Math.cos(a.th)))
  }
  return worst
}

feature('野貓會跑、跳上子母垃圾桶、玩葉子、在地上打滾（第 1367 項）', () => {
  scenario('跳上子母垃圾桶：從路緣石外的泥土起跳，貼著前面往上、越過蓋子前緣落在蓋子上，身體不碰到垃圾桶', ({ given, then, and }) => {
    given('每一個可以坐的位置往上跳', (w) => { w.ups = perchSpots(LID).map((x) => ({ x, l: leapUp(LID, x, EARTH) })) })
    then('都從泥土上起跳、落在蓋子上（起跳時前腳離路緣石外緣 2 公分以上）', (w) => {
      for (const { x, l } of w.ups) {
        expect(l.y0).toBe(EARTH)
        expect(l.y1).toBeCloseTo(lidTop(LID, x, l.z1), 9)
        expect(l.z1).toBeGreaterThan(LID.back + 0.2)
        expect(l.z1).toBeLessThan(LID.front)
        expect(l.z0 - 0.12).toBeGreaterThan(CURB[1] + 0.02)
      }
    })
    and('在空中整隻都離垃圾桶、路緣石與地面 1 公分以上（街的單位 0.007）', (w) => {
      for (const { l } of w.ups) expect(leapClear(l, -1)).toBeGreaterThan(0.007)
    })
    and('跳一次不到一秒，像貓那樣一下就上去', (w) => {
      for (const { l } of w.ups) { expect(l.T).toBeGreaterThan(0.55); expect(l.T).toBeLessThan(0.9) }
    })
  })
  scenario('從蓋子上跳下來：走到前緣往外跳、前腳先著地，身體不擦到蓋子前緣', ({ given, then, and }) => {
    given('每一個位置往下跳（從前緣，也有從坐的地方直接跳的：有人來、蓋子要被打開）', (w) => {
      w.downs = perchSpots(LID).flatMap((x) => [leapDown(LID, x, EARTH), leapDown(LID, x, EARTH, LID.front - PERCH.sit)])
    })
    then('落在牠起跳上去的同一點（接著走原來的路）', (w) => {
      for (const l of w.downs) { expect(l.z1).toBeCloseTo(LID.front + PERCH.from, 9); expect(l.y1).toBe(EARTH) }
    })
    and('在空中整隻都離垃圾桶與地面', (w) => { for (const l of w.downs) expect(leapClear(l, 1)).toBeGreaterThan(0.002) })
    and('落地時頭朝下（前腳先著地）', (w) => { for (const l of w.downs) expect(leapAt(l, l.T).th).toBeLessThan(-0.5) })
  })
  scenario('蓋子上的位置避開把手、兩端與兩片蓋子的接縫；坐的地方在兩條壓筋之間', ({ given, then, and }) => {
    given('垃圾桶蓋上可以坐的位置', (w) => { w.spots = perchSpots(LID) })
    then('兩片蓋子各兩個', (w) => {
      expect(w.spots.length).toBe(4)
      expect(w.spots.filter((x: number) => lidOf(LID, x) === 0).length).toBe(2)
    })
    and('離把手至少把手半寬加貓半寬加 3 公分（走到前緣時前腳不會踩到把手）', (w) => {
      for (const x of w.spots) for (const h of LID.handles) expect(Math.abs(x - h.x)).toBeGreaterThan(h.hx + 0.04 + 0.02)
    })
    and('離蓋子兩端與中間的接縫至少 10 公分（街的單位）', (w) => {
      for (const x of w.spots) {
        expect(x - LID.x[0]).toBeGreaterThanOrEqual(PERCH.end - 1e-9)
        expect(LID.x[1] - x).toBeGreaterThanOrEqual(PERCH.end - 1e-9)
        expect(Math.abs(x - LID.mid)).toBeGreaterThanOrEqual(PERCH.end - 1e-9)
      }
    })
    and('坐的地方前後（前腳到屁股）都不壓在壓筋上；落點、走到前緣的地方也在蓋子上', () => {
      const sit = LID.front - PERCH.sit
      for (const b of LID.beads) for (const z of [sit - 0.08, sit, sit + 0.06]) expect(Math.abs(z - b.z)).toBeGreaterThan(b.hz)
      for (const off of [PERCH.land, PERCH.sit, PERCH.edge]) { expect(LID.front - off).toBeGreaterThan(LID.back + 0.15); expect(off).toBeGreaterThan(0) }
    })
    and('蓋子往前斜（前低後高），壓筋與把手比蓋面高', () => {
      expect(lidPlain(LID, LID.back)).toBeGreaterThan(lidPlain(LID, LID.front))
      const b = LID.beads[0], h = LID.handles[0]
      expect(lidTop(LID, h.x + 0.2, b.z)).toBeGreaterThan(lidPlain(LID, b.z))
      expect(lidTop(LID, h.x, (h.z[0] + h.z[1]) / 2)).toBeGreaterThan(lidPlain(LID, (h.z[0] + h.z[1]) / 2))
      expect(lidTop(LID, LID.x[0] - 0.01, b.z)).toBe(-Infinity)
    })
  })
  scenario('有時跑一段：約三分之一的貓，不在停下來的地方附近、不在淡入淡出的地方', ({ given, then, and }) => {
    given('1000 隻貓、長 9 的路、兩個停的地方', (w) => {
      const r = seeded(1367)
      w.busy = [[2.4, 2.6], [5.0, 5.4]] as [number, number][]
      w.runs = Array.from({ length: 1000 }, () => catRomp(r, 9, w.busy, 0.35))
    })
    then('跑的大約三分之一', (w) => {
      const n = w.runs.filter(Boolean).length / 1000
      expect(n).toBeGreaterThan(ROMP.share - 0.05)
      expect(n).toBeLessThan(ROMP.share + 0.05)
    })
    and('每段 0.7 到 1.4 長，離停的地方 0.3 以上，不在頭尾淡入淡出的地方', (w) => {
      for (const r of w.runs) if (r) {
        expect(r[1] - r[0]).toBeGreaterThanOrEqual(ROMP.len[0] - 1e-9)
        expect(r[1] - r[0]).toBeLessThanOrEqual(ROMP.len[1] + 1e-9)
        expect(r[0]).toBeGreaterThanOrEqual(0.35 - 1e-9)
        expect(r[1]).toBeLessThanOrEqual(9 - 0.35 + 1e-9)
        for (const [a, b] of w.busy) expect(r[1] <= a - ROMP.clear + 1e-9 || r[0] >= b + ROMP.clear - 1e-9).toBe(true)
      }
    })
    and('跑起來是慢慢加速、慢慢放慢回走路，不是一下子', (w) => {
      const r = w.runs.find(Boolean)!
      expect(rompPace(r, r[0] + 0.01)).toBeLessThan(0.1)
      expect(rompPace(r, (r[0] + r[1]) / 2)).toBe(1)
      expect(rompPace(r, r[1] - 0.01)).toBeLessThan(0.1)
      expect(rompPace(r, r[1] + 0.1)).toBe(0)
    })
    and('沒有地方跑得下就不跑', () => { expect(catRomp(() => 0, 2, [[0.8, 1.2]], 0.35)).toBeNull() })
  })
  scenario('玩葉子：葉子從街那邊吹進來停在前面，撲上去時前腳落在葉子上，最後被風吹走', ({ then, and }) => {
    then('依序：發現、壓低身子靠近、扭屁股、撲、拍、再靠近、再撲、看著葉子被吹走', () => {
      const seen: string[] = []
      for (let t = 0; t < PLAY_S; t += 0.02) { const b = playAt(t).beat; if (seen[seen.length - 1] !== b) seen.push(b) }
      expect(seen).toEqual(PLAY_BEATS.map((b) => b.beat))
    })
    and('兩次撲完，前腳都正好落在葉子上', () => {
      let at = 0
      for (const b of PLAY_BEATS) {
        at += b.s
        if (b.beat === 'pounce' || b.beat === 'pounce2') {
          const p = playAt(at - 1e-6)
          expect(p.go + PAW_AHEAD).toBeCloseTo(p.leaf.d, 6)
          expect(p.air).toBeCloseTo(0, 6)
        }
      }
    })
    and('撲的時候整隻離地，其他時候腳都在地上', () => {
      let most = 0
      for (let t = 0; t < PLAY_S; t += 0.01) { const p = playAt(t); if (p.beat.startsWith('pounce')) most = Math.max(most, p.air); else expect(p.air).toBe(0) }
      expect(most).toBeGreaterThan(0.03)
    })
    and('一路只往前，最後走到停的地方（整段 PLAY_RUN）', () => {
      let last = 0
      for (let t = 0; t <= PLAY_S + 0.01; t += 0.01) { const g = playAt(t).go; expect(g).toBeGreaterThanOrEqual(last - 1e-9); last = g }
      expect(last).toBeCloseTo(PLAY_RUN, 9)
    })
    and('葉子一直在貓的前面；一開始與最後在土的外緣，看不到時才出現、吹走後就不見', () => {
      for (let t = 0; t < PLAY_S; t += 0.01) { const p = playAt(t); if (p.leaf.show > 0.05) expect(p.leaf.d).toBeGreaterThan(p.go + PAW_AHEAD - 0.01) }
      expect(playAt(0).leaf.show).toBe(0)
      expect(playAt(0).leaf.c).toBeCloseTo(LEAF.from[1], 9)
      expect(playAt(PLAY_S).leaf.show).toBeCloseTo(0, 9)
      expect(playAt(PLAY_S).leaf.c).toBeGreaterThan(0.15)
    })
    and('葉子不會跑出那條土（寬 0.42、路在正中間：往外不超過 0.2）', () => {
      for (let t = 0; t <= PLAY_S; t += 0.01) expect(Math.abs(playAt(t).leaf.c)).toBeLessThanOrEqual(0.2)
    })
  })
  scenario('在地上打滾：趴下、側躺、翻成肚子朝上扭一扭（最久），再翻回來、起身、抖一抖', ({ then, and }) => {
    then('依序', () => {
      const seen: string[] = []
      for (let t = 0; t < rollLen(); t += 0.02) { const b = rollAt(t).beat; if (seen[seen.length - 1] !== b) seen.push(b) }
      expect(seen).toEqual([...ROLL_ORDER])
    })
    and('扭的時間可以拉長（老闆摸肚子時一直翻著），其他的不變', () => {
      expect(rollLen(5) - rollLen()).toBeCloseTo(5 - ROLL_BEATS.wriggle, 9)
      expect(rollAt(rollLen(5) - ROLL_BEATS.shake - ROLL_BEATS.up - ROLL_BEATS.back - 0.01, 5).beat).toBe('wriggle')
    })
    and('肚子朝上扭的時間比其他每一段都長', () => {
      for (const b of ROLL_ORDER) if (b !== 'wriggle') expect(ROLL_BEATS.wriggle).toBeGreaterThan(ROLL_BEATS[b])
    })
  })
})
