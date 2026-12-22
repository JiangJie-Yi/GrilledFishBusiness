// The room's merge's own book-keeping (scene/render/worldMerge, item 804): a merged-away mesh hidden from the renderer only (asDrawn), the
// game reading it as its code set it; hidden by its code, taken out before it's next drawn; taken out and put back where it was, its stretch written back; one that
// comes and goes waiting twice as long each time before it's put back; and when it's all made again whole (items 598, 1570)
import * as THREE from 'three'
import { afterEach, describe, expect, it } from 'vitest'
import { DRAW_HIDDEN } from '@/scene/render/hiddenMatrices'
import { HOME_LOOKS, OUT_NOW, STILL_ADDED, WORLD, asDrawn, clearRoots, findRoots, lift, mergeAway, mergeState, positionsOnGpu, putBack, remakeWhole, takeOut, type WorldSpan } from '@/scene/render/worldMerge'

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
  return { m, mg, pos: () => Array.from(mg.attributes.position.array as Float32Array) }
}
/** (item 1520) a graphics card keeping what's sent to it, as three sends an attribute (WebGLAttributes' createBuffer: a buffer bound, filled,
 * then the attribute's onUpload) and as it's written into after; `send` gives back what its buffer holds */
function card() {
  const held = new Map<object, Float32Array>()
  let bound: object | null = null
  const gl = {
    ARRAY_BUFFER: 0x8892,
    ARRAY_BUFFER_BINDING: 0x8894,
    bindBuffer: (_t: number, b: object) => { bound = b },
    getParameter: (p: number) => (p === 0x8894 ? bound : null),
    // (as WebGL2 has it: a length of 0 is the rest of the list, not nothing)
    bufferSubData: (_t: number, byteAt: number, src: Float32Array, from = 0, n = 0) => { held.get(bound!)!.set(src.subarray(from, from + (n || src.length - from)), byteAt / 4) },
  }
  const send = (a: THREE.BufferAttribute) => {
    const b = {}
    held.set(b, Float32Array.from(a.array as Float32Array))
    gl.bindBuffer(gl.ARRAY_BUFFER, b)
    a.onUploadCallback()
    bound = null
    return () => Array.from(held.get(b)!)
  }
  return { gl: gl as unknown as WebGL2RenderingContext, send }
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
  it('writes a stretch straight to the graphics card once the merge\'s positions are let go of in memory (item 1520)', () => {
    const { m, mg } = merged()
    const pos = mg.attributes.position as THREE.BufferAttribute
    mg.computeBoundingSphere()
    const { gl, send } = card()
    pos.onUpload(positionsOnGpu(gl))
    const onCard = send(pos)
    expect(pos.array).toBeNull()
    const ver = pos.version
    // (taken out: drawn in to one point, no triangle of it left with any area)
    takeOut(m, 'moved')
    const p = onCard()
    expect(p.slice(3, 6)).toEqual(p.slice(0, 3))
    expect(p.slice(6, 9)).toEqual(p.slice(0, 3))
    // (put back: its stretch written again as it was merged)
    putBack(m)
    expect(onCard()).toEqual([2, 0, 0, 3, 0, 0, 2, 1, 0])
    // (three never asked to send it again: it would look for the array it was sent from)
    expect(pos.version).toBe(ver)
  })
  it('writes nothing for a piece with no points in it (item 1833: a length of 0 is the whole list to WebGL2, written over the pieces beside it)', () => {
    const { m, mg } = merged(), other = merged()
    const { gl, send } = card()
    const [onCard] = [mg, other.mg].map((g) => { const pos = g.attributes.position as THREE.BufferAttribute; pos.onUpload(positionsOnGpu(gl)); return send(pos) })
    // (one with nothing in it, merged where the first one starts)
    const none = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3)), m.material)
    mergeAway(none, { mesh: mergeState(m)!.span.mesh, from: 0, n: 0, src: none, toRoot: null, push: 0 })
    // (another's written first, so what's worked out last is that one's)
    takeOut(other.m, 'moved')
    takeOut(none, 'moved')
    expect(onCard()).toEqual([2, 0, 0, 3, 0, 0, 2, 1, 0])
    putBack(none)
    expect(onCard()).toEqual([2, 0, 0, 3, 0, 0, 2, 1, 0])
  })
  it('doesn\'t put back one its code has hidden', () => {
    const { m } = merged()
    m.visible = false
    asDrawn(() => {})
    putBack(m)
    expect(mergeState(m)?.hidden).toBe(false)
  })
})

describe("the room's merge's pieces let out, for the sun's shadow map (item 1626)", () => {
  it('lists one taken out, or lifted out for the pointer\'s glow, for the shadow pacer to judge at once', () => {
    OUT_NOW.length = 0
    const a = merged(), b = merged()
    takeOut(a.m)
    lift(b.m, true)
    expect(OUT_NOW).toEqual([a.m, b.m])
    OUT_NOW.length = 0
  })
  it('keeps none taken back into the merge before the pacer read it', () => {
    OUT_NOW.length = 0
    const a = merged(), b = merged(), c = merged()
    takeOut(a.m)
    lift(b.m, true)
    takeOut(c.m)
    // (the glow gone: drawn by the merge again)
    lift(b.m, false)
    expect(OUT_NOW).toEqual([a.m, c.m])
    // (back where it was merged)
    putBack(a.m)
    expect(OUT_NOW).toEqual([c.m])
    OUT_NOW.length = 0
  })
  it('keeps no more than a few hundred should nothing read the list', () => {
    OUT_NOW.length = 0
    for (let i = 0; i < 300; i++) takeOut(merged().m)
    expect(OUT_NOW.length).toBe(256)
    OUT_NOW.length = 0
  })
})
describe("the room's merge made again whole", () => {
  it('running, only once what was added since is half of what it was made with', () => {
    expect(remakeWhole(93, 188, 0, 1000, false)).toBe(false)
    expect(remakeWhole(94, 188, 0, 1000, false)).toBe(true)
    // (a quarter taken out counts only standing still: taking out goes on all the time the shop runs)
    expect(remakeWhole(0, 188, 300, 1000, false)).toBe(false)
  })
  it("standing still (the day's summary), once a dozen merges have been added, or a fifth if that's fewer", () => {
    // (a day at x2 with the shop full added 37 to the 188 it was made with; a fifth is 38)
    expect(remakeWhole(37, 188, 0, 1000, true)).toBe(true)
    expect(remakeWhole(STILL_ADDED - 1, 188, 0, 1000, true)).toBe(false)
    expect(remakeWhole(STILL_ADDED, 188, 0, 1000, true)).toBe(true)
    expect(remakeWhole(4, 20, 0, 100, true)).toBe(true)
    expect(remakeWhole(0, 188, 250, 1000, true)).toBe(true)
  })
})

describe("the room's merge's roots, hidden as the room's drawn (item 767), and the soft shadows' anchors (item 1647)", () => {
  afterEach(() => clearRoots())
  /** the room with a piece in it: a group of its own with a mesh merged away in it, and beside that, `blob`, a soft shadow's anchor */
  function room(blob: boolean) {
    const scene = new THREE.Scene()
    const piece = new THREE.Group(), body = new THREE.Group()
    body.add(merged().m)
    piece.add(body)
    if (blob) {
      const anchor = new THREE.Group()
      anchor.userData.blob = true
      piece.add(anchor)
    }
    scene.add(piece)
    WORLD.rootsAll = true
    findRoots(scene)
    return { piece, body }
  }
  it('hides the biggest group all merged away below', () => {
    const { piece, body } = room(false)
    expect(DRAW_HIDDEN.has(piece)).toBe(true)
    expect(DRAW_HIDDEN.has(body)).toBe(false)
  })
  it("never hides what a soft shadow's anchor is under (its shadow went undrawn): what's merged beside it hidden in a group of its own", () => {
    const { piece, body } = room(true)
    expect(DRAW_HIDDEN.has(piece)).toBe(false)
    expect(DRAW_HIDDEN.has(body)).toBe(true)
  })
})
