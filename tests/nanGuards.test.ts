import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { heard, panOf, setEar } from '@/scene/interact/sfx'

// item 1768: a sound at no place (a NaN position) is heard nowhere, its loudness and side plain numbers (set on an AudioParam, a NaN
// throws, and the chef's whole round stopped there that frame: the owner's 12-21 00:08)
describe('a sound at no place', () => {
  const cam = new THREE.PerspectiveCamera(50, 1.6, 0.1, 100)
  cam.position.set(0, 2, 6)
  cam.lookAt(0, 0, 0)
  cam.updateMatrixWorld(true)
  setEar(cam)
  it('is silent, in the middle, not NaN', () => {
    const h = heard(new THREE.Vector3(NaN, 0, 0))
    expect(h).toEqual({ near: 0, pan: 0 })
    expect(panOf(new THREE.Vector3(0, NaN, 0), cam)).toBe(0)
  })
  it('a sound somewhere is heard as before', () => {
    const h = heard(new THREE.Vector3(0, 0, 0))
    expect(h.near).toBeGreaterThan(0.7)
    expect(Number.isFinite(h.pan)).toBe(true)
    expect(Math.abs(h.pan)).toBeLessThan(0.01)
  })
})
