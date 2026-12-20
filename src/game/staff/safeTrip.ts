import { CLIMB_S, WALK_MPS } from './dormLife'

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
