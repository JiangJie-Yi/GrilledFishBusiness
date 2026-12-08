import type * as THREE from 'three'

/**
 * (item 767) What's opaque drawn by its shader program first, then by its material, as three does it after (three's own sort goes by the
 * material's id, the programs all through each other: shut, the overview, 299 program changes a frame for the 42 programs in use, 738
 * material changes in 911 draws, tests/e2e/_progswitch767.mjs). Each change of program is a change of the GPU's pipeline, and three sends
 * the camera's uniforms again with it. The draw order of what's opaque changes nothing seen (each pixel the nearest by the depth test) but
 * where two surfaces lie in one plane (none should: fixed rule 12) or a draw order's asked for (renderOrder, still first, as before).
 */
const PROG = Symbol('jgs-sort-program')
const AT = Symbol('jgs-sort-at')
type Keyed = THREE.Material & { readonly id: number; [PROG]?: number; [AT]?: number }
type Item = { id: number; groupOrder: number; renderOrder: number; material: Keyed; materialVariant?: number; z: number; [PROG]?: number; [AT]?: number }

export function sortByProgram(r: THREE.WebGLRenderer) {
  const props = r.properties as unknown as { get(o: object): { currentProgram?: { id: number } } }
  const info = r.info.render
  // (each material's program as it was last drawn with, looked up once a sort (the renderer's frame count moves on between one sort and the
  // next, a drawing within a drawing too), not for every pair compared)
  const progOf = (m: Keyed) => {
    const f = info.frame
    if (m[AT] === f) return m[PROG] as number
    const p = props.get(m).currentProgram?.id ?? 0
    m[AT] = f
    m[PROG] = p
    return p
  }
  // (and kept on each of the renderer's items, once a sort: compared some 2 log n times, each time its material's program was looked up
  // through the material, dozens of kinds of material, no lookup V8 could keep in one shape (item 767: 2.1% of a busy frame's work, the shop
  // open at x2 with a crowd); the items are all of one shape)
  const progOfItem = (it: Item) => {
    const f = info.frame
    if (it[AT] === f) return it[PROG] as number
    const p = progOf(it.material)
    it[AT] = f
    it[PROG] = p
    return p
  }
  r.setOpaqueSort(((a: Item, b: Item) => {
    if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder
    if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder
    const ma = a.material, mb = b.material
    if (ma !== mb) {
      const pa = progOfItem(a), pb = progOfItem(b)
      return pa !== pb ? pa - pb : ma.id - mb.id
    }
    if (a.materialVariant !== b.materialVariant) return (a.materialVariant ?? 0) - (b.materialVariant ?? 0)
    // (near to far: -1, 0 or 1, not the depths' difference (item 1372): a fraction, handed back to the sort it was a number put on the heap
    // for every pair it's asked of, some hundreds a frame)
    if (a.z !== b.z) return a.z < b.z ? -1 : a.z > b.z ? 1 : 0
    return a.id - b.id
  }) as unknown as Parameters<THREE.WebGLRenderer['setOpaqueSort']>[0])
  // (item 1372) what's see-through sorted as three's own sort has it (reversePainterSortStable: by its group's order, its own, then far to
  // near, then as it was made), its depths' order answered -1, 0 or 1 as the opaque one's is, not their difference
  r.setTransparentSort(((a: Item, b: Item) => {
    if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder
    if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder
    if (a.z !== b.z) return a.z > b.z ? -1 : a.z < b.z ? 1 : 0
    return a.id - b.id
  }) as unknown as Parameters<THREE.WebGLRenderer['setTransparentSort']>[0])
}
