/**
 * (item 1717, the owner's 「要給客人裝水及喝水的地方」, and Origin's brief: clean cups beside the dispenser, a place for the used ones where
 * they stack; a seated customer now and then gets up, fills a cup with cold or warm water and drinks it back at their seat, or stands and
 * drinks it there; a cup taken back to a seat goes with the plates when the floor clears them, one left at the dispenser goes in the tub, and
 * the floor takes the tub's to be washed from time to time) The shop's water cups: stainless tumblers, a set of them, each in one place at a
 * time: clean on the stand, in a customer's hand, at a seat, in the used tub, or at the sink being washed.
 */

/** the shop's cups, all told (two stacks of eight on the stand when they're all clean) */
export const CUPS_TOTAL = 16
/** where they all are: clean on the stand, at customers' places, used in the tub, and at the sink */
export type Cups = { clean: number; atSeats: number; used: number; washing: number }
export const freshCups = (): Cups => ({ clean: CUPS_TOTAL, atSeats: 0, used: 0, washing: 0 })
/** every cup somewhere, none twice (a check for the tests) */
export const cupsAdd = (c: Cups) => c.clean + c.atSeats + c.used + c.washing

/** a customer takes one from the stand (null: none clean, they don't go) */
export const takeCup = (c: Cups): Cups | null => (c.clean > 0 ? { ...c, clean: c.clean - 1 } : null)
/** (item 1777) a clean cup taken and put back on the stand unused (the dispenser dry: nothing came out of its tap) */
export const cupBack = (c: Cups): Cups => ({ ...c, clean: c.clean + 1 })
/** drunk standing at the dispenser: into the tub */
export const cupToTub = (c: Cups): Cups => ({ ...c, used: c.used + 1 })
/** taken back to their seat: on the counter at their place */
export const cupToSeat = (c: Cups): Cups => ({ ...c, atSeats: c.atSeats + 1 })
/** cleared from a place with the plates: to the sink */
export const cupFromSeat = (c: Cups): Cups => (c.atSeats > 0 ? { ...c, atSeats: c.atSeats - 1, washing: c.washing + 1 } : c)
/** the tub's taken to the sink: all of them */
export const tubToSink = (c: Cups): Cups => ({ ...c, used: 0, washing: c.washing + c.used })
/** washed and back on the stand, so many of them */
export const cupsWashed = (c: Cups, n: number): Cups => {
  const k = Math.max(0, Math.min(n, c.washing))
  return { ...c, washing: c.washing - k, clean: c.clean + k }
}
/** the end of the night: whatever's out is gathered up and washed, all clean again for tomorrow */
export const cupsOvernight = (): Cups => freshCups()

/** the tub's emptied when so many are in it, or sooner when the stand's running low */
export const TUB_FULL = 5
export const STAND_LOW = 4
/** and any at all in it once it's stood this long (the game's minutes) */
export const TUB_STALE = 45
/** whether the floor should take the tub's cups to the sink now (`since`: the game's minutes since it was last emptied) */
export function tubDue(c: Cups, since: number): boolean {
  if (c.used <= 0) return false
  return c.used >= TUB_FULL || c.clean <= STAND_LOW || since >= TUB_STALE
}

/** what they fill it with: cold the most, warm otherwise (`u` a random 0..1) */
export type WaterTap = 'cold' | 'warm'
export const COLD_SHARE = 0.65
export const tapFor = (u: number): WaterTap => (u < COLD_SHARE ? 'cold' : 'warm')
/** where they drink it: back at their seat, unless their place is full up (`room`: there's room by their plates) or they're nearly done
 * (`leaving`), in which case standing there (`u` a random 0..1) */
export const SEAT_SHARE = 0.55
export type DrinkWhere = 'seat' | 'stand'
export const drinkWhere = (u: number, room: boolean, leaving: boolean): DrinkWhere => (room && !leaving && u < SEAT_SHARE ? 'seat' : 'stand')
/** the seconds the floor's server takes at the sink to wash so many cups by hand (a rinse and a wipe each) */
export const cupWashS = (n: number) => 1.5 + 0.35 * Math.max(1, n)
/** the seconds they take at the stand to tip the used ones out of the tub, and to set the clean ones on its tray */
export const CUP_TAKE_S = 0.9, CUP_PUT_S = 1.1

/** a cup at a seat drunk in so many sips, now and then as they sit (as a drink's), and then it stands empty */
export const WATER_SIPS = 3

/** whether the floor should go round the cups now (`since`: the game's minutes since they last did): the tub's due (tubDue), or the sink
 * has the ones cleared with the plates waiting, as many as would fill the tub, or any with the stand running low or left standing long */
export function cupRunDue(c: Cups, since: number): boolean {
  if (tubDue(c, since)) return true
  if (c.washing <= 0) return false
  return c.washing >= TUB_FULL || c.clean <= STAND_LOW || since >= TUB_STALE
}
