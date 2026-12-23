// The soy pot and the seven spice each two places share, hung on the bar's lip between them (item 1870, the owner's 「醬料感的吊架欠缺設計感，以及我沒甚麼看到有
// 客人在使用」): nobody ever touched them, they were part of the bar's furniture. Who takes one up in a meal, which, and where it goes, by what they've ordered;
// and the beats of it: the hand out to it, up out of its hole, over, tipped, back down into it. Pure (BDD `condiments`); guestbar/condimentsHeld works out
// where the vessel is and draws it, FolkFigure's hand goes with it.
import { FISH, FOOD_KINDS } from '@/data/foodKinds'
import { unit2 } from '@/game/staff/commute'

/** the soy pot; the jar of seven spice */
export type Condiment = 'soy' | 'spice'
/** what one customer does with it this meal: which, into their soy dish or over the food on their plate, and how far into a dish (in bites) they reach for it */
export type Dash = { kind: Condiment; to: 'dish' | 'plate'; at: number }
/** of all who come to eat, how many use one (of those with something it goes on; three to five in ten) */
export const DASH_SHARE = 0.5

const MEAT = new Set(FOOD_KINDS.find((k) => k.zh === '肉')!.ids), SEA = new Set(FOOD_KINDS.find((k) => k.zh === '海鮮')!.ids)
/** nothing's shaken or poured on the sweet, nor on what comes with its own sauce */
const PLAIN: ReadonlySet<string> = new Set(['SweetPotato', 'NetMochi', 'GrilledCorn', 'Corn', 'Omurice', 'Fries', 'MisoSoup', 'EggDropSoup', 'HandRoll', 'Tsukemono', 'Edamame', 'Tempura'])
/** a little soy in the dish by the plate, to dip in: the fish (with its grated daikon) and the rest of the sea, the cold tofu, the rolled omelette */
const DIPPED: ReadonlySet<string> = new Set([...FISH, ...SEA, 'Hiyayakko', 'Tamagoyaki'])
/** seven spice over it: meat off the grill, and what's plain and savoury */
const SPICED: ReadonlySet<string> = new Set([...MEAT, 'Eggplant', 'Negi', 'Onion', 'KingOyster', 'GrilledShiitake', 'Daikon', 'Gobo'])

/** what customer `id` does with the soy or the seven spice in this meal of `orders`; null: nothing (a small child leaves the spice alone) */
export function dashOf(id: number, orders: readonly string[], kid = false): Dash | null {
  let soyDish = 0, soyOver = 0, spice = 0
  for (const o of orders) {
    if (PLAIN.has(o)) continue
    if (DIPPED.has(o)) soyDish++
    else if (SPICED.has(o)) spice++
    else soyOver++
  }
  if (kid) spice = 0
  const all = soyDish + soyOver + spice
  if (!all || unit2(id, 1870) >= DASH_SHARE) return null
  const r = unit2(id, 1871) * all, at = 0.7 + 1.1 * unit2(id, 1872)
  return r < soyDish ? { kind: 'soy', to: 'dish', at } : r < soyDish + soyOver ? { kind: 'soy', to: 'plate', at } : { kind: 'spice', to: 'plate', at }
}

/** how long it all takes (the bar's clock, s), and its beats as shares of it: the hand out to it (closed on it a moment before it moves), up out of its
 * hole, over to where it goes, tipped, pouring (or shaken), righted, back over its hole, down into it, the hand home */
export const DASH_S = 3.6
export const DASH = { out: 0.16, hold: 0.03, up: 0.24, over: 0.38, tip: 0.46, pour: 0.66, right: 0.73, back: 0.85, down: 0.91 } as const
/** how many times the jar's shaken as it's held over the food */
export const SHAKES = 4
const ss = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
/**
 * Where it all is at `k` (0 to 1 of DASH_S), into `o`: how far out the hand is (`hand`), whether the vessel's in it (`held`), how far it's lifted out of
 * its hole (`up`), over to where it goes (`over`), tipped (`tip`), its cap open (`open`), and how far through its pour (`pour`, below 0 not pouring)
 */
export type DashBeat = { hand: number; held: boolean; up: number; over: number; tip: number; open: number; pour: number }
export const newBeat = (): DashBeat => ({ hand: 0, held: false, up: 0, over: 0, tip: 0, open: 0, pour: -1 })
export function dashBeat(k: number, o: DashBeat): DashBeat {
  const D = DASH, on = k >= 0 && k < 1
  o.hand = !on ? 0 : ss(k, 0, D.out - D.hold) * (1 - ss(k, D.down + D.hold, 1))
  o.held = on && k >= D.out && k < D.down
  o.up = on ? ss(k, D.out, D.up) * (1 - ss(k, D.back, D.down)) : 0
  o.over = on ? ss(k, D.up - 0.015, D.over) * (1 - ss(k, D.right - 0.02, D.back - 0.005)) : 0
  o.tip = on ? ss(k, D.over - 0.03, D.tip) * (1 - ss(k, D.pour, D.right)) : 0
  o.open = on ? ss(k, D.up, D.over - 0.02) * (1 - ss(k, D.right, D.back)) : 0
  o.pour = on && k >= D.tip - 0.01 && k < D.pour + 0.02 ? Math.min(1, (k - D.tip + 0.01) / (D.pour - D.tip + 0.03)) : -1
  return o
}
/** the soy in the dish, or the spice on the food, from this far through on */
export const DASH_DONE = 0.52
