// The shop's raw rice (item 1952, the owner's 「把原本的保溫桶改成白米桶，旁邊除了有米袋也有米桶，米袋都倒進去保存，烹飪時會挖米桶的米」): bought by the 5 kg sack, a sack stands
// sewn up on the mat beside the bin till the bin's low, then it's cut open and poured in, and a pot's rice is measured out of the bin. The stock's one number (economy's 'Onigiri':
// portions, one gone as each bowl or ball is sold), so what's in the bin is what's neither in a sack nor out of it already (cooking, or cooked and waiting): it drops as a pot's rice
// is measured out, and not a second time as those bowls are sold. Pure rules: the shop's own are kitchen/riceStore's, drawn by dining/riceBin and riceSacks.
import { RICE_FULL } from './rice'

/** a 5 kg sack: about 33 合, sixty portions (economy's PACK); a portion's 0.55 合 */
export const RICE_SACK = 60
export const GO_EACH = 0.55
/** what the bin holds (44 合: its window's full); how many sacks there's room for by it, any more of them in the warming counter's cupboard */
export const BIN_MOST = 80
export const SACKS_MOST = 2
/** down to a pot's worth, the next sack's opened */
export const BIN_LOW = RICE_FULL
/** the most rice the shop keeps (three sacks); ordered a sack at a time once there's less than two sacks' worth, the bin's with it, so there's a full one by the bin when it's low
 * (was: ordered at less than a pot, a sack brought as the last of the one before was scooped, nothing by the bin to pour into it) */
export const RICE_CAP = 3 * RICE_SACK
export const RICE_KEPT = 2 * RICE_SACK

/** the sacks still sewn up, by the bin or in the cupboard, as of when the stock was this much */
export type RiceHeld = { sacks: number; stock: number }

/** portions as 合, as it's said */
export const goOf = (portions: number) => Math.round(Math.max(0, portions) * GO_EACH)

/** the sacks there are of `stock` portions, `out` of them out of the bin already (cooking, cooked): as many as are whole */
export const sacksOf = (stock: number, out: number) => Math.max(0, Math.floor((stock - out) / RICE_SACK))

/** the most the stock goes down by at once as customers order: more than that, it's hours gone by at a stroke */
const ORDERED_AT_ONCE = 12
/** the sacks now, from what there was (`was`: null, a game from before there was a bin, or a new one): one more for each delivered (the stock up by a sack's worth, give or take what's
 * been sold since); and with nobody there to have poured one as the bin ran out (a night gone by at a stroke), as many as are left whole. Otherwise a sack's rice is only ever in the
 * bin once somebody's poured it. A portion's off the stock as it's ordered and out of the cooker only as it's filled: with the bin empty, a few ordered and not cooked yet are owed
 * out of the next sack, stood there sewn up till it's poured (it went into the bin by itself at the first order of the first day, and so did the one brought then) */
export function heldNow(was: RiceHeld | null, stock: number, out: number): RiceHeld {
  if (!was) return { sacks: sacksOf(stock, out), stock }
  const came = Math.max(0, Math.floor((stock - was.stock + RICE_SACK / 2) / RICE_SACK))
  const sacks = was.sacks + came, owed = sacks * RICE_SACK - (stock - out)
  return { sacks: owed > (was.stock - stock > ORDERED_AT_ONCE ? 0 : RICE_FULL) ? sacksOf(stock, out) : sacks, stock }
}

/** how many of the `sacks` stand on the mat by the bin, `was` of the `before` till now (`was` less than 0: not known). One's brought out of the cupboard as more come, with the shop shut
 * (`quiet`), or with none left there to pour: none stood there all at once where he's just taken one from, his back to it */
export function onMat(was: number, before: number, sacks: number, quiet: boolean): number {
  const left = was < 0 || quiet || sacks > before ? SACKS_MOST : was - Math.max(0, before - sacks)
  return Math.min(sacks, left > 0 ? left : SACKS_MOST)
}

/** what's in the bin (portions); with the next sack being poured in, `ran` of it (0..1) so far */
export const inBin = (h: RiceHeld, out: number) => inBinPouring(h, out, 0)
export const inBinPouring = (h: RiceHeld, out: number, ran: number) => Math.max(0, h.stock - h.sacks * RICE_SACK - out + ran * RICE_SACK)
/** how far up its window that is (0..1) */
export const binLevel = (portions: number) => Math.min(1, Math.max(0, portions / BIN_MOST))
/** whether the next sack's to be opened: one there, and the bin down to a pot's worth */
export const wantsPour = (h: RiceHeld, out: number) => h.sacks > 0 && inBin(h, out) <= BIN_LOW
/** the cooker emptied for a fresh pot, `left` portions in it cooked on the business day `cooked`: how many of them come off the stock then. What's over from the night before was never
 * sold, and so never taken off it (it went back into the bin by itself as the doors opened); none of today's */
export const tippedOut = (left: number, cooked: number, today: number) => (cooked === today ? 0 : Math.max(0, left))
/** a sack poured in: one fewer, its rice the bin's */
export const pouredIn = (h: RiceHeld): RiceHeld => ({ sacks: Math.max(0, h.sacks - 1), stock: h.stock })

/** kept with the game (the sacks; what's in the bin follows from the stock) */
export const RICE_KEY = 'jgs-rice-1'
export const riceText = (h: RiceHeld) => JSON.stringify({ sacks: h.sacks, stock: h.stock })
export function readRice(text: string | null): RiceHeld | null {
  if (!text) return null
  try {
    const v = JSON.parse(text) as Partial<RiceHeld> | null
    if (!v || !Number.isFinite(v.sacks) || !Number.isFinite(v.stock)) return null
    return { sacks: Math.max(0, Math.floor(v.sacks!)), stock: Math.max(0, v.stock!) }
  } catch { return null }
}
