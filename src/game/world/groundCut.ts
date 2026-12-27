// The cut side of the ground the shop stands on (item 2017, the owner's 「這邊厚度在均勻加深，甚至可以看到一些管線或是化石，增加趣味感」, his red lines
// along the foot of the thin ragged edge there was): the ground as a block cut out clean, as deep all round, its foot one straight line. Which
// layers show where along it (the road's bed under the asphalt, the rammed earth and boulders under the shop, plain earth between), and what's
// found in it: the pipes where what they serve stands, the rest scattered, a few to a side, nothing over anything else nor round a corner. Pure:
// guestbar/groundCut builds it, blender/groundcut.py draws it. All of it from the ground's own outline (guestbar/ground's streetGround), so it
// follows whatever the ground becomes. The room floor's frame, as game/world/groundLayout.
import type { Rect } from './groundLayout'

/** how deep it's cut; how much of the cut one repeat of the layers' picture covers (whole repeats round it: a hair more or less); how far a bed's end
 * runs out under the plain earth from the top of the cut to its foot */
export const CUT = { depth: 0.28, tile: 2.4, slope: 0.16 } as const
export type Side = 'front' | 'right' | 'back' | 'left'
export type Layers = 'soil' | 'road' | 'shop'
/** the ground: its outline and how round its corners are; from where toward the street it's road (z), and up to where behind it's the back lane; the
 * shop's own stretch (its back and its front); where the pipes come to: the road's lid (x), the gas meter (z, on the side wall), the water meter (x), the street lamp's
 * pole (z); and the door's bamboo (x) */
export interface CutGround { all: Rect; round: number; road: number; lane: number; shop: readonly [number, number]; sewer: number; gas: number; water: number; power: number; bamboo: number }

/** a point of the outline, how far along it, the way out of it */
export interface Edge { x: number; z: number; nx: number; nz: number }
/** the outline's straight runs and corners in turn, from the front's left end: along the front, round, back along the right side, behind, and up the left
 * (to one looking at each from outside, left to right) */
function runs({ all, round }: { all: Rect; round: number }) {
  const [x0, z0, x1, z1] = all, r = Math.max(1e-6, Math.min(round, (x1 - x0) / 2, (z1 - z0) / 2)), w = x1 - x0 - 2 * r, d = z1 - z0 - 2 * r, q = (Math.PI / 2) * r
  return { r, w, d, q, starts: { front: 0, right: w + q, back: w + d + 2 * q, left: 2 * w + d + 3 * q }, total: 2 * (w + d) + 4 * q }
}
export const cutLength = (g: { all: Rect; round: number }) => runs(g).total
/** the outline's point `s` along it (round and round) */
export function cutEdge(g: { all: Rect; round: number }, s: number): Edge {
  const { r, w, d, q, total } = runs(g), [x0, z0, x1, z1] = g.all
  let t = ((s % total) + total) % total
  const arc = (cx: number, cz: number, from: number, k: number): Edge => { const a = from - k / r; return { x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a) } }
  if (t < w) return { x: x0 + r + t, z: z1, nx: 0, nz: 1 }
  if ((t -= w) < q) return arc(x1 - r, z1 - r, Math.PI / 2, t)
  if ((t -= q) < d) return { x: x1, z: z1 - r - t, nx: 1, nz: 0 }
  if ((t -= d) < q) return arc(x1 - r, z0 + r, 0, t)
  if ((t -= q) < w) return { x: x1 - r - t, z: z0, nx: 0, nz: -1 }
  if ((t -= w) < q) return arc(x0 + r, z0 + r, -Math.PI / 2, t)
  if ((t -= q) < d) return { x: x0, z: z0 + r + t, nx: -1, nz: 0 }
  return arc(x0 + r, z1 - r, Math.PI, t - d)
}
/** how far along the outline a place on a side is (`at`: its x before and behind, its z at the two ends), within that side's straight run */
export function alongOf(g: { all: Rect; round: number }, side: Side, at: number): number {
  const { r, w, d, starts } = runs(g), [x0, z0, x1, z1] = g.all
  const k = side === 'front' ? at - x0 - r : side === 'back' ? x1 - r - at : side === 'right' ? z1 - r - at : at - z0 - r
  return starts[side] + Math.min(Math.max(k, 0), side === 'front' || side === 'back' ? w : d)
}

/** which layers show at a place on the outline */
export const layersAt = (g: CutGround, z: number): Layers => (z >= g.road || z <= g.lane ? 'road' : z > g.shop[0] && z < g.shop[1] ? 'shop' : 'soil')

/** a line down the cut: where along the outline its top and its foot are, and the layers from it to the next */
export interface Column { top: number; foot: number; to: Layers }
/** (rad) a corner's cut into steps no more than this; a straight run's no longer than this */
const TURN = Math.PI / 20, STEP = 0.6
/**
 * The cut in upright strips round the outline, each `Column` to the next (the last to the first): one at each step round the corners, along the
 * straight every STEP at most; and where the layers change one leaning, the bed's end running out under the plain earth (its foot CUT.slope past
 * its top), the plain ones within its lean left out
 */
export function cutColumns(g: CutGround): Column[] {
  const { r, w, d, q, total } = runs(g)
  const plain: number[] = []
  let at = 0
  for (const [len, turn] of [[w, 0], [q, 1], [d, 0], [q, 1], [w, 0], [q, 1], [d, 0], [q, 1]] as const) {
    const n = Math.max(1, Math.ceil(len / (turn ? TURN * r : STEP) - 1e-6))
    for (let i = 0; i < n; i++) plain.push(at + (len * i) / n)
    at += len
  }
  // (where the layers change, found between two steps by halving)
  const kind = (s: number) => layersAt(g, cutEdge(g, s).z)
  const seams: { s: number; from: Layers; to: Layers }[] = [], N = Math.ceil(total / 0.05)
  for (let i = 0; i < N; i++) {
    let a = (total * i) / N, b = (total * (i + 1)) / N
    const from = kind(a), to = kind(b)
    if (from === to) continue
    for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (kind(m) === from) a = m; else b = m }
    seams.push({ s: b, from, to })
  }
  const lean = seams.map(({ s, from, to }) => ({ top: s, foot: s + (from === 'soil' ? -CUT.slope : to === 'soil' ? CUT.slope : 0), to }))
  const over = (s: number) => lean.some((c) => { const lo = Math.min(c.top, c.foot) - 0.02, hi = Math.max(c.top, c.foot) + 0.02; return (s > lo && s < hi) || (s + total > lo && s + total < hi) || (s - total > lo && s - total < hi) })
  const all = [...plain.filter((s) => !over(s)).map((s) => ({ top: s, foot: s, to: 'soil' as Layers })), ...lean].sort((a, b) => a.top + a.foot - b.top - b.foot)
  // (each strip its own layers: what's halfway along its top)
  return all.map((c, i) => { const n = i + 1 < all.length ? all[i + 1].top : all[0].top + total; return { ...c, to: kind((c.top + n) / 2) } })
}

// ---- what's in it

export type Pipe = 'sewer' | 'gas' | 'water' | 'power'
export type Relic = 'fish' | 'skull' | 'ammonite' | 'trilobites' | 'pot' | 'coins' | 'mole' | 'ants' | 'bottle' | 'rhizome'
export type FindId = Pipe | Relic
/** each one's size across and up the cut (the reliefs as blender/groundcut.py makes them; a pipe's mouth, the power's three side by side), and how far its
 * middle is down from the top, or up from the foot (less than 0) */
export const FIND_SIZE: Record<FindId, { w: number; h: number; down: number }> = {
  sewer: { w: 0.15, h: 0.15, down: 0.158 }, gas: { w: 0.066, h: 0.066, down: 0.135 }, water: { w: 0.076, h: 0.076, down: 0.14 }, power: { w: 0.2, h: 0.066, down: 0.115 },
  fish: { w: 0.5, h: 0.165, down: -0.095 }, skull: { w: 0.36, h: 0.172, down: -0.1 }, ammonite: { w: 0.15, h: 0.142, down: -0.086 }, trilobites: { w: 0.25, h: 0.118, down: -0.074 },
  pot: { w: 0.186, h: 0.2, down: 0.165 }, coins: { w: 0.236, h: 0.158, down: 0.135 }, mole: { w: 0.29, h: 0.152, down: 0.1 }, ants: { w: 0.35, h: 0.206, down: 0.108 },
  bottle: { w: 0.178, h: 0.078, down: 0.108 }, rhizome: { w: 0.52, h: 0.135, down: 0.1 },
}
/** the pipes' own: how wide, how far their mouths stand out */
/** the manhole's shaft over the drain, up to under the asphalt: its neck, its shoulder down to its chamber (each `[how far down, its half-width]`), how far out of the cut it swells for its width */
export const SHAFT = { rings: [[0.024, 0.04], [0.042, 0.04], [0.058, 0.057], [0.106, 0.057]], swell: 0.55 } as const
export const PIPES = { sewer: { r: 0.06, out: 0.05 }, gas: { r: 0.028, out: 0.055 }, water: { r: 0.033, out: 0.05 }, power: { r: 0.026, out: 0.045, apart: 0.066 } } as const
/** how much clear cut there is between two of them, and at a straight run's ends */
export const FIND_GAP = 0.12
/** one of them where it is: its side, its middle along the outline, how far down from the top */
export interface Find { id: FindId; side: Side; s: number; down: number }
/** the relics' sides, where along each they'd be (0 its left end to one looking at it, 1 its right) */
const WANT: readonly [Relic, Side, number][] = [
  ['fish', 'front', 0.17], ['coins', 'front', 0.42], ['mole', 'left', 0.86], ['skull', 'left', 0.6], ['pot', 'left', 0.33],
  ['ants', 'right', 0.125], ['ammonite', 'right', 0.52], ['bottle', 'back', 0.66], ['trilobites', 'back', 0.3],
]
const middle = (id: FindId) => (FIND_SIZE[id].down < 0 ? CUT.depth + FIND_SIZE[id].down : FIND_SIZE[id].down)
/** everything in the cut: the pipes in line with what they serve, then the relics, each as near where it'd be as it's clear of the rest */
export function cutFinds(g: CutGround): Find[] {
  const { w, d, starts } = runs(g), out: Find[] = []
  const len = (side: Side) => (side === 'front' || side === 'back' ? w : d)
  const clear = (id: FindId, side: Side, s: number) => {
    const half = FIND_SIZE[id].w / 2, at = s - starts[side]
    if (at < half || at > len(side) - half) return false
    return out.every((o) => o.side !== side || Math.abs(o.s - s) >= half + FIND_SIZE[o.id].w / 2 + FIND_GAP)
  }
  const put = (id: FindId, side: Side, want: number) => {
    for (let k = 0; k < 200; k++) {
      const s = want + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.05
      if (clear(id, side, s)) { out.push({ id, side, s, down: middle(id) }); return }
    }
  }
  put('sewer', 'front', alongOf(g, 'front', g.sewer))
  put('gas', 'right', alongOf(g, 'right', g.gas))
  put('water', 'back', alongOf(g, 'back', g.water))
  put('power', 'left', alongOf(g, 'left', g.power))
  put('rhizome', 'front', alongOf(g, 'front', g.bamboo))
  for (const [id, side, k] of WANT) put(id, side, starts[side] + k * len(side))
  return out
}

/** the odd big stone in the earth, clear of all that: which of the two shapes, turned over or not, how far down */
export interface Stone { side: Side; s: number; down: number; big: boolean; over: boolean; k: number }
export function cutStones(g: CutGround, finds: readonly Find[], every = 1.5): Stone[] {
  const { w, d, starts } = runs(g), out: Stone[] = []
  // (the same each time: a plain run of numbers from a seed)
  let seed = 2017
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
  for (const side of ['front', 'right', 'back', 'left'] as const) {
    const len = side === 'front' || side === 'back' ? w : d, n = Math.floor(len / every)
    for (let i = 0; i < n; i++) {
      const s = starts[side] + ((i + 0.15 + 0.7 * rnd()) / n) * len, down = 0.125 + 0.05 * rnd(), big = rnd() < 0.5, over = rnd() < 0.5, k = 0.6 + 0.4 * rnd()
      if (s - starts[side] < 0.1 || s - starts[side] > len - 0.1 || finds.some((f) => f.side === side && Math.abs(f.s - s) < FIND_SIZE[f.id].w / 2 + 0.1)) continue
      out.push({ side, s, down, big, over, k })
    }
  }
  return out
}

/** the drain's drip: a drop gathers at the pipe's lip, lets go and falls down the cut, gone by its foot; one every so long, the oftener in the rain.
 * `t` seconds since the last let go: how big it is and how far below the lip */
export const DRIP = { every: 5.5, rain: 1.5, gather: 1.1, g: 1.5 } as const
export function dripAt(t: number, wet: number, fall: number): { size: number; drop: number } {
  const every = DRIP.every + (DRIP.rain - DRIP.every) * Math.min(1, Math.max(0, wet)), u = ((t % every) + every) % every
  const drop = 0.5 * DRIP.g * u * u
  if (drop < fall) return { size: Math.min(1, (fall - drop) / (fall * 0.2)), drop }
  const k = (u - (every - DRIP.gather)) / DRIP.gather
  return { size: k > 0 ? k * (2 - k) : 0, drop: 0 }
}
