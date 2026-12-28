// The yard behind the shop (item 1976, the owner's 「將垃圾桶往後院移動，所以門前與門後的深度須拉高，並在後院追加路燈，路燈電費不算本店，
// 晚上會自動亮。」): the ground run further out before and behind the shop, a road before it (room for the deliveries' small truck and for people to
// pass it), a concrete yard behind it with the stock room's back door, its steps, the bins in a row with their backs to the house, a low wall of
// concrete blocks along the back lane and the town's street lamp at its corner. Where each stands, how the stock keeper goes out to the bins and
// back, how the lamp comes on at dusk (nobody's to switch, nor on the shop's bill), how the moths go round it, and where the truck and the
// owner's scooter may stand. Pure: guestbar/backyard, guestbar/ground, guestbar/floors, guestbar/stocker and guestbar/yardLamp lay it out.
//
// All in the room floor's frame (guestbar/floors' group: x across the front, z toward the street, y up from the boards; 0.59 of it a metre of the
// people's), as game/world/groundLayout.
import type { Rect } from './groundLayout'

/** the building's lines the yard's laid out from: the stock room's base's two ends and its back line, its back wall's inside face; the line of the
 * rest of the back; how far the stone plinth stands out from them; the outermost of the building's right side (its plinth's foot) */
export interface BackLines { stock: readonly [number, number]; stockBack: number; wall: number; back: number; plinthOut: number; right: number }
/** a piece's reach about its own origin (its front toward its +z) and its size in the floor's frame */
export interface PieceSize { x: readonly [number, number]; z: readonly [number, number]; scale: number }

/** how much further out the ground runs than the strip of earth there was: a road before the shop, the yard and the back lane behind it */
export const DEEPER = { front: 1.0, back: 1.35 } as const
/** heights: the yard's slab's top (1.3 cm over the earth), the asphalt's (4 mm over it) */
export const SLAB_Y = -0.449, ROAD_Y = -0.458
/** the road before the shop starts this far past the bed's curb (the strip of earth between them as it was and 3 cm more: its puddles, its last
 * stepping stone and the cats' line on it); its concrete gutter's width */
export const ROAD_FROM = 0.454, ROAD_GUTTER = 0.1

/** the back door, a sliding door (item 2018: its foot and its top in the grooves of its sill and its head): the clear way through, its posts, its head and the top of
 * its frame; its middle's distance from the stock room's near end (past the water bottles' rack, before the drinks' cartons) */
export const BACK_DOOR = { clear: 0.56, post: 0.03, head: 1.36, top: 1.41, along: 0.934 } as const
/** its steps: the landing's depth at the floor's level, how many steps down off it and how deep each tread; their width; how far past the house's
 * base the landing starts (the sill over the plinth's top) */
export const BACK_STEPS = { landing: 0.45, treads: 3, tread: 0.16, width: 0.75, from: 0.02 } as const
/** the low wall: how far its near face stands from the house's back line behind the stock room, how thick, how high; how far the slab runs past it */
export const YARD_WALL = { from: 1.45, thick: 0.09, high: 0.27, past: 0.02 } as const
/** the row of bins: how far off the plinth's foot their backs stand, the gap from the steps to the first, between the dumpster and the recycling
 * bins and on to the food drum (as they stood at the front) */
export const BIN_ROW = { off: 0.03, first: 0.08, gap: 0.08, drum: 0.06 } as const

/** the crates to the steps' other side, their ends to the lane: how wide each lot is, how far apart they and the steps are */
export const CRATES = { wide: 0.3, apart: 0.04, gap: 0.05, deep: 0.39 } as const

/** (item 2011, the owner's 「增加紙箱回收區域…並且資源回收區有遮雨棚」) the cardboard's corner beside the bins, where the pots stood (by the building's side now): the
 * flat stack on its pallet (`top`: its top over the slab, a cat's nest), the cats' box's middle (its front to the lane), the big carton laid on its side (its
 * mouth to the lane: `h` high, its board `t`). x along the house from the food drum's end, z from the bins' backs' line, less than 0 out to the lane
 * (blender/cardboardarea.py's PILE, DEN) */
export const PAPER = {
  pile: { x: [0.016, 0.446], z: [-0.462, -0.024], top: 0.165 }, box: [0.783, -0.2], den: { x: [1.0205, 1.38], z: [-0.515, -0.03], h: 0.285, t: 0.007 },
} as const
/** and the roof over it and the recycling (the dumpster's lids swing up: left out from under it), in the same frame: its ends, its low edge (over the slab at `y`,
 * rising `fall` for one in toward the house), its back edge; its posts two and two in the gaps between the bins, half a post's width */
export const YARD_ROOF = { x: [-1.69, 1.466], drip: -0.677, back: 0.063, y: 1.5, fall: 0.243, posts: [-1.629, -0.052, 1.418], rows: [-0.407, -0.007], post: 0.025 } as const

/** (item 2011, his 「把側邊的紙箱與種菜區對調」) the kitchen's pots, the bucket and the hose along the foot of the building's side by the door, where the cats' box was:
 * where each stands back from the strip's front, and how far out from the foot its middle; how much of the strip they take, back and out (none of its
 * tufts there; the cats' line along it further out) */
export const SIDE_PLOT = { onions: [0.22, 0.118], aloe: [0.475, 0.105], shiso: [0.655, 0.13], bucket: [0.86, 0.135], hose: [1.12, 0.155], back: 1.44, out: 0.36 } as const

export interface YardPlan {
  /** the back door: its middle, its clear way's two sides, its wall's inside and outside; how far its leaf slides (toward +x) */
  door: { x: number; clear: [number, number]; inside: number; outside: number; slide: number }
  /** its steps: their sides, the edge of each level from the house out (the landing's outer edge first) and each level's height (the landing first,
   * the slab last) */
  steps: { x: [number, number]; from: number; edges: number[]; y: number[] }
  /** the slab, in rects (clear of the plinth, the gutter and the water meter) */
  slab: Rect[]
  /** the wall: its two faces, its runs along x (open before the dumpster, for the truck that empties it) */
  wall: { z: [number, number]; runs: [number, number][]; gap: [number, number] }
  /** where the bins' own origins are, turned round to face the lane, and the ground each stands on */
  dumpster: [number, number]; cart: [number, number]; drum: [number, number]
  boxes: { dumpster: Rect; cart: Rect; drum: Rect }
  /** the beer and milk crates by the steps, moved out from where the door is now: their stretch (the beer's the far half), their backs' line */
  crates: { x: [number, number]; back: number }
  /** (item 2011) the cardboard's: from the drum's end to short of the meters, its back the bins' (the pots and the hose by the tap till then) */
  paper: { x: [number, number]; back: number }
  /** the street lamp: its pole's foot, its head over the yard */
  lamp: { pole: [number, number]; head: [number, number, number]; top: number }
  /** the line the stock keeper walks along the yard, between the bins' fronts and the wall */
  lane: number
  /** the plinth's foot behind the house: the stock room's, and past `turn` the rest's, further in */
  foot: { back: number; inner: number; turn: number }
}

/** a piece turned half round, its front to the lane: where its origin goes for its back to stand on `back` and its end nearer the steps at `x0` */
function turnedAt(p: PieceSize, x0: number, back: number): { at: [number, number]; box: Rect } {
  const s = p.scale
  const at: [number, number] = [x0 + p.x[1] * s, back + p.z[0] * s]
  return { at, box: [at[0] - p.x[1] * s, at[1] - p.z[1] * s, at[0] - p.x[0] * s, at[1] - p.z[0] * s] }
}

/** the yard laid out behind the building: `meter` what the water meter takes of the ground (with the space kept round it), `gutter` how far out
 * the gutter along the rest of the back comes */
export function yardPlan(b: BackLines, sizes: { dumpster: PieceSize; cart: PieceSize; drum: PieceSize }, meter: Rect | null, gutter: number): YardPlan {
  const mid = b.stock[0] + BACK_DOOR.along, half = BACK_DOOR.clear / 2
  const from = b.stockBack - BACK_STEPS.from
  const edges = [from - BACK_STEPS.landing]
  for (let k = 0; k < BACK_STEPS.treads; k++) edges.push(edges[k] - BACK_STEPS.tread)
  const rises = BACK_STEPS.treads + 1, y = Array.from({ length: rises + 1 }, (_, k) => (SLAB_Y * k) / rises)
  const sx: [number, number] = [mid - BACK_STEPS.width / 2, mid + BACK_STEPS.width / 2]
  const wallIn = b.stockBack - YARD_WALL.from, wallOut = wallIn - YARD_WALL.thick
  const foot = b.stockBack - b.plinthOut, back = foot - BIN_ROW.off
  const D = turnedAt(sizes.dumpster, sx[1] + BIN_ROW.first, back)
  const C = turnedAt(sizes.cart, D.box[2] + BIN_ROW.gap, back)
  const F = turnedAt(sizes.drum, C.box[2] + BIN_ROW.drum, back)
  // (the slab: its left end out past the building's corner, the wall's end and the crates' a hand in from it; its back along the plinth behind the
  // stock room, along the gutter's curb on from there, round the water meter's own ground)
  const L = b.stock[0] - 0.15, Ls = b.stock[0] - 0.21, R = b.right, zs = wallOut - YARD_WALL.past, gx = b.stock[1] + b.plinthOut - 0.012
  const zm = meter ? Math.min(meter[1] - 0.005, foot - 0.3) : foot - 0.3
  const slab: Rect[] = [[Ls, zs, R, zm], [Ls, zm, gx, foot - 0.002], [gx, zm, meter ? meter[0] : R, gutter - 0.002]]
  if (meter && R - meter[2] > 0.02) slab.push([meter[2], zm, R, gutter - 0.002])
  const gap: [number, number] = [D.box[0] - 0.12, D.box[2] + 0.12]
  const pole: [number, number] = [b.stock[0] - 0.311, wallOut + 0.07]
  return {
    door: { x: mid, clear: [mid - half, mid + half], inside: b.wall, outside: b.stockBack, slide: BACK_DOOR.clear + BACK_DOOR.post },
    steps: { x: sx, from, edges, y },
    slab,
    wall: { z: [wallOut, wallIn], runs: [[L, gap[0]], [gap[1], R]], gap },
    dumpster: D.at, cart: C.at, drum: F.at, boxes: { dumpster: D.box, cart: C.box, drum: F.box },
    crates: { x: [sx[0] - CRATES.gap - 2 * CRATES.wide - CRATES.apart, sx[0] - CRATES.gap], back },
    paper: { x: [F.box[2] + 0.12, (meter ? meter[0] : R) - 0.06], back: gutter - 0.03 },
    lamp: { pole, head: [pole[0] + 0.55, 1.95, wallIn + 0.02], top: 2.7 },
    lane: (Math.min(D.box[1], edges[edges.length - 1]) + wallIn) / 2 + 0.02,
    foot: { back: foot, inner: b.back - b.plinthOut, turn: b.stock[1] + b.plinthOut },
  }
}

/** (item 2011) a rect of the cardboard's corner's (PAPER, YARD_ROOF) in the floor's frame; the box's ground its flaps' as well (blender/cardboardbox.py's, turned to
 * the lane); what stands on the slab there: the stack, the box, the big carton, the roof's posts; and what the roof keeps dry */
const inPaper = (p: YardPlan, x: readonly [number, number], z: readonly [number, number]): Rect => [p.paper.x[0] + x[0], p.paper.back + z[0], p.paper.x[0] + x[1], p.paper.back + z[1]]
export function paperRects(p: YardPlan): { pile: Rect; box: Rect; den: Rect; posts: Rect[] } {
  const { pile, box, den } = PAPER, R = YARD_ROOF, w = R.post + 0.011
  return {
    pile: inPaper(p, pile.x, pile.z), box: inPaper(p, [box[0] - 0.311, box[0] + 0.219], [box[1] - 0.208, box[1] + 0.17]), den: inPaper(p, den.x, den.z),
    posts: R.posts.flatMap((x) => R.rows.map((z) => inPaper(p, [x - w, x + w], [z - w, z + w]))),
  }
}
/** (item 2010) how the cardboard (its stack and its big carton, one piece of the shop's editor) stands from where the plan has it: along and out (the floor's frame), turned (radians)
 * about the corner it's laid out from, its size, how far up off the slab */
export type PaperMove = { x: number; z: number; turn: number; size: number; up: number }
export const PAPER_PUT: PaperMove = { x: 0, z: 0, turn: 0, size: 1, up: 0 }
/** and one of its rects (paperRects' stack or carton) as it stands: all it takes of the ground */
export function movedPaper(p: YardPlan, r: Rect, by: PaperMove): Rect {
  const c = Math.cos(by.turn) * by.size, s = Math.sin(by.turn) * by.size, ox = p.paper.x[0], oz = p.paper.back, xs: number[] = [], zs: number[] = []
  for (const x of [r[0] - ox, r[2] - ox]) for (const z of [r[1] - oz, r[3] - oz]) { xs.push(x * c + z * s); zs.push(z * c - x * s) }
  return [ox + by.x + Math.min(...xs), oz + by.z + Math.min(...zs), ox + by.x + Math.max(...xs), oz + by.z + Math.max(...zs)]
}
export const roofOver = (p: YardPlan): Rect => inPaper(p, YARD_ROOF.x, [YARD_ROOF.drip, YARD_ROOF.back])

/** how high the foot stands behind the shop at (x, z): from the stock room's floor out over the landing and down its steps to the slab (each step's edge eased
 * over a hand's breadth: the foot goes down onto the next tread, it doesn't fall to it), the slab to either side of them; null where that's not the yard
 * (in the shop) */
export function yardFoot(p: YardPlan, x: number, z: number): number | null {
  if (z > p.steps.from + 0.12) return null
  const { edges, y } = p.steps, e = 0.045
  if (x < p.steps.x[0] - 0.02 || x > p.steps.x[1] + 0.02) return y[y.length - 1]
  for (let k = 0; k < edges.length; k++) {
    if (z >= edges[k] + e) return y[k]
    if (z > edges[k] - e) { const t = (edges[k] + e - z) / (2 * e); return y[k] + (y[k + 1] - y[k]) * t * t * (3 - 2 * t) }
  }
  return y[y.length - 1]
}

/** the way out to the bins from inside the stock room: before the door inside (`stand`: side on to it to slide it, clear of the water bottles' rack and the
 * cartons either side), through it, on the landing, down at the steps' foot on the lane; and where he stands on the landing to slide it shut behind him as he
 * goes home (`shut`) */
export function yardWay(p: YardPlan): { stand: [number, number]; sill: [number, number]; landing: [number, number]; foot: [number, number]; shut: [number, number] } {
  const x = p.door.x
  return { stand: [x - 0.025, p.door.inside + 0.39], sill: [x, p.door.outside + 0.02], landing: [x, (p.steps.from + p.steps.edges[0]) / 2], foot: [x, p.lane],
    shut: [x - 0.165, p.door.outside - 0.39] }
}

/** the back door as a way out into the rain (game/staff/rainTrip's measures, the way in's: out past `door` an umbrella's in hand, by `open` it's all the way open, its
 * rim off the `wall`): where that frame's origin is, its z out to the back lane and its x toward the building's near end (the floor's turned about). An
 * umbrella's taken up just past the open leaf (its rod behind him 2 cm clear of it) and open all the way by the first step down */
export const backWay = (p: YardPlan): { x: number; z: number } => ({ x: p.door.x, z: p.door.outside + 0.39 })

/** the pull let into the leaf's two faces (blender/backyard.py's), at the edge that's drawn back: how far from the leaf's middle and how high the hand has it;
 * how far out from the house's line the leaf runs; how far off its middle plane the hand is; and how far off the doorway's posts it's kept (open, the pull's gone
 * in past the one) */
export const PULL = { x: -0.269, y: 0.585, out: 0.054, off: 0.045, clear: 0.03 } as const
/** where the hand's on the leaf slid `k` open, from the stock room or from `outside` ([x, y, z]) */
export function pullAt(p: YardPlan, k: number, outside: boolean, out: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const x = p.door.x + PULL.x + p.door.slide * k
  out[0] = Math.min(p.door.clear[1] - PULL.clear, Math.max(p.door.clear[0] + PULL.clear, x))
  out[1] = PULL.y
  out[2] = p.door.outside - PULL.out + (outside ? -PULL.off : PULL.off)
  return out
}

// ---- the street lamp

/** how it comes on (s): two flashes as it strikes, then it warms up to its full light; and how quick it goes out */
export const LAMP_ON = { flashes: [[0.08, 0.17, 0.55], [0.52, 0.6, 0.75], [0.78, 0.84, 0.35]] as const, from: 1.05, full: 3.6, out: 0.3 }
/** the lamp's light, 0..1, `t` seconds after dusk switched it on (or dawn off): its own light cell's doing, not the shop's switches' */
export function streetLampAt(on: boolean, t: number): number {
  if (!on) return Math.max(0, 1 - t / LAMP_ON.out)
  for (const [a, b, k] of LAMP_ON.flashes) if (t >= a && t < b) return k
  if (t < LAMP_ON.from) return t > 0.17 ? 0.05 : 0
  const k = Math.min(1, (t - LAMP_ON.from) / (LAMP_ON.full - LAMP_ON.from))
  return 0.22 + 0.78 * k * (2 - k)
}
/** the parts of the day it's lit in: from dusk through the night, out again at dawn */
export const lampLit = (sky: string): boolean => sky === 'dusk' || sky === 'night'

/** the moths about it: how many, the nearest and the furthest they come to the lamp's glass (the floor's units) */
export const MOTHS = { n: 3, near: 0.055, far: 0.26 } as const
/** where the i-th moth is about the lamp's glass at `t` seconds: round it in loops that never close up (three turns of different lengths), swinging
 * in close and out again, now and then a dart at the glass; written into `out` */
export function mothAt(i: number, t: number, out: { x: number; y: number; z: number }) {
  const w = 1.7 + i * 0.37, a = t * w + i * 2.1 + 0.8 * Math.sin(t * 0.9 + i), dart = Math.max(0, Math.sin(t * 0.53 + i * 1.9)) ** 6
  const r = MOTHS.near + (MOTHS.far - MOTHS.near) * (0.5 + 0.28 * Math.sin(t * 1.31 + i * 4.2) + 0.2 * Math.sin(t * 2.9 + i)) * (1 - 0.85 * dart)
  const up = 0.7 * Math.sin(t * 1.9 + i * 2.6)
  const flat = Math.sqrt(1 - Math.min(0.9, up * up))
  out.x = Math.cos(a) * r * flat; out.y = -0.02 + up * r * 0.8; out.z = Math.sin(a) * r * flat
  return out
}

// ---- the ground before the shop

/** where the deliveries' small truck may stop before the shop, on the road: from the building's left end along it, its near side off the strip of
 * earth (`walk` left between it and the bed's curb for people to pass), a small truck 2.0 long and 0.86 wide (3.4 m by 1.47); and where the owner's
 * scooter stands, on the gravel beside the menu board (`board`: the board's near end; `front`: the shop's front) */
export const PARK = { truck: { long: 3.0, wide: 0.86, walk: 0.47 }, scooter: { long: 1.05, wide: 0.5, off: 0.3, clear: 0.13 } } as const
export function parking(f: { left: number; front: number; curb: number; board: number }): { truck: Rect; scooter: Rect } {
  const z = f.curb + PARK.truck.walk
  const s = PARK.scooter, x1 = f.board - s.clear
  return {
    truck: [f.left + 0.02, z, f.left + 0.02 + PARK.truck.long, z + PARK.truck.wide],
    scooter: [x1 - s.long, f.front + s.off, x1, f.front + s.off + s.wide],
  }
}
