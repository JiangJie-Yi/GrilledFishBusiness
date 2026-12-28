import { CALM_FROM } from './calm'
import { GRIPE_COST, WAIT_GRIPE_AT, WAIT_OK, blessWorth, smokeCost, waitFelt, type Gripe } from './reputation'
import { EAT_MINUTES, NEXT_WAIT } from './stay'

/**
 * The face over a customer's head (item 1560, the owner's, 2026-12-13: 「客人不開心時，也會有生氣的臉，如果有點不開心臉是平的。」). It only
 * ever smiled: it was the average of how good what they'd eaten was, and the kitchen's food is good (80 for a dish), so nothing else that
 * put them out showed. Now it's how their visit is going, as they'd score it if they got up just now (game/guests/reputation's satisfaction:
 * the food, the wait for their first dish, each thing that's put them out once), in the owner's three faces: pleased, a smile (loved it, the
 * grin and its burst of hearts and stars, item 209); a bit put out, a flat face; put out, a cross one. So the face says what they'll write.
 *
 * Waiting shows as it happens, as their own face and the mark by their head show it (item 347, scene/people/FolkFigure): for their first
 * dish, flat from a third of their patience gone (when the owner can see to them, game/guests/calm's CALM_FROM) and cross from seven tenths
 * (their own face turns then); sat with nothing before them waiting for the next (game/guests/stay's NEXT_WAIT), the same. Before they've
 * eaten there's nothing to smile about yet: no face, unless something's put them out (the wait, the lights off, a rat).
 *
 * Item 1901 (the owner's, of a customer in tears under a red, angry one: 「表情icon應有個哭臉來對應，然後情緒掌握應該拿捏好，除非很嚴重才有大怒或是大哭」): it's one
 * face, over their head and on it (scene/people/people's moodOf takes theirs from it), and by degrees. The wait makes them cross: a frown from seven
 * tenths, in a rage only with their patience all but gone, or walking out. What they've been given lets them down: their eyes brim (under three
 * stars), and it's only a wretched visit (under two) they weep over. Before they've eaten, what's put them out makes them cross.
 */
export type Face = 'love' | 'smile' | 'flat' | 'sad' | 'cry' | 'cross' | 'rage'

/** satisfaction (0..100) at or over which: they loved it (item 209's), they're pleased (3.6 stars and up, game/guests/reputation's
 * starsOf); under FLAT_AT, let down (they'd give it under three stars: a stomach upset is enough on its own, a rat or the lights off a flat face
 * on good food); under CRY_AT, in tears (under two) */
export const LOVE_AT = 80
export const SMILE_AT = 65
export const FLAT_AT = 50
export const CRY_AT = 25
/** waiting (for their first dish, or with nothing before them for the next): the share of their patience gone at which they look a bit put
 * out, and cross; and, their first dish not come yet, beside themselves */
export const FLAT_FUME = CALM_FROM
export const CROSS_FUME = 0.7
export const RAGE_FUME = 0.9
/** before they've eaten, what they look forward to: a good meal. Something that puts them out before it takes them down from there (the
 * lights off, 18: a flat face; a rat, 30: a cross one) */
export const HOPE = 70

/** how one customer's visit stands just now (Roasting's own, every turn of its customers' clock) */
export type FaceIn = {
  /** walked out, fed up */
  walkedOut: boolean
  /** the average of how good what they've eaten was; null, nothing yet */
  taste: number | null
  /** (the shop's clock) how long they waited for their first dish: till now while they still wait */
  waited: number
  /** of their patience waiting for their first dish, the share gone (0..1; Roasting's FUMING) */
  fuming: number
  /** with nothing before them, of their wait for the next dish the share gone (0..1: nextWaitShare) */
  nextWait: number
  /** what's put them out so far (Roasting's GRIPES), and their stomach and the toilet, kept apart till they go (SICK, WC_GRUMBLE) */
  gripes?: ReadonlySet<Gripe>
  sick?: boolean
  toilet?: boolean
  /** (item 1655) how smoky the room's been while they've sat in it, on the average (0..1, game/world/air: reputation's smokeCost) */
  smoke?: number
  /** (item 2027) been in under Ebisu's blessing (as their visit's to be scored: reputation's `blessed`); and it's on now: glad to be here, their dish still to come */
  blessed?: boolean
  glad?: boolean
}

const KINDS = Object.keys(GRIPE_COST) as Gripe[]
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/** of the wait for their next dish (game/guests/stay: given up NEXT_WAIT after they'd have finished the last, EAT_MINUTES after they began
 * it at `lastAte`), the share gone by `now` (0..1) */
export const nextWaitShare = (lastAte: number, now: number) => clamp((now - lastAte - EAT_MINUTES) / NEXT_WAIT, 0, 1)

/** what's put them out, each once, as their visit's scored as they go (Roasting: their stomach, the toilet; a first dish waited for too
 * long, `waitGripe`) */
function gripesCost(m: FaceIn, waitGripe: boolean) {
  let c = 0
  for (const k of KINDS) {
    if (m.gripes?.has(k) || (k === 'sick' && m.sick) || (k === 'toilet' && m.toilet) || (k === 'wait' && waitGripe)) c += GRIPE_COST[k]
  }
  return c
}

/** how satisfied they are just now (0..100): eaten, as their visit would be scored if they went now (reputation's satisfaction); not yet,
 * what they hope for less what's put them out (their wait shows on its own: faceOf) */
export function satisfiedNow(m: FaceIn) {
  if (m.taste === null) return clamp(HOPE + blessWorth(m) - gripesCost(m, false) - smokeCost(m.smoke), 0, 100)
  const s = m.taste + blessWorth(m) - Math.min(20, Math.max(0, waitFelt(m) - WAIT_OK) / 6) - gripesCost(m, m.waited > WAIT_GRIPE_AT) - smokeCost(m.smoke)
  return clamp(s, 0, 100)
}

/** a satisfaction's face, once they've eaten */
export const faceAt = (s: number): Face => (s >= LOVE_AT ? 'love' : s >= SMILE_AT ? 'smile' : s >= FLAT_AT ? 'flat' : s >= CRY_AT ? 'sad' : 'cry')

/** the face over their head just now; null, none (sat down, nothing eaten yet, nothing the matter) */
export function faceOf(m: FaceIn): Face | null {
  if (m.walkedOut || m.fuming >= RAGE_FUME) return 'rage'
  let f = faceAt(satisfiedNow(m))
  if (m.taste === null && (f === 'sad' || f === 'cry')) f = 'cross'
  const fume = Math.max(m.fuming, m.nextWait)
  if (fume >= CROSS_FUME) f = 'cross'
  else if (fume >= FLAT_FUME && (f === 'love' || f === 'smile')) f = 'flat'
  if (m.taste === null && (f === 'love' || f === 'smile')) return m.glad ? 'smile' : null
  return f
}
