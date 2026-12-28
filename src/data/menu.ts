// Dishes and their menus. Each item `id` is the object-name prefix in that dish's .glb (see blender/*.py).
import { KITCHEN_DISHES } from './kitchenDishes'
import { currencyNow, inCurrency, moneyFigure, type Currency } from './currency'
import { yen } from './osaka'
import { SPECIAL_FISH, SPECIAL_IDS } from './specialFish'
export type MenuItem = {
  id: string
  name: string
  /** Japanese name, shown instead of the Chinese when the menu is in Japanese */
  ja?: string
  /** English name, shown small under the Chinese */
  en?: string
  price: number
  /** most portions that can be ordered at once (default 99) */
  max?: number
  /** calories in one portion (roughly, real-world), counted toward 飽足 when it's eaten */
  kcal?: number
  /** (item 1362) what it's made of from the shop's own stock, a portion, when it isn't bought in as itself (the fries cut from a potato, the
   * tempura's prawn and sweet potato): each by its own stock's id, or a cut thing's (game/money/economy's CUTS) */
  madeOf?: Record<string, number>
}

/** A set meal: the fish and what comes with it. Dark strip on the menu. */
export type Base = {
  id: string
  name: string
  price: number
  ja?: string
  en?: string
  /** items that come with this base (a set meal), on top of whatever is ordered, by menu id */
  includes?: Record<string, number>
  /** model objects (name prefixes) that don't belong with this set */
  hide?: string[]
}

/**
 * Where extra portions of an item are placed (the model has one of each; more are cloned and swung around the
 * dish's centre). Default: spread evenly around, which suits round pots and bowls.
 */
export type CopyLayout = {
  /** 'ring': skewers around a fire, each new one goes to the emptiest free spot on the ring */
  mode?: 'ring'
  /** azimuths to keep clear on the ring, in degrees in the dish's x/z plane (camera line of sight, the plate) */
  avoid?: number[]
  /** non-menu objects that also occupy ring spots (the base fish) */
  fixed?: string[]
  /** per-item swing per extra portion, in radians: shuffles it along beside the original instead */
  spread?: Record<string, number>
  /** per-item lift (up, in the dish) from where the model has it, set once as its place is first taken (every portion with it) */
  lift?: Record<string, number>
  /** per-item spots (x, z in the dish) for the 2nd, 3rd… portion, e.g. side by side on the grill net */
  slots?: Record<string, [number, number][]>
  /** per-item spot (x, z in the dish) for the first portion, where the model has it somewhere else */
  first?: Record<string, [number, number]>
}

/** Lighting tweaks for one dish; anything left out uses the scene defaults in App.tsx. */
export type DishLight = {
  spotPosition?: [number, number, number]
  spotIntensity?: number
  /** strength of the cast shadow on the floor, 0..1 */
  shadowOpacity?: number
  /** blur radius of the spot's shadow edge */
  shadowSoftness?: number
}

export type Dish = {
  id: string
  name: string
  ja?: string
  /** the glb it's drawn from */
  model: string
  /** set meals, ordered on the menu like anything else */
  bases: Base[]
  items: MenuItem[]
  /** what's heating it, animated in the web app */
  heat?: 'fire'
  /** woodsmoke rising off the fire */
  smoke?: { y: number; width: number; height: number }
  light?: DishLight
  /** things roast over the fire, show their doneness, and can be clicked off onto a plate */
  roast?: Roast
  layout?: CopyLayout
  /** where the camera looks */
  focusY: number
}

export type Roast = {
  /** seconds over the fire until each piece is done (object-name prefix -> seconds); listed pieces roast */
  times: Record<string, number>
  /** label shown on the tag for each roasting piece */
  names: Record<string, string>
  /** pieces without a skewer (they're laid on the plate as they are, not turned flat) */
  loose: string[]
  /** where the serving plate sits, in the dish's own coordinates */
  plate: [number, number, number]
  /**
   * Loose pieces (roasted in foil in the ash) are served into a woven bamboo basket instead of onto the plate:
   * where the first basket sits; it holds `capacity`, and a full one gets another set down beside it.
   */
  basket?: { at: [number, number, number]; capacity: number }
  basketItems?: string[]
  /** grill-net items (onigiri, mochi) are served on little side dishes: where the first sits, how many each holds */
  dish?: { at: [number, number, number]; capacity: number }
  /**
   * Seasonings beside the fire, by object name in the model: drag one onto a piece of food to season it
   * (salt and peanut powder sprinkled on, soy brushed on, condensed milk drizzled over).
   */
  tools?: Record<string, Seasoning>
  /** the pot each utensil stands in (pot object name → utensil object name) */
  toolPots?: Record<string, string>
  /** the seasoning box's objects: the first is the box itself, which can be dragged with everything in it */
  toolBox?: string[]
  /** the water bucket's objects (bucket first): dragged as one; its dipper splashes food or the coals */
  bucket?: string[]
  /** where the trash bin stands: bare sticks and burnt (or unwanted) food are dropped in it */
  trash?: [number, number, number]
  /** where the ordered food waits, raw, on a tray, until it's carried to the fire */
  tray?: [number, number, number]
  /** items toasted on the little grill net over the coals rather than on a skewer (they puff up as they cook) */
  net?: string[]
  /** where the net holds them (x, z in the dish): one per spot, the rest wait until a spot frees up; the last is its middle, for `netWhole` */
  netSpots?: [number, number][]
  /** (item 2024) of the net's, what takes the whole of it, on its middle: nothing else there with it (game/kitchen/netSpots) */
  netWhole?: string[]
  /** (item 2024) on a stick, but laid on its plate as it lay on the fire, the two of it side by side, not taken off in pieces (game/service/offSkewer) */
  asOne?: string[]
  /** skewers that turn on their stick to face the camera (flat food, seen side-on otherwise) */
  faceCamera?: string[]
  /** soups set on the table (not roasted): clicked a few times to drink */
  drinks?: string[]
  /** a small dish beside the tray where some raw food (rice balls) waits instead of on the tray */
  rawDish?: { at: [number, number, number]; items: string[] }
}

export type Seasoning = 'salt' | 'soy' | 'milk' | 'peanut' | 'miso' | 'wasabi' | 'shichimi' | 'yuzu' | 'lemon' | 'water'

/** Doneness stages for roasting, by fraction of the cook time. */
/** (item 841) the least a piece is taken off the fire at, of its roasting time: just past done (ROAST_STAGES' 1), never short of it (a
 * customer eats only what's done) */
export const PULL_LEAST = 1.02
export const ROAST_STAGES = [
  { until: 0.5, label: '生', key: 'raw' },
  { until: 1, label: '半熟', key: 'half' },
  { until: 2.2, label: '熟了', key: 'done' },
  { until: Infinity, label: '焦了', key: 'burnt' },
] as const

/** Files in public/, resolved against the site's base path (\/\ in dev, \/GrilledFishBusiness/\ on GitHub Pages). */
const asset = (path: string) => import.meta.env.BASE_URL + path

/** the shop: a Japanese grill */
export const DISHES: Dish[] = [
  {
    id: 'grilledfish',
    name: '日式烤魚',
    ja: '炭火焼き',
    model: asset('models/grilledFish.glb'),
    // every set comes with one fish, a rice ball, shishito, king oyster mushroom and a potato; extras on top are ordered separately
    // (item 1738, the owner's 「原物料及價位需要按照大阪那邊的價位」: every price in yen, as a Tenma izakaya's menu has it (tax in), taken
    // into the books' NT$ at data/osaka's rate (yen(): to the cent, so ¥780 is shown again as ¥780); the sources in docs/DETAILS)
    bases: [
      { id: 'ayu', name: '鹽烤香魚套餐', ja: '鮎定食', en: 'Ayu Set', price: yen(1580),
        includes: { ExtraFish: 1, Onigiri: 1, Shishito: 1, KingOyster: 1, Potato: 1, MisoSoup: 1 } },
      { id: 'saury', name: '鹽烤秋刀魚套餐', ja: '秋刀魚定食', en: 'Saury Set', price: yen(1380),
        includes: { Saury: 1, Onigiri: 1, Shishito: 1, KingOyster: 1, Potato: 1, MisoSoup: 1 } },
      { id: 'mackerel', name: '鹽烤鯖魚套餐', ja: '鯖定食', en: 'Mackerel Set', price: yen(1380),
        includes: { Mackerel: 1, Onigiri: 1, Shishito: 1, KingOyster: 1, Potato: 1, MisoSoup: 1 } },
    ],
    items: [
      { id: 'ExtraFish', name: '香魚', ja: '鮎', en: 'Ayu', price: yen(880), kcal: 110 },
      { id: 'Saury', name: '秋刀魚', ja: '秋刀魚', en: 'Saury', price: yen(780), kcal: 300 },
      { id: 'Mackerel', name: '鯖魚', ja: '鯖', en: 'Mackerel', price: yen(750), kcal: 290 },
      // more of what a Japanese grilled-fish shop (焼き魚定食屋) has: horse mackerel, sardines and shishamo cheap;
      // salmon, atka mackerel and yellowtail in between; black cod dear; blackthroat seaperch dearest.
      // Priced as at a mid-range robata / 串燒 izakaya in Taipei (2025-26): skewers NT$50-80, a whole grilled fish
      // NT$150-420 (紅喉 near NT$900), a set meal around NT$400, a tokkuri of sake NT$280
      { id: 'Aji', name: '竹筴魚', ja: '鯵', en: 'Horse Mackerel', price: yen(750), kcal: 150 },
      { id: 'Iwashi', name: '沙丁魚', ja: '鰯', en: 'Sardine', price: yen(580), kcal: 160 },
      { id: 'Shishamo', name: '柳葉魚', ja: 'ししゃも', en: 'Shishamo', price: yen(530), kcal: 120 },
      { id: 'Salmon', name: '鮭魚', ja: '鮭', en: 'Salmon', price: yen(850), kcal: 230 },
      { id: 'Hokke', name: '花魚', ja: 'ほっけ', en: 'Atka Mackerel', price: yen(970), kcal: 280 },
      { id: 'Buri', name: '鰤魚', ja: '鰤', en: 'Yellowtail', price: yen(880), kcal: 260 },
      { id: 'Gindara', name: '銀鱈', ja: '銀鱈', en: 'Black Cod', price: yen(1280), kcal: 250 },
      { id: 'Nodoguro', name: '紅喉', ja: 'のどぐろ', en: 'Blackthroat Seaperch', price: yen(2800), kcal: 200 },
      // (item 2024, the owner's 「這邊的品項加入一下，價格也參考下。」: five off a robata's list of what's most asked for, at its prices. The lobster and the kinki come in as themselves, one at a time
      // (game/money/economy's `dear`); the ayu on its dancing skewer, the opened sardines (his 「就沙丁魚，大肥沙丁魚是品名，看起來像是烹料的方法不同」) and the prawn rolled in pork are the shop's own ayu,
      // sardines, prawns and pork belly made another way (`madeOf`), nothing more to keep; each named for how it's made (data/recipes' HOUSE_WAY))
      { id: 'IseEbi', name: '伊勢龍蝦', ja: '伊勢海老', en: 'Spiny Lobster', price: yen(19800), kcal: 330 },
      { id: 'Kinki', name: '喜知次', ja: 'きんき', en: 'Kinki Rockfish', price: yen(14300), kcal: 350 },
      { id: 'OdoriAyu', name: '鹽烤香魚踊串', ja: '鮎の塩焼き 踊り串', en: 'Dancing Salt-Grilled Ayu', price: yen(2200), kcal: 220, madeOf: { ExtraFish: 2 } },
      { id: 'ToroIwashi', name: '大肥沙丁魚', ja: '大とろいわし', en: 'Fatty Sardine', price: yen(1628), kcal: 340, madeOf: { Iwashi: 2 } },
      { id: 'GrilledCorn', name: '玉米', ja: 'とうもろこし', en: 'Grilled Corn', price: yen(380), kcal: 120 },
      { id: 'GrilledShiitake', name: '香菇', ja: '椎茸', en: 'Shiitake', price: yen(330), kcal: 15 },
      { id: 'Onigiri', name: '飯糰', ja: 'おにぎり', en: 'Soy Onigiri', price: yen(250), kcal: 220 },
      { id: 'ShrimpSkewer', name: '蝦串', ja: '海老串', en: 'Shrimp', price: yen(450), kcal: 60 },
      { id: 'EbiMaki', name: '蝦捲串', ja: 'えび巻串', en: 'Pork-Wrapped Prawn', price: yen(660), kcal: 210, madeOf: { ShrimpSkewer: 1, PorkBelly: 1 } },
      { id: 'Sausage', name: '香腸', ja: 'ソーセージ', en: 'Sausage', price: yen(450), kcal: 190 },
      { id: 'Potato', name: '馬鈴薯', ja: 'じゃがいも', en: 'Potato', price: yen(400), kcal: 130 },
      { id: 'SweetPotato', name: '地瓜', ja: 'さつまいも', en: 'Sweet Potato', price: yen(380), kcal: 170 },
      { id: 'Yakitori', name: '雞肉蔥串', ja: 'ねぎま', en: 'Negima', price: yen(200), kcal: 170 },
      { id: 'PorkBelly', name: '豬五花串', ja: '豚バラ', en: 'Pork Belly', price: yen(220), kcal: 280 },
      { id: 'Squid', name: '魷魚', ja: 'イカ', en: 'Squid', price: yen(880), kcal: 120 },
      // (the little Japanese pepper called 獅子唐 now: 青椒 is the bell-shaped green pepper (the owner's, 2026-11-12))
      { id: 'Shishito', name: '獅子唐', ja: 'ししとう', en: 'Shishito', price: yen(200), kcal: 20 },
      { id: 'KingOyster', name: '杏鮑菇', ja: 'エリンギ', en: 'King Oyster', price: yen(250), kcal: 25 },
      { id: 'Asparagus', name: '蘆筍', ja: 'アスパラ', en: 'Asparagus', price: yen(300), kcal: 20 },
      { id: 'Okra', name: '秋葵', ja: 'オクラ', en: 'Okra', price: yen(200), kcal: 25 },
      // (the root vegetables and leeks a robata grills (the owner's): thick rounds of onion, lengths of leek, carrot, burdock root cut on
      // the slant, a daikon steak)
      { id: 'Onion', name: '烤洋蔥', ja: '玉ねぎ焼き', en: 'Grilled Onion', price: yen(200), kcal: 40 },
      { id: 'Negi', name: '烤大蔥', ja: 'ねぎ焼き', en: 'Grilled Leek', price: yen(200), kcal: 30 },
      { id: 'Carrot', name: '烤紅蘿蔔', ja: '人参焼き', en: 'Grilled Carrot', price: yen(180), kcal: 35 },
      { id: 'Gobo', name: '烤牛蒡', ja: 'ごぼう焼き', en: 'Grilled Burdock', price: yen(220), kcal: 50 },
      { id: 'Daikon', name: '烤白蘿蔔', ja: '大根ステーキ', en: 'Daikon Steak', price: yen(200), kcal: 30 },
      // (the summer vegetables kept at room temperature in wooden baskets (the owner's, 2026-11-12): cherry tomatoes, rounds of cucumber and
      // of eggplant, green pepper and red and yellow bell pepper, each on its skewer)
      { id: 'Tomato', name: '番茄串', ja: 'トマト串', en: 'Cherry Tomatoes', price: yen(250), kcal: 20 },
      { id: 'Cucumber', name: '烤小黃瓜', ja: 'きゅうり焼き', en: 'Grilled Cucumber', price: yen(180), kcal: 15 },
      { id: 'Eggplant', name: '烤茄子', ja: '焼きなす', en: 'Grilled Eggplant', price: yen(280), kcal: 30 },
      { id: 'Piman', name: '青椒串', ja: 'ピーマン串', en: 'Green Pepper', price: yen(180), kcal: 20 },
      { id: 'Paprika', name: '甜椒串', ja: 'パプリカ串', en: 'Bell Pepper', price: yen(250), kcal: 30 },
      { id: 'Scallop', name: '干貝串', ja: 'ホタテ串', en: 'Scallop', price: yen(550), kcal: 90 },
      { id: 'BloodCake', name: '米血', ja: '米血糕', en: 'Rice Blood Cake', price: yen(250), kcal: 160 },
      // toasted on the grill net, three at a time; more wait their turn
      { id: 'NetMochi', name: '年糕', ja: '餅', en: 'Grilled Mochi', price: yen(250), kcal: 120 },
      // in a lacquered bowl on the table in front, beside the plates; comes with every set too
      { id: 'MisoSoup', name: '味噌湯', ja: '味噌汁', en: 'Miso Soup', price: yen(250), kcal: 40, max: 2 },
      // a tokkuri of warm sake with its cup, on a little tray in the row beside the soup
      { id: 'Sake', name: '清酒', ja: '日本酒', en: 'Sake', price: yen(650), kcal: 110, max: 1 },
      // (the dishes made off the fire, at the stove, the fryer and the board (items 461, 469: data/kitchenDishes))
      ...KITCHEN_DISHES.map(({ id, name, ja, en, price, kcal, madeOf }) => ({ id, name, ja, en, price, kcal, ...(madeOf ? { madeOf } : {}) })),
    ],
    heat: 'fire',
    roast: {
      // (item 630, the owner's 「客人很容易等太久……或是把烤物時間縮短」: a quarter shorter, the fish half an hour of the shop's minutes)
      times: { Fish: 30, ExtraFish: 30, Saury: 26, Mackerel: 34, Aji: 26, Iwashi: 19, Shishamo: 15, Salmon: 30, Hokke: 34,
        Buri: 30, Gindara: 34, Nodoguro: 30, GrilledCorn: 23, GrilledShiitake: 15, Onigiri: 19, ShrimpSkewer: 15,
        // (item 2024: the lobster's halves on the net, the thick kinki as long as the hokke, two ayu on their skewers, the opened sardines quick over a high flame, the pork round the prawns done through)
        IseEbi: 36, Kinki: 34, OdoriAyu: 32, ToroIwashi: 15, EbiMaki: 19,
        Sausage: 19, Potato: 41, SweetPotato: 41,
        Yakitori: 23, PorkBelly: 23, Squid: 19, Shishito: 11,  KingOyster: 15, Asparagus: 11, Okra: 11, Scallop: 15, BloodCake: 15,
        Onion: 19, Negi: 11, Carrot: 15, Gobo: 15, Daikon: 19,
        Tomato: 11, Cucumber: 11, Eggplant: 19, Piman: 11, Paprika: 15,
        NetMochi: 19,
        // (item 2032: and the market's rare fish, on no menu but the day's own)
        ...Object.fromEntries(SPECIAL_IDS.map((id) => [id, SPECIAL_FISH[id].time])) },
      names: { Fish: '香魚', ExtraFish: '香魚', Saury: '秋刀魚', Mackerel: '鯖魚', Aji: '竹筴魚', Iwashi: '沙丁魚', Shishamo: '柳葉魚',
        Salmon: '鮭魚', Hokke: '花魚', Buri: '鰤魚', Gindara: '銀鱈', Nodoguro: '紅喉', GrilledCorn: '玉米', GrilledShiitake: '香菇', Onigiri: '飯糰',
        ShrimpSkewer: '蝦串', Sausage: '香腸', Potato: '馬鈴薯', SweetPotato: '地瓜',
        IseEbi: '伊勢龍蝦', Kinki: '喜知次', OdoriAyu: '香魚踊串', ToroIwashi: '大肥沙丁魚', EbiMaki: '蝦捲串',
        Yakitori: '雞肉串', PorkBelly: '五花串', Squid: '魷魚', Shishito: '獅子唐',  KingOyster: '杏鮑菇', Asparagus: '蘆筍', Okra: '秋葵', Scallop: '干貝', BloodCake: '米血',
        Onion: '洋蔥', Negi: '大蔥', Carrot: '紅蘿蔔', Gobo: '牛蒡', Daikon: '白蘿蔔',
        Tomato: '番茄', Cucumber: '小黃瓜', Eggplant: '茄子', Piman: '青椒', Paprika: '甜椒',
        NetMochi: '年糕', ...Object.fromEntries(SPECIAL_IDS.map((id) => [id, SPECIAL_FISH[id].name.zh])) },
      loose: ['Potato', 'SweetPotato', 'NetMochi', 'Onigiri', 'Onion', 'Daikon', 'IseEbi'],
      // toasted on the grill net, which holds three at a time between them (the rest wait their turn)
      // (the onion rounds and the daikon steak too: too wide for the ring of skewers, as they're done at a robata anyway)
      net: ['NetMochi', 'Onigiri', 'Onion', 'Daikon', 'IseEbi'],
      // (item 2024: the lobster, split, its two halves side by side: the whole of the net to itself)
      netWhole: ['IseEbi'],
      asOne: ['ToroIwashi'],
      faceCamera: ['ShrimpSkewer', 'EbiMaki'],
      drinks: ['MisoSoup', 'Sake'],
      // the net's three spots (x, z); the model's mochi sits on the first, its onigiri on the second. In a row across the net as the grill's
      // camera sees it (its across is (0.84, -0.55) in the model's x and z), 0.22 apart: two of them stood nearly one behind the other, and
      // two rice balls there (each standing, 20 cm across) looked piled one on the other (the owner: they can't be stacked like this)
      // (item 2024: and the last its middle, for what takes the whole of it (`netWhole`))
      netSpots: [[-0.173, 0.138], [-0.016, -0.025], [0.195, -0.104], [0, 0]],
      // just outside the stones, to the upper right of the fire as the camera sees it
      // (kept clear of the corn skewer at -55°, which used to stand right in front of it)
      // plates and dishes on the right of the fire as the camera sees it, the box and the bucket on the left
      // everything you eat from in a row along the front (toward the camera): the side dish, the miso soup, the
      // plate and the basket, left to right; the tray of raw skewers on the right; box, bucket and bin on the left
      // (the plates and dishes all on the right of the fire as the camera sees it; the raw tray front and centre)
      // (no plates kept at the table: they're all in the dish cabinet, but for the tasting bowl; Roasting's plateAt and dishAt set one out on
      // the table's top only while something's on it. This is where the first plate used to stand)
      plate: [2.333, -1.26, 0.224],
      // (on the table's top at its left end, clear of the hearth, behind the bin)
      // (moved 0.4 toward the cook, as the owner drew)
      basket: { at: [-1.585, 0, 1.092], capacity: 20 },
      basketItems: ['Potato', 'SweetPotato'],
      // (in the front row, left of the miso soup bowls)
      dish: { at: [2.133, -0.74, 0.374], capacity: 3 },
      // the spoons and brush in the seasoning box are what's carried; grabbing a pot picks up its utensil
      // (salt is taken by hand: SaltPinch only marks where the pinch is taken from)
      tools: { SaltPinch: 'salt', SoyBrush: 'soy', MilkBrush: 'milk', PeanutSpoon: 'peanut', WaterDipper: 'water',
        // (the second box: miso, wasabi, shichimi, yuzu kosho, and a lemon wedge picked up itself)
        MisoSpoon: 'miso', WasabiSpoon: 'wasabi', ShichimiSpoon: 'shichimi', YuzuSpoon: 'yuzu', LemonWedge: 'lemon' },
      toolPots: { SaltPot: 'SaltPinch', SoyPot: 'SoyBrush', MilkJar: 'MilkBrush', PeanutBowl: 'PeanutSpoon',
        MisoPot: 'MisoSpoon', WasabiDish: 'WasabiSpoon', ShichimiBowl: 'ShichimiSpoon', YuzuJar: 'YuzuSpoon', LemonDish: 'LemonWedge', LemonWedges: 'LemonWedge' },
      // the seasoning ledge on the hearth's front (moved as a whole) and everything standing on it, and the fan's hook at its end
      toolBox: ['SeasoningBox', 'FanHolder', 'SaltPot', 'SoyPot', 'MilkJar', 'PeanutBowl', 'SaltPinch', 'SoyBrush', 'MilkBrush',
        'PeanutSpoon', 'SeasoningBox2', 'MisoPot', 'WasabiDish', 'ShichimiBowl', 'YuzuJar', 'LemonDish', 'LemonWedges',
        'MisoSpoon', 'WasabiSpoon', 'ShichimiSpoon', 'YuzuSpoon', 'LemonWedge'],
      // a bucket of water for splashing, the trash bin beside it (both on the left); the tray where ordered food
      // waits to go on the fire
      bucket: ['WaterBucket', 'WaterDipper'],
      // (the bin on the table's right, beside the hearth's middle, by the knives hung on the frame's side)
      trash: [1.993, 0, -0.584],
      tray: [-0.31, 0.0, 2.16],
      // the rice balls come out on their own little dish
      // (item 1831: on the fire's left, between it and the order printer: at the table's front right, past the tray, the plates being plated,
      // bigger now, stand)
      // (item 2025: between the printer and the lantern, the hearth's frame where it stood)
      rawDish: { at: [-2.04, 0, 0.12], items: ['Onigiri'] },
    },
    layout: {
      mode: 'ring',
      // camera direction (54°) and the plate (-40°)
      avoid: [54, -40],
      // the 2nd and 3rd mochi go on the grill net beside the first (blender/grilledfish.py NET_Z)
      // (Roasting moves net items between the net's spots; listing them here keeps Dish from treating them as
      // skewers on the fire ring)
      slots: { NetMochi: [[0.1, 0.07], [0.06, -0.11]], Onigiri: [[0.06, -0.11], [-0.11, 0.0]], Onion: [[0.06, -0.11], [-0.11, 0.0]],
        Daikon: [[0.06, -0.11], [0.1, 0.07]], IseEbi: [[0, 0], [0, 0]],
        // a second bowl of soup behind the first
        MisoSoup: [[2.201, 0.009]] },
      // the miso soup and the sake taken out to try (the shop shut; open, the soup's ladled from the pot to each customer's place): at the
      // table's right end by the tasting bowl, where what's tried is eaten, the first bowl in the front row between the tasting bowl and the
      // rice balls' dish, the second and the sake behind (the model has them on the seasoning ledge's end by the fan, over the raw tray's
      // corner: the owner's, 2026-11-13, "miso soup on the seasoning ledge"). In the table's frame (bar.ts's ALONG, LAY) the bowls at
      // (2.32, 1.80) and (2.42, 1.30), the sake at (2.86, 1.24) (item 1831: clear of the clean plates' stack behind it); here less FIRE_SHIFT, in
      // the dish's x and z
      first: { MisoSoup: [2.415, 0.473], Sake: [2.516, -0.299] },
      // potatoes and sweet potatoes sit in the ash at the front: extra ones line up beside the first,
      // potatoes toward the right, sweet potatoes toward the left
      spread: { Potato: 0.3, SweetPotato: -0.3 },
      // (item 582, the owner's 「地瓜跟馬鈴薯直接不見」: set into the ash as the model has them, the hearth's bed (FirePit) had come up past
      // them since (its top 0.160 and 0.168 over where they lie): a potato wholly under it, a sweet potato its top 1.6 cm out, gone from
      // sight with their tags still over the fire. Lifted onto the bed, the lower four tenths of each in the ash, its foil plain to see)
      lift: { Potato: 0.068, SweetPotato: 0.083 },
    },
    smoke: { y: 0.85, width: 1.5, height: 1.5 },
    focusY: 0.5,
  },
]

const DIGITS = '〇一二三四五六七八九'

/** 25 -> 二十五, 120 -> 一百二十, 1280 -> 一千二百八十: the way prices are brushed on menu strips (item 1738: the yen's thousands too; item 2024: 19800 -> 一萬九千八百, the ten thousand as the page's language
 * writes it, `wan`). */
export function toChineseNumber(n: number, wan: '萬' | '万' = '萬'): string {
  if (n === 0) return DIGITS[0]
  if (n >= 10000) {
    const rest = n % 10000
    return `${toChineseNumber(Math.floor(n / 10000), wan)}${wan}${rest ? (rest < 1000 ? '〇' : '') + toChineseNumber(rest, wan) : ''}`
  }
  if (n >= 1000) {
    const rest = n % 1000
    return `${DIGITS[Math.floor(n / 1000)]}千${rest ? (rest < 100 ? '〇' : '') + toChineseNumber(rest) : ''}`
  }
  const parts: string[] = []
  const hundreds = Math.floor(n / 100)
  const tens = Math.floor((n % 100) / 10)
  const ones = n % 10
  if (hundreds) parts.push(DIGITS[hundreds] + '百')
  if (tens) parts.push((tens === 1 && !hundreds ? '' : DIGITS[tens]) + '十')
  else if (hundreds && ones) parts.push('〇')
  if (ones) parts.push(DIGITS[ones])
  return parts.join('')
}

/** a price on a menu board or a tag (item 1738): in the currency shown, in kanji numerals where it's brushed so (in yen and NT$, whole; `ja`: as Japanese writes them, 万);
 * in figures in English, and in US dollars (4.95: the cents have no kanji a board would brush) */
export function boardPrice(ntd: number, kanji: boolean | 'ja', cur: Currency = currencyNow()): string {
  if (cur === 'USD') return moneyFigure(ntd, cur)
  const n = Math.round(inCurrency(ntd, cur))
  return kanji ? toChineseNumber(n, kanji === 'ja' ? '万' : '萬') : String(n)
}
