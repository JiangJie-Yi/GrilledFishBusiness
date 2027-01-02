// The stock keeper's (倉儲) round on the floor (the owner's: they order in and restock, the bar's tissues and the toilets' paper too, and
// walk to do it): what they see to next, and which drinks they order a case of.
import type { BinKind } from '@/game/service/bins'
import { CASE_SIZE } from './drinkStock'

/** a toilet's roll is changed once it's down to this much of a roll (of 1) */
export const ROLL_LOW = 0.25
/** a place's box of tissues is changed once it's down to this many sheets */
export const BOX_LOW = 30
/** a fridge is gone to once this many of its places could be filled from the back */
export const FRIDGE_SHORT = 3

export type StockChore = { kind: 'roll'; who: 'm' | 'f' } | { kind: 'drinks'; unit: number } | { kind: 'tissue'; seat: number }
  | { kind: 'bin'; which: BinKind } | { kind: 'jug' } | { kind: 'cups' } | { kind: 'cupBin' } | { kind: 'rice' } | { kind: 'sack' } | null

/**
 * What the stock keeper sees to next: a toilet's roll running out first (a customer finding it bare minds that most), while nobody's using
 * that toilet; then a fridge short of three or more that the back can fill (of those, the one with the most drinks gone from its shelves,
 * then the shortest: item 541); then a washroom's paper towels or hand soap low (the same trip as a roll's: in, topped up from the
 * spares); then a place's tissues running low (the emptiest first), while nobody sits there and there's a spare box; else nothing.
 * `fridgeShort`: how many of each fridge's drinks the back could fill. A bin by the sink full enough to empty (game/bins' binToEmpty,
 * `bin`) comes after a roll and before the drinks (item 208: its bag tied up and carried out, a new one put in). (Item 1777) The water
 * dispenser's bottle run dry with a spare in stock (`jug`) comes after a roll and before the bins: its tank has only a few cups left.
 * (Item 1814) Before all of them, the drinks asked for at the panel (`asked`).
 * (Item 1792) Then the paper cups' tube by it with room for a sleeve, a sleeve in stock (`cups`: a few cups left in it), and the used cups'
 * bin beside it full (`cupBin`: a customer finding it full takes their cup back to their place), before the bins by the sink.
 * (Item 1952) The rice bin down to a pot's worth with a sack by it (`rice`): cut open and poured in, before the next pot's wanted: after a
 * roll and what a customer at the dispenser is waiting on, before the bins. (Item 2021) A sack that's come, in the stock room still (`sack`):
 * carried over to the bin, straight after that with none left by it (`now`), else last of all (`later`).
 */
export function stockerChore({ rolls, wcBusy, fridgeShort, fridgeGaps, boxes, seatTaken, spares, rollSpares = Infinity, wcLow, bin = null, jug = false,
  cups = false, cupBin = false, rice = false, sack = null, asked }: {
  rolls: { m: number; f: number }; wcBusy: { m: boolean; f: boolean }; fridgeShort: number[]; boxes: number[]; seatTaken: (n: number) => boolean
  /** each fridge's places standing empty that the back could fill (game/drinkStock's emptyGaps): none counted, the shortest goes first */
  fridgeGaps?: number[]
  spares: number
  /** spare toilet rolls in stock (game/washroom): none, no roll changed */
  rollSpares?: number
  /** each washroom's paper towels or hand soap down to where they're topped up, with a spare in stock for it (game/washroom) */
  wcLow?: { m: boolean; f: boolean }
  /** the bin by the sink that wants emptying (game/bins' binToEmpty), if any */
  bin?: BinKind | null
  /** (item 1777) the water dispenser's bottle's empty and there's a full one spare to put on (game/service/waterJug's jugWants) */
  jug?: boolean
  /** (item 1792) the paper cups' tube has room for a sleeve and there's one in stock (game/service/paperCups' tubeWants); the used cups'
   * bin by the dispenser is due emptying (binDue) */
  cups?: boolean
  cupBin?: boolean
  /** (item 1952) the rice bin wants the next sack poured in (game/kitchen/riceBin's wantsPour), and nobody's at it */
  rice?: boolean
  /** (item 2021) there's a sack of rice in the stock room, and room for it by the bin: none left there, or some */
  sack?: 'now' | 'later' | null
  /** (item 1814) how many of what's been asked for at the drinks' panel each fridge still wants (game/stock/drinkAsk's askLeft) */
  asked?: number[]
}): StockChore {
  // (item 1814: what's asked for goes before all else, down to the last bottle, the fridge wanting the most of it first)
  const most = asked ? asked.reduce((m, n, i) => (n > (asked[m] ?? 0) ? i : m), 0) : 0
  if (asked && asked[most] > 0) return { kind: 'drinks', unit: most }
  if (rollSpares > 0) for (const who of ['m', 'f'] as const) if (rolls[who] < ROLL_LOW && !wcBusy[who]) return { kind: 'roll', who }
  if (jug) return { kind: 'jug' }
  if (cups) return { kind: 'cups' }
  if (rice) return { kind: 'rice' }
  if (sack === 'now') return { kind: 'sack' }
  if (cupBin) return { kind: 'cupBin' }
  if (bin) return { kind: 'bin', which: bin }
  // (the fridge with the most drinks gone from its shelves first (a customer can't have them at all; one with some left still sells), then
  // the shorter, then the first (item 541: the first was taken whenever it was three short, so the second waited while the first wanted
  // filling, eight a trip: a new shop's beer and sake fridge stood empty its first three minutes and more, 340 of them in the back))
  let unit = -1
  const gaps = (i: number) => fridgeGaps?.[i] ?? 0
  fridgeShort.forEach((n, i) => {
    if (n < FRIDGE_SHORT) return
    if (unit < 0 || gaps(i) > gaps(unit) || (gaps(i) === gaps(unit) && n > fridgeShort[unit])) unit = i
  })
  if (unit >= 0) return { kind: 'drinks', unit }
  if (wcLow) for (const who of ['m', 'f'] as const) if (wcLow[who] && !wcBusy[who]) return { kind: 'roll', who }
  if (spares > 0) {
    let best = -1
    boxes.forEach((n, i) => { if (n < BOX_LOW && !seatTaken(i) && (best < 0 || n < boxes[best])) best = i })
    if (best >= 0) return { kind: 'tissue', seat: best }
  }
  return sack ? { kind: 'sack' } : null
}

/** (item 1977) of a case: what the back's down to before a van's called out for it with the shop open; the rest are ordered at closing time, for the day after */
const DRINKS_NOW = 0.3
/** the drinks (of those the fridges are stocked with) a case of is ordered in: those the back, with what's on its way (`coming`, bottles), is down to under a
 * case of (half a case once, when it came the moment it was bought; it takes the liquor shop a while to bring it, item 243); `now`, the shop open: only what's nearly out */
export const drinksToOrder = (back: Record<string, number>, ids: string[], coming: Readonly<Record<string, number>> = {}, now = false) =>
  [...new Set(ids)].filter((id) => (back[id] ?? 0) + (coming[id] ?? 0) < (CASE_SIZE[id] ?? 24) * (now ? DRINKS_NOW : 1))

/**
 * Of the hired (`hired`: the shop's hires by id), the stock keeper in the shop just now: the shop open (`open`: its staff are drawn only
 * then, walking home at its shutting included), and they clocked in at their place and not gone home (`duty`: game/world/shopState's
 * ON_DUTY). The rounds (what's gone off thrown out, what's short ordered in: App) are theirs only then.
 * (item 1100, the owner's 「下班後仍會看到這段，但我沒看到倉儲在居酒屋內。」: the rounds asked only whether one was hired, so after the night's
 * shut they went on all night in their name, what had gone off thrown out every forty seconds or so with them at home; and a second keeper,
 * on the other shift, was named for the one at work. The shop open as well: it's shut at the latest 40 s or 45 of the game's minutes after
 * the staff set off home (App's leaving), one not at the door by then gone with it, never clocked out.)
 */
export const keeperIn = <W extends { id: string; role: string }>(staff: readonly W[], hired: Readonly<Record<string, unknown>> | undefined,
  duty: { readonly in: ReadonlyMap<string, number>; readonly out: ReadonlySet<string> }, open: boolean) => inAs('stock', staff, hired, duty, open)
/** (item 1549) the manager (掌櫃) in the shop just now, as keeperIn has the stock keeper */
export const managerIn = <W extends { id: string; role: string }>(staff: readonly W[], hired: Readonly<Record<string, unknown>> | undefined,
  duty: { readonly in: ReadonlyMap<string, number>; readonly out: ReadonlySet<string> }, open: boolean) => inAs('manager', staff, hired, duty, open)
/**
 * (Item 1549, the owner's 「我看都有個"掌櫃"在處理進貨事宜，也算個職位是老闆的副手」) whoever does the buying just now: the manager in the shop (he rings
 * the order through from the counter, and looks over what's come in; the stock keeper still carries it in and puts it away), else the stock keeper in it
 * as before; none, nobody (the auto-run orders it in itself)
 */
export const buyerIn = <W extends { id: string; role: string }>(staff: readonly W[], hired: Readonly<Record<string, unknown>> | undefined,
  duty: { readonly in: ReadonlyMap<string, number>; readonly out: ReadonlySet<string> }, open: boolean) =>
  managerIn(staff, hired, duty, open) ?? keeperIn(staff, hired, duty, open)
function inAs<W extends { id: string; role: string }>(role: string, staff: readonly W[], hired: Readonly<Record<string, unknown>> | undefined,
  duty: { readonly in: ReadonlyMap<string, number>; readonly out: ReadonlySet<string> }, open: boolean) {
  return open ? staff.find((w) => w.role === role && !!hired?.[w.id] && duty.in.has(w.id) && !duty.out.has(w.id)) : undefined
}
