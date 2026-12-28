// How hard pressed the owner is at his fire (item 1858), one measure for all his hands do there: taking up and carrying (tongsCarry), turning over (turnOver), seasoning (handDabs)
import { busyOf, handPace, handsFull } from '@/game/staff/fireActs'
import { SHOP_BUSY } from '@/game/world/shopState'
import { OWNER_GRILL } from '@/shops/grill/bar'

/** (0..1) by what's on the fire and waiting for it on the board, or by how many in the shop are waiting (SHOP_BUSY), whichever's the more: by the fire alone he went at an easy
 * evening's pace with all eight places waiting on him, two on the fire and two on the board, his hands never still and nine seconds to a dish */
export const fireRush = () => Math.max(busyOf(OWNER_GRILL.over + OWNER_GRILL.onBoard), SHOP_BUSY.value)
/** (0..1, item 2025) by what waits for his own two hands: how long he takes over a seasoning, a turning, a skin over the flames (fireActs' handsFull) */
export const ownRush = () => handsFull(OWNER_GRILL.over, OWNER_GRILL.waits)
/** how long he's about each reach and each way over, of what it takes him at his ease (fireActs' handPace) */
export const hurry = () => handPace(fireRush())
