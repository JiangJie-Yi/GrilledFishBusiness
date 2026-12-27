// (item 1973, the owner's 「統一查看一下有哪些是耗材，但沒被編入列」) Everything the shop uses up and buys again, in one list: what was counted already (each its own file)
// and what wasn't (./consumables), by what it's for, with how it's bought, when the stock keeper orders it in, and how much of it goes in a night. The stock's
// supplies tab draws it (shops/grill/stock/SupplyTable), and orders by the pack from it (packsOf).
import type { Lang } from '@/data/i18n'
import type { Stock } from '@/game/money/economy'
import { ROLL, SOAP, TOWEL, WASHROOM_LOW, WASHROOM_PACKS } from '@/game/guests/washroom'
import { RECEIPT, RECEIPT_LOW, RECEIPT_PACK } from '@/game/money/receipts'
import { BED_SALT } from './bedSalt'
import { CANDLE, CANDLE_LOW, CANDLE_PACK, BOX_MATCHES, MATCH, MATCH_PACK } from './candleStock'
import { CUPS, CUPS_LOW, CUP_CASE } from './cupStock'
import { BENTO_BOX, BIN_BAG, CEDAR_BOX, FOIL, FRY_PAPER, GAS_CAN, inPlay, NAPKIN, PACKS, PLACEMAT, PULP_BOX, SOUP_CUP, SPLIT_STICKS, SPONGE, TAKE_BAG } from './consumables'
import { DISH_SOAP, HOUSEHOLD_LOW, HOUSEHOLD_PACK, TOILET_CLEANER } from './household'
import { JUG, JUG_LOW, JUG_PACK } from './jugStock'
import { CHARCOAL, CHARCOAL_LOW, FRYOIL, FRYOIL_COST, FRYOIL_PAR, SACK_COST, SACK_STICKS } from './supplies'
import { TISSUE, TISSUE_LOW, TISSUE_PACK } from './tissues'

/** what they're for: the fire; a plate going out; a takeaway; cleaning; the washrooms; the rest */
export type SupplyGroup = 'fire' | 'serve' | 'take' | 'clean' | 'wash' | 'other'
export const SUPPLY_GROUPS: readonly { id: SupplyGroup; says: readonly [string, string, string] }[] = [
  { id: 'fire', says: ['用火', '火まわり', 'Fire'] },
  { id: 'serve', says: ['出餐', '料理・客席', 'Serving'] },
  { id: 'take', says: ['外帶', 'テイクアウト', 'Takeaway'] },
  { id: 'clean', says: ['清潔', '洗い場・掃除', 'Cleaning'] },
  { id: 'wash', says: ['洗手間', 'トイレ', 'Washrooms'] },
  { id: 'other', says: ['其他', 'その他', 'Other'] },
]
type Says = readonly [string, string, string]
/** one of them: how it's counted (`unit`: 罐, 本, cans), a pack (`n` of them, `cost` in the books' NT$), under how many the stock keeper orders it in, and about how
 * many go in a night, before the shop's own nights say (NightBook) */
export type SupplyRow = { id: string; group: SupplyGroup; unit: Says; n: number; cost: number; low: number; night: number }
const STICKS: Says = ['根', '本', ''], BOXES: Says = ['盒', '箱', ''], PIECES: Says = ['個', '個', ''], SHEETS: Says = ['張', '枚', ''], BOTTLES: Says = ['瓶', '本', '']
const ours = (id: string, group: SupplyGroup, unit: Says, night: number): SupplyRow => ({ id, group, unit, n: PACKS[id].n, cost: PACKS[id].cost, low: PACKS[id].low, night })
const ALL: readonly SupplyRow[] = [
  { id: CHARCOAL, group: 'fire', unit: STICKS, n: SACK_STICKS, cost: SACK_COST, low: CHARCOAL_LOW, night: 50 },
  // (item 2025: a bag each afternoon, two after a busy night)
  ours(BED_SALT, 'fire', ['袋', '袋', ''], 1.2),
  // (the owner's one lighting of the evening, three seconds of its twenty-five: measured over a whole night)
  ours(GAS_CAN, 'fire', ['罐', '本', ''], 0.12),
  { id: MATCH, group: 'fire', unit: STICKS, n: MATCH_PACK.boxes * BOX_MATCHES, cost: MATCH_PACK.cost, low: BOX_MATCHES + 1, night: 1 },
  { id: CANDLE, group: 'fire', unit: STICKS, n: CANDLE_PACK.candles, cost: CANDLE_PACK.cost, low: CANDLE_LOW, night: 0.2 },
  // (the frying oil, by the portion: kept to its usual stock as the menu needs it, supplies' GARNISH)
  { id: FRYOIL, group: 'serve', unit: ['份', '人前', ''], n: 10, cost: 10 * FRYOIL_COST, low: Math.floor(FRYOIL_PAR / 3) + 1, night: 4 },
  ours(FRY_PAPER, 'serve', SHEETS, 4),
  ours(FOIL, 'serve', SHEETS, 3),
  // (ten laid in the getting ready, and a new one as each customer's place is cleared)
  ours(PLACEMAT, 'serve', SHEETS, 45),
  { id: TISSUE, group: 'serve', unit: BOXES, n: TISSUE_PACK.boxes, cost: TISSUE_PACK.cost, low: TISSUE_LOW, night: 0.8 },
  // (the till's receipts, and the kitchen's tickets, one an order, off the same rolls)
  { id: RECEIPT, group: 'serve', unit: ['捲', '巻', ''], n: RECEIPT_PACK.rolls, cost: RECEIPT_PACK.cost, low: RECEIPT_LOW, night: 0.9 },
  ours(CEDAR_BOX, 'take', PIECES, 2.5),
  ours(BENTO_BOX, 'take', PIECES, 4),
  ours(PULP_BOX, 'take', PIECES, 2.5),
  ours(SOUP_CUP, 'take', PIECES, 2),
  ours(TAKE_BAG, 'take', ['個', '枚', ''], 8),
  ours(SPLIT_STICKS, 'take', ['雙', '膳', ''], 14),
  ours(NAPKIN, 'take', SHEETS, 28),
  { id: DISH_SOAP, group: 'clean', unit: BOTTLES, n: HOUSEHOLD_PACK[DISH_SOAP].bottles, cost: HOUSEHOLD_PACK[DISH_SOAP].cost, low: HOUSEHOLD_LOW[DISH_SOAP], night: 0.3 },
  ours(SPONGE, 'clean', ['塊', '個', ''], 0.3),
  ours(BIN_BAG, 'clean', ['個', '枚', ''], 3),
  { id: ROLL, group: 'wash', unit: ['捲', '個', ''], n: WASHROOM_PACKS[ROLL].n, cost: WASHROOM_PACKS[ROLL].cost, low: WASHROOM_LOW[ROLL], night: 0.6 },
  { id: TOWEL, group: 'wash', unit: ['包', '袋', ''], n: WASHROOM_PACKS[TOWEL].n, cost: WASHROOM_PACKS[TOWEL].cost, low: WASHROOM_LOW[TOWEL], night: 0.3 },
  { id: SOAP, group: 'wash', unit: ['包', '袋', ''], n: WASHROOM_PACKS[SOAP].n, cost: WASHROOM_PACKS[SOAP].cost, low: WASHROOM_LOW[SOAP], night: 0.2 },
  { id: TOILET_CLEANER, group: 'wash', unit: BOTTLES, n: HOUSEHOLD_PACK[TOILET_CLEANER].bottles, cost: HOUSEHOLD_PACK[TOILET_CLEANER].cost, low: HOUSEHOLD_LOW[TOILET_CLEANER], night: 0.3 },
  { id: JUG, group: 'other', unit: ['桶', '本', ''], n: JUG_PACK.jugs, cost: JUG_PACK.cost, low: JUG_LOW, night: 0.7 },
  { id: CUPS, group: 'other', unit: ['條', '本', ''], n: CUP_CASE.sleeves, cost: CUP_CASE.cost, low: CUPS_LOW, night: 0.4 },
]
/** the list as it's shown: all but what nothing uses yet (./consumables' IN_PLAY) */
export const supplyRows = () => ALL.filter((r) => inPlay(r.id))
export const supplyRow = (id: string) => ALL.find((r) => r.id === id)
export const inTable = (id: string) => ALL.some((r) => r.id === id)
/** `packs` packs of one bought: how many it is and what it costs; the charcoal's paid as fuel, the rest as stock bought in */
export function packsOf(id: string, packs: number): { n: number; cost: number; fuel: boolean } | null {
  const r = supplyRow(id)
  return r ? { n: r.n * packs, cost: r.cost * packs, fuel: id === CHARCOAL } : null
}

// ---- how much goes in a night: what was used tonight, and in the last few nights (kept with the save: shops/grill/stock/inUse)
export type NightBook = { day: number; tonight: Stock; nights: Stock[] }
export const NIGHTS_KEPT = 6
export const newNights = (): NightBook => ({ day: -1, tonight: {}, nights: [] })
/** `n` of a thing used on business day `day`: into tonight's count; the first of a new day puts the last one's with the nights before it */
export function noteUse(b: NightBook, day: number, id: string, n: number) {
  if (!(n > 0)) return
  if (day !== b.day) {
    if (b.day >= 0 && Object.keys(b.tonight).length) b.nights = [...b.nights, b.tonight].slice(-NIGHTS_KEPT)
    b.day = day
    b.tonight = {}
  }
  b.tonight[id] = (b.tonight[id] ?? 0) + n
}
/** about how many of it go in a night: the usual (its row's), and more by the shop's own as its nights go by (the usual counted as two of them) */
export function perNight(b: NightBook, row: SupplyRow) {
  return (2 * row.night + b.nights.reduce((t, n) => t + (n[row.id] ?? 0), 0)) / (2 + b.nights.length)
}
/** how many nights what there is will last (`have`, with what's left of the one in use) */
export const nightsLeft = (have: number, per: number) => (per > 0 ? have / per : Infinity)
/** what all of it costs in a night, at what a pack costs */
export const nightCost = (b: NightBook) => supplyRows().reduce((t, r) => t + (perNight(b, r) * r.cost) / r.n, 0)
export function readNights(d: unknown): NightBook {
  const b = newNights(), o = d as Partial<NightBook> | null
  if (!o || typeof o !== 'object') return b
  const stock = (s: unknown): Stock => Object.fromEntries(Object.entries((s ?? {}) as Stock).filter(([id, n]) => inTable(id) && Number.isFinite(n) && n > 0))
  if (Number.isFinite(o.day)) b.day = Math.floor(o.day!)
  b.tonight = stock(o.tonight)
  if (Array.isArray(o.nights)) b.nights = o.nights.slice(-NIGHTS_KEPT).map(stock)
  return b
}

/** a number as the table has it: whole from ten, else to a tenth; what does get used never nought */
export const about = (n: number) => (n >= 10 ? `${Math.round(n)}` : `${n > 0 ? Math.max(0.1, Math.round(n * 10) / 10) : 0}`)
/** how many nights that is, said: under a night, so many, a month or more */
export function nightsSaid(n: number, lang: Lang) {
  const L = lang === 'ja' ? 1 : lang === 'en' ? 2 : 0
  if (n >= 30) return ['30 晚以上', '30日以上', '30+ nights'][L]
  if (n < 1) return ['不到 1 晚', '1日未満', 'Under 1'][L]
  return [`${Math.floor(n)} 晚`, `${Math.floor(n)}日`, `${Math.floor(n)} ${Math.floor(n) === 1 ? 'night' : 'nights'}`][L]
}
