// (item 2032, the owner's 「有機會在市集採買到較划算or特殊的魚種，特殊魚貨可拿來料理自己吃(提升最大精神值)、烤給員工犒賞(提升親密值)、拿來當高級料理賣(當日限定)」) The rare
// fish the owner may come upon at the market: eight of them, none the shop sells or keeps otherwise. One is brought home at a time, whole, in ice; what's done with it is
// the player's to say that day (game/stock/specialCatch), and it's gone by the next. Each has its months at the market; the shop's first day is 4 December (game/world/
// clock's FIRST_DAY), so every month of the year has two at the least. The prices are a portion's, as a Tenma izakaya chalks the day's special up (tax in, data/osaka).
import type { Seasoning } from './menu'
import { yen } from './osaka'

type Said3 = { zh: string; ja: string; en: string }
export const SPECIAL_IDS = ['Threadfin', 'Tachiuo', 'Karasumi', 'Sakuradai', 'Amadai', 'TunaKama', 'Unagi', 'Kue'] as const
export type SpecialId = (typeof SPECIAL_IDS)[number]
export type SpecialFish = {
  id: SpecialId
  /** the fish; the dish it's sold as; and a line about it */
  name: Said3; dish: Said3; about: Said3
  /** how one's counted in Chinese, not being a whole fish (尾) */
  unit?: string
  /** the months (1..12) it's at the market, and that in words */
  months: readonly number[]; season: Said3
  /** what one weighs, the least and the most (kg), and the portions out of the least and the most */
  kg: readonly [number, number]; portions: readonly [number, number]
  /** a portion's price; and what he pays for it at the market, a share of that */
  price: number; cost: number
  /** what it's grilled with, and how long it takes on the fire (s) */
  dabs: readonly Exclude<Seasoning, 'water'>[]; time: number; kcal: number
  /** how likely it's this one when there's one to be had, against the others in season (1 the usual) */
  odds: number
}

const ALL_YEAR = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const
export const SPECIAL_FISH: Readonly<Record<SpecialId, SpecialFish>> = {
  Threadfin: { id: 'Threadfin', name: { zh: '午仔魚', ja: 'ミナミコノシロ', en: 'Threadfin' },
    dish: { zh: '鹽烤午仔魚', ja: 'ミナミコノシロの塩焼き', en: 'Salt-grilled Threadfin' },
    about: { zh: '一午二紅沙，皮下一層甘甜的油', ja: '台湾で一番と言われる、皮下の甘い脂', en: 'Taiwan’s first of fish, sweet fat under the skin' },
    months: [9, 10, 11, 12], season: { zh: '九月到十二月', ja: '九月〜十二月', en: 'Sep–Dec' },
    kg: [0.6, 1.4], portions: [2, 4], price: yen(3800), cost: 0.42, dabs: ['salt'], time: 30, kcal: 210, odds: 1 },
  Tachiuo: { id: 'Tachiuo', name: { zh: '白帶魚', ja: '太刀魚', en: 'Beltfish' },
    dish: { zh: '鹽烤白帶魚', ja: '太刀魚の塩焼き', en: 'Salt-grilled Beltfish' },
    about: { zh: '銀得像刀，烤過鬆軟，入口就化', ja: '刀のような銀、焼けばふわりとほどける', en: 'Bright as a blade, it melts once grilled' },
    months: [7, 8, 9, 10, 11, 12], season: { zh: '七月到十二月', ja: '七月〜十二月', en: 'Jul–Dec' },
    kg: [0.8, 1.6], portions: [3, 5], price: yen(3800), cost: 0.45, dabs: ['salt'], time: 26, kcal: 260, odds: 1 },
  Karasumi: { id: 'Karasumi', name: { zh: '烏魚子', ja: 'からすみ', en: 'Mullet Roe' }, unit: '副',
    dish: { zh: '炙烤烏魚子', ja: '炙りからすみ', en: 'Seared Mullet Roe' },
    about: { zh: '冬至前後的烏金，抹清酒炙到冒泡', ja: '冬至の頃の宝、酒を塗って軽く炙る', en: 'Winter’s gold, brushed with sake and seared' },
    months: [11, 12, 1, 2], season: { zh: '十一月到二月', ja: '十一月〜二月', en: 'Nov–Feb' },
    kg: [0.25, 0.5], portions: [4, 6], price: yen(4200), cost: 0.45, dabs: ['salt'], time: 17, kcal: 180, odds: 1 },
  Sakuradai: { id: 'Sakuradai', name: { zh: '櫻鯛', ja: '桜鯛', en: 'Spring Sea Bream' },
    dish: { zh: '鹽烤櫻鯛', ja: '桜鯛の塩焼き', en: 'Salt-grilled Spring Bream' },
    about: { zh: '櫻花開時最美的鯛，整尾都喜氣', ja: '桜の頃、いちばん美しい鯛', en: 'At its loveliest as the cherry trees bloom' },
    months: [3, 4, 5], season: { zh: '三月到五月', ja: '三月〜五月', en: 'Mar–May' },
    kg: [1.2, 2.6], portions: [3, 5], price: yen(4800), cost: 0.45, dabs: ['salt'], time: 32, kcal: 230, odds: 1.4 },
  Amadai: { id: 'Amadai', name: { zh: '馬頭魚', ja: '甘鯛', en: 'Tilefish' },
    dish: { zh: '鱗燒馬頭魚', ja: '甘鯛の松笠焼き', en: 'Crisp-scaled Tilefish' },
    about: { zh: '帶鱗烤，鱗片一片片立起來，酥得像花', ja: 'うろこごと焼いて、松笠のように立たせる', en: 'Grilled in its scales till they stand up crisp' },
    months: [10, 11, 12, 1, 2, 3], season: { zh: '十月到三月', ja: '十月〜三月', en: 'Oct–Mar' },
    kg: [0.8, 1.8], portions: [3, 4], price: yen(5800), cost: 0.45, dabs: ['salt'], time: 30, kcal: 190, odds: 1 },
  TunaKama: { id: 'TunaKama', name: { zh: '黑鮪魚下巴', ja: '本鮪のカマ', en: 'Bluefin Collar' }, unit: '塊',
    dish: { zh: '鹽烤黑鮪魚下巴', ja: '本鮪カマの塩焼き', en: 'Salt-grilled Bluefin Collar' },
    about: { zh: '一尾只有兩塊，油花像和牛', ja: '一尾に二つだけ、霜降りの脂', en: 'Two to a fish, marbled like wagyu' },
    months: [5, 6, 7, 12, 1], season: { zh: '五到七月、十二到一月', ja: '五〜七月、十二〜一月', en: 'May–Jul, Dec–Jan' },
    kg: [2, 4.5], portions: [3, 6], price: yen(7800), cost: 0.45, dabs: ['salt'], time: 38, kcal: 420, odds: 0.8 },
  Unagi: { id: 'Unagi', name: { zh: '天然鰻', ja: '天然うなぎ', en: 'Wild Eel' },
    dish: { zh: '蒲燒天然鰻', ja: '天然うなぎの蒲焼き', en: 'Wild Eel Kabayaki' },
    about: { zh: '河裡長大的，刷醬、上火，再刷醬', ja: '川育ち、たれを塗っては焼く', en: 'River-grown, basted and grilled, basted again' },
    months: [6, 7, 8, 9, 10, 11], season: { zh: '六月到十一月', ja: '六月〜十一月', en: 'Jun–Nov' },
    kg: [0.35, 0.9], portions: [2, 3], price: yen(8800), cost: 0.5, dabs: ['soy', 'soy'], time: 30, kcal: 380, odds: 0.8 },
  Kue: { id: 'Kue', name: { zh: '九繪', ja: 'クエ', en: 'Longtooth Grouper' },
    dish: { zh: '炭烤九繪', ja: 'クエの炭火焼き', en: 'Charcoal Longtooth Grouper' },
    about: { zh: '釣客一輩子想碰一次的夢幻大魚', ja: '釣り人が一生に一度は、という幻の魚', en: 'The one an angler hopes for all his life' },
    months: ALL_YEAR, season: { zh: '整年，很難遇到', ja: '一年中、めったに出ない', en: 'All year, seldom seen' },
    kg: [4, 12], portions: [5, 6], price: yen(9800), cost: 0.45, dabs: ['salt'], time: 38, kcal: 240, odds: 0.18 },
}

export const isSpecial = (id: string): id is SpecialId => Object.hasOwn(SPECIAL_FISH, id)
/** as something on the menu is looked up (data/recipes' findItem): the fish's name, a portion's price and what it cost */
export type SpecialItem = { id: SpecialId; name: string; ja: string; en: string; price: number; cost: number; kcal: number }
const ITEMS = new Map<string, SpecialItem>(SPECIAL_IDS.map((id) => {
  const f = SPECIAL_FISH[id]
  return [id, { id, name: f.name.zh, ja: f.name.ja, en: f.name.en, price: f.price, cost: yen(Math.round((f.price * f.cost) / yen(1))), kcal: f.kcal }] as const
}))
export const specialItem = (id: string) => ITEMS.get(id)
/** how one of it's counted in Chinese */
export const unitOf = (id: string) => SPECIAL_FISH[id as SpecialId]?.unit ?? '尾'
/** those at the market in a month (1..12) */
export const inSeason = (month: number): readonly SpecialId[] => SPECIAL_IDS.filter((id) => SPECIAL_FISH[id].months.includes(month))
/** the portions there are in one that weighs so much */
export function portionsOf(id: SpecialId, kg: number) {
  const { kg: [light, heavy], portions: [few, many] } = SPECIAL_FISH[id]
  return Math.round(few + (many - few) * Math.max(0, Math.min(1, (kg - light) / (heavy - light))))
}
/** what he pays for the whole of one */
export const priceWhole = (id: SpecialId, kg: number) => Math.round(portionsOf(id, kg) * ITEMS.get(id)!.cost)
/** its weight, as it's said: 1.4 kg, 260 g */
export const weightSaid = (kg: number) => (kg < 1 ? `${Math.round(kg * 100) * 10} g` : `${kg.toFixed(1)} kg`)
