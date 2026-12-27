// (item 1947, the owner's 「被咬的感覺可以更真實、自然」) The hand's way through a mouthful, by the meal's own clock (game/guests/meal): from where it rests over the
// plate out to the very piece it's after, the tips open, down onto it and shut; up with it to the mouth, the mouth open for it just before it's there; a bite,
// pulled away; a whole piece down a little while the first half's chewed and up again for the rest; back down, with the half that's left of a big one still in
// the tips. It ran on a clock of its own: the hand up at the mouth as what was on the plate got smaller by itself.
//
// Pure: scene/people/FolkFigure puts the hand, the tips and the head where this says; tests/bdd/eat-beat.
import { LAST_K, PICK_K, TEETH_K, secondBite, type Meal } from './meal'

export type EatBeat = {
  /** from where the hand rests (0) to the food (1), and from there up to the mouth (1): the hand's `down` of the way out, then `up` of the way to the mouth */
  down: number
  up: number
  /** pressed down onto it as the tips close (0..1); how far open the tips are, past the width of what's in them (0..1) */
  dip: number
  open: number
  /** the mouth open for it; how far down at the food they look (0 level .. 1) */
  gape: boolean
  look: number
}
export const newEatBeat = (): EatBeat => ({ down: 0, up: 0, dip: 0, open: 0, gape: false, look: 0 })

/** how high the half that's left of a piece is held between two mouthfuls of it (of the way up to the mouth); one eaten out of the hand, a rice ball, higher */
export const HALF_UP = 0.26, HAND_UP = 0.5
/** how far down it comes from the mouth between the two bites of a whole piece */
const CHEW_UP = 0.74
/** the mouth opens this long before the teeth meet (of a mouthful) */
const GAPE = 0.09

const ss = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }

/** where the hand, the tips, the mouth and the eyes are at this moment of `m` (written into `o`) */
export function eatBeat(m: Pick<Meal, 'of' | 'k' | 'held' | 'inHand' | 'piece' | 'done' | 'chunks' | 'cuts' | 'dish' | 'ids'>, o: EatBeat): EatBeat {
  const kept = m.inHand && m.piece !== '' ? HAND_UP : HALF_UP
  o.down = o.dip = o.open = 0; o.gape = false
  if (m.of === null) { o.up = m.held ? kept : 0; o.look = m.held ? 0.35 : 0.5; return o }
  const k = m.k, mine = m.of === 'grill', two = secondBite(m)
  // (what's left in the tips once this mouthful's over: the other half of a big piece, the rest of a rice ball)
  const left = mine && !two && restHeld(m)
  if (k < TEETH_K) {
    if (mine && m.held) o.up = kept + (1 - kept) * ss(k, 0.22, 0.45)
    else {
      o.down = ss(k, 0, 0.17)
      o.up = ss(k, PICK_K + 0.02, 0.46)
      o.dip = k > 0.15 && k < 0.31 ? Math.sin(((k - 0.15) / 0.16) * Math.PI) : 0
      o.open = ss(k, 0.02, 0.15) * (1 - ss(k, 0.19, PICK_K))
    }
  } else if (two) o.up = k < LAST_K ? 1 - (1 - CHEW_UP) * ss(k, TEETH_K + 0.02, 0.61) * (1 - ss(k, 0.63, LAST_K - 0.02)) : 1 - ss(k, LAST_K + 0.03, 0.96)
  else o.up = left ? 1 - (1 - kept) * ss(k, TEETH_K + 0.03, 0.8) : 1 - ss(k, TEETH_K + 0.04, 0.84)
  o.gape = (k > TEETH_K - GAPE && k < TEETH_K) || (two && k > LAST_K - GAPE * 0.7 && k < LAST_K)
  // (down at the food as it's picked up, coming up with it; level while they chew, and down for the next)
  o.look = k < TEETH_K ? (mine && m.held ? 0.35 - 0.2 * ss(k, 0.25, 0.45) : 0.5 + 0.5 * ss(k, 0, 0.12) - 0.85 * ss(k, PICK_K, 0.46)) : 0.15 + (left ? 0.2 : 0.35) * ss(k, 0.78, 1)
  return o
}
/** whether what they're at stays in the tips (or the hand) after this mouthful */
function restHeld(m: Pick<Meal, 'inHand' | 'piece' | 'done' | 'chunks' | 'cuts'>) {
  if (m.piece === '') return false
  if (m.inHand) return m.done + 1 < m.cuts
  return (m.chunks === 2 && m.done % 2 === 0) || (m.chunks === 3 && m.done === 0)
}
