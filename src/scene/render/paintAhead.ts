import type * as THREE from 'three'

/**
 * (item 1833) Pictures the page paints for itself only as something first wants them (a dish's glaze), painted while the shop loads instead: the
 * first little plate set down in a busy shop stopped the picture 42 ms here while its glaze was painted, a tenth of a second and more on a weak
 * laptop. Prewarm paints them as it waits for the shader programs, which the graphics driver makes on other threads: the page has nothing else to
 * do then. PAINT_MS of them at a go, so the loading veil's count and fish go on (one at a go, seventy of them were a frame apart each: 3.6 s for
 * 0.15 s of painting).
 * Those the shop wants as it's first made (its rack's plates) are painted before that, while the last of its files are on their way
 * (scene/render/FilesIn): a third of a second of making it, here.
 */
const PAINT_MS = 12
type Paint = () => THREE.Texture | null
const first: Paint[] = [], list: Paint[] = []
/** pictures to paint while the shop loads: each of `paint` makes one, and keeps it for whoever asks for it after */
export const paintAhead = (...paint: Paint[]) => { list.push(...paint) }
/** the same, for those wanted as soon as the shop's made */
export const paintFirst = (...paint: Paint[]) => { first.push(...paint) }
/** paints `jobs`, each handed to `then` as it's done; one that throws is left for whoever wants it */
async function paintAll(jobs: Paint[], then: (t: THREE.Texture) => void, stop: () => boolean = () => false) {
  while (jobs.length && !stop()) {
    const t0 = performance.now()
    do {
      const paint = jobs.shift()!
      try { const t = paint(); if (t) then(t) } catch (e) { console.error('[paintAhead]', e) }
    } while (jobs.length && performance.now() - t0 < PAINT_MS)
    await new Promise((r) => setTimeout(r))
  }
}
/** paints those wanted first, till `stop`: there's no card to send them to yet, so paintNow hands them on */
const early: THREE.Texture[] = []
export const paintMeanwhile = (stop: () => boolean) => paintAll(first, (t) => { early.push(t) }, stop)
/** paints all there is left to, each handed to `then` as it's done (to go up to the card), those painted before with them */
export function paintNow(then: (t: THREE.Texture) => void = () => {}) {
  list.unshift(...early.splice(0).map((t) => () => t), ...first.splice(0))
  return paintAll(list, then)
}
