/**
 * (item 1960, the owner's 「但也可能有處不來，爭執的問題，就有可能中途搬離，這跟EQ也有關係」) Two of those living upstairs who don't get on: words over the dishes, the light, the snoring; let be, it's
 * worse each time, a box half packed by one of their futons, and in the end they're out of the room (or, not much caring for the owner either, out of the shop). Pure rules, a day at a time; how
 * likely they are to have words is game/staff/nature's clashOdds (how their natures get on, the shorter EQ of the two, how cool they are already).
 *
 * - **Words** make them so much sorer (ROW_UP), and a quiet day takes a little off (CALM_DAY). Someone in the room with the EQ for it (PEACEMAKER) may talk them round there and then; two with
 *   some EQ themselves may say sorry the day after.
 * - **The owner can sit them down** (once a day, `talkedTo`): the fonder they are of him and the longer their EQ, the likelier it goes well.
 * - **Let be**: past OMEN_AT one of them's looking at rooms; past GO_AT, two days on at the least, they go.
 */
import { SHOWS_AT, roll, type RowOver, type Tie, type Ties } from './romance'

export const ROWS: readonly RowOver[] = ['dishes', 'light', 'snore', 'bath', 'tv', 'snack']
/** what's kept of it in their tie */
export type Sore = Pick<Tie, 'q' | 'row' | 'over' | 'omen' | 'talked' | 'made'>
/** the words had: so much sorer; a day without, so much less; so sore, one of them looks for somewhere else; and goes */
export const ROW_UP = 1, CALM_DAY = 0.12, OMEN_AT = 2.4, GO_AT = 3.6
/** what words do to their bond; and made up again */
export const ROW_BOND = -6, PEACE_BOND = 7
/** there's always the odd day two under one roof have words, short of EQ, though they get on well enough (`fit` 0) */
const ODD_DAY = 0.05
/** someone in the room with this much EQ or more may talk them round there and then: this often, and it's half as bad */
export const PEACEMAKER = 72, PEACE_ODDS = 0.5
/** how much sorer the owner's talking to them takes off, gone well or not */
export const TALK_WELL = 2, TALK_POOR = 0.5
export { SHOWS_AT }

/** two under one roof, for a day of it: `odds` clashOdds for them; `fit` how their natures get on; `eq` the shorter of the two; who else there could talk them round */
export type Under = { key: string; odds: number; fit: number; eq: number; peacemaker: string | null }
/** words, and how they went: `row`, `eased` (someone talked them round, `by`), `omen` (and one of them's had enough), `goes` (and is off), `madeup` (sorry said) */
export type SoreNews = { k: 'row' | 'eased' | 'omen' | 'goes' | 'madeup'; over: RowOver; by: string | null }
/** a day between them */
export function daySore(was: Sore, u: Under, day: number): { sore: Sore; bond: number; news: SoreNews | null } {
  const s = { ...was }
  if (s.made !== undefined && day - s.made >= 2) delete s.made
  const q = s.q ?? 0, odd = u.fit === 0 && u.eq < 55 ? (ODD_DAY * (55 - u.eq)) / 20 : 0, over = ROWS[Math.floor(roll(u.key, day, 103) * ROWS.length)]
  if (roll(u.key, day, 101) < u.odds + odd) {
    const eased = !!u.peacemaker && roll(u.key, day, 105) < PEACE_ODDS, now = q + ROW_UP * (eased ? 0.4 : 1), out: Sore = { ...s, q: tidy(now), row: day, over }
    if (now >= GO_AT && s.omen !== undefined && day - s.omen >= 2) return { sore: out, bond: ROW_BOND, news: { k: 'goes', over, by: null } }
    if (now >= OMEN_AT && s.omen === undefined) return { sore: { ...out, omen: day }, bond: ROW_BOND, news: { k: 'omen', over, by: null } }
    return { sore: out, bond: eased ? ROW_BOND / 3 : ROW_BOND, news: { k: eased ? 'eased' : 'row', over, by: eased ? u.peacemaker : null } }
  }
  if (!q) return { sore: s, bond: 0, news: null }
  // (a quiet day; with the EQ for it one of them says sorry)
  if (q >= 0.9 && s.row !== undefined && day - s.row <= 2 && roll(u.key, day, 107) < Math.max(0, (u.eq - 50) / 90)) return { sore: soothed({ ...s, q: tidy(q - 1), made: day }), bond: PEACE_BOND, news: { k: 'madeup', over: s.over ?? over, by: null } }
  return { sore: soothed({ ...s, q: tidy(q - CALM_DAY) }), bond: 0, news: null }
}
const tidy = (q: number) => Math.max(0, Math.round(q * 100) / 100)
/** come down far enough, nobody's looking for a room any more; nothing left of it, nothing kept */
function soothed(s: Sore): Sore {
  const out = { ...s }
  if ((out.q ?? 0) < OMEN_AT - 0.8) delete out.omen
  if (!out.q) { delete out.q; delete out.over; delete out.row }
  return out
}
/** the owner sits the two of them down (once a day): how likely it's to go well, by their feeling for him and the shorter EQ of the two (0..100) */
export const talkOdds = (bondA: number, bondB: number, eq: number) => Math.max(0.15, Math.min(0.95, 0.2 + 0.45 * (Math.min(bondA, bondB) / 100) + 0.35 * (eq / 100)))
export const mayTalk = (s: Sore | undefined, day: number) => (s?.q ?? 0) >= SHOWS_AT && s?.talked !== day
/** whether there's anyone `id` is at odds with whom the owner may sit them down with today */
export const mayTalkOver = (ties: Ties, id: string, day: number) => Object.keys(ties).some((k) => k.split('|').includes(id) && mayTalk(ties[k], day))
export function talkedTo(s: Sore, key: string, day: number, odds: number): { sore: Sore; well: boolean; bond: number } {
  const well = roll(key, day, 109) < odds
  return { sore: soothed({ ...s, talked: day, q: tidy((s.q ?? 0) - (well ? TALK_WELL : TALK_POOR)), ...(well ? { made: day } : {}) }), well, bond: well ? PEACE_BOND : 1 }
}
/** which of the two goes: the one who cares less for the owner, then the shorter of EQ */
export const whoGoes = <T extends { id: string; bond: number; eq: number }>(a: T, b: T): T => (a.bond + a.eq * 0.3 < b.bond + b.eq * 0.3 ? a : b)
/** and whether they leave the shop altogether */
export const QUITS_UNDER = 32
export const leavesToo = (bond: number) => bond < QUITS_UNDER
