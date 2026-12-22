import type * as THREE from 'three'

/**
 * (item 1833) Pictures the page paints for itself only as something first wants them (a dish's glaze), painted while the shop loads instead: the
 * first little plate set down in a busy shop stopped the picture 42 ms here while its glaze was painted, a tenth of a second and more on a weak
 * laptop. Prewarm paints them as it waits for the shader programs, which the graphics driver makes on other threads: the page has nothing else to
 * do then. PAINT_MS of them at a go, so the loading veil's count and fish go on (one at a go, seventy of them were a frame apart each: 3.6 s for
 * 0.15 s of painting)
 */
const PAINT_MS = 12
const list: (() => THREE.Texture | null)[] = []
/** pictures to paint while the shop loads: each of `paint` makes one, and keeps it for whoever asks for it after */
export const paintAhead = (...paint: (() => THREE.Texture | null)[]) => { list.push(...paint) }
/** paints them all, each handed to `then` as it's done (to go up to the card); one that throws is left for whoever wants it */
export async function paintNow(then: (t: THREE.Texture) => void = () => {}) {
  while (list.length) {
    const t0 = performance.now()
    do {
      const paint = list.shift()!
      try { const t = paint(); if (t) then(t) } catch (e) { console.error('[paintAhead]', e) }
    } while (list.length && performance.now() - t0 < PAINT_MS)
    await new Promise((r) => setTimeout(r))
  }
}
