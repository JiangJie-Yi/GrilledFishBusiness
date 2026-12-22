import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { pinHand, type Pin } from '@/scene/people/pinnedHand'

/** a figure walking and leaning, its hand put somewhere of its own every frame; the irons going round the while; who comes first in a frame as told */
function off(figureFirst: boolean, palm: THREE.Vector3 | null) {
  const walker = new THREE.Group(), body = new THREE.Group(), hand = new THREE.Group(), at = new THREE.Vector3(), pins: Pin[] = [{ side: -1, at, k: 1, palm }]
  walker.add(body); body.add(hand)
  hand.rotation.set(-0.9, 0.2, 0.1); hand.scale.setScalar(1.35)
  let worst = 0
  for (let f = 0; f < 40; f++) {
    const figure = () => { body.rotation.set(0.1 * Math.sin(f), 0.3 * Math.cos(f / 3), 0); body.position.y = 0.02 * f; hand.position.set(-0.3, 0.26, 0.05); pinHand(hand, pins[0]) }
    const irons = () => { walker.position.set(f * 0.03, 0, 1); walker.rotation.y = f * 0.12; at.set(Math.cos(f / 5), 0.5 + 0.01 * f, Math.sin(f / 5)); pinHand(hand, pins[0]) }
    if (figureFirst) { figure(); irons() } else { irons(); figure() }
    walker.updateMatrixWorld(true)
    const is = (palm ? palm.clone() : new THREE.Vector3()).applyMatrix4(hand.matrixWorld)
    worst = Math.max(worst, is.distanceTo(at))
  }
  return worst
}

describe('a hand on something the shop moves (item 1832)', () => {
  it("is on it as they're drawn, whichever of the two frames comes first", () => {
    expect(off(true, null)).toBeLessThan(1e-6)
    expect(off(false, null)).toBeLessThan(1e-6)
  })
  it("and by its palm, where the hand isn't drawn at its bone (the owner's)", () => {
    const palm = new THREE.Vector3(0.05, -0.12, 0.08)
    expect(off(true, palm)).toBeLessThan(1e-6)
    expect(off(false, palm)).toBeLessThan(1e-6)
  })
  it('and only part of the way as it takes hold and lets go', () => {
    const body = new THREE.Group(), hand = new THREE.Group()
    body.add(hand)
    hand.position.set(0, 0, 0)
    pinHand(hand, { side: 1, at: new THREE.Vector3(1, 0, 0), k: 0.25, palm: null })
    expect(hand.position.x).toBeCloseTo(0.25)
    pinHand(hand, { side: 1, at: new THREE.Vector3(1, 0, 0), k: 0, palm: null })
    expect(hand.position.x).toBeCloseTo(0.25)
  })
})
