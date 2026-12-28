/**
 * The plates a seat's order is served on, and where each thing of it lies there. As an izakaya serves: a whole fish, a squid or an opened
 * hokke on the long plate (長角皿, a yakizakana-zara); one cut fillet, or what comes off one stick in a heap, on a round plate (丸皿); one
 * loose thing alone (a rice cake, a rice ball, a potato) on a little plate (豆皿); a fish and something with it, or three things, on the wide
 * platter (大皿), the fish at the back. What's served in its own bowl or cup (the miso soup, the rice, the sake) doesn't count. One plate to a
 * seat's order, as before (the plates counted, carried and washed as they were); its kind is how it looks.
 *
 * (Item 1831, the owner's 「燒烤出來的食物看起來太虛、小小的，比例很不真實。請做得豐富、飽滿一些，讓東西看起來就很好吃」, items 1333's and 1556's again.
 * Until then the food was drawn on its plate at three fifths of its size on the fire, then brought up to a length each kind was to have
 * (SERVED_LEN) on plates a third smaller than these: 1333 gave the lengths, 1556 made the models thicker, and neither the plates nor what a
 * portion is were touched, so it still lay small beside its customer's head and hands. Now it's one size from the fire to the last bite and the
 * plates are made to it: what's on one covers about two thirds of its flat face, nearly three quarters with its garnish (of the whole plate,
 * its edge and all, 55% and 61%; it was 21%).)
 */
import { DISHES } from '@/data/menu'
import { SERVED_SHAPES } from '@/data/servedShapes'
import { GARNISHES, garnishFor, ON_LEAF, type GarnishName } from './garnish'
import { seededRandom, type LayRoom } from './offSkewer'

export type PlateKind = 'long' | 'round' | 'mame' | 'wide'

/** what's served in its own bowl or cup, not on the plate */
export const OFF_PLATE: ReadonlySet<string> = new Set(['MisoSoup', 'Rice', 'Sake'])
/** grilled loose, on no stick (the menu's own list: the potatoes in their foil, what's toasted on the net) */
export const LOOSE_DISHES: ReadonlySet<string> = new Set(DISHES.flatMap((d) => d.roast?.loose ?? []))

/** each plate's size (the bar's metres): its length and its width (a round one's both its diameter) */
export const PLATE_DIMS: Record<PlateKind, { l: number; w: number }> = {
  long: { l: 0.39, w: 0.15 }, round: { l: 0.21, w: 0.21 }, mame: { l: 0.145, w: 0.145 }, wide: { l: 0.41, w: 0.245 },
}
/** how near what's on a plate comes to its edge at the most, and how far apart things lie on it where there's room (the bar's metres) */
export const PLATE_EDGE = 0.002, PLATE_GAP = 0.006
/** each plate's corners' round, and its low lip: its floor flat to `foot` in from its edge, then up to `high` over it, `top` in (as
 * blender/tableware.py makes them) */
export const PLATE_ROUND: Record<PlateKind, number> = { long: 0.03, wide: 0.05, round: 0.105, mame: 0.0725 }
export const PLATE_LIP = { foot: 0.01, top: 0, high: 0.0073 }
/** the foot under a plate with corners: how far in from its edge all round, and how high the edge is over what it stands on (blender/
 * tableware.py; the tray's rim is under it: game/service/obon) */
export const PLATE_FOOT = { in: 0.0235, up: 0.0086 }
/** and under the round ones, the big and the small (ROUND_PROFILE's and ROUND_FOOT there): further in, the edge 8 mm up */
export const ROUND_FOOT = 0.0396
/** how far up one plate stands on another in a stack with nothing between them, off the models (blender/tableware.py; half a
 * millimetre over touching): nested in one its own shape, stood on its lip where it's another's. The cornered ones laid the same way round,
 * within 5 degrees (turned further they stand on each other's lips, as on a longer one's: 1.8 cm) */
const STEP: Record<PlateKind, Record<PlateKind, number>> = {
  wide: { wide: 0.011, long: 0.011, round: 0.011, mame: 0.011 },
  long: { wide: 0.0181, long: 0.011, round: 0.0177, mame: 0.0116 },
  round: { wide: 0.0149, long: 0.0149, round: 0.0085, mame: 0.0078 },
  mame: { wide: 0.0105, long: 0.0105, round: 0.0105, mame: 0.006 },
}
export const plateStep = (below: PlateKind, above: PlateKind) => STEP[below][above]
/** (item 1955) the draining rack: how far either side of its middle the two rods are that a plate stands on (the bar's metres: blender/sink.py's
 * RAIL_IN), and how deep one's drawn standing in it, against its own (two to a bay and the wire between the bays, none in another whatever they are) */
export const DRAIN_RODS = 0.0417, DRAIN_DEEP = 0.8
/** how far up its own slope from the rods a plate's middle is there: one with corners stands on its end, a round one's let down a little between them */
export const standsUp = (kind: PlateKind) =>
  kind === 'round' || kind === 'mame' ? Math.sqrt((PLATE_DIMS[kind].w / 2) ** 2 - DRAIN_RODS ** 2) : PLATE_DIMS[kind].l / 2
/** whether a plate with another stacked on it has all of its face under it (the cornered ones laid the same way round): only its edge
 * shows, and only that's drawn of it (item 1927) */
export const plateHides = (below: PlateKind, above: PlateKind) => PLATE_DIMS[above].l >= PLATE_DIMS[below].l && PLATE_DIMS[above].w >= PLATE_DIMS[below].w
/** how far outside a rectangle with rounded corners a point is (0 on its edge, under 0 within it): `half` its half sizes, `round` its corners' */
const outside = (x: number, z: number, half: readonly [number, number], round: number) => {
  const dx = Math.abs(x) - half[0] + round, dz = Math.abs(z) - half[1] + round
  return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0) - round
}
/** how far outside a plate's edge a point is (`along` it and `across` it from its middle; 0 on its edge, under 0 on the plate) */
export const offPlate = (kind: PlateKind, along: number, across: number) => outside(along, across, [PLATE_DIMS[kind].l / 2, PLATE_DIMS[kind].w / 2], PLATE_ROUND[kind])
/** whether two plates lying the same way round reach over one another (one's middle `along` and `across` from the other's) */
export const platesMeet = (a: PlateKind, b: PlateKind, along: number, across: number) =>
  outside(along, across, [(PLATE_DIMS[a].l + PLATE_DIMS[b].l) / 2, (PLATE_DIMS[a].w + PLATE_DIMS[b].w) / 2], PLATE_ROUND[a] + PLATE_ROUND[b]) < 0
/** how far out from its middle a plate's edge is that way (`along` it, `across` it): where a hand on it is */
export function plateReach(kind: PlateKind, along: number, across: number) {
  const { l, w } = PLATE_DIMS[kind], n = Math.hypot(along, across) || 1, x = Math.abs(along) / n, z = Math.abs(across) / n
  return kind === 'round' || kind === 'mame' ? l / 2 : Math.min(x > 1e-6 ? l / 2 / x : Infinity, z > 1e-6 ? w / 2 / z : Infinity)
}

/** what's grilled and lies on a plate */
const onPlate = (id: string) => !OFF_PLATE.has(id) && !!SERVED_SHAPES[id]
/** laid out off its stick in pieces, in what room it's given; or one piece, with an outline of its own */
const inPieces = (id: string) => (SERVED_SHAPES[id]?.chunks ?? 1) > 1

/** (item 2024) what fills the wide platter by itself: a thing in one piece over seven tenths as wide as it (the lobster's two halves, the kinki, two ayu on their skewers) */
export const fillsPlatter = (id: string) => onPlate(id) && !inPieces(id) && SERVED_SHAPES[id].size[1] / 1000 > 0.7 * PLATE_DIMS.wide.w
/**
 * Whether one who's ordered `had` can have `more` as well on the one plate: with one of those on it there's no room for another thing off the fire, nor for one of those beside another thing (they lay
 * half over each other); what comes in a bowl or a dish of its own (the rice, the soup, what the kitchen makes) they always can
 */
export const platterHolds = (had: readonly string[], more: readonly string[]) => !(had.some(fillsPlatter) && more.some(onPlate)) && !(more.some(fillsPlatter) && had.some(onPlate))

/** ... nor is one of them taken away: there's no box it goes in whole */
export const takenAway = (ids: readonly string[]) => !ids.some(fillsPlatter)

/** the longest and the widest a thing in one piece is on a plate of a kind */
export const fitsOn = (kind: PlateKind) => PLATE_DIMS[kind].l - 2 * PLATE_EDGE
export const widthOn = (kind: PlateKind) => PLATE_DIMS[kind].w - 2 * PLATE_EDGE
/** the highest a thing in one piece stands on its plate */
export const SERVED_THICK = 0.1
/**
 * How big a thing's drawn on its plate against its size on the fire (`size` its length, width and thickness there, the bar's metres, longest
 * first): 1, the same thing from the fire to its customer; a little under where this portion of it (Dish makes each a little bigger or
 * smaller) would be over the edges of the plate it's served on alone. What comes off its stick in pieces is laid out in its room (offSkewer)
 */
export function servedBoost(id: string, size: readonly [number, number, number]): number {
  const [l, w, h] = size
  if (!onPlate(id) || inPieces(id) || !(l > 0)) return 1
  const kind = plateFor([id])
  return Math.min(1, fitsOn(kind) / l, w > 0 ? widthOn(kind) / w : 1, h > 0 ? SERVED_THICK / h : 1)
}

/** a place on a plate: across it (away from its customer) and along it (to their right) from its middle (the bar's metres), which layer it's
 * in; and the room there for what's laid out in pieces */
export type PlateSpot = { across: number; along: number; layer: number; room?: LayRoom }
/** where the n-th thing on a plate beyond what was ordered for it lies: one beside the other, then a layer over */
export const PLATE_SPREAD = 0.05
export const plateSide = (row: number) => ({ across: [0, -1, 1][row % 3], layer: Math.floor(row / 3) })

// ---- where each thing on a plate lies
const clampTo = (v: number, r: number) => (r <= 0 ? 0 : Math.min(r, Math.max(-r, v)))
/** how far out from its middle what's on a plate may reach, along it and across it (its flat and its low rim, to PLATE_EDGE of its edge), and
 * how square its corners are (a superellipse's power) */
const reach = (kind: PlateKind) => [PLATE_DIMS[kind].l / 2 - PLATE_EDGE, PLATE_DIMS[kind].w / 2 - PLATE_EDGE, kind === 'round' || kind === 'mame' ? 2 : 10] as const
/** the room something in pieces would have, and the least it does with on a plate that isn't the widest (square metres): a heap or a bundle
 * for one, as wide as a hand; in less it stands higher than it's broad */
const ROOM_WANT = 0.0285, ROOM_LEAST = 0.022
/** how square the corners of a room are: one among others on a plate; the only thing on a round one, its round */
const SHARED = 5, ROUND = 2
/** the plates tried for an order, the least first, how big what's on it is drawn there (1: as it is), and the least room for what's in pieces:
 * the first that holds it all with nothing over its edge or on one another */
const TRIED: readonly (readonly [PlateKind, number, number])[] = [
  ['mame', 1, ROOM_LEAST], ['round', 1, ROOM_LEAST], ['round', 0.95, ROOM_LEAST], ['long', 1, ROOM_LEAST], ['long', 0.95, ROOM_LEAST],
  ['wide', 1, ROOM_LEAST], ['wide', 1, 0.016], ['wide', 0.95, 0.016], ['wide', 0.9, 0.015], ['wide', 0.85, 0.014], ['wide', 0.8, 0.012],
]
/** how much of the smaller of two things may lie under the other, and of anything over the plate's edge: two fins over one another, a tail's tip */
export const LAP_MOST = 0.06, OVER_MOST = 0.02

/** where a plate's sampled along its length (the bar's metres): every COL, COLS of them, its middle the middle one, a little past its ends */
const COL = 0.007, COLS = 65, MID = (COLS - 1) / 2
/** a quarter of a superellipse of SHARED's power and of ROUND's (its height where it's k / ARC along), looked up */
const ARC = 64
const arcs = new Map<number, Float32Array>()
const arcOf = (power: number) => {
  let a = arcs.get(power)
  if (!a) { a = Float32Array.from({ length: ARC + 1 }, (_, k) => Math.pow(Math.max(0, 1 - Math.pow(k / ARC, power)), 1 / power)); arcs.set(power, a) }
  return a
}

/** (`aside`: what's beside the food, which may be tucked in under it a little) */
type Thing = { id: string; pieces: boolean; back: readonly number[]; front: readonly number[]; len: number; area: number; aside?: boolean }
const THINGS = new Map<string, Thing>()
function thingOf(id: string): Thing {
  let t = THINGS.get(id)
  if (!t) {
    const s = SERVED_SHAPES[id], back = s.back ?? [], front = s.front ?? [], len = s.size[0] / 1000
    t = { id, pieces: s.chunks > 1, back, front, len, area: s.chunks > 1 ? ROOM_WANT : back.reduce((a, b, i) => a + b + front[i], 0) * 1e-3 * (len / back.length) }
    THINGS.set(id, t)
  }
  return t
}
/** a set of garnish as one of the things on a plate: an ellipse its size */
function asideOf(name: GarnishName): Thing {
  let t = THINGS.get(`~${name}`)
  if (!t) {
    const [l, w] = GARNISHES[name].size, n = 9, half = Array.from({ length: n }, (_, k) => 5 * w * Math.sqrt(1 - ((2 * k + 1) / n - 1) ** 2))
    t = { id: `~${name}`, pieces: false, back: half, front: half, len: l / 100, area: (Math.PI / 4) * l * w * 1e-4, aside: true }
    THINGS.set(t.id, t)
  }
  return t
}
/** a thing's place: its middle, along the plate and toward its customer; and, in pieces, half its room each way */
type Place = { x: number; z: number; a: number; b: number }
type Plan = { places: Place[]; lap: number; over: number; room: number; cost: number; tucked: number }

/**
 * What an order's things (`things`, sized `s`) are laid out as on a plate of a kind: the best found of a few ways of starting (in a row; the
 * longest at the back and the rest before it; in columns; at random, the same every time), each shifted about till nothing's gained: least on
 * one another and over the edge first, then what's in pieces given its room, the longest at the back, the lot balanced about the plate's middle;
 * what's `aside` (the last of them, put with the rest where they lie already: `from`) to its customer's front right, clear of what's in one
 * piece as far as there's room; what's in pieces is laid round it (LayRoom.out)
 */
function arrange(kind: PlateKind, things: readonly Thing[], s: number, from?: readonly Place[]): Plan {
  const n = things.length, foods = things.filter((t) => !t.aside).length, [ra, rb, rp] = reach(kind), edge = arcOf(rp)
  const power = foods === 1 && rp === 2 ? ROUND : SHARED, arc = arcOf(power), round = power === ROUND ? Math.PI : 3.7, roomOf = (p: Place) => round * p.a * p.b
  // (the plate's own depth at each column, and each thing's reach there: from lo to hi, toward its customer)
  const depth = new Float32Array(COLS), lo = things.map(() => new Float32Array(COLS)), hi = things.map(() => new Float32Array(COLS))
  for (let k = 0; k < COLS; k++) { const u = Math.abs((k - MID) * COL) / ra; depth[k] = u >= 1 ? 0 : rb * edge[Math.floor(u * ARC)] }
  const over = new Float64Array(n), laps = new Float64Array(n * n), area = things.map((t) => t.area * s * s)
  const longest = things.reduce((m, t, i) => (!t.pieces && !t.aside && (m < 0 || t.len > things[m].len) ? i : m), -1)
  const fish = longest >= 0 && n > 1 && things[longest].len > 0.3 ? longest : -1
  /** a thing's reach over the columns and what of it's over the edge, at a place (its ends never more than a finger's breadth over the plate's) */
  const put = (i: number, p: Place) => {
    const t = things[i], L = lo[i], H = hi[i], half = t.pieces ? p.a : (t.len * s) / 2, m = t.back.length
    p.x = clampTo(p.x, Math.max(0, ra - half) + 0.012)
    let o = 0
    for (let k = 0; k < COLS; k++) {
      const u = ((k - MID) * COL - p.x) / half
      if (u <= -1 || u >= 1) { L[k] = 1; H[k] = -1; continue }
      if (t.pieces) { const f = Math.abs(u) * ARC, j = Math.floor(f), v = p.b * (arc[j] + (arc[j + 1] - arc[j]) * (f - j)); L[k] = p.z - v; H[k] = p.z + v } else {
        const f = Math.min(m - 1, Math.max(0, ((u + 1) / 2) * m - 0.5)), j = Math.min(m - 2, Math.floor(f)), g = f - j
        L[k] = p.z - (t.back[j] + (t.back[j + 1] - t.back[j]) * g) * 1e-3 * s
        H[k] = p.z + (t.front[j] + (t.front[j + 1] - t.front[j]) * g) * 1e-3 * s
      }
      const d = depth[k]
      o += Math.min(H[k] - L[k], Math.max(0, H[k] - d) + Math.max(0, -d - L[k]))
    }
    over[i] = (o * COL) / (t.pieces ? roomOf(p) : area[i])
  }
  const sizeOf = (i: number, places: readonly Place[]) => (things[i].pieces ? roomOf(places[i]) : area[i])
  /** how much two things lie on one another (of the smaller), `gap` kept between them counted as it were part of them */
  const lapOf = (i: number, j: number, places: readonly Place[], gap: number) => {
    let o = 0
    for (let k = 0; k < COLS; k++) { const v = Math.min(hi[i][k], hi[j][k]) - Math.max(lo[i][k], lo[j][k]) + gap; if (v > 0 && hi[i][k] > lo[i][k] && hi[j][k] > lo[j][k]) o += v }
    return (o * COL) / Math.min(sizeOf(i, places), sizeOf(j, places))
  }
  /** the room something in pieces has clear of what's aside */
  const clear = (i: number, places: readonly Place[]) => roomOf(places[i]) - (n > foods ? laps[i * n + n - 1] * Math.min(roomOf(places[i]), area[n - 1]) : 0)
  const taste = (places: readonly Place[]) => {
    let c = 0, x = 0, z = 0, w = 0
    for (let i = 0; i < n; i++) {
      const p = places[i], t = things[i], q = t.pieces ? clear(i, places) : area[i]
      if (t.aside) { c += 0.16 * ((p.x / ra - 0.5) ** 2 + (p.z / rb - 0.55) ** 2); continue }
      x += p.x * q; z += p.z * q; w += q
      if (t.pieces) {
        const short = Math.max(0, 1 - q / ROOM_WANT), slim = Math.max(p.a, p.b) / Math.min(p.a, p.b)
        c += 2.2 * short * short + 0.35 * Math.max(0, slim - 1.25) ** 2
      }
      if (i === fish && foods > 1) c += 0.5 * (p.z / rb + 0.5) + 0.8 * (p.x / ra) ** 2
    }
    return c + 1.2 * (x / w / ra) ** 2 + (fish < 0 || foods < 2 ? 1.2 : 0.2) * (z / w / rb) ** 2
  }
  const costOf = (places: readonly Place[]) => {
    let c = taste(places)
    for (let i = 0; i < n; i++) { c += 16 * over[i] + (over[i] > 0 ? 0.02 : 0); for (let j = 0; j < i; j++) c += (!things[i].aside ? 11 : things[j].pieces ? 0.1 : 2.4) * laps[i * n + j] }
    return c
  }
  const see = (i: number, places: readonly Place[]) => { put(i, places[i]); for (let j = 0; j < n; j++) if (j !== i) { const v = lapOf(i, j, places, PLATE_GAP); laps[i * n + j] = laps[j * n + i] = v } }

  // (the ways of starting)
  const rand = seededRandom(`${kind}|${things.map((t) => t.id).join(',')}`)
  let starts: Place[][] = []
  const fresh = (x: number, z: number): Place => ({ x, z, a: Math.min(0.092, ra), b: Math.min(0.072, rb) })
  const wide = things.map((t) => (t.pieces ? 0.18 : t.len * s)), all = wide.reduce((a, b) => a + b, 0)
  const row = (of: readonly number[], z: number, out: Place[]) => {
    const sum = of.reduce((a, i) => a + wide[i], 0)
    let x = -sum / 2
    for (const i of of) { out[i] = fresh((x + wide[i] / 2) * Math.min(1, (2 * ra) / Math.max(sum, 1e-6)), z); x += wide[i] }
  }
  const order = things.map((_, i) => i)
  if (from) {
    // (as they lie already, what's aside at the front right, the front left, or behind on the right)
    starts = [[0.55, 0.6], [-0.5, 0.6], [0.6, -0.6]].map(([x, z]) => [...from, fresh(x * ra, z * rb)])
  } else if (n === 1) starts.push([things[0].pieces ? { x: 0, z: 0, a: ra, b: rb } : fresh(0, 0)])
  else {
    for (const of of [order, [...order].reverse()]) {
      if (all < 2.6 * ra) { const p: Place[] = []; row(of, 0, p); starts.push(p) }
      const back = of.reduce((m, i) => (wide[i] > wide[m] ? i : m), of[0])
      if (kind === 'wide' || kind === 'long') {
        const p: Place[] = []
        row([back], -0.45 * rb, p); row(of.filter((i) => i !== back), 0.5 * rb, p); starts.push(p)
        if (n === 2) starts.push([-0.4, 0.4].map((k) => { const q = [...p]; q[of.find((i) => i !== back)!] = fresh(k * ra, 0.5 * rb); return q })[0])
        if (n > 2) { const q: Place[] = []; row(of.slice(0, Math.ceil(n / 2)), -0.5 * rb, q); row(of.slice(Math.ceil(n / 2)), 0.5 * rb, q); starts.push(q) }
      }
    }
    for (let t = 0; t < 3; t++) starts.push(things.map(() => fresh((rand() * 2 - 1) * ra * 0.6, (rand() * 2 - 1) * rb * 0.6)))
  }

  let best: Place[] = [], least = Infinity
  for (const start of starts) {
    const p = start.map((q) => ({ ...q }))
    for (let i = 0; i < n; i++) put(i, p[i])
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) laps[i * n + j] = laps[j * n + i] = lapOf(i, j, p, PLATE_GAP)
    let cost = costOf(p)
    for (const step of n === 1 ? [0.004, 0.002, 0.001] : [0.03, 0.015, 0.008, 0.004, 0.002]) for (let again = 0; again < 5; again++) {
      const was = cost
      for (let i = 0; i < n; i++) {
        const go = (dx: number, dz: number, da: number, db: number) => {
          const q = { ...p[i] }
          p[i].x += dx * step; p[i].z += dz * step; p[i].a = Math.min(ra, Math.max(0.055, p[i].a + da * step)); p[i].b = Math.min(rb, Math.max(0.045, p[i].b + db * step))
          see(i, p)
          const c = costOf(p)
          if (c < cost - 1e-7) { cost = c; return true }
          p[i] = q
          see(i, p)
          return false
        }
        if (!go(1, 0, 0, 0)) go(-1, 0, 0, 0)
        if (!go(0, 1, 0, 0)) go(0, -1, 0, 0)
        if (!things[i].pieces) continue
        // (a room moved out at one side, or in)
        if (!go(0.5, 0, 0.5, 0)) go(-0.5, 0, 0.5, 0)
        if (!go(0.5, 0, -0.5, 0)) go(-0.5, 0, -0.5, 0)
        if (!go(0, 0.5, 0, 0.5)) go(0, -0.5, 0, 0.5)
        if (!go(0, 0.5, 0, -0.5)) go(0, -0.5, 0, -0.5)
      }
      if (cost > was - 1e-6) break
    }
    if (cost < least) { least = cost; best = p.map((q) => ({ ...q })) }
  }
  // (how much of it lies on one another and over the edge, truly: without the gap)
  let lap = 0, out = 0, room = Infinity, tucked = 0
  for (let i = 0; i < n; i++) { put(i, best[i]); if (!things[i].aside) out = Math.max(out, over[i]) }
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) {
    const v = laps[i * n + j] = laps[j * n + i] = lapOf(i, j, best, 0)
    if (!things[i].aside) lap = Math.max(lap, v)
    else if (!things[j].pieces) tucked += v
  }
  for (let i = 0; i < n; i++) if (things[i].pieces) room = Math.min(room, clear(i, best))
  return { places: best, lap, over: out, room, cost: least, tucked }
}

/** how much of a set of garnish may be under the food; with more of it there there's no room for it, but for a small one (`SMALL`) maybe */
const TUCK_MOST = 0.45, SMALL: GarnishName = 'citrus'
/** an order's plate, how big what's on it is drawn there, and where each thing of it lies (in the order it was ordered); what garnish goes with
 * it and where its middle is (along the plate, toward its customer); and the middle of a whole fish that's on a leaf, the leaf laid by it */
export type PlatePlan = {
  kind: PlateKind; size: number; ids: readonly string[]; spots: readonly PlateSpot[]; lap: number; over: number
  garnish?: { set: GarnishName; x: number; z: number }; leaf?: { x: number; z: number }
}
const PLANS = new Map<string, PlatePlan>()
/** an order's plan by what's on its plate, whichever way round it was ordered (every heap takes the same room as another), and what's beside it */
const KNOWN = new Map<string, { kind: PlateKind; size: number; plan: Plan; power: number; garnish?: { set: GarnishName; x: number; z: number } }>()
export function platePlan(orders: readonly string[]): PlatePlan {
  const ids = orders.filter(onPlate), key = ids.join(',')
  const was = PLANS.get(key)
  if (was) return was
  const at = ids.map((_, i) => i).sort((a, b) => {
    const s = thingOf(ids[a]), t = thingOf(ids[b])
    return Number(s.pieces) - Number(t.pieces) || (s.pieces ? 0 : ids[a] < ids[b] ? -1 : ids[a] > ids[b] ? 1 : 0) || a - b
  })
  const things = at.map((i) => thingOf(ids[i])), set = garnishFor(ids), like = `${things.map((t) => (t.pieces ? '*' : t.id)).join(',')}~${set}`
  let known = KNOWN.get(like)
  if (!known) {
    let last: { kind: PlateKind; size: number; plan: Plan; worst: number } | undefined
    const least = things.reduce((a, t) => a + (t.pieces ? 0 : t.area), 0), heaps = things.filter((t) => t.pieces).length
    for (const [kind, size, room] of things.length ? TRIED : []) {
      const [a, b] = reach(kind), holds = 4 * a * b * (kind === 'round' || kind === 'mame' ? Math.PI / 4 : 0.99)
      // (too little for it whichever way it lay; only one thing, and that whole, on a little plate)
      if (kind !== 'wide' && (least * size * size + heaps * room > holds * 0.97 || (kind === 'mame' && (things.length > 1 || heaps)))) continue
      const plan = arrange(kind, things, size), worst = Math.max(plan.lap / LAP_MOST, plan.over / OVER_MOST, heaps ? room / plan.room : 0)
      if (!last || worst < last.worst || kind !== last.kind) last = { kind, size, plan, worst }
      if (worst <= 1) break
    }
    known = last ? { kind: last.kind, size: last.size, plan: last.plan, power: things.length === 1 && last.kind === 'round' ? ROUND : SHARED } : { kind: 'mame', size: 1, plan: { places: [], lap: 0, over: 0, room: 0, cost: 0, tucked: 0 }, power: ROUND }
    // (its garnish found a place there, the food moved over a little for it as far as it still lies as it should)
    const base = last
    if (base) for (const name of set ? [set, SMALL] : []) {
      const plan = arrange(base.kind, [...things, asideOf(name)], base.size, base.plan.places), { x, z } = plan.places[things.length]
      const lap = Math.max(LAP_MOST, base.plan.lap + 0.005), over = Math.max(OVER_MOST, base.plan.over + 0.004), room = Math.min(base.plan.room, ROOM_LEAST) * 0.85
      if (plan.tucked > TUCK_MOST || plan.lap > lap || plan.over > over || plan.room < room) continue
      known = { ...known, plan, garnish: { set: name, x, z } }
      break
    }
    KNOWN.set(like, known)
  }
  const spots: PlateSpot[] = ids.map(() => ({ across: 0, along: 0, layer: 0 })), { l, w } = PLATE_DIMS[known.kind], g = known.garnish
  at.forEach((i, k) => {
    const p = known.plan.places[k], [gl, gw] = g ? GARNISHES[g.set].size : [0, 0]
    // (its garnish's part of the room, where they meet: gl and gw centimetres)
    const out = g && Math.abs(g.x - p.x) < p.a + gl / 200 && Math.abs(g.z - p.z) < p.b + gw / 200 ? { x: g.x - p.x, z: g.z - p.z, a: gl / 200, b: gw / 200 } : undefined
    const room = things[k].pieces ? { along: 2 * p.a, across: 2 * p.b, power: known.power, out, plate: { a: l / 2, b: w / 2, round: PLATE_ROUND[known.kind], x: p.x, z: p.z, ...PLATE_LIP } } : undefined
    spots[i] = { across: -p.z, along: p.x, layer: 0, room }
  })
  const fish = ids.findIndex((id) => ON_LEAF.has(id)), leaf = fish < 0 ? undefined : { x: spots[fish].along, z: -spots[fish].across }
  const plan = { kind: known.kind, size: known.size, ids, spots, lap: known.plan.lap, over: known.plan.over, garnish: known.garnish, leaf }
  if (PLANS.size > 512) PLANS.clear()
  PLANS.set(key, plan)
  return plan
}

/** the plate a seat's order goes on: the least that holds it all, a whole fish and what's with it, three things on the wide one */
export const plateFor = (orders: readonly string[]): PlateKind => platePlan(orders).kind
/** how big what's on a seat's plate is drawn against its size: 1, or a little under where even the wide platter's too full for it */
export const crowdFor = (orders: readonly string[]) => platePlan(orders).size

/**
 * Where the `k`-th `id` of a seat's order (`orders`, as it was ordered) lies on its plate (platePlan's), and its room there. One beyond what's
 * ordered of it beside the rest (plateSide)
 */
export function plateSpotFor(orders: readonly string[], id: string, k: number): PlateSpot {
  const plan = platePlan(orders)
  let seen = 0, at = -1
  for (let i = 0; i < plan.ids.length && at < 0; i++) if (plan.ids[i] === id && seen++ === k) at = i
  if (at >= 0) return { ...plan.spots[at] }
  const d = plateSide(k)
  return { across: d.across * PLATE_SPREAD, along: 0, layer: d.layer }
}
