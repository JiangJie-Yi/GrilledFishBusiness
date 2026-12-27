import { sexOf } from '@/data/guests'
import type { NatureId } from '@/data/natures'
import type { Role } from '@/data/staff'
import { keep } from '@/game/system/hotKeep'
import { fitOf, natureOf, type Natured, unit } from './nature'
import { nerveOf } from './nerve'

/**
 * How winning each of the staff is (魅力, item 1945), the owner's: 「增加店員的特殊屬性"魅力"，能夠為店家帶來更多的客源，且願意點更多餐，如果在男生身上，女顧客就有機率變多，如果是女生身上，
 * 男顧客就有機率變多，小孩例外。」 0 to 100, theirs for good: drawn from who they are, as their EQ (nerve) and their nature are, so nothing of it is saved, and a game from before it has it of
 * everyone. Most are 20 to 50; one in twenty or so is 80 and over (CHARMER) and wears the tag.
 *
 * It works on those who see them, and only while they're in: those on the floor and at the till (SEEN), a man's on the women who come, a woman's on the men. The more of it there is (charmOn):
 * - the oftener someone comes in (`charmMore`, a tenth more at the most); of those who come on their own, more of the ones drawn (`passesBy`: some of the others go by instead). Couples,
 *   families and the young come as they did;
 * - the likelier one of those drawn has one dish more than they'd have had (`hasMore`, two in ten at the most).
 * Two or more in count as the best of them and a quarter of what's left by the next, never a sum. One the customers see asks a little more an hour for it (`charmPay`).
 *
 * For whoever builds on it (the life upstairs, item 1960): `charmOf`, `drawnTo` (how much one's drawn to another), `heartTrouble` (how likely it is to end in tears: charm with no EQ to it).
 */
/** from here up they wear the tag */
export const CHARMER = 80
/** (u, charm) how it's spread, straight between: one in twelve under 20, two in three 20 to 50, one in twenty 80 and over */
const SPREAD: readonly (readonly [number, number])[] = [[0, 8], [0.08, 20], [0.74, 50], [0.87, 64], [0.95, 79.4], [1, 97]]
/** (item 2029, the owner's 「能力值不會太高(魅力除外)」) and of those who come for the part-timer's job: half of them over 54, one in five 80 and over */
const PART_SPREAD: typeof SPREAD = [[0, 14], [0.05, 28], [0.5, 54], [0.8, 79.4], [1, 97]]
/** a little either way, for what they're like */
const LEAN: Readonly<Record<NatureId, number>> = { cool: 1, bold: 2, sunny: 5, gentle: 4, shy: -3, hasty: -4, dreamy: 3, sharp: -2 }
export function charmOf(w: Natured): number {
  const u = unit(`charm|${w.zh}|${w.years}|${w.speed}|${w.skill}|${w.stamina}`), by = w.role === 'part' ? PART_SPREAD : SPREAD
  let i = 1
  while (u > by[i][0]) i++
  const [a, x] = by[i - 1], [b, y] = by[i], c = x + ((y - x) * (u - a)) / (b - a), n = c + LEAN[natureOf(w)]
  // (what they're like never makes a charmer of one who isn't, nor the other way about)
  return Math.round(c >= CHARMER - 0.6 ? Math.max(CHARMER, Math.min(98, n)) : Math.max(5, Math.min(CHARMER - 1, n)))
}

/** those the customers see (item 2029: the part-timers too, at the places clearing them) */
export const SEEN: ReadonlySet<Role> = new Set<Role>(['server', 'cashier', 'manager', 'part'])
/** how much of a pull so much charm is (0..1): none up to CHARM_FROM, more than its share the more there is */
const CHARM_FROM = 35
export const charmOn = (charm: number) => Math.max(0, Math.min(1, (charm - CHARM_FROM) / (100 - CHARM_FROM))) ** 1.3

/** how strongly the women who come (`her`) and the men (`him`) are drawn just now (0..1), and by whom most (their id; '': nobody) */
export type Pull = { her: number; him: number; herBy: string; himBy: string }
export const NO_PULL: Readonly<Pull> = { her: 0, him: 0, herBy: '', himBy: '' }
/** of the pull there's still room for, how much of theirs the next best adds */
const NEXT_ADDS = 0.25
export function pullOf(on: readonly { id: string; female: boolean; charm: number }[]): Pull {
  const by = (female: boolean) => {
    const [a, b] = on.filter((x) => x.female === female).sort((x, y) => y.charm - x.charm || (x.id < y.id ? -1 : 1)), p = a ? charmOn(a.charm) : 0
    return { p: p + (b ? NEXT_ADDS * (1 - p) * charmOn(b.charm) : 0), id: p > 0 ? a.id : '' }
  }
  const men = by(false), women = by(true)
  return { her: men.p, him: women.p, herBy: men.id, himBy: women.id }
}

/** how much oftener anyone comes in, at the most (a tenth); of those the less drawn who'd have come on their own, how many go by instead; and how often one drawn has one dish more */
export const CHARM_MORE = 0.1, CHARM_PASS = 0.5, CHARM_DISH = 0.2
export const charmMore = (p: Pull) => 1 + CHARM_MORE * Math.min(1, Math.max(p.her, p.him) + NEXT_ADDS * Math.min(p.her, p.him))
/** a customer number's own roll (0..1): the same one always comes in, or always goes by */
function rollOf(id: number) {
  let h = Math.imul(id ^ 0x3c6ef372, 0x2545f491)
  h = Math.imul(h ^ (h >>> 15), 0x9e3779b1)
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296
}
/** whether customer number `id`, on their own, goes by tonight: a man where the women are the more drawn, a woman where the men are; the young and the tourists, never */
export function passesBy(id: number, p: Pull): boolean {
  const s = sexOf(id), lean = p.her - p.him, against = s === 'm' ? lean : s === 'f' ? -lean : 0
  return against > 0 && rollOf(id) < CHARM_PASS * against
}
/** how strongly customer number `id` is drawn just now, and by whom */
export function drawnBy(id: number, p: Pull): { k: number; by: string } {
  const s = sexOf(id)
  return s === 'f' ? { k: p.her, by: p.herBy } : s === 'm' ? { k: p.him, by: p.himBy } : { k: 0, by: '' }
}
/** who gets customer number `id`, on their own, to have one dish more (their id), if anyone does; `r` a roll (0..1) */
export function hasMore(id: number, p: Pull, r: number): string | null {
  const d = drawnBy(id, p)
  return d.by && r < CHARM_DISH * d.k ? d.by : null
}
/** how many dishes they're to have: what they'd have had anyway (`own`: their own appetite, game/guests/tastes, past the usual most for a wrestler), and `charmer`'s on top of it */
export const dishesWith = (own: number, charmer: string | null) => own + (charmer ? 1 : 0)

/** what one the customers see asks for it: times the hour's pay (a tenth more at the most); a cook's or the stock keeper's is as it was, nobody sees it; (item 2029) nor does a part-timer ask any
 * more for theirs, the owner's 「薪水條件也不會太高」 */
export const CHARM_ASKS = 0.1
export const charmPay = (role: Role, charm: number) => 1 + (SEEN.has(role) && role !== 'part' ? CHARM_ASKS * charmOn(charm) : 0)
/** and what they're worth to the shop for it, as the one-click hiring and the auto-run weigh them up (hiring's valueOf): a little more than they ask */
export const charmWorth = (role: Role, charm: number) => 1 + (SEEN.has(role) ? 1.3 * CHARM_ASKS * charmOn(charm) : 0)

// ---- as the shop runs ----------------------------------------------------------------------------------------------------------------------------------
/** each of those taken on: how winning, and a man or a woman (the app keeps it, with their natures) */
export const CREW_CHARM = keep(import.meta.hot, 'CREW_CHARM', new Map<string, { charm: number; female: boolean }>())
export function setCharms(crew: readonly (Natured & { id: string })[]) {
  CREW_CHARM.clear()
  for (const w of crew) CREW_CHARM.set(w.id, { charm: charmOf(w), female: w.look.female })
}
/** the pull there is in the shop just now: those in, on the floor or at the till (the app keeps it, shopSim) */
export const PULL: Pull = keep(import.meta.hot, 'CHARM_PULL', { ...NO_PULL })
export const setCharmPull = (inNow: readonly { id: string; role: Role }[]) => Object.assign(PULL, pullOf(inNow.filter((w) => SEEN.has(w.role) && CREW_CHARM.has(w.id)).map((w) => ({ id: w.id, ...CREW_CHARM.get(w.id)! }))))
/** what they've sold by it on the shop's day `day`: whose, how many dishes more, what those came to (kept for the closing sheet, as the day's pay is: shopState's PAID) */
export type CharmSold = { id: string; female: boolean; n: number; sum: number }
export const CHARM_SOLD = keep(import.meta.hot, 'CHARM_SOLD', { day: -1, by: new Map<string, CharmSold>() })
export function charmSold(day: number, id: string, price: number) {
  if (CHARM_SOLD.day !== day) { CHARM_SOLD.day = day; CHARM_SOLD.by.clear() }
  const s = CHARM_SOLD.by.get(id)
  if (s) { s.n++; s.sum += price } else CHARM_SOLD.by.set(id, { id, female: !!CREW_CHARM.get(id)?.female, n: 1, sum: price })
}
/** the day's, the one who sold the most first */
export const charmTonight = (day: number): CharmSold[] => (CHARM_SOLD.day === day ? [...CHARM_SOLD.by.values()].sort((a, b) => b.sum - a.sum) : [])

// ---- for the life upstairs (item 1960) -----------------------------------------------------------------------------------------------------------------
/** someone's heart, as the next two weigh it: one of the staff's (soulOf), or the owner's (OWNER_SOUL) */
export type Soul = { female: boolean; years: number; charm: number; eq: number; nature?: NatureId }
export const soulOf = (w: Natured): Soul => ({ female: w.look.female, years: w.years, charm: charmOf(w), eq: nerveOf(w), nature: natureOf(w) })
export const OWNER_SOUL: Readonly<Soul> = { female: false, years: 45, charm: 50, eq: 70 }
/** how much `a` is drawn to `b` (0..1), a man and a woman of age: by `b`'s charm the most, by how their natures get on, and the nearer in age the more */
export function drawnTo(a: Soul, b: Soul): number {
  if (a.female === b.female || Math.min(a.years, b.years) < 18) return 0
  const fit = a.nature && b.nature ? fitOf(a.nature, b.nature) : 0, near = Math.max(0.35, 1 - Math.max(0, Math.abs(a.years - b.years) - 5) / 35)
  return Math.max(0, Math.min(1, (0.2 + 0.8 * charmOn(b.charm)) * (1 + 0.25 * fit) * near))
}
/** how likely someone is to end up in a tangle over it (0..1): the more winning, the likelier; an EQ of 90 keeps nearly all of it off, one of 50 none */
export const heartTrouble = (s: Pick<Soul, 'charm' | 'eq'>) => Math.min(1, charmOn(s.charm) * Math.max(0.1, 1.6 - 0.0165 * s.eq))
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __pull: PULL, __charms: CREW_CHARM, __charmSold: CHARM_SOLD })
