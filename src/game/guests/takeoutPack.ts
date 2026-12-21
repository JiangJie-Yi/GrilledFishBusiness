// What a takeaway's food goes out in (item 1780, the owner's 「做為不同種類便當的樣式，比方說玉子燒、小菜類..」): what's grilled is laid in the
// cedar 折箱 (shops/grill/roasting/takeout), a dish from the stove, the fryer or the board is packed in a pulp clamshell of its own
// (shops/grill/kitchen/PulpBoxes), the miso soup goes in its lidded cup. Pure: Roasting takes the orders by it, GuestBar3D's third cook packs
// the clamshells and the serving counter stacks them by it.
// (item 1783, the owner's 「free_japanese_bento_box___3d_food_model.glb 外帶便當盒，可以拿來用」: a set with its rice, what's grilled of it
// with a rice ball and fish or meat, goes out in the compartment bento instead (shops/grill/roasting/setBento), each in a cell of its own)
import { KITCHEN_IDS, kitchenDish } from '@/data/kitchenDishes'
import { FOOD_KINDS } from '@/data/foodKinds'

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

/** the compartment bento's cells (item 1783): its rice ball's, behind on the left; the long one along its front, for what's fish or meat;
 * its vegetables', behind on the right, on a bed of the source's salad */
export type SetCell = 'rice' | 'main' | 'side'
/** how many of each a bento's cells take at most: a rice ball (lying on its side: two, one behind the other, would be a quarter too deep for
 * the cell, and standing they were a fifth too tall for its lid), a fish and a skewer (or a vegetable laid past the fish), three vegetables;
 * whether they fit is by their sizes (setPlan), an order with more of any in the cedar box, all of it, as before */
export const SET_CELLS: Readonly<Record<SetCell, number>> = { rice: 1, main: 2, side: 3 }
/** what's a set's main: the fish and the rest of the sea, the meat (data/foodKinds' kinds; not the rice blood cake, listed with the meat: a
 * rice cake, the vegetables' cell's) */
const MAINS: ReadonlySet<string> = new Set(FOOD_KINDS.filter((k) => k.zh === '海鮮' || k.zh === '肉').flatMap((k) => k.ids).filter((id) => id !== 'BloodCake'))
/** the cell a grilled thing is meant for in the compartment bento (setPlan may lay a vegetable past the fish, where its own cell's full) */
export const setCellOf = (id: string): SetCell => (id === 'Onigiri' ? 'rice' : MAINS.has(id) ? 'main' : 'side')

/** a grilled thing's food as it lies in the set bento (Roasting measures each kind's at the takeaway's size, its iron skewer drawn out):
 * how long along the bento, how wide across it, how high; in the box's own units (the fire's) */
export type LieSize = { len: number; wid: number; hi: number }
/**
 * Where food can lie in the set bento's cells, in its tray's own frame (x along it, z across it toward its front, y up: blender/setbento.py
 * builds them so, its Y_SPLIT and X_SPLIT): each 5 mm in from its walls and its ridges' feet, the long ones' ends a centimetre more (clear of
 * the tray's rounded corners); the floor it's laid on (the fish's on its bamboo leaf, the vegetables' on the salad's bed) and the room over
 * that under the lid, pressed on (its dome 97 mm up, 3% down as it's pressed, 3 mm to spare). The long one 14 cm across, for a fish lying on
 * its side (a mackerel 11.4, a saury 8.3); the two behind 16.4, for a skewer of shishito lying across (15.1); the rice ball's 11 cm long, for
 * one lying on its side (10.4)
 */
export const SET_TRAY: Readonly<Record<SetCell, { x0: number; x1: number; z0: number; z1: number; floor: number; room: number }>> = {
  main: { x0: -0.255, x1: 0.255, z0: 0.023, z1: 0.153, floor: 0.0105, room: 0.0805 },
  rice: { x0: -0.255, x1: -0.146, z0: -0.153, z1: 0.001, floor: 0.008, room: 0.083 },
  side: { x0: -0.124, x1: 0.255, z0: -0.153, z1: 0.001, floor: 0.021, room: 0.07 },
}
/** the smallest a set's food is planned in its bento to fit its cell, as a crowded plate's is (game/service/plateSize's crowdFor: a fifth at
 * most); an order that would need it smaller in its cedar box, as before */
export const SET_CROWD_MIN = 0.8
/** the smallest a portion's drawn in its bento, its kind planned to fit: Roasting sizes each to the room its place has (a portion can be a
 * fifth bigger than its kind is, Dish's jitter), no smaller than this */
export const SET_CROWD_LEAST = 0.6
/** a kind not measured yet, as the most of its cell are (a rice ball on its side, a mackerel, a skewer of shishito) */
const SET_GUESS: Readonly<Record<SetCell, LieSize>> = { rice: { len: 0.105, wid: 0.1, hi: 0.05 }, main: { len: 0.39, wid: 0.115, hi: 0.08 }, side: { len: 0.22, wid: 0.152, hi: 0.052 } }
/** between two things in one cell, at least */
export const SET_GAP = 0.006
/** where one of an order's grilled things lies in its bento: the cell it's in (a vegetable may be in the long one), its food's middle (the
 * tray's frame, x and z), the room it has there each way (along the bento and across it: its own and its share of what's free about it) and
 * how much smaller than the takeaway's size its cell's crowding plans it (`k`: 1 down to SET_CROWD_MIN; Roasting sizes each to its room) */
export type SetPlace = { id: string; cell: SetCell; x: number; z: number; along: number; across: number; k: number }
type Laid = Omit<SetPlace, 'id' | 'cell'>
/** what's to lie in one cell laid out in it: end to end along it (fish, skewers) or side by side across it, whichever crowds them less (k:
 * as much smaller as the cell needs, no more); spread over it, what's free shared out between them and its ends, SET_GAP between them */
function fitCell(sizes: readonly LieSize[], r: (typeof SET_TRAY)[SetCell]): { k: number; at: Laid[] } {
  const n = sizes.length
  if (!n) return { k: 1, at: [] }
  const L = r.x1 - r.x0, W = r.z1 - r.z0, gaps = SET_GAP * (n - 1)
  let lens = 0, wids = 0, longest = 0, widest = 0, highest = 0
  for (const s of sizes) { lens += s.len; wids += s.wid; longest = Math.max(longest, s.len); widest = Math.max(widest, s.wid); highest = Math.max(highest, s.hi) }
  const up = r.room / highest
  const ends = Math.min(1, (L - gaps) / lens, W / widest, up), rows = Math.min(1, (W - gaps) / wids, L / longest, up)
  const along = ends >= rows, k = along ? ends : rows
  const span = along ? L : W, free = Math.max(0, span - (along ? lens : wids) * k - gaps) / (n + 1)
  let at = (along ? r.x0 : r.z0) + free
  return { k, at: sizes.map((s) => {
    const d = (along ? s.len : s.wid) * k, mid = at + d / 2
    at += d + SET_GAP + free
    // (its room that way its own and half of what's free either side of it; the other way, all the cell's)
    return along ? { x: mid, z: (r.z0 + r.z1) / 2, along: d + free, across: W, k } : { x: (r.x0 + r.x1) / 2, z: mid, along: L, across: d + free, k }
  }) }
}
/**
 * How an order's grilled things are laid in its bento (pure: Roasting measures each kind's size, `sizeOf`; a kind not seen yet as the most of
 * its cell are): each in its own cell, laid out to fit it; a vegetable that would crowd the vegetables' cell past SET_CROWD_MIN laid past the
 * fish in the long one instead, where there's room (the shortest first: a set's potato beside its saury); null if it can't go in a bento
 * (no rice ball, no fish or meat, more of any than its cell takes, or a cell still too crowded)
 */
export function setPlan(orders: readonly string[], sizeOf: (id: string) => LieSize | undefined = () => undefined): SetPlace[] | null {
  const by: Record<SetCell, string[]> = { rice: [], main: [], side: [] }
  for (const id of orders) if (boxFor(id) === 'cedar') by[setCellOf(id)].push(id)
  if (!by.rice.length || !by.main.length || (Object.keys(by) as SetCell[]).some((c) => by[c].length > SET_CELLS[c])) return null
  const size = (id: string) => sizeOf(id) ?? SET_GUESS[setCellOf(id)]
  const fit = (c: SetCell, ids = by[c]) => fitCell(ids.map(size), SET_TRAY[c])
  let side = fit('side')
  while (side.k < SET_CROWD_MIN && by.side.length > 1 && by.main.length < SET_CELLS.main) {
    const shortest = by.side.reduce((a, b) => (size(b).len < size(a).len ? b : a))
    if (fit('main', [...by.main, shortest]).k < SET_CROWD_MIN) break
    by.side.splice(by.side.indexOf(shortest), 1)
    by.main.push(shortest)
    side = fit('side')
  }
  const cells: Record<SetCell, ReturnType<typeof fitCell>> = { rice: fit('rice'), main: fit('main'), side }
  if ((Object.keys(cells) as SetCell[]).some((c) => cells[c].k < SET_CROWD_MIN)) return null
  return (['rice', 'main', 'side'] as const).flatMap((c) => by[c].map((id, i) => ({ id, cell: c, ...cells[c].at[i] })))
}
/** whether what's grilled of an order goes in the compartment bento: its rice (a rice ball) and a main (fish or meat) among it, as a set has
 * them (data/menu's sets: a fish, a rice ball, shishito, king oyster and a potato), and all of it fits its cells (setPlan) */
export const setFits = (orders: readonly string[], sizeOf?: (id: string) => LieSize | undefined) => setPlan(orders, sizeOf) !== null

/** an order's packing: how many of its grilled pieces are laid in from the fire (Roasting's `items`), whether in the compartment bento
 * (`set`, item 1783: where each lies in it, `plan`) or the cedar box, and the dish its clamshell holds (one at most: sideAllowed lets a
 * takeaway have one dish from the stations) */
export function packOf(orders: readonly string[], sizeOf?: (id: string) => LieSize | undefined): { grilled: number; set: boolean; plan: SetPlace[] | null; pulp: string | null } {
  let grilled = 0, pulp: string | null = null
  for (const id of orders) {
    const b = boxFor(id)
    if (b === 'cedar') grilled++
    else if (b === 'pulp' && pulp === null) pulp = id
  }
  const plan = grilled > 0 ? setPlan(orders, sizeOf) : null
  return { grilled, set: plan !== null, plan, pulp }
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
/** what the compartment bentos say (item 1783) */
export const SET_SAYS = { title: '外帶定食便當', hint: '飯糰、烤魚或肉、烤蔬菜各放一格，蔬菜鋪在生菜絲上｜烤好一格一格放進去，壓上透明蓋，外場裝袋拿去收銀台' }
/** what the cedar boxes say now the sets go out in their own (item 1783: 「外帶與外送的菜裝在這裡」 was every takeaway's) */
export const CEDAR_SAYS = { title: '外帶便當', hint: '烤魚、串燒單點外帶裝在這個杉木折箱｜裝好蓋上蓋子、綁上繩子，外場拿去收銀台交給客人' }
