/**
 * (item 1889, the owner's 「在洗碗時應該會有泡泡，該有的流程動畫要做到」) The suds in the sink's basin: none till something's rubbed in it with the
 * washing-up liquid, more and more of them the longer it goes on (all over the water in SUDS_S), thinned by the running tap once nobody's
 * rubbing, dying away by themselves in SUDS_REST, down the drain with the water as it's let out. A bubble or two gets loose as it's rubbed, drifts up
 * and bursts. 0 none .. 1 all over.
 */
/** seconds of soapy rubbing to cover the water; how long the tap's stream takes to rinse them off again; how long they last left alone; and as
 * the basin empties */
export const SUDS_S = 2.2
export const SUDS_TAP = 16
export const SUDS_REST = 26
export const SUDS_DRAIN = 2.5
/** the suds `dt` seconds on: `rub`, how hard it's being rubbed with the liquid (0 none .. 1); `tap`, the water running; `draining`, the water
 * standing in the basin on its way out */
export const sudsStep = (k: number, dt: number, o: { rub: number; tap: boolean; draining: boolean }) =>
  Math.min(1, Math.max(0, k + dt * (o.rub > 0 ? o.rub / SUDS_S : o.draining ? -1 / SUDS_DRAIN : o.tap ? -1 / SUDS_TAP : -1 / SUDS_REST)))
/** how big the `i`th of `n` dollops of suds is just now (0 not there yet): they come one after another as there's more of it, each swelling up */
export const dollopAt = (k: number, i: number, n: number) => {
  const s = Math.min(1, Math.max(0, (k - 0.7 * (i / Math.max(1, n - 1))) / 0.3))
  return s * s * (3 - 2 * s)
}

/** the bubbles loose in the air at once at the most, how long each is up, how high it goes (the sink model's metres), and how often one gets loose
 * while it's rubbed hard */
export const BUBBLES = { most: 5, life: 2.6, up: 0.34, every: 0.55 } as const
/** a bubble `t` seconds into its time up: how far up it is (0..1), how big (1 its size; swollen a hair as it bursts, then none: gone) */
export function bubbleAt(t: number): { up: number; size: number } {
  const u = t / BUBBLES.life
  if (u < 0 || u >= 1) return { up: 0, size: 0 }
  return { up: 1 - (1 - u) * (1 - u), size: u < 0.12 ? u / 0.12 : u > 0.95 ? 1 + (u - 0.95) * 8 : 1 }
}
