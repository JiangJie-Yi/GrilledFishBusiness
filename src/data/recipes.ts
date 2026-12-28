// 研發菜單: each shop starts with nothing on its menu. With the shop closed the owner tries things out — at the
// grill, a food with this or that on it (salt on corn is 鹽烤玉米, soy brushed on it 醬刷玉米…) — and what's been tried can be put on the menu at a price of the owner's choosing, alone or made up into
// a set. Customers only order what's on the menu.

import type { Lang } from './i18n'
import type { Dish, MenuItem } from './menu'
import { KITCHEN_IDS } from './kitchenDishes'
import { onYenGrid, yen } from './osaka'
import { specialItem } from './specialFish'

export type Seasoning = 'salt' | 'soy' | 'milk' | 'peanut' | 'miso' | 'wasabi' | 'shichimi' | 'yuzu' | 'lemon'
/** at the grill: salt and soy, the Taiwanese condensed milk and peanut powder, and what a Japanese yakitori counter
 * keeps besides — miso, wasabi, shichimi, yuzu kosho, and lemon to squeeze */
export const SEASONINGS: Seasoning[] = ['salt', 'soy', 'milk', 'peanut', 'miso', 'wasabi', 'shichimi', 'yuzu', 'lemon']

/** one dish as it's cooked: a food and what goes on it */
export type Part = { id: string; dabs: Seasoning[]; name: string; ja: string }
/** a dish on the menu, or a set of them */
export type Entry = { key: string; shop: string; name: string; ja: string; price: number; parts: Part[]
  /** (item 1858) priced by the player themselves: the auto-run leaves it be */
  own?: true
  /** (item 1858) moved by the auto-run (game/money/autoPrice): to how much of the going price, and on which day */
  auto?: { at: number; day: number } }

/** most dishes (and sets) a menu holds */
export const MENU_MAX = 40
/** fewest on the menu before the shop can open (item 617, the owner's: twenty, white rice and miso soup not counted, spread evenly over
 * the four kinds: game/menuMix) */
export const MENU_MIN: Record<string, number> = { grilledfish: 20 }
/** (item 1673, the owner's 「菜單自動生成從原本的20改成一次就生成40樣」) how many dishes the cooks work out at once when the menu's made for
 * the shop (the second chef's 一鍵生成, the auto-run's): the whole menu, its 40 (it was the 20 it needs to open) */
export const MENU_MAKE = MENU_MAX

/**
 * What a portion's seasoning costs: a pinch of salt next to nothing, a brush of soy glaze a little more, peanut powder (with sugar) more,
 * condensed milk most. (Item 1738: in yen, at what an Osaka kitchen pays its wholesaler for them (業務用: a kilo of salt ¥150, a litre of
 * soy ¥400, a tube of wasabi ¥300 for about a dozen dabs...), in the books' NT$.)
 */
export const SEASON_COST: Record<Seasoning, number> = Object.fromEntries(Object.entries({
  salt: 5, soy: 10, peanut: 15, milk: 20, miso: 15, wasabi: 25, shichimi: 10, yuzu: 20, lemon: 15,
}).map(([k, v]) => [k, yen(v)])) as Record<Seasoning, number>
export const SEASON_NAME: Record<Lang, Record<Seasoning, string>> = {
  zh: { salt: '鹽', soy: '醬油', milk: '煉乳', peanut: '花生粉', miso: '味噌', wasabi: '山葵', shichimi: '七味粉', yuzu: '柚子胡椒', lemon: '檸檬' },
  ja: { salt: '塩', soy: '醤油', milk: '練乳', peanut: 'きな粉', miso: '味噌', wasabi: 'わさび', shichimi: '七味', yuzu: '柚子胡椒', lemon: 'レモン' },
  en: { salt: 'salt', soy: 'soy', milk: 'condensed milk', peanut: 'peanut powder', miso: 'miso', wasabi: 'wasabi', shichimi: 'shichimi', yuzu: 'yuzu kosho', lemon: 'lemon' },
}

/** the seasonings that went on, in a fixed order (what makes it one recipe or another) */
export const signature = (dabs: Partial<Record<string, number>> | Seasoning[] | undefined): Seasoning[] =>
  Array.isArray(dabs) ? SEASONINGS.filter((k) => dabs.includes(k)) : SEASONINGS.filter((k) => (dabs?.[k] ?? 0) > 0)
export const recipeKey = (id: string, dabs: Seasoning[]) => (dabs.length ? `${id}|${dabs.join('+')}` : id)
/** a menu entry's dish, whatever order its seasonings were put in (item 470: miso and soy, soy and miso, the one dish) */
export const dishOf = (e: { parts: { id: string; dabs: Seasoning[] }[] }) => e.parts.map((p) => recipeKey(p.id, signature(p.dabs))).join('&')
/** a menu with each dish on it once, the first of them kept */
export const oneOfEach = <E extends { parts: { id: string; dabs: Seasoning[] }[] }>(list: readonly E[]): E[] =>
  list.filter((e, i) => list.findIndex((o) => dishOf(o) === dishOf(e)) === i)

// what such a dish is called in Taiwan, where it has a name of its own
const SPECIAL: Record<string, Partial<Record<string, string>>> = {
  GrilledCorn: { soy: '醬刷玉米', salt: '鹽烤玉米', milk: '奶香烤玉米', 'soy+peanut': '醬刷花生玉米' },
  Onigiri: { soy: '醬油烤飯糰', salt: '鹽烤飯糰', miso: '味噌烤飯糰' },
  Buri: { soy: '照燒鰤魚', miso: '味噌燒鰤魚' },
  Salmon: { soy: '照燒鮭魚', miso: '味噌燒鮭魚' },
  Gindara: { soy: '照燒銀鱈', miso: '西京味噌燒銀鱈' },
  Saury: { 'salt+lemon': '鹽烤秋刀魚佐檸檬' },
  Hokke: { salt: '鹽烤花魚一夜干' },
  NetMochi: { '': '網烤年糕', soy: '醬油烤年糕', milk: '煉乳烤年糕', peanut: '花生年糕', 'milk+peanut': '花生煉乳年糕' },
  BloodCake: { peanut: '花生米血', soy: '醬烤米血', 'soy+peanut': '醬烤花生米血' },
  SweetPotato: { milk: '煉乳烤地瓜', peanut: '花生烤地瓜' },
  Squid: { soy: '醬烤魷魚', salt: '鹽烤魷魚' },
  GrilledShiitake: { soy: '醬烤香菇', salt: '鹽烤香菇' },
  Sausage: { peanut: '花生香腸' },
  Potato: { milk: '奶油馬鈴薯', salt: '鹽烤馬鈴薯' },
}

/**
 * (item 2024) The dishes named for how they're made (踊串, 大とろいわし, えび巻串; the lobster and the kinki, salt-grilled as they always are): salted, they go by their own name with nothing
 * before it (大肥沙丁魚, not 鹽烤大肥沙丁魚), the salt in what they're sold for, and their price what's written for them (¥1,628), off the menu's ¥10 grid. `else`: what's said of one made some other way,
 * where its name says salt
 */
export const HOUSE_WAY: Readonly<Record<string, { way: Seasoning; else?: { zh: string; ja: string; en: string } }>> = {
  IseEbi: { way: 'salt' }, Kinki: { way: 'salt' }, ToroIwashi: { way: 'salt' }, EbiMaki: { way: 'salt' },
  OdoriAyu: { way: 'salt', else: { zh: '香魚踊串', ja: '鮎の踊り串', en: 'Dancing Ayu' } },
}
/** (item 2024) the five of them, for the second chef to be asked to try (data/chefTalk's `newChip`) */
export const HOUSE_DISHES = Object.keys(HOUSE_WAY)
/** those of them the kitchen's not tried yet, by its notes */
export const houseLeft = (notes: Readonly<Record<string, { tries: readonly unknown[] } | undefined>>) => HOUSE_DISHES.filter((id) => !notes[id]?.tries.length)
/** what's put on after, at the table: a dish named for its own way keeps its name with these (大肥沙丁魚佐檸檬); with soy or miso on it it's another dish */
const AT_TABLE: ReadonlySet<Seasoning> = new Set(['wasabi', 'shichimi', 'yuzu', 'lemon'])
/** of one made its own way, what else is on it (none: just its name); null: it isn't one of them, or isn't made so */
export const besidesWay = (id: string | undefined, dabs: readonly Seasoning[]): Seasoning[] | null => {
  const own = id === undefined ? undefined : HOUSE_WAY[id]
  if (!own || !dabs.includes(own.way)) return null
  const rest = dabs.filter((k) => k !== own.way)
  return rest.every((k) => AT_TABLE.has(k)) ? rest : null
}
/** (item 2024) the seasonings one's made with when it's left to the cooks: its own way with them */
export const withWay = (id: string, dabs: readonly Seasoning[]): Seasoning[] => {
  const own = HOUSE_WAY[id]
  return signature(own && !dabs.includes(own.way) ? [own.way, ...dabs] : [...dabs])
}

/** a food's English name without a "Grilled" of its own (Grilled Mochi, Grilled Corn), nor a seasoning it's named for
 * that the dish's name already says (Soy Onigiri, made with soy): the dish's name puts them in, and it said them twice */
const bareEn = (en: string, dabs: Seasoning[] = []) => {
  const bare = en.replace(/^grilled\s+/i, '')
  const lead = bare.match(/^(\w+)\s+(.+)$/)
  return lead && dabs.some((k) => SEASON_NAME.en[k].toLowerCase() === lead[1].toLowerCase()) ? lead[2] : bare
}
/** (item 1599) a food's Japanese name without a 焼き of its own (人参焼き, 焼きなす: named grilled already); the dish's name puts it in, and
 * it said it twice (焼き人参焼き, 塩焼き焼きなす) */
const bareJa = (ja: string) => ja.replace(/^焼き|焼き$/, '') || ja

/**
 * The name of a food cooked this way: 鹽烤 / 醬烤 before it (salt, soy), and 佐花生粉 / 淋煉乳 after it for what's
 * put on to finish, unless the dish has a name of its own; with nothing on it, 烤 and the food. Elsewhere than the
 * grill it's just the dish. (What's bought in is the bare food: 玉米, not 烤玉米.)
 */
export function partName(item: { name: string; ja?: string; en?: string }, short: string, id: string, dabs: Seasoning[], lang: Lang,
  kind: 'grill' | 'plain' = 'grill') {
  // (item 2024: one named for how it's made, made so: its own name, and what else is on it)
  const own = kind === 'grill' ? besidesWay(id, dabs) : null
  if (own) {
    if (lang === 'ja') return (item.ja ?? item.name) + (own.length ? ` ${own.map((k) => SEASON_NAME.ja[k]).join('・')}添え` : '')
    if (lang === 'en') return (item.en ?? item.name) + (own.length ? ` with ${own.map((k) => SEASON_NAME.en[k]).join(' & ')}` : '')
    return item.name + (own.length ? '佐' + own.map((k) => SEASON_NAME.zh[k].replace(/粉$/, '')).join('・') : '')
  }
  const other = HOUSE_WAY[id]?.else
  if (other) short = other.zh
  const ja = other?.ja ?? item.ja ?? item.name
  const en = other?.en ?? item.en ?? item.name
  // (a dish made off the fire (items 461, 469: at the stove, in the fryer, at the board) is named as it is, 玉子燒 and Fries, beside the
  // grilled ones on a grill's menu: not 烤玉子燒, Grilled fries)
  if (kind === 'plain' || KITCHEN_IDS.has(id)) return lang === 'ja' ? ja : lang === 'en' ? en : item.name
  // (in English: what went on it, then grilled, then the food: "Salt & soy grilled saury", "Grilled corn")
  if (lang === 'en') {
    const how = dabs.map((k) => SEASON_NAME.en[k]).join(' & ')
    return how ? `${how[0].toUpperCase()}${how.slice(1)} grilled ${bareEn(en, dabs).toLowerCase()}` : `Grilled ${bareEn(en).toLowerCase()}`
  }
  // (in Japanese: what went on it, 焼き, then the food (塩・醤油焼き秋刀魚); a food named grilled already as it is with nothing on it (人参焼き,
  // 焼きなす), and with something on it the food alone after the 焼き (塩焼き人参, 醤油焼きなす))
  if (lang === 'ja') {
    const bare = bareJa(ja)
    if (!dabs.length) return bare !== ja ? ja : '焼き' + ja
    return dabs.map((k) => SEASON_NAME.ja[k]).join('・') + '焼き' + bare
  }
  const sig = dabs.join('+')
  const special = SPECIAL[id]?.[sig]
  if (special) return special
  if (!dabs.length) return '烤' + short
  const head = dabs.includes('soy') && dabs.includes('salt') ? '鹽醬烤' : dabs.includes('miso') ? '味噌烤' : dabs.includes('soy') ? '醬烤'
    : dabs.includes('salt') ? '鹽烤' : '烤'
  let name = head + short
  if (dabs.includes('peanut')) name += '佐花生粉'
  if (dabs.includes('milk')) name += '淋煉乳'
  // (what's added at the table, after: 佐山葵, 佐七味, 佐柚子胡椒, 佐檸檬)
  const after = ([['wasabi', '山葵'], ['shichimi', '七味'], ['yuzu', '柚子胡椒'], ['lemon', '檸檬']] as const).filter(([k]) => dabs.includes(k)).map(([, w]) => w)
  if (after.length) name += '佐' + after.join('・')
  return name
}

/**
 * A dish's English name, for the small line down its menu tag: how it's grilled, the food, and what it's served
 * with (Salt & Soy Grilled Saury with Wasabi & Lemon).
 */
export function partEn(en: string | undefined, dabs: Seasoning[], kind: 'grill' | 'plain' = 'grill', id?: string) {
  if (!en) return undefined
  // (as partName: a dish off the fire as it is)
  if (kind === 'plain' || (id !== undefined && KITCHEN_IDS.has(id))) return en
  // (item 2024: nor "Salt Grilled" before one named for how it's made)
  const own = besidesWay(id, dabs), after_ = (k: Seasoning) => (k === 'yuzu' ? 'Yuzu Kosho' : SEASON_NAME.en[k][0].toUpperCase() + SEASON_NAME.en[k].slice(1))
  if (own) return en + (own.length ? ' with ' + own.map(after_).join(' & ') : '')
  en = bareEn((id !== undefined && HOUSE_WAY[id]?.else?.en) || en, dabs)
  const W: Record<string, string> = { salt: 'Salt', soy: 'Soy', miso: 'Miso', milk: 'Condensed Milk', peanut: 'Peanut',
    wasabi: 'Wasabi', shichimi: 'Shichimi', yuzu: 'Yuzu Kosho', lemon: 'Lemon' }
  const head = (['salt', 'soy', 'miso'] as const).filter((k) => dabs.includes(k)).map((k) => W[k])
  const glaze = (['milk', 'peanut'] as const).filter((k) => dabs.includes(k)).map((k) => W[k])
  const after = (['wasabi', 'shichimi', 'yuzu', 'lemon'] as const).filter((k) => dabs.includes(k)).map((k) => W[k])
  const withs = [...glaze, ...after]
  return `${head.length ? head.join(' & ') + ' ' : ''}Grilled ${en}${withs.length ? ' with ' + withs.join(' & ') : ''}`
}

/** (item 1938, the owner's 「菜單沒英語系」) a dish's English name as a menu writes it under its section's name: the food, and what goes on it for the smaller words after it (Salmon, "salt & lemon");
 * a dish made off the fire as it is */
const NOTE_EN: Record<Seasoning, string> = { ...SEASON_NAME.en, milk: 'milk', peanut: 'peanut', yuzu: 'yuzu' }
export function menuEn(en: string, dabs: Seasoning[], id?: string): { en: string; note: string } {
  if (id !== undefined && KITCHEN_IDS.has(id)) return { en, note: '' }
  // (item 2024: one named for how it's made as it's named, or by its other name (Dancing Ayu, under the grill's own heading, not Salt-Grilled again))
  const own = besidesWay(id, dabs), other = id === undefined ? undefined : HOUSE_WAY[id]?.else
  if (own && !other) return { en, note: own.map((k) => NOTE_EN[k]).join(' & ') }
  if (other) en = other.en
  // (a rice ball's a rice ball whatever's brushed on it (Soy Onigiri, with miso))
  return { en: bareEn(en, ['soy', ...dabs]), note: signature(dabs).map((k) => NOTE_EN[k]).join(' & ') }
}
/** a menu entry's: a set's foods one after another, nothing said of what's on each */
export function entryEn(d: Dish, e: { parts: readonly Part[] }): { en: string; note: string } {
  const each = e.parts.map((p) => menuEn(findItem(d, p.id)?.en ?? p.name, p.dabs, p.id))
  return each.length === 1 ? each[0] : { en: each.map((x) => x.en).join(' + '), note: '' }
}

/** the food or bowl a part is cooked from, wherever it's listed */
export const findItem = (d: Dish, id: string): (MenuItem | Dish['bases'][number]) | undefined =>
  d.items.find((x) => x.id === id) ?? d.bases.find((b) => b.id === id) ?? (specialItem(id) as MenuItem | undefined)

/** a good price for something that costs this much to make: about three times over, on the menu's ¥10 grid (item 1738; it was NT$5), ¥50
 * the least */
export const suggestPrice = (cost: number) => Math.max(yen(50), onYenGrid(cost * 3))
