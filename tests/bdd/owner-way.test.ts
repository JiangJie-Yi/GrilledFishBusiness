import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import type { Rect } from '@/game/kitchen/kitchenPath'
import { suckStep } from '@/game/staff/firstGate'
import { BESIDE, TIGHT, gateHands, stepGateHands, type HandWay } from '@/game/staff/gateHands'
import { besideFelt, besideWay, drawnFor, evenly, lengthOf, roomAt, roomBeside, roomFelt, roomOn, roomyWay, skirtWall, threadPost, type WallBox } from '@/game/staff/roomyWay'

// (item 1458: on his way from the fire to the bar's first gate the owner went through the used skewers' bucket, the bin under it, the serving counter
// and the warmer: the crew's way, as wide as they are)
type P = [number, number]
type Box = Rect & { name: string }
/** the kitchen between his fire and that gate as it stands, the world's metres: z out through the gate, x across it, away from its hinge
 * (tests/e2e/_aisle1458.mjs outside git). His cook table's in three, round his notch */
const KITCHEN: Box[] = [
  { name: '保溫座', x0: -1.502, x1: -0.502, z0: -4.787, z1: -0.305 }, { name: '料理台', x0: -1.402, x1: -0.512, z0: -4.739, z1: -2.535 },
  { name: '冷凍櫃', x0: -5.073, x1: -2.675, z0: -8.65, z1: -7.399 }, { name: '水槽', x0: -2.667, x1: -0.439, z0: -8.626, z1: -7.378 },
  { name: '竹籤筒', x0: -6.286, x1: -6.036, z0: -4.831, z1: -4.568 }, { name: '串盤', x0: -4.655, x1: -4.405, z0: -4.831, z1: -4.568 },
  { name: '廚餘桶', x0: -4.68, x1: -4.365, z0: -4.878, z1: -4.561 }, { name: '備餐檯', x0: -4.894, x1: -2.851, z0: -6.383, z1: -5.638 },
  { name: '收銀櫃', x0: 0.394, x1: 2.994, z0: -1.161, z1: 0.679 },
  { name: '爐台這頭', x0: -4.7, x1: -2.79, z0: -4.57, z1: -0.36 }, { name: '爐台那頭', x0: -7.84, x1: -6, z0: -4.57, z1: -0.36 }, { name: '爐火', x0: -6, x1: -4.7, z0: -3.35, z1: -0.36 }]
const piece = (name: string) => KITCHEN.filter((b) => b.name === name)
/** the crew's way from his place to just inside the gate, its corners */
const CREW: P[] = ([[-4.304, -5.354], [-4.671, -5.363], [-4.901, -5.358], [-5.016, -5.106], [-5.133, -4.775], [-5.125, -4.675], [-5.256, -4.574], [-5.256, -4.474],
  [-5.125, -4.374], [-5.125, -2.871], [-5.171, -2.27], [-5.171, -0.165], [-1.7, -0.016], [-1.302, -0.029], [-0.907, 0.018]] as P[]).map(([z, x]) => [x, z])
/** how much room he takes either side: his hands at his sides, his hands drawn in (at a counter's edge, his belly out under it); how far his belly's
 * out as he waddles; how far his hands hang out; what's left of his way by the gate */
const GIRTH = { free: 0.7, body: 0.43 }, WADDLING = 0.5, HANDS = 0.68, GATE = 0.4
const laid = (way: P[], hold: [number, number]) => roomyWay(way, KITCHEN, GIRTH, hold)
/** how far it turns in any 0.3 m of it (degrees), its ends left out */
const sharpest = (way: P[]) => {
  const p = evenly(way, 0.03), a = p.slice(1).map((q, i) => Math.atan2(q[0] - p[i][0], q[1] - p[i][1]))
  return Math.max(...a.slice(10).map((h, i) => Math.abs(Math.atan2(Math.sin(h - a[i]), Math.cos(h - a[i]))))) * (180 / Math.PI)
}
/** how far `a` is off `b` anywhere */
const apart = (a: P[], b: P[]) => { const q = evenly(b, 0.01); return Math.max(...evenly(a, 0.05).map(([x, z]) => Math.min(...q.map(([u, v]) => Math.hypot(u - x, v - z))))) }

feature('老闆從火爐走到櫃檯尾的閘門，照他自己的身寬走（第 1458 項）', () => {
  scenario('走道夠寬的地方，身體離每件擺設都還有空隙', ({ given, when, then, and }) => {
    given('廚房的擺設照店裡量到的位置，員工的路從竹籤筒與廚餘桶邊擦過', (w) => { w.was = CREW; expect(Math.min(...evenly(CREW, 0.02).map((p) => roomAt(KITCHEN, ...p)))).toBeLessThan(0.3) })
    when('照他的身寬重新排過', (w) => { w.way = laid(w.was as P[], [0, GATE]) })
    then('除了廚餘桶旁比他窄的那一處，離兩邊都比他收手後的身體寬', (w) => {
      for (const p of evenly(w.way as P[], 0.02)) if (p[1] < -1.6 && roomAt(piece('廚餘桶'), ...p) > GIRTH.body) expect(roomAt(KITCHEN, ...p), `走到 ${p.map((v) => v.toFixed(2)).join('、')}`).toBeGreaterThan(GIRTH.body - 0.01)
    })
    and('沿著保溫座與料理台走時，連手都放得下', (w) => { for (const p of evenly(w.way as P[], 0.02)) if (p[0] > -0.3 && p[1] > -4.6 && p[1] < -2.4) expect(roomAt(KITCHEN, ...p)).toBeGreaterThan(HANDS) })
  })

  scenario('廚餘桶與備餐檯之間比他窄，走正中間', ({ given, when, then }) => {
    given('那一處兩邊只隔 76 到 81 公分', (w) => { const gap = piece('廚餘桶')[0].z0 - piece('備餐檯')[0].z1; expect(gap).toBeGreaterThan(0.75); expect(gap).toBeLessThan(2 * GIRTH.body); w.mid = piece('備餐檯')[0].z1 + gap / 2 })
    when('照他的身寬重新排過', (w) => { w.way = laid(CREW, [0, GATE]) })
    then('走過桶子旁時，離兩邊差不到兩公分', (w) => {
      const by = evenly(w.way as P[], 0.02).filter((p) => p[0] > -4.68 && p[0] < -4.365)
      expect(by.length).toBeGreaterThan(10)
      for (const p of by) expect(Math.abs(p[1] - (w.mid as number))).toBeLessThan(0.02)
    })
  })

  scenario('不繞遠、不左右折，轉彎順', ({ when, then, and }) => {
    when('照他的身寬重新排過', (w) => { w.way = laid(CREW, [0, GATE]) })
    then('比原來長不到半公尺', (w) => { expect(lengthOf(w.way as P[]) - lengthOf(CREW)).toBeLessThan(0.5) })
    and('轉得比原來緩：原來有一處三十公分內轉了將近九十度，現在最多五十度', (w) => { expect(sharpest(CREW)).toBeGreaterThan(80); expect(sharpest(w.way as P[])).toBeLessThan(50) })
    and('走到走道後只往前走，不回頭', (w) => {
      const across = (w.way as P[]).filter((p) => p[1] < -4.9)
      across.forEach((p, i) => { if (i) expect(p[0]).toBeGreaterThanOrEqual(across[i - 1][0]) })
    })
  })

  scenario('起點、終點和門前那一段照原樣', ({ when, then, and }) => {
    when('照他的身寬重新排過', (w) => { w.way = laid(CREW, [0, GATE]) })
    then('起點與終點都沒有動', (w) => { const way = w.way as P[]; expect(way[0]).toEqual(CREW[0]); expect(way.at(-1)).toEqual(CREW.at(-1)) })
    and('門前四十公分還是原來那條', (w) => { const end = evenly(w.way as P[], 0.02).slice(-19); expect(apart(end, CREW)).toBeLessThan(0.01) })
  })

  scenario('回程走同一條路', ({ when, then }) => {
    when('去和回各排一次', (w) => { w.out = laid(CREW, [0, GATE]); w.back = laid([...CREW].reverse(), [GATE, 0]) })
    then('兩條相差不到三公分', (w) => { expect(apart(w.out as P[], w.back as P[])).toBeLessThan(0.03) })
  })

  scenario('兩邊都空著的地方，照原路走直線', ({ given, when, then }) => {
    given('一條直直的路，旁邊的東西都在一公尺外', (w) => { w.way = [[0, 0], [0, 4]]; w.by = [{ x0: 1, x1: 2, z0: 0, z1: 4 }, { x0: -2, x1: -1, z0: 0, z1: 4 }] })
    when('照他的身寬重新排過', (w) => { w.laid = roomyWay(w.way as P[], w.by as Rect[], GIRTH) })
    then('還是那一條直線', (w) => { for (const [x] of w.laid as P[]) expect(Math.abs(x)).toBeLessThan(0.005); expect(lengthOf(w.laid as P[])).toBeCloseTo(4, 3) })
  })

  scenario('沿路記下左右手邊有沒有東西', ({ given, when, then, and }) => {
    given('往前走，右邊先有一個櫃子，過去以後左邊才有，盡頭是一面牆', (w) => {
      w.by = [{ x0: 0.6, x1: 1, z0: 1, z1: 2 }, { x0: -1, x1: -0.4, z0: 3, z1: 4 }, { x0: -2, x1: 2, z0: 6, z1: 7 }]
      w.way = evenly([[0, 0], [0, 5.5]], 0.05)
    })
    const at = (w: Record<string, unknown>, z: number, by = w.marks) => (by as Uint8Array)[Math.round(z / 0.05)]
    when('照他的手垂下來的寬度看過去', (w) => { w.marks = besideWay(w.way as P[], w.by as Rect[], 1, HANDS, WADDLING) })
    then('在櫃子旁記右手，在另一個旁邊記左手', (w) => { expect(at(w, 1.5)).toBe(1); expect(at(w, 3.5) & 3).toBe(2) })
    and('放不下他搖擺的那一處另外記著', (w) => { expect(at(w, 3.5) & TIGHT).toBe(TIGHT); expect(at(w, 1.5) & TIGHT).toBe(0) })
    and('正前方的牆不算在手邊', (w) => { expect(at(w, 5.4) & 3).toBe(0) })
    and('回程左右對調，在左右相反的座標裡也對調', (w) => {
      const back = besideWay([...(w.way as P[])].reverse(), w.by as Rect[], 1, HANDS, WADDLING), other = besideWay(w.way as P[], w.by as Rect[], -1, HANDS, WADDLING)
      expect([...back].reverse()[30] & 3).toBe(2)
      expect(at(w, 1.5, other) & 3).toBe(2)
    })
  })
})

// (item 1646) between the food waste bin and the prep counter his way's narrower than he is as he walks: held still for it as through the bar's first
// gate (game/staff/firstGate), his waddle, rock and sway, from before he's there till he's out of it (game/staff/gateHands' snug). Item 1678: held so he's
// no narrower (FIRST_GATE's wide 0: the owner's 「門應該夠走」, and item 1691's 「這樣做狹窄空間的穿越很怪」, not squeezed thin)
/** how far out from his middle he is as he walks there, his waddle held, and how far off what's beside him he's held still from (ownerWay's SNUG, the
 * world's metres) */
const SNUG = { half: 0.47, off: 0.02 }
/** how fast he walks there (the world's metres a second): as he went by it on his way back from the till; hurried home, the shop open */
const WALK = 1.5, HURRIED = 2
/** his way as his hands go along it (ownerWay's handsAlong), with how far he's to be drawn in at each of its places */
const handWayOf = (way: P[]): HandWay => {
  const at = evenly(way, BESIDE.step)
  return {
    x: Float32Array.from(at, (p) => p[0]), z: Float32Array.from(at, (p) => p[1]), by: besideWay(at, KITCHEN, 1, BESIDE.reach, WADDLING),
    snug: Float32Array.from(roomBeside(at, KITCHEN), (r) => drawnFor(r - SNUG.off, SNUG.half)),
  }
}
type Snugged = { x: number; z: number; room: number; at: number }
/** him walked along a way at `pace` (m/s), a frame every `dt`: where he is, how much room's beside him there, how far his spring has him drawn in */
function walkSnug(way: P[], pace: number, dt = 1 / 60): Snugged[] {
  const own = handWayOf(way), h = gateHands(), s = { at: 0, vel: 0 }, pts = evenly(way, pace * dt), room = roomBeside(pts, KITCHEN)
  return pts.map(([x, z], i) => {
    const [px, pz] = pts[Math.max(0, i - 1)], [nx, nz] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(nx - px, nz - pz) || 1
    stepGateHands(h, [], x, z, (nz - pz) / l, (px - nx) / l, true, dt, own)
    suckStep(s, h.snug, dt)
    return { x, z, room: room[i], at: s.at }
  })
}
/** held still, near enough wholly (his spring's share): his waddle, rock and sway a tenth of what they'd be at most */
const HELD = 0.9

feature('走道比他窄的地方穩住身子、手收在身前（第 1646 項；第 1678 項起不再把他縮窄）', () => {
  scenario('哪裡比他窄就全程穩住，夠寬就照常走', ({ then, and }) => {
    then('兩邊離他中線比他身側遠：照常走', () => { expect(drawnFor(SNUG.half, SNUG.half)).toBe(0); expect(drawnFor(0.7, SNUG.half)).toBe(0) })
    and('比他身側近，差多少都一樣：全程穩住', () => {
      for (const room of [0.46, 0.4, 0.1]) expect(drawnFor(room, SNUG.half)).toBe(1)
    })
  })

  scenario('只算身旁的東西，正前方、正後方的不算', ({ given, then }) => {
    given('一條往前走的路，路盡頭前 0.3 公尺有張檯子擋著', (w) => { w.places = evenly([[0, 0], [0, 2]], 0.06); w.room = roomBeside(w.places as P[], [{ x0: -1, x1: 1, z0: 2.3, z1: 3 }]) })
    then('走到盡頭身旁還是空的', (w) => { for (const r of w.room as Float32Array) expect(r).toBe(Infinity) })
  })

  scenario('廚餘桶與備餐檯之間：經過桶子旁的那一整段都穩住', ({ given, when, then, and }) => {
    given('照他的身寬排好的路，桶子旁兩邊只隔 76 公分', (w) => {
      w.way = laid(CREW, [0, GATE])
      expect(piece('廚餘桶')[0].z0 - piece('備餐檯')[0].z1).toBeLessThan(2 * SNUG.half)
    })
    when('照平常走路的速度走過去', (w) => { w.walked = walkSnug(w.way as P[], WALK) })
    then('走到桶子旁之前就已經穩住，一直到走出那一段', (w) => {
      const by = (w.walked as Snugged[]).filter((f) => f.room < SNUG.half + SNUG.off)
      expect(by.length).toBeGreaterThan(20)
      for (const f of by) expect(f.at, `走到 ${f.x.toFixed(2)}、${f.z.toFixed(2)}`).toBeGreaterThan(HELD)
    })
    and('從火爐前出發時沒縮，過了備餐檯、沿著保溫座走時已經放開', (w) => {
      const walked = w.walked as Snugged[], along = walked.filter((f) => f.x > 0 && f.z > -4.3 && f.z < -2.5)
      expect(walked[0].at).toBe(0)
      expect(along.length).toBeGreaterThan(50)
      for (const f of along) expect(Math.abs(f.at), `走到 ${f.x.toFixed(2)}、${f.z.toFixed(2)}`).toBeLessThan(0.05)
    })
  })

  scenario('走快一點也來得及', ({ when, then }) => {
    when('照開店時趕回去的速度（每秒 2 公尺）走過去', (w) => { w.walked = walkSnug(laid(CREW, [0, GATE]), HURRIED) })
    then('經過桶子旁時已經穩住', (w) => {
      for (const f of (w.walked as Snugged[]).filter((g) => g.room < SNUG.half + SNUG.off)) expect(f.at, `走到 ${f.x.toFixed(2)}、${f.z.toFixed(2)}`).toBeGreaterThan(HELD)
    })
  })

  scenario('不在自己的路上就照常走', ({ then }) => {
    then('沒給路：不穩住', () => {
      const h = gateHands()
      for (let i = 0; i < 60; i++) stepGateHands(h, [], -4.5, -5.26 + i * 0.02, 1, 0, true, 1 / 60, null)
      expect(h.snug).toBe(0)
    })
  })
})

// (item 1646) after closing, to the till's chair the way its cashier goes (roasting/crew's CASHIER_TURN, their turn-off on the kitchen's floor, and their
// place by the chair), the same frame as KITCHEN: x along the till counter's back, z out through the first gate
const CASHIER_TURN: P = [0.06, -2.17], CHAIR_STAND: P = [1.26, -2.19]
/** his hands drawn in before his belly, how far before his middle (tests/e2e/_trips1476.mjs outside git, 12-13) */
const HANDS_BEFORE = 0.6

feature('去收銀台椅子的轉角，離保溫座跟他廚房裡其他路段一樣遠（第 1646 項）', () => {
  scenario('員工的轉角離保溫座太近：往椅子那邊挪到夠遠', ({ given, when, then, and }) => {
    given('員工的轉角離保溫座 0.56，比他沿保溫座走的路近；轉身朝保溫座時，縮在肚子前的手伸到保溫座裡', () => {
      expect(roomAt(KITCHEN, ...CASHIER_TURN)).toBeCloseTo(0.562, 3)
      expect(CASHIER_TURN[0] - HANDS_BEFORE).toBeLessThan(piece('保溫座')[0].x1)
    })
    when('照他的身寬挪他自己的轉角', (w) => { w.turn = roomOn(CASHIER_TURN, CHAIR_STAND, KITCHEN, GIRTH.free) })
    then('離保溫座跟他廚房裡其他路段一樣遠，只挪必要的那一點', (w) => {
      const t = w.turn as P
      expect(roomAt(KITCHEN, ...t)).toBeGreaterThanOrEqual(GIRTH.free - 1e-9)
      expect(roomAt(KITCHEN, ...t)).toBeLessThan(GIRTH.free + 0.01)
    })
    and('還在員工往椅子的那條路上', (w) => {
      const [x, z] = w.turn as P, k = (x - CASHIER_TURN[0]) / (CHAIR_STAND[0] - CASHIER_TURN[0])
      expect(k).toBeGreaterThan(0); expect(k).toBeLessThan(0.2)
      expect(z).toBeCloseTo(CASHIER_TURN[1] + (CHAIR_STAND[1] - CASHIER_TURN[1]) * k, 6)
    })
    and('回程在那裡轉身朝保溫座時，縮在肚子前的手離它還有 9 公分以上', (w) => {
      expect((w.turn as P)[0] - HANDS_BEFORE - piece('保溫座')[0].x1).toBeGreaterThan(0.09)
    })
  })
  scenario('本來就夠遠的轉角不動', ({ then }) => {
    then('照原樣', () => { expect(roomOn([0.3, -2.17], CHAIR_STAND, KITCHEN, GIRTH.free)).toEqual([0.3, -2.17]) })
  })
  scenario('一路上都不夠遠：挪到最寬的地方', ({ then }) => {
    then('那條路上離擺設最遠的那一點', () => {
      const t = roomOn(CASHIER_TURN, CHAIR_STAND, KITCHEN, 5), most = Math.max(...evenly([CASHIER_TURN, CHAIR_STAND], 0.005).map((p) => roomAt(KITCHEN, ...p)))
      expect(roomAt(KITCHEN, ...t)).toBeCloseTo(most, 6)
    })
  })
})

// (item 1646) out of the bar's first gate onto the aisle and along it to the way in's door, the same frame: x along the aisle toward the door, z out
// through the gate. What stands by it at his hands' height, where his hands found it (tests/e2e/_trips1476.mjs outside git, 12-13): the bench across
// the aisle from the gate, its arm's end; the shoe cupboard along from it; the backs of the first counter's stools, the gate's side of the aisle
const AISLE: Box[] = [
  { name: '長凳', x0: -1.6, x1: 0.2, z0: 2.926, z1: 3.5 }, { name: '鞋櫃', x0: 1.0, x1: 2.5, z0: 3.11, z1: 3.6 },
  { name: '客人椅背', x0: -3.2, x1: -0.45, z0: 1.5, z1: 1.894 }]
const aisleTaken = (x: number, z: number) => AISLE.some((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1)
/** his way there as bossBed lays it: out of the gate, its corner onto the aisle's line (2.45 out) cut 0.35 back either way, along it, over to the door's
 * middle line (2.9 out) slanting in to its open way */
const TO_DOOR: P[] = [[0, 1.0], [0, 2.1], [0.35, 2.45], [2.2, 2.6], [2.8, 2.9]]
/** felt for every so far (ownerWay's FEEL), and the hand on the side the shoe cupboard's on, going toward the door (his right hand's side being, as
 * stepGateHands has it, (z, -x) of the way he's going: the gate's side of the aisle) */
const FELT = 0.04
const handWayFelt = (way: P[]): HandWay => {
  const at = evenly(way, BESIDE.step)
  return { x: Float32Array.from(at, (p) => p[0]), z: Float32Array.from(at, (p) => p[1]), by: besideFelt(at, aisleTaken, 1, HANDS, WADDLING, FELT) }
}
/** walked along a way at `pace`: how far each hand's drawn in, where */
function walkHands(way: P[], pace: number, dt = 1 / 60) {
  const own = handWayFelt(TO_DOOR), h = gateHands(), pts = evenly(way, pace * dt)
  return pts.map(([x, z], i) => {
    const [px, pz] = pts[Math.max(0, i - 1)], [nx, nz] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(nx - px, nz - pz) || 1
    stepGateHands(h, [], x, z, (nz - pz) / l, (px - nx) / l, true, dt, own)
    return { x, z, r: h.r, l: h.l }
  })
}

feature('出了櫃檯尾的閘門沿走道到玄關：伸手會碰到擺設的那一側，手縮進來（第 1646 項）', () => {
  scenario('沿路摸摸看兩邊伸手的範圍內有沒有東西', ({ given, when, then, and }) => {
    given('走道從客人椅背到長凳只有 1.03 公尺，他兩手垂著時左右寬 1.2～1.36', () => {
      expect(AISLE[0].z0 - AISLE[2].z1).toBeLessThan(1.04)
    })
    when('照店裡的地圖，每 4 公分摸一次，摸到他手伸得到的 0.68', (w) => { w.places = evenly(TO_DOOR, BESIDE.step); w.by = handWayFelt(TO_DOOR).by })
    then('經過鞋櫃的那一整段（它那頭的角斜在手伸得到的邊上），鞋櫃那一側都記著', (w) => {
      const places = w.places as P[], by = w.by as Uint8Array
      places.forEach(([x, z], i) => { if (x > 1.06 && x < 2.5 && z < 2.62) expect(by[i] & 2, `走到 ${x.toFixed(2)}、${z.toFixed(2)}`).toBe(2) })
    })
    and('轉角切過去那段，長凳扶手那頭記著；離它遠了就不記', (w) => {
      const places = w.places as P[], by = w.by as Uint8Array, near = places.findIndex(([x, z]) => x >= 0.33 && z >= 2.44)
      expect(by[near] & 2).toBe(2)
      places.forEach(([x, z], i) => { if (x > 0.6 && x < 0.7) expect(by[i] & 2, `走到 ${x.toFixed(2)}、${z.toFixed(2)}`).toBe(0) })
    })
    and('剛出閘門、客人椅背還在手伸不到的斜前方時，兩邊都不記；走到它旁邊才記', (w) => {
      const places = w.places as P[], by = w.by as Uint8Array
      places.forEach(([x, z], i) => { if (z < 1.1) expect(by[i], `走到 ${x.toFixed(2)}、${z.toFixed(2)}`).toBe(0) })
      expect(by[places.findIndex(([, z]) => z >= 1.6)] & 2).toBe(2)
    })
  })

  scenario('往玄關走、從玄關回來，經過鞋櫃時那一側的手都已經縮在肚子前', ({ when, then }) => {
    when('照平常的速度走去玄關，再走回來', (w) => { w.out = walkHands(TO_DOOR, WALK); w.back = walkHands([...TO_DOOR].reverse(), WALK) })
    then('鞋櫃旁每一格，鞋櫃那一側的手都縮滿', (w) => {
      for (const f of w.out as { x: number; z: number; r: number; l: number }[]) if (f.x > 1.0 && f.x < 2.5 && f.z < 2.62) expect(f.l, `去：走到 ${f.x.toFixed(2)}`).toBeGreaterThan(0.95)
      for (const f of w.back as { x: number; z: number; r: number; l: number }[]) if (f.x > 1.0 && f.x < 2.5 && f.z < 2.62) expect(f.r, `回：走到 ${f.x.toFixed(2)}`).toBeGreaterThan(0.95)
    })
  })

  scenario('身旁有多少空間也摸得出來', ({ then, and }) => {
    then('走道正中、兩邊最近的是長凳：0.48', () => {
      const room = roomFelt([[-0.5, 2.45], [-0.4, 2.45], [-0.3, 2.45]], aisleTaken, 1, 1, 0.005)
      expect(room[1]).toBeCloseTo(AISLE[0].z0 - 2.45, 2)
    })
    and('兩邊都沒東西：Infinity', () => { expect(roomFelt([[0.5, 1.0], [0.5, 1.1]], aisleTaken, 1, 0.3, 0.02)[0]).toBe(Infinity) })
  })
})

// (item 1646) by the shoe cupboard in the way in's genkan, the first counter's frame turned flat: x along the wall toward the door, z out from the wall.
// The cupboard against it from 0 to 1 along, its front 0.37 out; his way along the aisle 0.62 out, over toward the wall to the door's middle line
// (0.45 out) past the cupboard's end, along that out through the door (the doorway, held as it is)
const CUPBOARD: WallBox[] = [{ a0: 0, a1: 1, front: 0.37 }]
const PAST: P[] = [[-1, 0.62], [0.8, 0.62], [1.25, 0.45], [2, 0.45]]
/** how far (x, z) is from what stands against the wall: a box from the wall out to its front */
const offBox = (b: WallBox, [x, z]: P) => { const d = x < b.a0 ? b.a0 - x : x > b.a1 ? x - b.a1 : 0; return z >= b.front ? Math.hypot(d, z - b.front) : d }
/** his lower body's half where the cupboard is, and a centimetre */
const KEEP = 0.19

feature('進出玄關：路離鞋櫃正面和轉角都留他一個身寬（第 1646 項）', () => {
  scenario('從走道斜進門口那段經過鞋櫃角：繞著它的角走，不切進去', ({ given, when, then, and }) => {
    given('原本的路斜過鞋櫃那頭的角，最近只有 ' + Math.min(...evenly(PAST, 0.005).map((p) => offBox(CUPBOARD[0], p))).toFixed(2), () => {
      expect(Math.min(...evenly(PAST, 0.005).map((p) => offBox(CUPBOARD[0], p)))).toBeLessThan(KEEP)
    })
    when('照鞋櫃的位置重新鋪，門口那段（最後 0.75）照原樣', (w) => { w.way = skirtWall(PAST, CUPBOARD, KEEP, 0.01, [0, 0.75]) })
    then('一路上每一點離鞋櫃（正面、角）都至少那麼遠', (w) => {
      for (const p of evenly(w.way as P[], 0.005)) expect(offBox(CUPBOARD[0], p), `走到 ${p[0].toFixed(3)}`).toBeGreaterThanOrEqual(KEEP - 1e-3)
    })
    and('起點、終點、門口那段都照原樣', (w) => {
      const way = w.way as P[]
      expect(way[0]).toEqual(PAST[0]); expect(way[way.length - 1]).toEqual(PAST[PAST.length - 1])
      for (const p of evenly(w.way as P[], 0.01)) if (p[0] >= 1.26) expect(p[1]).toBeCloseTo(0.45, 6)
    })
    and('只往離牆的方向挪，挪的只是從走道上那個轉彎斜向門口的那一段', (w) => {
      const before = (x: number) => (x <= 0.8 ? 0.62 : x <= 1.25 ? 0.62 - ((x - 0.8) * 0.17) / 0.45 : 0.45)
      for (const p of evenly(w.way as P[], 0.01)) {
        expect(p[1], `走到 ${p[0].toFixed(3)}`).toBeGreaterThanOrEqual(before(p[0]) - 1e-6)
        if (p[0] <= 0.8 || p[0] >= 1.25) expect(p[1], `走到 ${p[0].toFixed(3)}`).toBeCloseTo(before(p[0]), 6)
      }
    })
    and('路變長不到 1 公分；那段一路只往牆那邊轉、不左右折，最急的轉彎（三十公分內）不到 35 度（原來 21 度）', (w) => {
      const way = w.way as P[]
      expect(lengthOf(way) - lengthOf(PAST)).toBeLessThan(0.01)
      way.forEach((p, i) => {
        if (i === 0 || i === way.length - 1 || p[0] < 0.8 - 1e-6 || p[0] > 1.25 - 1e-6) return
        const [u, v] = [way[i - 1], way[i + 1]]
        expect((p[0] - u[0]) * (v[1] - p[1]) - (p[1] - u[1]) * (v[0] - p[0]), `走到 ${p[0].toFixed(3)}`).toBeLessThanOrEqual(1e-12)
      })
      expect(sharpest(PAST)).toBeLessThan(21)
      expect(sharpest(way)).toBeLessThan(35)
    })
  })

  scenario('門口那段沒留、路就停在鞋櫃角旁：一樣繞著角走到原來的終點', ({ when, then, and }) => {
    const END: P[] = PAST.slice(0, 3)
    when('照鞋櫃的位置重新鋪，什麼都不留', (w) => { w.way = skirtWall(END, CUPBOARD, KEEP, 0.01) })
    then('一路上每一點離鞋櫃都至少那麼遠，起點終點照舊', (w) => {
      const way = w.way as P[]
      for (const p of evenly(way, 0.005)) expect(offBox(CUPBOARD[0], p), `走到 ${p[0].toFixed(3)}`).toBeGreaterThanOrEqual(KEEP - 1e-3)
      expect(way[0]).toEqual(END[0]); expect(way[way.length - 1]).toEqual(END[2])
    })
    and('從走道上那個轉彎到終點一路只往牆那邊轉，點也不多', (w) => {
      const way = w.way as P[]
      way.forEach((p, i) => {
        if (i === 0 || i === way.length - 1 || p[0] < 0.8 - 1e-6) return
        const [u, v] = [way[i - 1], way[i + 1]]
        expect((p[0] - u[0]) * (v[1] - p[1]) - (p[1] - u[1]) * (v[0] - p[0]), `走到 ${p[0].toFixed(3)}`).toBeLessThanOrEqual(1e-12)
      })
      expect(way.length).toBeLessThan(20)
    })
  })

  // (the genkan as tests/e2e/_dump1646.mjs dumped it, 12-19, and as his way went round it (_trips1646): along the wall, out to the street from the
  // doorway's middle; out from the north wall, 0.498 from it. The shoe cupboard as measured for him, below its top: his way round it went round a
  // corner 0.234 from the middle toward the wall, 0.052 toward the street (the doors' own faces 0.24, their end 0.051). His way from the aisle's corner
  // (1.5 in, 0.105 off the middle) to the doorway's middle, on to the door's way 0.014 south of its middle in its frame, 0.37 out. The south door leaf
  // slid open, its edge where his head goes by 0.131 south of the middle, 0.387 out)
  const SHOE: WallBox[] = [{ a0: -0.803, a1: 0.052, front: 0.498 - 0.234 }], DOORS: WallBox = { a0: -0.803, a1: 0.051, front: 0.498 - 0.24 }
  const LEAF: P = [0.387, 0.498 + 0.131], WAY: P[] = [[-1.5, 0.603], [0, 0.498], [0.37, 0.363]]
  const offLeaf = (p: P) => Math.hypot(p[0] - LEAF[0], p[1] - LEAF[1])
  const turnAt = (way: P[], i: number) => { const [u, p, v] = [way[i - 1], way[i], way[i + 1]]; return (p[0] - u[0]) * (v[1] - p[1]) - (p[1] - u[1]) * (v[0] - p[0]) }
  scenario('量到的鞋櫃與拉開的南邊門扇：繞過鞋櫃的角，再從它和門扇邊中間穿過去接上門口那條線', ({ given, when, then, and }) => {
    given('只繞鞋櫃（留 0.233），離南邊門扇邊最近只有 ' + Math.min(...evenly(skirtWall(WAY, SHOE, 0.233, 0.01), 0.005).map(offLeaf)).toFixed(3) + '，比他頭往那邊伸的 0.254 近', () => {
      expect(Math.min(...evenly(skirtWall(WAY, SHOE, 0.233, 0.01), 0.005).map(offLeaf))).toBeLessThan(0.254)
    })
    when('門扇邊也留 0.256，從兩個中間穿過去', (w) => {
      w.leaf = threadPost(WAY[2], SHOE, 0.233, LEAF, 0.256, 0.01)
      w.way = skirtWall([...WAY.slice(0, 2), ...(w.leaf as P[]), WAY[2]], SHOE, 0.233, 0.01)
    })
    then('一路上每一點離鞋櫃至少 0.233、離它門的角 0.239 以上（他肚子側邊 0.236），離門扇邊至少 0.256，起點終點照舊', (w) => {
      const way = w.way as P[]
      expect((w.leaf as P[]).length).toBeGreaterThan(1)
      for (const p of evenly(way, 0.005)) {
        expect(offBox(SHOE[0], p), `走到 ${p[0].toFixed(3)}`).toBeGreaterThanOrEqual(0.233 - 1e-3)
        expect(offBox(DOORS, p), `走到 ${p[0].toFixed(3)}`).toBeGreaterThan(0.239)
        expect(offLeaf(p), `走到 ${p[0].toFixed(3)}`).toBeGreaterThanOrEqual(0.256 - 1e-3)
      }
      expect(way[0]).toEqual(WAY[0]); expect(way[way.length - 1]).toEqual(WAY[2])
    })
    and('繞鞋櫃那段只往牆那邊轉，穿過去以後只往門扇那邊轉；路只長 2 公分以內', (w) => {
      const way = w.way as P[], first = way.findIndex((p) => p[0] === (w.leaf as P[])[0][0] && p[1] === (w.leaf as P[])[0][1])
      expect(first).toBeGreaterThan(2)
      for (let i = 2; i < first; i++) expect(turnAt(way, i), `第 ${i} 點`).toBeLessThanOrEqual(1e-12)
      for (let i = first; i < way.length - 1; i++) expect(turnAt(way, i), `第 ${i} 點`).toBeGreaterThanOrEqual(-1e-12)
      expect(lengthOf(way) - lengthOf(WAY)).toBeLessThan(0.02)
    })
  })

  scenario('門扇邊離得夠遠、站得太近、或兩個中間沒空間：不另外繞', ({ then, and }) => {
    then('門口那條線再往北，只繞鞋櫃也離門扇邊夠遠', () => {
      expect(threadPost([0.37, 0.31], SHOE, 0.233, LEAF, 0.256, 0.01)).toEqual([])
    })
    and('門扇邊和鞋櫃中間放不下他（兩邊加起來超過它們的距離）', () => {
      expect(threadPost(WAY[2], SHOE, 0.233, LEAF, 0.265, 0.01)).toEqual([])
    })
    and('沒量到鞋櫃', () => { expect(threadPost(WAY[2], [], 0.233, LEAF, 0.256, 0.01)).toEqual([]) })
  })

  scenario('離得夠遠就照原路走；沒有擺設也照原路', ({ then, and }) => {
    then('一路都離鞋櫃夠遠', () => {
      const way: P[] = [[-1, 0.62], [2, 0.62]]
      expect(skirtWall(way, CUPBOARD, KEEP, 0.01)).toEqual(way)
    })
    and('沒量到靠牆的擺設', () => { expect(skirtWall(PAST, [], KEEP, 0.01)).toEqual(PAST) })
  })
})
