import { FISH, FOOD_KINDS } from '@/data/foodKinds'
import { kindOf, type GuestKind } from '@/data/guests'

/**
 * (item 1946, the owner's new customers: 「小學生(女)、神社巫女..還有其他職業」) What each of them goes for off the menu, how they look at its price, and how much
 * they eat: so that one who comes in as a monk orders as one, and the bill says who was in. A dish is drawn as often as it ever was (data/appeal), times what
 * their kind makes of it; those with no line here as they always were.
 */
type Taste = {
  /** dishes their kind goes for (times an ordinary customer's pull), or leaves (under 1) */
  likes: readonly (readonly [foods: readonly string[], times: number])[]
  /** how the price weighs with them: over 0 the dearer dish drawn more (and one a little over what it's worth had all the same), under 0 the cheaper */
  pay?: number
  /** dishes more (or fewer) than they'd have ordered, sat at the bar: past the usual most (game/guests/flow's DISH_CAP) by as many */
  more?: number
}
const some = (zh: string) => FOOD_KINDS.find((k) => k.zh === zh)!.ids
const MEAT = some('肉'), SEA = some('海鮮'), GREENS = [...some('蔬菜'), 'Hiyayakko', 'Tsukemono', 'Edamame']
const CHILD: Taste = { likes: [[['Omurice', 'Sausage', 'Fries', 'GrilledCorn', 'NetMochi', 'Tamagoyaki'], 4], [['SweetPotato', 'HandRoll', 'Onigiri'], 2],
  // (what no child of eight has asked for)
  [['Piman', 'Shishito', 'Gobo', 'Negi', 'Okra', 'Eggplant', 'BloodCake'], 0.1]], pay: -0.4, more: -1 }

export const TASTES: Partial<Record<GuestKind, Taste>> = {
  kid: CHILD, kidGirl: CHILD,
  // (on their pocket money, and hungry: the skewers and what fills them)
  schoolboy: { likes: [[['Yakitori', 'PorkBelly', 'Sausage', 'Fries', 'Onigiri', 'Omurice'], 2.5]], pay: -0.5 },
  schoolgirl: { likes: [[['Omurice', 'Fries', 'SweetPotato', 'NetMochi', 'Tamagoyaki', 'GrilledCorn', 'Yakitori'], 2.2]], pay: -0.5 },
  shrineMaiden: { likes: [[['NetMochi', 'Hiyayakko', 'SweetPotato', 'EggDropSoup', 'Tamagoyaki', 'Onigiri'], 3]], pay: -0.2 },
  policeOfficer: { likes: [[['Onigiri', 'Saury', 'Mackerel', 'Omurice', 'Yakitori'], 2.2]], pay: -0.2 },
  postman: { likes: [[['Aji', 'Saury', 'Mackerel', 'Iwashi', 'Onigiri', 'Tamagoyaki'], 2.2]], pay: -0.1 },
  fireCorps: { likes: [[['Yakitori', 'PorkBelly', 'Edamame', 'Hiyayakko', 'Tsukemono', 'Squid'], 2.2]] },
  // (精進: what's grown, the tofu, the mochi; a fish or meat hardly ever, given to him rather than asked for)
  monk: { likes: [[[...GREENS, 'NetMochi', 'Onigiri'], 4], [[...MEAT, ...SEA, 'Omurice', 'Tamagoyaki', 'EggDropSoup', 'HandRoll'], 0.02]], pay: -0.1 },
  cabinCrew: { likes: [[['Nodoguro', 'Gindara', 'Buri', 'Scallop', 'ShrimpSkewer', 'Tempura', 'IseEbi', 'Kinki', 'OdoriAyu'], 2.5]], pay: 0.45 },
  florist: { likes: [[['Tomato', 'Asparagus', 'Paprika', 'GrilledShiitake', 'Tamagoyaki', 'HandRoll'], 2.2]] },
  ballPlayer: { likes: [[['PorkBelly', 'Yakitori', 'Fries', 'Edamame', 'Sausage', 'Onigiri'], 3]], pay: -0.3, more: 1 },
  wrestler: { likes: [[['Yakitori', 'PorkBelly', 'Onigiri', 'Omurice', 'BloodCake', 'Sausage', ...FISH], 2]], more: 2 },
}

const times = (t: Taste, id: string) => { for (const [foods, x] of t.likes) if (foods.includes(id)) return x; return 1 }
/** what a kind makes of a dish of these `parts` (a set's most liked; one with something in it they leave, that) at this `price`: times its pull */
export function likes(kind: GuestKind, parts: readonly { id: string }[], price?: number): number {
  const t = TASTES[kind]
  if (!t) return 1
  let most = 0, least = Infinity
  for (const p of parts) { const x = times(t, p.id); most = Math.max(most, x); least = Math.min(least, x) }
  return (least < 1 ? least : most || 1) * (price && t.pay ? (price / 100) ** t.pay : 1)
}
/** what customer `id` thinks a dish worth `fair` is worth: those who don't mind the price a little more, nobody less */
export const worthTo = (id: number, fair: number) => fair * (1 + 0.3 * Math.max(0, TASTES[kindOf(id).kind]?.pay ?? 0))
/** how many dishes customer `id` orders, sat at the bar, having wanted `want` (`cap` the most anyone does) */
export function appetite(id: number, want: number, cap: number): number {
  const more = TASTES[kindOf(id).kind]?.more ?? 0
  return Math.max(1, Math.min(want + more, cap + Math.max(0, more)))
}
