// (item 2032, the owner's 「好天氣時，老闆會騎著機車外出採買生鮮食，有機會在市集採買到較划算or特殊的魚種」) The market he rides to: when he goes, what's on its stalls, what he buys. (Not
// game/money/market, which is what the suppliers' vans ask for each good day by day: a stall here asks less than that same day's price, so the trip's always worth it.)
// - It's open from ten till twenty to four, and he goes only with the whole ride dry ahead, the shop shut, himself fit for it, and home a quarter of an hour before opening.
// - Left to himself he goes every other fine day, and the next day too with the day's prices low or the fresh goods short.
// - A trip has three or four stalls: bargains (15 to 40 % under usual; half of them fish at the least, with the shellfish and the greens) and now and then a rare fish
//   (data/specialFish), about three trips in ten, and always on the fourth after three without.
// - What he brings has to go in the crate, and he spends a tenth of the shop's cash at the most. Pure: the days' stalls are always the same for the same day.
import { DISHES } from '@/data/menu'
import { storageOf } from '@/data/storage'
import { yen } from '@/data/osaka'
import { findItem } from '@/data/recipes'
import { inSeason, portionsOf, priceWhole, SPECIAL_FISH, SPECIAL_IDS, type SpecialId } from '@/data/specialFish'
import { costOf } from '@/game/money/economy'
import { dayFactor, FARM_GOODS, SEA_GOODS } from '@/game/money/market'
import { portPrices, SAURY_MONTHS } from '@/game/staff/bossPhone'
import { unit2 } from '@/game/staff/commute'
import { FULL_LAST } from '@/game/kitchen/hearthPrep'
import { OPEN_AT } from '@/game/world/hours'
import { dryAhead, type Weather } from '@/game/world/weather'
import { MOST, STAY, type Crate } from './marketTrip'
import { PACE_NEW } from './usePace'

// ---- when he goes
/** the market's hours (the day's minutes) */
export const MARKET_OPEN = 10 * 60, MARKET_SHUT = 15 * 60 + 40
/** a whole trip, door to door, with nothing in his way (minutes); how long before opening he's to be home */
export const TRIP = MOST.leaving + STAY + MOST.coming + MOST.unloading, HOME_BEFORE = 15
/** left to himself: about when he goes (from this minute, within so many): of a morning, home again before the hearth's to be made ready (item 2025: game/kitchen/hearthPrep's PREP_FROM. It was five
 * past two, in the middle of that); kept by the cat or the shrine, the latest he'd still set off of his own accord, home in time to do the whole of the hearth; and, asked to by the player, the latest he'd go */
export const GOES_AT = 10 * 60 + 5, GOES_WITHIN = 15, OWN_LATEST = FULL_LAST - TRIP, LATEST = OPEN_AT - HOME_BEFORE - TRIP
/** the shop's first day has none (its owner's to teach the player the fire); every so many days, and the next one too when it's worth his while; how tired he may be */
export const FIRST_TRIP = 2, EVERY = 2, TOO_TIRED = 70
export const goesAt = (day: number) => GOES_AT + Math.floor(unit2(day, 2032) * GOES_WITHIN)

/** a sky to ride under: fine or grey, and no rain on the way there or back */
export const rideable = (w: Weather, minute: number, ahead = TRIP) => (w.sky === 'clear' || w.sky === 'cloudy') && dryAhead(w, minute, ahead)
/** a day the sea's catch is cheap: a third of its goods well under usual (three days in ten or so) */
export const CHEAP_AT = 0.94
export function cheapDay(day: number) {
  let n = 0
  for (const id of SEA_GOODS) if (dayFactor(id, day) <= CHEAP_AT) n++
  return n * 3 >= SEA_GOODS.size
}
/** whether he goes today of his own accord, having last gone on `last` (-1 never): `short` the shop's short of fresh goods, `cheap` the prices are low. Never three days
 * running of his own accord for the prices alone (`run`: how many days running he's been) */
export function wantsToGo({ day, last, short, cheap, run = 0 }: { day: number; last: number; short: boolean; cheap: boolean; run?: number }) {
  if (day < FIRST_TRIP || day <= last) return false
  return last < 0 || day - last >= EVERY || short || (cheap && run < 2)
}
/** the fresh goods on the menu (`menu`, what it's cooked from) against how fast each goes (`pace`, portions an hour): how many the night will want and the shop hasn't, how many
 * more would still be used before they went off, and how many kinds of them it's next to out of */
export function freshWants(menu: Iterable<string>, have: Readonly<Record<string, number>>, pace: Readonly<Record<string, number>>, hours = 10) {
  const short: Record<string, number> = {}, spare: Record<string, number> = {}
  let low = 0
  for (const id of new Set(menu)) {
    if (!SEA_GOODS.has(id) && !FARM_GOODS.has(id)) continue
    const goes = (pace[id] ?? PACE_NEW) * hours, n = have[id] ?? 0, where = storageOf(id), want = Math.min(12, Math.max(2, Math.ceil(goes * 1.1)))
    if (want > n) short[id] = want - n
    const more = where === 'frozen' ? Math.min(6, Math.ceil(goes * 1.5)) : where === 'chilled' ? Math.min(2, Math.ceil(goes / 2)) : 1
    spare[id] = Math.max(0, more - Math.max(0, n - want))
    if (n < Math.max(1, goes * 0.4)) low++
  }
  return { short, spare, low }
}
/** short of so many kinds of them, he goes for that alone; the least cash he'd go with */
export const LOW_KINDS = 3, CASH_LEAST = 3000

/** why he can't go now: null, he can */
export type NoTrip = 'open' | 'away' | 'been' | 'rain' | 'early' | 'shut' | 'tired' | 'busy'
export function whyNoTrip(p: { minute: number; weather: Weather; open: boolean; away: boolean; been: boolean; fatigue: number; busy: boolean }): NoTrip | null {
  if (p.away) return 'away'
  if (p.open) return 'open'
  if (p.been) return 'been'
  if (p.minute < MARKET_OPEN) return 'early'
  if (p.minute > LATEST || p.minute + STAY / 2 > MARKET_SHUT) return 'shut'
  if (!rideable(p.weather, p.minute)) return 'rain'
  if (p.fatigue >= TOO_TIRED) return 'tired'
  return p.busy ? 'busy' : null
}

// ---- what's on the stalls
/** one stall: so many portions of a good, at so much each; its usual cost, and how far under that (a share) */
export type Stall = { id: string; n: number; usual: number; price: number; off: number }
/** the rare fish: which, its weight, the portions in it and what's asked for the whole of it */
export type Rare = { id: SpecialId; kg: number; n: number; price: number }
export type Offer = { day: number; stalls: readonly Stall[]; special: Rare | null }

/** how far under usual a stall asks: never less than this, nor more; how far under the day's own price, the least and the most */
export const OFF = [0.15, 0.4] as const, UNDER_DAY = [0.15, 0.35] as const
/** portions on a stall, the fewest and the most */
export const ON_STALL = [4, 8] as const
/** how often there's a rare fish; after so many trips without one there always is (never having had any, there's one the first time he goes: what the ice box and its three uses are for, shown at once) */
export const RARE = 0.3, RARE_SURE = 3, FIRST_SURE = 0
/** with all eight in his book the fish lady keeps him one: never more than so many trips without */
export const KEPT_SURE = 2
const SHELLS: ReadonlySet<string> = new Set(['ShrimpSkewer', 'Scallop', 'Squid'])
const MEATS: ReadonlySet<string> = new Set(['Yakitori', 'PorkBelly'])
/** what the market has, by kind: the fish, the shellfish, what's grown (its butcher's shut by then) */
export const FISH_STALLS: readonly string[] = [...SEA_GOODS].filter((id) => !SHELLS.has(id))
export const SHELL_STALLS: readonly string[] = [...SHELLS]
export const GREEN_STALLS: readonly string[] = [...FARM_GOODS].filter((id) => !MEATS.has(id))
/** the phone's port prices (game/staff/bossPhone), by the stock's own names: what it marks cheap is likelier on a stall */
const PHONE_FISH: Readonly<Record<string, string>> = { ayu: 'ExtraFish', aji: 'Aji', saba: 'Mackerel', sanma: 'Saury', ika: 'Squid', ebi: 'ShrimpSkewer' }

/** one of a list by how likely each is, by a number from 0 to 1 */
function drawn<T>(list: readonly T[], odds: (t: T) => number, r: number): T {
  let left = r * list.reduce((n, t) => n + odds(t), 0)
  for (const t of list) { left -= odds(t); if (left < 0) return t }
  return list[list.length - 1]
}
const goodOf = (id: string) => findItem(DISHES[0], id)

/** the stalls of a day (`month` 1..12), and the rare fish if there's one: `misses` how many trips running have had none, `known` those he's brought home before (one he
 * hasn't is likelier) */
export function offerOf(day: number, month: number, misses: number, known: readonly string[] = []): Offer {
  const special = rareOf(day, month, misses, known)
  const many = special ? 3 : 3 + Math.floor(unit2(day, 61) * 2)
  // (half of them fish at the least; the third the shellfish or what's grown, the fourth the other)
  const shellFirst = unit2(day, 62) < 0.45
  const kinds = [FISH_STALLS, FISH_STALLS, shellFirst ? SHELL_STALLS : GREEN_STALLS, shellFirst ? GREEN_STALLS : SHELL_STALLS].slice(0, many)
  const marked = new Map(portPrices(day, month).map((p) => [PHONE_FISH[p.fish], p.tag === 'cheap' ? 2 : 1 - p.change / 40]))
  const got: string[] = []
  const stalls = kinds.map((list, i): Stall => {
    // (the lower a good's own price that day, the likelier it's what the stalls are full of; the saury only in its months, as at the port)
    const here = list.filter((id) => !got.includes(id) && (id !== 'Saury' || SAURY_MONTHS.includes(month)))
    const id = drawn(here, (x) => (marked.get(x) ?? 1) * Math.max(0.15, 1.5 - dayFactor(x, day)) ** 2, unit2(day, 70 + i))
    got.push(id)
    const usual = costOf(goodOf(id)!)
    const under = UNDER_DAY[0] + unit2(day, 80 + i) * (UNDER_DAY[1] - UNDER_DAY[0])
    const share = Math.max(1 - OFF[1], Math.min(1 - OFF[0], dayFactor(id, day) * (1 - under)))
    // (to the yen, as the market prices it)
    const price = yen(Math.max(1, Math.round((usual * share) / yen(100) * 100)))
    return { id, n: ON_STALL[0] + Math.floor(unit2(day, 90 + i) * (ON_STALL[1] - ON_STALL[0] + 1)), usual, price, off: 1 - price / usual }
  })
  return { day, stalls, special }
}
/** the day's rare fish, or none */
export function rareOf(day: number, month: number, misses: number, known: readonly string[] = []): Rare | null {
  const sure = !known.length ? FIRST_SURE : known.length >= SPECIAL_IDS.length ? KEPT_SURE : RARE_SURE
  if (misses < sure && unit2(day, 41) >= RARE) return null
  const id = drawn(inSeason(month), (x) => SPECIAL_FISH[x].odds * (known.includes(x) ? 1 : 2.2), unit2(day, 42))
  const { kg: [light, heavy] } = SPECIAL_FISH[id]
  // (most of them middling or under, a big one seldom)
  const kg = Math.round((light + (heavy - light) * unit2(day, 43) ** 1.5) * 100) / 100
  return { id, kg, n: portionsOf(id, kg), price: priceWhole(id, kg) }
}

// ---- what he buys
/** the crate holds so many portions, a rare fish taking up so much of it; he spends this share of the shop's cash at the most; so long at the market before he makes up his
 * own mind; the petrol there and back */
export const ROOM = 20, RARE_ROOM = 4, SPEND = 0.1, ANSWER = 20, PETROL = yen(80)
export type Picks = { goods: Readonly<Record<string, number>>; special: boolean }
export const NO_PICKS: Picks = { goods: {}, special: false }
export const spendMost = (cash: number) => Math.max(0, Math.floor(cash * SPEND))
/** what's picked comes to; what it saves on the usual cost; and the room it takes in the crate */
export const picksCost = (o: Offer, p: Picks) => Math.round(o.stalls.reduce((n, s) => n + s.price * (p.goods[s.id] ?? 0), 0) + (p.special && o.special ? o.special.price : 0))
export const picksSave = (o: Offer, p: Picks) => Math.round(o.stalls.reduce((n, s) => n + (s.usual - s.price) * (p.goods[s.id] ?? 0), 0))
export const picksRoom = (o: Offer, p: Picks) => o.stalls.reduce((n, s) => n + (p.goods[s.id] ?? 0), 0) + (p.special && o.special ? RARE_ROOM : 0)
const fits = (o: Offer, p: Picks, cash: number) => picksRoom(o, p) <= ROOM && picksCost(o, p) <= spendMost(cash)
/** so many of a stall's picked instead (0 none of it): as many as the stall has, the crate holds and the money allows; the same picks if that changes nothing */
export function withGood(o: Offer, p: Picks, id: string, n: number, cash: number): Picks {
  const s = o.stalls.find((x) => x.id === id), had = p.goods[id] ?? 0
  if (!s) return p
  for (let k = Math.max(0, Math.min(s.n, Math.round(n))); k > had; k--) {
    const next = { ...p, goods: { ...p.goods, [id]: k } }
    if (fits(o, next, cash)) return next
  }
  const k = Math.max(0, Math.min(had, Math.round(n)))
  return k === had ? p : { ...p, goods: Object.fromEntries(Object.entries({ ...p.goods, [id]: k }).filter(([, q]) => q > 0)) }
}
/** the rare fish picked, or left; the last of what's picked put back on its stall to make room for it in the crate */
export function withRare(o: Offer, p: Picks, on: boolean, cash: number): Picks {
  if (!o.special || on === p.special) return p
  if (!on) return { ...p, special: false }
  let next: Picks = { ...p, special: true }
  for (const s of [...o.stalls].reverse()) {
    const over = picksRoom(o, next) - ROOM
    if (over > 0 && next.goods[s.id]) next = withGood(o, next, s.id, next.goods[s.id] - over, cash)
  }
  return fits(o, next, cash) ? next : p
}
/** all of it that can be had: the rare fish first, then the stalls one after another */
export const allOf = (o: Offer, cash: number): Picks => o.stalls.reduce((p, s) => withGood(o, p, s.id, s.n, cash), withRare(o, NO_PICKS, true, cash))
/** what he'd buy himself: what the shop's short of first (`short`: portions wanted of each), the most off first; then the rare fish, if there's the money; then a few more of
 * what's well under usual, up to `spare` of each (what the shop would use before it went off) */
export function hisPicks(o: Offer, cash: number, short: Readonly<Record<string, number>>, spare: Readonly<Record<string, number>> = {}): Picks {
  const best = [...o.stalls].sort((a, b) => b.off - a.off || a.id.localeCompare(b.id))
  let p = NO_PICKS
  // (room kept for the rare one as he goes along, if he can afford it)
  const keeps = o.special && o.special.price <= spendMost(cash) ? { room: RARE_ROOM, cost: o.special.price } : { room: 0, cost: 0 }
  const add = (s: Stall, n: number) => {
    for (let k = Math.min(s.n, n); k > (p.goods[s.id] ?? 0); k--) {
      const next = { ...p, goods: { ...p.goods, [s.id]: k } }
      if (picksRoom(o, next) + keeps.room <= ROOM && picksCost(o, next) + keeps.cost <= spendMost(cash)) { p = next; return }
    }
  }
  for (const s of best) add(s, Math.ceil(short[s.id] ?? 0))
  for (const s of best) if (s.off >= 0.2) add(s, Math.ceil((short[s.id] ?? 0) + (spare[s.id] ?? 0)))
  return keeps.room ? { ...p, special: true } : p
}
/** what he comes home with */
export const crateOf = (o: Offer, p: Picks): Crate => ({
  goods: { ...p.goods }, special: p.special && o.special ? { id: o.special.id, kg: o.special.kg } : null, paid: picksCost(o, p),
})
/** trips running without a rare fish on the stalls, after one more */
export const missesAfter = (misses: number, o: Offer) => (o.special ? 0 : misses + 1)
/** the stock with what he's bringing counted as good as in, so the vans aren't sent for the same again */
export const withPicks = (stock: Readonly<Record<string, number>>, goods: Readonly<Record<string, number>>): Record<string, number> => {
  const out = { ...stock }
  for (const [k, n] of Object.entries(goods)) out[k] = (out[k] ?? 0) + n
  return out
}
