/**
 * (item 1970) The kitchen's gas as it is this moment (game/kitchen/gas has the rules): whether the main cock at the meter's open, the fryer's oil and whether its burner's lit under it (its
 * thermostat's), and how fast it's going through the meter. The shop's clock writes it once a second and counts it (app/domains/shopSim); the soup's burner (kitchen/SoupBurner), the fryer
 * (kitchen/Stove) and the meter on the front wall (decor/gasMeter) are drawn from it.
 */
import { coldOil } from '@/game/kitchen/gas'
import { heatNow } from '@/game/kitchen/soup'
import { keep } from '@/game/system/hotKeep'
import { SHOP } from '@/game/world/shopState'
import { SOUP } from '@/shops/grill/bar'

export const GAS = keep(import.meta.hot, 'GAS', { main: false, oil: coldOil(), /** the fryer's switched on (its burner's lit or not as the thermostat has it: oil.lit) */ fryer: false,
  /** m³ an hour of the game's clock, just now; and what each is burning (kW) */ flow: 0, kw: { soup: 0, fryer: 0, pan: 0 }, /** the meter's lamp lit this moment (it blinks as the gas goes by) */ lamp: false,
   /** the count the meter's drawn at (decor/gasMeter: run up to what's been metered; -1 not drawn yet) */ shown: -1 })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __gas: GAS })

/** what the soup's burner is at just now: its cocks' heat (left to themselves: low while there's soup in the pot to keep hot for the customers, or to be heated), out with the main cock shut */
export const soupFlame = (): 0 | 1 | 2 =>
  (!GAS.main || (SOUP.heat === 'auto' && !SHOP.open && SOUP.pot.state !== 'heating') ? 0 : heatNow(SOUP.heat, SOUP.pot))
/** ... and whether it wants the gas on for that with the shop shut (a pot being heated, or a cock turned by hand under a full one) */
export const soupWants = () => SOUP.pot.state === 'heating' || (SOUP.heat !== 'auto' && SOUP.heat !== 0 && SOUP.pot.state !== 'empty')
