// (item 1653) A person's pointer box (scene/people/FigureHit): what of it takes the pointer is the round shape in it (roundCast), hit for hit
// as a march along the ray finds it; and what's seen under the pointer wins over it (passFigures): their box let out of the hits where
// something behind it answers the pointer and their own body isn't in front of that on the ray, kept where it is, or where nothing is
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import type { RootState } from '@react-three/fiber'
import { passFigures, roundCast } from '@/scene/people/FigureHit'

let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
/** inside the round shape (the box's own frame, its scale `s`): an upright capsule as wide and deep as the box, its ends as round as it's wide */
const inside = (p: THREE.Vector3, s: THREE.Vector3) => {
  const c = Math.min(0.5, Math.min(s.x, s.z) / 2 / s.y), k = 0.5 / c, ya = (-0.5 + c) * k, yb = (0.5 - c) * k
  const y = Math.min(yb, Math.max(ya, p.y * k))
  return p.x * p.x + (p.y * k - y) ** 2 + p.z * p.z <= 0.25 + 1e-9
}
const boxOf = (scale: [number, number, number], at: [number, number, number] = [0, 0, 0], turn = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1))
  m.scale.set(...scale)
  m.position.set(...at)
  m.rotation.y = turn
  m.raycast = roundCast
  m.userData.figureHit = true
  m.updateMatrixWorld(true)
  return m
}

describe('a person\'s pointer box takes the pointer by the round shape in it', () => {
  it('hit for hit as a march along the ray, 0.5 mm a step, finds it; from inside it, nothing', () => {
    let hits = 0, agree = 0
    for (let n = 0; n < 2000; n++) {
      const mesh = boxOf([0.3 + rnd() * 0.5, 0.8 + rnd() * 0.8, 0.3 + rnd() * 0.5], [rnd() - 0.5, rnd(), rnd() - 0.5], rnd() * 6)
      const o = new THREE.Vector3(rnd() * 6 - 3, 1 + rnd() * 3, rnd() * 6 - 3)
      const to = mesh.position.clone().add(new THREE.Vector3((rnd() - 0.5) * 1.2, (rnd() - 0.5) * 2, (rnd() - 0.5) * 1.2))
      const rc = new THREE.Raycaster(o, to.sub(o).normalize())
      const out: THREE.Intersection[] = []
      mesh.raycast(rc, out)
      const inv = mesh.matrixWorld.clone().invert(), p = new THREE.Vector3()
      let first = -1
      for (let t = 0; t < 8; t += 0.0005) {
        p.copy(rc.ray.direction).multiplyScalar(t).add(o).applyMatrix4(inv)
        if (inside(p, mesh.scale)) { first = t; break }
      }
      if (first === 0) first = -1
      if (first >= 0) hits++
      const got = out.length ? out[0].distance : -1
      if ((first < 0 && got < 0) || (first >= 0 && got >= 0 && Math.abs(first - got) < 0.002)) agree++
    }
    expect(hits).toBeGreaterThan(400)
    expect(agree).toBe(2000)
  })
  it('a ray across its corner (in the box, out of the shape) misses it, where the box itself took it', () => {
    // (a person 0.4 wide, 0.3 deep, 1 tall; the ray level, across the box's front right corner at half their height)
    const mesh = boxOf([0.4, 1, 0.3], [0, 0.5, 0])
    const rc = new THREE.Raycaster(new THREE.Vector3(-1.44, 0.5, 1.35), new THREE.Vector3(0.8, 0, -0.6))
    const out: THREE.Intersection[] = []
    mesh.raycast(rc, out)
    expect(out).toHaveLength(0)
    THREE.Mesh.prototype.raycast.call(mesh, rc, out)
    expect(out.length).toBeGreaterThan(0)
  })
})

describe('what is seen under the pointer wins over a person\'s box', () => {
  // (a person: their box and their body (a ball for a head, a block for a body) in one group; a drawer before them on the desk)
  const scene = new THREE.Scene()
  const person = new THREE.Group()
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12))
  head.position.set(0, 0.8, 0)
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.6, 0.2))
  body.position.set(0, 0.3, 0)
  const ink = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide }))
  ink.position.copy(head.position)
  const box = boxOf([0.4, 1, 0.4], [0, 0.5, 0])
  person.add(head, body, ink, box)
  const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.05))
  drawer.position.set(0, 0.45, -0.45)
  // (a thing put away: hidden, its parts still met by a ray)
  const hidden = new THREE.Group()
  hidden.visible = false
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.2))
  plate.position.set(0.16, 0.55, -0.3)
  hidden.add(plate)
  // (a shown thing's unseen box, a little bigger than it (the key ring's))
  const ring = new THREE.Group()
  const ringBox = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.04))
  ringBox.visible = false
  ringBox.position.set(0.16, 0.5, -0.38)
  ring.add(ringBox)
  scene.add(person, drawer, hidden, ring)
  scene.updateMatrixWorld(true)
  const camera = new THREE.PerspectiveCamera()
  const raycaster = new THREE.Raycaster()
  const state = { raycaster, camera } as unknown as RootState
  /** what the pointer's over along a ray from `from` to `to`, nearest first (as R3F gives the filter), after it */
  const over = (from: [number, number, number], to: [number, number, number], things: THREE.Object3D[]) => {
    const o = new THREE.Vector3(...from)
    raycaster.set(o, new THREE.Vector3(...to).sub(o).normalize())
    const hits = things.flatMap((t) => raycaster.intersectObject(t, false)).sort((a, b) => a.distance - b.distance)
    return passFigures(hits, state).map((h) => (h.object === box ? 'person' : h.object === drawer ? 'drawer' : h.object === plate ? 'plate'
      : h.object === ringBox ? 'ring' : '?'))
  }
  // (from behind them and above, down past the right of the head (0.16 out: the head's 0.15 round, the box's shape 0.2) to the drawer)
  const PAST: [number, number, number] = [0.16, 1.6, 0.6], DRAWER: [number, number, number] = [0.16, 0.45, -0.42]
  it('over the drawer past their shoulder, through their box but not their body: the drawer', () => {
    expect(over(PAST, DRAWER, [box])).toEqual(['person'])
    expect(over(PAST, DRAWER, [box, drawer])).toEqual(['drawer'])
  })
  it('on their head with the drawer behind it on the ray: them', () => {
    expect(over([0, 1.6, 0.6], [0, 0.45, -0.42], [box, drawer])).toEqual(['person', 'drawer'])
  })
  it('through their box with only a hidden thing behind it: them', () => {
    expect(over(PAST, DRAWER, [box, plate])).toEqual(['person', 'plate'])
  })
  it('through their box with a shown thing\'s unseen box behind it (the key ring\'s): the thing', () => {
    expect(over(PAST, [0.16, 0.5, -0.36], [box, ringBox])).toEqual(['ring'])
  })
})
