// What a takeaway's food goes out in (item 1780, the owner's 「做為不同種類便當的樣式，比方說玉子燒、小菜類..」): what's grilled is laid in the
// cedar 折箱 (shops/grill/roasting/takeout), a dish from the stove, the fryer or the board is packed in a pulp clamshell of its own
// (shops/grill/kitchen/PulpBoxes), the miso soup goes in its lidded cup. Pure: Roasting takes the orders by it, GuestBar3D's third cook packs
// the clamshells and the serving counter stacks them by it.
import { KITCHEN_IDS, kitchenDish } from '@/data/kitchenDishes'

/** the containers: the cedar box, the pulp clamshell, the soup's cup */
export type Pack = 'cedar' | 'pulp' | 'cup'

/**
 * Which container a dish goes out in: the miso soup in its cup; a dish from the stove, the fryer or the board in a clamshell (as a real
 * grilled-fish shop packs its tamagoyaki, its karaage and its small plates apart from the fish, not in the fish's box among its rice); the
 * rest of the menu (what's off the fire: the fish, the skewers, the rice balls) laid in the cedar box. Null: not sold to take away, the
 * egg-drop soup (a bowl's soup, ladled at the stove: there's no lidded cup for it, as there is for the miso)
 */
export function boxFor(id: string): Pack | null {
  if (id === 'MisoSoup') return 'cup'
  if (!KITCHEN_IDS.has(id)) return 'cedar'
  return kitchenDish(id)?.ware === 'pot' ? null : 'pulp'
}

/** an order's packing: how many of its pieces are laid in its cedar box (Roasting's `items`), and the dish its clamshell holds (one at most:
 * sideAllowed lets a takeaway have one dish from the stations) */
export function packOf(orders: readonly string[]): { cedar: number; pulp: string | null } {
  let cedar = 0, pulp: string | null = null
  for (const id of orders) {
    const b = boxFor(id)
    if (b === 'cedar') cedar++
    else if (b === 'pulp' && pulp === null) pulp = id
  }
  return { cedar, pulp }
}

/** whether a takeaway's all packed and can be taken out: every grilled piece laid in its cedar box, and its clamshell (if it has one) shut
 * over its dish. A clamshell-only order has no cedar pieces: it waits for its clamshell, not ready from the start */
export const allPacked = (o: { items: number; packed: number; pulp?: string; pulpIn?: boolean }) => o.packed >= o.items && (!o.pulp || !!o.pulpIn)

/** how many clamshells stand stacked on the serving counter at most (as the cedar boxes' BOX_TIERS): a fourth waits in the third cook's
 * hands for a tier to come free */
export const PULP_TIERS = 3

/** the tier a new clamshell's set on: the lowest the others waiting don't hold; -1, every tier held */
export function pulpTierFor(held: readonly number[]) {
  for (let t = 0; t < PULP_TIERS; t++) if (!held.includes(t)) return t
  return -1
}

/** the tiers once one's gone from under the others: each still waiting down onto the lowest free, in the order they stood (none jumps over
 * another, none floats over a gap) */
export function settleTiers(tiers: readonly number[]): number[] {
  const order = tiers.map((t, i) => ({ t, i })).sort((a, b) => a.t - b.t)
  const out = new Array<number>(tiers.length)
  order.forEach((x, k) => { out[x.i] = k })
  return out
}

/** what the clamshells on the serving counter say when pointed at (bar.ts's nameOver; their Japanese and English in data/tipText) */
export const PULP_SAYS = { title: '外帶紙餐盒', hint: '玉子燒、炸物、手卷、小菜外帶裝在這裡｜三廚裝好蓋上扣好，跟便當一起裝袋給客人' }
