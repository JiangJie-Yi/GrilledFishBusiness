// (item 2032, the owner's 「特殊魚貨可拿來料理自己吃(提升最大精神值)、烤給員工犒賞(提升親密值)、拿來當高級料理賣(當日限定)」) The rare fish in its box of ice, from its being put down by the
// cook table to its being eaten: what the player's said is to be done with it, and when that's done. Pure.
// - Three uses: `self`, the owner grills it and sits down to it himself; `treat`, he grills it for whoever's in; `special`, it goes up on the wall as the day's special.
// - He eats, or feeds them, there and then with the time for it before opening; short of that, once the night's last customer has gone. A special's put up only before opening.
// - One of them said, the other two can't be: it's pressed again to take it back and say otherwise, till it's begun (item 2032's review: his own supper chosen, the same fish went up for
//   sale as he was on his way to its box). Never said: the crew have it after closing (`crew`), as they have what's left of a special. Nothing's kept till tomorrow.
import { isSpecial, portionsOf } from '@/data/specialFish'
import type { Catch } from './marketTrip'

export type Use = 'self' | 'treat' | 'special'
/** `none` nothing in it; `boxed` in the ice, whatever's been said of it (`use`); `eating` out of it: over the fire, or being eaten */
export type IceBox = { fish: Catch | null; day: number; use: Use | null; eating: Use | 'crew' | null }
export const emptyBox = (): IceBox => ({ fish: null, day: -1, use: null, eating: null })
/** put down in the shop, in its ice */
export const boxed = (fish: Catch, day: number): IceBox => ({ fish, day, use: null, eating: null })

/** the time he wants for it before opening (minutes): himself, or the crew round him (off the ice, the coals lit and caught, over the fire, round to the bar with it, had, and back: measured) */
export const NEEDS: Readonly<Record<'self' | 'treat', number>> = { self: 130, treat: 140 }
/** the shop as it bears on what may be done: `open` its customers in (or being seen out), `minute` the clock's, `opensAt` when it opens, `crew` how many of the staff are in,
 * `treated` they've been treated today already; `hearthBy` (item 2025) the hearth not made ready yet today, the latest he can begin on it and do the whole of it (nought: he's at it) */
export type ShopThen = { open: boolean; minute: number; opensAt: number; crew: number; treated: boolean; hearthBy?: number }
export type NoUse = 'gone' | 'open' | 'treated' | 'chosen'
/** why it can't be used so (null: it can) */
export function whyNot(box: IceBox, use: Use, shop: ShopThen): NoUse | null {
  if (!box.fish || box.eating) return 'gone'
  if (box.use && box.use !== use) return 'chosen'
  if (use === 'special') return shop.open ? 'open' : null
  return use === 'treat' && shop.treated ? 'treated' : null
}
/** when he'd do it: now, or after closing (himself or the crew; a special's up at once) */
export function whenOf(use: Use, shop: ShopThen): 'now' | 'after' {
  if (use === 'special') return 'now'
  // (item 2025: nor so long over it that the hearth's not made ready: asked for as he came in from the market, he was at it past three, and the bed wasn't touched that day)
  if (shop.open || shop.minute + NEEDS[use] > Math.min(shop.opensAt, shop.hearthBy ?? shop.opensAt)) return 'after'
  // (nobody in yet to be treated: once they've worked the night)
  return use === 'treat' && shop.crew < 1 ? 'after' : 'now'
}
/** said: the same box if it can't be */
export const chosen = (box: IceBox, use: Use, shop: ShopThen): IceBox => (whyNot(box, use, shop) || box.use === use ? box : { ...box, use })
/** what was said of it taken back, nothing begun yet */
export const unsaid = (box: IceBox): IceBox => (box.eating || !box.use ? box : { ...box, use: null })
/** what's to be done with it as the last customer's gone: as was said; never said, the crew's. (A special's own: what's left of it) */
export function afterClosing(box: IceBox): Use | 'crew' | null {
  if (!box.fish || box.eating) return null
  return box.use === 'self' || box.use === 'treat' ? box.use : box.use === null ? 'crew' : null
}
/** he's on his way to take it out and grill it: it's not to be had for anything else; called away before he'd come to it, it is again */
export const takenOut = (box: IceBox, by: Use | 'crew'): IceBox => (box.fish && !box.eating ? { ...box, eating: by } : box)
export const putBack = (box: IceBox): IceBox => (box.eating ? { ...box, eating: null } : box)
/** its day turns over at first light (its minutes): brought home of a morning it's that day's, and still the same day's once the shop's shut in the small hours, and as they're having it */
const FIRST_LIGHT = 6 * 60
export const fishDay = (day: number, minute: number) => (minute < FIRST_LIGHT ? day - 1 : day)
/** the clock against that day's opening: the small hours after closing past midnight still */
export const fishMinute = (minute: number) => (minute < FIRST_LIGHT ? minute + 1440 : minute)
/** the ice melted and the box put away: nothing of it kept for tomorrow */
export const putAway = (): IceBox => emptyBox()

/** what's kept of it with one off the ice already and not eaten yet (`out`): back in its ice, whatever's in the way of it (the page's 3D lost and come back to, the page shut) */
export const asKept = (box: IceBox, out: Catch | null, day: number): IceBox => (box.fish || !out ? box : boxed(out, day))
/** as it was kept: another day's is gone; one he was in the middle of, back in its ice with nothing said of it (nobody's on his way to it any more) */
export function readBox(x: unknown, today: number): IceBox {
  const b = x as Partial<IceBox> | null | undefined, f = b?.fish
  if (!f || typeof f.id !== 'string' || !isSpecial(f.id) || typeof f.kg !== 'number' || !Number.isFinite(f.kg) || typeof b?.day !== 'number' || b.day !== today) return emptyBox()
  return { fish: { id: f.id, kg: f.kg }, day: b.day, use: !b.eating && (b.use === 'self' || b.use === 'treat' || b.use === 'special') ? b.use : null, eating: null }
}
/** the portions in what's in it */
export const portionsIn = (box: IceBox) => (box.fish && isSpecial(box.fish.id) ? portionsOf(box.fish.id, box.fish.kg) : 0)
