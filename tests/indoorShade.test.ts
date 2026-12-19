// (item 1649, the owner's 「怎上面有雙色?」) A box set for the light only (scene/render/indoorSun's `shadeOnly`: the front's inside face over the
// room's walls, app/sceneParts' FRONT_INSIDE): what's in it lit as indoors, as any box's, but the sun's map not drawn by it: insideIndoors,
// centreIndoors and meshIndoors pass it by, where a box set plainly they don't
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { centreIndoors, insideIndoors, meshIndoors, setIndoorBox } from '@/scene/render/indoorSun'

describe('a box for the light only (item 1649)', () => {
  const box = { frame: new THREE.Matrix4(), min: [-1, -1, -1] as THREE.Vector3Tuple, max: [1, 1, 1] as THREE.Vector3Tuple, soft: 0.01 }
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2))
  mesh.updateMatrixWorld(true)
  const lightOf = (i: number) => (THREE.ShaderLib.standard.uniforms[`jgsIndoor${i}`].value as Float32Array)[15]

  it('a plain box: what is in it is indoors for the sun map too', () => {
    setIndoorBox(5, box)
    expect(insideIndoors(0, 0, 0, 0.1, 0.05)).toBe(true)
    expect(centreIndoors(0, 0, 0, 0)).toBe(true)
    expect(meshIndoors(mesh, 0.05)).toBe(true)
    expect(lightOf(5)).toBeCloseTo(0.01)
    setIndoorBox(5, null)
  })

  it('set for the light only: lit as indoors, the sun map drawn as if it were not there', () => {
    setIndoorBox(5, { ...box, shadeOnly: true })
    expect(lightOf(5)).toBeCloseTo(0.01)
    expect(insideIndoors(0, 0, 0, 0.1, 0.05)).toBe(false)
    expect(centreIndoors(0, 0, 0, 0)).toBe(false)
    expect(meshIndoors(mesh, 0.05)).toBe(false)
    // (set plainly again in the same slot, and taken away: as any other)
    setIndoorBox(5, box)
    expect(insideIndoors(0, 0, 0, 0.1, 0.05)).toBe(true)
    expect(meshIndoors(mesh, 0.05)).toBe(true)
    setIndoorBox(5, null)
    expect(lightOf(5)).toBe(0)
    expect(insideIndoors(0, 0, 0, 0.1, 0.05)).toBe(false)
  })
})
