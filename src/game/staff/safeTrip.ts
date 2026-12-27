import { CLIMB_S, SETTLE_S, SLEEP_FROM, WALK_MPS, dormDoing } from './dormLife'
import { OPEN_AT } from '@/game/world/hours'

/**
 * (item 1639, the owner's 「下班後老闆會把錢都收走不會留，這邊要做改動，都會把錢拿到2樓保險箱」) The owner's trip up to the safe with the night's
 * money, `t` seconds after setting foot on the stair (staff/Boss walks him to it behind the staff's door; rooms/DormRoom draws him up there):
 * up the stair, across to the safe (`walk`, the room's units), turned to it; down on his haunches before it, a little past and back (the
 * weight settling); the dial spun to its number, right, left, right, and the door pulled open; the bag put in (let go into it at SAFE_DROP);
 * the door pushed to, the dial spun off its number, a pat on the door; up, turned round, back across and down the stair.
 */
export const SAFE_BEAT = { turn: 0.35, crouch: 0.55, unlock: 1.1, open: 0.6, put: 1.0, shut: 0.45, lock: 0.75, rise: 0.5 } as const
export type SafePhase = 'climb' | 'walk' | 'turn' | 'crouch' | 'unlock' | 'open' | 'put' | 'shut' | 'lock' | 'rise' | 'back' | 'down' | 'done'
export type SafeNow = { phase: SafePhase; k: number }
const ORDER: readonly SafePhase[] = ['climb', 'walk', 'turn', 'crouch', 'unlock', 'open', 'put', 'shut', 'lock', 'rise', 'back', 'down']
const lenOf = (p: SafePhase, walk: number) => p === 'climb' || p === 'down' ? CLIMB_S : p === 'walk' || p === 'back' ? Math.max(0.01, walk) / WALK_MPS
  : p === 'done' ? 0 : SAFE_BEAT[p]

/** where in his trip he is `t` seconds in */
export function safeBeat(t: number, walk: number, out: SafeNow = { phase: 'climb', k: 0 }): SafeNow {
  let s = Math.max(0, t)
  for (const p of ORDER) {
    const l = lenOf(p, walk)
    if (s < l) { out.phase = p; out.k = s / l; return out }
    s -= l
  }
  out.phase = 'done'; out.k = 1
  return out
}
/** how long the whole of it takes (s) */
export const safeTripS = (walk: number) => ORDER.reduce((a, p) => a + lenOf(p, walk), 0)
/** how far into putting the bag in he lets go of it, inside the safe */
export const SAFE_DROP = 0.55
/** when the money's in the safe (s into his trip): the books' location moves then (game/money/safeBox's intoSafe) */
export function safeDropS(walk: number): number {
  let s = 0
  for (const p of ORDER) {
    if (p === 'put') return s + SAFE_BEAT.put * SAFE_DROP
    s += lenOf(p, walk)
  }
  return s
}

const clamp01 = (k: number) => Math.min(1, Math.max(0, k))
const easeIO = (k: number) => { const x = clamp01(k); return x * x * (3 - 2 * x) }
/** eased out past the end and back (by `over` of it): a door's swing caught at its stop, a weight settling */
const overshoot = (k: number, over: number) => { const x = clamp01(k); return x < 0.7 ? easeIO(x / 0.7) * (1 + over) : 1 + over * (1 - easeIO((x - 0.7) / 0.3)) }

/** how far down on his haunches he is (0 stood, 1 down): down a little past and back up to it, held there, up again */
export function crouchOf(b: SafeNow): number {
  switch (b.phase) {
    case 'crouch': return overshoot(b.k, 0.08)
    case 'unlock': case 'open': case 'put': case 'shut': case 'lock': return 1
    case 'rise': return 1 - easeIO(b.k)
    default: return 0
  }
}
/** how far open its door is (0 shut, 1 as far as it opens): pulled open (a hold on its handle first), caught at its stop; pushed to, a
 * little bounce off its frame as it shuts */
export function doorOf(b: SafeNow): number {
  switch (b.phase) {
    case 'open': return b.k < 0.2 ? 0 : overshoot((b.k - 0.2) / 0.8, 0.06)
    case 'put': return 1
    case 'shut': return b.k < 0.8 ? 1 - easeIO(b.k / 0.8) : 0.03 * Math.sin((b.k - 0.8) / 0.2 * Math.PI)
    default: return 0
  }
}
/** (item 2013) the lever's turn, 0 hanging as it's locked, 1 turned over: thrown before the door's drawn, back as it's shut to */
export function leverOf(b: SafeNow): number {
  switch (b.phase) {
    case 'open': return easeIO(b.k / 0.2)
    case 'put': return 1
    case 'shut': return b.k < 0.8 ? 1 : 1 - easeIO((b.k - 0.8) / 0.2)
    default: return 0
  }
}
/** (item 2013, the owner's 「保險箱要做的跟藏寶箱一樣」) opened by a click to look into: `t` s since (counted back down as it's shut again), its dial turned
 * to its number (turns), its lever thrown (0 to 1), its door swung out (0 to 1, a little past and back); what's in it is shown once it's `LOOK_S` */
export const LOOK_S = 1.25
export function lookAt(t: number): { dial: number; lever: number; door: number } {
  const k = Math.min(1, Math.max(0, t / LOOK_S))
  return {
    dial: k < 0.24 ? easeIO(k / 0.24) : 1 - 0.55 * easeIO((k - 0.24) / 0.18),
    lever: easeIO((k - 0.42) / 0.14),
    door: k < 0.56 ? 0 : overshoot((k - 0.56) / 0.44, 0.05),
  }
}
/** the dial's turn (turns, + to the right): to its number right a turn and a quarter, back left three quarters, right again to a stop (each
 * slowing onto its number); spun off it once round as it's locked */
export function dialOf(b: SafeNow): number {
  if (b.phase === 'unlock') {
    const k = b.k
    if (k < 0.45) return 1.25 * easeIO(k / 0.45)
    if (k < 0.8) return 1.25 - 0.75 * easeIO((k - 0.45) / 0.35)
    return 0.5 + 0.2 * easeIO((k - 0.8) / 0.2)
  }
  if (b.phase === 'open' || b.phase === 'put' || b.phase === 'shut') return 0.7
  if (b.phase === 'lock') return b.k < 0.7 ? 0.7 - 1.7 * easeIO(b.k / 0.7) : -1
  return 0
}
/** how far his hands are out to it (0 at his sides, 1 at its door): to the dial and the handle, in with the bag, to the door's face */
export function reachOf(b: SafeNow): number {
  switch (b.phase) {
    case 'crouch': return 0.35 * easeIO(b.k)
    case 'unlock': return 0.35 + 0.65 * easeIO(b.k / 0.2)
    case 'open': return 1 - 0.25 * easeIO(b.k)
    // (in past its door's face (1.35) as far as letting go, and back out)
    case 'put': return b.k < SAFE_DROP ? 0.75 + 0.6 * easeIO(b.k / SAFE_DROP) : 1.35 - 0.35 * easeIO((b.k - SAFE_DROP) / (1 - SAFE_DROP))
    case 'shut': return 1
    case 'lock': return b.k < 0.85 ? 1 : 1 - 0.65 * easeIO((b.k - 0.85) / 0.15)
    case 'rise': return 0.35 * (1 - easeIO(b.k))
    default: return 0
  }
}

// ---- (item 1741, the owner's 「老闆在員工面前開保險箱?」) Not in front of those living in: the safe's in their room upstairs, and he opens it
// only with none of them awake up there to see (asleep in their futon, back to it, or not up there), or coming in to it (on the stair, walking
// out to it from the shop, in the bath, back from it). Till then the bag stays on him and he's at his round as ever; once it's clear, up he
// goes. One coming in while he's at it before the money's in: the door pushed to again, the bag still in his hand, down again till later;
// the money in already, on as ever. Late in the morning (SAFE_LATEST) up he goes whoever's there, so it's in the safe before the shop opens.

/** what one living in could see of him at it: not up there (or behind the bathroom's door: in its turn, counted as awake, below), asleep,
 * or awake (sat up, coming up the stair or across the room, in their bath and back from it, getting into bed) */
export type Watch = 'away' | 'asleep' | 'awake'
/** one living in as the clock and the shop have them: up there (`here`), or on their way up from the shop (`coming`, walking out to the
 * staff's door); `minute` the clock's minute of the day, `now` the clock's minutes from day 0; their bath tonight (game/dormBath's turn); how
 * long since they set foot on the stair coming up (s; null: up since before); `walk` the room's metres from the stair's head to their place */
export type LodgerNow = { here: boolean; coming?: boolean; minute: number; now: number; bath: { from: number; to: number } | null; upFor: number | null; walk?: number
  /** (item 1960) when the light up there went out, all of them to bed at once (game/staff/dormLife's lightOutAt): null, not yet known; unset, each to bed on their own */
  light?: number | null }
/** lain down so long (the clock's minutes) before they're asleep, their eyes shut */
export const SAFE_SETTLE_M = 3
/** (item 1960) from the light going out to the last of them lying down: what they had put by, their futons laid (the clock's minutes) */
export const SAFE_ABED_M = 14
/** up the stair, across to their place and settled onto it, and a little more (s: game/dormLife's beats) */
const upLength = (walk: number) => CLIMB_S + Math.max(0.01, walk) / WALK_MPS + SETTLE_S + 2
export function lodgerWatch(l: LodgerNow): Watch {
  if (l.coming) return 'awake'
  if (!l.here) return 'away'
  const walk = l.walk ?? 2.4
  if (l.upFor !== null && l.upFor < upLength(walk)) return 'awake'
  const m = ((l.minute % 1440) + 1440) % 1440
  if (dormDoing(m) !== 'sleep') return 'awake'
  // (to bed as the clock came to SLEEP_FROM, or once back from their bath, then a moment to fall asleep)
  let lay = l.now - (m - SLEEP_FROM)
  if (l.bath && l.bath.to + walk / WALK_MPS + SETTLE_S > lay) lay = l.bath.to + walk / WALK_MPS + SETTLE_S
  // (item 1960: not before the light's out, and they've all got to bed by it)
  if (l.light === null) return 'awake'
  if (l.light !== undefined) lay = Math.max(lay, l.light + SAFE_ABED_M)
  return l.now < lay + SAFE_SETTLE_M ? 'awake' : 'asleep'
}
/** none of them awake up there, or coming */
export function safeClear(ws: Iterable<Watch>): boolean {
  for (const w of ws) if (w === 'awake') return false
  return true
}
/** past this in the morning (the clock's minute of the day), and before the shop opens, he goes up whoever's there (an hour before those
 * living in are up: game/dormLife's SLEEP_TO; they're asleep from four, and every bath's long over by then) */
export const SAFE_LATEST = 10 * 60
export const safeLate = (minute: number) => { const m = ((minute % 1440) + 1440) % 1440; return m >= SAFE_LATEST && m < OPEN_AT }
/** whether he takes the bag up now: nobody to see him at it, or it's that late */
export const safeGo = (ws: Iterable<Watch>, minute: number) => safeLate(minute) || safeClear(ws)
/** (item 1836) home from the till, what he does with the night's money in his bag (`bag`; none, nothing): someone awake up there to see him at the
 * safe (`go` false: safeGo), it's kept on him till later; the hood over his fire still his to switch off (`hood`), that first; else up with it */
export const safeNext = (bag: boolean, go: boolean, hood: boolean): 'up' | 'hood' | 'later' | 'none' => (!bag ? 'none' : !go ? 'later' : hood ? 'hood' : 'up')

/** when a beat begins, seconds into his trip */
export function safeStartS(p: SafePhase, walk: number): number {
  let s = 0
  for (const q of ORDER) { if (q === p) return s; s += lenOf(q, walk) }
  return s
}
/** going back over what he'd done, this much quicker (the door pushed to, the dial spun off, up off his haunches) */
export const SAFE_REWIND = 1.4
/**
 * One's come in on him `t` seconds into his trip: where he goes on from (`t`), and whether back over what he's done first (`rewind`: the
 * door, the dial, his crouch, the bag back out, played backward till he's stood before it as he came, then off back as from it). On the
 * stair, down it again from where he is; crossing to it, back the way he came from where he is; turning to it, off back. Null: the money's in
 * already (or he's on his way back): on as ever.
 */
export function safeTurnBack(t: number, walk: number): { t: number; rewind: boolean } | null {
  if (t >= safeDropS(walk)) return null
  const b = safeBeat(t, walk)
  if (b.phase === 'climb') return { t: safeStartS('down', walk) + (1 - b.k) * CLIMB_S, rewind: false }
  if (b.phase === 'walk') return { t: safeStartS('back', walk) + (1 - b.k) * lenOf('back', walk), rewind: false }
  if (b.phase === 'turn') return { t: safeStartS('back', walk), rewind: false }
  return { t, rewind: true }
}
/** a step of going back over it (`dt` s): back to his crouch's start, then on from the start of his way back */
export function safeRewind(t: number, dt: number, walk: number): number {
  const to = safeStartS('crouch', walk), n = t - dt * SAFE_REWIND
  return n > to ? n : safeStartS('back', walk)
}
