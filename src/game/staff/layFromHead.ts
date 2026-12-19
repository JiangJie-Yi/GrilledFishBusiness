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
/**
 * (item 1616, the owner's 「老闆的頭有點浮空」) bare-headed in his nightwear (item 1568: his tenugui off), lain flatter and lower: LIE_TILT and
 * LIE_UP were found with it on him (item 1475), its knot on the pillow; with it off his head was 16.7 cm over the pillow (the hair at the back
 * of it 13.1). Now that hair on the pillow: `tilt` (rad) short of flat, up off the futon by `up` (the bar's units, as LIE_UP), measured
 * lying under the quilt (tests/e2e/_head1616c.mjs, outside git): asleep the hair 0.9 cm over the pillow and his body 1.0 over the futon
 * (breathing, 0.3 at the least; turned over, 0.5 and 2.1), 0.4 the least of him all the way from sitting down to lying
 */
export const LIE_BARE = { tilt: 0.135, up: 0.0392 }
/** how far short of flat he lies (rad): bare-headed (LIE_BARE) or with his tenugui on (LIE_TILT) */
export const lieTiltOf = (bare: boolean) => (bare ? LIE_BARE.tilt : LIE_TILT)
const clamp01 = (k: number) => Math.min(1, Math.max(0, k))
/** how far up off the futon he is (the bar's units) `legs` of the way sat down (his legs out along it, 0..1) and `back` of the way lain back
 * (0 sat up .. 1 short of flat by LIE_TILT, his head on the pillow); `bare`, his tenugui off (item 1616: up by LIE_BARE's instead) */
export function lieLift(legs: number, back: number, bare = false): number {
  const l = clamp01(legs), u = clamp01((back - LIE_FROM) / (1 - LIE_FROM))
  return SIT_UP * Math.sin(Math.PI * Math.pow(l, 1.6)) + (bare ? LIE_BARE.up : LIE_UP) * Math.sin((Math.PI / 2) * u)
}
/** asleep, his breath swells him front to back about his middle (Boss's: by `br`, 0.02 at the fullest): his back and his head down into the
 * bed with it as much as his front up (at the fullest his head 2.3 cm further into the pillow, 1.5 out of it at the emptiest). Kept up off it
 * by this much of `br` (the bar's units) */
export const BREATH_UP = 0.475

/**
 * (item 1489, the owner's 「不准穿模」 after item 1475's) of a morning, off it the way he got on. Up off it toward its foot as before, he went
 * over the quilt folded there (a third its length, 0.24 m over the mattress, the world's): his hips 14 cm through it, 3.7 cm under the
 * mattress's top; called up as he lay down, the same. So: up onto his feet where he sits, as he sat down the other way round, the pillow
 * taken up off its head behind him as it was put down ('up'); turned round to its head where he stands, a step back toward it first ('turn':
 * he's wider than he's deep, 0.6 to his sides at the quilt's height, 0.39 before him: turned where he'd stood, his side came over the
 * quilt's fold); along it at his walk's pace and down off its head to where he stood to lay it ('walk'); turned round to it there ('face').
 * Then it's rolled up toward him at its head as it was spread out from there, and taken up (the rise's fold and lift)
 */
export const OFF_S = { up: 0.9, turn: 1.0, walk: 1.6, face: 0.8 }
export type OffPhase = keyof typeof OFF_S
/** how long getting off it at its head takes, all told (s): the rise's stand (bossStamina's RISE_S) */
export const OFF_TOTAL = OFF_S.up + OFF_S.turn + OFF_S.walk + OFF_S.face
/** where in getting off it he is, `t` s into it: the phase, and how far through it (0..1); past it, turned to it */
export function offBeat(t: number): { phase: OffPhase; k: number } {
  let left = t
  for (const phase of ['up', 'turn', 'walk', 'face'] as const) {
    if (left < OFF_S[phase]) return { phase, k: Math.max(0, left / OFF_S[phase]) }
    left -= OFF_S[phase]
  }
  return { phase: 'face', k: 1 }
}
/** (item 1489) how far back toward its head he steps as he turns round (the bar's units), and how much of his turn goes by before he's turning:
 * his side's 0.6 out where he'd been 0.39 before him, so he's stepped back 0.65 of the way by the time he's turned half round (its fold's end
 * a foot further off him) */
export const TURN_BACK = 0.2, TURN_LAG = 0.2
const ease01 = (u: number) => { const c = clamp01(u); return c * c * (3 - 2 * c) }
/** `k` through his turn (0..1): how far back he's stepped (0..1) */
export const turnStep = (k: number) => ease01(k)
/** `k` through his turn (0..1): how far round he's turned (0..1), begun once he's stepping back. Half a turn in the 0.8 s left of it, eased:
 * 5.9 rad a second at the most, as quick as he turns on his ways (6) */
export const turnRound = (k: number) => ease01((k - TURN_LAG) / (1 - TURN_LAG))
/** `k` through turning round to it off its head ('face', 0..1): how far round he's turned (0..1), eased (5.9 rad a second at the most) */
export const faceRound = (k: number) => ease01(k)
/** (item 1489) of getting up ('up', 0..1 through it), how much of the pillow's left at its head: taken up off it from PILLOW_UP on (its 0.54
 * s as long as it took to come down, behind him: he's turned to its foot) */
export const PILLOW_UP = 0.4
export const pillowLeft = (k: number) => 1 - clamp01((k - PILLOW_UP) / (1 - PILLOW_UP))
/** (item 1489) of getting up ('up', 0..1 through it), how far forward he leans (rad), sat up with his legs out: over his feet as he comes up,
 * upright on them. Leant into it 0.4 as before (getting up toward its foot), his hips went 0.7 cm into the quilt's fold before him 0.7 of the
 * way up (tests/e2e/_lay1489.mjs, outside git) */
export const UP_LEAN = 0.3
export const upLean = (k: number) => UP_LEAN * Math.sin(Math.PI * clamp01(k))
