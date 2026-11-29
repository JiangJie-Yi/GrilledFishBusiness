import { describe, expect, it } from 'vitest'
import { packPatches, pagesOf, patchSide } from '@/scene/render/slotAtlas'

// (item 574's till region: an atlas page no larger than its upload keeps, twice the cap; packed 1024 by 4096, the till's eighteen pictures
// were sent at half that and blurred)
describe('pagesOf', () => {
  const pad = 16, limit = 2048
  // (pictures each kept at up to twice the cap (their own capScale) and many of them: more than one page holds)
  const till = [...Array.from({ length: 6 }, (_, i) => [`w${i}`, { w: patchSide(1024, pad), h: patchSide(1024, pad) }] as [string, { w: number; h: number }]),
    ...Array.from({ length: 9 }, (_, i) => [`s${i}`, { w: patchSide(256, pad), h: patchSide(256, pad) }] as [string, { w: number; h: number }]),
    ['card', { w: 639, h: 320 }] as [string, { w: number; h: number }]]
  it('keeps everything on one page when it fits', () => {
    const few = till.slice(0, 4)
    expect(pagesOf(few, pad, limit)).toEqual([few])
  })
  it('splits pictures that won\'t go on one page into pages each no larger than the limit, every picture on one of them once', () => {
    expect(Math.max(packPatches(till.map(([, p]) => p), pad).W, packPatches(till.map(([, p]) => p), pad).H)).toBeGreaterThan(limit)
    const pages = pagesOf(till, pad, limit)
    expect(pages.length).toBeGreaterThan(1)
    expect(pages.length).toBeLessThan(till.length)
    for (const page of pages) {
      const { W, H } = packPatches(page.map(([, p]) => p), pad)
      expect(W).toBeLessThanOrEqual(limit)
      expect(H).toBeLessThanOrEqual(limit)
    }
    const keys = pages.flat().map(([k]) => k).sort()
    expect(keys).toEqual(till.map(([k]) => k).sort())
  })
  it('leaves a picture larger than the limit on a page of its own', () => {
    const big: [string, { w: number; h: number }][] = [['big', { w: 4000, h: 4000 }], ['a', { w: 200, h: 200 }]]
    const pages = pagesOf(big, pad, limit)
    expect(pages.some((p) => p.length === 1 && p[0][0] === 'big')).toBe(true)
  })
})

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
