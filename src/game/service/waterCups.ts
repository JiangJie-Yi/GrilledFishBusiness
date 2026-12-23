/**
 * (item 1717, the owner's 「要給客人裝水及喝水的地方」, and Origin's brief) A seated customer now and then gets up, fills a cup with cold or
 * warm water at the dispenser and drinks it back at their seat, or stands and drinks it there. (Item 1792, the owner's 「杯子要像台灣小吃那樣，
 * 從牆壁上取」) The cups are paper ones now, pulled from the tube on the wall beside it (game/service/paperCups); the shop's stainless tumblers
 * (the set of sixteen that went round its stand, its tub and the sink) stay on the stand as the shop's own, not the customers'. What's left
 * here is the customer's: which tap, and where they drink it.
 */

/** what they fill it with: cold the most, warm otherwise (`u` a random 0..1) */
// (item 1877: or hot, a cup of the player's standing under both of theirs)
export type WaterTap = 'cold' | 'warm' | 'hot'
export const COLD_SHARE = 0.65
export const tapFor = (u: number): WaterTap => (u < COLD_SHARE ? 'cold' : 'warm')
/** where they drink it: back at their seat, unless their place is full up (`room`: there's room by their plates) or they're nearly done
 * (`leaving`), in which case standing there (`u` a random 0..1) */
export const SEAT_SHARE = 0.55
export type DrinkWhere = 'seat' | 'stand'
export const drinkWhere = (u: number, room: boolean, leaving: boolean): DrinkWhere => (room && !leaving && u < SEAT_SHARE ? 'seat' : 'stand')

/** a cup at a seat drunk in so many sips, now and then as they sit (as a drink's), and then it stands empty */
export const WATER_SIPS = 3
/** what's left after one: the last one empties it (thirds don't take away to nothing: a hair left, and an empty cup was raised once more) */
export const sipWater = (left: number) => (left - 1 / WATER_SIPS < 1e-6 ? 0 : left - 1 / WATER_SIPS)
/** how full a cup at a seat looks (0..1): what's `left` in it, the sip under way (`sip`: how far through it, 0..1; -1 none) gone as it goes
 * down, so it's lower by it once it's back on the bar */
export const waterLeft = (left: number, sip: number) => Math.max(0, left - Math.min(1, Math.max(0, (sip - 0.35) / 0.3)) / WATER_SIPS)
