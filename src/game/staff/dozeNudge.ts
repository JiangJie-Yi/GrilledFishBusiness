import { keep } from '@/game/system/hotKeep'

/**
 * (item 1613, the owner's 「然後同事看到會搖醒」, after item 1612's shot: one of the staff nodding off by the fire, a colleague stood not far
 * off and him still asleep) One of the staff seen nodding off at their post (game/staff/doze) is woken by a colleague who sees it: one free
 * at their post (stood, nothing in hand, not at a job with their hands, not sat at the till) walks over, puts a hand on their shoulder and
 * shakes them twice with a word, stands by as they start awake and say sorry with a bob of the head, and goes back to their work. One
 * already within arm's reach only turns to them; one who can't get there (no way across, a long way round, sat at the till) calls over
 * instead, and so does the owner from his fire (he mans it: the fish aren't left to walk over).
 *
 * Not the moment they nod off (noticeAfter: the player sees the Zz first). Not while the shop's pressed (`pressed`: customers near the end
 * of their patience, or one just complained of the wait): the orders first, no one leaves their work for it and one on their way turns back;
 * a call costs no one anything, so that's still made. The one going over (and back) does nothing else meanwhile (nudgePace 0 in
 * game/world/shopState's paceOfStaff: what's theirs waits for them a few seconds, as it waits for one asleep).
 *
 * Why item 1551's colleague never did (the owner's shot): only a colleague who happened to stop within MATE_WAKES (1 m) of them for
 * MATE_LINGER (1.6 s) woke them, and no one ever went to them for it. The staff's own places are further apart than that (round the cook
 * table, the board), and anyone stopping within MATE_NEAR (1.5) kept them from nodding off in the first place: a colleague stood at their
 * own place by them, as near as the owner saw, never would; and if one had, nothing showed it (they only started awake).
 */

/** (s, the game's) asleep at least this long (and up to NOTICE_MORE more, their own) before a colleague's eyes are on it */
export const NOTICE_AFTER = 4
export const NOTICE_MORE = 3
/** (m, the world's) how far one sees a colleague asleep at their post; within REACH_R a hand reaches them where they stand; a walk over
 * no longer than WALK_MAX, nor than WALK_ROUND times as far as they are (no way right round the shop for it); a call over carries CALL_R */
export const SEE_R = 4.5
export const REACH_R = 0.85
export const WALK_MAX = 6
export const WALK_ROUND = 2.2
export const CALL_R = 3.6
/** (m) where the one waking them stands to: this far from their middle, on the side they come from (or the nearest side clear of what's
 * there), facing them */
export const BESIDE = 0.52
/** (s, the game's) a look over at them first (the double take); the hand on their shoulder and the shakes (SHAKES of them); stood by after
 * through their start and their sorry (game/staff/doze's STARTLE_S, then sorryBow), a nod back at the end of it */
export const LOOK_S = 0.8
export const SHAKE_S = 1.25
export const SHAKES = 2
export const AFTER_S = 2.4
/** (m/s, the game's) their walk there; a little quicker back to their own work */
export const VISIT_PACE = 1.15
export const BACK_PACE = 1.3
/** the shop pressed: its load (game/world/shopState's CREW_LOAD, 0..1) this high, or a customer complained of the wait this recently (ms) */
export const PRESSED_LOAD = 0.55
export const PRESSED_MS = 15000
export const pressedOf = (load: number, rushAgo: number) => load >= PRESSED_LOAD || (rushAgo >= 0 && rushAgo < PRESSED_MS)

const frac = (x: number) => x - Math.floor(x)
/** (s) how long one's asleep before it's seen: theirs, by their `seed` and how many naps they've had */
export const noticeAfter = (seed: number, naps = 0) => NOTICE_AFTER + NOTICE_MORE * frac(seed * 0.6180339887 + naps * 0.4142135623)

export type NudgeHow = 'walk' | 'reach' | 'call'
export type NudgePhase = 'look' | 'go' | 'shake' | 'after' | 'back' | 'done'
/** a colleague who might see them: how far they are (m), whether they're awake, free at their post, stood (not sat) */
export type Seer = { id: string; d: number; awake: boolean; free: boolean; standing: boolean }

/**
 * Who goes to wake one asleep, and how: the nearest who sees them and is awake and free; in reach, a hand from where they are; stood, a walk
 * over if there's a way there (`way`: its length, m; Infinity none) short enough and the shop isn't pressed; else a call over if near
 * enough. None of them: null
 */
export function pickWaker(seers: readonly Seer[], pressed: boolean, way: (id: string) => number): { id: string; how: NudgeHow; len: number } | null {
  let best: { id: string; how: NudgeHow; len: number } | null = null, bestD = Infinity
  for (const s of seers) {
    if (!s.awake || !s.free || s.d > SEE_R || s.d >= bestD) continue
    let how: NudgeHow | null = null, len = 0
    if (!pressed && s.standing && s.d <= REACH_R) how = 'reach'
    else if (!pressed && s.standing) {
      const w = way(s.id)
      if (w <= WALK_MAX && w <= Math.max(s.d * WALK_ROUND, s.d + 1.2)) { how = 'walk'; len = w }
    }
    if (!how && s.d <= CALL_R) how = 'call'
    if (how) { best = { id: s.id, how, len }; bestD = s.d }
  }
  return best
}

/** one going to wake another (`to`, asleep) and where they're at with it: since when (`at`, s on the clock passed in), how far along their
 * way over they are (m, of `len`); `woke` once their hand's shaken them (or their call's reached them): they come to then. `boss`: the
 * owner's call (woken as caught by him, game/staff/doze's 'boss') */
export type Nudge = { by: string; to: string; how: NudgeHow; phase: NudgePhase; at: number; gone: number; len: number; woke: boolean; boss: boolean }
export const newNudge = (by: string, to: string, how: NudgeHow, now: number, len = 0, boss = false): Nudge =>
  ({ by, to, how, phase: 'look', at: now, gone: 0, len, woke: false, boss })

export type NudgeIn = {
  /** the one they're going to is still asleep */
  asleep: boolean
  /** the shop pressed (pressedOf) */
  pressed: boolean
  /** the one going is still about and theirs to move (shown, on duty, nothing taken up meanwhile) */
  ok: boolean
  /** their walk's pace (×: worn out, slower) */
  pace: number
}
const to = (n: Nudge, phase: NudgePhase, now: number) => { n.phase = phase; n.at = now }
/** one frame of `n` at `now` (s), `dt` since the last (changed in place, and returned) */
export function nudgeStep(n: Nudge, now: number, dt: number, i: NudgeIn): Nudge {
  // (taken off it (gone, or something of theirs to do): on their way or there, back from where they are; else let be)
  if (!i.ok && n.phase !== 'back' && n.phase !== 'done') to(n, n.how === 'walk' && n.phase !== 'look' ? 'back' : 'done', now)
  const t = now - n.at
  switch (n.phase) {
    case 'look':
      // (woken meanwhile by something else, or the orders want them: they look away and get on)
      if (!i.asleep || (i.pressed && n.how !== 'call')) { to(n, 'done', now); break }
      if (t < LOOK_S) break
      if (n.how === 'call') { n.woke = true; to(n, 'after', now) } else to(n, n.how === 'walk' ? 'go' : 'shake', now)
      break
    case 'go':
      // (on their way, and they're awake now, or the orders want them: back from where they are)
      if (!i.asleep || i.pressed) { to(n, 'back', now); break }
      n.gone = Math.min(n.len, n.gone + dt * VISIT_PACE * i.pace)
      if (n.gone >= n.len) to(n, 'shake', now)
      break
    case 'shake':
      // (awake of themselves just then: the hand off again)
      if (!i.asleep && !n.woke) { to(n, 'after', now); break }
      if (t >= SHAKE_S) { n.woke = true; to(n, 'after', now) }
      break
    case 'after':
      if (t >= AFTER_S) to(n, n.how === 'walk' ? 'back' : 'done', now)
      break
    case 'back':
      n.gone = Math.max(0, n.gone - dt * BACK_PACE * Math.max(0.5, i.pace))
      if (n.gone <= 0) to(n, 'done', now)
      break
    case 'done':
      break
  }
  return n
}

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
/**
 * The hand on their shoulder, `t` s into the shake: how far it's out on it (0 at their side .. 1 on it) and how far it's pushed to and fro
 * (-1 .. 1): out to it, SHAKES shakes, a moment resting on it, then back
 */
export function shakeAt(t: number): { on: number; push: number } {
  const IN = 0.28, OFF = SHAKE_S - 0.2, S0 = IN, S1 = OFF - 0.12
  const on = t <= 0 ? 0 : t < IN ? smooth(t / IN) : t < OFF ? 1 : t < SHAKE_S ? 1 - smooth((t - OFF) / (SHAKE_S - OFF)) : 0
  const u = (t - S0) / (S1 - S0)
  const push = u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI * 2 * SHAKES) * Math.sqrt(Math.sin(u * Math.PI))
  return { on, push }
}

/** (radians forward) their bob of the head in sorry, `t` s into their sheepish moment after a colleague's or the owner's hand or call woke
 * them (game/staff/doze's, once their start's over): down and up, and a smaller one after it */
export const SORRY_BOW = 0.32
export function sorryBow(t: number): number {
  const s = t - 0.1
  if (s <= 0 || s >= 1.5) return 0
  return SORRY_BOW * (s < 0.65 ? Math.sin((s / 0.65) * Math.PI) : 0.45 * Math.sin(((s - 0.65) / 0.85) * Math.PI))
}

/** (radians forward) the one who woke them nodding back, `t` s after they woke: as their sorry's done, before they go */
export const nodBack = (t: number) => (t > 1.75 && t < 2.25 ? 0.16 * Math.sin(((t - 1.75) / 0.5) * Math.PI) : 0)

/** (item 1613) the visits' clock (s, the game's: shops/grill/staff/dozeVisit moves it on each frame), what a Nudge's `at` is on */
export const NUDGE_CLOCK = keep(import.meta.hot, 'NUDGE_CLOCK_1613', { t: 0 })
/** (item 1613) the visits going on, by the one asleep (one each) */
export const NUDGES = keep(import.meta.hot, 'NUDGES_1613', new Map<string, Nudge>())
/** the visit `id` is making, if any */
export function nudgeBy(id: string): Nudge | undefined {
  if (!NUDGES.size) return undefined
  for (const n of NUDGES.values()) if (n.by === id) return n
  return undefined
}
/** their work's pace (×) while they're over waking someone, and on their way back: what's theirs waits (a call stops nothing) */
export function nudgePace(id: string): number {
  const n = nudgeBy(id)
  return n && n.how !== 'call' && n.phase !== 'done' ? 0 : 1
}

/**
 * (item 1613) each of the staff as their figure's drawn (scene/people/StaffFigure, the one shown of them, each frame), for who sees whom:
 * where they stand (the world's), how tall (the world's), when last seen (ms, performance.now()), awake, free at their post (stood or sat
 * still, nothing in hand, no job of their hands), at a job of theirs (walking to it or not: carrying, their hands at something), stood (not
 * sat), how long they've been asleep (s, the game's; -1 awake) and how many naps they've had and their seed (for noticeAfter); (item 1800)
 * which way whoever walks them has them face (the world's, atan2(x, z): before they turn to look at anything); (item 1959) `stays`: not going anywhere, whatever their hands are at (the
 * second at the board can answer one who's talking to them)
 */
export type Seen = { x: number; y: number; z: number; tall: number; seen: number; awake: boolean; free: boolean; busy: boolean; stays: boolean; passing: boolean; standing: boolean; napFor: number; seed: number; naps: number; facing: number }
export const DOZE_SEEN = keep(import.meta.hot, 'DOZE_SEEN_1613', new Map<string, Seen>())
