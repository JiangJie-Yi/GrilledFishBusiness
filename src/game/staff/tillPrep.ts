// (item 1238, the owner's 「閉店時，有人物在店內時，應該要找事做。」: sat at the till before the shop opened, the cashier sat still with her
// hands in her lap three quarters of the time, 21 s of it at a stretch) The cashier getting the till ready before the doors open: the
// register opened at its key (NOSALE: the drawer out, its chime), the day's change counted (釣銭確認) compartment by compartment, only those
// the owner leaves change in (game/money/till's floatOf), the notes first and then the coins, the biggest first, as he takes them up at
// night (game/staff/tillCount): the notes thumbed over one at a time, the coins slid along two at a time; the drawer pushed home; then the
// till's counter wiped down with a cloth, a patch at a time, till the doors open. A day's count once: sat down again the same day, she's on
// with the wiping. Pure timing: roasting/crewWalk keeps her time at it, guestbar/register opens the drawer as it says, presses the key,
// draws the cloth and says where her hands are.
import { isNote } from '@/data/cash'
import { floatOf, kindsIn, type Denom, type DrawerCash } from '@/game/money/till'

/** how long each beat takes (s of the game's) */
export const PREP_BEAT = {
  /** her hand out to the register's key and down on it (pressed PRESS_AT of the way through: the drawer out from then) */
  key: 1.0,
  /** her hand up out of one compartment and over to the next */
  move: 0.35,
  /** a note thumbed over */
  flick: 0.2,
  /** two coins: her fingers down onto them, slid along toward her, up off them */
  pair: 0.4,
  /** both hands to the drawer's front and it pushed home (let go to its spring SHUT_AT of the way through) */
  shut: 1.2,
  /** a patch of the counter wiped: the cloth from side to side WIPE_STROKES times, on one line (item 1406, the owner's 「員工在擦桌子時，不是平移，
   * 而是有種先進來再出去的感覺」: it was worked in toward her as it went) */
  wipe: 3.6,
  /** the cloth slid over to the next patch */
  shift: 0.7,
}
/** how far through the key's beat it goes down; how far through the shutting the drawer's let go to its spring */
export const PRESS_AT = 0.6, SHUT_AT = 0.25
/** side to side over a patch this many times; in toward her at each stroke's ends this much (of `across`): an arm's swing */
export const WIPE_STROKES = 3, WIPE_BOW = 0.2
/** the patches of the counter wiped in turn, along before the register and back (0 the one on her left, 1 before it, 2 her right) */
export const WIPE_PATCHES = [1, 2, 1, 0] as const

/** the compartments she counts, in turn: the notes first, the biggest first, then the coins, the biggest first; only those with change */
export const prepOrder = (float: Readonly<DrawerCash> = floatOf()): Denom[] => kindsIn(float).filter((k) => float[k] > 0)
/** how many goes at a compartment: the notes one at a time, the coins two at a time; (item 1978) ten goes at most: more than that, two notes a flick */
export const goesAt = (note: boolean, n: number) => Math.min(10, note ? n : Math.ceil(n / 2))
const goLen = (note: boolean) => (note ? PREP_BEAT.flick : PREP_BEAT.pair)
/** how long at a compartment, getting there included */
export const compartmentLen = (note: boolean, n: number) => PREP_BEAT.move + goesAt(note, n) * goLen(note)
/** the whole count: the key, every compartment, the drawer pushed home */
export const countLen = (float: Readonly<DrawerCash> = floatOf()) =>
  PREP_BEAT.key + prepOrder(float).reduce((a, k) => a + compartmentLen(isNote(k, float.cur), float[k]), 0) + PREP_BEAT.shut

export type PrepAct = 'key' | 'move' | 'count' | 'shut' | 'wipe' | 'shift'
export interface PrepNow {
  act: PrepAct
  /** the compartment she's at, or on her way to (0: none) */
  k: Denom | 0
  /** how far through the act (0..1) */
  p: number
  /** her fingers down on what she's at (0 up over it, 1 on it): the key, the money */
  down: number
  /** counting: a pair of coins slid along toward her (0..1), a note's corner thumbed over (0..1) */
  slide: number
  /** wiping: the patch at (WIPE_PATCHES' value), the next (the same, but for sliding over to it), the cloth from side to side (-1..1) and
   * how far in toward her from its line (-1..1: a little at a stroke's two ends, WIPE_BOW) */
  patch: number
  next: number
  along: number
  across: number
  /** whether the drawer's to be out */
  drawer: boolean
}
export const newPrepNow = (): PrepNow => ({ act: 'key', k: 0, p: 0, down: 0, slide: 0, patch: 1, next: 1, along: 0, across: 0, drawer: false })

/** what she's at `t` (s of the game's) into getting the till ready, written into `out` (called every frame) */
export function prepAt(t: number, out: PrepNow, float: Readonly<DrawerCash> = floatOf()): PrepNow {
  const B = PREP_BEAT
  out.k = 0; out.down = 0; out.slide = 0; out.along = 0; out.across = 0; out.patch = out.next = WIPE_PATCHES[0]
  let s = Math.max(0, t)
  if (s < B.key) {
    out.act = 'key'; out.p = s / B.key
    // (down onto the key and up off it about the press)
    out.down = Math.max(0, 1 - Math.abs(out.p - PRESS_AT) / 0.25)
    out.drawer = out.p >= PRESS_AT
    return out
  }
  s -= B.key
  out.drawer = true
  for (const k of prepOrder(float)) {
    const note = isNote(k, float.cur), len = compartmentLen(note, float[k])
    if (s < len) {
      out.k = k
      if (s < B.move) { out.act = 'move'; out.p = s / B.move; return out }
      const g = goLen(note), u = s - B.move, i = Math.min(goesAt(note, float[k]) - 1, Math.floor(u / g)), q = Math.min(1, (u - i * g) / g)
      out.act = 'count'; out.p = u / (len - B.move)
      if (note) {
        // (a note: her thumb down at its corner and flicking it over, her hand on the stack the while)
        out.down = 0.6 + 0.4 * Math.sin(Math.PI * q)
        out.slide = q
      } else {
        // (two coins: down onto them, slid along toward her, up off them)
        out.down = q < 0.3 ? q / 0.3 : q < 0.75 ? 1 : 1 - (q - 0.75) / 0.25
        out.slide = q < 0.3 ? 0 : q < 0.75 ? (q - 0.3) / 0.45 : 1
      }
      return out
    }
    s -= len
  }
  if (s < B.shut) { out.act = 'shut'; out.p = s / B.shut; out.drawer = out.p < SHUT_AT; return out }
  s -= B.shut
  out.drawer = false
  // (then the counter, a patch at a time: the cloth from side to side over it; slid over to the next)
  const cyc = B.wipe + B.shift, n = Math.floor(s / cyc), u = s - n * cyc
  out.patch = WIPE_PATCHES[n % WIPE_PATCHES.length]
  out.next = WIPE_PATCHES[(n + 1) % WIPE_PATCHES.length]
  if (u < B.wipe) {
    out.act = 'wipe'; out.p = u / B.wipe; out.next = out.patch
    out.along = Math.sin(out.p * Math.PI * 2 * WIPE_STROKES)
    out.across = WIPE_BOW * out.along * out.along
  } else { out.act = 'shift'; out.p = (u - B.wipe) / B.shift }
  return out
}
