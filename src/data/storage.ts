// Where each food is kept in the kitchen: the fish and seafood frozen (−18℃), the meat, vegetables and made things chilled (4℃), and what
// keeps at room temperature (the sake, potatoes) in the larder. The ingredients panel is laid out by these.
import { nameIn, type Lang } from './i18n'

export type Storage = 'frozen' | 'chilled' | 'ambient'

const FROZEN = new Set(['ExtraFish', 'Saury', 'Mackerel', 'Aji', 'Iwashi', 'Shishamo', 'Salmon', 'Hokke', 'Buri', 'Gindara', 'Nodoguro',
  'ShrimpSkewer', 'Squid', 'Scallop', 'Edamame',
  // (item 2024: these three made of the ayu, the sardines, the prawns and the pork: where the second cook goes for them)
  'OdoriAyu', 'ToroIwashi', 'EbiMaki'])
// (and the seasonings that keep dry: salt, the peanut powder, shichimi; the sauces, once opened, go in the fridge)
// (the rice balls' rice too: white rice keeps at room temperature, in its sacks by the sake (the owner's))
// (the onions and burdock in their sacks on the floor too; the leeks, the daikon and the carrots chilled (the carrots moved to the fridge, the
// owner's, 2026-11-12); the summer vegetables in their wooden baskets at room temperature)
// (and the corn with them, in its husk in the summer vegetables' crate (item 1193, the owner's 「玉米不該在冷藏區，應該是長溫，可放在木箱」):
// it was chilled, a crate of four in the cook table's fridge)
const AMBIENT = new Set(['Sake', 'Potato', 'SweetPotato', 'Onigiri', 'Onion', 'Gobo', 'Tomato', 'Cucumber', 'Eggplant', 'Piman', 'Paprika', 'GrilledCorn',
  'season:salt', 'season:peanut', 'season:shichimi', 'charcoal', 'supply:fryoil', 'supply:batter'])

/** where a food is kept (anything not named frozen or at room temperature is chilled; item 2021: a bag of any rice, by the bin) */
export const storageOf = (id: string): Storage => (FROZEN.has(id) ? 'frozen' : AMBIENT.has(id) || id.startsWith('rice:') ? 'ambient' : 'chilled')

/** the panel's sections, in order: their names and the temperature on each one's display */
export const STORAGES: { id: Storage; zh: string; ja: string; en: string; temp: string }[] = [
  { id: 'frozen', zh: '冷凍', ja: '冷凍', en: 'Frozen', temp: '−18℃' },
  { id: 'chilled', zh: '冷藏', ja: '冷蔵', en: 'Chilled', temp: '4℃' },
  { id: 'ambient', zh: '常溫', ja: '常温', en: 'Room temp', temp: '22℃' },
]
export const storageName = (s: (typeof STORAGES)[number], lang: Lang) => (lang === 'ja' ? s.ja : lang === 'en' ? s.en : s.zh)

type Names = { zh: string; ja: string; en: string }
/** what a food is called where it's kept, where that's other than the dish (the rice balls are kept as the white rice they're made of, the
 * owner's: grilled with soy sauce); `has`, what's in it, where its name says (item 1309: kept apart from the name, a stock card's line
 * under it) */
const STOCK_NAMES: Record<string, Names & { has?: Partial<Names> }> = {
  // (the kitchen's dishes' own food (items 461, 469): their eggs, oil and nori kept apart, as supplies)
  Tamagoyaki: { zh: '玉子燒高湯', ja: '玉子焼きの出汁', en: 'Tamagoyaki dashi', has: { zh: '柴魚高湯、砂糖、醬油' } },
  // (item 2021: all but the rice of them, which is the shop's own out of its bin)
  Omurice: { zh: '雞肉炒飯料', ja: 'チキンライスの具', en: 'Chicken rice fixings', has: { zh: '雞肉、洋蔥、番茄醬' } },
  HandRoll: { zh: '手卷料', ja: '手巻きの具', en: 'Hand roll fixings', has: { zh: '壽司醋、小黃瓜、鮭魚', ja: 'すし酢、きゅうり、鮭' } },
  EggDropSoup: { zh: '蛋花湯湯底', ja: 'かき玉汁の出汁', en: 'Egg-drop soup stock', has: { zh: '高湯、蔥' } },
  // (item 1673: the small plates' own, as they're bought in: the edamame boiled and frozen in their pods, the tofu silken, the pickles made)
  Edamame: { zh: '鹽水毛豆（冷凍）', ja: '塩ゆで枝豆（冷凍）', en: 'Salted edamame (frozen)' },
  Hiyayakko: { zh: '嫩豆腐', ja: '絹ごし豆腐', en: 'Silken tofu', has: { zh: '豆腐、蔥花、柴魚片、薑泥', ja: '豆腐、ねぎ、かつお節、生姜' } },
  Tsukemono: { zh: '漬物', ja: '漬物', en: 'Pickles', has: { zh: '醃蘿蔔、小黃瓜淺漬、柴漬', ja: 'たくあん、きゅうりの浅漬け、柴漬け' } },
  // (item 1665: the miso soup's makings, as the pot's tip calls them (味噌湯的料), the soup cooked of them a pot at a time)
  MisoSoup: { zh: '味噌湯料', ja: '味噌汁の材料', en: 'Miso soup fixings', has: { zh: '味噌、豆腐、海帶芽、蔥', ja: '味噌、豆腐、わかめ、ねぎ' } },
  // (item 1362: the fries and the tempura are made from the shop's own potatoes, prawns, sweet potatoes, shiso and batter, nothing of their
  // own kept (the frozen fries and the pack of tempura's makings aren't bought any more); a sweet potato sliced for the tempura, its slices
  // kept in water in the fridge for the next plates: game/money/economy's CUTS)
  'cut:SweetPotato': { zh: '地瓜片（已切）', ja: 'さつまいも（切り置き）', en: 'Sliced sweet potato' },
  // (item 2021: whichever of the seven rices it is: data/rice)
  Onigiri: { zh: '白米', ja: '白米', en: 'Rice' },
  // (the vegetables as they're kept, raw: the dish is the grilled one)
  Onion: { zh: '洋蔥', ja: '玉ねぎ', en: 'Onion' },
  Negi: { zh: '日本大蔥', ja: '長ねぎ', en: 'Negi (Japanese leek)' },
  Carrot: { zh: '紅蘿蔔', ja: '人参', en: 'Carrot' },
  Gobo: { zh: '牛蒡', ja: 'ごぼう', en: 'Burdock root' },
  Daikon: { zh: '白蘿蔔', ja: '大根', en: 'Daikon' },
  Tomato: { zh: '小番茄', ja: 'ミニトマト', en: 'Cherry tomatoes' },
  Cucumber: { zh: '小黃瓜', ja: 'きゅうり', en: 'Cucumber' },
  Eggplant: { zh: '茄子', ja: 'なす', en: 'Eggplant' },
  Piman: { zh: '青椒', ja: 'ピーマン', en: 'Green pepper' },
  Paprika: { zh: '甜椒', ja: 'パプリカ', en: 'Bell pepper' },
  // (item 1193: kept as it comes, in its husk; the dish is the grilled one)
  GrilledCorn: { zh: '玉米（帶皮）', ja: 'とうもろこし（皮付き）', en: 'Corn on the cob' },
  // (item 1665, the owner's 「不叫蝦串、也不叫干貝串，他是食材，記得改品名」: kept as they come in, the prawns, the scallops, the chicken
  // thigh and the pork belly, not the skewers they're made into (蝦串, 干貝串, 雞肉蔥串, 豬五花串: the dishes, on the menu); the mochi as it
  // is, not grilled)
  ShrimpSkewer: { zh: '鮮蝦', ja: '海老', en: 'Shrimp' },
  Scallop: { zh: '干貝', ja: 'ホタテ', en: 'Scallop' },
  // (item 2024: come in alive, in damp sawdust; the kinki whole on ice)
  IseEbi: { zh: '伊勢龍蝦（活）', ja: '伊勢海老（活）', en: 'Live spiny lobster' },
  Yakitori: { zh: '雞腿肉', ja: '鶏もも肉', en: 'Chicken thigh' },
  PorkBelly: { zh: '豬五花', ja: '豚バラ', en: 'Pork belly' },
  NetMochi: { zh: '年糕', ja: '餅', en: 'Mochi' },
}
/** its name where it's kept and what's in it, apart: a stock card's name line and the line under it (item 1309: what's in it in brackets
 * after the name, 天婦羅料（蝦、地瓜、紫蘇、天婦羅粉）, didn't fit on the card's name line even set at the smallest) */
export const stockLabelOf = (id: string, lang: Lang): { name: string; has: string | null } | null => {
  const n = STOCK_NAMES[id]
  return n ? { name: lang === 'ja' ? n.ja : lang === 'en' ? n.en : n.zh, has: n.has?.[lang] ?? null } : null
}
/** its name where it's kept written out whole, what's in it in brackets after it (the recipe book's list of what goes into a dish, a stock
 * card's label) */
export const stockNameOf = (id: string, lang: Lang): string | null => {
  const n = stockLabelOf(id, lang)
  return n && (!n.has ? n.name : lang === 'en' ? `${n.name} (${n.has})` : `${n.name}（${n.has}）`)
}
/** (item 1665) a food named as the ingredient it's kept as, in the language shown: its name where it's kept, else its own. Where the stock is
 * seen or talked of (its cards, what's ordered in and thrown out, what's run out, the chef's count) it's the ingredient (鮮蝦); the menu, the
 * orders and the grill's tags keep the dish's (蝦串) */
export const ingredientName = (x: { id: string; name: string; ja?: string; en?: string }, lang: Lang): string => stockLabelOf(x.id, lang)?.name ?? nameIn(lang, x)
