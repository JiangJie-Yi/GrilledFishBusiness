import { describe, expect, it } from 'vitest'
import { onPatch, tileSplit } from '@/scene/render/tileSplit'

/** a quad (two faces) from (0,0) to (w,h) in position x, y, its UVs the same scaled by `s` and moved by `o` */
function quad(w: number, h: number, s = 1, o: [number, number] = [0, 0]) {
  const P = [[0, 0], [w, 0], [w, h], [0, 0], [w, h], [0, h]]
  return {
    pos: P.flatMap(([x, y]) => [x, y, 0]),
    uv: P.flatMap(([x, y]) => [x * s + o[0], y * s + o[1]]),
  }
}
const areaOf = (pos: Float32Array) => {
  let a = 0
  for (let i = 0; i < pos.length; i += 9) {
    const ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], vx = pos[i + 6] - pos[i], vy = pos[i + 7] - pos[i + 1]
    a += Math.abs(ux * vy - uy * vx) / 2
  }
  return a
}

describe('tileSplit', () => {
  it('leaves a face inside one tile as it is, its UVs moved into 0..1', () => {
    const q = quad(1, 1, 0.5, [2.25, 3.25])
    const r = tileSplit(q.uv, [{ size: 3, data: q.pos }])
    expect(r.faces).toBe(2)
    for (const x of r.uv) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(1) }
    expect(r.uv[0]).toBeCloseTo(0.25)
    expect(r.uv[1]).toBeCloseTo(0.25)
  })
  it('cuts a quad 2.5 tiles long into three columns, keeping its area and every point on it', () => {
    const q = quad(2.5, 1)
    const r = tileSplit(q.uv, [{ size: 3, data: q.pos }])
    expect(r.faces).toBeGreaterThanOrEqual(6)
    expect(areaOf(r.attrs[0])).toBeCloseTo(2.5, 6)
    // (each point's UV, put back in its tile, is its position: x = u + tile, y = v)
    for (let i = 0; i < r.faces * 3; i++) {
      const x = r.attrs[0][i * 3], y = r.attrs[0][i * 3 + 1], u = r.uv[i * 2], v = r.uv[i * 2 + 1]
      expect(u).toBeGreaterThanOrEqual(0); expect(u).toBeLessThanOrEqual(1)
      expect(v).toBeCloseTo(y, 6)
      expect(Math.abs((x - u) - Math.round(x - u))).toBeLessThan(1e-6)
    }
  })
  it('cuts across both ways, negative tiles too', () => {
    const q = quad(2, 2, 1, [-0.5, -0.5])
    const r = tileSplit(q.uv, [{ size: 3, data: q.pos }])
    expect(areaOf(r.attrs[0])).toBeCloseTo(4, 6)
    // (each face within one tile: its three UVs' tile, from the face's middle, holds them all)
    for (let f = 0; f < r.faces; f++) {
      const x = [0, 1, 2].map((k) => r.attrs[0][(f * 3 + k) * 3]), y = [0, 1, 2].map((k) => r.attrs[0][(f * 3 + k) * 3 + 1])
      const tu = Math.floor((x[0] + x[1] + x[2]) / 3 - 0.5), tv = Math.floor((y[0] + y[1] + y[2]) / 3 - 0.5)
      for (let k = 0; k < 3; k++) {
        expect(x[k] - 0.5 - tu).toBeGreaterThan(-1e-6)
        expect(x[k] - 0.5 - tu).toBeLessThan(1 + 1e-6)
        expect(y[k] - 0.5 - tv).toBeGreaterThan(-1e-6)
        expect(y[k] - 0.5 - tv).toBeLessThan(1 + 1e-6)
      }
    }
  })
  it('keeps the faces turned the way they were', () => {
    const q = quad(3, 1)
    const r = tileSplit(q.uv, [{ size: 3, data: q.pos }])
    for (let i = 0; i < r.attrs[0].length; i += 9) {
      const p = r.attrs[0]
      const cross = (p[i + 3] - p[i]) * (p[i + 7] - p[i + 1]) - (p[i + 4] - p[i + 1]) * (p[i + 6] - p[i])
      expect(cross).toBeGreaterThan(0)
    }
  })
  it('carries other values along the cut (a normal stays the same on a flat face)', () => {
    const q = quad(1.5, 0.5)
    const nrm = Array.from({ length: 6 }, () => [0, 0, 1]).flat()
    const r = tileSplit(q.uv, [{ size: 3, data: q.pos }, { size: 3, data: nrm }])
    for (let i = 0; i < r.faces * 3; i++) expect(r.attrs[1][i * 3 + 2]).toBeCloseTo(1)
  })
  it('puts a picture point on its patch as the picture was uploaded (its foot at v 0)', () => {
    const p = { x: 16, y: 32, w: 256, h: 128 }
    expect(onPatch(0, 0, p, 1024, 512)[0]).toBeCloseTo(16 / 1024)
    expect(onPatch(0, 0, p, 1024, 512)[1]).toBeCloseTo(1 - (32 + 128) / 512)
    expect(onPatch(1, 1, p, 1024, 512)[1]).toBeCloseTo(1 - 32 / 512)
  })
})
