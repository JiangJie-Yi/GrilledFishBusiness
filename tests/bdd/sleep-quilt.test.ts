import { readFileSync } from 'node:fs'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import {
  CHEST_BY_BREATH, FOLD, HANDS, LAP, OVER_OWNER, OVER_STAFF, QUILT, SHAKE, coverSat, creaseAt, edgeShort, foldsOf, handOn, holdsAfter, layQuilt, letOut, newQuilt, quiltSway,
  shoulderRock, slipOf, stirOf, type QuiltOver, type QuiltPose,
} from '@/game/staff/sleepQuilt'
import { FLOOR_FAR, FUTON, FUTON_ROOM, GRILL_COUNTERS, seatsOf } from '@/shops/grill/bar'
import { BASES } from '@/shops/grill/edit'
import { PEOPLE_SCALE } from '@/shops/grill/guestbar/fixedSizes'
// @ts-expect-error (a plain script, no types of its own)
import { quiltFlat } from '../../scripts/quilt-flat.mjs'

// (item 2030, the owner's 「棉被會蓋到鬍子以上一點，會比較有可愛感。」「這邊怪怪的，應該會看到身體。」「搖醒老闆的時候，棉被被拉動的樣子很怪。」) in place of item
// 1398's (to his chin) and item 1675's (his moustache out)

// ---- measured in the game, in the futon's own units (his bones' places, tests/e2e/_q2030.mjs outside git)
/** him asleep on his back: how high he comes (z along the futon; then 0, 0.08, 0.16, 0.2 out to either side of his middle), his breath in and out */
const BREATH_IN = [[0.3, 0.388, 0.347, 0, 0], [0.36, 0.48, 0.464, 0.39, 0], [0.42, 0.505, 0.491, 0.432, 0.351], [0.48, 0.525, 0.51, 0.462, 0.402], [0.54, 0.53, 0.516, 0.468, 0.414],
  [0.6, 0.526, 0.512, 0.458, 0.4], [0.66, 0.522, 0.508, 0.445, 0.372], [0.72, 0.501, 0.485, 0.411, 0.347], [0.78, 0.503, 0.495, 0.422, 0]]
const BREATH_OUT = [[0.3, 0.364, 0.321, 0, 0], [0.36, 0.451, 0.433, 0.357, 0], [0.42, 0.475, 0.461, 0.397, 0.291], [0.48, 0.495, 0.479, 0.428, 0.373], [0.54, 0.5, 0.486, 0.437, 0.378],
  [0.6, 0.497, 0.482, 0.423, 0.351], [0.66, 0.493, 0.479, 0.412, 0.351], [0.72, 0.474, 0.457, 0.382, 0], [0.78, 0.476, 0.464, 0.375, 0]]
/** one of the staff asleep upstairs, the same way */
const STAFF = [[0.18, 0.243, 0.206, 0, 0], [0.24, 0.322, 0.306, 0.234, 0], [0.3, 0.344, 0.33, 0.272, 0.184], [0.36, 0.359, 0.347, 0.292, 0.238], [0.42, 0.362, 0.35, 0.299, 0.246],
  [0.48, 0.351, 0.337, 0.28, 0.21], [0.54, 0.339, 0.325, 0.265, 0.238], [0.6, 0.319, 0.301, 0.303, 0.238], [0.66, 0.298, 0.278, 0.335, 0.302], [0.72, 0.341, 0.328, 0.34, 0.315]]
const OUT = [0, 0.08, 0.16, 0.2]
/** his face as he turns it on his pillow: which way it is and his body rolled with it (rad), his breath's rise; his nose (its middle across, its lower end and its top
 * along); his moustache pressed down (staff/Boss's TACHE), its two halves: x from, x to, how high, z from, z to */
const FACES = [
  { name: '朝房間側睡', face: 0.54, roll: 0, heave: -0.012, nose: [0.14, 0.858, 0.927], tache: [[0.098, 0.13, 0.529, 0.82, 0.845], [0.13, 0.161, 0.509, 0.821, 0.849]] },
  { name: '側睡、吸飽氣', face: 0.55, roll: 0, heave: 0.015, nose: [0.145, 0.856, 0.926], tache: [[0.102, 0.134, 0.556, 0.822, 0.847], [0.135, 0.167, 0.535, 0.823, 0.851]] },
  { name: '翻身翻到底', face: 0.74, roll: 0.3, heave: -0.007, nose: [0.173, 0.862, 0.931], tache: [[0.13, 0.161, 0.511, 0.824, 0.848], [0.158, 0.188, 0.485, 0.825, 0.854]] },
  { name: '翻到另一邊', face: -0.54, roll: -0.3, heave: -0.012, nose: [-0.129, 0.858, 0.927], tache: [[-0.15, -0.119, 0.511, 0.82, 0.848], [-0.118, -0.087, 0.531, 0.82, 0.844]] },
  { name: '臉朝上', face: 0, roll: -0.15, heave: -0.005, nose: [0.005, 0.852, 0.921], tache: [[-0.031, 0.003, 0.559, 0.816, 0.843], [0.008, 0.042, 0.559, 0.816, 0.843]] },
]
/** his mittens beside him: the outermost and the highest of them, his breath in */
const MITTS = [[0.315, 0.225, 0.52], [0.275, 0.266, 0.52], [-0.323, 0.225, 0.52], [-0.275, 0.266, 0.52]]
/** the staff's nose, its lower end along (z) */
const STAFF_NOSE = 0.77
/** half how thick the quilt is there, at the least (blender/futon.py's) */
const HALF = 0.012

// ---- the quilt as it lies, finely
const V = Array.from({ length: 67 }, (_, i) => (i / 66) * QUILT.long), A = Array.from({ length: 49 }, (_, i) => -1 + i / 24), C = A.length, R = V.length
const pose = (p: Partial<QuiltPose> = {}): QuiltPose => ({ ...newQuilt(), turned: 1, ...p })
const laid = (p: Partial<QuiltPose> = {}, over: QuiltOver = OVER_OWNER) => { const P = new Float64Array(R * C * 3); layQuilt(pose(p), over, V, A, P); return P }
const far = (P: Float64Array, a: number, b: number) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2])
/** how high its top is over a place on the futon; none of it over it: null */
function topAt(P: Float64Array, x: number, z: number) {
  let top: number | null = null
  for (let j = 0; j + 1 < R; j++) for (let i = 0; i + 1 < C; i++) for (const [a, b, c] of [[j * C + i, j * C + i + 1, (j + 1) * C + i], [j * C + i + 1, (j + 1) * C + i + 1, (j + 1) * C + i]]) {
    const ax = P[a * 3], az = P[a * 3 + 2], bx = P[b * 3], bz = P[b * 3 + 2], cx = P[c * 3], cz = P[c * 3 + 2]
    if (x < Math.min(ax, bx, cx) || x > Math.max(ax, bx, cx) || z < Math.min(az, bz, cz) || z > Math.max(az, bz, cz)) continue
    const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az), u = ((bx - x) * (cz - z) - (cx - x) * (bz - z)) / area, v = ((cx - x) * (az - z) - (ax - x) * (cz - z)) / area, w = 1 - u - v
    if (u < -1e-9 || v < -1e-9 || w < -1e-9) continue
    const y = u * P[a * 3 + 1] + v * P[b * 3 + 1] + w * P[c * 3 + 1] + HALF
    if (top === null || y > top) top = y
  }
  return top
}
/** its edge (its row by his face): where along the futon it is, `x` across */
function edgeAt(P: Float64Array, x: number) {
  for (let i = (R - 1) * C; i + 1 < R * C; i++) { const a = P[i * 3], b = P[i * 3 + 3]; if (x >= a && x <= b) return P[i * 3 + 2] + ((x - a) / (b - a)) * (P[i * 3 + 5] - P[i * 3 + 2]) }
  return NaN
}
/** how long it is along a column of its own (`i`), from row `a` to `b` */
const longAt = (P: Float64Array, i: number, a = 0, b = R - 1) => { let s = 0; for (let j = a; j < b; j++) s += far(P, j * C + i, (j + 1) * C + i); return s }
const MID = (C - 1) / 2
/** what's in a model's file (its JSON) */
const glb = (name: string) => { const b = readFileSync(new URL(`../../public/models/${name}.glb`, import.meta.url)); return JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))) }
/** the boxes of what's named so in a model, and of all under it (each its own points': none of those asked for is moved or turned) */
type Box = { min: number[]; max: number[] }
function boxes(j: ReturnType<typeof glb>, name: RegExp): Box[] {
  const of = (n: { children?: number[]; mesh?: number }): Box[] => [...(n.mesh === undefined ? [] : j.meshes[n.mesh].primitives.map((p: { attributes: { POSITION: number } }) => j.accessors[p.attributes.POSITION])), ...(n.children ?? []).flatMap((c) => of(j.nodes[c]))]
  const found = j.nodes.filter((n: { name: string }) => name.test(n.name)).flatMap(of)
  expect(found.length, String(name)).toBeGreaterThan(0)
  return found
}
/** how much its edge's strip is turned from one place across it to the next, at the most (rad; an even fold: little; over it on one side of a place and beside it on the other, twisted there: a
 * third of the way round and more) */
function twist(P: Float64Array) {
  const way = (i: number) => { const e = (R - 1) * C + i, f = (R - 4) * C + i, l = far(P, e, f); return [0, 1, 2].map((k) => (P[e * 3 + k] - P[f * 3 + k]) / l) }
  let most = 0
  for (let i = 0; i + 1 < C; i++) { const a = way(i), b = way(i + 1); most = Math.max(most, Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) }
  return most
}
/** three shakes half a second apart, `t` s after the first: how long ago each was (those to come: none) */
const shaken = (t: number, n = 3) => { const ago = Array.from({ length: n }, (_, i) => t - i * 0.5).filter((x) => x >= 0); return [...Array(3 - ago.length).fill(Infinity), ...ago] as number[] }

feature('老闆睡覺的棉被：蓋到鼻子下、看得到身體、搖醒時像一床真的被子（第 2030 項）', () => {
  scenario('睡著時整個鬍子都在被子裡，被子邊停在鼻子下面一點點，鼻子以上都露出來', ({ given, then, and }) => {
    given('他蓋著被子睡著：側著睡、翻身、臉朝上、吸氣', (w) => { w.all = FACES.map((f) => ({ ...f, P: laid(f) })) })
    then('鬍子從左到右、從上到下都蓋在被子下，沒有穿出來', (w) => {
      for (const f of w.all) for (const [x0, x1, y, z0, z1] of f.tache) for (const x of [x0, x1]) for (const z of [z0, z1]) {
        const top = topAt(f.P, x, z)
        expect(top, `${f.name} ${x},${z}`).not.toBeNull()
        if (x === x0 ? x0 > 0 || f.face === 0 : x1 < 0 || f.face === 0) expect(top!, `${f.name} ${x},${z}`).toBeGreaterThan(y - 0.012)
      }
    })
    and('被子邊就在鼻子下緣（差不到 2 公分的比例），不是停在下巴', (w) => { for (const f of w.all) { expect(Math.abs(edgeAt(f.P, f.nose[0]) - f.nose[1]), f.name).toBeLessThan(0.022) } })
    and('被子沒有任何一處蓋到眼睛、額頭（不超過鼻子的一半高）', (w) => {
      for (const f of w.all) { let most = 0; for (let i = 2; i < f.P.length; i += 3) most = Math.max(most, f.P[i]); expect(most, f.name).toBeLessThan((f.nose[1] + f.nose[2]) / 2) }
    })
  })

  scenario('從側面看得到他的身體：被子邊從臉頰兩側斜斜往下、貼到墊被，不是一面直直的白牆', ({ given, then, and }) => {
    given('他蓋著被子睡著', (w) => { w.P = laid({ face: 0.54 }) })
    then('兩側的被子邊比鼻子下面往腳的方向退了兩成多（肩膀、睡衣露在頭跟被子中間）', (w) => {
      const nose = edgeAt(w.P, 0.14)
      for (const i of [(R - 1) * C, R * C - 1]) expect(nose - w.P[i * 3 + 2]).toBeGreaterThan(0.18)
    })
    and('臉頰兩側，肩膀的位置沒有被蓋住', (w) => { for (const x of [0.3, -0.3]) expect(topAt(w.P, x, 0.77)).toBeNull() })
    and('被子邊的兩角貼在墊被上，不是懸在半空', (w) => { for (const i of [(R - 1) * C, R * C - 1]) expect(w.P[i * 3 + 1]).toBeLessThan(QUILT.rest + 0.005) })
    and('越往下越往後退，從臉頰到墊被一路都沒有往回', (w) => {
      for (let i = MID + 14; i < C - 1; i++) { const k = ((R - 1) * C + i) * 3; expect(w.P[k + 5]).toBeLessThanOrEqual(w.P[k + 2] + 1e-6); expect(w.P[k + 4]).toBeLessThan(w.P[k + 1] + 1e-6) }
    })
  })

  scenario('呼吸、被搖得抬起頭肩時，身體和手都在被子底下，沒有穿出來', ({ then, and }) => {
    // (as high as they are, and how far off over them: under its top by its thickness at the least)
    const under = (rows: number[][], P: Float64Array, name: string, on = (z: number, y: number) => [z, y]) => {
      for (const [z, ...ys] of rows) ys.forEach((y, i) => { if (y) for (const s of [1, -1]) { const [Z, Y] = on(z, y), top = topAt(P, s * OUT[i], Z); expect(top, `${name} z ${z} x ${s * OUT[i]}`).not.toBeNull(); expect(top! - Y, `${name} z ${z} x ${s * OUT[i]}`).toBeGreaterThan(0) } })
    }
    then('吸飽、吐完，胸口、肚子、下巴都在被子底下', () => { under(BREATH_IN, laid({ heave: CHEST_BY_BREATH * 0.02 }), '吸'); under(BREATH_OUT, laid({ heave: -CHEST_BY_BREATH * 0.02 }), '吐') })
    and('放在身體兩側的手也是', () => { const P = laid({ heave: CHEST_BY_BREATH * 0.02 }); for (const [x, y, z] of MITTS) expect(topAt(P, x, z)!, `${x}`).toBeGreaterThan(y) })
    and('被搖得抬起一點頭肩時，被子跟著一起抬', () => {
      const sit = 0.1, [wz, wy] = OVER_OWNER.waist, P = laid({ sit })
      under(BREATH_OUT.filter((r) => r[0] > 0.5 && r[0] < 0.7), P, '抬', (z, y) => [wz + (z - wz) * Math.cos(sit) - (y - wy) * Math.sin(sit), wy + (z - wz) * Math.sin(sit) + (y - wy) * Math.cos(sit)])
    })
    and('也不是蓋得老高：離身體最高的地方不到 8 公分的比例', () => {
      const P = laid()
      for (const [z, y] of BREATH_IN.filter((r) => r[0] > 0.4)) expect(topAt(P, 0, z)! - y).toBeLessThan(0.07)
    })
  })

  scenario('搖醒、呼吸、翻身的時候，被子不會像風琴一樣壓縮或拉長（印在上面的花紋不變形）', ({ given, then, and }) => {
    given('他睡著時被子的長度', (w) => { w.P = laid({ face: 0.54 }); w.long = [0, 0.25, 0.5].map((a) => longAt(w.P, MID + Math.round(a * 24))) })
    then('吸氣、翻身、連搖三下的每 0.05 秒，中間和兩側都一樣長（差不到 5%，是那道皺褶用掉的；以前搖一下短了 28%）', (w) => {
      const all: Partial<QuiltPose>[] = [{ face: 0.54, heave: 0.017 }, { face: 0.54, heave: -0.017 }, { face: 0.3 }]
      for (let t = 0; t <= 4.5; t += 0.05) { const s = shaken(t); all.push({ face: 0.54, slip: slipOf(s), shakes: s.map((x) => (x > SHAKE.over ? Infinity : x)) }) }
      for (const p of all) { const P = laid(p); [0, 0.25, 0.5].forEach((a, i) => expect(Math.abs(longAt(P, MID + Math.round(a * 24)) / w.long[i] - 1), JSON.stringify(p)).toBeLessThan(0.05)) }
    })
    and('滑下去的時候是整床一起滑：腳那端也往下滑一樣多，垂到墊被外的地上', () => {
      const a = laid(), b = laid({ slip: 0.08 }), at = (P: Float64Array, j: number) => P[(j * C + MID) * 3 + 2]
      expect(at(a, 6) - at(b, 6)).toBeGreaterThan(0.05); expect(at(a, 0) - at(b, 0)).toBeGreaterThan(0.045)
      expect(b[MID * 3 + 1]).toBeLessThan(a[MID * 3 + 1] - 0.04)
    })
    and('兩個角也只垂到地上，不會陷進地板', () => { for (const slip of [0.04, 0.08, SHAKE.most]) { const P = laid({ slip }); for (let i = 0; i < C; i++) expect(P[i * 3 + 1], `滑 ${slip} 第 ${i} 欄`).toBeGreaterThan(0.015) } })
  })

  scenario('搖一下：肩膀先動，被子晚一點跟上，越靠腳越晚，越來越小，停得住', ({ given, then, and }) => {
    /** when something's at its furthest */
    const furthest = (f: (t: number) => number) => { let at = 0; for (let t = 0; t < SHAKE.over; t += 0.002) if (Math.abs(f(t)) > Math.abs(f(at))) at = t; return at }
    given('搖了他一下', (w) => { w.at = [shoulderRock, (t: number) => quiltSway(t, 0.68), (t: number) => quiltSway(t, 0.5), (t: number) => quiltSway(t, 0.25)].map(furthest) })
    then('肩膀、胸口的被子、肚子的被子、腳那邊的被子，依序晃到最遠', (w) => { for (let i = 1; i < w.at.length; i++) expect(w.at[i]).toBeGreaterThan(w.at[i - 1] + 0.02) })
    and('蓋在臉上的那一段不慢半拍，跟臉一起動一樣多，臉頰才不會從被子裡穿出來', () => {
      for (let t = 0; t < SHAKE.over; t += 0.01) expect(quiltSway(t, 1)).toBeCloseTo(SHAKE.sway * OVER_OWNER.edge * shoulderRock(t), 9)
    })
    and('肩膀 0.1 秒內就動了，最慢的地方也在半秒內跟上', (w) => { expect(w.at[0]).toBeLessThan(0.1); expect(w.at.at(-1)).toBeLessThan(0.5) })
    and('一秒後晃動剩不到一成，搖完 1.4 秒全部停下', () => {
      const most = (f: (t: number) => number, a: number, b: number) => { let m = 0; for (let t = a; t < b; t += 0.005) m = Math.max(m, Math.abs(f(t))); return m }
      for (const f of [shoulderRock, (t: number) => quiltSway(t, 0.9), (t: number) => quiltSway(t, 0.3)]) expect(most(f, 1, 1.4)).toBeLessThan(0.1 * most(f, 0, 1))
      expect(Math.abs(shoulderRock(SHAKE.over))).toBe(0)
    })
  })

  scenario('一道皺褶從肩膀往腳傳過去，一路變小，到腳就平了', ({ given, then, and }) => {
    const ridge = (t: number) => { let at = 0, high = 0; for (let v = 0; v <= 1; v += 0.005) { const h = creaseAt(t, v); if (h > high) { high = h; at = v } } return { at, high } }
    given('搖了他一下', (w) => { w.run = Array.from({ length: 16 }, (_, i) => ridge(0.1 + i * 0.05)) })
    then('皺褶從肩膀那頭開始，每一刻都比上一刻更靠近腳', (w) => { expect(w.run[0].at).toBeGreaterThan(0.6); for (let i = 1; i < w.run.length; i++) if (w.run[i].high > 1e-3) expect(w.run[i].at).toBeLessThan(w.run[i - 1].at) })
    and('起來以後越來越低', (w) => { for (let i = 2; i < w.run.length; i++) expect(w.run[i].high).toBeLessThanOrEqual(w.run[i - 1].high + 1e-9) })
    and('傳完就平了，被子上什麼都不留', () => { expect(ridge(SHAKE.late + SHAKE.run).high).toBe(0); expect(ridge(SHAKE.over).high).toBe(0) })
  })

  scenario('每搖一下被子邊往下滑一點；停手以後，他閉著眼伸手把被子拉回鼻子下，再睡五分鐘', ({ given, then, and }) => {
    given('連搖他三下，每下隔半秒', (w) => { w.slip = (t: number) => slipOf(shaken(t)) })
    then('一下比一下滑得低，露出鼻子下的鬍子，但滑不過胸口', (w) => {
      const [a, b, c] = [0.45, 0.95, 1.45].map(w.slip) as number[]
      expect(a).toBeGreaterThan(0.025); expect(b).toBeGreaterThan(a + 0.02); expect(c).toBeGreaterThan(b); expect(c).toBeLessThanOrEqual(SHAKE.most)
    })
    and('拉之前手已經在被子邊上了，拉完才放開', () => {
      expect(holdsAfter(SHAKE.rest - HANDS.reach + 0.01)).toBe(true)
      for (let t = SHAKE.rest; t <= SHAKE.rest + SHAKE.pull; t += 0.05) expect(holdsAfter(t)).toBe(true)
      expect(holdsAfter(SHAKE.rest + SHAKE.pull + 0.2)).toBe(false)
      expect(holdsAfter(Infinity)).toBe(false)
    })
    and('拉完被子回到鼻子下，頭肩也躺回去', (w) => {
      const end = 1 + SHAKE.rest + SHAKE.pull
      expect(w.slip(end)).toBe(0)
      expect(edgeShort(pose({ slip: w.slip(end) }))).toBeCloseTo(0, 6)
      expect(stirOf(shaken(end))).toBe(0)
    })
    and('一路都沒有突然跳一下（每 1/60 秒動不到 1 公分的比例）', (w) => { for (let t = 0; t < 3.5; t += 1 / 60) expect(Math.abs(w.slip(t + 1 / 60) - w.slip(t))).toBeLessThan(0.009) })
  })

  scenario('他的手從被子底下繞過被子邊、搭到上面，不會穿過被子', ({ given, then, and }) => {
    given('他睡著，手放在身體兩側', (w) => { w.p = pose({ face: 0.54, slip: 0.06 }); w.P = laid({ face: 0.54, slip: 0.06 }) })
    then('一路上手心離被子至少一個手掌厚的一半', (w) => {
      for (const side of [1, -1]) for (let k = 0; k <= 1.0001; k += 0.05) {
        const h = handOn(w.p, OVER_OWNER, k, side)
        let least = 9
        for (let i = 0; i < R * C; i++) least = Math.min(least, Math.hypot(w.P[i * 3] - h.x, w.P[i * 3 + 1] - h.y, w.P[i * 3 + 2] - h.z))
        expect(least, `${side} ${k}`).toBeGreaterThan(HANDS.off * 0.7)
      }
    })
    and('睡前自己拉被子上來時，手抓著被子邊一起上來，也沒有穿過手', () => {
      for (const side of [1, -1]) for (let up = 0.7; up <= 1.0001; up += 0.02) {
        const p = { up, turned: 0, face: 0.54 }, P = laid(p), h = handOn(pose(p), OVER_OWNER, 1, side)
        let least = 9
        for (let i = 0; i < R * C; i++) least = Math.min(least, Math.hypot(P[i * 3] - h.x, P[i * 3 + 1] - h.y, P[i * 3 + 2] - h.z))
        expect(least, `${side} ${up}`).toBeGreaterThan(HANDS.off * 0.7)
      }
    })
    and('最後搭在被子邊上（離邊不到半個手掌），在下巴外側、肩膀前面', (w) => {
      for (const side of [1, -1]) {
        const h = handOn(w.p, OVER_OWNER, 1, side)
        let least = 9
        for (let i = (R - 1) * C; i < R * C; i++) least = Math.min(least, Math.hypot(w.P[i * 3] - h.x, w.P[i * 3 + 1] - h.y, w.P[i * 3 + 2] - h.z))
        expect(least).toBeLessThan(0.1)
        expect(h.x * side).toBeGreaterThan(0.25); expect(h.x * side).toBeLessThan(0.4); expect(h.z).toBeGreaterThan(0.6)
      }
    })
  })

  scenario('真的醒了坐起來：被子從臉上往下翻、翻到腿上，看得到白色的裡子，不是整條縮短', ({ given, then, and }) => {
    given('他掀開被子坐起來', (w) => { w.at = (back: number, up: number) => { const c = coverSat(back, up); return { c, P: laid({ up: c, sit: LAP.sat * up }) } } })
    then('先掀到胸口，坐起來的時候滑到腿上，一路只往下', (w) => {
      expect(coverSat(0, 0)).toBe(1)
      expect(coverSat(1, 1)).toBeCloseTo(LAP.up, 9)
      let was = 1
      for (let i = 0; i <= 20; i++) { const { c } = w.at(Math.min(1, i / 9), Math.max(0, (i - 9) / 11)); expect(c).toBeLessThanOrEqual(was + 1e-9); was = c }
    })
    and('翻過去的那段是原來的長度，摺在上面，裡子朝上', () => {
      const p = { up: 0.55 }, P = laid(p)
      foldsOf(pose(p))
      const back = V.findIndex((v) => v > FOLD.back + 3 * QUILT.soft), n = R - 1 - back
      expect(n).toBeGreaterThan(4)
      expect(longAt(P, MID, back)).toBeCloseTo(V[R - 1] - V[back], 1)
      // (its edge nearer his feet than where it's folded, and over the rest of it: so its under side's up)
      expect(P[((R - 1) * C + MID) * 3 + 2]).toBeLessThan(P[(back * C + MID) * 3 + 2])
      const under = topAt(P, 0, P[((R - 1) * C + MID) * 3 + 2])!
      expect(under - HALF).toBeCloseTo(P[((R - 1) * C + MID) * 3 + 1], 2)
    })
    and('掀開時整條邊一起翻過來，一路翻到兩側碰到墊被的地方，不會在半腰扭成一團', (w) => {
      for (let i = 0; i <= 40; i++) expect(twist(w.at(Math.min(1, i / 17), Math.max(0, (i - 17) / 23)).P), `${i}`).toBeLessThan(0.7)
      const { P } = w.at(0.4, 0), hem = (R - 1) * C
      expect(P[hem * 3 + 1]).toBeGreaterThan(topAt(P, P[hem * 3] * 0.98, P[hem * 3 + 2])! - HALF - 0.02)
    })
    and('越掀露出的白裡越多', () => { let was = 0; for (const up of [0.8, 0.65, 0.5, 0.35, LAP.up]) { foldsOf(pose({ up })); const over = QUILT.long - FOLD.back; expect(over).toBeGreaterThan(was); was = over } })
    and('坐好以後被子在腰以下，蓋著腿', (w) => { const { P } = w.at(1, 1); let far = 0; for (let i = 2; i < P.length; i += 3) far = Math.max(far, P[i]); expect(far).toBeLessThan(0.66); expect(far).toBeGreaterThan(OVER_OWNER.waist[0]) })
    and('他的手扶著翻下來的那道摺一起往下，最後擱在腿上的摺上；一路都在他自己這一面，被子沒有穿過手', () => {
      for (const side of [1, -1]) {
        let was = null as null | [number, number, number]
        for (let i = 0; i <= 60; i++) {
          const up = Math.max(0, (i - 26) / 34), p = { up: coverSat(Math.min(1, i / 26), up), sit: LAP.sat * up }, P = laid(p), { x, y, z } = handOn(pose(p), OVER_OWNER, 1, side)
          let least = 9
          for (let j = 0; j < R * C; j++) least = Math.min(least, Math.hypot(P[j * 3] - x, P[j * 3 + 1] - y, P[j * 3 + 2] - z))
          expect(least, `${side} ${i}`).toBeGreaterThan(HANDS.off * 0.7)
          expect(least, `${side} ${i}`).toBeLessThan(HANDS.off * 1.5)
          if (was) expect(Math.hypot(x - was[0], y - was[1], z - was[2]), `${side} ${i}`).toBeLessThan(0.08)
          was = [x, y, z]
        }
      }
    })
  })

  scenario('鋪開、蓋上、掀開、收起來，一路都連得起來，沒有突然跳一下', ({ then, and }) => {
    const step = (at: (k: number) => Partial<QuiltPose>, most: number) => {
      let was = laid(at(0))
      for (let k = 0.01; k <= 1.0001; k += 0.01) { const P = laid(at(k)); let d = 0; for (let i = 0; i < R * C; i += 3) d = Math.max(d, far2(P, was, i)); expect(d, k.toFixed(2)).toBeLessThan(most); was = P }
    }
    const far2 = (P: Float64Array, Q: Float64Array, i: number) => Math.hypot(P[i * 3] - Q[i * 3], P[i * 3 + 1] - Q[i * 3 + 1], P[i * 3 + 2] - Q[i * 3 + 2])
    then('從腳邊的三摺拉上來蓋好', () => { step((k) => ({ up: k, turned: 0 }), 0.05) })
    and('翻下去、收回腳邊的三摺', () => { step((k) => ({ up: 1 - k, turned: 1 }), 0.09) })
    and('收回去時那條邊也是整條摺，不會扭', () => { for (let k = 0; k <= 1.0001; k += 0.04) expect(twist(laid({ up: LAP.up * (1 - k), sit: LAP.sat * (1 - k) })), k.toFixed(2)).toBeLessThan(0.7) })
    and('蓋好時、摺好時，兩種摺法是同一個樣子（換過去看不出來）', () => { for (const up of [0, 1]) { const a = laid({ up, turned: 0 }), b = laid({ up, turned: 1 }); let d = 0; for (let i = 0; i < R * C; i++) d = Math.max(d, far2(a, b, i)); expect(d, `${up}`).toBeLessThan(0.002) } })
    and('摺好時在腳邊佔不到四分之一的長度，三層疊起來不高', () => { const P = laid({ up: 0 }); for (let i = 0; i < P.length; i += 3) { expect(P[i + 2]).toBeLessThan(0.28); expect(P[i + 1]).toBeLessThan(0.15) } })
  })

  // (item 1557's 「記得睡覺的時候要選對地方，勿穿模」, with the quilt's corner in the kabuto's stand: it still was, 25 cm of its foot)
  scenario('地鋪鋪在員工門與頭盔木台中間：攤著、被搖、坐起來，被子都不會壓進旁邊的東西', ({ given, then, and }) => {
    // (the bar's units: two metres of the world's; each place of the quilt: along the wall from the door's middle, out from the wall)
    const said = (name: string, file: string) => +new RegExp(`${name} = (-?[\\d.]+)`).exec(readFileSync(new URL(`../../src/shops/grill/${file}`, import.meta.url), 'utf8'))![1]
    given('被子攤著、被搖、坐起來時，每一點在哪裡', (w) => {
      const poses: Partial<QuiltPose>[] = [{}]
      for (let t = 0; t < 2.6; t += 0.05) poses.push({ shakes: shaken(t), slip: slipOf(shaken(t)) })
      for (let i = 0; i <= 60; i++) { const up = Math.max(0, (i - 26) / 34); poses.push({ up: coverSat(Math.min(1, i / 26), up), sit: LAP.sat * up }, { up: LAP.up * (i / 60), sit: LAP.sat * (i / 60) }) }
      w.at = poses.flatMap((p) => { const P = laid(p); return Array.from({ length: R * C }, (_, i) => [Math.abs(FUTON.along) + FUTON.L / 2 - P[i * 3 + 2], FUTON.out - Math.abs(P[i * 3])]) })
    })
    given('木台靠近被子的那一側，與員工門的中線離多遠', (w) => {
      w.stand = said('KSTAND_ALONG', 'dining/staffDoor.tsx') + BASES.kabutostand[2] - Math.max(...boxes(glb('kabutostand'), /^KabutoStandBody$/).map((b) => b.max[0]))
      expect(w.stand).toBeGreaterThan(1.5)
    })
    then('被子最靠木台的那一點，離它至少 6 公分', (w) => { let far = 0; for (const [a] of w.at) far = Math.max(far, a); expect((w.stand - far) * 2).toBeGreaterThan(0.06) })
    and('員工門往這邊滑開時，門板從牆與被子中間過去，離被子至少 1 公分', (w) => {
      const panel = boxes(glb('wcDoor'), /^StaffDoorPanel$/), thick = Math.max(...panel.map((a) => -a.min[0])), half = Math.max(...panel.map((a) => a.max[2]))
      const face = said('DOOR_OUT', 'dining/wc.tsx') + thick, end = said('STAFF_SLIDE', 'dining/staffDoor.tsx') + half
      let least = 9
      for (const [a, out] of w.at) if (a < end + 0.01) least = Math.min(least, out - face)
      expect(least * 2).toBeGreaterThan(0.01)
    })
    and('另一側最近的那張椅子，拉到坐著的位置時椅腳離被子也至少 3 公分（晚上收進吧台下就更遠）', (w) => {
      const c = GRILL_COUNTERS[0], q = seatsOf(GRILL_COUNTERS)[0].stool.clone().sub(c.at)
      w.stool = { along: q.dot(c.along) / c.along.lengthSq() - said('STAFF_DOOR_AT', 'guestbar/decorTex.ts') - (c.slid ?? 0), out: q.dot(c.lay) / c.lay.lengthSq() - FLOOR_FAR }
      const past = (v: number, a: number, b: number) => Math.max(a * PEOPLE_SCALE - v, v - b * PEOPLE_SCALE, 0)
      let least = 9
      for (const { min, max } of boxes(glb('stool'), /^StoolLeg\d$/)) for (const [a, out] of w.at) least = Math.min(least, Math.hypot(past(a - w.stool.along, min[2], max[2]), past(2 * FUTON.out - out - w.stool.out, min[0], max[0])))
      expect(least * 2).toBeGreaterThan(0.03)
    })
    and('找地方時看的那一塊（對到地圖 5 公分一格）放得下：碰不到敷居、那張椅子的座面、木台', (w) => {
      const [wide, long] = [FUTON_ROOM.wide, FUTON_ROOM.long].map((v) => Math.ceil((v * 2) / 0.05 - 1e-6) * 0.025)
      expect(FUTON.out - wide).toBeGreaterThan(Math.max(...boxes(glb('wcDoor'), /^StaffDoorRail(Sill|End|Post)$/).map((b) => -b.min[0])))
      expect(FUTON.out + wide).toBeLessThan(w.stool.out - Math.max(...boxes(glb('stool'), /^StoolSeat$/).map((b) => b.max[0])) * PEOPLE_SCALE)
      expect(Math.abs(FUTON.along) + long).toBeLessThan(w.stand)
    })
    and('頭那頭也不擋到員工門（門中線兩側各留 95 公分）', () => { expect((Math.abs(FUTON.along) - FUTON.L / 2) * 2).toBeGreaterThan(0.95) })
  })
  scenario('員工睡覺也是同一套：照他們的身材，被子蓋到鼻子下面', ({ given, then, and }) => {
    given('員工在樓上睡著', (w) => { w.P = laid({}, OVER_STAFF) })
    then('被子邊停在鼻子下緣，嘴巴在被子裡', (w) => { const e = edgeAt(w.P, 0); expect(e).toBeLessThanOrEqual(STAFF_NOSE + 0.004); expect(e).toBeGreaterThan(STAFF_NOSE - 0.02) })
    and('身體沒有穿出來', (w) => { for (const [z, ...ys] of STAFF) ys.forEach((y, i) => { if (y) for (const s of [1, -1]) expect(topAt(w.P, s * OUT[i], z)! - y, `z ${z} x ${s * OUT[i]}`).toBeGreaterThan(0) }) })
    and('比老闆瘦，被子也低一截，不是撐著老闆的肚子', (w) => { expect(topAt(w.P, 0, 0.55)!).toBeLessThan(topAt(laid(), 0, 0.55)! - 0.1) })
    and('兩個人一床、沒地方放寬時，兩側少垂一截，不會壓在手臂上；中間一樣蓋著', (w) => {
      const P = laid({ short: 0.5 }, OVER_STAFF)
      expect(topAt(P, 0, 0.45)!).toBeCloseTo(topAt(w.P, 0, 0.45)!, 3)
      for (const s of [1, -1]) expect(topAt(P, s * 0.33, 0.45)! - topAt(w.P, s * 0.33, 0.45)!).toBeGreaterThan(0.08)
    })
    and('兩個人一床、被子放寬時，上面平的那一段花紋還是原來的大小，不跟著變寬；往外的花紋與白邊都不動', () => {
      // (its middle and the two places next to it, either side of it the same: roasting/quiltCloth's FLAT_TOP; let out as far as it ever is, item 1674's bedFit)
      const flat = quiltFlat(), n = 3, WIDE = 1.78, rows: number[] = flat.along.map((s: number) => s * QUILT.long), P = new Float64Array(rows.length * n * 3)
      layQuilt(pose({ slip: 0.02, short: 0.15 }), OVER_STAFF, rows, flat.across.slice(0, n), P)
      rows.forEach((_, j) => {
        const x: number[] = flat.staff.x[j], z: number[] = flat.staff.z[j], X = new Float64Array(n), Z = new Float64Array(n)
        const piece = (i: number, wide: number) => { const a = (j * n + i) * 3; return Math.hypot((P[a + 3] - P[a]) * wide, P[a + 4] - P[a + 1], P[a + 5] - P[a + 2]) }
        letOut(n, x, z, [1, 1], X, Z)
        for (let i = 0; i < n; i++) { expect(X[i]).toBeCloseTo(x[i], 9); expect(Z[i]).toBeCloseTo(z[i], 9) }
        letOut(n, x, z, [0, 1].map((i) => piece(i, WIDE) / piece(i, 1)), X, Z)
        expect([X[n - 1], Z[n - 1]]).toEqual([x[n - 1], z[n - 1]])
        // (the white over its head's edge has no print on it)
        if (rows[j] < QUILT.long - 0.101) for (const i of [0, 1]) {
          const seen = piece(i, WIDE) / Math.hypot(X[i + 1] - X[i], Z[i + 1] - Z[i]), was = piece(i, WIDE) / Math.hypot(x[i + 1] - x[i], z[i + 1] - z[i])
          expect(was, `row ${j} piece ${i}`).toBeGreaterThan(1.5)
          expect(seen, `row ${j} piece ${i}`).toBeGreaterThan(0.9); expect(seen, `row ${j} piece ${i}`).toBeLessThan(1.12)
        }
      })
    })
    and('兩側一樣斜著往下，看得到肩膀', (w) => { expect(edgeAt(w.P, 0) - w.P[(R - 1) * C * 3 + 2]).toBeGreaterThan(0.18) })
  })

  scenario('模型的版型（blender/futon_quilt.json）跟現在的蓋法一致，花紋才會是正的', ({ then, and }) => {
    then('重算一次跟檔案裡的一樣（改了蓋法要重跑 scripts/quilt-flat.mjs 與 blender/futon.py）', () => {
      const was = JSON.parse(readFileSync(new URL('../../blender/futon_quilt.json', import.meta.url), 'utf8')), now = quiltFlat()
      expect(was.across).toEqual(now.across)
      for (const who of ['owner', 'staff']) for (const k of ['x', 'z']) now[who][k].forEach((r: number[], j: number) => r.forEach((v, i) => expect(Math.abs(v - was[who][k][j][i]), `${who} ${k} ${j},${i}`).toBeLessThan(2e-3)))
    })
    and('花紋的圖只畫一半，從正中間往兩側對映，中間沒有一條白線', () => {
      const j = glb('futon')
      const kakes = j.materials.filter((m: { name: string }) => m.name.startsWith('FutonKake'))
      expect(kakes.length).toBe(3)
      for (const m of kakes) expect(j.samplers[j.textures[m.pbrMetallicRoughness.baseColorTexture.index].sampler].wrapS, m.name).toBe(33648)
    })
  })
})
