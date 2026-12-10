// How the fish on the loading screen is taking it (item 1453, the owner's 「跑到中間時候魚會流汗，覺得很熱」): raw and calm as the page
// opens; from the middle of the bar hot, red in the face, puffing and running with sweat; near its end cooked through, its eye an X
// (item 1230). Each gives way to the next at once (item 1289: no fading one into the other), as ui/art/GrillingFish draws it.

/**
 * from how far along (0..1) it's hot, and from where it's cooked. Hot from 46%, not 50: the page is held up some seconds while the shop's
 * models are read, from 47 to 51% on, and only what's on the screen by then goes on moving through it (as data/loadingLines has its line
 * from 46%).
 */
export const HOT_FROM = 0.46
export const COOKED_FROM = 0.85

export type FishMood = 'raw' | 'hot' | 'cooked'

/** how it is with the loading this far along (0..1); raw before anything's counted */
export function fishMood(done: number): FishMood {
  if (!Number.isFinite(done) || done < HOT_FROM) return 'raw'
  return done < COOKED_FROM ? 'hot' : 'cooked'
}
