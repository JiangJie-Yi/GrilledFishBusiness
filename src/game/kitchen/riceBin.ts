// The shop's raw rice (item 1952, the owner's 「把原本的保溫桶改成白米桶，旁邊除了有米袋也有米桶，米袋都倒進去保存，烹飪時會挖米桶的米」): bought by the 5 kg sack, a sack stands
// sewn up on the mat beside the bin till the bin's low, then it's cut open and poured in, and a pot's rice is measured out of the bin. The stock's one number (economy's 'Onigiri':
// portions, one gone as each bowl or ball is sold), so what's in the bin is what's neither in a sack nor out of it already (cooking, or cooked and waiting): it drops as a pot's rice
// is measured out, and not a second time as those bowls are sold. Pure rules: the shop's own are kitchen/riceStore's, drawn by dining/riceBin and riceSacks.
import { RICE_FULL } from './rice'

/** a 5 kg sack: about 33 合, sixty portions (economy's PACK); a portion's 0.55 合 */
export const RICE_SACK = 60
export const GO_EACH = 0.55
/** what the bin holds (44 合: its window's full); how many sacks stand by it, a third is stood in the warming counter's cupboard */
export const BIN_MOST = 80
export const SACKS_MOST = 2
/** down to a pot's worth, the next sack's opened */
export const BIN_LOW = RICE_FULL
/** the most rice the shop keeps (three sacks); ordered a sack at a time once there's less than two sacks' worth, the bin's with it, so there's a full one by the bin when it's low
 * (was: ordered at less than a pot, a sack brought as the last of the one before was scooped, nothing by the bin to pour into it) */
export const RICE_CAP = 3 * RICE_SACK
export const RICE_KEPT = 2 * RICE_SACK

/** what's by the bin: the sacks still sewn up, as of when the stock was this much */
export type RiceHeld = { sacks: number; stock: number }

/** portions as 合, as it's said */
export const goOf = (portions: number) => Math.round(Math.max(0, portions) * GO_EACH)

/** the sacks there are of `stock` portions, `out` of them out of the bin already (cooking, cooked): as many as are whole, no more than stand there */
export const sacksOf = (stock: number, out: number) => Math.min(SACKS_MOST, Math.max(0, Math.floor((stock - out) / RICE_SACK)))

/** the sacks by the bin now, from what there was (`was`: null, a game from before there was a bin, or a new one): one more for each delivered (the stock up by a sack's worth, give or
 * take what's been sold since), no more than there's room for (what's over goes straight in); and with nobody there to have poured one as the bin ran out (a night gone by at a
 * stroke), as many as are left whole */
export function heldNow(was: RiceHeld | null, stock: number, out: number): RiceHeld {
  if (!was) return { sacks: sacksOf(stock, out), stock }
  const came = Math.max(0, Math.floor((stock - was.stock + RICE_SACK / 2) / RICE_SACK))
  const sacks = Math.min(SACKS_MOST, was.sacks + came)
  return { sacks: sacks * RICE_SACK > stock - out ? sacksOf(stock, out) : sacks, stock }
}

/** what's in the bin (portions) */
export const inBin = (h: RiceHeld, out: number) => Math.max(0, h.stock - h.sacks * RICE_SACK - out)
/** how far up its window that is (0..1) */
export const binLevel = (portions: number) => Math.min(1, Math.max(0, portions / BIN_MOST))
/** whether the next sack's to be opened: one there, and the bin down to a pot's worth */
export const wantsPour = (h: RiceHeld, out: number) => h.sacks > 0 && inBin(h, out) <= BIN_LOW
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
    return { sacks: Math.min(SACKS_MOST, Math.max(0, Math.floor(v.sacks!))), stock: Math.max(0, v.stock!) }
  } catch { return null }
}
