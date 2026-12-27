// The dishes made off the fire (items 461, 469, 470, the owner's, 2026-11-21: 「需要蛋有蛋料理，蛋花湯、玉子燒、蛋包飯等等..」「以及飯糰多手卷，也需
// 要蛋」「料理台在增加油炸台，可以炸薯條、天婦羅」「菜單在整合一下」): made at the work counter's gas stove (in its frying pan, its square
// tamagoyaki pan or a little pot), in the fryer's basket, or at the rice-ball board; what each is called, what it sells for, how long it
// takes, and what it uses beside its own food (eggs, frying oil, nori: game/supplies' GARNISH); and the menu's sections, as a real
// grilled-fish shop's menu has them (焼き物, 揚げ物, 玉子料理, ご飯もの, 汁物, 飲み物).
import type { Lang } from './i18n'
import type { MenuItem } from './menu'
import { yen } from './osaka'

/** where a dish is made */
export type Station = 'stove' | 'fryer' | 'board'
/** what it's made in: the frying pan, the square tamagoyaki pan, a little pot (on the stove); the fryer's basket; the board */
export type Cookware = 'fry' | 'square' | 'pot' | 'basket' | 'board'
export type KitchenDish = MenuItem & {
  station: Station
  ware: Cookware
  /** how long it takes at its station, the game's seconds (a middling cook's; in the grill's time, as its fish are: the first evening's
   * times, a real kitchen's, kept those waiting for one at their places long after their fish was eaten, the bench 4.3 deep. Item 1965: the
   * two pans', stood over from first to last, now about a mackerel's on the fire, from 30 and 35: with one cook in, as for more than seven
   * hours of a night, nine orders lay in their stores the 27 minutes he was at one of them) */
  cookS: number
  /** what it uses besides its own food, a portion each: eggs, frying oil (a portion's share of the fryer's), sheets of nori */
  eggs: number
  oil: number
  nori: number
  /** (item 1362) and the tempura's: shiso leaves, and its batter's portion of tempura flour */
  shiso?: number
  batter?: number
  /** (item 1362) the seconds it's got ready at the board first, before its station, a portion's (the game's, as `cookS`): the potato peeled
   * and cut into sticks; the sweet potato sliced, the prawn and the slices and the leaves dipped in the batter */
  prepS?: number
}

export const KITCHEN_DISHES: KitchenDish[] = [
  // (玉子料理: the rolled omelette, three eggs beaten with dashi, rolled up layer on layer in the square pan)
  { id: 'Tamagoyaki', name: '玉子燒', ja: '玉子焼き', en: 'Tamagoyaki', price: yen(640), kcal: 180, station: 'stove', ware: 'square', cookS: 16, eggs: 3, oil: 0, nori: 0 },
  // (ご飯もの: omurice, the fried chicken rice wrapped in two eggs' omelette in the frying pan, ketchup over it; the hand roll at the board)
  { id: 'Omurice', name: '蛋包飯', ja: 'オムライス', en: 'Omurice', price: yen(880), kcal: 650, station: 'stove', ware: 'fry', cookS: 18, eggs: 2, oil: 0, nori: 0 },
  { id: 'HandRoll', name: '手卷', ja: '手巻き寿司', en: 'Hand Roll', price: yen(380), kcal: 200, station: 'board', ware: 'board', cookS: 12, eggs: 1, oil: 0, nori: 1 },
  // (汁物: egg-drop soup, dashi brought up in the little pot and an egg drizzled in)
  { id: 'EggDropSoup', name: '蛋花湯', ja: 'かき玉汁', en: 'Egg-drop Soup', price: yen(300), kcal: 60, station: 'stove', ware: 'pot', cookS: 15, eggs: 1, oil: 0, nori: 0 },
  // (揚げ物: chips and tempura in the fryer. Item 1362, the owner's 「薯條應該是經由馬鈴薯再切?!」「天婦羅是複合式，應該不是這樣整個塞成一項，
  // 這樣很像食譜餐點」: made from what the shop keeps, not bought in ready (frozen fries, a pack of tempura's makings): the fries a potato
  // peeled and cut into sticks at the board; the tempura a small 盛り合わせ, a prawn, two slices of sweet potato (a quarter of one) and two
  // shiso leaves, each dipped in batter)
  { id: 'Fries', name: '薯條', ja: 'フライドポテト', en: 'Fries', price: yen(430), kcal: 380, station: 'fryer', ware: 'basket', cookS: 24, eggs: 0, oil: 1, nori: 0,
    madeOf: { Potato: 1 }, prepS: 8 },
  { id: 'Tempura', name: '天婦羅', ja: '天ぷら', en: 'Tempura', price: yen(880), kcal: 420, station: 'fryer', ware: 'basket', cookS: 30, eggs: 0, oil: 1, nori: 0,
    shiso: 2, batter: 1, madeOf: { ShrimpSkewer: 1, 'cut:SweetPotato': 1 }, prepS: 10 },
  // (小菜 (item 1673, the owner's 「菜單新增毛豆之類的小菜，給客人道歉時可用，就不用主菜了」): the little cold plates an izakaya puts out
  // at once, made ready ahead and only set on a plate at the board: salted edamame (boiled and frozen, thawed in the fridge), chilled silken
  // tofu with its spring onion, bonito flakes and ginger, and three pickles. A few seconds' work each, cheaper than any main dish (game/
  // kitchen/sideDish's capSides keeps them so on the menu), and what the owner sends out to one kept waiting (game/guests/calmSide))
  { id: 'Edamame', name: '毛豆', ja: '枝豆', en: 'Edamame', price: yen(180), kcal: 120, station: 'board', ware: 'board', cookS: 5, eggs: 0, oil: 0, nori: 0 },
  { id: 'Hiyayakko', name: '冷豆腐', ja: '冷奴', en: 'Chilled Tofu', price: yen(180), kcal: 90, station: 'board', ware: 'board', cookS: 7, eggs: 0, oil: 0, nori: 0 },
  { id: 'Tsukemono', name: '日式漬物', ja: 'お新香', en: 'Pickles', price: yen(180), kcal: 30, station: 'board', ware: 'board', cookS: 5, eggs: 0, oil: 0, nori: 0 },
]
/** (item 1673) the small cold plates (小菜): the menu's own section, never dearer than a main dish, given to calm one kept waiting */
export const SIDE_IDS: ReadonlySet<string> = new Set(['Edamame', 'Hiyayakko', 'Tsukemono'])
export const KITCHEN_IDS: ReadonlySet<string> = new Set(KITCHEN_DISHES.map((d) => d.id))
export const kitchenDish = (id: string) => KITCHEN_DISHES.find((d) => d.id === id)

/** the menu's sections, in their order */
export type Section = 'grill' | 'side' | 'fried' | 'egg' | 'rice' | 'soup' | 'drink'
export const SECTIONS: { id: Section; zh: string; ja: string; en: string }[] = [
  { id: 'grill', zh: '烤物', ja: '焼き物', en: 'Grilled' },
  { id: 'side', zh: '小菜', ja: '小鉢', en: 'Small Plates' },
  { id: 'fried', zh: '炸物', ja: '揚げ物', en: 'Fried' },
  { id: 'egg', zh: '玉子・蛋料理', ja: '玉子料理', en: 'Egg Dishes' },
  { id: 'rice', zh: '飯物', ja: 'ご飯もの', en: 'Rice' },
  { id: 'soup', zh: '湯', ja: '汁物', en: 'Soup' },
  { id: 'drink', zh: '飲料', ja: '飲み物', en: 'Drinks' },
]
/** what's not in the grilled section: the rice (the grilled rice ball with the hand roll and the omurice, the bowl of rice), the soups, the
 * drinks, the new dishes by their kind */
const SECTION_OF: Record<string, Section> = {
  Tamagoyaki: 'egg', Omurice: 'rice', HandRoll: 'rice', Onigiri: 'rice', Rice: 'rice', EggDropSoup: 'soup', MisoSoup: 'soup',
  Fries: 'fried', Tempura: 'fried', Sake: 'drink', Edamame: 'side', Hiyayakko: 'side', Tsukemono: 'side',
}
/** which section of the menu a dish is in (anything grilled, and anything not named, in the grilled) */
export const sectionOf = (id: string): Section => SECTION_OF[id] ?? 'grill'
/** ids put in the menu's order: section by section, each section's in the order they came */
export const bySection = <T extends string>(ids: readonly T[]): T[] =>
  SECTIONS.flatMap((s) => ids.filter((id) => sectionOf(id) === s.id))
/** a dish's section's place in the menu's order (for sorting what's listed) */
export const sectionRank = (id: string) => SECTIONS.findIndex((s) => s.id === sectionOf(id))
/** a menu's entries put in its sections' order, each section's as they were (by the first of each entry's parts) */
export const entriesBySection = <E extends { parts: { id: string }[] }>(list: readonly E[]): E[] =>
  list.map((e, i) => ({ e, i, r: sectionRank(e.parts[0]?.id ?? '') })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.e)
export const sectionName = (s: Section, lang: Lang) => {
  const x = SECTIONS.find((v) => v.id === s)!
  return lang === 'ja' ? x.ja : lang === 'en' ? x.en : x.zh
}
