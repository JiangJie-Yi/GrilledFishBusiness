/**
 * (Item 2029) Which words of a part-timer's own fit just now (data/partLines): class days by the shop's calendar, the week of their exams, the end of their shift, a room upstairs. And what
 * each of them is the rest of the day, by the note they came with.
 */
import { PART_EXAM, PART_OWN, PART_SOON, PART_UPSTAIRS } from '@/data/partLines'
import type { Lang } from '@/data/i18n'
import { examsNear } from '@/game/guests/pastime'
import { dateOfDay } from '@/game/world/doorTv'
import { businessDay } from '@/game/world/weather'
import { PART_KINDS, type PartKindId } from '@/data/people'
import { nightMinute } from './shifts'

/** a day with classes: a weekday, out of the summer and the winter holidays (July and August; from the twentieth of January to the middle of February) */
export function classDay(day: number): boolean {
  const { month, date, weekday } = dateOfDay(day)
  if (weekday === 0 || weekday === 6) return false
  return !(month === 6 || month === 7 || (month === 0 && date >= 20) || (month === 1 && date <= 15))
}

/** what one of them might say to themselves: `day` the business day, `left` how long till their shift's end (the game's minutes; null not known) */
export type PartLife = { kind: PartKindId; upstairs: boolean; day: number; left: number | null }
/** (min) how near its end they talk of going */
export const SOON = 30
export function partOwn(p: PartLife, lang: Lang): string[] {
  if (p.left !== null && p.left > 0 && p.left <= SOON) return [...PART_SOON[lang]]
  const { month, date } = dateOfDay(p.day)
  const own = PART_OWN[p.kind].filter((w) => !w.when || classDay(w.when === 'eve' ? p.day + 1 : p.day)).map((w) => w[lang])
  return [...(p.kind === 'student' && examsNear(month + 1, date) ? PART_EXAM[lang] : own), ...(p.upstairs ? PART_UPSTAIRS[lang] : [])]
}

/** what one of them is, by the note they came with (it begins with where they're from: data/people's PART_KINDS); a note of nobody's, a student */
export const partKind = (note: string): PartKindId => (Object.keys(PART_KINDS) as PartKindId[]).find((k) => PART_KINDS[k].from.some((f) => note.startsWith(f))) ?? 'student'

/** each of the part-timers hired, what they are and whether they've a room upstairs (App's, as the staff's jobs are: game/world/shopState's CREW_ROLES); and till when each is in tonight (the
 * night's minutes: shifts' nightMinute), as the day's hours are worked out */
export const PART_FOLK = new Map<string, { kind: PartKindId; upstairs: boolean }>()
export const PART_ENDS = new Map<string, number>()
/** how it is with one of them at that time of that day of the calendar; null, not one of them */
export function partLifeOf(id: string, day: number, minute: number): PartLife | null {
  const f = PART_FOLK.get(id), ends = PART_ENDS.get(id)
  return f ? { ...f, day: businessDay(day, minute), left: ends === undefined ? null : ends - nightMinute(minute) } : null
}
