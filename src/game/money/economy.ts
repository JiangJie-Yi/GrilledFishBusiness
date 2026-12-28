// Money and stock: what things cost, what a dish on the menu takes out of stock, and whether it can be served.
// Pure functions over the data in src/data, so App (and the tests) all reckon the same way.
import { TISSUE, TISSUE_LOW, tissueOrder } from '@/game/stock/tissues'
import { ROLL, SOAP, TOWEL, WASHROOM_LOW, washroomOrder } from '@/game/guests/washroom'
import { RECEIPT, RECEIPT_LOW, receiptOrder } from './receipts'
import { HOUSEHOLD, HOUSEHOLD_LOW, householdOrder } from '@/game/stock/household'
import { consumableRestock, PACKS } from '@/game/stock/consumables'
import { likely, MARGIN_CALL, MARGIN_SHORT, PACE_NEW, WORTH_A_VAN, type BuyPhase, type Pace } from '@/game/stock/usePace'
import { lanternOrder } from '@/game/stock/candleStock'
import { jugRestock, JUG_LOW } from '@/game/stock/jugStock'
import { cupRestock, CUPS_LOW } from '@/game/stock/cupStock'
import { supplyRow } from '@/game/stock/supplyTable'
import { DISHES, type Dish } from '@/data/menu'
import { besidesWay, findItem, SEASON_COST, suggestPrice, type Entry, type Part, type Seasoning } from '@/data/recipes'
import { CHARCOAL, CHARCOAL_LOW, charcoalOrder, FRYOIL, GARNISH, GARNISH_GOODS, GARNISH_PAR, NORI, SEASON_GOODS, SEASON_PAR, seasonId, isSeasonId } from '@/game/stock/supplies'
import { RICE_CAP, RICE_KEPT, RICE_SACK, SEWN_MOST } from '@/game/kitchen/riceBin'
import { hasRice, RICE_STOCK, riceCostIn, riceExtra, riceGood, riceIn, sackCost, sackHolds, tidy, type RiceMix } from '@/game/kitchen/riceKinds'
import type { RiceId } from '@/data/rice'
import { SOUP_BOWLS } from '@/game/kitchen/soup'
import { storageOf } from '@/data/storage'
import { onYenGrid, yen } from '@/data/osaka'
import { RICE_SIDE } from '@/data/sides'

export type Stock = Record<string, number>

/** the money the business starts with */
// (item 1978, the owner's 「並將創業金提升至台幣100萬」: it was NT$300,000)
export const CAPITAL = 1_000_000
/** what it costs to open one shop */
// (a tenth of the capital: the shop opens with NT$900,000 in hand to buy its stock with)
export const SHOP_COST = 100000
/** (item 1978) what's put into the shop of a game that was begun with less, as it's loaded (`capital`: what it's kept as begun with; one from before that was
 * kept, NT$300,000): a game that's going on has the owner's new capital too, the difference in hand and said once (app/domains/device) */
export const capitalAdded = (capital?: number) => Math.max(0, CAPITAL - (Number.isFinite(capital) ? capital! : 300_000))
/** the books as App keeps them, as far as the shop's cash goes */
export type CashBooks = { revenue: number; bought: number; fuel: number; wage: number; utility?: number; setup?: number; offering?: number
  promo?: number
  /** what the owner's taken out of the till's drawer (a compartment's or a coin roll's worth at a click) */
  till?: number
  /** what of the takings has gone into the drawer: the cash customers' bills, paid in as they leave */
  tillIn?: number
  /** the rent, the delivery platform's cut, the card company's fee (item 210: game/costs) */
  rent?: number; platform?: number; cardFee?: number
  /** (item 696, game/gifts) what the owner's spent on gifts for the staff */
  gift?: number }
/**
 * The shop's cash in hand, the money at the top of the screen (item 195; the owner's, item 182: "the things themselves don't match the
 * interface"): the capital, the takings and the spending, less what those sat in still owe (`owed`: paid at the till as they leave) and what
 * of the takings has gone into the till's drawer, and with what the owner's taken out of the drawer. The drawer's money is the shop's, but
 * not in hand till it's taken out (a cash customer's bill was counted twice before: as they ordered, and again as it was taken out).
 */
/** the shop's savings at or under which it goes out of business (the owner's, 2026-11-17: 「存款-10w就直接收店」): the business stopped at
 * once, no further day, only starting over */
export const BANKRUPT_AT = -100_000
/** the warnings on the way down, each said once a game as the savings go under it: under nought, and half way to closing */
export const BANKRUPT_WARN: readonly number[] = [0, -50_000]
/** whether the shop's gone out of business: its savings at or under BANKRUPT_AT */
export const bankrupt = (savings: number) => savings <= BANKRUPT_AT
/** the warnings due now: those the savings are under that haven't been said yet, highest first */
export const warningsDue = (savings: number, said: readonly number[]) => BANKRUPT_WARN.filter((w) => savings < w && !said.includes(w))
/**
 * (item 1645, the owner's 「這邊有bug，事件就是當營運資金已經見底了，員工都會瞎等? 老闆還是再說一樣的話。這邊要怎安排?」: with the cash in hand
 * under nought nothing more was bought in, the menu ran out, the shop couldn't open, no takings came, and the staff came in to wait the
 * night through, day after day, the savings never getting to the line where it closes) What may be spent on the shop's stock (its food,
 * drinks, charcoal and supplies): its savings, and past nought what its suppliers let it have on credit (賒帳), down to the line where it
 * closes (BANKRUPT_AT, the owner's 「存款-10w就直接收店」), never onto it. Gifts, the staff's meals, reviews and offerings only out of the
 * cash in hand, as before
 */
export const stockBudget = (savings: number) => Math.max(0, savings - BANKRUPT_AT - 1)
/** (item 2024) the shop's own money in what may be spent on its stock (`budget`, stockBudget's): without the suppliers' credit, under nought while it's buying on it; none in one without end
 * (asked only what an order would come to) */
export const ownMoney = (budget: number) => (Number.isFinite(budget) ? budget + BANKRUPT_AT + 1 : 0)
/** the shop's savings: the money in hand and what's in the till's drawer not yet taken out (cashInHand leaves the drawer out till it's
 * taken: a shop with its takings in the drawer isn't broke for that) */
export const savingsOf = (cash: number, b: Pick<CashBooks, 'tillIn' | 'till'>) => cash + Math.max(0, (b.tillIn ?? 0) - (b.till ?? 0))
/** (item 1978) the most the drawer's money and the books' may come apart in a night by the odd coin: a bill's paid to the nearest yen or cent */
const TILL_ODD = 50
/** (item 1978) the till taken down to its float for the night: the odd few NT$ between what the books have gone into the drawer and what's come out of it closed
 * (more than TILL_ODD is an older game's, left as it is) */
export function evenTill<B extends Pick<CashBooks, 'tillIn' | 'till'>>(b: B): B {
  const odd = (b.tillIn ?? 0) - (b.till ?? 0)
  return odd !== 0 && Math.abs(odd) <= TILL_ODD ? { ...b, till: b.tillIn } : b
}
export const cashInHand = (b: CashBooks, owed = 0) => CAPITAL + b.revenue - b.bought - b.fuel - b.wage - (b.utility ?? 0) - (b.setup ?? 0)
  - (b.offering ?? 0) - (b.promo ?? 0) - (b.rent ?? 0) - (b.platform ?? 0) - (b.cardFee ?? 0) - (b.gift ?? 0) - owed - (b.tillIn ?? 0) + (b.till ?? 0)
/** running costs, NT$: a bag's worth of charcoal added, and a cassette gas canister's worth burnt per hour at full */
// (item 1738: a portion's sticks at the sack's price (supplies' SACK_COST, ¥1,800 for 60), a little under; by hand ¥30 a stick)
export const CHARCOAL_COST = yen(180)
/** how much one load of charcoal raises the fire (0..1), and whether more can go on: at 100% the bed is full, so no more is added (nor paid for) */
export const CHARCOAL_BOOST = 0.18
export const canAddCharcoal = (level: number) => level < 1 - 1e-6
/** one stick of binchotan dragged from the crate onto the fire by hand: what it costs and how much it raises the fire */
export const STICK_COST = yen(30)
export const STICK_BOOST = 0.05
export const afterCharcoal = (level: number, boost = CHARCOAL_BOOST) => (canAddCharcoal(level) ? Math.min(1, level + boost) : level)
// (how its heat rises to that, a little at a time (the owner's, 2026-11-13: "step by step, like filling with water"), is each stick's own since item 1943: game/kitchen/kindle)
/** how many sticks make one portion (the fire bar's button, the chef's handful) */
export const STICKS_PER_PORTION = 6.5
/**
 * What charcoal put on the fire costs and how much it raises the fire: only for the sticks that actually went on. A bed that's full takes
 * none, and then nothing is paid and the fire isn't raised. By hand it's a stick at a time (STICK_COST, STICK_BOOST); a portion's sticks are
 * a little cheaper each (CHARCOAL_COST over STICKS_PER_PORTION).
 */
export function coalCharge(placed: number, byHand = false) {
  if (placed <= 0) return { cost: 0, boost: 0 }
  return byHand
    ? { cost: placed * STICK_COST, boost: placed * STICK_BOOST }
    : { cost: Math.round((CHARCOAL_COST * placed * 100) / STICKS_PER_PORTION) / 100, boost: (CHARCOAL_BOOST * placed) / STICKS_PER_PORTION }
}

/**
 * What the ingredients of something on the menu cost, as a share of its price, as in Osaka's izakaya (item 210: the shop's in Tenma; they were
 * Taiwan's small eateries', the fish about half its price): a menu's food about three tenths of the takings (原価率), the fish and seafood
 * dearer (a third and more, the nodoguro dearest), meat about three tenths, vegetables and mushrooms a fifth or so, rice and miso soup the
 * cheapest.
 */
export const COST_SHARE: Record<string, number> = {
  ExtraFish: 0.36, Saury: 0.35, Mackerel: 0.36, Aji: 0.34, Iwashi: 0.3, Shishamo: 0.32, Salmon: 0.38, Hokke: 0.36,
  // (item 2024: a live lobster of 700 g or so about ¥8,900, a kinki of a pound ¥6,000: the dearest of the market's, what's made of them no more than twice as much again.
  // What's made of the shop's own ayu, sardines, prawns and pork has no share of its own (`madeOf`))
  IseEbi: 0.45, Kinki: 0.42,
  Buri: 0.38, Gindara: 0.39, Nodoguro: 0.42, ShrimpSkewer: 0.39, Scallop: 0.41, Squid: 0.38, Yakitori: 0.3,
  PorkBelly: 0.32, Sausage: 0.29, BloodCake: 0.23, GrilledCorn: 0.21, GrilledShiitake: 0.23, Shishito: 0.19,
  KingOyster: 0.23, Asparagus: 0.24, Okra: 0.21, Potato: 0.17, SweetPotato: 0.17, Onigiri: 0.17, NetMochi: 0.18,
  Rice: 0.14, MisoSoup: 0.15, Sake: 0.3, Onion: 0.18, Negi: 0.2, Carrot: 0.18, Gobo: 0.23, Daikon: 0.18,
  Tomato: 0.21, Cucumber: 0.18, Eggplant: 0.21, Piman: 0.2, Paprika: 0.24,
  // (the kitchen's dishes (data/kitchenDishes): their own food's share, their eggs, oil and nori bought apart (supplies' GARNISH))
  // (item 1362: the fries and the tempura none: they cost what they're made of, `madeOf`)
  Tamagoyaki: 0.12, Omurice: 0.2, HandRoll: 0.28, EggDropSoup: 0.12,
  // (item 1673: the small plates, cheap to make, as an izakaya's otsumami are)
  Edamame: 0.22, Hiyayakko: 0.2, Tsukemono: 0.25,
}
/** the share for anything not in the list */
export const COST_SHARE_ELSE = 0.29

/**
 * (item 1362, the owner's 「薯條應該是經由馬鈴薯再切?!」「天婦羅是複合式」) What's cut up ahead out of a whole one kept in stock, and how many
 * portions one makes: a sweet potato sliced for four plates of tempura (two slices each, with its skin, the ends trimmed). Cut when a plate
 * wants some and none are left cut, the rest kept in water in the fridge for the next ones: a stock of its own (`cut:` and the whole one's id),
 * never bought, going off as what's chilled does
 */
export const CUTS: Record<string, { from: string; per: number }> = { 'cut:SweetPotato': { from: 'SweetPotato', per: 4 } }
/** (item 1362) every food a shop sells by its id: what one made of the shop's own costs */
const FOOD_BY_ID = new Map(DISHES.flatMap((d) => d.items.map((it) => [it.id, it] as const)))
/**
 * (item 2021, the owner's 「公克數及價錢也得算進去」) What's made with the shop's own rice besides the rice ball: the omurice, the hand roll. What's bought in ready for them is all but the rice
 * (it was bought with it, a dish's worth of cooked rice in the fridge beside a cooker full of it): that much less, their rice out of the shop's own, and the dish costs what it did. The rice
 * of it in whole NT$, of the plain one, which every dish's cost has always gone by (a set's, a ball's, a bowl's with it: theirs is in what they cost already)
 */
const RICE_APART: Record<string, number> = Object.fromEntries(['Omurice', 'HandRoll'].map((id) => [id, Math.round(riceCostIn(id, undefined))]))

/** what one of something costs to buy in (item 1362: one made of the shop's own food (`madeOf`), what's used of it, a cut thing its share
 * of the whole it's cut from) */
export const costOf = (x: { id?: string; price: number; cost?: number; madeOf?: Stock }): number =>
  x.cost ?? (x.madeOf ? Math.round(Object.entries(x.madeOf).reduce((n, [k, q]) => {
    const c = CUTS[k], g = FOOD_BY_ID.get(c ? c.from : k)
    return n + (g && !g.madeOf ? costOf(g) : 0) * q / (c ? c.per : 1)
  }, 0)) : Math.round(x.price * (COST_SHARE[x.id ?? ''] ?? COST_SHARE_ELSE)) - (RICE_APART[x.id ?? ''] ?? 0))
/** (item 1737) what one of a good costs to buy in, as the orders below are priced: costOf (the usual), or the day's market's (game/money/market's
 * pricesOn) where buying in is paid at the day's price */
export type PriceOf = (x: { id?: string; price: number; cost?: number; madeOf?: Stock }) => number

/**
 * (item 2024) What's dear to buy in, for one customer in a hundred (the lobster ¥8,900, the kinki ¥6,000; the next dearest, the nodoguro, ¥1,180): bought one at a time and never by the way. The
 * keeper and the auto-run have one in only while it's on the menu, with none left, and with ten times its cost in hand (`DEAR_HAND`: the shop's own money, not the suppliers' credit); the
 * buttons that fill up everything at once leave it out, whatever's in stock: it's had by its own card, its price on it
 */
export const DEAR_COST = yen(3000)
export const DEAR_HAND = 10
export const isDear = (x: { id?: string; price: number; cost?: number; madeOf?: Stock }) => !x.madeOf && costOf(x) >= DEAR_COST

const shopOf = (e: Entry) => DISHES.find((x) => x.id === e.shop)!
/** what a dish on the menu is worth (item 210): its parts at their own prices (menuPrice), a set at all of them. (Item 2021) `rice`: what's in the pot */
export const fairPrice = (e: Entry, rice?: RiceMix) => e.parts.reduce((n, p) => n + menuPrice(shopOf(e), p, rice), 0)

/** what a thing takes out of stock (a set: its parts; it isn't bought as a set. Item 1362: one made of the shop's own food, what it's made of) */
export const takesOf = (d: Dish, id: string): Stock => {
  const it = findItem(d, id) as { includes?: Stock; madeOf?: Stock } | undefined
  return it?.includes ?? it?.madeOf ?? { [id]: 1 }
}

/** (item 2021) the same as the stock counts it: its rice by the weight there is in one, what's bought in ready with the shop's own rice it goes on */
export const usedBy = (d: Dish, id: string): Stock => {
  const u = { ...takesOf(d, id) }
  if (RICE_STOCK in u) u[RICE_STOCK] = tidy(u[RICE_STOCK] * riceIn(RICE_STOCK))
  if (id in RICE_APART) u[RICE_STOCK] = tidy((u[RICE_STOCK] ?? 0) + riceIn(id))
  return u
}
/** (item 2021) so much more or less of a good in stock: the rice's kept to a hundredth of a portion */
export const plus = (id: string, have: number, by: number) => (id === RICE_STOCK ? tidy(have + by) : have + by)

/** (item 2021) how much more a thing costs to make of this rice than of the plain one: by what's in it of it, a set's ball as on its own */
const riceMore = (d: Dish, id: string, rice?: RiceMix) => {
  const set = (findItem(d, id) as { includes?: Stock } | undefined)?.includes
  return set ? Object.entries(set).reduce((n, [k, q]) => n + riceExtra(k, rice) * q, 0) : riceExtra(id, rice)
}
/** a part's cost: the food, and what's put on it. (Item 2021) `rice`: what the rice in it is (none said, the plain one) */
export const partCost = (d: Dish, p: Part, rice?: RiceMix) => costOf(findItem(d, p.id) ?? { price: 0 }) + (RICE_APART[p.id] ?? 0) + riceMore(d, p.id, rice) +
  p.dabs.reduce((n, k) => n + SEASON_COST[k as Seasoning], 0)

/** a dish's parts but so many of each part's id (`skip`), the first of each: what's made of them is one kept warm, already cooked and paid
 * for when its first customer ordered it (item 203: sold again, it was taken out of stock and its food cost booked a second time) */
const partsLeft = (e: Entry, skip: Stock) => {
  const left: Stock = { ...skip }
  return e.parts.filter((p) => { if ((left[p.id] ?? 0) > 0) { left[p.id] -= 1; return false } return true })
}
/** what a dish on the menu costs to make (but its parts kept warm, `skip`: made already) */
export const entryCost = (e: Entry, skip: Stock = {}, rice?: RiceMix) => {
  const d = shopOf(e)
  return partsLeft(e, skip).reduce((n, p) => n + partCost(d, p, rice), 0)
}

/** what a dish on the menu takes out of stock: its food, and a dose of each seasoning that goes on it (item 2021: its rice by the weight there is in one: riceKinds) */
export const needOf = (e: Entry, skip: Stock = {}): Stock => {
  const d = shopOf(e)
  const need: Stock = {}
  for (const p of partsLeft(e, skip)) {
    const takes = takesOf(d, p.id), made = !!(findItem(d, p.id) as { madeOf?: Stock } | undefined)?.madeOf
    for (const [k, q] of Object.entries(takes)) {
      need[k] = k === RICE_STOCK ? tidy((need[k] ?? 0) + q * riceIn(RICE_STOCK)) : (need[k] ?? 0) + q
      // (and what goes with it: a sheet of nori round each onigiri, in a set as on its own; item 1973: not with what something else is made of: the potato cut for the fries
      // isn't baked in the ash, and takes no foil)
      if (!made) for (const [g, n] of Object.entries(GARNISH[k] ?? {})) need[g] = (need[g] ?? 0) + n * q
    }
    // (item 1362: one made of the shop's own food: what goes with it, its own (the fries' oil; the tempura's oil, batter and shiso))
    if (!(p.id in takes)) for (const [g, n] of Object.entries(GARNISH[p.id] ?? {})) need[g] = (need[g] ?? 0) + n
    if (p.id in RICE_APART) need[RICE_STOCK] = tidy((need[RICE_STOCK] ?? 0) + riceIn(p.id))
    for (const k of p.dabs ?? []) need[seasonId(k)] = (need[seasonId(k)] ?? 0) + 1
  }
  return need
}

/** how many of each thing a dish puts out to be cooked */
export const partsOf = (e: Entry): Stock => {
  const n: Stock = {}
  for (const p of e.parts) n[p.id] = (n[p.id] ?? 0) + 1
  return n
}

/**
 * (item 1362) stock less what's wanted of it (`need`): what's cut is cut from whole ones as it's wanted, as few as will do (a sweet potato
 * sliced when the slices are gone); null: not enough of something
 */
export function takeNeed(stock: Stock, need: Stock): Stock | null {
  const next: Stock = { ...stock }
  for (const [k, q] of Object.entries(need)) next[k] = k === RICE_STOCK ? tidy((next[k] ?? 0) - q) : (next[k] ?? 0) - q
  for (const [k, c] of Object.entries(CUTS)) {
    const short = -(next[k] ?? 0)
    if (short <= 0) continue
    const n = Math.ceil(short / c.per)
    next[c.from] = (next[c.from] ?? 0) - n
    next[k] = (next[k] ?? 0) + n * c.per
  }
  for (const k of Object.keys(need)) if ((next[k] ?? 0) < 0) return null
  for (const c of Object.values(CUTS)) if ((next[c.from] ?? 0) < 0) return null
  return next
}
/** (item 1362) a need with what's cut put as the whole ones it's cut from (what's ordered in: the stock keeper buys sweet potatoes, not
 * slices) */
export const asBought = (need: Stock): Stock => {
  const out: Stock = {}
  for (const [k, q] of Object.entries(need)) {
    const c = CUTS[k]
    if (c) out[c.from] = (out[c.from] ?? 0) + Math.ceil(q / c.per)
    else out[k] = (out[k] ?? 0) + q
  }
  return out
}

/** whether there's stock enough for one of a dish (item 1362: what's cut, those cut and the whole ones they'd be cut from) */
export const canServe = (e: Entry, stock: Stock, skip: Stock = {}) => takeNeed(stock, needOf(e, skip)) !== null
/** (item 1362) whether there's the food for one of a thing, to try it out or put it on the menu: its own in stock; for one made of the
 * shop's own food (the fries, the tempura), what it's made of, a cut thing counted with the whole ones it'd be cut from */
export const hasFood = (d: Dish, stock: Stock, id: string) => {
  const made = (findItem(d, id) as { madeOf?: Stock } | undefined)?.madeOf
  // (item 2021: and the rice there is in one)
  return made ? takeNeed(stock, made) !== null : (stock[id] ?? 0) > 0 && (!hasRice(id) || (stock[RICE_STOCK] ?? 0) >= riceIn(id))
}

/** how many of a dish could be made from what's in stock (item 1362: what's cut counted with the whole ones it'd be cut from) */
export const portionsLeft = (e: Entry, stock: Stock) => {
  const need = needOf(e)
  const have = (k: string) => (stock[k] ?? 0) + (CUTS[k] ? CUTS[k].per * (stock[CUTS[k].from] ?? 0) : 0)
  let n = Math.min(...Object.entries(need).map(([k, q]) => Math.floor(have(k) / q + 1e-9)))
  // (a cut thing and the whole one it's cut from wanted by one dish together: fewer than each alone says)
  while (n > 0 && Number.isFinite(n) && !takeNeed(stock, Object.fromEntries(Object.entries(need).map(([k, q]) => [k, q * n])))) n--
  return n
}

/** stock less what a dish takes (null if there isn't enough) */
export const takeStock = (e: Entry, stock: Stock): Stock | null => takeNeed(stock, needOf(e))

/** everything a shop buys in (not its ready-made sets: those are made up from the rest; item 1362: nor what's made of the shop's own food,
 * the fries and the tempura) */
export const goodsOf = (d: Dish) => [...d.bases.filter((b) => !b.includes), ...d.items.filter((it) => !it.madeOf)]
/** (item 2024) and what of it is filled up with the rest: not the dear ones (isDear) */
export const plainGoods = (d: Dish) => goodsOf(d).filter((g) => !isDear(g))

/** (item 1362) what an older game kept that isn't bought any more, what each cost (as COST_SHARE had it: the frozen fries 0.18 of 80, the
 * pack of tempura's makings 0.32 of 220) */
export const RETIRED: Record<string, number> = { Fries: 14, Tempura: 70 }
/** (item 1362) an older game's stock as it's loaded: what isn't bought any more sent back to the supplier, and the money for it returned */
export function retire(stock: Stock): { stock: Stock; back: number } {
  const out: Stock = { ...stock }
  let back = 0
  for (const [k, c] of Object.entries(RETIRED)) if (k in out) { back += Math.max(0, out[k] ?? 0) * c; delete out[k] }
  return { stock: out, back }
}

/** what's bought in packs, not portions: the rice by the sack (the owner's: a kitchen buys polished rice by the sack and cooks it, it
 * doesn't buy onigiri): a 5 kg bag, about 33 合, cooks about sixty portions (item 210: it was ten to a bag), three pots and more; stock keeps
 * portions, an order is whole bags */
export const PACK: Record<string, number> = { Onigiri: RICE_SACK }
export const packOf = (id: string) => PACK[id] ?? 1
/** (item 2021) how the shop's rice is bought in: by the bag, of the one of the seven that's bought as a rule; `sewn`, how many bags there are sewn up already, those on their way with them.
 * None said: the plain one, by the portion, as an order always put it */
export type RiceBuy = { kind: RiceId; sewn: number }
/** how many more bags of a rice there's room for, `have` portions of rice in stock and `sewn` bags of it sewn up (the mat's and the cupboard's) */
export const bagsRoom = (kind: RiceId, have: number, sewn: number) => Math.max(0, Math.min(Math.floor((RICE_CAP - have) / sackHolds(kind)), SEWN_MOST - sewn))
/** `want` more of a good, `have` of it there already, as it's ordered: whole packs of it, as many as there's room for (null: none), and what they cost */
function orderLine(g: Parameters<PriceOf>[0] & { id: string }, want: number, have: number, price: PriceOf, rice?: RiceBuy): { id: string; n: number; cost: number } | null {
  if (rice && g.id === RICE_STOCK) {
    const n = Math.min(Math.ceil(want / sackHolds(rice.kind)), bagsRoom(rice.kind, have, rice.sewn))
    return n > 0 ? { id: riceGood(rice.kind), n, cost: sackCost(rice.kind) * n } : null
  }
  const n = Math.min(inPacks(g.id, want), roomFor(g.id, have))
  return n > 0 ? { id: g.id, n, cost: price(g) * n } : null
}
/** n portions wanted, as whole packs' worth (none for none) */
export const inPacks = (id: string, n: number) => n <= 0 ? 0 : Math.ceil(n / packOf(id)) * packOf(id)
/** what keeps (the rice, the nori, the frying oil; the sake, item 731): it doesn't go off, so no freshness is kept for it (App ages and
 * throws out only the rest). The sake was ordered to PAR as what keeps (KEEPS_LONG, item 343) but went off with what's kept out, and the
 * stock keeper threw most of it out every night */
export const keepsDry = (id: string) => id === 'Onigiri' || id === NORI || id === FRYOIL || id === 'Sake'

/** what buying n of every good of a shop costs (what comes in packs, whole packs) */
export const buyAllCost = (d: Dish, n: number) => plainGoods(d).reduce((t, g) => t + costOf(g) * inPacks(g.id, n), 0)

/**
 * The most portions of any one food the shop has room to keep (its freezer, its fridges, its shelves: the owner's, 2026-11-10: there was no
 * limit, and a fish's card read 691): an order's cut to the room left, what comes in packs to whole packs (the rice, ten to a bag). What
 * isn't a food (a seasoning, the nori, the charcoal, the tissues, the receipt paper) keeps to its own usual stock instead
 */
export const STOCK_CAP = 100
/** (item 1952) the most kept of one good: the rice so many sacks (riceBin: RICE_CAP), everything else as above */
export const capOf = (id: string) => (id === 'Onigiri' ? RICE_CAP : STOCK_CAP)
/** whether a good is kept within STOCK_CAP: a food */
export const capped = (id: string) => !isSeasonId(id) && !(id in GARNISH_PAR) && id !== CHARCOAL && !id.startsWith('supply:')
/** how many more of a good there's room for, in whole packs (no end to it for what isn't capped) */
export const roomFor = (id: string, have: number) => {
  if (!capped(id)) return Infinity
  const room = Math.max(0, capOf(id) - have)
  return Math.floor(room / packOf(id)) * packOf(id)
}

/** a stock keeper (倉儲) tops up whatever the menu uses once it's down to this many portions, back up to PAR */
export const PAR = 10
export const REORDER_AT = 3
/**
 * What goes off soon kept lean (item 343, the owner's: 「自動模式要聰明點，不然食物很容易就搞壞掉」): chilled food is past eating in about half a
 * day, what's kept out in a quarter (game/freshness), and what's ordered is in stock the moment it's ordered: so only a few portions' worth
 * of each on hand (a dish's worth for each portion it takes), more ordered once it's down to its last (`LEAN_LOW`); topped up to PAR, most of
 * it went off before it was used. The frozen (two days and more), the rice and the seasonings, the charcoal and the sake (none of which go
 * off) as before
 */
export const LEAN_PAR: Record<'chilled' | 'ambient', number> = { chilled: 3, ambient: 2 }
/** (item 787) a new shop's frozen goods, before there's a menu: a few of each for the cooks to make one from (they were topped up to PAR, ten
 * of every fish the shop sells; those the menu didn't take went off two days on, nine kinds at once, about NT$9,000); the menu's own topped
 * up to PAR once it's made */
export const NEW_SHOP_FROZEN = 3
export const LEAN_LOW = 1
const KEEPS_LONG = new Set(['charcoal', 'Sake'])
/** whether a good's ordered lean (it goes off soon): not frozen, not the sides' rice or soup, nor what keeps */
export const orderedLean = (id: string) => storageOf(id) !== 'frozen' && !(id in SIDE_PAR) && !keepsDry(id) && !KEEPS_LONG.has(id) && !isSeasonId(id) && !(id in GARNISH_PAR)
/** the rice and the miso soup had alongside the dishes, whatever's on the menu board (items 205, 207: kept to PAR, ten portions, like any good,
 * a pot of rice was cooked with what rice there was, three bowls' worth, the cooker holding twenty; and the miso, not on the board, was never
 * ordered at all: in a rush three of twenty-one who'd asked for rice had it, one of ten their soup): kept to a day's worth, two pots of rice
 * and three of soup, and ordered once there's less than a pot's; the rice by its bag (item 210: a 5 kg bag, more than two pots), a bag kept.
 * Item 1952: the rice has a bin, and sacks stood by it to pour into it: two sacks' worth kept, a sack ordered once there's less (item 2021: four: some opened, some not) */
export const SIDE_PAR: Record<string, number> = { Onigiri: RICE_KEPT, MisoSoup: 3 * SOUP_BOWLS }
export const SIDE_LOW: Record<string, number> = { Onigiri: RICE_KEPT, MisoSoup: SOUP_BOWLS }
/** (item 2024) how many of a dear one are kept: one */
export const DEAR_PAR = 1
const DEAR_IDS: ReadonlySet<string> = new Set(DISHES.flatMap((d) => d.items).filter(isDear).map((it) => it.id))
/** (item 2024) whether a good's one of the dear ones, by its id */
export const dearGood = (id: string) => DEAR_IDS.has(id)
/** a good's standard stock: PAR, or the sides' day's worth (item 2024: of a dear one, one) */
export const parOf = (id: string) => (dearGood(id) ? DEAR_PAR : Math.max(PAR, SIDE_PAR[id] ?? 0))
/** how much off the suppliers' price a stock keeper gets: nothing for a beginner, up to 5% for a skilled one */
export const supplierDiscount = (skill: number) => Math.max(0, Math.min(0.05, (skill - 60) / 800))

/** (item 1977) how an order's planned: how fast each good goes (portions an hour), what it's for (usePace's buyPhase), the hours it's to last once it's in, and how
 * long before it is */
export type BuyPlan = { pace: Pace; phase: BuyPhase; hours: number; lead: number }
/**
 * What a stock keeper orders in for a shop: everything its menu uses that's running low, topped back up to PAR (more
 * for what a dish takes several of). Only what there's cash for is ordered, cheapest first left out last. (Item 1977) `plan`: what's ordered comes in a van later, so
 * it's ordered by how fast it goes (`stock` with what's coming in it); without it, in stock the moment it's ordered, as it was. (Item 2021) `rice`: RiceBuy.
 * (Item 2024: a dear one (isDear) by the shop's own money, without the credit in `cash`)
 */
export function restockOrder(d: Dish, menu: Entry[], stock: Stock, cash: number, skill: number, use?: Stock, price: PriceOf = costOf, plan?: BuyPlan, rice?: RiceBuy) {
  const per: Stock = {}, own = ownMoney(cash)
  // (item 1362: what's cut, as the whole ones it's cut from: the tempura's slices ordered as sweet potatoes)
  for (const e of menu) for (const [k, q] of Object.entries(asBought(needOf(e)))) per[k] = Math.max(per[k] ?? 0, q)
  // (and the sides' rice and soup, whatever's on the menu, once there's a menu at all)
  if (menu.length) for (const id of Object.keys(SIDE_PAR)) per[id] = Math.max(per[id] ?? 0, 1)
  const goods = new Map([...goodsOf(d), ...SEASON_GOODS, ...GARNISH_GOODS].map((g) => [g.id, g]))
  const off = 1 - supplierDiscount(skill)
  const buy: Stock = {}
  let cost = 0
  // (item 1977: with a plan, by how fast each goes. With the shop open, only once one of them won't last till a van's been, and then with it whatever won't last the
  // night; before it opens, or at closing time for tomorrow, what the night will take)
  const goes = (id: string, q: number, hours: number, margin?: number) => likely(plan!.pace[id] ?? PACE_NEW * q, hours, q, margin)
  // (item 2024: nor does a dear one gone call a van out by itself: the next comes with the next van)
  const wants = Object.entries(per).filter(([id]) => goods.has(id) && !dearGood(id)), short = (id: string, q: number, hours: number) => (plan!.pace[id] ?? PACE_NEW * q) * hours - (stock[id] ?? 0)
  const waits = plan?.phase === 'night' && !(wants.some(([id, q]) => (stock[id] ?? 0) < goes(id, q, plan.lead, MARGIN_CALL))
    && wants.reduce((t, [id, q]) => t + Math.max(0, short(id, q, plan.lead + plan.hours)) / q, 0) >= WORTH_A_VAN)
  for (const [id, q] of waits ? [] : Object.entries(per)) {
    const g = goods.get(id)
    const have = stock[id] ?? 0
    // (item 2024: a dear one: one, with none left, while there's ten times its cost in hand)
    if (g && dearGood(id)) {
      const c = Math.round(price(g) * off)
      if (have > 0 || own < DEAR_HAND * price(g) || cost + c > cash) continue
      buy[id] = 1
      cost += c
      continue
    }
    // (a seasoning, counted in doses, is kept at its own usual stock: ordered once it's down to a third of it)
    const kept = isSeasonId(id) ? SEASON_PAR : GARNISH_PAR[id] ?? 0
    // (what goes off soon, a few portions' worth on hand, ordered again at its last (item 343))
    const lean = !kept && orderedLean(id)
    const where = storageOf(id)
    // (and enough of it for one and a half of what went since the last round, where that's known (`use`), so what sells fast doesn't run out
    // before the next; never more than PAR)
    // (item 1977: planned, what'll go in the hours it's to last and the wait before it comes, never under the few portions a dish wants on hand)
    const lasts = plan ? goes(id, q, plan.lead + plan.hours, lean && where === 'ambient' ? MARGIN_SHORT : undefined) : Math.ceil((use?.[id] ?? 0) * 1.5)
    const want = lean ? Math.min((plan ? 2 : 1) * PAR * q, Math.max(LEAN_PAR[where === 'ambient' ? 'ambient' : 'chilled'] * q, lasts)) : 0
    const par = kept ? Math.max(kept, plan ? lasts : 0) : lean ? want : Math.max(PAR * q, SIDE_PAR[id] ?? 0, plan ? Math.min(2 * PAR * q, lasts) : 0)
    const low = kept ? kept / 3 : lean ? Math.max(LEAN_LOW * q, Math.ceil((use?.[id] ?? 0) * 0.5)) : Math.max(REORDER_AT * q, (SIDE_LOW[id] ?? 0) - 1)
    if (!g || have > (plan ? Math.max(low, Math.min(par, lasts) - 1) : low)) continue
    const line = orderLine(g, par - have, have, price, rice)
    if (!line) continue
    const c = Math.round(line.cost * off)
    if (cost + c > cash) continue
    buy[line.id] = line.n
    cost += c
  }
  // (item 1977: what's used up besides the food, ordered with the shop open only once there's next to none of it: the rest waits for the day's order)
  const spare = (id: string, low: number) => (stock[id] ?? 0) >= (plan?.phase === 'night' ? Math.ceil(low / 3) : low)
  // (and a pack of tissue boxes once the spares are low)
  if (menu.length && !spare(TISSUE, TISSUE_LOW)) {
    const t = tissueOrder(1)
    const c = Math.round(t.cost * off)
    if (cost + c <= cash) { buy[TISSUE] = t.boxes; cost += c }
  }
  // (and the washrooms' spares, a pack of each once it's low: toilet rolls, paper towels, hand soap)
  if (menu.length) for (const id of [ROLL, TOWEL, SOAP]) {
    if (spare(id, WASHROOM_LOW[id])) continue
    const o = washroomOrder(id, 1)
    const c = Math.round(o.cost * off)
    if (cost + c <= cash) { buy[id] = o.n; cost += c }
  }
  // (and the dish soap and the toilet cleaner, a pack of each once the spare bottles are low: used now (item 203))
  if (menu.length) for (const id of HOUSEHOLD) {
    if (spare(id, HOUSEHOLD_LOW[id])) continue
    const o = householdOrder(id, 1)
    const c = Math.round(o.cost * off)
    if (cost + c <= cash) { buy[id] = o.bottles; cost += c }
  }
  // (and a pack of receipt paper once the spare rolls are low)
  if (menu.length && !spare(RECEIPT, RECEIPT_LOW)) {
    const r = receiptOrder(1)
    const c = Math.round(r.cost * off)
    if (cost + c <= cash) { buy[RECEIPT] = r.rolls; cost += c }
  }
  // (item 1652: and the stone lantern's candles and matches, a pack of each once it's low: spare candles under two, no unopened box of matches)
  if (menu.length) for (const o of lanternOrder(stock)) {
    if (spare(o.id, supplyRow(o.id)!.low)) continue
    const c = Math.round(o.cost * off)
    if (cost + c <= cash) { buy[o.id] = o.n; cost += c }
  }
  // (item 1777: and the water dispenser's bottles, a pack of two once there are fewer than two spares)
  if (menu.length) for (const o of jugRestock(stock)) {
    if (spare(o.id, JUG_LOW)) continue
    const c = Math.round(o.cost * off)
    if (cost + c <= cash) { buy[o.id] = o.n; cost += c }
  }
  // (item 1792: and the paper cups for the tube by the dispenser, a case (CUP_CASE: forty sleeves) once there are fewer than CUPS_LOW (three) spare)
  if (menu.length) for (const o of cupRestock(stock)) {
    if (spare(o.id, CUPS_LOW)) continue
    const c = Math.round(o.cost * off)
    if (cost + c <= cash) { buy[o.id] = o.n; cost += c }
  }
  // (item 1973: and what was used and never counted: the torch's gas, the foil, the takeaways' boxes, bags and chopsticks, the sponges, the bin bags: a pack of each that's low)
  if (menu.length) for (const o of consumableRestock(stock)) {
    if (spare(o.id, PACKS[o.id].low)) continue
    const c = Math.round(o.cost * off)
    if (cost + c <= cash) { buy[o.id] = o.n; cost += c }
  }
  // (and the charcoal, a sack at a time, once the sack's running low: paid as fuel)
  let fuel = 0
  if (!spare(CHARCOAL, CHARCOAL_LOW)) {
    const sacks = charcoalOrder(2)
    const c = Math.round(sacks.cost * off)
    if (cost + c <= cash) { buy[CHARCOAL] = sacks.sticks; fuel = c }
  }
  return { buy, cost, fuel }
}

/** 一鍵補貨: everything the shop sells topped up to PAR portions, and every seasoning to its own usual stock (what's already over it is left as
 * it is; item 2024: the dear ones (isDear) not touched) */
export function topUpOrder(d: Dish, stock: Stock, par = PAR, price: PriceOf = costOf, rice?: RiceBuy) {
  const buy: Stock = {}
  let cost = 0
  for (const g of plainGoods(d)) {
    const have = stock[g.id] ?? 0
    const line = orderLine(g, Math.max(par === PAR ? parOf(g.id) : par, packOf(g.id)) - have, have, price, rice)
    if (!line) continue
    buy[line.id] = line.n
    cost += line.cost
  }
  for (const g of [...SEASON_GOODS, ...GARNISH_GOODS]) {
    const n = (GARNISH_PAR[g.id] ?? SEASON_PAR) - (stock[g.id] ?? 0)
    if (n <= 0) continue
    buy[g.id] = n
    cost += price(g) * n
  }
  return { buy, cost }
}

/**
 * (item 630, the owner's 「很容易浪費食材，自動模式下要改良」) What the manager (自動營運) orders in before opening: what the menu uses, what
 * goes off soon kept lean (restockOrder's item 343 rule: the chilled three portions' worth, the ambient two, ordered again at their last, in
 * stock the moment they're ordered), not every good the shop sells topped up to PAR (topUpOrder: on the menu or not, and the chilled and the
 * ambient went off before they were used)
 */
export function autoOpeningOrder(d: Dish, menu: Entry[], stock: Stock, cash: number, menuReady = true, price: PriceOf = costOf, plan?: BuyPlan, rice?: RiceBuy) {
  if (menuReady) return restockOrder(d, menu, stock, cash, 60, undefined, price, plan, rice)
  // (no menu yet, a new shop's: what its cooks can make one from (App's makeMenu puts up only what's in stock), each good it sells a lean few,
  // the chilled three portions, the ambient two (item 343's), the frozen three (item 787: to PAR, what the menu didn't take went off), what
  // keeps (the rice, the soup) to PAR; the menu's own ordered once it's made. With the menu's alone, there was nothing to make one from, and
  // the manager never opened)
  const buy: Stock = {}
  let cost = 0
  for (const g of plainGoods(d)) {
    const have = stock[g.id] ?? 0
    const want = orderedLean(g.id) ? LEAN_PAR[storageOf(g.id) === 'ambient' ? 'ambient' : 'chilled'] : storageOf(g.id) === 'frozen' && !(g.id in SIDE_PAR) ? NEW_SHOP_FROZEN : parOf(g.id)
    if (have >= want) continue
    const line = orderLine(g, want - have, have, price, rice)
    if (!line || cost + line.cost > cash) continue
    buy[line.id] = line.n
    cost += line.cost
  }
  return { buy, cost, fuel: 0 }
}
/** (item 630) how long between a stock keeper's rounds (real seconds): their pace and tiredness in the shop's own time, so as fast again at x2
 * (it went by the clock on the wall: at x2 one round in an hour and a half of the shop's, what was kept lean running out between) */
export const keeperEvery = (speed: number, fatigue: number, gameSpeed: number) => ((45 - speed * 0.3) * (1 + fatigue / 100)) / Math.max(0.25, gameSpeed)

/** 補到平均: every good below the average stock (over all of this shop's goods, rounded) is brought up to it; the rest left as they are (item 2024: the dear ones neither counted nor bought) */
export function averageOrder(d: Dish, stock: Stock, price: PriceOf = costOf, rice?: RiceBuy) {
  const goods = plainGoods(d)
  const avg = Math.round(goods.reduce((n, g) => n + (stock[g.id] ?? 0), 0) / Math.max(1, goods.length))
  const buy: Stock = {}
  let cost = 0
  for (const g of goods) {
    const line = orderLine(g, avg - (stock[g.id] ?? 0), stock[g.id] ?? 0, price, rice)
    if (!line) continue
    buy[line.id] = line.n
    cost += line.cost
  }
  return { buy, cost, avg }
}

/** 各補 n: n more of every good, as much of it as there's room for (none of what's full; item 2024: nor of the dear ones) */
export function eachOrder(d: Dish, n: number, stock: Stock = {}, price: PriceOf = costOf, rice?: RiceBuy) {
  const buy: Stock = {}
  let cost = 0
  for (const g of plainGoods(d)) {
    const line = orderLine(g, n, stock[g.id] ?? 0, price, rice)
    if (!line) continue
    buy[line.id] = line.n
    cost += line.cost
  }
  return { buy, cost }
}

/** (item 2021) what's asked for a dearer rice (or less, for a cheaper one): twice what it costs more. A plain bowl's price stays what it's always been */
export const RICE_MARKUP = 2
/** what to ask for a dish on the menu: the food's own price plus a little for what goes on it (at the grill: the
 * price list is a mid-range Taipei robata's), or, for something without a price of its own, three times its cost. (Item 2021) `rice`: what the rice in it is */
export const menuPrice = (d: Dish, p: Part, rice?: RiceMix) => {
  const it = findItem(d, p.id)
  if (!it?.price) return suggestPrice(partCost(d, p, rice))
  // (item 2024: one named for how it's made has the salt in its price, and with nothing else on it that's what it sells for, as it's written)
  const own = besidesWay(p.id, p.dabs)
  if (own) return own.length ? onYenGrid(it.price + own.reduce((n, k) => n + SEASON_COST[k as Seasoning], 0) * 3) : it.price
  // (item 1738: on the menu's ¥10 grid, as an Osaka menu's prices are; it was NT$5)
  return onYenGrid(it.price + p.dabs.reduce((n, k) => n + SEASON_COST[k as Seasoning], 0) * 3 + riceMore(d, p.id, rice) * RICE_MARKUP)
}
/** (item 2021) a bowl of plain rice had with the dishes (data/sides): what it's sold for, and what it costs, of this rice */
export const bowlPrice = (rice?: RiceMix) => { const more = riceExtra(RICE_SIDE.id, rice); return more ? onYenGrid(RICE_SIDE.price + more * RICE_MARKUP) : RICE_SIDE.price }
export const bowlCost = (rice?: RiceMix) => costOf(FOOD_BY_ID.get(RICE_STOCK) ?? { price: 0 }) + riceExtra(RICE_SIDE.id, rice)
