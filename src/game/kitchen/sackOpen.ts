// (item 2021, the owner's 「然後可以通過觸發來打開米袋」) A sack of rice being opened: from lying sewn up on the pile to standing at the front of the mat with its neck rolled down, a second and a
// half of it. It gives under the hand and is up off the pile, turned onto its foot in the air on its way to its place; down, and its weight settling; the thread run out of its mouth stitch
// after stitch; the mouth let go, then pulled wide; its neck turned down outside, a little too far and back; the measure stood in the rice. The same whoever's hands it's in: the player's
// click takes this long, one of the crew's a bit longer (they've two hands and no hurry). Pure numbers; drawn by dining/riceSacks.
import { ease } from '@/game/staff/binRound'

/** how long it takes (s) */
export const OPEN_S = 1.6
/** ... in the crew's hands */
export const OPEN_CREW_S = 2.5

export type SackOpen = {
  /** the time gone of its way from where it lay to where it stands (0..1) */
  go: number
  /** on its way from where it lay to where it stands (0..1), how high over the straight line there it is (0..1 of the way it's lifted), and how far it's turned up onto its foot */
  to: number; lift: number; up: number
  /** given under the hand, or landed on (0..1; less than 0, drawn up long) */
  squash: number
  /** the thread out of it, its mouth open, its neck turned down (over 1: too far, and back), the measure in it: 0..1 each */
  pulled: number; open: number; rolled: number; cup: number
}
/** when each of it is, of the whole (0..1) */
export const OPEN_AT = { up: 0.09, there: 0.42, pull: [0.4, 0.62], open: [0.58, 0.76], roll: [0.66, 0.92], cup: [0.84, 1] } as const

const part = (k: number, [a, b]: readonly [number, number] | readonly number[]) => Math.min(1, Math.max(0, (k - a) / (b - a)))
/** out past the end and back to it: how far too far, at 0.62 of the way */
const past = (x: number, by: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + (by + 1) * (x - 1) ** 3 + by * (x - 1) ** 2)
/** a give that swings back and dies away, from `x` 0 to 1 */
const settles = (x: number) => (x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI * 2.5) * (1 - x) ** 2)

export const newSackOpen = (): SackOpen => ({ go: 0, to: 0, lift: 0, up: 0, squash: 0, pulled: 0, open: 0, rolled: 0, cup: 0 })
/** how it all is `k` of the way through (0..1) */
export function sackOpenAt(k: number, out: SackOpen = newSackOpen()): SackOpen {
  const A = OPEN_AT, go = part(k, [A.up, A.there])
  out.go = go
  out.to = ease(go)
  out.lift = go <= 0 || go >= 1 ? 0 : Math.sin(Math.PI * go ** 0.85)
  // (up onto its foot in the middle of the way, there before it lands)
  out.up = past(ease(part(go, [0.12, 0.86])), 1.1)
  // (down under the hand before it goes, drawn long as it leaves, pressed down as it lands and up again)
  const give = part(k, [0, A.up])
  out.squash = go <= 0 ? 0.55 * Math.sin((Math.PI / 2) * give) : go < 1 ? 0.55 * Math.max(0, 1 - go / 0.14) - 0.22 * Math.sin(Math.PI * part(go, [0.1, 0.6])) : settles(part(k, [A.there, A.there + 0.3])) * 0.8
  out.pulled = ease(part(k, A.pull))
  out.open = past(part(k, A.open), 1.4)
  out.rolled = past(part(k, A.roll), 1.6)
  out.cup = ease(part(k, A.cup))
  return out
}
/** one with others lying on it stands up from under them and steps out: when (of its way, `go`) they're knocked up off it, how fast (a second; each further up a little faster), and how fast
 * they come down again */
export const SACK_HOP = { at: 0.2, up: 2.55, more: 0.12, g: 5.9 } as const

/** what's heard of it, and when: off the pile, down on its foot, the thread, the neck turned down */
export const OPEN_HEARD = [[OPEN_AT.up, 'heave'], [OPEN_AT.there, 'set'], [OPEN_AT.pull[0], 'rip'], [OPEN_AT.roll[0] + 0.03, 'roll']] as const
