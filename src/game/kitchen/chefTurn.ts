/**
 * (Item 2028, its second part, the owner's 「這個有BUG，假設是我手動key字，他不會有反應。」) What the second cook does about what he's told (./chefChat's `understand`): he keeps in mind the
 * dish they're on (the one he's just offered, just made, or that was named), so 「好」, 「上架」, 「換一個」, 「貴一點」 are about that one; a dish goes on the menu, comes off it or is priced
 * at a word, with the shop shut only (the owner's 「營業期間，上架與下架及改價位是不允的」, item 1917): open, it's kept till it's shut, and brought out again then; a full menu, he
 * names its worst seller and asks whether it makes way. Nothing here changes anything: app/domains/chef does it.
 */
import { RATE, PLACES, currencyNow, inCurrency, type Currency } from '@/data/currency'
import { KITCHEN_DISHES, KITCHEN_IDS } from '@/data/kitchenDishes'
import type { Dish } from '@/data/menu'
import { MENU_MIN, signature, type Entry, type Seasoning } from '@/data/recipes'
import { bestDabs, expectedTaste, type Intent, type Said, type Sum } from './chefChat'
import { counted, menuMix } from './menuMix'
import { trialIdeas } from './research'
import { PAIRING, PAIRING_DEFAULT } from './taste'

export type DishSaid = { id: string; dabs: Seasoning[] }
/** the dish they're on: offered (「要做嗎？」), made and tasted (its card out, at the price asked for it), or one on the menu */
export type About = DishSaid & { as: 'offer' | 'made' | 'menu'; price?: number }
/** what he's waiting for a yes to: the worst seller making way for it; a dish that came out poorly seasoned another way */
export type Ask = { kind: 'swap'; out: string; dish: DishSaid; price?: number } | { kind: 'retune'; dish: DishSaid }
export type Memo = { about: About | null; ask: Ask | null; passed: readonly string[] }
export const NEW_MEMO: Memo = { about: null, ask: null, passed: [] }

/** the shop as he knows it */
export type ShopNow = {
  dish: Dish
  /** customers in: the menu's looked at, not changed, and he's cooking for them */
  open: boolean
  menu: readonly Entry[]
  max: number
  /** what a dish is called, whichever order its seasonings come in: one name, one dish */
  nameOf: (x: DishSaid) => string
  /** the dishes tried, by what they're called */
  tried: ReadonlySet<string>
  /** how many of each on the menu were ordered lately, by its key */
  sold: Readonly<Record<string, number>>
}

export type Deed =
  /** cook it (the seasoning his own choice, null), and with `put`, ask to put it on the menu when it's done */
  | { do: 'make'; id: string; dabs: Seasoning[] | null; put?: boolean }
  /** cook n of his own choosing */
  | { do: 'batch'; n: number }
  /** (item 2024) the house's new dishes, those not tried yet: so many of them (null: all) */
  | { do: 'fresh'; n: number | null }
  | { do: 'retune'; dish: DishSaid; dabs: Seasoning[] | null }
  /** another idea, said and not made yet */
  | { do: 'offer' }
  | { do: 'putOn'; dish: DishSaid; price?: number }
  | { do: 'askSwap'; out: string; dish: DishSaid; price?: number }
  | { do: 'swap'; out: string; dish: DishSaid; price?: number }
  | { do: 'already'; key: string }
  | { do: 'takeOff'; key: string }
  | { do: 'price'; key: string; to: Sum | null; step: -1 | 0 | 1 }
  /** one made and not on the menu yet: what it's to be put on at */
  | { do: 'askPrice'; dish: DishSaid; to: Sum | null; step: -1 | 0 | 1 }
  | { do: 'howMuch'; key: string | null; dish: DishSaid }
  | { do: 'notOn'; dish: DishSaid }
  /** which one? (`keys`, those it could be) */
  | { do: 'which'; of: 'putOn' | 'takeOff' | 'price' | 'howMuch' | 'dish'; keys: string[] }
  | { do: 'sales'; end: 'best' | 'worst'; key: string | null; n: number }
  | { do: 'undo' }
  /** kept till the shop's shut, then done (a dish cooked) or its card brought out again (the menu's) */
  | { do: 'later'; deed: Deed }
  /** the rest, as it's always been: a food, a kind of food, the stock, a whole menu, a chat */
  | { do: 'answer'; intent: Intent }

/** a card under his words pressed (ui/panels/ChefCard): done (上架, 換掉, 下架, 改價), its price a step up or down, seasoned another way, another dish, taken back */
export type CardAct = { a: 'do' } | { a: 'price'; price: number } | { a: 'retune' } | { a: 'another' } | { a: 'undo' }

/** the menu's dish of that name (a set by its own key) */
export const onMenuAs = (shop: Pick<ShopNow, 'menu' | 'nameOf'>, x: Said | DishSaid): Entry | undefined =>
  shop.menu.find((e) => 'key' in x && e.key === x.key) ?? (x.dabs === null ? undefined : shop.menu.find((e) => e.parts.length === 1 && shop.nameOf(e.parts[0]) === shop.nameOf(x as DishSaid)))

/**
 * The dish on the menu that sells worst: the fewest ordered lately, the least good of those (`coming`, what would take its place: not one the menu couldn't open without). Not the white rice and the miso
 * soup, which every customer can have, nor a set.
 */
export function worstSeller(shop: Pick<ShopNow, 'dish' | 'menu' | 'sold'>, coming?: { id: string }): Entry | null {
  const min = MENU_MIN[shop.dish.id] ?? 1, was = menuMix(shop.menu, min).ok
  const can = shop.menu.filter((e) => e.parts.length === 1 && counted(e))
  const stands = can.filter((e) => !was || menuMix([...shop.menu.filter((x) => x !== e), ...(coming ? [{ parts: [coming] }] : [])], min).ok)
  const taste = (e: Entry) => expectedTaste(shop.dish, e.parts[0].id, e.parts[0].dabs)
  return [...(stands.length ? stands : can)].sort((a, b) => (shop.sold[a.key] ?? 0) - (shop.sold[b.key] ?? 0) || taste(a) - taste(b) || shop.menu.indexOf(b) - shop.menu.indexOf(a))[0] ?? null
}
/** and the one that sells best; null, nothing sold yet */
export const bestSeller = (shop: Pick<ShopNow, 'menu' | 'sold'>): Entry | null =>
  [...shop.menu].filter((e) => (shop.sold[e.key] ?? 0) > 0).sort((a, b) => (shop.sold[b.key] ?? 0) - (shop.sold[a.key] ?? 0))[0] ?? null

/** the same food another way: the best there is of it not tried yet (null: all of them have been, or it's served as it comes) */
export function nextWay(shop: Pick<ShopNow, 'dish' | 'nameOf' | 'tried'>, x: DishSaid): Seasoning[] | null {
  if (KITCHEN_IDS.has(x.id)) return null
  const now = shop.nameOf(x)
  return trialIdeas(shop.dish).filter((i) => i.id === x.id && shop.nameOf(i) !== now && !shop.tried.has(shop.nameOf(i))).sort((a, b) => b.taste - a.taste)[0]?.dabs ?? null
}

/** onto the menu: at once with room for it, else the worst seller first asked about; one never made is made first */
function putting(shop: ShopNow, x: DishSaid, price?: number): Deed {
  const there = onMenuAs(shop, x)
  if (there) return { do: 'already', key: there.key }
  if (!shop.tried.has(shop.nameOf(x))) return { do: 'make', id: x.id, dabs: x.dabs, put: true }
  if (shop.menu.length < shop.max) return { do: 'putOn', dish: x, ...(price ? { price } : {}) }
  const out = worstSeller(shop, x)
  return out ? { do: 'askSwap', out: out.key, dish: x, ...(price ? { price } : {}) } : { do: 'putOn', dish: x }
}
/** the menu isn't touched, and nothing's tried out, with customers in: kept till it's shut (what's only said or asked, now) */
const WAITS = new Set<Deed['do']>(['make', 'batch', 'fresh', 'retune', 'putOn', 'askSwap', 'swap', 'takeOff', 'price'])
const timed = (shop: ShopNow, deed: Deed): Deed => (shop.open && WAITS.has(deed.do) ? { do: 'later', deed } : deed)

/** what he does about it, and what he has in mind after (what he does with a dish sets the one they're on: app/domains/chef) */
export function deedOf(intent: Intent, memo: Memo, shop: ShopNow): { deed: Deed; memo: Memo } {
  const { about, ask } = memo
  const next = (deed: Deed, m: Partial<Memo> = {}) => ({ deed: timed(shop, deed), memo: { ...memo, ask: null, ...m } })
  /** the dish said, or the one they're on */
  const which = (what: Said | null, of: 'takeOff' | 'price' | 'howMuch'): { entry?: Entry; dish?: DishSaid; deed?: Deed } => {
    if (!what) {
      if (!about) return { deed: { do: 'which', of, keys: [] } }
      return { entry: onMenuAs(shop, about), dish: about }
    }
    const entry = onMenuAs(shop, what)
    if (entry) return { entry, dish: entry.parts[0] }
    if (what.dabs) return { dish: { id: what.id, dabs: what.dabs } }
    // (a food by itself, 「銀鱈下架」: the one dish of it there is, or which of them)
    if (about?.id === what.id) return { entry: onMenuAs(shop, about), dish: about }
    const all = shop.menu.filter((e) => e.parts.length === 1 && e.parts[0].id === what.id)
    if (all.length > 1) return { deed: { do: 'which', of, keys: all.map((e) => e.key) } }
    return all.length ? { entry: all[0], dish: all[0].parts[0] } : { dish: { id: what.id, dabs: [] } }
  }
  switch (intent.kind) {
    case 'yes':
      if (ask?.kind === 'swap') return next({ do: 'swap', out: ask.out, dish: ask.dish, ...(ask.price ? { price: ask.price } : {}) })
      if (ask?.kind === 'retune') return next({ do: 'retune', dish: ask.dish, dabs: null })
      if (about?.as === 'offer') return next({ do: 'make', id: about.id, dabs: about.dabs })
      if (about?.as === 'made') return next(putting(shop, about, about.price))
      return next({ do: 'answer', intent: { kind: 'makeWhat' } })
    case 'another': {
      const passed = about && !memo.passed.includes(shop.nameOf(about)) ? [...memo.passed, shop.nameOf(about)] : memo.passed
      // (he's just made one: the next one made; one only talked of, or what else there is asked: another idea)
      return next(about?.as === 'made' && !intent.ask && !ask ? { do: 'batch', n: 1 } : { do: 'offer' }, { passed })
    }
    case 'again':
      return next(about ? { do: 'make', id: about.id, dabs: about.dabs } : { do: 'answer', intent: { kind: 'makeWhat' } })
    case 'retune':
      return next(about ? { do: 'retune', dish: about, dabs: intent.dabs } : { do: 'which', of: 'dish', keys: [] })
    case 'putOn': {
      const what = intent.what
      if (!what) return next(about ? putting(shop, about, about.price) : { do: 'which', of: 'putOn', keys: [] })
      const there = onMenuAs(shop, what)
      if (there) return next({ do: 'already', key: there.key })
      if (what.dabs) return next(putting(shop, { id: what.id, dabs: what.dabs }))
      return next(about?.id === what.id ? putting(shop, about, about.price) : { do: 'make', id: what.id, dabs: null, put: true })
    }
    case 'takeOff': {
      const w = which(intent.what, 'takeOff')
      return next(w.deed ?? (w.entry ? { do: 'takeOff', key: w.entry.key } : { do: 'notOn', dish: w.dish! }))
    }
    case 'price': {
      const w = which(intent.what, 'price'), { to, step } = intent
      if (w.deed) return next(w.deed)
      if (w.entry) return next({ do: 'price', key: w.entry.key, to, step })
      return next(about?.as === 'made' && shop.nameOf(about) === shop.nameOf(w.dish!) ? { do: 'askPrice', dish: about, to, step } : { do: 'notOn', dish: w.dish! })
    }
    case 'howMuch': {
      const w = which(intent.what, 'howMuch')
      return next(w.deed ?? { do: 'howMuch', key: w.entry?.key ?? null, dish: w.dish! })
    }
    case 'sales': {
      const e = intent.end === 'best' ? bestSeller(shop) : worstSeller(shop)
      return next({ do: 'sales', end: intent.end, key: e?.key ?? null, n: e ? shop.sold[e.key] ?? 0 : 0 })
    }
    case 'undo': return next({ do: 'undo' })
    case 'make': return next({ do: 'make', id: intent.id, dabs: intent.dabs })
    case 'batch': return next({ do: 'batch', n: intent.n })
    case 'fresh': return next(intent.ask ? { do: 'answer', intent } : { do: 'fresh', n: intent.n ?? null })
    default: return next({ do: 'answer', intent })
  }
}

/** a sum in the money shown as the books keep it (NT$ to the whole, the rest to the cent: ui/panels/Notebook's fromShown) */
export const booksOf = (v: number, cur: Currency = currencyNow()) => (cur === 'NTD' ? Math.round(v) : Math.round(v * RATE[cur] * 100) / 100)
/** a price a step up or down, on round sums of the money shown: ¥50, NT$10, a quarter */
export const PRICE_STEP: Record<Currency, number> = { NTD: 10, JPY: 50, USD: 0.25 }
export function stepped(price: number, dir: -1 | 1, cur: Currency = currencyNow()) {
  const p = 10 ** PLACES[cur], v = Math.round(inCurrency(price, cur) * p) / p, s = PRICE_STEP[cur]
  const to = dir > 0 ? (Math.floor(v / s + 1e-6) + 1) * s : (Math.ceil(v / s - 1e-6) - 1) * s
  return booksOf(Math.max(s, Math.round(to * p) / p), cur)
}
/** what a price said comes to, from what it is now: the sum in its own money, or about a tenth dearer or cheaper on a round sum (a step at least) */
export function priceSaid(now: number, to: Sum | null, step: -1 | 0 | 1, cur: Currency = currencyNow()): number {
  if (to) return booksOf(to.n, to.cur ?? cur)
  if (!step) return now
  const one = stepped(now, step, cur), s = PRICE_STEP[cur], tenth = booksOf(Math.round((inCurrency(now, cur) * (1 + step / 10)) / s) * s, cur)
  return step > 0 ? Math.max(one, tenth) : Math.max(booksOf(s, cur), Math.min(one, tenth))
}

/**
 * Why it came out as it did, in one: a seasoning that suits the food or doesn't, too many of them, better with something on it, the fire a little off; and beside it, salty (two of the salt, the soy and
 * the miso together). A dish off the fire, by how it's made
 */
export type Why = { say: 'suits' | 'steady' | 'clash' | 'crowded' | 'plain' | 'bare' | 'heat' | 'crisp' | 'neat' | 'off'; k?: Seasoning; salty: boolean }
export function whyOf(d: Dish, x: DishSaid, taste: number | null): Why {
  const exp = expectedTaste(d, x.id, x.dabs), short = taste !== null && taste < exp - 8
  if (KITCHEN_IDS.has(x.id)) {
    const at = KITCHEN_DISHES.find((k) => k.id === x.id)?.station
    return { say: short ? 'off' : at === 'fryer' ? 'crisp' : at === 'board' ? 'neat' : 'heat', salty: false }
  }
  const dabs = signature(x.dabs), salty = dabs.filter((k) => k === 'salt' || k === 'soy' || k === 'miso').length > 1
  const by = dabs.map((k) => ({ k, w: PAIRING[k][x.id] ?? PAIRING_DEFAULT[k] })).sort((a, b) => b.w - a.w)
  if (dabs.length > 2) return { say: 'crowded', salty }
  const worst = by[by.length - 1]
  if (worst && worst.w < 0) return { say: 'clash', k: worst.k, salty }
  if (short) return { say: 'off', salty }
  if (!by.length) { const k = bestDabs(d, x.id)[0]; return k ? { say: 'bare', k, salty } : { say: 'plain', salty } }
  return { say: by[0].w >= 12 ? 'suits' : 'steady', k: by[0].k, salty }
}
