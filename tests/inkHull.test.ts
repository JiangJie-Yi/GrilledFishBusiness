// The ink outline round a model's meshes (scene/render/inkHull's inkModel and inkTogether) never hit by a ray, with the one shared no-op
// (item 1523: a no-op made in inkModel kept that call's own, its `skip`, and so what the caller held as it made that: a place setting's piece
// kept by its module that way held the very first render React threw away as the models came in, and every piece's copy made in it)
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { expect, it } from 'vitest'
import { NO_RAY } from '@/scene/interact/pickable'
import { closedInkShape, inkModel, inkTogether } from '@/scene/render/inkHull'

const box = () => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial())

it('gives a model\'s outlines the shared raycast that hits nothing', () => {
  const root = new THREE.Group(), a = box(), b = box()
  root.add(a, b)
  inkModel(root, (m) => m === b)
  expect(a.children.length, 'an outline round the first').toBe(1)
  expect((a.children[0] as THREE.Mesh).raycast).toBe(NO_RAY)
  expect(b.children.length, 'none round the one left out').toBe(0)
})

it('gives an outline round several the shared raycast that hits nothing', () => {
  const hull = inkTogether([box(), box()])
  expect(hull).not.toBeNull()
  expect(hull!.raycast).toBe(NO_RAY)
})

// (item 1830: the frozen fish's tails, flat sheets faced down, were all black from above: their lines all over them)
it('leaves the flat sheets out of a shape to be outlined, its closed parts as they were', () => {
  const body = new THREE.BoxGeometry().toNonIndexed(), tail = new THREE.PlaneGeometry(1, 1).translate(3, 0, 0).toNonIndexed(), both = mergeGeometries([body, tail])
  const kept = closedInkShape(both), at = kept.attributes.position
  expect(both.attributes.position.count / 3, 'the box and the sheet').toBe(14)
  expect(kept.index!.count / 3, 'the box alone').toBe(12)
  expect(Math.max(...[...kept.index!.array].map((i) => at.getX(i))), 'nothing of the sheet').toBe(0.5)
})
