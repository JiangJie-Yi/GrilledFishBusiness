import { expect, test } from 'vitest'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { laidOut, leaveLaid, planLay, stepLay } from '@/shops/grill/roasting/plateLay'
import type { Piece } from '@/shops/grill/roasting/piece'

// What a customer gone left on the counter is given to the next who orders the same: laid on its plate again while it's still drawn laid out, some of it eaten. It threw at their first
// bite of it, every frame, and the whole shop stood still (one night in eight, tests/e2e/_vtnight.mjs, 12-27).
const N = 5, ROOM = { along: 0.5, across: 0.4, power: 2 }
const skewer = () => {
  const node = new THREE.Group(), food = new THREE.Mesh(mergeGeometries(Array.from({ length: N }, (_, i) => new THREE.BoxGeometry(0.06, 0.05, 0.04, 3, 3, 3).translate((i - (N - 1) / 2) * 0.075, 0, 0)))), stick = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.01, 0.01))
  node.add(food, stick)
  return { key: 'a', id: 'Yakitori', node, food: [food], sticks: [stick], puffs: [], loose: false } as unknown as Piece
}
const marks = (p: Piece) => { const l = laidOut(p)!; return { chunks: l.chunks.length, marked: Math.max(...l.labels[0]) + 1 } }

test('一份吃到一半留在桌上的串，換給下一位客人重新擺盤，塊數跟它身上的記號仍然一樣', () => {
  const p = skewer(), q = new THREE.Quaternion(), dir = new THREE.Vector3(1, 0, 0)
  const lay = (seed: string) => { const mid = planLay(p, q, undefined, dir, 1, seed, ROOM); stepLay(p, true, 1); return mid }
  expect(lay('first')).not.toBeNull()
  expect(marks(p)).toEqual({ chunks: N, marked: N })
  for (let left = N - 1; left > 0; left--) {
    leaveLaid(p, left)
    expect(lay(`next ${left}`), `${left} left of it`).not.toBeNull()
    expect(marks(p), `${left} left of it`).toEqual({ chunks: N, marked: N })
  }
})
