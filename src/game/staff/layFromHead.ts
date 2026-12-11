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
 * took from it putting the pillow down before, item 1455's pillowBow: quicker, his height comes down off the front of his round foot more
 * than a centimetre a frame, futonBow's bowLift) */
export const STRAIGHT_S = 0.4
/** how much of his bow over it is left `t` s into stepping on: 1 to begin with, none from STRAIGHT_S on, eased */
export const straightBow = (t: number) => { const c = Math.min(1, Math.max(0, t / STRAIGHT_S)); return 1 - c * c * (3 - 2 * c) }
/** (item 1475) how long his walk on along it takes to get up to his pace from standing, and to slow to a stop from it (s) */
export const WALK_RAMP = 0.3
/** (item 1475) of stepping on, how long he stands where he's walked on to before he sits down (s): his walk's lean forward (0.09) eased off by
 * then (Boss eases his lean 8 a second: 0.008 of it left), and he down off the front of his round foot with it (bossGait's footLift). Sat
 * straight down from his walk, he came upright 0.09 and down 3.8 cm in a frame */
export const STOP_S = 0.3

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

/**
 * (item 1475, the owner's 「睡姿的頭跟枕頭、墊被要一起看」) lying back on it. His round head's deeper than his body: lain flat (Boss's LIE_LIFT
 * up) his back was 8 cm into the mattress and his head 24.7 cm into it, 10.7 under the room's floor (item 1378's 7.6 into the pillow and
 * 6.7 into the mattress were only what was inside them). So he lies back short of flat by LIE_TILT (rad), his head on his pillow, and up off
 * the futon by as much as has none of him in it (the futon's own units, the bar's: world m / 2): sitting down, SIT_UP at most (his round
 * bottom swung down into the mattress 5.3 cm 0.65 of the way down, none at either end); lying back, from LIE_FROM of the way back (his hips'
 * round then swinging down into it, 7.1 cm by the end) up to LIE_UP (his back up on it at his hips, his head on the pillow)
 */
export const LIE_TILT = 0.25
export const SIT_UP = 0.0315
export const LIE_FROM = 0.4
export const LIE_UP = 0.04
const clamp01 = (k: number) => Math.min(1, Math.max(0, k))
/** how far up off the futon he is (the bar's units) `legs` of the way sat down (his legs out along it, 0..1) and `back` of the way lain back
 * (0 sat up .. 1 short of flat by LIE_TILT, his head on the pillow) */
export function lieLift(legs: number, back: number): number {
  const l = clamp01(legs), u = clamp01((back - LIE_FROM) / (1 - LIE_FROM))
  return SIT_UP * Math.sin(Math.PI * Math.pow(l, 1.6)) + LIE_UP * Math.sin((Math.PI / 2) * u)
}
/** asleep, his breath swells him front to back about his middle (Boss's: by `br`, 0.02 at the fullest): his back and his head down into the
 * bed with it as much as his front up (at the fullest his head 2.3 cm further into the pillow, 1.5 out of it at the emptiest). Kept up off it
 * by this much of `br` (the bar's units) */
export const BREATH_UP = 0.475
