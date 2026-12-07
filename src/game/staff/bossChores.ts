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

/*
 * (item 1238, the owner's 「閉店時，有人物在店內時，應該要找事做。」, a shot of the shop shut from above, three stood about circled, him at his
 * fire among them on his phone (「什麼？炭又要漲價」): shut, his round was his tongs and his fan (the board wiped, item 1233), a wave at no
 * one, a while stood easy and nine seconds on his phone, his crew getting ready all round him; and through the night's leaving it was the
 * open round's, his tongs over an empty net: stood still half a minute at a time, 97% of it)
 * What a beat of his round is while the shop's shut or being shut up for the night. His fire's as fireAct has it, but for the shutting up:
 * the fire's let die down then, not fanned. Else the board at his side wiped (when it's there by him, bare), or his order book out: the
 * day's buying and the night's takings gone over, a pen in his hand; never stood easy, never a wave at no one. His phone only with the
 * shop to himself (none of his staff in), and only every other round (`round`, his rounds counted): a break, not what he does.
 */
export type ShutAct = 'tongs' | 'fan' | 'wipe' | 'book' | 'phone'
export interface ShutNow {
  /** none of his staff in the shop (in before it opens, or not yet gone home after it shuts) */
  alone: boolean
  /** the night's leaving: the shop being shut up */
  closing: boolean
  /** his coals burning; how many pieces are on the fire itself */
  lit: boolean; onFire: number
  /** the big chopping board there by him, nothing on it */
  canWipe: boolean
  /** his rounds so far */
  round: number
}
export function shutAct(beat: 'tongs' | 'fan' | 'wave' | 'idle' | 'phone', s: ShutNow): ShutAct {
  if (beat === 'tongs' && s.lit && s.onFire > 0) return 'tongs'
  if (beat === 'fan' && s.lit && !s.closing) return 'fan'
  if (beat === 'tongs' || beat === 'fan') return s.canWipe ? 'wipe' : 'book'
  if (beat === 'phone' && s.alone && !s.closing && s.round % 2 === 0) return 'phone'
  return 'book'
}
