/**
 * (item 1970) The kitchen's gas as it is this moment (game/kitchen/gas has the rules): whether the main cock at the meter's open, the fryer's oil and whether its burner's lit under it (its
 * thermostat's), and how fast it's going through the meter. The shop's clock writes it once a second and counts it (app/domains/shopSim); the soup's burner (kitchen/SoupBurner), the fryer
 * (kitchen/Stove) and the meter on the front wall (decor/gasMeter) are drawn from it.
 */
import { coldOil, soupRings, soupWarms } from '@/game/kitchen/gas'
import { keep } from '@/game/system/hotKeep'
import { SHOP } from '@/game/world/shopState'
import { SOUP } from '@/shops/grill/bar'

/** (item 2003) the cock in the soup's cupboard, as whoever turned it last left it: open or shut */
export const GAS_TAP_KEY = 'jgs-gastap-1'
const tapWas = () => { try { return localStorage.getItem(GAS_TAP_KEY) !== 'shut' } catch { return true } }

export const GAS = keep(import.meta.hot, 'GAS', { main: false, /** the soup's own cock, in the cupboard under it (kitchen/GasTap), open */ tap: tapWas(), oil: coldOil(), /** the fryer's switched on (its burner's lit or not as the thermostat has it: oil.lit) */ fryer: false,
  /** m³ an hour of the game's clock, just now; and what each is burning (kW) */ flow: 0, kw: { soup: 0, fryer: 0, pan: 0 }, /** the meter's lamp lit this moment (it blinks as the gas goes by) */ lamp: false,
   /** the count the meter's drawn at (decor/gasMeter: run up to what's been metered; -1 not drawn yet) */ shown: -1 })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __gas: GAS })

/** what the soup's burner is at just now: its cocks' heat (left to themselves: low while there's soup in the pot to keep hot for the customers, or to be heated), out with the main cock shut */
export const soupFlame = () => soupRings({ main: GAS.main, tap: GAS.tap, open: SHOP.open, heat: SOUP.heat, pot: SOUP.pot })
/** how fast it heats what's in the pot */
export const soupRate = () => soupWarms(GAS.tap, SOUP.heat, SOUP.pot)
/** ... and whether it wants the gas on for that with the shop shut (a pot being heated, or a cock turned by hand under a full one) */
export const soupWants = () => SOUP.pot.state === 'heating' || (SOUP.heat !== 'auto' && SOUP.heat !== 0 && SOUP.pot.state !== 'empty')
/** the cock in its cupboard turned, by the player or by one of the staff (a pot waiting for it lit at once, not at the clock's next look at the main cock) */
export function turnsTap(open: boolean) {
  if (GAS.tap === open) return
  GAS.tap = open
  if (open && soupWants()) GAS.main = true
  try { localStorage.setItem(GAS_TAP_KEY, open ? 'open' : 'shut') } catch { /* (not kept) */ }
}
