// The room merge's roots (scene/render/worldMerge, item 767): a group every drawn thing below which is merged away, hidden while the renderer
// draws (so its walk goes past it at one step) and shown to the game; a root no more the moment a mesh under it is taken out or lifted for the
// pointer's glow, or anything's put under it; never one with a light, a mesh drawn by itself, or one its code has hidden (it may show it
// again) under it; and the matrix pass goes into one as into any shown group
import * as THREE from 'three'
import { afterEach, describe, expect, it } from 'vitest'
import '@/scene/render/hiddenMatrices'
import { asDrawn, clearRoots, findRoots, lift, mergeAway, putBack, takeOut, unroot, type WorldSpan } from '@/scene/render/worldMerge'

/** a mesh merged away into a merge of its own (a triangle) */
function merged() {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3))
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial())
  const merge = new THREE.Mesh(g.clone(), m.material)
  const span: WorldSpan = { mesh: merge, from: 0, n: 3, src: m, toRoot: null, push: 0 }
  mergeAway(m, span)
  return m
}
/** a room: a piece (a group of two merged meshes in a group of its own), and `more` put in the piece */
function room(...more: THREE.Object3D[]) {
  const scene = new THREE.Scene(), piece = new THREE.Group(), inner = new THREE.Group()
  inner.add(merged(), merged())
  piece.add(inner, ...more)
  scene.add(piece)
  scene.updateMatrixWorld(true)
  return { scene, piece, inner }
}
afterEach(() => clearRoots())

describe('the room merge\'s roots', () => {
  it('hides a group all merged away below while it\'s drawn, and shows it to the game', () => {
    const { scene, piece } = room(merged())
    findRoots(scene)
    expect(piece.visible).toBe(true)
    expect(asDrawn(() => piece.visible)).toBe(false)
    expect(piece.visible).toBe(true)
  })
  it('makes it a root no more the moment a mesh under it is taken out, lifted, or anything is put under it', () => {
    for (const change of ['takeOut', 'lift', 'added'] as const) {
      const { scene, piece, inner } = room()
      findRoots(scene)
      expect(asDrawn(() => piece.visible)).toBe(false)
      const m = inner.children[0] as THREE.Mesh
      if (change === 'takeOut') takeOut(m, 'moved')
      else if (change === 'lift') lift(m, true)
      else { const n = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); inner.add(n); unroot(n) }
      expect(asDrawn(() => piece.visible), change).toBe(true)
    }
  })
  it('looks again at one that stopped being a root, and makes it one again once all below it is merged away again', () => {
    const { scene, piece, inner } = room()
    findRoots(scene)
    const m = inner.children[0] as THREE.Mesh
    takeOut(m, 'moved')
    findRoots(scene)
    expect(asDrawn(() => piece.visible)).toBe(true)
    putBack(m)
    findRoots(scene)
    expect(asDrawn(() => piece.visible)).toBe(false)
  })
  it('shows one at once if it stops being a root while it\'s drawn', () => {
    const { scene, piece, inner } = room()
    findRoots(scene)
    expect(asDrawn(() => { takeOut(inner.children[0] as THREE.Mesh, 'moved'); return piece.visible })).toBe(true)
  })
  it('never makes a root of a group with a light, a mesh drawn by itself, or one its code has hidden under it', () => {
    const hidden = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial())
    hidden.visible = false
    for (const odd of [new THREE.PointLight(), new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()), hidden]) {
      const { scene, piece, inner } = room(odd)
      findRoots(scene)
      expect(asDrawn(() => piece.visible)).toBe(true)
      // (the group of merged meshes beside it still one)
      expect(asDrawn(() => inner.visible)).toBe(false)
    }
  })
  it('keeps the matrices under one up while it\'s hidden for drawing', () => {
    const { scene, inner } = room()
    findRoots(scene)
    const m = inner.children[0] as THREE.Mesh
    m.position.set(3, 0, 0)
    asDrawn(() => scene.updateMatrixWorld())
    expect(m.matrixWorld.elements[12]).toBe(3)
  })
})
