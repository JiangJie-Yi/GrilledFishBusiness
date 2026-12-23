// The used skewers on their way through someone's hands (item 1829, the owner's 「優化現有的角色動作。目前的動作太過拘束、死板」), the third cook's or a server's: they came
// out of the bucket of themselves into the gap between their hands, lay across it all the way, and at the clean ones' bucket were gone from there with a rattle. Now they're
// gripped by their handles in the one bucket and drawn straight up out of it, held in both hands before their chest as they go, points out, up over the sink's edge, rubbed down under the
// tap in one hand with the other, and let straight down into the other bucket. When each of it comes; where it all is guestbar/skewersGo's. Pure numbers, in the seconds of
// whoever's at it.
import { SKEWER_WASH_S } from '@/game/kitchen/skewers'

/** on their way to the used ones' bucket, at it, on to the sink, washing them there, on to the clean ones', at that */
export type BunchPhase = 'toTray' | 'take' | 'toSink' | 'wash' | 'toHolder' | 'put'

/** a hand out for them so long before they're there; closed on them, and the points up clear of the rim (into 'take', 0.6 s); in before them by, on their way, and the
 * points swung up level, out of the way of the table they turn by; stood up before them again over the last of it, the points down as quick; over the other bucket, down on its floor (into 'put', 0.5 s), and the hand off so long after */
export const BUNCH = { lead: 0.2, grip: 0.3, clear: 0.57, settle: 0.4, swing: 0.12, stand: 0.4, over: 0.14, down: 0.36, off: 0.08 } as const

/** a hand told to them; the bunch in it; how far it's the bucket's (1 stood in it or straight over it) and not theirs, before them; how far up out of a bucket (0 stood in it
 * .. 1 its points clear of the rim); how far it's stood before them as over a bucket, as they come away from the one or up to the other (0 where they go with it); how far its
 * points are swung up (0 straight down .. 1 as they go with it) */
export type Bunch = { told: boolean; held: boolean; at: number; up: number; stood: number; level: number }
export const newBunch = (): Bunch => ({ told: false, held: false, at: 0, up: 0, stood: 0, level: 0 })

const soft = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }

/** washing them (SKEWER_WASH_S): out under the tap over the first `out` s; the other hand to and fro along them then, so many times, the last of it off their points; in before them
 * again over the last `back` s, a shake to it from `clear` of that on (out from under the tap's mouth by then), clear of the sink's top before they turn away with them (they
 * turned with their hands down in it) */
export const RINSE = { out: 0.3, back: 0.35, clear: 0.4, rounds: 3.5 } as const
/** how far out under the tap (0..1), how far along them the other hand is (0 by their handles .. 1 at their points), how many times it's been (rounds), how far up the shake has
 * them (0..1) */
export type Rinse = { at: number; along: number; rounds: number; shake: number }
export const newRinse = (): Rinse => ({ at: 0, along: 0, rounds: 0, shake: 0 })
/** ... `t` s into it */
export function rinseAt(t: number, out: Rinse): Rinse {
  const end = SKEWER_WASH_S - RINSE.back, back = Math.min(1, Math.max(0, (t - end) / RINSE.back))
  out.at = soft(t / RINSE.out) * (1 - soft(back))
  out.rounds = RINSE.rounds * Math.min(1, Math.max(0, (t - RINSE.out) / (end - RINSE.out)))
  out.along = 0.5 - 0.5 * Math.cos(2 * Math.PI * out.rounds)
  out.shake = Math.sin(Math.PI * soft((back - RINSE.clear) / (1 - RINSE.clear)))
  return out
}

/** `t` s into it, `left` s of the way still to go */
export function bunchAt(phase: BunchPhase, t: number, left: number, out: Bunch): Bunch {
  out.told = out.held = true; out.at = 0; out.up = 1; out.stood = 0; out.level = phase === 'toSink' ? soft(t / BUNCH.swing) : phase === 'wash' ? 1 : phase === 'toHolder' ? soft(left / BUNCH.swing) : 0
  if (phase === 'toTray') { out.told = left < BUNCH.lead; out.held = false; out.at = 1; out.up = 0; out.stood = 1 }
  else if (phase === 'take') { out.held = t >= BUNCH.grip; out.at = out.stood = 1; out.up = soft((t - BUNCH.grip) / (BUNCH.clear - BUNCH.grip)) }
  else if (phase === 'toSink') out.stood = 1 - soft(t / BUNCH.settle)
  else if (phase === 'toHolder') out.stood = 1 - soft(left / BUNCH.stand)
  else if (phase === 'put') { out.told = t < BUNCH.down + BUNCH.off; out.held = t < BUNCH.down; out.stood = 1; out.at = soft(t / BUNCH.over); out.up = 1 - soft((t - BUNCH.over) / (BUNCH.down - BUNCH.over)) }
  return out
}
