/**
 * The plates a seat's order is served on (item 228, the owner's, 2026-11-16: 「盤子種類自己設計吧，這麼大一個盤子就裝那點東西」; before,
 * item 169, two round plates, a big and a small, and a fillet or a rice cake lay alone in the middle of a plate twice its size). As an
 * izakaya serves: a whole fish, a squid or anything on its stick on the long plate (長角皿, a yakizakana-zara), as long as a saury and
 * not much wider than two; cut fillets, or a few loose things, on a round plate (丸皿) a hand across; one loose thing alone (a rice cake,
 * a rice ball, a potato) on a little plate (豆皿). What's served in its own bowl or cup (the miso soup, the rice, the sake) doesn't count.
 * One plate to a seat's order, as before (the plates counted, carried and washed as they were); its kind is how it looks.
 */
import { DISHES } from '@/data/menu'

export type PlateKind = 'long' | 'round' | 'mame'

/** what's served in its own bowl or cup, not on the plate */
export const OFF_PLATE: ReadonlySet<string> = new Set(['MisoSoup', 'Rice', 'Sake'])
/** grilled loose, on no stick (the menu's own list: the potatoes in their foil, what's toasted on the net) */
export const LOOSE_DISHES: ReadonlySet<string> = new Set(DISHES.flatMap((d) => d.roast?.loose ?? []))
/** cut fillets: their iron skewer pulled out as they're plated, a short piece left */
export const FILLETS: ReadonlySet<string> = new Set(['Salmon', 'Buri', 'Gindara'])

/** how much of a plate each thing on it takes (item 272): a cut fillet two, a loose thing (a rice cake, a rice ball, a potato) one; the round
 * plate holds two (a fillet, or two loose things), the little one one; anything long goes on the long one. (Item 1333: it held four, two
 * fillets or a fillet and two loose things; brought to their served sizes a fillet is 10 to 11 cm by 6 to 7.5, and two lay one on the other
 * on a plate 13 cm across, 2.1 cm over its rim (tests/e2e/_plate1333.mjs): a fillet and anything with it now on the long one, end to end) */
export const PLATE_ROOM: Record<'round' | 'mame', number> = { round: 2, mame: 1 }
export const roomOf = (id: string) => (FILLETS.has(id) ? 2 : 1)

/** the plate a seat's order goes on: the long one for anything long (a whole fish, the squid, a skewer) or for more than a round plate holds,
 * the round one for fillets or a few loose things, the little one for one loose thing alone (item 272, the owner's: 「擺盤跟比例也是，會讓人覺得
 * 遊戲有點隨便做的感覺」: the round plate was half again too big for what lay on it). (Item 1333: by how long each lies served (SERVED_LEN): a
 * loose thing longer than the round plate holds (a sweet potato) on the long one, and one longer than the little one holds not on it) */
export const plateFor = (orders: readonly string[]): PlateKind => {
  const on = orders.filter((id) => !OFF_PLATE.has(id))
  if (on.some((id) => (!LOOSE_DISHES.has(id) && !FILLETS.has(id)) || servedLen(id) > fitsOn('round'))) return 'long'
  const room = on.reduce((a, id) => a + roomOf(id), 0)
  return room <= PLATE_ROOM.mame && on.every((id) => LOOSE_DISHES.has(id) && servedLen(id) <= fitsOn('mame')) ? 'mame' : room <= PLATE_ROOM.round ? 'round' : 'long'
}

/** each plate's size (the bar's units): its length and its width (a round one's both its diameter). The long one fits a saury (0.27) with
 * a little to spare at either end; the round one two fillets side by side (each about 0.08 by 0.045) and not much more, a hand across; the
 * little one a rice cake (0.04) or a rice ball with a rim round it (item 272: 0.17 and 0.11 before, a fillet or three little things lay in the
 * middle of a plate two or three times their size) */
export const PLATE_DIMS: Record<PlateKind, { l: number; w: number }> = { long: { l: 0.3, w: 0.115 }, round: { l: 0.13, w: 0.13 }, mame: { l: 0.085, w: 0.085 } }
/** (item 1333) how near what's on a plate comes to its edge at the most, and how far apart things lie end to end or side by side on it (the
 * bar's metres) */
export const PLATE_EDGE = 0.004, PLATE_GAP = 0.008

/**
 * How long each thing grilled lies on its plate once served (the bar's metres, as PLATE_DIMS: its food, not its stick, end to end). Item
 * 1333, the owner's 「食物比例真的太小了」, item 272 again (272 made the round and little plates smaller, the food on them as it was): the owner
 * circled two scallop skewers on a long plate, each two fifths of its length and a third of its width; a daikon steak lay 4 cm across, a
 * hokke half the plate, a fillet two thirds of its round plate. Now as an izakaya's plate shows them, a little generous for a camera a step
 * back: a whole fish most of the long plate (a saury end to end, a cm to spare at either end), a skewer three fifths of it, a fillet four
 * fifths of its round plate, a rice cake, a rice ball or a daikon steak most of its little one.
 */
export const SERVED_LEN: Readonly<Record<string, number>> = {
  // (whole fish, the squid: the long plate)
  Fish: 0.21, ExtraFish: 0.21, Saury: 0.27, Mackerel: 0.22, Aji: 0.22, Iwashi: 0.19, Shishamo: 0.15, Hokke: 0.24, Nodoguro: 0.24, Squid: 0.27,
  // (cut fillets: the round plate)
  Salmon: 0.11, Buri: 0.11, Gindara: 0.1,
  // (on their sticks: half the long plate and more, the long ones three fifths; what's in chunks (a sausage, paprika, shishito, cherry
  // tomatoes) or in a heap (the blood cake, three sticks of burdock) a third and more: brought as long as the rest they'd be a fist's chunks,
  // the burdock wider than its plate (servedBoost holds them to SERVED_THICK and the plate's width))
  Yakitori: 0.15, PorkBelly: 0.15, Scallop: 0.18, ShrimpSkewer: 0.18, Sausage: 0.13, Tomato: 0.13, Piman: 0.155, Paprika: 0.11, Shishito: 0.135,
  Okra: 0.16, Asparagus: 0.19, KingOyster: 0.15, GrilledShiitake: 0.2, Negi: 0.17, Carrot: 0.17, Gobo: 0.11, Eggplant: 0.18, Cucumber: 0.17,
  BloodCake: 0.12, GrilledCorn: 0.16,
  // (loose: the little plate alone, but the sweet potato, as long as a skewer)
  Potato: 0.072, SweetPotato: 0.17, NetMochi: 0.062, Onigiri: 0.07, Onion: 0.07, Daikon: 0.068,
}
/** how long a thing lies served (0 for what isn't grilled) */
export const servedLen = (id: string) => SERVED_LEN[id] ?? 0
/** the longest thing a plate of a kind takes, end to end: the long one a cm short of each end, a round or a little one nine tenths across */
export const fitsOn = (kind: PlateKind) => (kind === 'long' ? PLATE_DIMS.long.l - 0.02 : 0.9 * PLATE_DIMS[kind].w)
/** how much bigger a thing's drawn served than its model comes out at the plates' old size, at most (brought nearly three times as big, the
 * burdock's three sticks were logs: tests/e2e/_food1333.mjs, item 1333) */
export const BOOST_MAX = 2.2
/** the thickest a thing's drawn served (the bar's metres): brought to their lengths, a paprika's chunks would come out 8 cm, a sausage 6.6 */
export const SERVED_THICK = 0.055
/** the widest a thing's drawn on its own plate: the long one's width but PLATE_EDGE either side (a fish's fins to its rims), a round or a
 * little one nine tenths of it */
export const widthOn = (kind: PlateKind) => (kind === 'long' ? PLATE_DIMS.long.w - 2 * PLATE_EDGE : fitsOn(kind))
/**
 * How much bigger a thing is drawn on its plate than at the plates' old size (Roasting's BAR_FOOD_SCALE, the fire's size times it): `size`
 * its length, width and thickness there (the bar's metres, longest first), as its model comes out; brought to SERVED_LEN (times `vary`, its
 * portion's own: servedVary), never smaller for that (the shrimp, as long already), at most BOOST_MAX; and never longer than its own plate
 * takes (fitsOn), wider than it (widthOn) or thicker than SERVED_THICK: smaller than its model if it must be (the squid and a saury ran over
 * the long plate's ends, a potato its little one's). 1 for what has no served length, or no size measured
 */
export function servedBoost(id: string, size: readonly [number, number, number], vary = 1): number {
  const want = SERVED_LEN[id], [l, w, h] = size
  if (!want || !(l > 0)) return 1
  const kind = plateFor([id])
  return Math.min(Math.max(1, (want * vary) / l), BOOST_MAX, fitsOn(kind) / l, w > 0 ? widthOn(kind) / w : Infinity, h > 0 ? SERVED_THICK / h : Infinity)
}
/** how much one portion's length is off SERVED_LEN, either way, at most: every portion a little different, as a kitchen's are (the models'
 * own sizes vary 0.78 to 1.22, Dish's jitter: each brought to its length, they'd all be the one length) */
export const SERVED_VARY = 0.08
/** a portion's own length against SERVED_LEN (1 - SERVED_VARY .. 1 + SERVED_VARY): the same every time for the same piece (`key`) */
export function servedVary(key: string): number {
  let h = 2166136261
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  return 1 + SERVED_VARY * (((h >>> 0) % 2001) / 1000 - 1)
}

/** how far apart what's on a plate lies, side by side across it (the bar's units): the first in the middle, then one either side, a fourth
 * on top of the first row (as before); close enough on the long plate that three whole fish overlap a little, as a plated row does. (Item
 * 1333: only for what's put on a plate beyond what was ordered for it (plateSpotFor), and a server's tray before item 1333's places) */
export const PLATE_SPREAD: Record<PlateKind, number> = { long: 0.034, round: 0.034, mame: 0.022 }

/** where the n-th thing put on a plate lies, across it, in units of PLATE_SPREAD (the first in the middle, the next to one side, the third
 * to the other), and which layer it's in */
export const plateSide = (row: number) => ({ across: [0, -1, 1][row % 3], layer: Math.floor(row / 3) })

/** a place on a plate: across it and along it from its middle (the bar's metres, the plate as it lies at its customer's place: its length
 * along their counter), and which layer it's in */
export type PlateSpot = { across: number; along: number; layer: number }
/** (item 1333) how big each thing grilled lies served (the bar's metres: its length, and its width across it), its model brought to it as
 * servedBoost brings it (the models measured by tests/e2e/_sizes1333.mjs; tests/bdd/served-size checks them against servedBoost): what a
 * plate's places are planned by, before what goes on it is grilled. (Item 1556, the food drawn plumper: measured again, each model's own
 * size without the random size Dish gives each portion (_sizes1556.mjs)) A raft of spears (asparagus, okra) or of slices (king oyster) the long
 * plate's width; a skewer of chunks 4 to 6 cm wide, a fillet 6 to 7.5 */
export const SERVED_FOOT: Readonly<Record<string, readonly [number, number]>> = {
  Fish: [0.222, 0.082], ExtraFish: [0.222, 0.082], Saury: [0.273, 0.053], Mackerel: [0.243, 0.076], Aji: [0.22, 0.072], Iwashi: [0.19, 0.062],
  Shishamo: [0.15, 0.03], Hokke: [0.24, 0.092], Nodoguro: [0.199, 0.103], Squid: [0.27, 0.078],
  Salmon: [0.11, 0.062], Buri: [0.11, 0.067], Gindara: [0.1, 0.062],
  Yakitori: [0.15, 0.049], PorkBelly: [0.15, 0.05], Scallop: [0.18, 0.056], ShrimpSkewer: [0.242, 0.062], Sausage: [0.13, 0.053],
  Tomato: [0.13, 0.048], Piman: [0.135, 0.063], Paprika: [0.096, 0.056], Shishito: [0.138, 0.097], Okra: [0.146, 0.107], Asparagus: [0.174, 0.107],
  KingOyster: [0.15, 0.102], GrilledShiitake: [0.2, 0.061], Negi: [0.17, 0.043], Carrot: [0.17, 0.032], Gobo: [0.11, 0.099], Eggplant: [0.18, 0.05],
  Cucumber: [0.17, 0.068], BloodCake: [0.106, 0.05], GrilledCorn: [0.16, 0.046],
  Potato: [0.077, 0.046], SweetPotato: [0.17, 0.051], NetMochi: [0.062, 0.047], Onigiri: [0.07, 0.066], Onion: [0.07, 0.061], Daikon: [0.068, 0.068],
}
/** (item 1669) what's grilled on a stick laid out on its plate, off it (game/service/offSkewer), as much longer and wider than its stick's line
 * as it comes out at the most (Roasting's, as each kind's first portion is made): what it's planned by in place of SERVED_FOOT's line */
const LAID_SHARE = new Map<string, readonly [number, number]>()
/** (item 1669) note how much longer and wider (along the plate, across it) a kind is laid out than its stick's line (null: as its line); the
 * plates' plans made afresh */
export function setLaidShare(id: string, share: readonly [number, number] | null) {
  const was = LAID_SHARE.get(id)
  if (share ? was?.[0] === share[0] && was?.[1] === share[1] : !was) return
  if (share) LAID_SHARE.set(id, share); else LAID_SHARE.delete(id)
  PLANS.clear()
  CROWDS.clear()
}
const footOf = (id: string): readonly [number, number] => {
  const f = SERVED_FOOT[id] ?? [servedLen(id) || 0.07, 0.05], k = LAID_SHARE.get(id)
  return k ? [f[0] * k[0], f[1] * k[1]] : f
}
/** (item 1333) how much of the smaller of two things lies under the other: their outlines' overlap (boxes on the plate, `fa` and `fb` their
 * [length, width]) over the smaller's area (0 to 1) */
export function lapOf(a: PlateSpot, fa: readonly [number, number], b: PlateSpot, fb: readonly [number, number]): number {
  const across = Math.min(a.across + fa[1] / 2, b.across + fb[1] / 2) - Math.max(a.across - fa[1] / 2, b.across - fb[1] / 2)
  const along = Math.min(a.along + fa[0] / 2, b.along + fb[0] / 2) - Math.max(a.along - fa[0] / 2, b.along - fb[0] / 2)
  return across > 0 && along > 0 ? (across * along) / Math.min(fa[0] * fa[1], fb[0] * fb[1]) : 0
}
type Foot = readonly (readonly [number, number])[]
/** (item 1333) things laid out on a plate in rows (each a list of indices into `foot`): along each row end to end, the longest first, a
 * little apart, drawn together evenly where they're longer than the plate (its length less its edges): a little of one on the next; the rows
 * side by side across it, the longest row at the back, a little apart in its middle where they fit, else drawn together evenly from edge to
 * edge (each lying a little over the next, as three skewers on one plate do: Roasting lays each on what's under it, item 271) */
function laid(kind: PlateKind, foot: Foot, rows: readonly (readonly number[])[]): PlateSpot[] {
  const spots: PlateSpot[] = foot.map(() => ({ across: 0, along: 0, layer: 0 }))
  const long = PLATE_DIMS[kind].l - 2 * PLATE_EDGE, span = PLATE_DIMS[kind].w - 2 * PLATE_EDGE
  const lens = rows.map((r) => r.reduce((a, i) => a + foot[i][0], 0)), wides = rows.map((r) => r.reduce((a, i) => Math.max(a, foot[i][1]), 0))
  const n = rows.length, all = wides.reduce((a, w) => a + w, 0)
  const gapX = n < 2 ? 0 : all + (n - 1) * PLATE_GAP <= span ? PLATE_GAP : (span - all) / (n - 1)
  let x = -(all + (n - 1) * gapX) / 2
  for (const j of rows.map((_, j) => j).sort((a, b) => lens[b] - lens[a] || a - b)) {
    const r = [...rows[j]].sort((a, b) => foot[b][0] - foot[a][0] || a - b), m = r.length
    const gapY = m < 2 ? 0 : lens[j] + (m - 1) * PLATE_GAP <= long ? PLATE_GAP : (long - lens[j]) / (m - 1)
    let y = -(lens[j] + (m - 1) * gapY) / 2
    // (each kept on the plate: drawn together, a long one between two short ones ran over its end)
    for (const i of r) { spots[i] = { across: clampTo(x + wides[j] / 2, span / 2 - wides[j] / 2), along: clampTo(y + foot[i][0] / 2, long / 2 - foot[i][0] / 2), layer: 0 }; y += foot[i][0] + gapY }
    x += wides[j] + gapX
  }
  return spots
}
/** (more than PLAN_ALL things on a long plate) the longest first, each into the first row with room for it end to end, else a row of its own */
function firstFit(foot: Foot): number[][] {
  const long = PLATE_DIMS.long.l - 2 * PLATE_EDGE
  const rows: { at: number[]; len: number }[] = []
  for (const i of foot.map((_, i) => i).sort((a, b) => foot[b][0] - foot[a][0] || a - b)) {
    const row = rows.find((r) => r.len + PLATE_GAP + foot[i][0] <= long)
    if (row) { row.at.push(i); row.len += PLATE_GAP + foot[i][0] } else rows.push({ at: [i], len: foot[i][0] })
  }
  return rows.map((r) => r.at)
}
/** (item 1333) how many things on a long plate have every way of putting them in rows tried (six: 203 ways; more, firstFit's) */
export const PLAN_ALL = 6
/** (item 1333) two ways of laying a plate out as good as each other: what lies over another differs by less than this (of the smaller) */
const ALIKE = 0.02
/** (plateLayout's and plateCrowd's, for each plate and order: every piece of an order served looks up its place in the same plan) */
const PLANS = new Map<string, readonly PlateSpot[]>()
const CROWDS = new Map<string, number>()
/** (item 1333) how much smaller everything on a plate too full for it is served, tried in turn (plateCrowd): at most a fifth */
export const CROWD_STEPS: readonly number[] = [1, 0.95, 0.9, 0.85, 0.8]
/** (item 1333) how much of the smaller of two things on a plate may lie under the other before what's on it is served smaller (plateCrowd) */
export const CROWD_LAP = 0.3
/**
 * (item 1333) Where each thing on a plate lies, `ids` what's on it as ordered: across it and along it from its middle (the bar's metres), as
 * SERVED_FOOT has their sizes. Planned from the whole order. On the long plate every way of putting them in rows is tried (up to PLAN_ALL
 * things; more, firstFit's), each laid out (laid: end to end along a row, the rows side by side across the plate, the longest at the back,
 * as a fish lies behind what's served with it), and the one kept where the most any lies over another is least (lapOf; then the least
 * altogether; then the fewest rows: end to end along it, as a long plate's laid). On a round or a little plate each thing a row of its own
 * across it. Brought to their served sizes, the old places (the first in the middle, the next either side 3.4 cm off, item 557) had them
 * off the plate's edge by as much as 2.9 cm, and one lying wholly on another; this item's first plan (the longest first into the first row
 * with room, firstFit's; the rows spread edge to edge) a whole nodoguro over the whole of a salmon fillet beside it, where the two fitted
 * end to end but for 0.5 cm (tests/e2e/_plate1333.mjs). Some orders are more than a long plate holds (a whole squid is most of one): what's
 * on it is served a little smaller (plateCrowd), laid out at that size, and what's served last lies a little on what's there before it
 */
export function plateLayout(kind: PlateKind, ids: readonly string[]): readonly PlateSpot[] {
  const key = `${kind}|${ids.join(',')}`
  const known = PLANS.get(key)
  if (known) return known
  const best = planned(kind, ids, plateCrowd(kind, ids)).spots
  if (PLANS.size > 256) PLANS.clear()
  PLANS.set(key, best)
  return best
}
/** (plateLayout's) the plan for `ids` on a `kind` of plate, each SERVED_FOOT's size times `s`, and the most any lies over another (lapOf) */
function planned(kind: PlateKind, ids: readonly string[], s: number): { spots: PlateSpot[]; most: number } {
  const foot = ids.map((id): readonly [number, number] => { const [l, w] = footOf(id); return [l * s, w * s] }), n = ids.length
  const lapMost = (spots: readonly PlateSpot[]) => {
    let m = 0
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) m = Math.max(m, lapOf(spots[i], foot[i], spots[j], foot[j]))
    return m
  }
  if (kind !== 'long' || n > PLAN_ALL) { const spots = laid(kind, foot, kind !== 'long' ? ids.map((_, i) => [i]) : firstFit(foot)); return { spots, most: lapMost(spots) } }
  let best: PlateSpot[] = [], most = Infinity, sum = Infinity, rowsOf = Infinity, worst = 0
  // (every way of putting them in rows: the k-th thing in row g[k], each row first used by the lowest thing in it)
  const g = new Array<number>(n).fill(0)
  const walk = (k: number, top: number) => {
    if (k < n) { for (let r = 0; r <= top + 1; r++) { g[k] = r; walk(k + 1, Math.max(top, r)) } return }
    const rows: number[][] = []
    g.forEach((r, i) => (rows[r] ??= []).push(i))
    const spots = laid(kind, foot, rows)
    let m = 0, t = 0
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const l = lapOf(spots[i], foot[i], spots[j], foot[j]); m = Math.max(m, l); t += l }
    const qm = Math.round(m / ALIKE), qt = Math.round(t / ALIKE)
    if (qm < most || (qm === most && (qt < sum || (qt === sum && rows.length < rowsOf)))) { best = spots; most = qm; sum = qt; rowsOf = rows.length; worst = m }
  }
  if (n) walk(1, 0)
  return { spots: best, most: worst }
}
/**
 * (item 1333) How big what's on a plate too full for it is served, against SERVED_LEN's (1: as it is): the first of CROWD_STEPS at which, laid
 * out as plateLayout lays it, the most any lies over another is CROWD_LAP of the smaller at the most; none, the last (a fifth smaller). As a
 * cook plates a smaller squid on a plate that's to hold a skewer beside it, and still twice the size it was before this item: brought to their
 * served sizes, a whole squid is most of a long plate, and a skewer served beside it lay over half of it (two orders in ten); a fifth smaller
 * at the most, two in a hundred still do (tests/bdd/plate-spot)
 */
export function plateCrowd(kind: PlateKind, ids: readonly string[]): number {
  const key = `${kind}|${ids.join(',')}`
  const known = CROWDS.get(key)
  if (known !== undefined) return known
  let s = CROWD_STEPS[CROWD_STEPS.length - 1]
  for (const t of CROWD_STEPS) if (planned(kind, ids, t).most <= CROWD_LAP) { s = t; break }
  if (CROWDS.size > 256) CROWDS.clear()
  CROWDS.set(key, s)
  return s
}
/** (item 1333) how big what's served on a seat's plate is against SERVED_LEN's, for its whole order (plateCrowd, of what's grilled for it) */
export const crowdFor = (orders: readonly string[]) => plateCrowd(plateFor(orders), orders.filter((o) => servedLen(o) > 0))
const clampTo = (v: number, r: number) => (r <= 0 ? 0 : Math.min(r, Math.max(-r, v)))
/**
 * (item 1333) A place on a plate kept so that what lies there, `half` either side of its middle across the plate and `halfLen` along it (its
 * own size, as it's served: a portion's own length and its model's own width differ from SERVED_FOOT's), is on the plate, PLATE_EDGE in from
 * its edge: the long one's sides and ends; a round one's rim, what's on it taken as an ellipse its size. Wider than the plate leaves room
 * for: in its middle
 */
export function keepOn(kind: PlateKind, s: PlateSpot, half: number, halfLen: number): PlateSpot {
  if (kind === 'long') {
    return { across: clampTo(s.across, PLATE_DIMS.long.w / 2 - PLATE_EDGE - half), along: clampTo(s.along, PLATE_DIMS.long.l / 2 - PLATE_EDGE - halfLen), layer: s.layer }
  }
  const rim = PLATE_DIMS[kind].w / 2 - PLATE_EDGE, y = Math.abs(s.along)
  // (how far its farthest point is from the plate's middle, its middle `x` across it)
  const far = (x: number) => {
    let most = 0
    for (let k = 0; k <= 16; k++) { const t = (k / 16) * (Math.PI / 2); most = Math.max(most, Math.hypot(x + half * Math.cos(t), y + halfLen * Math.sin(t))) }
    return most
  }
  const x0 = Math.abs(s.across)
  if (far(x0) <= rim) return s
  if (far(0) > rim) return { across: 0, along: s.along, layer: s.layer }
  let lo = 0, hi = x0
  for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; if (far(mid) <= rim) lo = mid; else hi = mid }
  return { across: Math.sign(s.across) * lo, along: s.along, layer: s.layer }
}
/**
 * (item 1333) Where the `k`-th `id` of a seat's order (`orders`, as it was ordered) lies on its plate (plateFor's): its place in plateLayout,
 * planned from what's grilled for that order (what's served in its own bowl, or comes from the stove, the fryer or the board, isn't on it),
 * kept on the plate for its own size (keepOn: `half` across, `halfLen` along); one beyond what's ordered of it beside the rest, as before
 * (plateSide)
 */
export function plateSpotFor(orders: readonly string[], id: string, k: number, half = 0, halfLen = 0): PlateSpot {
  const kind = plateFor(orders)
  const on = orders.filter((o) => servedLen(o) > 0)
  let seen = 0, at = -1
  for (let i = 0; i < on.length && at < 0; i++) if (on[i] === id && seen++ === k) at = i
  let s: PlateSpot
  if (at >= 0) s = { ...plateLayout(kind, on)[at] }
  else { const d = plateSide(k); s = { across: d.across * PLATE_SPREAD[kind], along: 0, layer: d.layer } }
  return keepOn(kind, s, half, halfLen)
}
