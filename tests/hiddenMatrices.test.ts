// The scene's matrices worked out only for what's moved (scene/render/hiddenMatrices, item 804): what's under something moved goes with it, a
// hidden group's insides too once it's shown again (the first try left them where they were, and the crates' shot came out framed wrong),
// one put under another group goes where that one is, a matrix set by hand stays as it was set and is made again once it's handed back
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import '@/scene/render/hiddenMatrices'

/** where an object is in the world, as the renderer has it (-0 read as 0) */
const at = (o: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).toArray().map((x) => x + 0)

describe('the scene\'s matrices, worked out only for what\'s moved', () => {
  it('places a child where its parent has moved it', () => {
    const scene = new THREE.Scene(), g = new THREE.Group(), c = new THREE.Object3D()
    c.position.set(1, 0, 0)
    g.add(c)
    scene.add(g)
    scene.updateMatrixWorld()
    g.position.set(0, 0, 5)
    scene.updateMatrixWorld()
    expect(at(c)).toEqual([1, 0, 5])
  })
  it('places what\'s in a hidden group where the piece it\'s in was moved meanwhile, as the group\'s shown again', () => {
    const scene = new THREE.Scene(), piece = new THREE.Group(), hidden = new THREE.Group(), c = new THREE.Object3D()
    c.position.set(1, 0, 0)
    hidden.add(c)
    piece.add(hidden)
    scene.add(piece)
    scene.updateMatrixWorld()
    hidden.visible = false
    // (met hidden the first time: gone into; then left as it was a while)
    scene.updateMatrixWorld()
    piece.position.set(0, 0, 5)
    scene.updateMatrixWorld()
    hidden.visible = true
    scene.updateMatrixWorld()
    expect(at(c)).toEqual([1, 0, 5])
  })
  it('places one put under another group where that group is, its own place not changed', () => {
    const scene = new THREE.Scene(), a = new THREE.Group(), b = new THREE.Group(), c = new THREE.Object3D()
    b.position.set(0, 3, 0)
    a.add(c)
    scene.add(a, b)
    scene.updateMatrixWorld()
    b.add(c)
    scene.updateMatrixWorld()
    expect(at(c)).toEqual([0, 3, 0])
  })
  it('keeps a matrix set by hand as it was set, and makes it from its place again once it\'s handed back', () => {
    const scene = new THREE.Scene(), c = new THREE.Object3D()
    c.position.set(1, 0, 0)
    scene.add(c)
    scene.updateMatrixWorld()
    c.matrixAutoUpdate = false
    c.matrix.makeTranslation(9, 0, 0)
    c.matrixWorldNeedsUpdate = true
    scene.updateMatrixWorld()
    expect(at(c)).toEqual([9, 0, 0])
    c.matrixAutoUpdate = true
    scene.updateMatrixWorld()
    expect(at(c)).toEqual([1, 0, 0])
  })
  it('moves what was still once it moves again', () => {
    const scene = new THREE.Scene(), c = new THREE.Object3D()
    scene.add(c)
    for (let i = 0; i < 3; i++) scene.updateMatrixWorld()
    c.position.set(0, 2, 0)
    c.rotation.y = Math.PI / 2
    scene.updateMatrixWorld()
    expect(at(c)).toEqual([0, 2, 0])
    expect(new THREE.Vector3(1, 0, 0).applyMatrix4(c.matrixWorld).toArray().map((x) => Math.round(x * 1e6) / 1e6 + 0)).toEqual([0, 2, -1])
  })
})
