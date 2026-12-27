// The charcoal as the video's shop stands it (item 2025, the owner's 「整個照影片改」 and 「照他的擺法調整」; item 1835's heap before it): a square crib (井桁) in the middle of the salt, whole
// sticks two a layer, each layer across the one under it, round the air pipe, its hollow a chimney the flames come up through and out of; long ones stood round it, their feet
// on the salt and their heads in against it; and a few raked out from its foot to lie red under the net in the corner. Every stick has a place of its own, in the order they're
// laid; the next goes to the lowest one free, and it burns down from the top and from outside, so what stands lower is there to hold what's laid on it.
import { COAL_MAX, gapBetween, type Lay, lieAt, NESTLE, STICK_HALF, STICK_R, surfaceY } from './coalPile'

/** what a place is of: the crib, those leaning on it, or the embers under the net */
export type Kind = 'crib' | 'lean' | 'ember'
/** how many lean on it at first (the shorter ones, against its sixth layer) and how many more between them (the longer, against its seventh) */
const LEANING = 7
/** the places in the order they're laid: which kind, and which of its kind */
const PLACES: readonly { kind: Kind; n: number }[] = (() => {
  const out: { kind: Kind; n: number }[] = [], had = { crib: 0, lean: 0, ember: 0 }
  const more = (kind: Kind, many: number) => { for (let i = 0; i < many; i++) out.push({ kind, n: had[kind]++ }) }
  more('crib', 6); more('ember', 4); more('crib', 6); more('lean', LEANING); more('crib', 2); more('lean', LEANING); more('crib', 6)
  more('ember', COAL_MAX - out.length)
  return out
})()
/** what a place is of */
export const kindOf = (place: number): Kind => PLACES[place].kind
/** which layer of the crib a place is in (-1: it's not of the crib) */
const layerOf = (place: number) => (PLACES[place].kind === 'crib' ? PLACES[place].n >> 1 : -1)

/** the crib's sticks: half how long, half how thick, and how far out from the middle each runs (the pipe's round, hearthBox's PIPE, and a finger's room inside) */
export const CRIB = { half: 0.19, r: 0.04, out: 0.135 }
/** those leaning on it: half how long (the first ones, the ones after), and how far out their feet go at the most (all of them short of the skewers) */
const LEAN = { half: [0.25, 0.294], foot: 0.48, steep: (68 * Math.PI) / 180 }
/** where they stand, round from the hearth's length toward the cook (its own frame): none before the embers' way out to the net, nor by the foot of its trivet */
const FROM = (68 * Math.PI) / 180, TO = (372 * Math.PI) / 180
/** (in what order: on opposite sides by turns, the ones after them between) */
const ROUND = [0, 8, 4, 12, 2, 10, 6, 1, 9, 5, 13, 3, 11, 7]
/** the embers: from the crib's foot out to under the net (hearth's frame: along, across, and the way each points), the rest a second course laid across those */
const OUT_TO = Math.atan2(0.179, 0.46)
const EMBERS: readonly [number, number, number][] = [
  [0.33, 0.188, OUT_TO], [0.51, 0.258, OUT_TO + 1.5], [0.608, 0.296, OUT_TO + 1.62], [0.706, 0.334, OUT_TO + 1.51],
  [0.607, 0.333, OUT_TO + 0.02], [0.625, 0.259, OUT_TO + 0.01], [0.565, 0.397, OUT_TO + 0.02], [0.656, 0.191, OUT_TO],
]

/** the middle of those under the net, from the fire's (plan x, z), the hearth's length turned as the table is (hearth's BED_TURN) */
export const EMBERS_AT = (() => { const t = Math.atan2(-0.59, 0.81), u = 0.61, v = 0.295; return { x: Math.cos(t) * u - Math.sin(t) * v, z: Math.sin(t) * u + Math.cos(t) * v } })()

/** a stick for a place: half its length, its radius (the crib's all alike, or it'd rock), and which of the six it's drawn as (blender/binchotan.py: 0 to 3 whole ones, 4 one
 * snapped across, 5 a stub) */
export type Size = { half: number; r: number; shape: number }
export function crateStick(rnd: () => number = Math.random, place = 0): Size {
  const { kind, n } = PLACES[place], near = (a: number, b: number) => a + rnd() * (b - a)
  if (kind === 'crib') return { half: near(CRIB.half - 0.004, CRIB.half + 0.004), r: CRIB.r, shape: Math.floor(rnd() * 4) }
  // (the first of the embers from the crib to the next, touching both)
  if (kind === 'ember') return { half: n ? near(0.115, 0.14) : near(0.136, 0.14), r: near(0.034, 0.037), shape: 4 + Math.floor(rnd() * 2) }
  const half = LEAN.half[n < LEANING ? 0 : 1]
  return { half: near(half - 0.008, half + 0.008), r: near(0.036, 0.039), shape: Math.floor(rnd() * 4) }
}

/** a small difference of a place's own (-1 .. 1), the same each time it's asked */
const own = (place: number, k: number) => { const v = Math.sin(place * 12.9898 + k * 78.233) * 43758.5453; return 2 * (v - Math.floor(v)) - 1 }

/** the crib's sides and ends (each stick square), as points told in the plane a leaning stick stands in: what it comes to rest against */
type Edge = { out: number; y: number }
function edgesBy(b: number, r: number, crib: Lay[]): Edge[] {
  const c = Math.cos(b), s = Math.sin(b), out: Edge[] = []
  for (const o of crib) {
    const half = o.half ?? STICK_HALF, or = o.r ?? STICK_R, dx = Math.cos(o.yaw), dz = Math.sin(o.yaw), k = 1 / Math.hypot(1, o.slope)
    for (const side of [-or, or]) for (let i = -6; i <= 6; i++) {
      const t = (half * i * k) / 6, x = o.x + dx * t - dz * side, z = o.z + dz * t + dx * side
      // (only what's before it: as wide as it is, and on its own side of the middle)
      if (Math.abs(c * z - s * x) < r + 0.02 && c * x + s * z > 0) for (const h of [-1, -0.5, 0, 0.5, 1]) out.push({ out: c * x + s * z, y: o.y + o.slope * t + h * or })
    }
  }
  return out
}
/** a long one stood at a bearing (the plan's), its foot on the salt so far out, tipped in from upright till it's against the crib as that is (or one stood there before it); with
 * nothing there to hold it, down onto what there is */
function leanIn(l: Lay, b: number, foot: number, on: Lay[], lift: number): Lay {
  const half = l.half ?? STICK_HALF, r = l.r ?? STICK_R, crib = on.filter((o) => layerOf(o.slot!) >= 0), by = on.filter((o) => kindOf(o.slot!) === 'lean')
  const edges = edgesBy(b, r, crib)
  const at = (e: number): Lay => {
    const c = Math.cos(e), d = foot - half * c
    return { ...l, x: Math.cos(b) * d, z: Math.sin(b) * d, yaw: b + Math.PI, y: surfaceY(0, 0, lift) - NESTLE + r * c + half * Math.sin(e), slope: Math.tan(e) }
  }
  const clear = (e: number) => {
    const c = Math.cos(e), s = Math.sin(e), y0 = surfaceY(0, 0, lift) - NESTLE + r * c
    for (const p of edges) {
      const o = p.out - foot, y = p.y - y0, t = s * y - c * o
      if (t > 0 && t < 2 * half && -s * o - c * y < r) return false
    }
    const it = at(e)
    return by.every((o) => gapBetween(it, o) > 0)
  }
  const STEP = Math.PI / 120
  let up = (86 * Math.PI) / 180, down = up
  while (down > STEP && clear(down)) { up = down; down -= STEP }
  if (down <= STEP) { const x = Math.cos(b) * (foot - half), z = Math.sin(b) * (foot - half), rest = lieAt(x, z, b + Math.PI, half, r, on, lift); return { ...l, x, z, yaw: b + Math.PI, y: rest.y, slope: rest.slope } }
  for (let i = 0; i < 12; i++) { const mid = (up + down) / 2; if (clear(mid)) up = mid; else down = mid }
  return at(up)
}

/** how a stick lies in its place (its `slot`), on those laid before it as they lie */
function lieIn(l: Lay, on: Lay[], lift: number, turn: number): Lay {
  const { kind, n } = PLACES[l.slot!], half = l.half ?? STICK_HALF, r = l.r ?? STICK_R, c = Math.cos(turn), s = Math.sin(turn), j = (k: number) => own(l.slot!, k)
  if (kind === 'lean') {
    const b = FROM + ((TO - FROM) * ROUND[n]) / (ROUND.length - 1) + 0.03 * j(0)
    // (its foot as far out as leans it in as steeply as the video's: the crib square, further out before its corners)
    const face = (CRIB.out + CRIB.r + 0.006) / Math.max(Math.abs(Math.cos(b)), Math.abs(Math.sin(b)))
    return leanIn(l, b + turn, Math.min(LEAN.foot, face + r + 2 * half * Math.cos(LEAN.steep) + 0.008 * j(1)), on, lift)
  }
  const side = n & 1 ? 1 : -1, across = (n >> 1) & 1
  const [u, v, a] = kind === 'ember' ? EMBERS[n] : across ? [side * CRIB.out + 0.003 * j(0), 0.01 * j(1), Math.PI / 2 + 0.02 * j(2)] : [0.01 * j(1), side * CRIB.out + 0.003 * j(0), 0.02 * j(2)]
  const x = c * u - s * v, z = s * u + c * v, yaw = a + turn, rest = lieAt(x, z, yaw, half, r, on.filter((o) => kindOf(o.slot!) === kind), lift)
  return { ...l, x, z, yaw, y: rest.y, slope: rest.slope }
}

/** the lowest place there's room at (one of the crib's: with nothing of it laid over there); null: none */
export function nextPlace(laid: readonly Lay[]): number | null {
  const taken = new Set(laid.map((l) => l.slot)), top = laid.reduce((m, l) => Math.max(m, layerOf(l.slot!)), -1)
  for (let k = 0; k < COAL_MAX; k++) if (!taken.has(k) && (kindOf(k) !== 'crib' || layerOf(k) >= top)) return k
  return null
}
/** the next stick onto the fire: one of the size its place takes (or of the `size` it is), as it lies there; null: every place is taken */
export function bedStick(laid: Lay[], rnd: () => number = Math.random, lift = 0, turn = 0): { lay: Lay & { half: number; r: number; slot: number }; shape: number } | null {
  const slot = nextPlace(laid)
  if (slot === null) return null
  const { half, r, shape } = crateStick(rnd, slot)
  const lay = lieIn({ x: 0, z: 0, yaw: 0, y: 0, slope: 0, half, r, slot }, laid.filter((l) => l.slot! < slot), lift, turn)
  return { lay: { ...lay, half, r, slot }, shape }
}
/** the fire as it comes to rest: each stick in its place on those laid before it. What's still held doesn't move; one that's burnt away, those it held come down onto what's left.
 * The sticks come back in the order given */
export function settleBed(laid: Lay[], lift = 0, turn = 0): Lay[] {
  const out = laid.slice(), on: Lay[] = []
  for (const i of laid.map((_, k) => k).sort((a, b) => laid[a].slot! - laid[b].slot!)) on.push((out[i] = lieIn(laid[i], on, lift, turn)))
  return out
}
/** how long a stick lasts against the others: it burns down from the top and from outside, so the lower its place the longer */
export const lastsFor = (l: Lay) => COAL_MAX - l.slot!
/** whether anything stands on one yet: a layer of the crib on those under it, the long ones on the layers they lean against, the embers' second course on the first. One that's burnt
 * through under them gives way only once they've gone: the tower comes down from its top */
export function bears(l: Lay, laid: readonly Lay[]): boolean {
  const { kind, n } = PLACES[l.slot!]
  if (kind === 'lean') return false
  return laid.some((o) => {
    if (o.slot === l.slot) return false
    const q = PLACES[o.slot!]
    if (kind === 'ember') return n > 0 && n < 4 && q.kind === 'ember' && q.n >= 4
    return q.kind === 'crib' ? q.n >> 1 > n >> 1 : q.kind === 'lean' && n >> 1 <= (q.n < LEANING ? 5 : 6)
  })
}
