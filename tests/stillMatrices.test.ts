// The matrix pass's still groups (scene/render/hiddenMatrices, item 767): a group all below which has kept still two seconds is gone into a
// frame in three, so a move below it shows at most two frames late; before that, the same frame; its turns counted by the passes that reach
// it (the camera's own call a frame, a shadow's camera's, don't count); one put in is placed the next frame; one hidden by its code below it,
// moved as it's shown again, placed that same frame (what's so hidden listed afresh as the group comes to be still again); one moved and asked
// where it is in between (item 1825), all of it placed that same frame; the editor on, or what it's under moved: gone into every frame as ever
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
/** a skewer (its rod, and what's on it) lying on a board with another beside it */
function skewerOnBoard() {
  const scene = new THREE.Scene(), board = new THREE.Group(), skewer = new THREE.Group(), beside = new THREE.Group()
  const mesh = () => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial())
  const rod = mesh(), food = mesh()
  food.position.y = 0.5
  skewer.add(rod, food)
  beside.add(mesh())
  board.add(skewer, beside)
  scene.add(board)
  return { scene, board, skewer, beside, rod, food }
}
type Skewer = ReturnType<typeof skewerOnBoard>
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
  it('places one hidden by its code below a still group, moved as it is shown again, that same frame; the group still all the same', () => {
    const { scene, stand, box } = room()
    const cup = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial())
    cup.visible = false
    stand.add(cup)
    const lates: number[] = []
    for (let phase = 0; phase < 3; phase++) {
      // (still all the same: a move of a shown one below it late at some turn)
      frames(scene, 200 + phase)
      lates.push(lateBy(scene, box, 70 + phase))
      // (the hidden one moved as it's shown again, at each turn: placed that same frame)
      frames(scene, 200 + phase)
      cup.position.x = 80 + phase
      cup.visible = true
      scene.updateMatrixWorld()
      expect(cup.matrixWorld.elements[12]).toBe(80 + phase)
      cup.visible = false
    }
    expect(Math.max(...lates)).toBeGreaterThan(1)
  })
  it('lists afresh what is hidden by its code below a group as it comes to be still again', () => {
    // (at the last frame not still, and the first two still again: before its first turn, what it listed when last still is old)
    for (const after of [119, 120, 121]) {
      const { scene, stand, box } = room()
      const cup = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial())
      stand.add(cup)
      frames(scene, 200)
      // (not still a while, the box moving: the cup put away meanwhile)
      for (let i = 0; i < 10; i++) { box.position.y = i + 1; scene.updateMatrixWorld() }
      cup.visible = false
      for (let i = 0; i < 10; i++) { box.position.y = i + 20; scene.updateMatrixWorld() }
      // (still again: the cup moved as it's shown again, placed that same frame)
      frames(scene, after)
      cup.position.x = after
      cup.visible = true
      scene.updateMatrixWorld()
      expect(cup.matrixWorld.elements[12]).toBe(after)
    }
  })
  it('takes a root of the room\'s merge hidden as it draws for a shown one; one its code hid, moved as it is shown again, placed that frame', () => {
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
      // (hidden by its code: it may be shown again, moved, in one frame; placed that same frame, at each turn)
      ROOTS_DRAWN.delete(root)
      for (let phase = 0; phase < 3; phase++) {
        frames(scene, 200 + phase)
        root.position.y = 40 + phase
        root.visible = true
        scene.updateMatrixWorld()
        expect(root.matrixWorld.elements[13]).toBe(40 + phase)
        root.visible = false
      }
    } finally {
      DRAW_HIDDEN.delete(root)
      ROOTS_DRAWN.delete(root)
    }
  })
  it('takes a StaticBatch\'s holder, hidden for its stand-in and telling nothing, as still; a part a stand-in drew, moved as it is shown, placed that frame', () => {
    const { scene, stand, box } = room()
    // (a StaticBatch's holder of its originals: hidden, marked drawn elsewhere, its own updateMatrixWorld doing nothing; its merged mesh beside)
    const holder = new THREE.Group()
    holder.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()))
    holder.visible = false
    holder.userData.drawnElsewhere = true
    holder.updateMatrixWorld = () => {}
    stand.add(holder, new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()))
    // (and a home copy's part at home: a hidden mesh, drawn by the copy)
    const part = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial())
    part.visible = false
    part.userData.drawnElsewhere = true
    stand.add(part)
    const lates: number[] = []
    for (let phase = 0; phase < 3; phase++) {
      frames(scene, 600 + phase)
      lates.push(lateBy(scene, box, 50 + phase))
    }
    expect(Math.max(...lates)).toBeLessThanOrEqual(3)
    expect(Math.max(...lates)).toBeGreaterThan(1)
    // (the part shown again as its piece moves off (its stand-in's mark let go as it's shown, as a home copy's), moved as it's shown: placed
    // that same frame, at each turn)
    for (let phase = 0; phase < 3; phase++) {
      frames(scene, 600 + phase)
      part.userData.drawnElsewhere = false
      part.position.z = 60 + phase
      part.visible = true
      scene.updateMatrixWorld()
      expect(part.matrixWorld.elements[14]).toBe(60 + phase)
      part.visible = false
      part.userData.drawnElsewhere = true
    }
  })
  it('places all of what\'s in a still group that same frame when it is moved and any of it is asked where it is (item 1825)', () => {
    // (a skewer on the board: its rod and what's on it, in one group, among others)
    for (const [name, act] of [
      ['moved, itself asked', (s: Skewer) => { s.skewer.position.y = 3; s.skewer.localToWorld(new THREE.Vector3()) }],
      ['moved, its rod asked', (s: Skewer) => { s.skewer.position.y = 3; s.rod.getWorldPosition(new THREE.Vector3()) }],
      ['put somewhere and all of it measured there, put back, and its rod asked', (s: Skewer) => {
        s.skewer.position.y = 7; new THREE.Box3().setFromObject(s.skewer)
        s.skewer.position.y = 0; s.rod.getWorldPosition(new THREE.Vector3())
      }],
      ['what it lies on moved, its rod asked', (s: Skewer) => { s.board.position.y = 3; s.rod.getWorldPosition(new THREE.Vector3()) }],
    ] as const) for (let phase = 0; phase < 3; phase++) {
      const s = skewerOnBoard()
      frames(s.scene, 200 + phase)
      act(s)
      s.scene.updateMatrixWorld()
      const at = s.board.position.y + s.skewer.position.y
      expect([name, s.rod.matrixWorld.elements[13], s.food.matrixWorld.elements[13], s.beside.matrixWorld.elements[13]]).toEqual([name, at, at + 0.5, s.board.position.y])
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
