// The soy, the seven spice and the wasabi each two places share, on their tray on the rail between them (item 1870, the owner's 「醬料感的吊架欠缺設計感，以及我沒甚麼看到有
// 客人在使用」: nobody ever touched them; item 1967, his 「增加芥末選項…很少有用掛的」). Who takes one up in a meal, which, and where it goes, by what they've ordered; and the
// beats of it: the hand out to it, up off the tray, over, tipped, back down onto it; the wasabi's little spoon dug in, a dab let down in their soy and stirred round. Pure
// (BDD `condiments`); guestbar/condimentsHeld works out where each is and draws it, FolkFigure's hand goes with it.
import { FISH, FOOD_KINDS } from '@/data/foodKinds'
import { unit2 } from '@/game/staff/commute'

/** the soy pitcher; the gourd of seven spice; the wasabi's spoon */
export type Condiment = 'soy' | 'spice' | 'wasabi'
/** what one customer does with it this meal: which, into their soy dish or over the food on their plate, how far into a dish (in bites) they reach for it; and (the wasabi)
 * whether they've taken more than they can stand */
export type Dash = { kind: Condiment; to: 'dish' | 'plate'; at: number; hot?: boolean }
/** of all who come to eat, how many use one (of those with something it goes on; three to five in ten) */
export const DASH_SHARE = 0.5
/** (item 1967) of those with fish, sushi or tempura, how many take wasabi; and of those, how many a good deal too much */
export const WASABI_SHARE = 0.55
export const HOT_SHARE = 0.22

const MEAT = new Set(FOOD_KINDS.find((k) => k.zh === '肉')!.ids), SEA = new Set(FOOD_KINDS.find((k) => k.zh === '海鮮')!.ids)
/** nothing's shaken or poured on the sweet, nor on what comes with its own sauce */
const PLAIN: ReadonlySet<string> = new Set(['SweetPotato', 'NetMochi', 'GrilledCorn', 'Corn', 'Omurice', 'Fries', 'MisoSoup', 'EggDropSoup', 'Tsukemono', 'Edamame', 'Tempura'])
/** a little soy in the dish by the plate, to dip in: the fish (with its grated daikon) and the rest of the sea, sushi, the cold tofu, the rolled omelette */
const DIPPED: ReadonlySet<string> = new Set([...FISH, ...SEA, 'HandRoll', 'Hiyayakko', 'Tamagoyaki'])
/** seven spice over it: meat off the grill, and what's plain and savoury */
const SPICED: ReadonlySet<string> = new Set([...MEAT, 'Eggplant', 'Negi', 'Onion', 'KingOyster', 'GrilledShiitake', 'Daikon', 'Gobo'])
/** wasabi in the soy they're dipped in; or a dab of it by them on the plate (there's no soy to tempura) */
const WASABI_DIP: ReadonlySet<string> = new Set([...FISH, ...SEA, 'HandRoll']), WASABI_BY: ReadonlySet<string> = new Set(['Tempura'])

/** what customer `id` does with the soy or the seven spice in this meal of `orders`; null: nothing. A small child can't reach the rail (item 1967): whoever's with them does it */
export function dashOf(id: number, orders: readonly string[], kid = false): Dash | null {
  let soyDish = 0, soyOver = 0, spice = 0
  for (const o of orders) {
    if (PLAIN.has(o)) continue
    if (DIPPED.has(o)) soyDish++
    else if (SPICED.has(o)) spice++
    else soyOver++
  }
  const all = soyDish + soyOver + spice
  if (kid || !all || unit2(id, 1870) >= DASH_SHARE) return null
  const r = unit2(id, 1871) * all, at = 0.7 + 1.1 * unit2(id, 1872)
  return r < soyDish ? { kind: 'soy', to: 'dish', at } : r < soyDish + soyOver ? { kind: 'soy', to: 'plate', at } : { kind: 'spice', to: 'plate', at }
}
/** (item 1967) and whether they take some wasabi, a bite or so in */
export function wasabiOf(id: number, orders: readonly string[], kid = false): Dash | null {
  const dip = orders.some((o) => WASABI_DIP.has(o))
  if (kid || !(dip || orders.some((o) => WASABI_BY.has(o))) || unit2(id, 1967) >= WASABI_SHARE) return null
  return { kind: 'wasabi', to: dip ? 'dish' : 'plate', at: 0.9 + 1.2 * unit2(id, 1968), hot: unit2(id, 1969) < HOT_SHARE }
}
/** all of it, in the order they do it: the soy in the dish before the wasabi's let down in it, a mouthful between the two */
export function dashesOf(id: number, orders: readonly string[], kid = false): Dash[] {
  const pour = dashOf(id, orders, kid), dab = wasabiOf(id, orders, kid)
  if (!pour || !dab) return pour ? [pour] : dab ? [dab] : []
  return [pour, { ...dab, at: Math.max(dab.at, pour.at + BETWEEN) }]
}
/** how long after one the other's reached for, at the least (bites) */
export const BETWEEN = 0.9

/** how long it all takes (the bar's clock, s), and its beats as shares of it: the hand out to it (closed on it a moment before it moves), up off
 * the tray, over to where it goes, tipped, pouring (or shaken), righted, back over its place, down on it, the hand home */
export const DASH_S = 3.6
export const DASH = { out: 0.16, hold: 0.03, dig: 0.16, up: 0.24, over: 0.38, tip: 0.46, pour: 0.66, right: 0.73, back: 0.85, down: 0.91 } as const
/** (item 1967) the wasabi's spoon: dug into it and turned (`dig`) before it's up, let down into the soy (`tip`) and stirred round (`pour`) */
export const DAB_S = 3.95
export const DAB = { out: 0.13, hold: 0.025, dig: 0.24, up: 0.32, over: 0.45, tip: 0.52, pour: 0.72, right: 0.775, back: 0.88, down: 0.935 } as const
const beatsOf = (kind: Condiment) => (kind === 'wasabi' ? DAB : DASH)
export const dashSeconds = (kind: Condiment) => (kind === 'wasabi' ? DAB_S : DASH_S)
/** how many times the gourd's shaken as it's held over the food; how many times round the soy's stirred */
export const SHAKES = 4
export const STIRS = 2
const ss = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
/**
 * Where it all is at `k` (0 to 1 of its time), into `o`: how far out the hand is (`hand`), whether the vessel's in it (`held`), how far through its dig in the
 * wasabi (`dig`), how far it's lifted off its tray (`up`), over to where it goes (`over`), tipped or let down into it (`tip`), its cap open (`open`), and how far
 * through its pour, or its stir (`pour`, below 0 not at it)
 */
export type DashBeat = { hand: number; held: boolean; dig: number; up: number; over: number; tip: number; open: number; pour: number }
export const newBeat = (): DashBeat => ({ hand: 0, held: false, dig: 0, up: 0, over: 0, tip: 0, open: 0, pour: -1 })
export function dashBeat(k: number, o: DashBeat, kind: Condiment = 'soy'): DashBeat {
  const D = beatsOf(kind), on = k >= 0 && k < 1
  o.hand = !on ? 0 : ss(k, 0, D.out - D.hold) * (1 - ss(k, D.down + D.hold, 1))
  o.held = on && k >= D.out && k < D.down
  o.dig = on && D.dig > D.out ? ss(k, D.out, D.dig) : 0
  o.up = on ? ss(k, D.dig, D.up) * (1 - ss(k, D.back, D.down)) : 0
  o.over = on ? ss(k, D.up - 0.015, D.over) * (1 - ss(k, D.right - 0.02, D.back - 0.005)) : 0
  o.tip = on ? ss(k, D.over - 0.03, D.tip) * (1 - ss(k, D.pour, D.right)) : 0
  o.open = on ? ss(k, D.up, D.over - 0.02) * (1 - ss(k, D.right, D.back)) : 0
  o.pour = on && k >= D.tip - 0.01 && k < D.pour + 0.02 ? Math.min(1, (k - D.tip + 0.01) / (D.pour - D.tip + 0.03)) : -1
  return o
}
/** the soy in the dish, or the spice on the food, from this far through on; the dab off the spoon, from this far */
export const DASH_DONE = 0.52
export const DAB_DONE = 0.56
export const doneAt = (kind: Condiment) => (kind === 'wasabi' ? DAB_DONE : DASH_DONE)

/** (item 1967) too much of it: how long after it's stirred in it goes up their nose (the bar's clock, s: their next bite dipped in it) */
export const HOT_AFTER = 2.2
