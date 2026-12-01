// The matrix pass's still groups (scene/render/hiddenMatrices, item 767): a group all below which has kept still two seconds is gone into a
// frame in three, so a move below it shows at most two frames late; before that, the same frame; its turns counted by the passes that reach
// it (the camera's own call a frame, a shadow's camera's, don't count); one put in is placed the next frame; a group with something hidden
// by its code below it, the editor on, or what it's under moved: gone into every frame as ever
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { DRAW_HIDDEN, ROOTS_DRAWN, STILL, stir } from '@/scene/render/hiddenMatrices'

/** a room: a stand with a box on it (a group with a mesh), in a holder */
function room() {
  const scene = new THREE.Scene(), holder = new THREE.Group(), stand = new THREE.Group()
  const box = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial())
  stand.add(box)
  holder.add(stand)
  scene.add(holder)
  return { scene, holder, stand, box }
}
/** `n` frames of the pass */
const frames = (scene: THREE.Scene, n: number) => { for (let i = 0; i < n; i++) scene.updateMatrixWorld() }
/** how many frames it takes the box's world place to follow it to x */
function lateBy(scene: THREE.Scene, box: THREE.Mesh, x: number) {
  box.position.x = x
  for (let n = 1; n <= 10; n++) { scene.updateMatrixWorld(); if (box.matrixWorld.elements[12] === x) return n }
  return Infinity
}

describe('the matrix pass\'s still groups', () => {
  it('shows a move below a group still a while at most two frames late, before that the same frame', () => {
    const { scene, box } = room()
    frames(scene, 10)
    expect(lateBy(scene, box, 1)).toBe(1)
    // (still a while, at each of the three turns: never more than two frames late, and late at some (it's left out between its turns))
    const lates: number[] = []
    for (let phase = 0; phase < 3; phase++) {
      frames(scene, 200 + phase)
      lates.push(lateBy(scene, box, 10 + phase))
    }
    expect(Math.max(...lates)).toBeLessThanOrEqual(3)
    expect(Math.max(...lates)).toBeGreaterThan(1)
    // (moved, it's gone into every frame again)
    expect(lateBy(scene, box, 3)).toBe(1)
  })
  it('counts its turns by its own passes, not by the calls on what is under nothing (the camera\'s, the shadows\' cameras\')', () => {
    const { scene, box } = room()
    const camera = new THREE.PerspectiveCamera(), sunCamera = new THREE.OrthographicCamera()
    // (a frame as the renderer goes: the scene's pass, the camera's (under nothing), a shadow's camera's: three calls a frame)
    const frame = () => { scene.updateMatrixWorld(); camera.updateMatrixWorld(); sunCamera.updateMatrixWorld() }
    const lates: number[] = []
    for (let phase = 0; phase < 3; phase++) {
      for (let i = 0; i < 200 + phase; i++) frame()
      box.position.x = 20 + phase
      let n = 1
      for (; n <= 10; n++) { frame(); if (box.matrixWorld.elements[12] === 20 + phase) break }
      lates.push(n)
    }
    expect(Math.max(...lates)).toBeLessThanOrEqual(3)
    expect(Math.max(...lates)).toBeGreaterThan(1)
  })
  it('places one put under a still group the very next frame', () => {
    const { scene, stand } = room()
    stand.position.y = 5
    frames(scene, 200)
    for (let k = 0; k < 3; k++) {
      const cup = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial())
      cup.position.x = 1
      stand.add(cup)
      stir(cup)
      scene.updateMatrixWorld()
      expect(cup.matrixWorld.elements[12]).toBe(1)
      expect(cup.matrixWorld.elements[13]).toBe(5)
      frames(scene, 200 + k)
    }
  })
  it('goes into a group with something hidden by its code below it every frame', () => {
    const { scene, stand, box } = room()
    const hidden = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial())
    hidden.visible = false
    stand.add(hidden)
    frames(scene, 200)
    for (let x = 1; x <= 3; x++) expect(lateBy(scene, box, x)).toBe(1)
  })
  it('tells a root of the room\'s merge hidden as it draws from one its code hid', () => {
    const { scene, stand, box } = room()
    const root = new THREE.Group()
    root.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()))
    stand.add(root)
    DRAW_HIDDEN.add(root)
    root.visible = false
    try {
      // (hidden by the merge as it draws: still all the same, a move below it late at some turn)
      ROOTS_DRAWN.add(root)
      const lates: number[] = []
      for (let phase = 0; phase < 3; phase++) {
        frames(scene, 200 + phase)
        lates.push(lateBy(scene, box, 30 + phase))
      }
      expect(Math.max(...lates)).toBeGreaterThan(1)
      // (hidden by its code: it may be shown again and moved in one frame; gone into every frame, at each turn)
      ROOTS_DRAWN.delete(root)
      for (let phase = 0; phase < 3; phase++) {
        frames(scene, 200 + phase)
        expect(lateBy(scene, box, 40 + phase)).toBe(1)
      }
    } finally {
      DRAW_HIDDEN.delete(root)
      ROOTS_DRAWN.delete(root)
    }
  })
  it('goes into every group every frame while the editor is on', () => {
    const { scene, box } = room()
    frames(scene, 200)
    STILL.on = false
    try {
      for (let x = 1; x <= 3; x++) expect(lateBy(scene, box, x)).toBe(1)
    } finally { STILL.on = true }
  })
  it('makes all below a still group follow what it is under the same frame', () => {
    const { scene, holder, box } = room()
    // (one beside the stand turned every frame: what the stand's under, and the room, gone into every frame; the stand kept still, at each
    // of its three turns)
    const fan = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial())
    holder.add(fan)
    const frame = () => { fan.rotation.y += 0.01; scene.updateMatrixWorld() }
    for (let phase = 0; phase < 3; phase++) {
      for (let i = 0; i < 200 + phase; i++) frame()
      holder.position.z = 4 + phase
      frame()
      expect(box.matrixWorld.elements[14]).toBe(4 + phase)
    }
  })
})
