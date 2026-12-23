// The small things someone at their post does with nothing to do for a moment (item 1829, the owner's 「目前的動作太過拘束、死板」): wipes their brow, rolls
// their neck, clacks the tongs or has them over into the other hand a moment, bends to look at the coals, gives whoever's beside them a nod. One every ten seconds or so of standing by, none with
// the place busy, never the same one twice running, let go of at once when there's work. What each looks like is crewMotions'. Pure.

/** each one's motion in the table (crewMotions) */
export type BreakId = 'sweat' | 'neck' | 'clack' | 'swap' | 'peer' | 'nodTo' | 'reachUp'
/** one figure's: the one they're at (null: none), how long at it, how long till the next (s, of standing by), and the last */
export type Rest = { id: BreakId | null; t: number; wait: number; last: BreakId | null }
export const newRest = (wait = 5): Rest => ({ id: null, t: 0, wait, last: null })

/** (s) of standing by between two of them, at the least and the most; and after work's broken into one, before another's thought of */
export const BREAK_GAP: readonly [number, number] = [7, 18], BROKEN_GAP = 3
/** too busy for any, this busy (0..1) */
export const NO_BREAKS = 0.7

/**
 * A frame of it: `free` with nothing to do just now, `busy` how busy the place is (0..1), `can` the ones that can be done where they are, `long`
 * how long each takes (s). Which one they're at, or null
 */
export function restStep(r: Rest, dt: number, free: boolean, busy: number, can: readonly BreakId[], long: (id: BreakId) => number, rnd: () => number = Math.random): BreakId | null {
  if (!free) {
    if (r.id) { r.id = null; r.wait = Math.max(r.wait, BROKEN_GAP) }
    return null
  }
  if (r.id) {
    r.t += dt
    if (r.t < long(r.id)) return r.id
    r.last = r.id
    r.id = null
    r.wait = BREAK_GAP[0] + rnd() * (BREAK_GAP[1] - BREAK_GAP[0])
    return null
  }
  r.wait -= dt
  if (r.wait > 0 || busy >= NO_BREAKS || !can.length) return null
  const from = can.length > 1 ? can.length - (can.includes(r.last!) ? 1 : 0) : 1
  let n = Math.min(from - 1, Math.floor(rnd() * from))
  for (const id of can) {
    if (id === r.last && can.length > 1) continue
    if (n-- > 0) continue
    r.id = id
    r.t = 0
    return id
  }
  return null
}
