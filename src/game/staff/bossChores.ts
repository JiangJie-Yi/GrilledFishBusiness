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
/*
 * (item 1347, the owner's 「老闆在閒置時一直在擦桌子?」, a shot of him head down at his place, his hand on the blue cloth on the board at his
 * side: his tongs' beat and his fan's, 12 seconds of each 29 of his round, were that board wiped down whenever it was bare, the whole time
 * the shop was shut) The board's wiped once it's been used (something on it, or the shop open, his second cook at it), a few rounds of his
 * cloth and it's clean (boardDirt); clean, his tongs' beat is his order book, his fan's a look round the shop or a stretch, turn about.
 */
export type ShutAct = 'tongs' | 'fan' | 'wipe' | 'book' | 'phone' | 'look' | 'stretch'
export interface ShutNow {
  /** none of his staff in the shop (in before it opens, or not yet gone home after it shuts) */
  alone: boolean
  /** the night's leaving: the shop being shut up */
  closing: boolean
  /** his coals burning; how many pieces are on the fire itself */
  lit: boolean; onFire: number
  /** the big chopping board there by him, nothing on it */
  canWipe: boolean
  /** (item 1347) and it's been used since he last wiped it down (boardDirt over 0) */
  dirty: boolean
  /** (item 1347) how many seconds of wiping it still wants (boardDirt's left of it, times BOARD_CLEAN_S), how many are left of this beat of
   * his round, and whether he was at it a moment ago: begun only with the time to see it clean, kept on with once begun (begun with 4.8 s
   * of a beat left, he left it a little short and came back to it 23 s later for a fifth of a second: tests/e2e/_chores1347.mjs, outside
   * git). Not known, no matter */
  need?: number; left?: number; wiping?: boolean
  /** his rounds so far */
  round: number
  /** (item 1360) his own fish on his fire just now (Roasting's selfGrill): every beat at it, his tongs to it or his fan, not his book */
  cooking?: boolean
}
export function shutAct(beat: 'tongs' | 'fan' | 'wave' | 'idle' | 'phone', s: ShutNow): ShutAct {
  // (item 1360: grilling himself a fish to try, it over his lit coals: his eyes on it the whole time, as a cook's are, his tongs or his fan)
  if (s.cooking && s.lit && s.onFire > 0) return beat === 'fan' && !s.closing ? 'fan' : 'tongs'
  if (beat === 'tongs' && s.lit && s.onFire > 0) return 'tongs'
  if (beat === 'fan' && s.lit && !s.closing) return 'fan'
  if (beat === 'tongs' || beat === 'fan') return s.canWipe && s.dirty && wipeFits(s) ? 'wipe' : beat === 'tongs' ? 'book' : s.round % 2 === 0 ? 'look' : 'stretch'
  if (beat === 'phone' && s.alone && !s.closing && s.round % 2 === 0) return 'phone'
  return 'book'
}

/** (item 1347) seconds of his wiping that see the board clean: three rounds of his cloth (Boss's WIPE_LOOP, 1.7 s) */
export const BOARD_CLEAN_S = 5
/** (item 1347) how much less of a beat than the wiping wants will still do (s: the beat's seconds and the board's are the same frames'; what's
 * left of it under this is counted done, boardDirt) */
export const WIPE_SLACK = 0.1
/** (item 1347) whether he takes his cloth to the board now: at it already, or the time left of this beat to see it clean */
const wipeFits = (s: ShutNow) => !!s.wiping || (s.left ?? Infinity) + WIPE_SLACK >= (s.need ?? BOARD_CLEAN_S)
/** (item 1347) how much wiping the board at his side still wants, 1 (just used) .. 0 (clean): `used` just now (something on it, or the shop
 * open, his second cook at it), all of it; `wiped` seconds of his wiping take 1 / BOARD_CLEAN_S each off it */
export function boardDirt(dirt: number, used: boolean, wiped: number): number {
  if (used) return 1
  // (what's left of a wipe made up of frames, a whisker over nothing by their sum, counted as nothing: not one frame's more wiping for it;
  // nor a tenth of a second's, WIPE_SLACK: the end of a beat begun with as little more than enough)
  const d = dirt - wiped / BOARD_CLEAN_S
  return d > WIPE_SLACK / BOARD_CLEAN_S ? d : 0
}
