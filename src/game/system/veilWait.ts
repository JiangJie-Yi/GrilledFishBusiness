/**
 * When the loading veil may lift (item 1833, the owner's 「希望在各個平台的 PC 或筆電上都可以跑得很流暢」). It was looked at every quarter of a second and
 * lifted once everything had been in for three looks, and the room's merge was made only then, before the veil could begin to fade: 0.9 s after
 * the shop was ready, on every machine and at every opening. The wait was there for the gap between one of the shop's stages and the next, when
 * nothing's loading for a moment; the warming-up (scene/render/Prewarm) has held the veil over those gaps since, till every stage is in and its
 * programs made. So: looked at every VEIL_LOOK_MS; the first look that finds everything in has the merge made, under the veil still; the next one
 * lifts it.
 */
export const VEIL_LOOK_MS = 100
/** how long everything must have been in: with a 3D shop, and for a page without one (its files alone: a gap there may be longer) */
const HELD_SHOP_MS = 200, HELD_PAGE_MS = 600
/** a page without a 3D shop that never asked for a file: this long */
const IDLE_MS = 3000

/**
 * Whether the veil's up as the page's overlays are made: at the first load, till it's lifted (`lifted`: once for the page, item 1738), and again
 * over a 3D shop to come that isn't there (`shop`, `there`): the window made as small as a phone's takes the 3D down, and big again it's all made
 * anew, nothing of it drawn till it's ready
 */
export const veilUp = (lifted: boolean, shop: boolean, there: boolean) => !lifted || (shop && !there)

export interface VeilWait { held: number; idle: number }
/** `total` files asked for so far; `allIn`: nothing loading, every stage in, the shop drawn; `waiting`: what's still held; `shop`: a 3D shop is coming */
export interface VeilNow { total: number; allIn: boolean; waiting: number; shop: boolean }

/** one look: 'wait' (something still to come), 'ready' (all in: make what's to be made under it), 'lift' */
export function veilLook(w: VeilWait, now: VeilNow): 'wait' | 'ready' | 'lift' {
  w.held = now.total > 0 && now.allIn ? w.held + VEIL_LOOK_MS : 0
  w.idle = now.total === 0 && now.waiting === 0 && !now.shop ? w.idle + VEIL_LOOK_MS : 0
  if (w.held >= (now.shop ? HELD_SHOP_MS : HELD_PAGE_MS) || w.idle >= IDLE_MS) return 'lift'
  return w.held > 0 ? 'ready' : 'wait'
}

/** errors nothing caught, one after another for so long, never this long between two */
const FAILS_MS = 5000, GAP_MS = 1000
/**
 * (item 1845) Whether the shop's never going to be drawn: asked at each error nothing caught while the veil's up. What throws as the shop's made is
 * caught (ui/screens/Crash); what throws in a frame isn't, and it throws again in the next, and the next: nothing's drawn, and the veil stayed for
 * good. A moment of them (a part not ready yet) isn't it, nor one now and then.
 */
export function framesFail(run: { from: number; last: number }, now: number): boolean {
  if (now - run.last > GAP_MS) run.from = now
  run.last = now
  return now - run.from >= FAILS_MS
}
