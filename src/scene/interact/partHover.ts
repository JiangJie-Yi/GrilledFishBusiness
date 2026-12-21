import type * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { replaces } from '@/scene/kit/hot'

/** what a pointer event over a model gives a part's own handlers: the mesh under the pointer, the model the handlers are on (R3F's
 * eventObject), and a stop to its going on up to the parents */
export type PartEvent = { object: THREE.Object3D; eventObject?: THREE.Object3D; stopPropagation: () => void }

/** (item 1763) a part pointed at now, by whoever shows it (its key in LIVE): the model its handlers are on, its letting go, and the hot
 * update it was shown in */
type Live = { obj: THREE.Object3D; off: () => void; gen: number }
// (by who shows it: partHover's own, or one of the parts that keep their own (the shoe cupboard's doors, the till's keys, a toilet's door))
const LIVE = keep(import.meta.hot, 'PART_LIVE_BY', new Map<object, Live>())
/** (in development: `__partSweep.off = true` leaves partSweep out, the parts' hands and tags left up as they were before it, to set the two
 * side by side in one page; `.n`, how many parts it's let go of) */
const SWEEP = { off: false, n: 0 }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __partSweep: SWEEP })
/** (item 1763, in development) how many hot updates there have been: one shown before the last (its model's component run afresh, a new
 * partHover made for it) is dropped quietly, not let go of through its old out (that put down the tag and the pointer of whatever was
 * under the pointer by then) */
const GEN = keep(import.meta.hot, 'PART_GEN', { n: 0 })
if (import.meta.hot) {
  const bump = () => { GEN.n++ }
  import.meta.hot.on('vite:beforeUpdate', bump)
  replaces(import.meta.hot, () => import.meta.hot?.off('vite:beforeUpdate', bump))
}

/**
 * (item 1763) a part's showing (its hand, its glow, its tag) put in the sweep's hands, under `by` (who shows it): `off` takes it down,
 * called by partSweep once R3F no longer has its model `obj` under the pointer (it lost it without an out). For those that keep their own
 * part rather than through partHover: liveOn as they show one, liveOff as they take it down themselves
 */
export function liveOn(by: object, obj: THREE.Object3D | null | undefined, off: () => void) {
  // (an event without its model (not R3F's own) can't be looked for among R3F's: left to its own out)
  if (!obj) { LIVE.delete(by); return }
  LIVE.set(by, { obj, off, gen: GEN.n })
}
export const liveOff = (by: object) => { LIVE.delete(by) }

/**
 * The parts of one model that answer the pointer apart (a cupboard's doors, the stand's bottles, a toilet's door), item 1763 (the owner's
 * 「你做的cursor 品質不太OK，且不直覺，請修正，而且有些應該是手卻是放大鏡。」). R3F keeps an object's hover (its onPointerOver called once, its
 * onPointerOut not yet) while the mesh it was hovered by is anywhere on the pointer's ray, in front or behind; and a door's, a bottle's
 * model has the rest of it right behind the part: come onto the cook table's warmer by its body and on to one of its doors, and the body was
 * still on the ray, behind the door: the hover was kept, the door never looked at, and the magnifier (the table's name, bar's nameOver) stayed
 * over a door a click opens, its tag the table's. Here the part under the pointer is looked at again on every move (onPointerMove): `part`
 * says which one it's over (null: none of them, the rest of the model, whose parents' own name and pointer answer as ever; from the mesh
 * under the pointer, and the event, for where on it), `over` and `out` are the part's own (its pointer, its glow, its tag). Over a part the
 * event's stopped first: R3F then puts out the hovers begun by the rest of the model (the parents' name with them), and gives the model's
 * own to the part on the next move.
 */
export function partHover<K, E extends PartEvent = PartEvent>(part: (o: THREE.Object3D, e: E) => K | null, over: (k: K, e: E) => void, out: (k: K) => void) {
  let at: K | null = null
  const me = {}
  const off = () => { const was = at; at = null; liveOff(me); if (was !== null) out(was) }
  const go = (e: E) => {
    const k = part(e.object, e)
    // (stopped before anything's changed here: R3F may call this one's onPointerOut from inside it, the hover it began by the rest of the model)
    if (k !== null) e.stopPropagation()
    if (k === at) return
    const was = at
    at = k
    if (was !== null) out(was)
    if (k === null) { liveOff(me); return }
    liveOn(me, e.eventObject, off)
    over(k, e)
  }
  return { onPointerOver: go, onPointerMove: go, onPointerOut: off }
}

/**
 * (item 1763) on every move of the pointer, before R3F's own for it (Roasting's onMove, the canvas's listener; R3F's is on its parent), and
 * as the pointer leaves the canvas: a part whose model R3F no longer has under the pointer, let go of. A part's event stopped (above), R3F
 * puts out the hover the rest of the model began, the model's own with it, and takes the model up again only on its next move over it; the
 * pointer gone off the model at once (swept across the sake stand: one move on a bottle, the next past it), R3F had nothing of it to put
 * out: the bottle's open hand and its tag stayed up over the floor, and the magnifier could come up over nothing after (cursors' lookOn:
 * only where there's no other pointer). Still over the part, it's let go of here and taken up again by R3F's over in the same move: nothing's
 * drawn in between
 */
export function partSweep(hovered: { values(): Iterable<{ eventObject: THREE.Object3D }> }) {
  if (!LIVE.size || SWEEP.off) return
  for (const [by, l] of [...LIVE]) {
    if (l.gen !== GEN.n) { LIVE.delete(by); continue }
    let on = false
    for (const h of hovered.values()) if (h.eventObject === l.obj) { on = true; break }
    if (!on) { SWEEP.n++; l.off() }
  }
}
