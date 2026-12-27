// (item 1961, the owner's 「有的小學生還會帶功課來寫，會坐比較久一些」) A primary pupil's homework, brought along to the bar: their exercise book out of the satchel and open before them as
// they wait, their pencil case by it; line after line written, a stop to think it over with the pencil's end in their mouth, a mistake rubbed out and written again, a look up,
// and now and then the one they came with asked how it goes. Put away as their food comes, out again once they've eaten: they and who they came with stay on till it's done, a
// while at most, and only with seats to spare.
//
// Pure: guestbar/passing steps each child's through the evening and lays the book on the bar; scene/people/FolkFigure's hands go by it.
import { CHILDREN, kindOf, type GuestKind } from '@/data/guests'
import { unit2 } from '@/game/staff/commute'

/** the share of the primary pupils who've some along: on a school day, on a day off (0 a Sunday) */
export const SCHOOL_DAY = 0.75, DAY_OFF = 0.35
export const bringsHomework = (kind: GuestKind, id: number, weekday: number) =>
  CHILDREN.has(kind) && unit2(id, 1961) < (weekday === 0 || weekday === 6 ? DAY_OFF : SCHOOL_DAY)
/** how many lines it is: two pages of an exercise book or three */
export const PAGE_LINES = 5
export const linesOf = (id: number) => PAGE_LINES * (2 + Math.floor(unit2(id, 1962) * 2))

/** what they're at with it: a line written; the pencil's end in their mouth, thinking; the last bit rubbed out; asking who they came with; a look up; the page turned */
export type WorkBeat = 'write' | 'think' | 'rub' | 'ask' | 'up' | 'turn'
/** each one's shortest and longest (s, the shop's) */
export const BEAT_S: Record<WorkBeat, readonly [number, number]> = { write: [3.4, 5.4], think: [2.2, 3.8], rub: [1.5, 2], ask: [3.4, 4.2], up: [1.2, 2], turn: [1.1, 1.3] }
/** and after a line written, how likely each of the rest is (otherwise on with the next line). Asked at most once a page, and never by one who came by themselves */
const AFTER: readonly (readonly [WorkBeat, number])[] = [['think', 0.26], ['rub', 0.16], ['ask', 0.14], ['up', 0.12]]
/** how long it's in coming out of the satchel and being laid open, and in being put away (s) */
export const WORK_OUT_S = 2.4, WORK_AWAY_S = 1.8

export type Homework = {
  /** in the satchel; on its way out; before them; on its way back */
  at: 'in' | 'out' | 'on' | 'away'
  /** where it lies: open before them at a clear place (0); folded over beside the plate they've eaten off, on their left (1) or their right (-1) */
  side: 0 | 1 | -1
  /** how far through that (0..1: out, away), or through the beat they're at */
  k: number
  beat: WorkBeat
  /** how long this beat is (s), and its number */
  len: number
  n: number
  /** lines written so far (whole ones: this one's as far as `k`), of how many; the page before them; whether it's been asked about */
  lines: number
  all: number
  page: number
  asked: boolean
}
export const newHomework = (id: number): Homework => ({ at: 'in', side: 0, k: 0, beat: 'write', len: 1, n: 0, lines: 0, all: linesOf(id), page: 0, asked: false })
export const workDone = (h: Homework) => h.lines >= h.all
/** whether they're writing at it where they are: only sat at their place. Off it (the toilet, the fridge), it's left open on the bar and their hands are their own: sat on the toilet they
 * went on writing, their arms reaching for the bar */
export const writesHere = (h: Homework, sat: boolean) => sat && h.at !== 'in'
/** how much of the page before them is written (in lines, 0 to PAGE_LINES), as it's seen: the line they're at as far as it's got; one being rubbed out going */
export function pageSeen(h: Homework): number {
  const now = h.at !== 'on' ? 0 : h.beat === 'write' ? h.k : h.beat === 'rub' ? -Math.min(1, h.k * 1.25) : 0
  return Math.max(0, Math.min(PAGE_LINES, h.lines - PAGE_LINES * h.page + now))
}

const lenOf = (id: number, n: number, b: WorkBeat) => BEAT_S[b][0] + (BEAT_S[b][1] - BEAT_S[b][0]) * unit2(id * 31 + n, 1963)
/** what comes after the beat they're at (`h`), `alone` nobody with them to ask */
export function nextBeat(h: Homework, id: number, alone: boolean): WorkBeat {
  // (a mistake rubbed out: written again; anything but writing: back to it; the page full: over to the next)
  if (h.beat !== 'write') return 'write'
  if (h.lines >= PAGE_LINES * (h.page + 1)) return 'turn'
  let p = unit2(id * 17 + h.n, 1964)
  for (const [b, share] of AFTER) {
    if (p < share) return b === 'ask' && (alone || h.asked) ? 'think' : b
    p -= share
  }
  return 'write'
}
/** a frame on (`dt`, the shop's seconds): `free`, their hands are (nothing to eat, no drink at their lips, sat); `held`, a word's being said: still at the beat they're at
 * till it's over; `alone`, nobody with them */
export function stepHomework(h: Homework, id: number, dt: number, free: boolean, held = false, alone = false) {
  if (h.at === 'in') {
    if (free && !workDone(h)) { h.at = 'out'; h.k = 0 }
    return
  }
  if (h.at === 'out') {
    h.k += dt / WORK_OUT_S
    if (h.k >= 1) { h.at = 'on'; h.k = 0; h.beat = h.lines >= PAGE_LINES * (h.page + 1) ? 'turn' : 'write'; h.len = lenOf(id, h.n, h.beat) }
    return
  }
  if (h.at === 'away') {
    h.k += dt / WORK_AWAY_S
    if (h.k >= 1) { h.at = 'in'; h.k = 0 }
    return
  }
  // (their food's come, or it's all done: a line half written stays as it is)
  if (!free || workDone(h)) { h.at = 'away'; h.k = 0; return }
  if (held && h.beat !== 'write') { h.k = Math.min(0.98, h.k + dt / h.len); return }
  h.k += dt / h.len
  if (h.k < 1) return
  if (h.beat === 'write') h.lines++
  else if (h.beat === 'rub') h.lines = Math.max(PAGE_LINES * h.page, h.lines - 1)
  else if (h.beat === 'ask') h.asked = true
  else if (h.beat === 'turn') { h.page++; h.asked = false }
  const next = workDone(h) ? 'up' : nextBeat(h, id, alone)
  h.beat = next
  h.n++
  h.k = 0
  h.len = lenOf(id, h.n, next)
}

/** how long at most they stay on after they've eaten to finish it (the shop's minutes) */
export const STAY_ON = 26
/** whether they stay on for it: some of it left to do, and there's room (a seat or two free besides, nobody waiting, not near closing), and not past STAY_ON */
export const staysOn = (h: Homework | undefined, eatenFor: number, room: boolean) => !!h && room && eatenFor < STAY_ON && (!workDone(h) || h.at === 'away')
/** whether customer `id` is one who might */
export const mayBring = (id: number) => CHILDREN.has(kindOf(id).kind)
