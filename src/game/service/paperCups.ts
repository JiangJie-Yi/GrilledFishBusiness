/**
 * (item 1792, the owner's 「飲水機細節再多一些，然後杯子要像台灣小吃那樣，從牆壁上取。」) The water dispenser's paper cups, as a Taiwanese
 * 小吃店 keeps them: a clear tube on the wall beside it, the cups in it mouth down and nested, and a customer pulls one out from the bottom
 * (the rest drop a cup's step). Filled at the taps, drunk standing there or taken back to their place; drunk there, the cup goes in the
 * paper-cup bin beside the dispenser (a paper cup's a 紙容器, recycled in Taiwan, and these have held only water); taken back to a place, it's
 * cleared with the plates into the kitchen's recycling. The stock keeper feeds a new sleeve in at the tube's top once there's room for a whole
 * one (the spare sleeves in the stock room, bought by the case: game/stock/cupStock), and takes the bin's bag back to the stock room's
 * recycling once it's BIN_DUE full (the recycling truck takes it from there); with nobody hired for it, a click does either. A full bin takes
 * no more: a customer then takes their cup back to their place. How many are in the tube and the bin is kept with the save (CUPS_KEY).
 */

/** cups the tube holds (blender/cuptube.py's MOST: a sleeve's and the few left in it; a short tube, its top as high as the stock keeper's
 * hands go and its foot clear over the wainscot's rail) */
export const TUBE_MOST = 30
/** cups in a sleeve, as they're bought */
export const SLEEVE = 25
/** a new sleeve goes in once there's room for a whole one: this many left, or fewer */
export const TUBE_LOW = TUBE_MOST - SLEEVE
/** used cups the bin by the dispenser holds, dropped in as they come (not nested); it's emptied once it has BIN_DUE */
export const BIN_MOST = 30
export const BIN_DUE = 24
/** (localStorage) the tube and the bin, as they're left */
export const CUPS_KEY = 'jgs-paper-cups-1'

/** how many cups are in the tube on the wall, and how many used ones in the bin beside the dispenser */
export type PaperCups = { tube: number; bin: number }
/** a new shop's: a sleeve fed into the tube, the bin empty */
export const freshPaperCups = (): PaperCups => ({ tube: SLEEVE, bin: 0 })

/** one pulled out of the tube's bottom (null: it's empty, nothing to pull) */
export const pullCup = (c: PaperCups): PaperCups | null => (c.tube > 0 ? { ...c, tube: c.tube - 1 } : null)
/** a sleeve fed in at the top (`n` in it, a whole one's): as many as there's room for */
export const feedSleeve = (c: PaperCups, n = SLEEVE): PaperCups => ({ ...c, tube: Math.min(TUBE_MOST, c.tube + Math.max(0, Math.floor(n))) })
/** whether there's room in the bin for one more */
export const binRoom = (c: PaperCups) => c.bin < BIN_MOST
/** a used one dropped in the bin (none once it's full: it isn't put in) */
export const tossCup = (c: PaperCups): PaperCups => (binRoom(c) ? { ...c, bin: c.bin + 1 } : c)
/** the bin's bag taken out (to the stock room's recycling), a new one in */
export const binEmptied = (c: PaperCups): PaperCups => ({ ...c, bin: 0 })
/** what's to be done about the tube: a sleeve fed in (room for a whole one, a sleeve in stock), the stock ordered (room, none in stock), or nothing */
export function tubeWants(c: PaperCups, sleeves: number): 'feed' | 'restock' | null {
  if (c.tube > TUBE_LOW) return null
  return sleeves > 0 ? 'feed' : 'restock'
}
/** whether the bin's due emptying */
export const binDue = (c: PaperCups) => c.bin >= BIN_DUE
/** how full the bin looks (0 empty .. 1 full) */
export const binLevel = (c: PaperCups) => Math.max(0, Math.min(1, c.bin / BIN_MOST))

/** the save's text for them */
export const cupsText = (c: PaperCups) => JSON.stringify({ tube: c.tube, bin: c.bin })
/** what was saved, read back: anything missing, broken or out of reason read as a new shop's (a sleeve in the tube, the bin empty) */
export function readCups(text: string | null | undefined): PaperCups {
  if (!text) return freshPaperCups()
  try {
    const v = JSON.parse(text) as { tube?: unknown; bin?: unknown }
    const t = v?.tube, b = v?.bin
    if (typeof t !== 'number' || typeof b !== 'number' || !Number.isInteger(t) || !Number.isInteger(b)) return freshPaperCups()
    if (t < 0 || t > TUBE_MOST || b < 0 || b > BIN_MOST) return freshPaperCups()
    return { tube: t, bin: b }
  } catch {
    return freshPaperCups()
  }
}
