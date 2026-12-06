/*
 * (item 1233, the owner's 「沒東西烤?」: the shop shut, he stood fanning a cold hearth, white ash and a few black lumps, nothing on its net:
 * his round at his place (shops/grill/staff/Boss's ROUND) had him at his tongs and his fan whatever the fire was doing)
 * What he does at his place when his round comes to his tongs or his fan, by what's so at his fire. Open: his fan to the coals as ever
 * (keeping them up), his tongs to what's on the fire, and with nothing on it his tongs in his hand, waiting. Shut: his tongs only to
 * something on a lit fire, his fan only to a lit fire; else the big chopping board at his side wiped down (when it's there by him and bare),
 * or he stands easy.
 */
export type FireAct = 'tongs' | 'fan' | 'wipe' | 'idle'

/** `act` his round's; `lit` the coals burning; `onFire` how many pieces are on the fire itself; `canWipe` the big chopping board there by
 * him with nothing on it */
export function fireAct(act: 'tongs' | 'fan', open: boolean, lit: boolean, onFire: number, canWipe: boolean): FireAct {
  if (open) return act === 'tongs' && onFire === 0 ? 'idle' : act
  if (act === 'tongs' ? lit && onFire > 0 : lit) return act
  return canWipe ? 'wipe' : 'idle'
}
