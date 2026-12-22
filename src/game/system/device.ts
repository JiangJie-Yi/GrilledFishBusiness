// How the shop is drawn on this device (the owner's): on the web in 3D, its full models only; on a phone, known by its size or by what the
// browser says it is, flat in 2D. A tablet is a web page like any other: 3D. Pure: the app gives it the window's size and the browser's word.

/** a phone's size (css px): narrower than this held upright, or lower than this turned on its side */
export const PHONE_WIDTH = 600
export const PHONE_HEIGHT = 500

/** what a phone's browser calls itself: an iPhone or iPod, an Android phone (an Android tablet leaves out "Mobile"), Windows Phone, Opera Mini */
export const PHONE_UA = /iPhone|iPod|Windows Phone|IEMobile|Opera Mini|Android.*Mobile/i
/**
 * Whether the browser says it's on a phone: its own word where it gives one (`hint`: Chromium's userAgentData.mobile), else what it calls
 * itself (PHONE_UA); an iPad calls itself a Mac.
 */
export function phoneDevice(ua: string, hint?: boolean): boolean {
  if (typeof hint === 'boolean') return hint
  return PHONE_UA.test(ua)
}

/** drawn flat, in 2D: a phone, by its size or by its word; anything else (a computer, a tablet) in 3D */
export const showsFlat = (s: { width: number; height: number; mobile: boolean }) =>
  s.mobile || s.width < PHONE_WIDTH || s.height < PHONE_HEIGHT

/** what the page shows: the shop in 3D; a phone's card alone, nothing of the shop made; or the card over the shop */
export type ShopView = 'shop' | 'card' | 'covered'
/**
 * What it shows in a window of this size (`flat`: showsFlat), after `was` (none: the page's just opened). (item 1833) A computer's window made
 * as small as a phone's once the shop's been drawn in it: the card's put over the shop, which stands still under it, and taken off as the
 * window grows again. (Taken down, as it was, the shop took some ten seconds to be made anew, with black bottles, fridges, sink and rice
 * bales: the models' compressed pictures are let go of in memory once they're on the graphics card (scene/render/ktx2), and a second 3D view
 * has none of them)
 */
export const shopView = (flat: boolean, was?: ShopView): ShopView => (!flat ? 'shop' : !was || was === 'card' ? 'card' : 'covered')
