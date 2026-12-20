import type * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'

/** what a pointer event over a model gives a part's own handlers: the mesh under the pointer, the model the handlers are on (R3F's
 * eventObject), and a stop to its going on up to the parents */
export type PartEvent = { object: THREE.Object3D; eventObject?: THREE.Object3D; stopPropagation: () => void }

/** (item 1763) a part pointed at now: the model its handlers are on, and its letting go */
type Live = { obj: THREE.Object3D | null; off: () => void }
const LIVE = keep(import.meta.hot, 'PART_LIVE', new Set<Live>())
/** (in development: `__partSweep.off = true` leaves partSweep out, the parts' hands and tags left up as they were before it, to set the two
 * side by side in one page; `.n`, how many parts it's let go of) */
const SWEEP = { off: false, n: 0 }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __partSweep: SWEEP })

/**
 * The parts of one model that answer the pointer apart (a cupboard's doors, the stand's bottles, a toilet's door), item 1763 (the owner's
 * 「你做的cursor 品質不太OK，且不直覺，請修正，而且有些應該是手卻是放大鏡。」). R3F keeps an object's hover (its onPointerOver called once, its
 * onPointerOut not yet) while the mesh it was hovered by is anywhere on the pointer's ray, in front or behind; and a door's, a bottle's
 * model has the rest of it right behind the part: come onto the cook table's warmer by its body and on to one of its doors, and the body was
 * still on the ray, behind the door: the hover was kept, the door never looked at, and the magnifier (the table's name, bar's nameOver) stayed
 * over a door a click opens, its tag the table's. Here the part under the pointer is looked at again on every move (onPointerMove): `part`
 * says which one it's over (null: none of them, the rest of the model, whose parents' own name and pointer answer as ever), `over` and `out`
 * are the part's own (its pointer, its glow, its tag). Over a part the event's stopped first: R3F then puts out the hovers begun by the rest
 * of the model (the parents' name with them), and gives the model's own to the part on the next move.
 */
export function partHover<K>(part: (o: THREE.Object3D) => K | null, over: (k: K, e: PartEvent) => void, out: (k: K) => void) {
  let at: K | null = null
  const live: Live = { obj: null, off: () => { const was = at; at = null; LIVE.delete(live); if (was !== null) out(was) } }
  const go = (e: PartEvent) => {
    const k = part(e.object)
    // (stopped before anything's changed here: R3F may call this one's onPointerOut from inside it, the hover it began by the rest of the model)
    if (k !== null) e.stopPropagation()
    if (k === at) return
    const was = at
    at = k
    if (was !== null) out(was)
    if (k === null) { LIVE.delete(live); return }
    // (an event without its model (not R3F's own) can't be looked for among R3F's: left to its own out)
    live.obj = e.eventObject ?? null
    if (live.obj) LIVE.add(live)
    else LIVE.delete(live)
    over(k, e)
  }
  return {
    onPointerOver: go,
    onPointerMove: go,
    onPointerOut: () => {
      const was = at
      at = null
      LIVE.delete(live)
      if (was !== null) out(was)
    },
  }
}

/**
 * (item 1763) on every move of the pointer, before R3F's own for it (Roasting's onMove, the canvas's listener; R3F's is on its parent): a
 * part whose model R3F no longer has under the pointer, let go of. A part's event stopped (above), R3F puts out the hover the rest of the
 * model began, the model's own with it, and takes the model up again only on its next move over it; the pointer gone off the model at once
 * (swept across the sake stand: one move on a bottle, the next past it), R3F had nothing of it to put out: the bottle's open hand and its tag
 * stayed up over the floor, and the magnifier could come up over nothing after (cursors' lookOn: only where there's no other pointer).
 * Still over the part, it's let go of here and taken up again by R3F's over in the same move: nothing's drawn in between
 */
export function partSweep(hovered: { values(): Iterable<{ eventObject: THREE.Object3D }> }) {
  if (!LIVE.size || SWEEP.off) return
  for (const l of [...LIVE]) {
    let on = false
    for (const h of hovered.values()) if (h.eventObject === l.obj) { on = true; break }
    if (!on) { SWEEP.n++; l.off() }
  }
}
