import { describe, expect, it } from 'vitest'
import { packPatches, patchSide } from '@/scene/render/slotAtlas'

describe('packPatches', () => {
  it('lays pictures side by side without overlapping, each with its margin, on a sheet a power of two each way', () => {
    const sizes = [{ w: 1024, h: 1024 }, { w: 1024, h: 256 }, { w: 512, h: 512 }, { w: 256, h: 64 }]
    const pad = 8
    const { W, H, at } = packPatches(sizes, pad)
    expect(Math.log2(W) % 1).toBe(0)
    expect(Math.log2(H) % 1).toBe(0)
    const boxes = sizes.map((s, i) => ({ x0: at[i].x - pad, y0: at[i].y - pad, x1: at[i].x + s.w + pad, y1: at[i].y + s.h + pad }))
    for (const b of boxes) { expect(b.x0).toBeGreaterThanOrEqual(0); expect(b.y0).toBeGreaterThanOrEqual(0); expect(b.x1).toBeLessThanOrEqual(W); expect(b.y1).toBeLessThanOrEqual(H) }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j]
      expect(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0).toBe(true)
    }
  })
  it('wastes no more than it must: two 1024 pictures and a strip (drawn less their margins) on 2048 by 2048 at most', () => {
    const s = (n: number) => patchSide(n, 8)
    const { W, H } = packPatches([{ w: s(1024), h: s(1024) }, { w: s(1024), h: s(1024) }, { w: s(1024), h: s(256) }], 8)
    expect(W * H).toBeLessThanOrEqual(2048 * 2048)
  })
  it('draws a power of two from 256 less its margins, a smaller picture at its own size', () => {
    expect(patchSide(1024, 8)).toBe(1008)
    expect(patchSide(512, 8)).toBe(496)
    expect(patchSide(128, 8)).toBe(128)
    expect(patchSide(1000, 8)).toBe(1000)
  })
})
