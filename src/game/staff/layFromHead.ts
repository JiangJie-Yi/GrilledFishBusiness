/**
 * (item 1475, the owner's 「不准穿模」 after item 1378's) the owner laying his futon out of a night from its head end, and getting onto it from
 * there. From its foot, over the quilt folded there, his hips went 16 cm through it as he stepped on, and his legs and hips swept 15.7 cm into
 * it as he sat down turned to its foot; its sides are 0.47 from the bar's stools and 0.22 from the wall, no way round them. Its head's end is
 * open floor, his ways in come from that side: he stands a step back off its head (futonBow's FOLD_BACK), spreads it out from there along to its
 * foot (the quilt's fold going with the spreading end, to lie at its foot), straightens up, walks on along it to where he sits (turned to its
 * foot all the way, no turn on it), the pillow down at its head once he's past where it goes, and sits and lies back there. Pure.
 */
import { soleUp } from './doorSteps'

/** (item 1475) of stepping on (bossStamina's LAY_S.step, s): how long he takes to straighten up from his bow over it first (as long as he
 * took from it putting the pillow down before, futonBow's pillowBow: quicker, his height comes down off the front of his round foot more than
 * a centimetre a frame) */
export const STRAIGHT_S = 0.4
/** (item 1475) how long his walk on along it takes to get up to his pace from standing, and to slow to a stop from it (s) */
export const WALK_RAMP = 0.3

/**
 * How far along his walk he is (0..1), `t` s into it of `T` s: up to his pace over `ramp`, on at it, and down from it to a stop over `ramp`
 * (his speed a trapezoid's: none at either end, no faster than D / (T - ramp) between). Before it 0, after it 1
 */
export function walkAlong(t: number, T: number, ramp = WALK_RAMP): number {
  if (!(T > 0)) return 1
  const r = Math.min(ramp, T / 2), v = 1 / (T - r)
  if (t <= 0) return 0
  if (t >= T) return 1
  if (t < r) return (v * t * t) / (2 * r)
  if (t <= T - r) return v * (t - r / 2)
  const u = T - t
  return 1 - (v * u * u) / (2 * r)
}

/**
 * How high he stands `gap` out from the mattress's end on the floor (the bar's units, what's under his feet as it is out there: 0), as he
 * walks up onto it: as low as his round bottom (doorSteps' soleUp) lets him be with none of it in the mattress `top` high, so up onto it as
 * its edge comes under his bottom, all the way up by the time his middle's over it. On it (`gap` 0 or less): its top
 */
export const edgeUp = (gap: number, top: number) => Math.max(0, top - soleUp(Math.max(0, gap)))
