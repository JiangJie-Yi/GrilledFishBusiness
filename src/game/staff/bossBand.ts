/**
 * (item 1568, the owner's 「睡覺如果有更衣，頭巾要拆下」) the owner's tenugui and his hair under it: off with his day's clothes of a night (as
 * he changes into his nightwear, behind the staff's door or up at the bath, out of sight), his own hair over his crown then (blender/boss.py's
 * BossHairNight); of a morning still off as he's changed back behind the staff's door and comes out (it's tied before the room, item 1343's
 * 'tie'), put on as his hands go up his head's sides (the tie's 'up': brought down over his head from over it, a little loose, and settled
 * onto it), the knot pulled tight after. Gone to bed in his clothes (no bath that night) he never took it off.
 * Pure: Boss's frame sets his band's bone and his hair's from it.
 */
import { TIE_BEATS } from './bossStamina'

/** putting it on: from how far over his head it comes down (the head's own units, his head 0.54 across: 4 cm), how much looser it is to begin
 * with (of its size), and how far past settled it goes before it comes to rest (of the way: a little give as it's pulled down onto him);
 * `press`, how much his hair over his crown's pressed down under it as it comes (of its size about his head's middle: item 1677's curls
 * stand 1 cm off it, through the tenugui's flats unpressed) */
export const BAND_ON = { from: 0.04, loose: 0.06, give: 0.12, press: 0.07 }

export type BandIs = {
  /** in his nightwear (Boss's DRESS.yukata) */
  yukata: boolean
  /** his bed trip's phase ('off' none) */
  phase: string
  /** gone to bed in his nightwear and changed back of a morning (Boss's bd.nightwear: true till he's tied it) */
  changed: boolean
  /** how far through tying it he is (0..1 of the tie), in the 'tie' phase */
  tie: number
}
/** his band as it is now: `on` (0 off .. 1 on him; anything over 0 drawn), `lift` (how far over where it sits), `size` (of its own); and
 * whether his hair over his crown shows (`hair`: till the band's settled on it), and its size (`hairSize`: pressed as the band comes down) */
export function bandOf(b: BandIs): { on: number; lift: number; size: number; hair: boolean; hairSize: number } {
  if (b.yukata) return { on: 0, lift: 0, size: 1, hair: true, hairSize: 1 }
  // (changed back of a morning, out from behind the staff's door: not tied yet)
  if (b.changed && (b.phase === 'dressing' || b.phase === 'fromDress')) return { on: 0, lift: 0, size: 1, hair: true, hairSize: 1 }
  if (b.changed && b.phase === 'tie') {
    // (down over his head as his hands go up its sides (the tie's 'up'), eased in and a touch past where it sits, back onto it)
    const k = Math.min(1, Math.max(0, b.tie) / TIE_BEATS.up)
    const e = easeOutBack(k, BAND_ON.give)
    return { on: 1, lift: BAND_ON.from * (1 - e), size: 1 + BAND_ON.loose * (1 - Math.min(1, e)), hair: k < 1, hairSize: 1 - BAND_ON.press * Math.min(1, Math.max(0, e)) }
  }
  return { on: 1, lift: 0, size: 1, hair: false, hairSize: 1 }
}

/** eased out past 1 by `give` and back to it: 0 at 0, 1 at 1 */
function easeOutBack(k: number, give: number) {
  // (a cubic through 0 and 1 whose peak is 1 + give: three's back easing, its overshoot set by give)
  const s = overshootOf(give), u = k - 1
  return 1 + (s + 1) * u * u * u + s * u * u
}
/** the back easing's constant for a peak of 1 + give (found once: the peak of 1 + (s+1)u³ + su² over u in -1..0) */
const OVERSHOOT = new Map<number, number>()
function overshootOf(give: number) {
  let s = OVERSHOOT.get(give)
  if (s !== undefined) return s
  let lo = 0, hi = 10
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    // (its peak: where its slope's nothing, u = -2s / (3(s+1)))
    const u = (-2 * mid) / (3 * (mid + 1)), peak = 1 + (mid + 1) * u * u * u + mid * u * u
    if (peak - 1 < give) lo = mid
    else hi = mid
  }
  s = (lo + hi) / 2
  OVERSHOOT.set(give, s)
  return s
}
