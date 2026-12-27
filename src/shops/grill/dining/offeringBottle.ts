/**
 * (Item 2027, the owner's 「取消扣掉1000，改成會扣掉店內的清酒1瓶」) The bottle of sake offered at the shrine is one of the shop's own: the front one of its shelf in the fridge, there and then one
 * fewer standing there; with none in it, one of those kept in the back; with none of those, a big bottle of the kitchen's, what it pours taken off the stock. Which comes first is
 * game/play/blessing's; what it costs, what's said and how it's booked, the shop's (app/domains/shopDay); how it's drawn, the shrine's (altar).
 */
import { DISHES } from '@/data/menu'
import { findItem } from '@/data/recipes'
import { STATION_GO } from '@/game/kitchen/sakeStand'
import { costOf } from '@/game/money/economy'
import { bottleFor, bottlesLeft, type BottleFrom, type SakeLeft } from '@/game/play/blessing'
import { unitCost } from '@/game/stock/drinkStock'
import { DRINK_BACK, FRIDGE_STOCK, fridgeUnitOf, SUPPLIES, takeDrink } from '@/shops/grill/bar'

/** what there is of it, just now: in the fridge it lives in (wherever in it it's been put), in the back, in the kitchen's stock */
function sakeNow(): SakeLeft {
  const u = fridgeUnitOf('sake')
  let fridge = 0
  FRIDGE_STOCK.units[u].forEach((row, r) => row.forEach((d, k) => { if (d === 'sake') fridge += FRIDGE_STOCK.counts[u][r][k] }))
  return { fridge, back: DRINK_BACK.back.sake ?? 0, larder: SUPPLIES.has('Sake') }
}
/** how many bottles there are to offer */
export const offeringBottles = () => bottlesLeft(sakeNow())
/** one taken to be offered: where it was, and what it cost the shop (NT$); null, none left */
export function takeOffering(): { from: BottleFrom; cost: number } | null {
  const from = bottleFor(sakeNow())
  if (from === 'fridge') return takeDrink('sake', (d) => d === 'sake') && { from, cost: unitCost('sake') }
  if (from === 'back') {
    DRINK_BACK.back = { ...DRINK_BACK.back, sake: DRINK_BACK.back.sake - 1 }
    DRINK_BACK.ver++
    return { from, cost: unitCost('sake') }
  }
  if (from === 'larder' && SUPPLIES.take('Sake', STATION_GO)) return { from, cost: STATION_GO * costOf(findItem(DISHES[0], 'Sake') ?? { price: 0 }) }
  return null
}
