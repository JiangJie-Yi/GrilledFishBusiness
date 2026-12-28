// (item 1973, the owner's 「統一查看一下有哪些是耗材，但沒被編入列，像是噴燈瓦斯也算，然後再噴的時候也是會扣百分比。」) What the shop was seen using up and never
// counted: the torch's cans of gas, the foil a potato's shut in and the paper under what's fried, everything a takeaway goes out in, the sponge at the
// sink, the bins' bags. Each kept in stock by its own id beside those counted already (the charcoal, the tissues, the washrooms' things ...: each its own
// file; all of them in one list in ./supplyTable), taken as it's really used, bought by the pack, ordered in again once it's low.
//
// What's gone without when one's out: no torch's gas, the charcoal's lit with a match and a twist of newspaper (game/kitchen/torchGas); no foil, no potatoes from
// the ash (supplies' GARNISH: a dish can't be had without what it takes); no boxes of a kind, none of what goes in them to take away, and no bags, no
// takeaways at all (boxMissing); the rest (the papers, the chopsticks, the napkins, the sponge, the bags) is only said to have run out.
//
// (竹籤 aren't here: the shop's skewers are iron, washed and used again (game/kitchen/skewers); nor is a plate's garnish, its leaf, its daikon and its
// lemon: that's food, in what the dish costs; nor light bulbs: none of the shop's ever burns out.)
import type { Lang } from '@/data/i18n'
import { yen } from '@/data/osaka'
import type { Stock } from '@/game/money/economy'
import { BAG_COST, BED_SALT } from './bedSalt'

export const GAS_CAN = 'supply:gascan'
export const FOIL = 'supply:foil'
export const FRY_PAPER = 'supply:frypaper'
export const PLACEMAT = 'supply:placemat'
export const CEDAR_BOX = 'supply:cedarbox'
export const BENTO_BOX = 'supply:bentobox'
export const PULP_BOX = 'supply:pulpbox'
export const SOUP_CUP = 'supply:soupcup'
export const TAKE_BAG = 'supply:takebag'
export const SPLIT_STICKS = 'supply:splitsticks'
export const NAPKIN = 'supply:napkin'
export const SPONGE = 'supply:sponge'
export const BIN_BAG = 'supply:binbag'

/** how each is bought and kept: `n` to a pack and what the pack costs, what a new shop has (and a game kept from before these were counted), and under how many
 * a pack's ordered in. (Prices: what they cost in Osaka, in yen, in the books' NT$, as item 1738 has the others') */
export type Pack = { n: number; cost: number; start: number; low: number }
export const PACKS: Readonly<Record<string, Pack>> = {
  // (three cans of butane, ¥430)
  [GAS_CAN]: { n: 3, cost: yen(430), start: 3, low: 2 },
  // (a kitchen's roll, a hundred sheets to a potato's size, ¥600)
  [FOIL]: { n: 100, cost: yen(600), start: 60, low: 20 },
  // (greaseproof sheets, two hundred ¥400)
  [FRY_PAPER]: { n: 200, cost: yen(400), start: 100, low: 30 },
  // (a paper place mat, a hundred ¥600: one laid at each place for each customer, some forty-five a night (item 1957))
  [PLACEMAT]: { n: 100, cost: yen(600), start: 100, low: 50 },
  // (a cedar 折箱 with its lid and cord, ten ¥1,100; a compartment bento with its clear lid, twenty ¥800; a pulp clamshell, twenty ¥500; a lidded cup, twenty ¥440)
  [CEDAR_BOX]: { n: 10, cost: yen(1100), start: 10, low: 4 },
  [BENTO_BOX]: { n: 20, cost: yen(800), start: 20, low: 6 },
  [PULP_BOX]: { n: 20, cost: yen(500), start: 20, low: 6 },
  [SOUP_CUP]: { n: 20, cost: yen(440), start: 20, low: 6 },
  // (kraft bags with their handles, fifty ¥700; chopsticks in their paper sleeves, a hundred ¥350; napkins, two hundred ¥180)
  [TAKE_BAG]: { n: 50, cost: yen(700), start: 50, low: 12 },
  [SPLIT_STICKS]: { n: 100, cost: yen(350), start: 100, low: 24 },
  [NAPKIN]: { n: 200, cost: yen(180), start: 200, low: 40 },
  // (five sponges ¥350; fifty bin bags ¥600)
  [SPONGE]: { n: 5, cost: yen(350), start: 3, low: 2 },
  [BIN_BAG]: { n: 50, cost: yen(600), start: 50, low: 10 },
  // (item 2025: the salt for the hearth's bed, two 25 kg bags at a time. Under three, more's ordered: what's put down at closing time comes at three the next day, after that
  // afternoon's bed is laid, so what's in the store has two of them to do)
  [BED_SALT]: { n: 2, cost: 2 * BAG_COST, start: 4, low: 3 },
}
export const isConsumable = (id: string) => id in PACKS
/** one not used by anything yet, so not listed nor ordered, `false` here (item 1957: the bar's papers were, till each laid was counted: roasting/placemats' takeMat) */
export const IN_PLAY: Record<string, boolean> = {}
export const inPlay = (id: string) => IN_PLAY[id] !== false

/** what a new shop has of them (a game kept from before is read over these: game/stock/supplies' startingSupplies) */
export const consumablesStart = (): Stock => Object.fromEntries(Object.entries(PACKS).map(([id, p]) => [id, p.start]))
/** `packs` packs of one: how many that is, and what it costs */
export const packOrder = (id: string, packs: number) => ({ n: packs * (PACKS[id]?.n ?? 0), cost: packs * (PACKS[id]?.cost ?? 0) })
/** what the stock keeper orders in of them (economy's restockOrder): a pack of each that's low */
export const consumableRestock = (stock: Readonly<Stock>) =>
  Object.entries(PACKS).filter(([id, p]) => inPlay(id) && (stock[id] ?? 0) < p.low).map(([id]) => ({ id, ...packOrder(id, 1) }))

/** the paper laid under what's fried, a sheet a plate (blender/stovefood's FriesPaper, TempuraPaper) */
const ON_PAPER: ReadonlySet<string> = new Set(['Fries', 'Tempura'])
export const papersFor = (dishes: readonly string[]) => dishes.filter((id) => ON_PAPER.has(id)).length

/**
 * What one takeaway goes out with: its grilled things' box (the compartment bento, or the cedar one), its clamshell, a cup for each soup; and the bag, with a pair of
 * chopsticks for each dish in it but the soup (four at the most: a family's) and two napkins a pair
 */
export function takeawayUses(orders: readonly string[], pack: { grilled: number; set: boolean; pulp: string | null }): Stock {
  const soups = orders.filter((id) => id === 'MisoSoup').length, pairs = Math.max(1, Math.min(4, orders.length - soups))
  const out: Stock = { [TAKE_BAG]: 1, [SPLIT_STICKS]: pairs, [NAPKIN]: 2 * pairs }
  if (pack.grilled > 0) out[pack.set ? BENTO_BOX : CEDAR_BOX] = 1
  if (pack.pulp) out[PULP_BOX] = 1
  if (soups) out[SOUP_CUP] = soups
  return out
}
/** the containers a takeaway's food goes in (game/guests/takeoutPack's Pack), each by its id; what's grilled in the cedar box, or in the compartment bento where there's one and it fits */
const BOX_OF = { cedar: CEDAR_BOX, pulp: PULP_BOX, cup: SOUP_CUP } as const
/** what's missing to sell something that goes in this kind of box to take away: a bag, or the box itself; null with both there. `has`: how many of a thing are in stock (-1: not known, no
 * shop running: as if there were plenty) */
export function boxMissing(kind: keyof typeof BOX_OF, has: (id: string) => number): string | null {
  return has(TAKE_BAG) === 0 ? TAKE_BAG : has(BOX_OF[kind]) === 0 ? BOX_OF[kind] : null
}

/** how many plates (or bowls, or batches of skewers) a sponge washes before it's worn out */
export const SPONGE_PLATES = 300

const NAMES: Readonly<Record<string, readonly [string, string, string]>> = {
  [GAS_CAN]: ['噴燈瓦斯罐', 'カセットボンベ', 'Torch gas cans'],
  [FOIL]: ['鋁箔紙', 'アルミホイル', 'Foil'],
  [FRY_PAPER]: ['吸油紙', '天ぷら敷紙', 'Frying paper'],
  [PLACEMAT]: ['餐墊紙', '敷紙', 'Place mats'],
  [CEDAR_BOX]: ['杉木便當盒', '杉の折箱', 'Cedar boxes'],
  [BENTO_BOX]: ['定食便當盒', '仕切り弁当箱', 'Bento boxes'],
  [PULP_BOX]: ['外帶紙餐盒', '紙のフードパック', 'Paper clamshells'],
  [SOUP_CUP]: ['外帶湯杯', 'スープカップ', 'Soup cups'],
  [TAKE_BAG]: ['外帶紙袋', '手提げ紙袋', 'Paper bags'],
  [SPLIT_STICKS]: ['免洗筷', '割り箸', 'Wooden chopsticks'],
  [NAPKIN]: ['餐巾紙', '紙ナプキン', 'Paper napkins'],
  [SPONGE]: ['菜瓜布', 'スポンジ', 'Sponges'],
  [BIN_BAG]: ['垃圾袋', 'ゴミ袋', 'Bin bags'],
  [BED_SALT]: ['鹽床用鹽', '塩床の塩', 'Bed salt'],
}
export const consumableName = (id: string, lang: Lang) => NAMES[id]?.[lang === 'ja' ? 1 : lang === 'en' ? 2 : 0] ?? null
