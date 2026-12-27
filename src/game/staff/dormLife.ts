// Those living upstairs (item 339, the owner's, 2026-11-18: 「2樓有點太隨便，員工上樓也得呈現」): what they're doing up there by the clock, and
// their way up the stair and down it, beat by beat. Pure rules; the room (shops/grill/DormRoom) draws them, the shop's walks (Roasting's
// crew) say when they set foot on the stair.

/** asleep from four in the morning (the shop shuts at half past four: in bed as soon as they're up) till eleven; the rest of the day at rest */
export const SLEEP_FROM = 4 * 60
export const SLEEP_TO = 11 * 60
export type DormDoing = 'sleep' | 'rest'
export function dormDoing(minute: number): DormDoing {
  const m = ((minute % 1440) + 1440) % 1440
  return m >= SLEEP_FROM && m < SLEEP_TO ? 'sleep' : 'rest'
}

/** the climb up the stair or down it (s); the walk between the stair's head and their place (the room's metres a second); sitting down onto
 * it or getting up off it (s) */
export const CLIMB_S = 1.6
export const WALK_MPS = 0.8
export const SETTLE_S = 0.5

/** coming up, `t` seconds after setting foot on the stair (`walk`: how far from the stair's head to their place): climbing (k 0..1 up it),
 * walking to their place, settling onto it, or there */
export function upBeat(t: number, walk: number): { phase: 'climb' | 'walk' | 'settle' | 'there'; k: number } {
  if (t < CLIMB_S) return { phase: 'climb', k: Math.max(0, t) / CLIMB_S }
  const w = Math.max(0.01, walk) / WALK_MPS
  if (t < CLIMB_S + w) return { phase: 'walk', k: (t - CLIMB_S) / w }
  if (t < CLIMB_S + w + SETTLE_S) return { phase: 'settle', k: (t - CLIMB_S - w) / SETTLE_S }
  return { phase: 'there', k: 1 }
}
/** going down, `t` seconds after setting off: up off their place, the walk to the stair's head, down it (k 0..1 down), then gone */
export function downBeat(t: number, walk: number): { phase: 'rise' | 'walk' | 'climb' | 'gone'; k: number } {
  if (t < SETTLE_S) return { phase: 'rise', k: Math.max(0, t) / SETTLE_S }
  const w = Math.max(0.01, walk) / WALK_MPS
  if (t < SETTLE_S + w) return { phase: 'walk', k: (t - SETTLE_S) / w }
  if (t < SETTLE_S + w + CLIMB_S) return { phase: 'climb', k: (t - SETTLE_S - w) / CLIMB_S }
  return { phase: 'gone', k: 1 }
}
/** how long going down takes, walk and all */
export const downLength = (walk: number) => SETTLE_S + Math.max(0.01, walk) / WALK_MPS + CLIMB_S

/** whether one living in is upstairs: up the stair since they last came down (`cameUp`: through the staff door at the day's end, the shop
 * not shut yet till the last of them is out); else the shop shut, unless they're still walking out to the staff door downstairs; open, only
 * while still on their way down (`downFor`: seconds since they set off, null if they never did, being at work since before) */
export function upstairs(open: boolean, walkingOut: boolean, downFor: number | null, downTotal: number, cameUp = false): boolean {
  if (cameUp) return true
  if (!open) return !walkingOut
  return downFor !== null && downFor < downTotal
}

// ---- (item 1960) Lights out up there: all of them at once. Each went to bed as they came out of their bath, the table folded away from before whoever was still
// sat at it; now they sit up together (a late bite, a word, the television) till the last of them's back from theirs, and put the light out.
/** how long after the last bath (the clock's minutes) */
export const SIT_UP = 10
/** the light's out by then (the clock's minute of the day), whoever's still to come */
export const LAST_LIGHT = 6 * 60 + 30
/** one living in, of a night: up there now (at work or on their way: not yet), their turn in the bath tonight */
export type SitsUp = { here: boolean; bath: { from: number; to: number } | null }
/** when the light goes out tonight (the clock's minutes from day 0), null while somebody's yet to come up (`minute` the clock's minute of the day, `now` its minutes from day 0; `sit` how
 * long they sit up after the last bath: none the night one of them's not to be alone) */
export function lightOutAt(minute: number, now: number, all: readonly SitsUp[], sit = SIT_UP): number | null {
  const m = ((minute % 1440) + 1440) % 1440, from = now - m
  let at = from + SLEEP_FROM
  if (m < LAST_LIGHT) for (const a of all) {
    if (!a.here) return null
    if (a.bath && now > a.bath.from - 12 * 60) at = Math.max(at, a.bath.to + sit)
  }
  return Math.min(at, from + LAST_LIGHT)
}
/** whether they've gone to bed */
export function lightsOut(minute: number, now: number, all: readonly SitsUp[], sit = SIT_UP): boolean {
  if (dormDoing(minute) !== 'sleep') return false
  const at = lightOutAt(minute, now, all, sit)
  return at !== null && now >= at
}
/** each up in their own time of a morning: this many of the clock's minutes after SLEEP_TO (0..WAKE_SPREAD) */
export const WAKE_SPREAD = 4
/** up (or down) the stair a step at a time: each step's lift quick, then a moment on it (k 0..1 over six steps) */
export const stepped = (k: number) => { const s = Math.max(0, Math.min(1, k)) * 6, f = s - Math.floor(s), e = Math.min(1, f / 0.55); return (Math.floor(s) + e * e * (3 - 2 * e)) / 6 }
