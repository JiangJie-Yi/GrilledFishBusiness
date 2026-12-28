// (item 2029) A carrier's turn along the first counter's aisle, taken as the floor's own take it (item 1528: game/staff/narrowTurn): by the waiting benches and the cats' stand there's room for one body
// only, and one with a stack in his arms, not known to those turns, was met in it head on by a server on her way out, a quarter of a body between them. Now whoever comes to it first takes it, the other
// waits short of it. No React
import * as THREE from 'three'
import { NARROW, NARROW_TURNS, narrowGo, type AisleFrame, type Stretch } from '@/game/staff/narrowTurn'
import type { Walk } from './courierWalk'

/** the aisle's narrow stretches as the floor's loop has them each frame, the counter's frame they're in, and the object whose units those are */
export const AISLE = { in: null as THREE.Object3D | null, f: null as AisleFrame | null, list: [] as readonly Stretch[] }
/** a way of a carrier's in those units, how many of them to one of its own, and how long he's been stood behind somebody in there (s) */
const WAYS = new WeakMap<Walk, { pts: THREE.Vector3[]; per: number; behind: number }>()
/** how far on he stands at the most once he's told to wait (his own units): still short of it (narrowTurn's `wait` before it) */
const STOPS = 0.3
/** in it, behind one going his way or stood at the bar at a place along it: how far before him they're to be for him to walk on as he was, and how near he stands (the boxes in his arms a hand's breadth
 * off their back) */
const BEHIND = { from: 0.85, stands: 0.45 }
/** how much of his pace he has for them (0: stood) */
function behindOne(id: string) {
  let on = Infinity
  for (const t of NARROW_TURNS) {
    const me = t.by.get(id)
    if (!me) continue
    for (const [k, b] of t.by) if (k !== id && b.side === me.side && (b.a - me.a) * me.side > 0) on = Math.min(on, (b.a - me.a) * me.side)
    for (const [k, s] of t.stood) if (k !== id && (s.a - me.a) * me.side > 0) on = Math.min(on, (s.a - me.a) * me.side)
  }
  return Math.max(0, Math.min(1, (on - BEHIND.stands) / (BEHIND.from - BEHIND.stands)))
}

/** `id` on his way `w` (the frame `floor`'s), `dt` seconds on: stood short of the stretch (its `stop`) while it's somebody else's, and in it slower behind whoever's before him (its `ease`); neither for
 * longer than narrowTurn has one wait at the most */
export function aisleTurn(w: Walk, id: string, floor: THREE.Object3D, dt: number) {
  const { in: units, f, list } = AISLE
  w.ease = undefined
  if (!units || !f || !list.length) { w.stop = undefined; return }
  let c = WAYS.get(w)
  if (!c) {
    const pts = w.way.map((p) => units.worldToLocal(floor.localToWorld(p.clone())).setY(0))
    WAYS.set(w, (c = { pts, per: pts.reduce((s, p, i) => (i ? s + p.distanceTo(pts[i - 1]) : 0), 0) / Math.max(1e-6, w.len), behind: 0 }))
  }
  if (!narrowGo(NARROW_TURNS, id, c.pts, f, list, w.d * c.per, performance.now() / 1000, dt)) { w.stop ??= w.d + Math.min(STOPS, (w.v * w.v) / 12); return }
  w.stop = undefined
  if (c.behind > NARROW.most) return
  w.ease = behindOne(id)
  if (w.ease < 0.2) c.behind += dt
}
