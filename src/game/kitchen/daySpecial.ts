// (item 2032, the owner's 「拿來當高級料理賣(當日限定)」) The day's special: the rare fish off the market chalked up on the wall before opening, so many portions of it and no more. It's a
// dish beside the menu's own, not one of its forty; those who sit at the bar with a deep purse and a liking for it have one each, whatever else they have after it; sold out,
// its strip's struck through; at closing it comes down, and what's left is the crew's. Pure.
import type { GuestKind } from '@/data/guests'
import { yen } from '@/data/osaka'
import type { Entry } from '@/data/recipes'
import { isSpecial, portionsOf, SPECIAL_FISH, type SpecialId } from '@/data/specialFish'
import type { Catch } from '@/game/stock/marketTrip'
import { unit2 } from '@/game/staff/commute'

/** `n` portions put up, `left` of them to be had still */
export type DaySpecial = { id: SpecialId; kg: number; day: number; n: number; left: number; price: number }
/** put up on the wall: before opening only, a fish that's one of the eight */
export function putUp(fish: Catch | null, day: number, open: boolean): DaySpecial | null {
  if (open || !fish || !isSpecial(fish.id)) return null
  const n = portionsOf(fish.id, fish.kg)
  return { id: fish.id, kg: fish.kg, day, n, left: n, price: SPECIAL_FISH[fish.id].price }
}
/** one ordered; one ordered and not to be had after all (left the fire burnt, its customer gone) put back */
export const sold = (s: DaySpecial, by = 1): DaySpecial => (s.left <= 0 ? s : { ...s, left: Math.max(0, s.left - by) })
export const counted = (s: DaySpecial, left: number): DaySpecial => { const k = Math.max(0, Math.min(s.n, Math.round(left))); return k === s.left ? s : { ...s, left: k } }
export const soldOut = (s: DaySpecial) => s.left <= 0
/** at closing: it's down, and so many portions of it the crew's */
export const takenDown = (s: DaySpecial | null): { special: null; crew: number } => ({ special: null, crew: s ? s.left : 0 })

/** it as something on the menu: a dish beside the menu's own (its key says so), its one part the fish as it's seasoned */
export const SPECIAL_KEY = 'special:'
export const isSpecialEntry = (e: { key: string }) => e.key.startsWith(SPECIAL_KEY)
/** a special by its key, whatever day's it was: its dish's names, for the day's sheet and the log */
export const specialNames = (key: string) => { const id = key.slice(SPECIAL_KEY.length); return isSpecialEntry({ key }) && isSpecial(id) ? SPECIAL_FISH[id].dish : null }
export function specialEntry(s: DaySpecial, shop: string): Entry {
  const f = SPECIAL_FISH[s.id]
  return { key: SPECIAL_KEY + s.id, shop, name: f.dish.zh, ja: f.dish.ja, price: s.price, parts: [{ id: s.id, dabs: [...f.dabs], name: f.name.zh, ja: f.name.ja }] }
}

/**
 * who'd have one at WOULD_AT, today's only and gone tomorrow: of a hundred of each kind sat at the bar, so many (none of the children, nor the pupils on their pocket money, nor the monk);
 * the dearer the fewer. So that on a night of 28 at the bar four out of five of its portions go, and six specials in ten are sold out before closing (played over 180 nights of each: up on
 * the wall, a fish makes about NT$1,150 more of the night than without it; with a third of these, five portions sold two and he'd have lost by it)
 */
export const WOULD: Partial<Record<GuestKind, number>> = {
  foreignTourist: 0.66, cabinCrew: 0.62, offShiftChef: 0.6, wrestler: 0.5, salaryman: 0.44, uncle: 0.44, yukataLady: 0.44, grandpa: 0.36, officeLady: 0.34, ama: 0.31, grandma: 0.31,
  marketWorker: 0.26, housewife: 0.26, civilServant: 0.2, fireCorps: 0.2,
}
export const WOULD_AT = yen(4000)
/** out for a treat tonight anyway (item 2024's purse, where a customer has one): twice as likely */
export const TREAT_TIMES = 2
/** how it draws a customer's pick against everything else on the menu (their other dishes are a few each: data/appeal): past them all, or not at all */
export const SPECIAL_PULL = 400
/**
 * What the day's special at `price` is to customer `guest` of a kind: SPECIAL_PULL if they'd have it, 0 if not; always the same for the one customer that day. `had`: they've ordered
 * one already (one each); `occasion`: out for a treat (item 2024's, once it's in the shop)
 */
export function specialPull(guest: number, kind: GuestKind, day: number, had: boolean, price: number, occasion = false): number {
  if (had || !(price > 0)) return 0
  const would = Math.min(0.85, (WOULD[kind] ?? 0) * Math.sqrt(WOULD_AT / price) * (occasion ? TREAT_TIMES : 1))
  return unit2(guest * 31 + day, 2032) < would ? SPECIAL_PULL : 0
}

/** as it was kept: another day's is down already */
export function readSpecial(x: unknown, today: number): DaySpecial | null {
  const s = x as Partial<DaySpecial> | null | undefined
  if (!s || typeof s.id !== 'string' || !isSpecial(s.id) || s.day !== today) return null
  const num = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0
  if (!num(s.kg) || !num(s.n) || !num(s.left) || !num(s.price)) return null
  return { id: s.id, kg: s.kg, day: s.day, n: s.n, left: Math.min(s.left, s.n), price: s.price }
}
