// The box trees made while the page is idle (scene/render/rayTree's treeLater, item 767): one made in an idle moment it fits in, one that
// doesn't fit waiting for one that it does without holding back those after it, one that's waited long enough made in the next anyway (one
// an idle moment), and one whose shape has moved made again only in a moment it fits in (a shop busy at x2 gives idle moments of 1.4 to
// 3 ms, and the builder waited for 4: what the boss first stood over waited for its tree all through business)
import * as THREE from 'three'
import { afterAll, expect, it, vi } from 'vitest'

type Deadline = { timeRemaining: () => number }
const asked: ((d: Deadline) => void)[] = []
// (a page with idle moments of our own making: each asked for is run when the test says, with as long as it says)
vi.stubGlobal('window', { requestIdleCallback: (f: (d: Deadline) => void) => asked.push(f) })
// (and a clock of our own: it moves only as the test moves it, so the builder's reckoning of a tree's time is the same however busy the
// machine running the tests is)
let now = 1000
vi.spyOn(performance, 'now').mockImplementation(() => now)
const { RAY_TREE, treeLater, treeRaycast } = await import('@/scene/render/rayTree')
afterAll(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

const stats = () => (RAY_TREE as unknown as { bytes: () => { trees: number; waiting: number } }).bytes()
/** an idle moment of `ms` ms: the one asked for run */
function idleFor(ms: number) {
  const f = asked.shift()
  expect(f, 'an idle moment asked for').toBeTypeOf('function')
  f!({ timeRemaining: () => ms })
}
/** a shape of `n` triangles (n a multiple of 16) */
const shape = (n: number) => new THREE.TorusKnotGeometry(1, 0.3, n / 16, 8)

it('makes a tree in an idle moment it fits in, and one that has waited long enough in the next anyway', () => {
  // (a shape of 3,776 triangles: about 2 ms to make, as the builder first reckons it)
  treeLater(shape(3776))
  expect(stats()).toMatchObject({ trees: 0, waiting: 1 })
  idleFor(1)
  expect(stats(), 'too short a moment: it waits').toMatchObject({ trees: 0, waiting: 1 })
  idleFor(3)
  expect(stats(), 'a moment it fits in: made').toMatchObject({ trees: 1, waiting: 0 })
  expect(asked.length).toBe(0)
  // (two of 40,000 triangles, many times the moments a busy page gives, and a small one after them)
  treeLater(shape(40000))
  treeLater(shape(40000))
  treeLater(shape(800))
  idleFor(4)
  expect(stats(), 'the big ones not yet waited long: they wait; the small one after them made').toMatchObject({ trees: 2, waiting: 2 })
  idleFor(3)
  expect(stats()).toMatchObject({ trees: 2, waiting: 2 })
  now += 2500
  idleFor(0)
  expect(stats(), 'waited long enough: one made, in a moment with no time left').toMatchObject({ trees: 3, waiting: 1 })
  idleFor(0)
  expect(stats(), 'and the other in the next').toMatchObject({ trees: 4, waiting: 0 })
  expect(asked.length).toBe(0)
})

it('makes one whose shape has moved again only in an idle moment it fits in', () => {
  // (a ball of 1,600 triangles, a ray down its middle sure to meet it)
  const geo = new THREE.SphereGeometry(1, 40, 21)
  treeLater(geo)
  idleFor(5)
  const made = stats().trees
  expect(stats().waiting).toBe(0)
  // (its corners moved, and a ray through it: three's own answer, its tree to be made again)
  geo.translate(0, 0.1, 0)
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial())
  mesh.raycast = treeRaycast
  mesh.updateMatrixWorld(true)
  expect(new THREE.Raycaster(new THREE.Vector3(0, 0, 5), new THREE.Vector3(0, 0, -1)).intersectObject(mesh).length).toBeGreaterThan(0)
  expect(stats().waiting).toBe(1)
  now += 60000
  idleFor(0)
  expect(stats(), 'however long it waits: not made in a moment it does not fit in').toMatchObject({ trees: made - 1, waiting: 1 })
  idleFor(5)
  expect(stats(), 'made again in one it fits in').toMatchObject({ trees: made, waiting: 0 })
})
