// (item 1458) The owner's own way across the kitchen, between his place behind the fire and the bar's first gate: the crew's (bar's KITCHEN_ROUTE) laid
// again for how wide he is (game/staff/roomyWay), and which of his hands would be in something along it (game/staff/gateHands, staff/ownerHands).
// GuestBar3D says what stands on the kitchen's floor; his walks (roasting/bossBed) and the keys' (Boss) have their ways laid here.
import * as THREE from 'three'
import type { Rect } from '@/game/kitchen/kitchenPath'
import { BESIDE, type HandWay } from '@/game/staff/gateHands'
import { besideWay, evenly, lengthOf, roomyWay, type Girth } from '@/game/staff/roomyWay'
import { keep } from '@/game/system/hotKeep'
import { BAR_GATES, BOSS_BED, COOK_NOTCH, GRILL_COUNTERS, GRILL_SCALE, gateOf, kitchenOf } from '@/shops/grill/bar'
import { COOK_TABLE, fromBar } from '@/shops/grill/roasting/kitchen'

type P = [number, number]
export const OWNER_WAY: {
  /** what stands on the kitchen's floor as he goes by it (along the first counter and across it, as GuestBar3D's kitchenBlocks has them) */
  solids: Rect[]
  /** the last way laid, as his hands go by it */
  hands: HandWay | null
} = keep(import.meta.hot, 'OWNER_WAY', { solids: [], hands: null })

/**
 * What stands on the kitchen's floor, for him, from the crew's (`solids`, each as it really stands): the cook table (which of them, and its two corners
 * as marked) open where his notch is cut into it; `more`: what only he's wide enough to go into (the bin under the used skewers' bucket)
 */
export function ownerSolids(solids: readonly Rect[], table: number, c0: P, c1: P, more: readonly Rect[]) {
  const { along: [a0, a1], lay: [l0, l1] } = COOK_TABLE, notch = COOK_NOTCH
  const box = (al0: number, la0: number, al1: number, la1: number): Rect => {
    const x = [al0, al1].map((a) => c0[0] + ((c1[0] - c0[0]) * (a - a0)) / (a1 - a0)), z = [la0, la1].map((l) => c0[1] + ((c1[1] - c0[1]) * (l - l0)) / (l1 - l0))
    return { x0: Math.min(...x), z0: Math.min(...z), x1: Math.max(...x), z1: Math.max(...z) }
  }
  OWNER_WAY.solids = [...solids.filter((_, i) => i !== table), box(a0, l0, notch.along[0], l1), box(notch.along[1], l0, a1, l1), box(notch.along[0], l0, notch.along[1], notch.lay[0]), ...more]
}

/** how wide he is (the bar's units): 0.70 m with his hands at his sides (they reach 0.68, his head 0.62); with them drawn in, 0.43 at a counter's edge
 * (0.49 at his belly, under it: their sides are set back as much) */
const GIRTH: Girth = { free: 0.35, body: 0.215 }
/** with less room than this either side of him (the bar's units: 0.50 m) there's none for his waddle */
const WADDLE = 0.25
/** this near the first gate's middle (the bar's units) his way's left as it was: in between the warmer and the till counter's end, and through the
 * doorway (items 1034, 1452) */
const AT_GATE = 0.65
/** someone stood there, from their middle (the bar's units): gone round them, he keeps as far off as off a piece */
const FOLK_HALF = 0.1
/** how finely a way's looked along for where it's out of the kitchen or at the gate (the bar's units) */
const LOOK = 0.01

/** a place in the bar's frame, along the first counter and across it, as the kitchen's pieces are known; and back (its axes aren't quite a unit long) */
const flat = (v: THREE.Vector3): P => { const c = GRILL_COUNTERS[0], x = v.x - c.at.x, z = v.z - c.at.z; return [x * c.along.x + z * c.along.z, x * c.lay.x + z * c.lay.z] }
const unflat = ([a, l]: readonly [number, number]) => { const c = GRILL_COUNTERS[0]; return c.at.clone().addScaledVector(c.along, a / c.along.lengthSq()).addScaledVector(c.lay, l / c.lay.lengthSq()).setY(0) }
/** whether such a place is on the kitchen's floor (bar's inKitchen) */
const onFloorOf = () => { const k = kitchenOf(GRILL_COUNTERS); return ([a, l]: P) => a > k.along[0] && a < k.along[1] && l > k.lay[0] && l < k.lay[1] }

/**
 * His way laid for him: `path` is the crew's (the bar's frame, on the floor), from anywhere to anywhere, and comes back with what of it is across the
 * kitchen laid again, the rest as it was. `folk`: those stood in the kitchen it's been taken round; `on`: where he goes straight on to from its end,
 * his place (the crew's stop short of it), for his hands
 */
export function ownerWay(path: THREE.Vector3[], folk: readonly THREE.Vector3[] = [], on?: THREE.Vector3): THREE.Vector3[] {
  const { solids } = OWNER_WAY
  if (!solids.length || path.length < 2) return path
  const way = path.map(flat), gate = flat(gateOf(GRILL_COUNTERS[0], BAR_GATES[0]).mid), inside = onFloorOf()
  const fine = evenly(way, LOOK), last = fine.length - 1, apart = lengthOf(way) / last
  const asItWas = (p: P) => Math.hypot(p[0] - gate[0], p[1] - gate[1]) < AT_GATE || !inside(p)
  let i = 0, j = last
  while (i <= last && asItWas(fine[i])) i++
  while (j > i && asItWas(fine[j])) j--
  if (i >= j) return path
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
  return { x: Float32Array.from(at, (w) => w.x), z: Float32Array.from(at, (w) => w.z), by: besideWay(places, OWNER_WAY.solids, right, BESIDE.reach / GRILL_SCALE, WADDLE) }
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __ownerWay: OWNER_WAY })
