// (item 1976) The stock keeper's way out to the bins in the yard and back by the stock room's back door, in the counters' own frame (as all his ways are):
// where he stands to slide it (game/world/yard's yardWay), the lane along the bins' fronts, how high the ground is out there; and the door slid by his
// hand, beat by beat (game/staff/backDoor), the leaf told where it has it (yardPlace's BACK_LEAF; guestbar/backyard draws it).
import * as THREE from 'three'
import { SLIDE, SLIDE_RUN, SLIDE_S, leafSlid } from '@/game/staff/backDoor'
import { startOf } from '@/game/staff/binRound'
import { pullAt, yardFoot, yardWay } from '@/game/world/yard'
import type { Counter } from '@/shops/grill/bar'
import { BACK_LEAF, YARD_PLACE, barToFloor, floorToBar } from './yardPlace'

/** how far off the low wall's face his middle keeps: his round body and a hand's breadth */
const WALL_KEEP = 0.205
/** (scratch) the pull's place on the room floor's frame */
const PULL_AT: [number, number, number] = [0, 0, 0]

/** the yard as he goes by it: null till it's laid */
export function yardRound(cs: Counter[]) {
  const plan = YARD_PLACE.plan
  if (!plan) return null
  const c = cs[0], w = yardWay(plan), at = (q: readonly [number, number]) => floorToBar(c, q[0], q[1]).setY(0)
  const d0 = at([plan.door.x, plan.door.outside])
  const dOut = at([plan.door.x, plan.door.outside - 1]).sub(d0).normalize(), dAlong = at([plan.door.x - 1, plan.door.outside]).sub(d0).normalize()
  return {
    /** the door's place in the house's line, out from it, and along the house (toward its near end, the way away from the bins) */
    d0, dOut, dAlong,
    /** how far out his lane along the bins runs, and how far out he goes at the most (the low wall along the back lane) */
    lane: plan.door.outside - plan.lane, most: plan.door.outside - (plan.wall.z[1] + WALL_KEEP),
    stand: at(w.stand), sill: at(w.sill), landing: at(w.landing), foot: at(w.foot), shut: at(w.shut),
    /** the way he faces to slide it: along the house, the way it opens */
    yaw: Math.atan2(-dAlong.x, -dAlong.z),
    /** how high the ground is behind the shop; null in it */
    ground: (p: THREE.Vector3) => { const [x, z] = barToFloor(c, p); return yardFoot(plan, x, z) },
  }
}
export type YardRound = NonNullable<ReturnType<typeof yardRound>>

/** where his hand's on the back door's leaf as it stands, from the stock room or from `outside`, in the counters' frame (into `out`); null with no yard */
export function backPull(cs: Counter[], outside: boolean, out: THREE.Vector3): THREE.Vector3 | null {
  const plan = YARD_PLACE.plan
  if (!plan) return null
  const p = pullAt(plan, BACK_LEAF.k, outside, PULL_AT)
  return floorToBar(cs[0], p[0], p[2], p[1], out)
}

/** where the leaf was as he took hold of it */
const TOOK = { k: 0 }
/** the back door slid by his hand to `to` (1 open, 0 shut), `t` into it and on by `dt` this frame, he working at `pace` (1 his full one): the leaf's his from the first,
 * let go of at the end; true once it's done (at once if it's there already) */
export function slideBy(t: number, dt: number, to: 0 | 1, pace: number): boolean {
  const s = BACK_LEAF
  if (s.hand === null) {
    if (Math.abs(s.k - to) < 0.03) { s.want = to; s.busy = to === 1; return true }
    TOOK.k = s.k; s.hand = s.k; s.busy = true
  }
  const a = startOf(SLIDE, 'slide')
  s.want = to
  s.hand = s.k = TOOK.k + (to - TOOK.k) * leafSlid(t)
  if (t >= a && t - dt < a) s.run = SLIDE_RUN / Math.max(0.3, pace)
  if (t < SLIDE_S) return false
  s.hand = null; s.quiet = true; s.busy = to === 1
  return true
}
/** let go of, as he's taken off the round (gone, the shop shut): shut by itself */
export function letBackDoor() {
  const s = BACK_LEAF
  if (!s.busy && s.hand === null) return
  s.hand = null; s.want = 0; s.quiet = true; s.busy = false; s.run = 0
}
