// (item 2028) The dishes the second cook's been asked to try out (game/kitchen/trialRun), told from the talk with him (app/domains/chef) to the kitchen that makes them (Roasting) and back: which
// one he's on, what he's at with it, why it waits, and that the owner's had it.
import type { Seasoning } from '@/data/recipes'
import { keep } from '@/game/system/hotKeep'
import type { TrialHold, TrialStep } from '@/game/kitchen/trialRun'

export type Trial = {
  n: number; id: string; dabs: Seasoning[]; how: 'fire' | 'station'; score: number
  step: TrialStep; hold: TrialHold | null
  /** over: tasted (or made while the clock was put on); 'short', nothing left of it in the stock when he came to take it */
  end: null | 'made' | 'short'
}
export const TRIAL = keep(import.meta.hot, 'TRIAL', {
  /** those still to be begun, the one he's on, and those over, for the talk to take */
  line: [] as Trial[], now: null as Trial | null, over: [] as Trial[], seq: 0,
  /** the one he's on: how long he's been at it (s of the shop's), its piece (Roasting's key), whether it's been taken out of the stock; when the clock was last looked at (the game's minutes) */
  t: 0, key: null as string | null, taken: false, mins: -1,
  /** one made off the fire: its food out of the stock (the talk's: false, there's none) */
  take: null as ((x: Trial) => boolean) | null,
  /** one made off the fire that somebody's at its station with (GuestBar3D's third cook): its number, and when they were last seen to be; when they were last seen in and only waiting to be free
   * for it; and, with nobody to, how far into it (`t`) it was left to the clock (-1: it isn't) */
  begun: 0, seenAt: -1e9, soonAt: -1e9, left: -1,
  told: new Set<() => void>(),
})
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __trial: TRIAL })
export const onTrial = (f: () => void) => { TRIAL.told.add(f); return () => { TRIAL.told.delete(f) } }
const tell = () => { for (const f of TRIAL.told) f() }

/** asked for: its number, for its line in the talk */
export function trialAsk(x: Pick<Trial, 'id' | 'dabs' | 'how' | 'score'>): number {
  const n = ++TRIAL.seq
  TRIAL.line.push({ ...x, n, step: 'wait', hold: null, end: null })
  tell()
  return n
}
/** what he's at with the one he's on, and why it waits, if it does */
export function trialAt(step: TrialStep, hold: TrialHold | null = null) {
  const x = TRIAL.now
  if (!x || (x.step === step && x.hold === hold)) return
  x.step = step; x.hold = hold
  tell()
}
/** why none's begun */
export function trialWaits(hold: TrialHold | null) {
  if (TRIAL.line.every((x) => x.hold === hold)) return
  for (const x of TRIAL.line) x.hold = hold
  tell()
}
/** the next of them begun */
export function trialNext(): Trial | null {
  const x = TRIAL.line.shift() ?? null
  if (!x) return null
  TRIAL.now = x; TRIAL.t = 0; TRIAL.key = null; TRIAL.taken = false; TRIAL.left = -1
  x.hold = null; x.step = 'fetch'
  tell()
  return x
}
/** it can't be gone on with just now, nothing taken for it yet: first in the line again */
export function trialBack(hold: TrialHold) {
  const x = TRIAL.now
  if (!x) return
  TRIAL.now = null; TRIAL.key = null
  x.step = 'wait'; x.hold = hold
  TRIAL.line.unshift(x)
  tell()
}
/** the one he's on over */
export function trialOver(end: 'made' | 'short') {
  const x = TRIAL.now
  if (!x) return
  x.end = end
  TRIAL.now = null; TRIAL.key = null
  TRIAL.over.push(x)
  tell()
}
/** so many of those asked for made while the clock was put on, the one he's on the first of them */
export function trialsMade(n: number) {
  for (let i = 0; i < n; i++) {
    if (!TRIAL.now && !trialNext()) return
    const x = TRIAL.now!
    trialOver(TRIAL.taken || (TRIAL.take?.(x) ?? true) ? 'made' : 'short')
  }
}
