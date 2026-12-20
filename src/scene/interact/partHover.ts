import type * as THREE from 'three'

/** what a pointer event over a model gives a part's own handlers: the mesh under the pointer, and a stop to its going on up to the parents */
export type PartEvent = { object: THREE.Object3D; stopPropagation: () => void }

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
  const go = (e: PartEvent) => {
    const k = part(e.object)
    // (stopped before anything's changed here: R3F may call this one's onPointerOut from inside it, the hover it began by the rest of the model)
    if (k !== null) e.stopPropagation()
    if (k === at) return
    const was = at
    at = k
    if (was !== null) out(was)
    if (k !== null) over(k, e)
  }
  return {
    onPointerOver: go,
    onPointerMove: go,
    onPointerOut: () => {
      const was = at
      at = null
      if (was !== null) out(was)
    },
  }
}
