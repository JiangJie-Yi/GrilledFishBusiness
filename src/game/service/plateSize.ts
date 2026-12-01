/**
 * The plates a seat's order is served on (item 228, the owner's, 2026-11-16: 「盤子種類自己設計吧，這麼大一個盤子就裝那點東西」; before,
 * item 169, two round plates, a big and a small, and a fillet or a rice cake lay alone in the middle of a plate twice its size). As an
 * izakaya serves: a whole fish, a squid or anything on its stick on the long plate (長角皿, a yakizakana-zara), as long as a saury and
 * not much wider than two; cut fillets, or a few loose things, on a round plate (丸皿) a hand across; one loose thing alone (a rice cake,
 * a rice ball, a potato) on a little plate (豆皿). What's served in its own bowl or cup (the miso soup, the rice, the sake) doesn't count.
 * One plate to a seat's order, as before (the plates counted, carried and washed as they were); its kind is how it looks.
 */
import { DISHES } from '@/data/menu'
import { platedBarLen } from './plateFood'

export type PlateKind = 'long' | 'round' | 'mame'

/** what's served in its own bowl or cup, not on the plate */
export const OFF_PLATE: ReadonlySet<string> = new Set(['MisoSoup', 'Rice', 'Sake'])
/** grilled loose, on no stick (the menu's own list: the potatoes in their foil, what's toasted on the net) */
export const LOOSE_DISHES: ReadonlySet<string> = new Set(DISHES.flatMap((d) => d.roast?.loose ?? []))
/** cut fillets: their iron skewer pulled out as they're plated, a short piece left */
export const FILLETS: ReadonlySet<string> = new Set(['Salmon', 'Buri', 'Gindara'])

/** how much of a plate each thing on it takes (item 272): a cut fillet two, a loose thing (a rice cake, a rice ball, a potato) one; a round
 * plate holds four (two fillets, a fillet and two loose things, four loose things), the little one one; anything long goes on the long one */
export const PLATE_ROOM: Record<'round' | 'mame', number> = { round: 4, mame: 1 }
export const roomOf = (id: string) => (FILLETS.has(id) ? 2 : 1)

/** the plate a seat's order goes on: the long one for anything long (a whole fish, the squid, a skewer) or for more than a round plate holds,
 * the round one for fillets or a few loose things, the little one for one loose thing alone (item 272, the owner's: 「擺盤跟比例也是，會讓人覺得
 * 遊戲有點隨便做的感覺」: the round plate was half again too big for what lay on it). (Item 1131: and each only on a plate it fits on, as it lies
 * there at its own size (game/service/plateFood): a sweet potato in its foil alone, 0.25 m, went on the little one, 0.17, half again as
 * long as it) */
export const plateFor = (orders: readonly string[]): PlateKind => {
  const on = orders.filter((id) => !OFF_PLATE.has(id))
  if (on.some((id) => !LOOSE_DISHES.has(id) && !FILLETS.has(id))) return 'long'
  const room = on.reduce((a, id) => a + roomOf(id), 0)
  const fits = (kind: PlateKind) => on.every((id) => platedBarLen(id) <= PLATE_DIMS[kind].l)
  return room <= PLATE_ROOM.mame && on.every((id) => LOOSE_DISHES.has(id)) && fits('mame') ? 'mame' : room <= PLATE_ROOM.round && fits('round') ? 'round' : 'long'
}

/** each plate's size (the bar's units): its length and its width (a round one's both its diameter). The long one fits a saury (0.27) with
 * a little to spare at either end; the round one two fillets side by side (each about 0.08 by 0.045) and not much more, a hand across; the
 * little one a rice cake (0.04) or a rice ball with a rim round it (item 272: 0.17 and 0.11 before, a fillet or three little things lay in the
 * middle of a plate two or three times their size) */
// (item 1131: what's on them at its own size by the seat's measure (game/service/plateFood), the long one and how it's laid out LONG_K of what
// they were: it fits that saury, 0.38 m (a real one for a saury is 33 to 36 cm), 0.3 by 0.115 before; the little one a potato in its foil,
// at that measure, 0.09, 0.085 before; the round one as it was, two fillets side by side)
export const LONG_K = 0.75
export const PLATE_DIMS: Record<PlateKind, { l: number; w: number }> = { long: { l: 0.3 * LONG_K, w: 0.115 * LONG_K }, round: { l: 0.13, w: 0.13 }, mame: { l: 0.09, w: 0.09 } }

/** how far apart what's on a plate lies, side by side across it (the bar's units): the first in the middle, then one either side, a fourth
 * on top of the first row (as before); close enough on the long plate that three whole fish overlap a little, as a plated row does */
export const PLATE_SPREAD: Record<PlateKind, number> = { long: 0.034 * LONG_K, round: 0.034, mame: 0.022 * (0.09 / 0.085) }

/** where the n-th thing put on a plate lies, across it, in units of PLATE_SPREAD (the first in the middle, the next to one side, the third
 * to the other), and which layer it's in */
export const plateSide = (row: number) => ({ across: [0, -1, 1][row % 3], layer: Math.floor(row / 3) })

/** (item 557) on the long plate, the long ones' row toward its back edge, and where the loose ones lie: across from its middle and along it
 * (the bar's units) */
// (item 1131: the fish's row a little further back on the smaller plate, and the loose ones a mochi's width and 2 mm in front of it, a mochi
// as it is at the seat's measure: what's loose shrank less than the fish did (the mochi hardly), so the rows came closer than one's width
// at LONG_K of before; -0.018 and 0.036 before, when a rice ball ran 3 cm over the front edge)
export const LONG_BACK = -0.02, LOOSE_FRONT = LONG_BACK + platedBarLen('NetMochi') + 0.002
/** the loose ones' places along the long plate's front edge, from its middle out to either end (and a second row over the first) */
const LOOSE_ALONG = [0, -0.075, 0.075, -0.0375, 0.0375].map((x) => x * LONG_K)
/**
 * Where a thing lies on its plate (item 557, the owner's 「模型發現都沒擺好」): across it, along it (the bar's units) and in which layer. On
 * the long plate (a whole fish, a squid or a skewer, and what came with it) the long ones lie side by side toward its back edge, as before
 * but a little back from its middle, and the loose ones (a rice cake, a mushroom, a potato, a rice ball) in a row along its front edge, from
 * its middle out toward its ends, as a grilled fish is served with what goes with it before it: they were all side by side across its width,
 * 3.4 cm apart, on a plate 11.5 cm wide, a fish over the mushrooms beside it, lifted onto them and tipped. On a round or a little plate as
 * before (plateSide). `nth`: how many of its kind (long, or loose) are on it already.
 */
export const plateSpot = (kind: PlateKind, nth: number, loose: boolean) => {
  if (kind !== 'long') { const s = plateSide(nth); return { across: s.across * PLATE_SPREAD[kind], along: 0, layer: s.layer } }
  if (!loose) { const s = plateSide(nth); return { across: LONG_BACK + s.across * PLATE_SPREAD.long, along: 0, layer: s.layer } }
  return { across: LOOSE_FRONT, along: LOOSE_ALONG[nth % LOOSE_ALONG.length], layer: Math.floor(nth / LOOSE_ALONG.length) }
}
