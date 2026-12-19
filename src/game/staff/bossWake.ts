/**
 * (item 1568, the owner's 「起床瞬間要有合適的動畫」) the owner waking of a morning on his futon, before he gets up off it (the rise from its
 * stand, bossStamina's RISE_S: up, turned round, off its head). It was the quilt thrown back and up he sat in 0.9 s, his eyes open at once;
 * now, as a person wakes:
 * - 'open': lying as he slept, his eyes opening heavy: shut, half open, shut again, half open, open and sleepy;
 * - 'sit': the quilt pushed back to his lap, a breath drawn in (his chin tucked, squashed a little: the anticipation), up he comes about his
 *   middle propped on his hands, a touch past sitting and back onto it;
 * - 'stretch': sat, his arms up over his head and a yawn, swayed a little at the top, down again.
 * Then up off it as before. Wanted (the shop opening, called), quicker and no stretch. Pure: Boss's frame poses him from it.
 */

/** each beat's length (s) */
export const WAKE_S = { open: 1.1, sit: 1.5, stretch: 2.2 }
/** wanted: quicker, no stretch */
export const WAKE_RUSH_S = { open: 0.35, sit: 0.9, stretch: 0 }
export type WakePhase = keyof typeof WAKE_S
export const WAKE_ORDER: WakePhase[] = ['open', 'sit', 'stretch']

/** how long the whole of it takes (s) */
export const wakeTotal = (rush: boolean) => WAKE_ORDER.reduce((s, p) => s + (rush ? WAKE_RUSH_S : WAKE_S)[p], 0)

/** where in waking he is, `t` seconds in: the beat and how far through it (0..1); 'done' past its end */
export function wakeBeat(t: number, rush: boolean): { phase: WakePhase | 'done'; k: number } {
  const S = rush ? WAKE_RUSH_S : WAKE_S
  let left = Math.max(0, t)
  for (const phase of WAKE_ORDER) {
    if (S[phase] > 0 && left < S[phase]) return { phase, k: left / S[phase] }
    left -= S[phase]
  }
  return { phase: 'done', k: 1 }
}

/** the sit's parts, of it: the quilt back to his lap by `quilt`; the breath drawn in from there to `gather` (his chin tucked by `tuck`
 * (radians), squashed by `squash`); up from there, past sat by `over` of the way and back onto it */
export const WAKE_SIT = { quilt: 0.3, gather: 0.45, tuck: 0.12, squash: 0.03, over: 0.08 }

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t) }

/** how far back the quilt is in the sit (0 over him as he slept .. 1 at his lap) */
export const quiltBack = (k: number) => smooth(k / WAKE_SIT.quilt)

/** how far up he's sat (0 lying .. 1 sat; past 1 a moment, leant on over his lap, as he comes up) in the sit */
export function sitUp(k: number) {
  if (k <= WAKE_SIT.gather) return 0
  const u = clamp01((k - WAKE_SIT.gather) / (1 - WAKE_SIT.gather))
  return backOut(u, WAKE_SIT.over)
}

/** the breath drawn in before he comes up: 0 .. 1 .. 0 over the gather, and let go as he comes up */
export function gather(k: number) {
  const a = WAKE_SIT.quilt * 0.6, b = WAKE_SIT.gather, c = WAKE_SIT.gather + (1 - WAKE_SIT.gather) * 0.3
  if (k <= a || k >= c) return 0
  return k < b ? smooth((k - a) / (b - a)) : 1 - smooth((k - b) / (c - b))
}

/** the stretch's beats, of it: his hands up (from .. to), held there swaying, down again (from .. to); the yawn (from .. to) */
export const WAKE_STRETCH = { up: [0.05, 0.35] as const, down: [0.68, 0.95] as const, yawn: [0.18, 0.6] as const, lean: 0.06, grow: 0.03 }
/** (item 1675, the owner's 「眼鏡放旁邊」「老闆醒著的時候如果沒戴眼鏡眼睛就會變成"3"」) how far through his stretch he takes up his glasses
 * from by his pillow and puts them on (game/staff/specsAside): his arms coming down out of it (WAKE_STRETCH.down), awake without them
 * till then, his eyes a 3 each */
export const WAKE_SPECS = 0.88

/** how far up his hands are in the stretch (0 at his sides .. 1 over his head) */
export const stretchUp = (k: number) => smooth((k - WAKE_STRETCH.up[0]) / (WAKE_STRETCH.up[1] - WAKE_STRETCH.up[0]))
  * (1 - smooth((k - WAKE_STRETCH.down[0]) / (WAKE_STRETCH.down[1] - WAKE_STRETCH.down[0])))

/** his face through waking (the owner's and the staff's faces, scene/faceSheet's FACES) */
export function wakeFace(phase: WakePhase, k: number): 'blink' | 'half' | 'tired' | 'talkWide' {
  if (phase === 'open') return k < 0.3 ? 'blink' : k < 0.5 ? 'half' : k < 0.6 ? 'blink' : k < 0.85 ? 'half' : 'tired'
  if (phase === 'stretch') {
    if (k >= WAKE_STRETCH.yawn[0] && k < WAKE_STRETCH.yawn[1]) return 'talkWide'
    if (k >= WAKE_STRETCH.yawn[1] && k < WAKE_STRETCH.yawn[1] + 0.12) return 'half'
  }
  return 'tired'
}

/** eased out past 1 by `give` of the way and back to 1 (0 at 0, 1 at 1) */
function backOut(u: number, give: number) {
  // (up past 1 by `give` at three fifths of the way, eased both sides; no jump at either end (eased out from the start he came up 7 degrees
  // in a frame as he began))
  const p = 0.6
  if (u < p) { const t = u / p; return (1 + give) * t * t * (3 - 2 * t) }
  const t = (u - p) / (1 - p)
  return 1 + give * (1 - t * t * (3 - 2 * t))
}
