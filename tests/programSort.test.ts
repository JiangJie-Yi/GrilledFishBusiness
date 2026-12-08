// What's opaque drawn by its shader program first (scene/render/programSort, item 767): a draw order asked for first (its group's, then
// renderOrder), then the program, then the material, then the nearest first, as three does after; and a material whose program has changed
// sorted by its new one from the renderer's next frame on, the renderer's own items (kept and used again from frame to frame) as well; what's
// see-through sorted as three's own sort has it (item 1372), and both answering a depth's order -1 or 1, never the depths' difference
import * as THREE from 'three'
import { expect, it } from 'vitest'
import { sortByProgram } from '@/scene/render/programSort'

type Item = { id: number; groupOrder: number; renderOrder: number; material: THREE.Material; materialVariant: number; z: number }
/** a renderer with only what the sort reads: each material's program as it was last drawn with, and the frame count */
function renderer(progs: Map<THREE.Material, number>) {
  let cmp: ((a: Item, b: Item) => number) | null = null
  let see: ((a: Item, b: Item) => number) | null = null
  const info = { render: { frame: 1 } }
  const r = { properties: { get: (m: THREE.Material) => ({ currentProgram: progs.has(m) ? { id: progs.get(m) } : undefined }) }, info,
    setOpaqueSort: (f: (a: Item, b: Item) => number) => { cmp = f }, setTransparentSort: (f: (a: Item, b: Item) => number) => { see = f } }
  sortByProgram(r as unknown as THREE.WebGLRenderer)
  return { next: () => { info.render.frame++ }, sort: (items: Item[]) => [...items].sort(cmp!).map((i) => i.id), cmp: cmp!, see: see!,
    seeSort: (items: Item[]) => [...items].sort(see!).map((i) => i.id) }
}
const item = (id: number, material: THREE.Material, o: Partial<Item> = {}): Item => ({ id, material, groupOrder: 0, renderOrder: 0, materialVariant: 0, z: 0, ...o })

it('draws a draw order asked for first, then by program, then by material, then the nearest first', () => {
  const [a, b, c] = [new THREE.MeshToonMaterial(), new THREE.MeshStandardMaterial(), new THREE.MeshBasicMaterial()]
  const { sort } = renderer(new Map([[a, 7], [b, 3], [c, 7]]))
  const items = [item(1, a, { z: 2 }), item(2, b), item(3, c), item(4, a, { z: 1 }), item(5, c, { renderOrder: -1 }), item(6, b, { groupOrder: 1 })]
  // (5 asked to go first; 6 in a later group; then b's program (3) before a's and c's (7), a (made first) before c, the nearest a first)
  expect(sort(items)).toEqual([5, 2, 4, 1, 3, 6])
})

it('sorts a material by its new program from the next frame on, the same items used again', () => {
  const [a, b] = [new THREE.MeshToonMaterial(), new THREE.MeshToonMaterial()]
  const progs = new Map([[a, 9], [b, 4]])
  const { sort, next } = renderer(progs)
  const items = [item(1, a), item(2, b), item(3, a)]
  expect(sort(items)).toEqual([2, 1, 3])
  // (a drawn with another program since: within the frame as it was looked up, from the next one as it is)
  progs.set(a, 1)
  expect(sort(items)).toEqual([2, 1, 3])
  next()
  expect(sort(items)).toEqual([1, 3, 2])
})

/** three's own sort of what's see-through (three.module.js's reversePainterSortStable), to hold ours to */
const threeSee = (a: Item, b: Item) =>
  a.groupOrder !== b.groupOrder ? a.groupOrder - b.groupOrder : a.renderOrder !== b.renderOrder ? a.renderOrder - b.renderOrder : a.z !== b.z ? b.z - a.z : a.id - b.id

it('sorts what is see-through as three does: its group, its order, far to near, then as made (item 1372)', () => {
  const m = new THREE.MeshBasicMaterial({ transparent: true })
  const { seeSort } = renderer(new Map([[m, 2]]))
  // (a made-up crowd: depths fractions, some the same, a few orders asked for)
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const items = Array.from({ length: 200 }, (_, i) => item(i, m, { z: Math.floor(rnd() * 40) / 7, renderOrder: rnd() < 0.1 ? 1 : 0, groupOrder: rnd() < 0.05 ? 1 : 0 }))
  expect(seeSort(items)).toEqual([...items].sort(threeSee).map((i) => i.id))
})

it('answers a depth\'s order -1 or 1, opaque or see-through, never the depths\' difference (a fraction put on the heap, item 1372)', () => {
  const m = new THREE.MeshToonMaterial()
  const { cmp, see } = renderer(new Map([[m, 1]]))
  const near = item(1, m, { z: 0.3 }), far = item(2, m, { z: 2.71 })
  expect([cmp(near, far), cmp(far, near), see(near, far), see(far, near)]).toEqual([-1, 1, 1, -1])
  expect(cmp(near, item(3, m, { z: 0.3 }))).toBe(-2)
})
