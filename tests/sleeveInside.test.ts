import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { sleeveInside } from '@/scene/people/rigidSkin'

// (item 1750, the owner's 「所有人物袖口黑色部份都得復原，無須黑色那塊」, asked twice) the sleeves' insides found by where they take their
// picture, read from the models the game loads: the first go tested Blender's v (the band above 0.972), but a glTF's v is Blender's turned
// over, and not one point of any arm matched: the ink went on round every sleeve's inside as before, the black plug in every cuff.

/** a .glb's arm node: its triangles' UVs (from its first primitive; three points a triangle) */
function armUVs(file: string, node: string) {
  const b = readFileSync(file)
  const jsonLength = b.readUInt32LE(12)
  const gltf = JSON.parse(b.subarray(20, 20 + jsonLength).toString('utf8'))
  const bin = b.subarray(20 + jsonLength + 8)
  const n = gltf.nodes.find((x: { name?: string }) => x.name === node)
  const prim = gltf.meshes[n.mesh].primitives[0]
  const read = (i: number) => {
    const a = gltf.accessors[i], v = gltf.bufferViews[a.bufferView]
    const size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type as 'SCALAR' | 'VEC2' | 'VEC3' | 'VEC4']
    const cs = a.componentType === 5126 || a.componentType === 5125 ? 4 : a.componentType === 5123 ? 2 : 1
    const at = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), step = v.byteStride ?? size * cs
    const out: number[] = []
    for (let k = 0; k < a.count; k++) for (let c = 0; c < size; c++) {
      const o = at + k * step + c * cs
      out.push(a.componentType === 5126 ? bin.readFloatLE(o) : cs === 4 ? bin.readUInt32LE(o) : cs === 2 ? bin.readUInt16LE(o) : bin.readUInt8(o))
    }
    return out
  }
  const uv = read(prim.attributes.TEXCOORD_0)
  const index = prim.indices !== undefined ? read(prim.indices) : [...Array(uv.length / 2).keys()]
  return { uv, index }
}

const ARMS = [['public/models/folk.glb', 'FolkArmL'], ['public/models/folk.glb', 'FolkArmR'], ['public/models/boss.glb', 'BossArmL'], ['public/models/boss.glb', 'BossArmR']]

describe('the sleeves\' insides, left out of the ink (item 1750)', () => {
  for (const [file, node] of ARMS) {
    it(`${node} has an inside, and only a part of it is inside`, () => {
      const { uv, index } = armUVs(file, node)
      let inside = 0
      const tris = index.length / 3
      for (let t = 0; t < index.length; t += 3) {
        if ([0, 1, 2].every((k) => sleeveInside(uv[index[t + k] * 2], uv[index[t + k] * 2 + 1]))) inside++
      }
      // (the inside back up the sleeve and its lid: a few rings' worth; the outside, the lip and the cuff's band stay inked)
      expect(inside).toBeGreaterThan(0)
      expect(inside).toBeLessThan(tris / 2)
    })
  }
})
