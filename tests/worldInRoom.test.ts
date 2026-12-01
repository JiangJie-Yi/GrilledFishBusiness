// The room's merge's watch asks of each mesh it draws whether it's still in the room and shown as its code has it (scene/render/worldMerge's
// inRoom); its watch asks it through what's above the mesh as it last found it (inRoomOf, item 767), each link set against the mesh's parents
// as they are now: the same answers as inRoom's, through a mesh's life (what's above it hidden and shown, put under another, taken out of the
// room and put back, its hideRoot hidden or taken away, hidden by the merge as it draws)
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { WORLD, inRoom, inRoomOf, type Above } from '@/scene/render/worldMerge'
import { ROOTS_DRAWN } from '@/scene/render/hiddenMatrices'

/** a room: a piece (a group in a group) with a mesh in it, and another holder to put it under */
function room() {
  const scene = new THREE.Scene(), piece = new THREE.Group(), part = new THREE.Group(), other = new THREE.Group()
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial())
  part.add(mesh)
  piece.add(part)
  scene.add(piece, other)
  const w: Above = { m: mesh, up: null, upEnd: null }
  return { scene, piece, part, other, mesh, w }
}
/** inRoomOf's answer, the same as inRoom's */
const asked = (w: Above, scene: THREE.Object3D) => {
  const a = inRoomOf(w, scene)
  expect(a).toBe(inRoom(w.m, scene))
  return a
}

describe('the merge watch\'s room check through what it last found above', () => {
  it('answers as inRoom as what is above is hidden and shown again, the list kept', () => {
    const { scene, piece, part, w } = room()
    expect(asked(w, scene)).toBe(true)
    const list = w.up
    part.visible = false
    expect(asked(w, scene)).toBe(false)
    part.visible = true
    piece.visible = false
    expect(asked(w, scene)).toBe(false)
    piece.visible = true
    expect(asked(w, scene)).toBe(true)
    // (nothing above it moved: the list it found the first time, kept)
    expect(w.up).toBe(list)
  })
  it('finds what is above again as it is put under another, taken out of the room and put back', () => {
    const { scene, piece, part, other, w } = room()
    expect(asked(w, scene)).toBe(true)
    other.add(part)
    expect(asked(w, scene)).toBe(true)
    expect(w.up).toEqual([part, other])
    other.visible = false
    expect(asked(w, scene)).toBe(false)
    other.visible = true
    scene.remove(other)
    expect(asked(w, scene)).toBe(false)
    piece.add(part)
    expect(asked(w, scene)).toBe(true)
    expect(w.up).toEqual([part, piece])
  })
  it('takes one under a hideRoot as in the room while that is, hidden or not, and not once it is taken away', () => {
    const { scene, piece, part, w } = room()
    piece.userData.hideRoot = true
    expect(asked(w, scene)).toBe(true)
    expect(w.upEnd).toBe(piece)
    piece.visible = false
    expect(asked(w, scene)).toBe(true)
    part.visible = false
    expect(asked(w, scene)).toBe(false)
    part.visible = true
    scene.remove(piece)
    expect(asked(w, scene)).toBe(false)
  })
  it('takes what the merge hides as it draws for shown', () => {
    const { scene, piece, w } = room()
    expect(asked(w, scene)).toBe(true)
    piece.visible = false
    ROOTS_DRAWN.add(piece)
    WORLD.drawing = 1
    try {
      expect(asked(w, scene)).toBe(true)
    } finally {
      WORLD.drawing = 0
      ROOTS_DRAWN.delete(piece)
      piece.visible = true
    }
  })
  it('answers for one right under the room, and one in no room at all', () => {
    const scene = new THREE.Scene(), mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial())
    scene.add(mesh)
    const w: Above = { m: mesh, up: null, upEnd: null }
    expect(asked(w, scene)).toBe(true)
    expect(w.up).toEqual([])
    scene.remove(mesh)
    expect(asked(w, scene)).toBe(false)
  })
})
