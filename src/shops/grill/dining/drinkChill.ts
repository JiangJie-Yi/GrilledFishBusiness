import { keep } from '@/game/system/hotKeep'

/** (item 1469) each drink fridge's drinks' own temperature (game/stock/fridgeTemp's chillDrinks), following its air (bar's DRINK_FRIDGE_TEMP
 * `now`): what a drink taken out of it is; none yet, its air's */
export const DRINKS_CHILL = keep(import.meta.hot, 'DRINKS_CHILL', { units: [] as number[] })
export const drinksAt = (n: number, air: number) => DRINKS_CHILL.units[n] ?? air
