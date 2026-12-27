// (item 2021) One sack of rice's shape, whichever rice's it is and however it's made up: the model's parts (blender/ricesacks.py: the cloth and its roll in six shapes, the thread, the rice, the
// measure stood in it, the packet it's folded to) put together in one piece and mixed here, its points and the way they face, not by the graphics card: with morph targets it'd be the one thing
// in the shop drawn with a program of its own, never put in with the room's still things. Written again only as something of it changes; its ink line's on the very same points. What isn't
// there just then (the thread pulled off, the rice of one sewn up) is drawn up small inside it. Numbers only: dining/riceSacks makes the mesh, and whoever moves it says how it's made up.
import * as THREE from 'three'
import { ease } from '@/game/staff/binRound'
import { RICE_IDS, RICE_KINDS, type RiceId } from '@/data/rice'
import type { SackShape } from '@/shops/grill/kitchen/riceStore'

const SHAPES = ['Lying', 'Over', 'Shut', 'Open', 'Rolled', 'Empty'] as const
type ShapeId = (typeof SHAPES)[number]
type Points = { p: ArrayLike<number>; n: ArrayLike<number> }
/** a part as the model has it: its points at rest, and how far each of its other shapes is from that */
export type SackPart = Points & { uv: ArrayLike<number>; index: ArrayLike<number>; to: Partial<Record<ShapeId, Points>> }
/** its parts by their names in the model */
export const SACK_PARTS = ['RiceSack', 'RiceRoll', 'RiceSeam', 'RiceHeap', 'RiceMasu', 'RiceFold'] as const
export type SackModel = Record<(typeof SACK_PARTS)[number], SackPart>

/** (blender/ricesacks.py) stood, its middle's so far off the ground; lying, its underside so far below it; its mouth rolled down and its foot, from its middle; how wide it is in the body and at
 * its roll; the rice in it: its rim's and its top's height full; the measure's middle, stood in that */
export const SACK = { stands: 0.21, under: 0.05, top: 0.148, sag: 0.02, mouth: 0.1595, foot: -0.207, body: 0.146, cuff: 0.166, heap: 0.126, crown: 0.179, masu: [0.052, 0.182, 0.036] } as const
/** how big one is beside the model's: how wide, how long, and how thick it lies. The big one's twice the rice, half of it in its thickness: one a quarter longer and wider there's no room for
 * on the mat */
export type SackSize = { w: number; l: number; t: number }
const SIZES: Record<number, SackSize> = { 2: { w: 0.76, l: 0.76, t: 0.78 }, 5: { w: 0.96, l: 0.96, t: 0.97 }, 10: { w: 1.03, l: 1.08, t: 1.22 } }
export const sackSize = (kind: RiceId): SackSize => SIZES[RICE_KINDS[kind].kg]
/** the rice's as low as it goes in one stood open: how far down from full; how far its rim's turned down after it as it goes, so the rice in it's always to be seen; from how high off the ground up
 * that's the roll, moved down whole (what's under it's drawn closer); and the row of the cloth its foot ends at, how much of it there is to one of those heights */
const DOWN = 0.27, TURNS = 0.235, NECK = 0.27, FOOT_ROW = 0.15, ROW = 0.409

export const newSackShape = (): SackShape => ({ stood: 0, over: 0, pulled: 0, open: 0, rolled: 0, low: 0, empty: 0, folded: 0, squash: 0, cup: 0, full: 1 })
/** one picked up with so much left in it (0..1): slack as it's near its end */
export const slackOf = (full: number) => ease((0.42 - full) / 0.42)
/** one stood open with so much left in it: how far its rim's been turned on down */
export const lowOf = (full: number) => (TURNS / DOWN) * riceDown(full)
/** as one of them is with nobody at it: lying on the mat or on the ones under it, or stood open with `full` of it left */
export function shapeAtRest(out: SackShape, stands: boolean, over: boolean, full: number): SackShape {
  out.stood = out.pulled = out.open = out.rolled = out.cup = stands ? 1 : 0
  out.over = over ? 1 : 0
  out.low = stands ? lowOf(full) : 0
  out.full = full; out.empty = out.folded = out.squash = 0
  return out
}
/** how far down from full the rice in it is */
export const riceDown = (full: number) => DOWN * (1 - Math.min(1, Math.max(0, full)))
/** how high off its middle a place on it is, `y` up it with it full, its rim turned down by `low` */
export const heightOn = (y: number, low: number) => { const up = y + SACK.stands; return (up < NECK ? (up * (NECK - low)) / NECK : up - low) - SACK.stands }

/** how big the measure in one is beside the model's: the one measure for them all, but a small one in the little sack's mouth */
export const measureSize = (size: SackSize) => Math.min(1, 0.2 + 0.8 * size.w)
/** where the measure's middle is in one's own frame, and how it's turned, so far let down into its rice (0 over it, 1 stood in it), `full` of that left in it: one put in it comes so, whoever by */
export function measureIn(size: SackSize, full: number, down: number, at: THREE.Vector3, turn: THREE.Quaternion) {
  const up = 1 - down, fall = riceDown(full)
  at.set(SACK.masu[0] * size.w, (SACK.masu[1] - fall) * size.l + 0.2 * up, SACK.masu[2] * size.w + 0.05 * up)
  turn.setFromEuler(E.set(0.5 * up, 0, -0.4 * up))
}

const W: Record<ShapeId, number> = { Lying: 1, Over: 0, Shut: 0, Open: 0, Rolled: 0, Empty: 0 }
const M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler()
const smooth3 = (k: number) => Math.min(1, Math.max(0, k))

/** a sack's points: `p`, the way they face `n`, and the way its line goes out from them (`line`: the same, but round the hard corners of the wood and the packet) */
export function sackPoints(model: SackModel, kind: RiceId) {
  const k = RICE_IDS.indexOf(kind), parts = SACK_PARTS.map((name) => model[name]), { w: wide, l: long, t: thick } = sackSize(kind)
  const starts: number[] = [], count = parts.reduce((n, x) => { starts.push(n); return n + x.p.length / 3 }, 0)
  const p = new Float32Array(count * 3), n = new Float32Array(count * 3), line = new Float32Array(count * 3), uv = new Float32Array(count * 2)
  const index: number[] = [], inked: number[] = []
  // (some way each of them faces, from the first: a line drawn out from a point that faces nowhere is drawn nowhere)
  for (let i = 1; i < n.length; i += 3) n[i] = line[i] = 1
  parts.forEach((x, i) => {
    const name = SACK_PARTS[i], at = starts[i]
    // (its own dress: the model has the first one's; 龍之瞳's grains are the big ones)
    const dress = name === 'RiceSack' || name === 'RiceRoll' || name === 'RiceFold', du = dress ? (k % 4) / 4 : 0, dv = dress ? -Math.floor(k / 4) / 2 : name === 'RiceHeap' && kind === 'inochi' ? -224 / 1024 : 0
    for (let j = 0; j < x.uv.length; j += 2) { uv[at * 2 + j] = x.uv[j] + du; uv[at * 2 + j + 1] = x.uv[j + 1] + dv }
    for (let j = 0; j < x.index.length; j++) { index.push(at + x.index[j]); if (name !== 'RiceHeap' && name !== 'RiceSeam') inked.push(at + x.index[j]) }
  })
  // (round the hard corners: the faces that meet at a point averaged)
  const round = (x: SackPart) => {
    const by = new Map<string, number[]>(), out = new Float32Array(x.p.length)
    for (let i = 0; i < x.p.length; i += 3) { const key = `${Math.round(x.p[i] * 1e4)},${Math.round(x.p[i + 1] * 1e4)},${Math.round(x.p[i + 2] * 1e4)}`; by.set(key, [...(by.get(key) ?? []), i]) }
    for (const at of by.values()) {
      const s = [0, 1, 2].map((c) => at.reduce((m, i) => m + x.n[i + c], 0)), l = Math.hypot(s[0], s[1], s[2]) || 1
      for (const i of at) for (let c = 0; c < 3; c++) out[i + c] = s[c] / l
    }
    return out
  }
  const corners = [null, null, null, null, round(model.RiceMasu), round(model.RiceFold)]
  // (the picture up the cloth, from its foot to its mouth; how far down its rim's turned as it's laid on it now)
  const tube = parts[0].uv.length, laid = uv.slice(0, tube)
  let sole = -Infinity, lip = Infinity, turned = 0
  for (let j = 1; j < tube; j += 2) { sole = Math.max(sole, laid[j]); lip = Math.min(lip, laid[j]) }
  const size = sackSize(kind), cupSize = measureSize(size)
  /** a part all drawn up at one point (nothing of it seen) */
  const gone = (i: number, x: number, y: number, z: number) => { for (let j = starts[i] * 3, e = j + parts[i].p.length; j < e; j += 3) { p[j] = x; p[j + 1] = y; p[j + 2] = z } }
  /** a part as it's made, moved by `M` */
  const moved = (i: number) => {
    const x = parts[i], at = starts[i] * 3, soft = corners[i]
    for (let j = 0; j < x.p.length; j += 3) {
      V.set(x.p[j], x.p[j + 1], x.p[j + 2]).applyMatrix4(M); p[at + j] = V.x; p[at + j + 1] = V.y; p[at + j + 2] = V.z
      V.set(x.n[j], x.n[j + 1], x.n[j + 2]).transformDirection(M); n[at + j] = V.x; n[at + j + 1] = V.y; n[at + j + 2] = V.z
      if (soft) V.set(soft[j], soft[j + 1], soft[j + 2]).transformDirection(M)
      line[at + j] = V.x; line[at + j + 1] = V.y; line[at + j + 2] = V.z
    }
  }
  /** its rim turned on down by `low`: the roll down whole, the cloth between that and its foot drawn closer */
  const lowered = (i: number, low: number) => { if (low) for (let j = starts[i] * 3 + 1, e = starts[i] * 3 + parts[i].p.length; j < e; j += 3) p[j] = heightOn(p[j], low) }
  /** the picture as it's then on what's left to be seen of it: what's turned in is off the top of it, what stands is as it was, not pressed together. True: laid anew */
  const relaid = (low: number) => {
    if (Math.abs(low - turned) < 1e-4) return false
    turned = low
    for (let j = 1; j < tube; j += 2) {
      const up = (sole - laid[j]) / (sole - lip)
      uv[j] = sole - (sole - lip) * (up <= FOOT_ROW ? up : up < 0.72 ? FOOT_ROW + ((up - FOOT_ROW) * (NECK - low)) / NECK : up - low / ROW)
    }
    return true
  }
  /** a part of the cloth in the shapes it's in just now */
  const mixed = (i: number) => {
    const x = parts[i], at = starts[i] * 3, len = x.p.length
    for (let j = 0; j < len; j++) { p[at + j] = x.p[j]; n[at + j] = x.n[j] }
    for (const id of SHAPES) {
      const d = x.to[id], w = W[id]
      if (!d || !w) continue
      for (let j = 0; j < len; j++) { p[at + j] += d.p[j] * w; n[at + j] += d.n[j] * w }
    }
    for (let j = at; j < at + len; j += 3) {
      const l = Math.hypot(n[j], n[j + 1], n[j + 2]) || 1
      line[j] = n[j] /= l; line[j + 1] = n[j + 1] /= l; line[j + 2] = n[j + 2] /= l
    }
  }

  /** made up as `s` says; the measure's middle where `cup` has it (and turned and sized so), in the sack's own frame, when somebody's got it. True: its picture's laid anew too */
  const shape = (s: Readonly<SackShape>, cup: THREE.Matrix4 | null = null) => {
    const lie = 1 - s.stood, open = s.stood * s.open, rolled = open * s.rolled, low = rolled * s.low
    W.Lying = lie * (1 - s.over); W.Over = lie * s.over
    W.Shut = s.stood * (1 - s.open); W.Open = open * (1 - s.rolled)
    W.Rolled = rolled * (1 - s.empty); W.Empty = rolled * s.empty
    const packed = s.folded >= 0.42, half = 1 - 0.5 * ease(s.folded / 0.42)
    // (pressed down on what it's on and out to its sides, or drawn up; folded in half, foot to mouth)
    const a = 1 - 0.15 * s.squash * s.stood, b = 1 + 0.07 * s.squash * s.stood, c = 1 - 0.24 * s.squash * lie * (1 - 0.7 * s.over), d = 1 + 0.05 * s.squash * lie
    const deep = thick * lie + wide * s.stood, foot = SACK.stands * long * s.stood, under = SACK.under * thick * lie
    const pressed = (i: number) => {
      if (a === 1 && c === 1 && half === 1 && wide === 1) return
      for (let j = starts[i] * 3, e = j + parts[i].p.length; j < e; j += 3) {
        p[j] *= wide * b * d
        p[j + 1] = ((p[j + 1] * long + foot) * a - foot) * d * half
        // (what hangs down round the one it's on isn't pressed into that)
        const z = p[j + 2] * deep * b
        p[j + 2] = z > -under ? (z + under) * c - under : z
      }
    }
    if (packed) { gone(0, 0, 0, 0); gone(1, 0, 0, 0) } else { mixed(0); mixed(1); lowered(0, low); lowered(1, low); pressed(0); pressed(1) }
    // ---- the thread: drawn out of its mouth to one side, stitch after stitch, its end flung off
    if (s.pulled >= 1 || packed) gone(2, 0, 0, 0)
    else {
      mixed(2); pressed(2)
      const at = starts[2] * 3, rows = parts[2].p.length / 6, last = rows - 3
      if (s.pulled > 0) for (let r = 0; r < rows; r++) for (let side = 0; side < 2; side++) {
        const j = at + (side * rows + r) * 3, to = r <= last ? r + (last - r) * s.pulled : last, i0 = Math.min(last - 1, Math.floor(to)), f = to - i0
        // (row by row from the far end: what it's drawn to isn't moved yet)
        const g = at + (side * rows + i0) * 3, off = r > last ? (r - last) * s.pulled : 0
        if (r <= last) for (let q = 0; q < 3; q++) p[j + q] = p[g + q] + (p[g + 3 + q] - p[g + q]) * f
        p[j] += off * 0.1; p[j + 1] += off * 0.05
      }
    }
    // ---- the rice in it: seen as its mouth opens, down in it as it goes; the measure stood in that
    const seen = smooth3(s.open), fall = riceDown(s.full) + (1 - seen) * 0.09
    if (seen < 0.05 || s.full < 0.02 || s.empty > 0.85 || s.stood < 0.5 || packed) gone(3, 0, packed ? 0 : -0.1, 0)
    else { const r = 0.42 + 0.58 * seen - 0.12 * smooth3(fall / DOWN); M.makeScale(r * wide, long, r * wide * (1 - 0.45 * s.empty)).setPosition(0, -fall * long, 0); moved(3) }
    if (cup) { M.copy(cup).multiply(MASU_IN); moved(4) } else if (s.cup <= 0.02 || packed) gone(4, 0, packed ? 0 : -0.1, 0)
    else {
      // (let down into it from over it, turning as it comes)
      measureIn(size, s.full, s.cup, V, Q)
      M.compose(V, Q, S.setScalar(ease(s.cup / 0.25) * cupSize)).multiply(MASU_IN)
      moved(4)
    }
    // ---- the packet it's folded to
    if (!packed) gone(5, 0, -0.1, 0)
    else { const g = (1 + 0.25 * (1 - ease((s.folded - 0.42) / 0.12))) * Math.min(1, wide); M.makeScale(g, g, g); moved(5) }
    return relaid(low)
  }
  return { p, n, line, uv, index, inked, shape }
}
/** from the sack's own frame to the measure's middle */
const MASU_IN = new THREE.Matrix4().makeTranslation(-SACK.masu[0], -SACK.masu[1], -SACK.masu[2])
