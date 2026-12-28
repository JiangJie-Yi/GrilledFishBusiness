// Which of the staff's motions (crewMotions) goes over what one of them is at (item 1829, the owner's 「優化現有的角色動作。目前的動作太過拘束、死板」).
// Their figure (scene/people/StaffFigure) says how they are this frame (CrewNow), their work what they're in and how far on if it knows (`said`);
// what their work is, where they stand and what their hands touch stays the shop's. Pure numbers, nothing made a frame.
import type { CrewMotionId } from './crewMotions'
import type { Go } from './player'

/** a motion as the job they're at has it (a figure's walker's userData.act): how far on (0..1; rounds and all for one that goes round), how big against
 * the usual, how free their right and left hands are of it (0: it has them exactly; left out: as free as what they're at leaves them); done to the
 * other side (-1); `plain`, its size and its beat its own work's to the last bit (game/staff/coalRound): laid on as it is, no go of it like another */
export type Said = { id: CrewMotionId; t: number; amp?: number; free?: number; freeL?: number; side?: 1 | -1; plain?: boolean }

/** how one of them is just now */
export type CrewNow = {
  said: Said | null
  /** none of it: laid down, dozing, at their handheld, on the stair, down at the floor, getting up onto a seat, off duty */
  off: boolean
  /** the rest of them kept as it is under their hands (on a seat, down at the floor, at the broom or the mop, something long carried): from the waist up only; and sat there */
  rooted: boolean
  sat: boolean
  /** how much they're walking (0..1), and where in their step (rounds: a left and a right to one) */
  walk: number
  step: number
  /** at their worktop getting ready, a rice ball shaped (balls), a plate scrubbed (0..1): with their hands before them, not where a job has them */
  prep: boolean
  shape: number | undefined
  scrub: number | undefined
  /** a hand of theirs, or both, where their job has it */
  hands: boolean
  /** something held before them */
  holds: boolean
  /** (item 2026) at the long broom, at the mop: how many strokes on (rounds); at their phone, talking on it or looking at it */
  sweeps: number | undefined
  mops: number | undefined
  phone: 'call' | 'swipe' | null
  /** taken up with someone or something: what they feel being acted out, a word, a look round, a nod to someone (none of the small things then) */
  taken: boolean
  /** nodding to one of their own near them with all of theirs: how long since it began (s; under 0: not); and whether their hand's at something for it already (a wave, a pat) */
  greet: number
  waves: boolean
  /** (item 2026) that hand's waving to them: with all of theirs, crewMotions' `wave` (the hand itself is StaffFigure's: they may be walking by) */
  wave: boolean
  /** how much room there is about them (0..1; squeezing by something, stood where it's one body wide: none) */
  room: number
  /** by the fire (else about the floor): whose busyness goes for them; how pressed they feel themselves (0..1) */
  cook: boolean
  hurry: number
}
export const newCrewNow = (): CrewNow => ({
  said: null, off: true, rooted: false, sat: false, walk: 0, step: 0, prep: false, shape: undefined, scrub: undefined, hands: false, holds: false, sweeps: undefined, mops: undefined, phone: null, taken: false, greet: -1, waves: false, wave: false, room: 1, cook: false, hurry: 0,
})

/** a motion made round one moment of it, `at` (0..1), when their hand's at the thing (`take`'s at TAKEN, `plate`'s at SET), timed to when that is in a job `all` s
 * long, at it by `on`: how far on in it they are, `t` s in */
export const TAKEN = 0.49, SET = 0.5
export const timedTo = (at: number, t: number, on: number, all: number) => (t < on ? (at * Math.max(0, t)) / on : at + (1 - at) * Math.min(1, (t - on) / Math.max(1e-6, all - on)))

/** how busy the floor is (0..1), by how many are sat at the bar: three or four an easy evening, a dozen all they can do */
export const floorBusy = (sat: number) => { const x = Math.min(1, Math.max(0, (sat - 3) / 9)); return x * x * (3 - 2 * x) }

/** walking once they're at it this much, till they're at it no more than this */
export const WALK_ON = 0.4, WALK_OFF = 0.2
export const walksNow = (was: boolean, walk: number) => walk > (was ? WALK_OFF : WALK_ON)
/** how long a nod to one of their own takes (s) */
export const GREETS_S = 0.95
/** whether it's all of theirs to make as it begins (`greet`): stood or sat, room about them, nothing of their work's own over them; else (on their way, at the
 * board) only a dip of it */
export const greetsSo = (n: CrewNow, walking: boolean) => !n.off && !n.said && !walking && !n.prep && n.shape === undefined && n.scrub === undefined && n.room > 0.5
/** the scrub's own rounds, one plate to the next (StaffFigure's: its hand five times round) */
export const SCRUB_ROUNDS = 5
/** how much of standing about is left them with their hands on something: never stock still, no more than a breath of it */
export const AT_IT = 0.45

/**
 * What of theirs goes over them this frame, into `go` (made afresh; its size and its beat as `paced` left them): whether they're stood with nothing
 * to do (one of the small things (breaks) may be theirs, with their hands if there's nothing held in them)
 */
export function crewGo(n: CrewNow, go: Go, walking: boolean): boolean {
  go.id = null; go.t = NaN; go.side = 1; go.free = go.freeL = 1
  const s = n.said
  if (s) {
    if (s.plain) return false
    go.id = s.id; go.t = s.t; go.side = s.side ?? 1
    go.amp *= s.amp ?? 1
    go.free = s.free ?? 1; go.freeL = s.freeL ?? go.free
    return false
  }
  // (item 2026: from the waist up, as they are at them: `rooted`)
  if (n.sweeps !== undefined) { go.id = 'sweep'; go.t = n.sweeps; go.free = go.freeL = 0; return false }
  if (n.mops !== undefined) { go.id = 'mop'; go.t = n.mops; go.free = go.freeL = 0; return false }
  if (n.off) return false
  if (n.shape !== undefined) { go.id = 'shape'; go.t = n.shape; go.free = go.freeL = 0; return false }
  if (n.scrub !== undefined) { go.id = 'wash'; go.t = n.scrub * SCRUB_ROUNDS; go.free = go.freeL = 0; return false }
  if (n.prep) { go.id = 'wipe'; go.free = go.freeL = 0; return false }
  if (n.greet >= 0 && n.greet < GREETS_S && !walking) {
    go.id = n.wave ? 'wave' : 'greet'; go.t = n.greet / GREETS_S
    go.free = go.freeL = n.sat || n.hands || n.holds || n.waves ? 0 : 1
    go.amp *= n.room
    return false
  }
  if (n.phone && !walking) { go.id = n.phone; go.free = go.freeL = 0; go.amp *= n.room; return false }
  if (n.sat) { go.id = 'sit'; go.free = go.freeL = 0; go.amp *= n.hands ? AT_IT : n.taken ? 0.4 : 1; return false }
  go.amp *= n.room
  if (n.holds) go.free = go.freeL = 0
  if (walking) {
    // (item 2026: with something in their hands, borne: it was their own walk, only smaller)
    go.id = n.holds ? 'carry' : 'walk'; go.t = n.step
    go.amp *= n.walk * (n.hands && !n.holds ? 0.7 : 1)
    return false
  }
  go.id = 'stand'
  if (n.hands) { go.amp *= AT_IT; return false }
  if (n.taken) { go.amp *= 0.4; return false }
  return n.room > 0.9
}
