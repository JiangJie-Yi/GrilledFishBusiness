import { PUPILS, kindOf, type GuestKind } from '@/data/guests'
import { OUTFITS } from '@/data/outfits'
import { SCHOOLS, type School } from '@/data/schools'
import { unit2 } from '@/game/staff/commute'
import { keep } from '@/game/system/hotKeep'
import { FIRST_DAY, dateAt } from '@/game/world/clock'
import { businessDay } from '@/game/world/weather'

/**
 * (item 1946, the owner's 「同職業卻有不同類型的服飾，像是高中生但有不同學校」) Which of their kind's sets of clothes a customer comes in (data/outfits):
 * the same one every time they're looked at while they're in, by their number, and by the month: the winter coats only in the cold ones, the jacket with
 * fans in it only in the heat. A pupil's by their school: fixed for them, so a uniform says where they go, whoever they come with.
 */

/** the month it is (1 to 12) on the shop's calendar, told by the clock (ui/kit/clockStore) as the business day turns, the shop shut: nobody's sat in a coat
 * that's gone as midnight takes the month over */
export const DRESS = keep(import.meta.hot, 'DRESS', { day: NaN, month: FIRST_DAY.month as number })
export function dressFor(day: number, minute: number) {
  const b = businessDay(day, minute)
  if (b === DRESS.day) return
  DRESS.day = b
  DRESS.month = dateAt({ day: b, minute: 12 * 60 }).getMonth() + 1
}
/** a coat's months, December to March; the heat's, June to September */
export const isCold = (month: number) => month === 12 || month <= 3
export const isHot = (month: number) => month >= 6 && month <= 9
const inSeason = (when: 'cold' | 'hot' | undefined, month: number) => !when || (when === 'cold' ? isCold(month) : isHot(month))

/** the school customer `id` goes to, a high school's pupil; null for anyone else */
export function schoolOf(id: number): School | null {
  return PUPILS.has(kindOf(id).kind) ? schoolBy(id) : null
}
const schoolBy = (id: number) => SCHOOLS[Math.floor(unit2(id, 1946) * SCHOOLS.length) % SCHOOLS.length]
/** whether these two are at one school */
export const schoolmates = (a: number, b: number) => { const s = schoolOf(a); return !!s && s === schoolOf(b) }

/** the kinds with sets of their own only (no older ones 0 to 3 to go back to) */
const NEW_ONLY = new Set<GuestKind>((Object.keys(OUTFITS) as GuestKind[]).filter((k) => OUTFITS[k]![0]))
/**
 * The number of the set a customer (`id`, of `kind`) is in in this `month`; `usual`, for a kind with older ones, which of those four is theirs (kept as it
 * was): its two ways of dressing and each newer one worn by as many as another
 */
export function outfitNo(kind: GuestKind, id: number, month: number, usual: number): number {
  const own = OUTFITS[kind]
  if (!own) return usual
  if (PUPILS.has(kind)) return SCHOOLS.indexOf(schoolBy(id)) * 2 + (unit2(id, 41) < 0.5 ? 0 : 1)
  // (0 to 3 of an older kind's drawn over again keep their numbers: not one more to choose from)
  const from = Object.keys(own).map(Number).filter((n) => (NEW_ONLY.has(kind) || n > 3) && inSeason(own[n].when, month))
  if (!from.length) return usual
  const r = unit2(id, 97) * (from.length + (NEW_ONLY.has(kind) ? 0 : 2))
  return r < from.length ? from[Math.floor(r)] : usual
}

/** (the character viewer's) numbers past any customer's, shown as they'd dress in another month: a coat in July, the jacket with fans in December */
const PAST_ALL = 1_000_000, SHOWN_IN = new Map<number, number>()
/** the month a number's dressed for */
export const monthFor = (id: number) => SHOWN_IN.get(id) ?? DRESS.month
/** the kinds with something of theirs only worn in a season */
const SEASONED = new Set<GuestKind>((Object.keys(OUTFITS) as GuestKind[]).filter((k) => Object.values(OUTFITS[k]!).some((s) => s.when)))
/**
 * Some numbers of each kind for the character viewer (`most` of each): one in each of its ways of dressing first, those of another season too (SHOWN_IN), so each
 * can be seen there whatever the month; more of the kind after them. `fitOf`: the clothes a number's in (scene/people/FolkFigure's folkSpec)
 */
export function everyLook(fitOf: (id: number) => string, most = 12): Map<GuestKind, number[]> {
  const out = new Map<GuestKind, number[]>(), more = new Map<GuestKind, number[]>(), seen = new Set<string>()
  const add = (to: Map<GuestKind, number[]>, id: number) => { const { kind } = kindOf(id), l = to.get(kind) ?? []; if (l.length < most) { l.push(id); to.set(kind, l) } }
  SHOWN_IN.clear()
  for (let id = 1; id < 6000; id++) { const fit = fitOf(id); add(seen.has(fit) ? more : out, id); seen.add(fit) }
  for (const month of [1, 7]) for (let id = PAST_ALL; id < PAST_ALL + 2000; id++) {
    if (SHOWN_IN.has(id) || !SEASONED.has(kindOf(id).kind)) continue
    SHOWN_IN.set(id, month)
    const fit = fitOf(id)
    if (seen.has(fit)) SHOWN_IN.delete(id)
    else { seen.add(fit); add(out, id) }
  }
  for (const [k, l] of out) l.push(...(more.get(k) ?? []).slice(0, Math.max(0, most - l.length)))
  return out
}

/** which of their set's hairstyles (data/outfits) a customer has theirs in */
export const hairIn = (styles: readonly string[], id: number) => styles[Math.floor(unit2(id, 31) * styles.length) % styles.length]
/** the satchels' colours, the children's own: a girl's lavender, rose, sky, camel and the old red; a boy's black, navy, green, and red here and there */
const SATCHELS = { kidGirl: ['#9a80c4', '#e07a98', '#c52222', '#58a8c8', '#a8683a'], kid: ['#33333a', '#2a3a66', '#c52222', '#2f5a48'] } as const
export function satchelOf(kind: GuestKind, id: number): string { const l = SATCHELS[kind === 'kidGirl' ? 'kidGirl' : 'kid']; return l[Math.floor(unit2(id, 71) * l.length) % l.length] }
/** which of the monks and the postmen wear glasses */
export const inGlasses = (kind: GuestKind, id: number) => (kind === 'monk' && id % 3 === 1) || (kind === 'postman' && id % 4 === 1)

/** (item 1946, the owner's 「高中生但有不同學校」) how many of the pupils come in with another of their school, two stools side by side free */
export const MATES_SHARE = 0.7
/** the next customer after `id` from the same school who'd come in now (`ok`), to come with them; null, none among the next `most` */
export function mateOf(id: number, ok: (id: number) => boolean, most = 400): number | null {
  for (let i = id + 1; i <= id + most; i++) if (schoolmates(id, i) && ok(i)) return i
  return null
}
