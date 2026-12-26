// (item 1458) The owner's own way across the kitchen, between his place behind the fire and the bar's first gate: the crew's (bar's KITCHEN_ROUTE) laid
// again for how wide he is (game/staff/roomyWay), and which of his hands would be in something along it (game/staff/gateHands, staff/ownerHands).
// GuestBar3D says what stands on the kitchen's floor; his walks (roasting/bossBed) and the keys' (Boss) have their ways laid here.
import * as THREE from 'three'
import type { Rect } from '@/game/kitchen/kitchenPath'
import { BESIDE, type HandWay } from '@/game/staff/gateHands'
import { piecesBy, type Near } from '@/game/staff/keptOff'
import { besideFelt, besideWay, drawnFor, evenly, lengthOf, roomBeside, roomFelt, roomOn, roomyWay, type Girth } from '@/game/staff/roomyWay'
import { keep } from '@/game/system/hotKeep'
import { BAR_GATES, BOSS_BED, COOK_NOTCH, GRILL_COUNTERS, GRILL_SCALE, gateOf, kitchenOf } from '@/shops/grill/bar'
import { COOK_TABLE, fromBar } from '@/shops/grill/roasting/kitchen'

type P = [number, number]
export const OWNER_WAY: {
  /** what stands on the kitchen's floor as he goes by it (along the first counter and across it, as GuestBar3D's kitchenBlocks has them) */
  solids: Rect[]
  /** (item 1950) the same, each just as it stands: what he's walked by with the keys */
  stand: Rect[]
  /** the last way laid, as his hands go by it */
  hands: HandWay | null
} = keep(import.meta.hot, 'OWNER_WAY', { solids: [], stand: [], hands: null })

/**
 * What stands on the kitchen's floor, for him, from the crew's (`solids`, each as it really stands): the cook table (which of them, and its two corners
 * as marked) open where his notch is cut into it; `more`: what only he's wide enough to go into (the bin under the used skewers' bucket), `by` so much
 * wider all round than it is
 */
export function ownerSolids(solids: readonly Rect[], table: number, c0: P, c1: P, more: readonly (Rect & { by?: number })[]) {
  const { along: [a0, a1], lay: [l0, l1] } = COOK_TABLE, notch = COOK_NOTCH
  const box = (al0: number, la0: number, al1: number, la1: number): Rect => {
    const x = [al0, al1].map((a) => c0[0] + ((c1[0] - c0[0]) * (a - a0)) / (a1 - a0)), z = [la0, la1].map((l) => c0[1] + ((c1[1] - c0[1]) * (l - l0)) / (l1 - l0))
    return { x0: Math.min(...x), z0: Math.min(...z), x1: Math.max(...x), z1: Math.max(...z) }
  }
  const own = [...solids.filter((_, i) => i !== table), box(a0, l0, notch.along[0], l1), box(notch.along[1], l0, a1, l1), box(notch.along[0], l0, notch.along[1], notch.lay[0])]
  OWNER_WAY.solids = [...own, ...more]
  OWNER_WAY.stand = [...own, ...more.map(({ x0, z0, x1, z1, by = 0 }) => ({ x0: x0 + by, z0: z0 + by, x1: x1 - by, z1: z1 - by }))]
}

/** how wide he is (the bar's units): 0.70 m with his hands at his sides (they reach 0.68, his head 0.62); with them drawn in, 0.43 at a counter's edge
 * (0.49 at his belly, under it: their sides are set back as much) */
const GIRTH: Girth = { free: 0.35, body: 0.215 }
/** with less room than this either side of him (the bar's units: 0.50 m) there's none for his waddle */
const WADDLE = 0.25
/** (item 1646) how far out from his middle he is as he walks where his way's narrow, his waddle held (the bar's units: the towel at his waist 0.46 m
 * out, turned a little toward the food waste bin as he went by it, his belly 0.40 at the prep counter's top; tests/e2e/_trips1476.mjs outside git),
 * and how far off what's beside him he's drawn in to be where there's less room than that (game/staff/roomyWay's drawnFor; item 1678: drawn in, held
 * still, his waddle, rock and sway, no narrower) */
const SNUG = { half: 0.235, off: 0.01 } as const
/** this near the first gate's middle (the bar's units) his way's left as it was: in between the warmer and the till counter's end, and through the
 * doorway (items 1034, 1452) */
const AT_GATE = 0.65
/** someone stood there, from their middle (the bar's units): gone round them, he keeps as far off as off a piece */
const FOLK_HALF = 0.1
/** how finely a way's looked along for where it's out of the kitchen or at the gate (the bar's units) */
const LOOK = 0.01

/** (item 1508) through a gate that swings out only (bar's Gate `out`: the one by the drinks' fridges), his way runs on a line of its own and is left
 * so (laid as the rest, between the plate rack and the sacks it went where they let the crew by, a step off its middle: his head 2 to 4 cm into the
 * rack's end): its points [how far in from the doorway's middle, how far off its middle line toward the plate racks], the bar's units. From out on
 * the floor's side past its leaf swung open, a little off the middle line through the doorway, away from the leaf's hinge; between the end of the
 * bar's bamboo lip (0.10 to 0.16 in, 0.226 off on the hinge's side) and the plate rack's corner (0.181 in, 0.212 off), at their head's height,
 * half way (0.438 apart: his head 0.5 across, drawn in for it, guestbar/ownerWalker's SUCK); the narrow way's middle between the plate rack and
 * the sacks, past the root crate; and off from the racks before he turns on, not to turn with his face into them (turning in at 0.06 off, his
 * glasses touched the rack's front) */
const LANE_LINE: readonly (readonly [number, number])[] = [[-0.5, 0.02], [0.05, 0.02], [0.171, -0.0072], [0.3, -0.024], [0.62, -0.024], [0.85, -0.1]]
/** the lane's ends (as LANE_LINE) and how far off its middle line a way's taken onto it */
const LANE = { out: -LANE_LINE[0][0], in: LANE_LINE[LANE_LINE.length - 1][0], side: 0.6 } as const

/** a place in the bar's frame, along the first counter and across it, as the kitchen's pieces are known; and back (its axes aren't quite a unit long) */
const flat = (v: THREE.Vector3): P => { const c = GRILL_COUNTERS[0], x = v.x - c.at.x, z = v.z - c.at.z; return [x * c.along.x + z * c.along.z, x * c.lay.x + z * c.lay.z] }
const unflat = ([a, l]: readonly [number, number]) => { const c = GRILL_COUNTERS[0]; return c.at.clone().addScaledVector(c.along, a / c.along.lengthSq()).addScaledVector(c.lay, l / c.lay.lengthSq()).setY(0) }
/** whether such a place is on the kitchen's floor (bar's inKitchen) */
const onFloorOf = () => { const k = kitchenOf(GRILL_COUNTERS); return ([a, l]: P) => a > k.along[0] && a < k.along[1] && l > k.lay[0] && l < k.lay[1] }

/** (item 1508) the gates that swing out only, as their lanes lie (the first counter's frame, as `flat`): the doorway's middle, the way in across it
 * and along it (each a unit long), how wide it is */
const lanesOf = () => BAR_GATES.flatMap((g, gi) => {
  const c = GRILL_COUNTERS[gi]
  if (g.out === undefined || !c) return []
  const mid = gateOf(c, g).mid, m = flat(mid), e = flat(mid.clone().add(c.lay)), n = Math.hypot(e[0] - m[0], e[1] - m[1]) || 1
  const s: P = [(e[0] - m[0]) / n, (e[1] - m[1]) / n]
  return [{ m, s, t: [-s[1], s[0]] as P, w: g.w }]
})
type Lane = ReturnType<typeof lanesOf>[number]
const laneS = (L: Lane, p: P) => (p[0] - L.m[0]) * L.s[0] + (p[1] - L.m[1]) * L.s[1]
const laneT = (L: Lane, p: P) => (p[0] - L.m[0]) * L.t[0] + (p[1] - L.m[1]) * L.t[1]
const inLaneBox = (L: Lane, p: P) => { const s = laneS(L, p); return s >= -LANE.out - 1e-6 && s <= LANE.in + 1e-6 && Math.abs(laneT(L, p)) <= LANE.side }
const laneAt = (L: Lane, s: number, t = 0): P => [L.m[0] + L.s[0] * s + L.t[0] * t, L.m[1] + L.s[1] * s + L.t[1] * t]
/** how far off the doorway's middle line its lane is this far in (NaN past its ends) */
const lineT = (s: number) => {
  for (let k = 0; k + 1 < LANE_LINE.length; k++) {
    const [s0, t0] = LANE_LINE[k], [s1, t1] = LANE_LINE[k + 1]
    if (s >= s0 - 1e-6 && s <= s1 + 1e-6) return t0 + (t1 - t0) * (s - s0) / (s1 - s0)
  }
  return NaN
}
/** (item 1950) the same, the world's metres, held at its ends' past them: where he's kept to, walked through it by the keys */
export const sideLine = (inward: number) => lineT(Math.min(LANE.in, Math.max(-LANE.out, inward / GRILL_SCALE))) * GRILL_SCALE
/** whether a place is on such a gate's lane */
const onLane = (L: Lane, p: P) => Math.abs(laneT(L, p) - lineT(laneS(L, p))) < 0.005
/**
 * (item 1508) A way through such a gate's doorway on its lane (LANE_LINE), what it had in the lane's box taken out: from where it comes into the
 * box to where it leaves it (from where it starts in it, to where it ends in it, on the lane's points past those). Ways through no such gate as
 * they were
 */
export function throughLanes(way: readonly P[], lanes: readonly Lane[] = lanesOf()): readonly P[] {
  let w = way
  for (const L of lanes) {
    let i = -1
    for (let k = 0; k + 1 < w.length && i < 0; k++) {
      const s0 = laneS(L, w[k]), s1 = laneS(L, w[k + 1])
      if (s0 === s1 || s0 * s1 > 0) continue
      const f = s0 / (s0 - s1), t = laneT(L, w[k]) + (laneT(L, w[k + 1]) - laneT(L, w[k])) * f
      if (Math.abs(t) <= L.w / 2 + 0.1) i = k
    }
    if (i < 0) continue
    let a = i, b = i + 1
    while (a >= 0 && inLaneBox(L, w[a])) a--
    while (b < w.length && inLaneBox(L, w[b])) b++
    const dir = laneS(L, w[i + 1]) > laneS(L, w[i]) ? 1 : -1
    const from = a >= 0 ? -Infinity : dir * laneS(L, w[0]), to = b < w.length ? Infinity : dir * laneS(L, w[w.length - 1])
    const line = (dir > 0 ? LANE_LINE : [...LANE_LINE].reverse()).filter(([s]) => dir * s > from && dir * s < to).map(([s, t]) => laneAt(L, s, t))
    w = [...(a >= 0 ? w.slice(0, a + 1) : [w[0]]), ...line, ...(b < w.length ? w.slice(b) : [w[w.length - 1]])]
  }
  return w
}

/**
 * His way laid for him: `path` is the crew's (the bar's frame, on the floor), from anywhere to anywhere, and comes back with what of it is across the
 * kitchen laid again, the rest as it was. `folk`: those stood in the kitchen it's been taken round; `on`: where he goes straight on to from its end,
 * his place (the crew's stop short of it), for his hands
 */
export function ownerWay(path: THREE.Vector3[], folk: readonly THREE.Vector3[] = [], on?: THREE.Vector3): THREE.Vector3[] {
  const { solids } = OWNER_WAY
  if (!solids.length || path.length < 2) return path
  // (item 1508: straight through a gate that swings out only, and left so)
  const lanes = lanesOf(), flatWay = path.map(flat), way = throughLanes(flatWay, lanes), gate = flat(gateOf(GRILL_COUNTERS[0], BAR_GATES[0]).mid), inside = onFloorOf()
  const fine = evenly(way, LOOK), last = fine.length - 1, apart = lengthOf(way) / last
  const asItWas = (p: P) => Math.hypot(p[0] - gate[0], p[1] - gate[1]) < AT_GATE || !inside(p) || lanes.some((L) => inLaneBox(L, p) && onLane(L, p))
  let i = 0, j = last
  while (i <= last && asItWas(fine[i])) i++
  while (j > i && asItWas(fine[j])) j--
  // (item 1508: as it was, but straight through a gate that swings out only)
  if (i >= j) return way === flatWay ? path : way.map(unflat)
  const by = folk.length ? [...solids, ...folk.map((v) => { const [a, l] = flat(v); return { x0: a - FOLK_HALF, z0: l - FOLK_HALF, x1: a + FOLK_HALF, z1: l + FOLK_HALF } })] : solids
  const laid = roomyWay(way, by, GIRTH, [i * apart, (last - j) * apart])
  OWNER_WAY.hands = handsAlong(on ? [...laid, flat(on)] : laid, gate) ?? OWNER_WAY.hands
  return laid.map(unflat)
}

/** what of a way is in the kitchen and through the first gate's doorway, as his hands go by it (the world's); null with the shop not drawn yet */
function handsAlong(way: readonly P[], gate: P): HandWay | null {
  const f = BOSS_BED.frame
  if (!f) return null
  f.updateWorldMatrix(true, false)
  const world = (p: P) => f.localToWorld(fromBar(unflat(p))), o = world([0, 0]), along = world([1, 0]).sub(o), lay = world([0, 1]).sub(o)
  const inside = onFloorOf(), places = evenly(way, BESIDE.step / GRILL_SCALE).filter((p) => Math.hypot(p[0] - gate[0], p[1] - gate[1]) < AT_GATE / 2 || inside(p))
  const at = places.map(world), right = Math.sign(along.x * lay.z - along.z * lay.x)
  return {
    x: Float32Array.from(at, (w) => w.x), z: Float32Array.from(at, (w) => w.z), by: besideWay(places, OWNER_WAY.solids, right, BESIDE.reach / GRILL_SCALE, WADDLE),
    // (item 1646: drawn in, held still, where it's narrower than he is)
    snug: Float32Array.from(roomBeside(places, OWNER_WAY.solids), (r) => drawnFor(r - SNUG.off, SNUG.half)),
  }
}
/**
 * (item 1646) His turn-off on the kitchen's floor on his way to `to` (both the bar's frame): moved on toward that, as little as it takes, to be as far off
 * what stands in the kitchen as the rest of his way across it's kept where there's room for that (GIRTH.free); as it was, the kitchen not looked at yet
 */
export function ownerTurn(turn: THREE.Vector3, to: THREE.Vector3): THREE.Vector3 {
  const { solids } = OWNER_WAY
  if (!solids.length) return turn
  return unflat(roomOn(flat(turn), flat(to), solids, GIRTH.free)).setY(turn.y)
}

/** (item 1950) the kitchen's edges, as pieces: the bars' cook's faces and its walls (its gates' doorways in them too: walked through one, he's kept to its line) */
let edges: Rect[] | null = null
/** (item 1950) what stands in the kitchen, and its edges, within `r` of a place on its floor (the bar's frame), walked there by the keys: how far off each
 * is (the bar's units), and the way straight off it, along the first counter (x) and across it (z), into `out`; how many. Nothing made */
export function nearInKitchen(v: THREE.Vector3, r: number, out: Near[]) {
  const c = GRILL_COUNTERS[0], x = v.x - c.at.x, z = v.z - c.at.z, a = x * c.along.x + z * c.along.z, l = x * c.lay.x + z * c.lay.z
  if (!edges) {
    const { along: [a0, a1], lay: [l0, l1] } = kitchenOf(GRILL_COUNTERS), F = 9
    edges = [{ x0: a0 - F, z0: l0 - F, x1: a0, z1: l1 + F }, { x0: a1, z0: l0 - F, x1: a1 + F, z1: l1 + F }, { x0: a0 - F, z0: l0 - F, x1: a1 + F, z1: l0 }, { x0: a0 - F, z0: l1, x1: a1 + F, z1: l1 + F }]
  }
  return piecesBy(edges, a, l, r, out, piecesBy(OWNER_WAY.stand, a, l, r, out))
}

/** (item 1646) out on the floor, the shop's map's felt for beside his way every so far (the bar's units), a square half that across asked about each time */
const FEEL = 0.02, FELT_AT = new THREE.Vector3()
/**
 * (item 1646) What's by his way out on the floor from the bar's first gate to the way in's door (`way`, the bar's frame, from the gate's middle), felt for on
 * the shop's map at his hands' height (`taken`, the world's: bossBed's handsTaken), for his hands and how far he's drawn in as he goes along it
 * (game/staff/gateHands' HandWay: RIGHT or LEFT where a hand hanging there would be in something, TIGHT where there's no room for his waddle, snug as
 * across the kitchen), put on the end of `kitchen`'s (what's by his way across the kitchen as ownerWay's just laid it; null, none laid) as OWNER_WAY.hands.
 * Where the kitchen's has it (by the gate) or it's on the kitchen's floor, not again; the door's own doorway has his hands from its leaves on (ownerHands'
 * slideLane)
 */
export function floorHands(way: readonly THREE.Vector3[], taken: (w: THREE.Vector3, half: number) => boolean, kitchen: HandWay | null) {
  const f = BOSS_BED.frame
  if (!f || way.length < 2) return
  f.updateWorldMatrix(true, false)
  const world = (p: P) => f.localToWorld(fromBar(unflat(p))), o = world([0, 0]), along = world([1, 0]).sub(o), lay = world([0, 1]).sub(o)
  const gate = flat(gateOf(GRILL_COUNTERS[0], BAR_GATES[0]).mid), inside = onFloorOf(), right = Math.sign(along.x * lay.z - along.z * lay.x)
  const places = evenly(way.map(flat), BESIDE.step / GRILL_SCALE).filter((p) => Math.hypot(p[0] - gate[0], p[1] - gate[1]) >= AT_GATE / 2 && !inside(p))
  if (!places.length) return
  // (asked about some ten thousand times as his way's laid, as he sets off: the place on the world's floor straight from the bar's, as world() has it)
  const felt = (x: number, z: number) => taken(FELT_AT.set(o.x + along.x * x + lay.x * z, o.y + along.y * x + lay.y * z, o.z + along.z * x + lay.z * z), (FEEL * GRILL_SCALE) / 2)
  const by = besideFelt(places, felt, right, BESIDE.reach / GRILL_SCALE, WADDLE, FEEL)
  const snug = Float32Array.from(roomFelt(places, felt, right, SNUG.half + FEEL, FEEL), (r) => drawnFor(r - SNUG.off, SNUG.half))
  const at = places.map(world), was = kitchen
  const n = was ? was.x.length : 0, x = new Float32Array(n + at.length), z = new Float32Array(n + at.length), all = new Uint8Array(n + at.length), sn = new Float32Array(n + at.length)
  if (was) { x.set(was.x); z.set(was.z); all.set(was.by); if (was.snug) sn.set(was.snug) }
  at.forEach((w, i) => { x[n + i] = w.x; z[n + i] = w.z; all[n + i] = by[i]; sn[n + i] = snug[i] })
  OWNER_WAY.hands = { x, z, by: all, snug: sn }
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __ownerWay: OWNER_WAY })
