// (item 1948) which business night the rota's cells are read by just now, by the game's clock (game/staff/rotaView's rotaNight)
import { rotaNight } from '@/game/staff/rotaView'
import { SHOP } from '@/game/world/shopState'
import { getClock } from '@/ui/kit/clockStore'

/** `open`: the shop's open (till its opening's counted, the night to come: the same one, nobody swapped for a frame) */
export const rotaDay = (open: boolean) => rotaNight(getClock(), SHOP.night, open && SHOP.counted)
