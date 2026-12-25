// A pile drawn as one (scene/render/StaticBatch's pileBatch, item 804): every piece's meshes folded together by material and the ink lines
// round them into one; a piece not shown draws nothing (nor a speck of its ink), shown again it's drawn as it was made, and (item 1195) moved
// up or down it's drawn there, shown or not when it was moved. What's drawn is read as the triangles the merged meshes give the GPU: each
// one's three corners, through the index if there is one, those with no area left out.
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { pileBatch } from '@/scene/render/StaticBatch'

const PIECES = 4
/** a crate of four boxes in a row, each with its ink line as inkModel leaves it (a child mesh marked inked, its own material); every size and
 * place a sum of halves (no turns), so every corner's the same to the last bit however it's reached */
function crate() {
  const root = new THREE.Group()
  root.position.set(1, 0.5, -2)
  const body = new THREE.MeshBasicMaterial(), ink = new THREE.MeshBasicMaterial({ side: THREE.BackSide })
  const items: THREE.Mesh[][] = []
  for (let i = 0; i < PIECES; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.125 + 0.03125 * i, 0.125), body)
    m.position.set(i * 0.1875, 0.0625, 0.25 * (i % 2))
    m.castShadow = true
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.1328125, 0.1328125 + 0.03125 * i, 0.1328125), ink)
    line.userData.inked = true
    m.add(line)
    root.add(m)
    items.push([m])
  }
  const pile = pileBatch(root, items)
  return { root, pile }
}
// (each corner as its numbers are: sums of halves, they're exact, moved or not)
const key = (v: THREE.Vector3) => `${v.x},${v.y},${v.z}`
/** the triangles each merged mesh draws (by name), a sorted list of their corners; none from a mesh that isn't shown */
function drawn(root: THREE.Object3D) {
  const out = new Map<string, string[]>()
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), ab = new THREE.Vector3(), ac = new THREE.Vector3()
  for (const o of root.children) {
    const m = o as THREE.Mesh
    if (!m.isMesh) continue
    const list: string[] = []
    const pos = m.geometry.attributes.position as THREE.BufferAttribute, idx = m.geometry.index
    const n = Math.min(idx ? idx.count : pos.count, m.geometry.drawRange.count)
    if (m.visible) for (let t = 0; t < n; t += 3) {
      const [i, j, k] = idx ? [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)] : [t, t + 1, t + 2]
      a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, j); c.fromBufferAttribute(pos, k)
      if (ab.subVectors(b, a).cross(ac.subVectors(c, a)).length() < 1e-9) continue
      list.push([key(a), key(b), key(c)].join(' '))
    }
    out.set(m.name, list.sort())
  }
  return out
}
/** the triangles of the pile's pieces as made, each piece's own (by showing only it), moved `dy` */
function piecesAsMade() {
  const per: Map<string, string[]>[] = []
  for (let i = 0; i < PIECES; i++) {
    const { root, pile } = crate()
    for (let j = 0; j < PIECES; j++) if (j !== i) pile.show(j, false)
    per.push(drawn(root))
  }
  return per
}
const moved = (tris: string[], dy: number) => tris.map((t) => t.split(' ').map((v) => {
  const [x, y, z] = v.split(',').map(Number)
  return key(new THREE.Vector3(x, y + dy, z))
}).join(' ')).sort()
/** what should be drawn: the pieces shown, each as made, moved by its own */
function expected(per: Map<string, string[]>[], shown: boolean[], dys: number[] = []) {
  const out = new Map<string, string[]>()
  per.forEach((m, i) => {
    for (const [name, tris] of m) {
      const list = out.get(name) ?? []
      out.set(name, list)
      if (shown[i]) list.push(...moved(tris, dys[i] ?? 0))
    }
  })
  for (const [k, v] of out) out.set(k, v.sort())
  return out
}

describe('a pile drawn as one', () => {
  const per = piecesAsMade()

  it('draws every piece as made, its body and its ink line each in one mesh for all of them', () => {
    const { root } = crate()
    const meshes = root.children.filter((o) => (o as THREE.Mesh).isMesh)
    expect(meshes.length).toBe(2)
    expect(per.every((m) => [...m.values()].every((tris) => tris.length === 12))).toBe(true)
    expect(drawn(root)).toEqual(expected(per, [true, true, true, true]))
  })

  it('draws nothing of a piece not shown, its ink line neither, and draws it as made shown again', () => {
    const { root, pile } = crate()
    pile.show(1, false)
    pile.show(3, false)
    expect(drawn(root)).toEqual(expected(per, [true, false, true, false]))
    pile.show(1, true)
    expect(drawn(root)).toEqual(expected(per, [true, true, true, false]))
    pile.show(3, true)
    expect(drawn(root)).toEqual(expected(per, [true, true, true, true]))
  })

  it('draws none of its meshes with nothing of them shown', () => {
    const { root, pile } = crate()
    for (let i = 0; i < PIECES; i++) pile.show(i, false)
    expect(root.children.filter((o) => (o as THREE.Mesh).isMesh && o.visible).length).toBe(0)
    pile.show(2, true)
    expect(drawn(root)).toEqual(expected(per, [false, false, true, false]))
  })

  it('draws a piece moved down where it was moved, shown at the time or shown after', () => {
    const { root, pile } = crate()
    pile.move(0, -0.03125)
    expect(drawn(root)).toEqual(expected(per, [true, true, true, true], [-0.03125]))
    pile.show(2, false)
    pile.move(2, -0.0625)
    pile.move(0, -0.015625)
    expect(drawn(root)).toEqual(expected(per, [true, true, false, true], [-0.015625, 0, -0.0625]))
    pile.show(2, true)
    expect(drawn(root)).toEqual(expected(per, [true, true, true, true], [-0.015625, 0, -0.0625]))
    pile.move(2, 0)
    pile.show(0, false)
    pile.show(0, true)
    expect(drawn(root)).toEqual(expected(per, [true, true, true, true], [-0.015625]))
  })

  it('has the GPU draw no more triangles than the pieces shown have (item 1927)', () => {
    const { root, pile } = crate()
    const sent = () => root.children.map((o) => (o.visible ? (o as THREE.Mesh).geometry.drawRange.count / 3 : 0))
    expect(sent()).toEqual([48, 48])
    for (const i of [2, 0, 3]) pile.show(i, false)
    expect(sent()).toEqual([12, 12])
    pile.show(3, true)
    expect(sent()).toEqual([24, 24])
    pile.show(1, false)
    pile.show(3, false)
    expect(sent()).toEqual([0, 0])
  })

  it('sends the GPU only the changed piece\'s stretch', () => {
    const { root, pile } = crate()
    const body = root.children.find((o) => (o as THREE.Mesh).isMesh && o.name !== 'pile-ink') as THREE.Mesh
    const g = body.geometry
    const parts = [g.index, g.attributes.position, g.attributes.normal].filter(Boolean) as THREE.BufferAttribute[]
    for (const p of parts) p.clearUpdateRanges()
    pile.show(2, false)
    const ranges = parts.flatMap((p) => p.updateRanges.map((r) => ({ start: r.start / p.itemSize, count: r.count / p.itemSize })))
    // (a box's 36 corners, not indexed: the third piece's from 72)
    expect(ranges.length).toBeGreaterThan(0)
    expect(ranges.every((r) => r.start === 72 && r.count === 36)).toBe(true)
  })
})
