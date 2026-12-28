// (item 2025, the owner's 「還有鋪鹽床的用鹽及成本」) The salt the hearth's bed is laid with. The bed itself was filled once, as the shop was set up (its salt in the opening's cost). Each
// afternoon it's dug over (game/kitchen/hearthPrep): what the night's fat and fire baked hard is thrown out, the rest sifted back, and new salt poured in for what went out: a bag, two after
// a busy night. None in the store: the old salt's sifted and does again. It's one of the supplies (./consumables: ordered in as they are, a van brings it); it's paid for as it's
// bought, and is a cost of the day it's poured on, as the food is of the day it's eaten (game/money/daySummary's `salt`).
import { yen } from '@/data/osaka'

export const BED_SALT = 'supply:bedsalt'
/** a bag of it: coarse salt sold to businesses by the 25 kg, ¥1,960 to ¥2,510 a bag (2026), in the books' NT$ */
export const BAG_KG = 25, BAG_COST = yen(2200)
/** how many bags the bed took to begin with: a layer some three centimetres deep over its sand */
export const BED_FIRST = 8
/** the bags poured in of an afternoon, and after a night of so many customers or more (about what a night needs for the shop to pay its way) */
export const BED_DAY = 1, BED_BUSY = 2, BUSY_GUESTS = 50
export const bagsWanted = (guests: number) => (guests >= BUSY_GUESTS ? BED_BUSY : BED_DAY)
/** those there are to pour, with `stock` in the store */
export const bagsFor = (guests: number, stock: number) => Math.min(bagsWanted(guests), Math.max(0, Math.floor(stock)))
/** what so many came to */
export const saltCost = (bags: number) => bags * BAG_COST
/** how many customers there were the night before `day`, by the books (daySummary's DayRecord): none with the shop shut that night, or not opened yet */
export const lastNight = (days: readonly { day: number; guests: number }[], day: number) => days.find((d) => d.day === day - 1)?.guests ?? 0
