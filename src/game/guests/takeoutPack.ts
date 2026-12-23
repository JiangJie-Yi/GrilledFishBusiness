// What a takeaway's food goes out in (item 1780, the owner's 「做為不同種類便當的樣式，比方說玉子燒、小菜類..」): what's grilled is laid in the
// cedar 折箱 (shops/grill/roasting/takeout), a dish from the stove, the fryer or the board is packed in a pulp clamshell of its own
// (shops/grill/kitchen/PulpBoxes), the miso soup goes in its lidded cup. Pure: Roasting takes the orders by it, GuestBar3D's third cook packs
// the clamshells and the serving counter stacks them by it.
// (item 1783, the owner's 「free_japanese_bento_box___3d_food_model.glb 外帶便當盒，可以拿來用」: a set with its rice, what's grilled of it
// with a rice ball and fish or meat, goes out in the compartment bento instead (shops/grill/roasting/setBento), each in a cell of its own)
// (item 1870's round, the owner's bento hardly ever seen: a set with a rice ball was one takeaway in a hundred. Now two grilled things or more go out in
// it, whatever they are, if they fit its cells: plain rice with a pickled plum in its rice's where no rice ball's been asked for; one on its own, and
// what's too big for its cells, two whole fish, still in the cedar box)
import { KITCHEN_IDS, kitchenDish } from '@/data/kitchenDishes'
import { FOOD_KINDS } from '@/data/foodKinds'
import { SERVED_SHAPES } from '@/data/servedShapes'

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
/** the cell a grilled thing is meant for in the compartment bento (setPlan may lay a vegetable past the fish, where its own cell's full, or a second
 * main among the vegetables) */
export const setCellOf = (id: string): SetCell => (id === 'Onigiri' ? 'rice' : MAINS.has(id) ? 'main' : 'side')

/** how much smaller what's grilled lies in a takeaway's box than on a plate (item 331: a whole saury fits its main cell's length; item 1831: the
 * plates' food bigger, that in the boxes the size it was) */
export const TAKEOUT_FOOD = 0.48
/** a grilled thing's food as it lies in a takeaway's box: how long along the box, how wide across it, how high; in the box's own units (the
 * fire's: two to the bar's metre) */
export type LieSize = { len: number; wid: number; hi: number }
/** (item 1824) how big a kind lies in a box at the takeaway's size: as on its plate (its model's own size, data/servedShapes: the bar's mm), a
 * portion's own size (Dish's jitter) aside. (It was measured from the first of its kind drawn, a guess until one was: the day's first orders
 * were planned by guesses, a set that fits put in the cedar box) */
export function boxSize(id: string): LieSize {
  const [len, wid, hi] = (SERVED_SHAPES[id] ?? SERVED_SHAPES.Salmon).size, k = 0.002 * TAKEOUT_FOOD
  return { len: len * k, wid: wid * k, hi: hi * k }
}
/**
 * Where food can lie in the set bento's cells, in its tray's own frame (x along it, z across it toward its front, y up: blender/setbento.py
 * builds them so, its Y_SPLIT and X_SPLIT): each 5 mm in from its walls and its ridges' feet, the long ones' ends a centimetre more (clear of
 * the tray's rounded corners); the floor it's laid on (the fish's on its bamboo leaf, the vegetables' on the salad's bed) and the room over
 * that under the lid, pressed on (its dome 97 mm up, 3% down as it's pressed, 3 mm to spare). The long one 14 cm across, for a fish lying on
 * its side; the two behind 16.4, for a skewer of shishito lying across; the rice ball's 11 cm long, for one lying on its side (item 1824: as
 * their food was when it was built: a mackerel 11.4 across, 14.1 now, a rice ball 10.4 long, 11 now)
 */
export const SET_TRAY: Readonly<Record<SetCell, { x0: number; x1: number; z0: number; z1: number; floor: number; room: number }>> = {
  main: { x0: -0.255, x1: 0.255, z0: 0.023, z1: 0.153, floor: 0.0105, room: 0.0805 },
  rice: { x0: -0.255, x1: -0.146, z0: -0.153, z1: 0.001, floor: 0.008, room: 0.083 },
  side: { x0: -0.124, x1: 0.255, z0: -0.153, z1: 0.001, floor: 0.021, room: 0.07 },
}
/**
 * (item 1824) Where food can lie in the cedar box: its main cell, in the same frame (the two stand in the same place, BOX_Z0 to BOX_Z1's middle
 * their middle; roasting/takeout builds the cell round this), a centimetre in from its walls; laid on its leaf, under its lid's top board (a cap
 * with a rim of its own over the box's: 84 mm up, 2 to spare)
 */
export const CEDAR_CELL = { x0: -0.272, x1: 0.158, z0: -0.01, z1: 0.162, floor: 0.0095, room: 0.0725 } as const
/** a cell of either box, as food's laid in it */
export type BoxCell = SetCell | 'cedar'
type CellRoom = { x0: number; x1: number; z0: number; z1: number; floor: number; room: number }
export const BOX_CELL: Readonly<Record<BoxCell, CellRoom>> = { ...SET_TRAY, cedar: CEDAR_CELL }
/** the smallest a set's food is planned in its bento to fit its cell (item 1824: a quarter smaller at most, it was a fifth: what's grilled is a
 * good deal bigger than it was, and so still is there); an order that would need it smaller in its cedar box */
export const SET_CROWD_MIN = 0.75
/** the smallest a portion's drawn in its box, its kind planned to fit: Roasting sizes each to the room its place has (a portion can be a
 * little bigger than its kind is, Dish's jitter), no smaller than this, or than it's planned */
export const SET_CROWD_LEAST = 0.6
/** between two things in one cell, at least */
export const SET_GAP = 0.006
/** where one of an order's grilled things lies in its box: the cell it's in (a vegetable may be in the long one), its food's middle (the
 * tray's frame, x and z), the room it has there each way (along the bento and across it: its own and its share of what's free about it) and
 * how much smaller than the takeaway's size it's planned (`k`: 1, or less where its cell's crowded or shallow; Roasting sizes each to its room) */
export type SetPlace = { id: string; cell: BoxCell; x: number; z: number; along: number; across: number; k: number }
type Laid = Omit<SetPlace, 'id' | 'cell'>
/** every way of sharing `n` things out in rows, three rows at most (no cell's deep enough for more), those in a row in the order they were asked for */
function rowings(n: number): number[][][] {
  let ways: number[][][] = [[]]
  for (let i = 0; i < n; i++) ways = ways.flatMap((rows) => [...rows.map((_, j) => rows.map((r, q) => (q === j ? [...r, i] : r))), ...(rows.length < 3 ? [[...rows, [i]]] : [])])
  return ways
}
/**
 * What's to lie in one cell laid out in it: in rows along it, the rows side by side across it, shared out whichever way leaves them biggest. (Item
 * 1824: it was all end to end or all side by side; a fish with two skewers beside it in the cedar box, laid 57 mm apart whatever their size, lay
 * half in one another.) Each no higher than the room under the lid on its own account (a potato taller than the cell is that much smaller; what
 * lies beside it isn't), all of them as much smaller again as the cell needs, no more; what's free shared out between them. `k`: the smallest
 * any of them is planned
 */
function fitCell(sizes: readonly LieSize[], r: CellRoom): { k: number; at: Laid[] } {
  if (!sizes.length) return { k: 1, at: [] }
  const L = r.x1 - r.x0, W = r.z1 - r.z0, own = sizes.map((s) => Math.min(1, r.room / s.hi))
  const long = (row: readonly number[]) => row.reduce((t, i) => t + sizes[i].len * own[i], 0), wide = (row: readonly number[]) => Math.max(...row.map((i) => sizes[i].wid * own[i]))
  let k = 0, rows: number[][] = []
  for (const way of rowings(sizes.length)) {
    const c = Math.min(1, (W - SET_GAP * (way.length - 1)) / way.reduce((t, row) => t + wide(row), 0), ...way.map((row) => (L - SET_GAP * (row.length - 1)) / long(row)))
    if (c > k + 1e-9) { k = c; rows = way }
  }
  const at: Laid[] = [], freeZ = (W - SET_GAP * (rows.length - 1) - k * rows.reduce((t, row) => t + wide(row), 0)) / rows.length
  let z = r.z0
  for (const row of rows) {
    const across = wide(row) * k + freeZ, freeX = (L - SET_GAP * (row.length - 1) - k * long(row)) / row.length
    let x = r.x0
    for (const i of row) {
      const along = sizes[i].len * own[i] * k + freeX
      at[i] = { x: x + along / 2, z: z + across / 2, along, across, k: own[i] * k }
      x += along + SET_GAP
    }
    z += across + SET_GAP
  }
  return { k: k * Math.min(...own), at }
}
/** the fewest grilled things an order's bento has: one on its own is in the cedar box */
export const SET_LEAST = 2
/**
 * How an order's grilled things are laid in its bento: its rice ball in the rice's cell, the rest shared out between the long one and the
 * vegetables', each in its own unless they all come out bigger otherwise (a set's king oysters beside its saury, a second fish on the salad), by
 * their sizes (boxSize); the long one, in front, never empty. Null if it can't go in a bento (fewer than SET_LEAST, a second rice ball, more of
 * any than its cell takes, or a cell still too crowded)
 */
export function setPlan(orders: readonly string[]): SetPlace[] | null {
  const ids = orders.filter((id) => boxFor(id) === 'cedar'), rice = ids.filter((id) => setCellOf(id) === 'rice'), rest = ids.filter((id) => setCellOf(id) !== 'rice')
  if (ids.length < SET_LEAST || !rest.length || rice.length > SET_CELLS.rice || rest.length > SET_CELLS.main + SET_CELLS.side) return null
  let best: { big: number; plan: SetPlace[] } | null = null
  // (each way of sharing the rest out: a bit a thing, set for the long cell)
  for (let way = 1; way < 1 << rest.length; way++) {
    const cells: Record<SetCell, string[]> = { rice, main: rest.filter((_, i) => way & (1 << i)), side: rest.filter((_, i) => !(way & (1 << i))) }
    if (cells.main.length > SET_CELLS.main || cells.side.length > SET_CELLS.side) continue
    let k = 1
    const plan = (['rice', 'main', 'side'] as const).flatMap((c) => {
      const f = fitCell(cells[c].map(boxSize), SET_TRAY[c])
      k = Math.min(k, f.k)
      return cells[c].map((id, i): SetPlace => ({ id, cell: c, ...f.at[i] }))
    })
    // (how big they all come out; a twentieth less for each out of its own cell)
    const away = plan.reduce((n, p) => n + (p.cell === setCellOf(p.id) ? 0 : 1), 0)
    const big = plan.reduce((n, p) => n + p.k, 0) * 0.95 ** away
    if (k >= SET_CROWD_MIN && (!best || big > best.big)) best = { big, plan }
  }
  return best?.plan ?? null
}
/** whether a bento laid out as `plan` has plain rice in its rice's cell: no rice ball there (roasting/setBento puts it in) */
export const plainRice = (plan: readonly SetPlace[]) => !plan.some((p) => p.cell === 'rice')
/** (item 1824) how they're laid in the cedar box: all of them in its main cell, as big as it has room for them (however small that is: there's no
 * other box for them) */
export function cedarPlan(orders: readonly string[]): SetPlace[] {
  const ids = orders.filter((id) => boxFor(id) === 'cedar')
  const { at } = fitCell(ids.map(boxSize), CEDAR_CELL)
  return ids.map((id, i) => ({ id, cell: 'cedar', ...at[i] }))
}
/** whether what's grilled of an order goes in the compartment bento: two things or more, and all of it fits its cells (setPlan) */
export const setFits = (orders: readonly string[]) => setPlan(orders) !== null

/** an order's packing: how many of its grilled pieces are laid in from the fire (Roasting's `items`), whether in the compartment bento
 * (`set`, item 1783) or the cedar box, where each lies in it (`plan`), and the dish its clamshell holds (one at most: sideAllowed lets a
 * takeaway have one dish from the stations) */
export function packOf(orders: readonly string[]): { grilled: number; set: boolean; plan: SetPlace[]; pulp: string | null } {
  let grilled = 0, pulp: string | null = null
  for (const id of orders) {
    const b = boxFor(id)
    if (b === 'cedar') grilled++
    else if (b === 'pulp' && pulp === null) pulp = id
  }
  const plan = setPlan(orders)
  return { grilled, set: plan !== null, plan: plan ?? cedarPlan(orders), pulp }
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
export const SET_SAYS = { title: '外帶定食便當', hint: '點兩樣以上烤物裝這盒：飯、烤魚或肉、烤蔬菜各放一格，沒點飯糰就鋪白飯｜烤好一格一格放進去，壓上透明蓋，外場裝袋拿去收銀台' }
/** what the cedar boxes say now the sets go out in their own (item 1783: 「外帶與外送的菜裝在這裡」 was every takeaway's) */
export const CEDAR_SAYS = { title: '外帶便當', hint: '烤魚、串燒單點外帶裝在這個杉木折箱｜裝好蓋上蓋子、綁上繩子，外場拿去收銀台交給客人' }
