// (item 1820) The stone lantern's spare candles on the stock room's shelf (dining/spareCandles), between what draws them and the owner's round
// (guestbar/lanternRound), who takes the one he puts in it: whether one's in his hand on its way out (counted out of the stock only as it goes in
// the lantern), and where the next one he'd take stands, its foot in the world (false: none, or they're not drawn)
import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'

export const SPARE_CANDLES = keep(import.meta.hot, 'SPARE_CANDLES', {
  out: false,
  next: null as ((foot: THREE.Vector3) => boolean) | null,
})
