// What the floor's staff do with the whole of them as something's put before someone, or taken up from where they sat, or a bill's rung up (item 1829,
// the owner's 「優化現有的角色動作。目前的動作太過拘束、死板」): over whatever their hands are at (those stay the shop's), a breath in as it comes over, down
// with it onto the bar, their eyes up at whoever it's for and a small bow as they step back; a place's plates taken up with their back in it; down over the
// keys and up at whoever's paying. What each looks like is crewMotions' (`serve`, `clear`, `till`). Pure numbers, one of these a server.
import { RUNG_K } from '@/game/money/invoice'
import { CHANGE_SLIP_STEPS, CHANGE_STEPS, trayBeats } from '@/game/money/till'
import { SET, TAKEN, timedTo, type Said } from './crewActs'
import { BUNCH } from './skewerBunch'

/** setting something down, by what they're at (GuestBar3D's phases): how long it takes them (s), it's down at the end of it; and those before a customer,
 * who has a bow for it (the takeaway stand has nobody by it) */
export const SETS_DOWN: Readonly<Record<string, number>> = { set: 0.4, bowlSet: 0.6, sakeSet: 0.45, standPut: 0.45 }
const FOR_ONE: ReadonlySet<string> = new Set(['set', 'bowlSet', 'sakeSet'])
/** where in `serve` it's down, how long the rest of it takes, as they step back (s), and how long their eyes stay up at whoever it's for */
export const DOWN_AT = 0.5, BOWS_S = 0.7, LOOKS_S = 0.55
/** clearing a place: from reaching for the plates till they're on the tray (s; barWipe's first three beats), when they have hold of them, and where in `clear` that is */
export const CLEARS_S = 0.9, CLEARS_AT = 0.3, HELD_AT = 0.36
/** a bill rung up (`u`, the payment's own time): from as they step up till what it comes to is said and the hands are in from the keys */
export const RINGS_TO = RUNG_K + 0.05

export type FloorTold = { phase: string; bow: number; looks: boolean; said: Said }
/** (the hands none of it: free 0) */
export const newFloorTold = (): FloorTold => ({ phase: '', bow: -1, looks: false, said: { id: 'serve', t: 0, free: 0, freeL: 0 } })

/** a frame of it, `dt` s of theirs on: `phase` what they're at, `t` how long (s). What to play, or null: nothing of its own; `looks`, their eyes up at whoever it's for */
export function floorSays(f: FloorTold, phase: string, t: number, dt: number): Said | null {
  const s = f.said
  if (phase !== f.phase) {
    // (down before them just now: the bow as they step back, but not with another to go out at once, on along the bar with the tray)
    f.bow = FOR_ONE.has(f.phase) && phase === 'back' ? 0 : -1
    f.phase = phase
  } else if (f.bow >= 0) f.bow += dt
  f.looks = f.bow >= 0 && f.bow < LOOKS_S
  const down = SETS_DOWN[phase]
  if (down !== undefined) { s.id = 'serve'; s.t = DOWN_AT * Math.min(1, Math.max(0, t / down)); return s }
  if (f.bow >= 0 && f.bow < BOWS_S) { s.id = 'serve'; s.t = DOWN_AT + (1 - DOWN_AT) * (f.bow / BOWS_S); return s }
  if (phase === 'clearTake' && t < CLEARS_S) { s.id = 'clear'; s.t = timedTo(HELD_AT, t, CLEARS_AT, CLEARS_S); return s }
  // (the used skewers out of their bucket, washed, down into the clean ones')
  if (phase === 'skTake') { s.id = 'take'; s.t = timedTo(TAKEN, t, BUNCH.grip, 0.6); return s }
  if (phase === 'skPut') { s.id = 'plate'; s.t = timedTo(SET, t, BUNCH.down, 0.5); return s }
  return null
}

const RINGS: Said = { id: 'till', t: 0, free: 0, freeL: 0 }
/** ringing a bill up at the counter, `u` on in the payment (null: past it, or not begun) */
export function ringsUp(u: number): Said | null {
  if (!(u >= 0) || u >= RINGS_TO) return null
  RINGS.t = u / RINGS_TO
  return RINGS
}
const GIVES: Said = { id: 'change', t: 0, free: 0, freeL: 0 }
/** (item 2026) and their change, `u` on in a payment in cash (`slip`: with the invoice printed on paper, torn off and handed over with it): out of the drawer, over to the tray and laid on it
 * (till's `change` beat: there at 0.72 of it, or 0.83 with the slip; `change` has them there at 0.72), up at whoever's paying */
export function givesChange(u: number, slip: boolean): Said | null {
  for (const [beat, from, to] of trayBeats(slip)) if (beat === 'change') {
    if (!(u >= from) || u >= to) return null
    const k = (u - from) / (to - from)
    GIVES.t = slip ? timedTo(LAID, k, CHANGE_SLIP_STEPS.laid, 1) : timedTo(LAID, k, CHANGE_STEPS.laid, 1)
    return GIVES
  }
  return null
}
/** where in `change` it's laid in the tray */
export const LAID = 0.72
