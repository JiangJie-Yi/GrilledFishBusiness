// (item 2025) What's kept of the hearth from one visit to the next, with the rest of the game (system/savePoint): how its bed was left when he last saw to it, how long there's been a fire on it
// since and how much was cooked over that, the day he last saw to it, and when he last let the last handful of salt fall. How worn it is by now is worked out from those (./hearthPrep's wearOf).
import { firstBed, freshBed, wearOf, wornBed, type Bed } from './hearthPrep'

/** where it's kept (never renamed: an old game's would be lost) */
export const HEARTH_KEY = 'jgs-hearth-1'
/** `left`: the bed as he left it; `lit`: the game's minutes a fire's been burning on it since; `cooked`: pieces taken off that fire; `done`, `salted`: the days of the last time he saw to it and
 * of the last handful (0: not yet); `poured`: bags already tipped in it on `pouredOn` (called away in the middle of it, he doesn't pour them again) */
export type HearthKept = { left: Bed; lit: number; cooked: number; done: number; salted: number; poured: number; pouredOn: number }
/** a new shop's: a fire tried on it the night before */
export const newHearth = (): HearthKept => ({ left: firstBed(), lit: 0, cooked: 0, done: 0, salted: 0, poured: 0, pouredOn: 0 })
/** a game kept from before there was anything of it: a whole night over it since anybody saw to it */
export const oldHearth = (): HearthKept => ({ ...newHearth(), left: wornBed(freshBed(), 1) })
/** as it stands by now */
export const bedBy = (h: Readonly<HearthKept>): Bed => wornBed(h.left, wearOf(h.lit, h.cooked))

export const hearthText = (h: Readonly<HearthKept>) => JSON.stringify(h)
const num = (v: unknown, or: number, most = Infinity) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(most, Math.max(0, v)) : or)
/** read back: whatever of it can't be read as it is on a new one, nothing thrown; none kept, or not this at all: null */
export function readHearth(text: string | null): HearthKept | null {
  if (!text) return null
  let was: Partial<Record<keyof HearthKept, unknown>>
  try { was = JSON.parse(text) as typeof was } catch { return null }
  if (!was || typeof was !== 'object' || Array.isArray(was)) return null
  const left = freshBed(), had = (was.left && typeof was.left === 'object' ? was.left : {}) as Partial<Record<keyof Bed, unknown>>
  for (const k of Object.keys(left) as (keyof Bed)[]) left[k] = num(had[k], left[k], 1)
  return { left, lit: num(was.lit, 0), cooked: num(was.cooked, 0), done: num(was.done, 0), salted: num(was.salted, 0), poured: num(was.poured, 0), pouredOn: num(was.pouredOn, 0) }
}
