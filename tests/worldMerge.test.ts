// The room's merge's own book-keeping (scene/render/worldMerge, item 804): a merged-away mesh hidden from the renderer only (asDrawn), the
// game reading it as its code set it; hidden by its code, taken out before it's next drawn; taken out and put back where it was, its stretch written back; one that
// comes and goes waiting twice as long each time before it's put back
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { HOME_LOOKS, asDrawn, mergeAway, mergeState, putBack, takeOut, type WorldSpan } from '@/scene/render/worldMerge'

/** a triangle at x 2, merged away into a merge of its own (its stretch the merge's three points) */
function merged() {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3))
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial())
  m.position.set(2, 0, 0)
  m.updateMatrixWorld(true)
  const mg = new THREE.BufferGeometry()
  mg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([2, 0, 0, 3, 0, 0, 2, 1, 0]), 3))
  const merge = new THREE.Mesh(mg, m.material)
  const span: WorldSpan = { mesh: merge, from: 0, n: 3, src: m, toRoot: null, push: 0 }
  mergeAway(m, span)
  return { m, pos: () => Array.from(mg.attributes.position.array as Float32Array) }
}

describe('the room merge', () => {
  it('hides a merged-away mesh from the renderer only: the game reads it as its code set it', () => {
    const { m } = merged()
    expect(mergeState(m)?.hidden).toBe(true)
    expect(m.visible).toBe(true)
    expect(asDrawn(() => m.visible)).toBe(false)
    // (shown again once the drawing's done, a drawing within a drawing (the mirror's) hidden through to the outer one's end)
    expect(m.visible).toBe(true)
    expect(asDrawn(() => [asDrawn(() => m.visible), m.visible])).toEqual([false, false])
    expect(m.visible).toBe(true)
  })
  it('leaves its `visible` a plain property (item 767: an accessor of its own put the mesh in V8\'s dictionary mode)', () => {
    const { m } = merged()
    expect(Object.getOwnPropertyDescriptor(m, 'visible')?.get).toBeUndefined()
    expect(Object.prototype.hasOwnProperty.call(m, 'clone')).toBe(false)
  })
  it('takes one out when its code hides it, before it is next drawn: its stretch drawn in to a point, it hidden as asked', () => {
    const { m, pos } = merged()
    m.visible = false
    // (the renderer's next drawing, or a walk asking what's drawn by itself: nothing's drawn in between)
    expect(asDrawn(() => m.visible)).toBe(false)
    expect(mergeState(m)?.hidden).toBe(false)
    expect(m.visible).toBe(false)
    const p = pos()
    expect(p.slice(3, 6)).toEqual(p.slice(0, 3))
    expect(p.slice(6, 9)).toEqual(p.slice(0, 3))
  })
  it('puts one back where it was: its stretch written again from it, drawn by the merge and not by itself', () => {
    const { m, pos } = merged()
    takeOut(m, 'moved')
    expect(asDrawn(() => m.visible)).toBe(true)
    putBack(m)
    expect(mergeState(m)?.hidden).toBe(true)
    expect(asDrawn(() => m.visible)).toBe(false)
    expect(m.visible).toBe(true)
    expect(pos()).toEqual([2, 0, 0, 3, 0, 0, 2, 1, 0])
  })
  it('puts one moved along back where it stands (item 767): its stretch written from there, the merge\'s bounds grown to take it in', () => {
    const { m, pos } = merged()
    const merge = mergeState(m)!.span.mesh
    merge.geometry.computeBoundingSphere()
    takeOut(m, 'moved')
    // (a stool pulled out to be sat on: along the floor, turned and sized as it was)
    m.position.set(5, 0, 0)
    m.updateMatrixWorld(true)
    putBack(m, true)
    expect(mergeState(m)?.hidden).toBe(true)
    expect(asDrawn(() => m.visible)).toBe(false)
    expect(pos()).toEqual([5, 0, 0, 6, 0, 0, 5, 1, 0])
    const s = merge.geometry.boundingSphere!
    for (const p of [[5, 0, 0], [6, 0, 0], [5, 1, 0], [2, 0, 0]] as const) expect(s.containsPoint(new THREE.Vector3(...p)), `${p}`).toBe(true)
  })
  it('makes one taken out again soon after it was put back wait twice as long before the next time', () => {
    const { m } = merged()
    expect(mergeState(m)?.wait).toBe(HOME_LOOKS)
    takeOut(m, 'moved')
    expect(mergeState(m)?.wait).toBe(HOME_LOOKS)
    putBack(m)
    takeOut(m, 'moved')
    expect(mergeState(m)?.wait).toBe(HOME_LOOKS * 2)
    putBack(m)
    takeOut(m, 'moved')
    expect(mergeState(m)?.wait).toBe(HOME_LOOKS * 4)
  })
  it('doesn\'t put back one its code has hidden', () => {
    const { m } = merged()
    m.visible = false
    asDrawn(() => {})
    putBack(m)
    expect(mergeState(m)?.hidden).toBe(false)
  })
})
