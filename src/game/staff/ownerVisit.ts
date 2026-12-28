// (item 1960, the owner's 「有時會跟老闆或是其他員工一起打遊戲」) The owner up to see those living upstairs: some days once they're up and before the getting ready begins, and most
// evenings the shop's shut; with the player looking in on them, then and there; or asked up by the player (the game console: shops/grill/rooms/dorm). When, how often and for how long, pure rules: staff/Boss walks him up the
// stair and down it again, the room (rooms/dorm/OwnerVisit) has him at something with them meanwhile, one of its people (game/staff/dormHome).
import { roll } from './romance'

/** the times of day he might: from when to when he'd set off (the clock's minutes of the day), when he's back down by, how often; from when (`early`) with the player looking in on them.
 * (item 2025: the first was from ten past twelve to twenty to two, back by three. He's at the hearth from noon now, and the days he was up there it went undone: as they get up, and down again for that) */
export const VISIT_TIMES = {
  noon: { early: 11 * 60 + 5, from: 11 * 60 + 10, to: 11 * 60 + 40, until: 12 * 60 + 45, odds: 0.62 },
  night: { early: 18 * 60, from: 19 * 60, to: 21 * 60, until: 22 * 60 + 40, odds: 0.7 },
} as const
export type VisitTime = keyof typeof VISIT_TIMES
const TIMES = Object.keys(VISIT_TIMES) as VisitTime[]
/** how long he stays (the game's seconds, a minute of the clock each) */
export const VISIT_S = { least: 55, most: 85 } as const
/** how long he stays when he's asked up (the player's click on the console, s): across, a match of it, a word after */
export const VISIT_ASKED_S = 130
/** the player's asking him up holds this long, him busy with something else meanwhile (ms) */
export const VISIT_ASK_MS = 12000
/** the player's looked in on them so long (s) with him free: up he comes too, most times, whatever his own hour is; and not again till so long after (the clock's minutes) */
export const VISIT_SEEN = { after: 7, again: 50, odds: 0.85 } as const

/** when he'd set off that day at that time of it (null: not that day) */
export function visitAt(day: number, which: VisitTime): number | null {
  const w = VISIT_TIMES[which]
  return roll(`visit-${which}`, day, 71) < w.odds ? w.from + (w.to - w.from) * roll(`visit-${which}`, day, 72) : null
}
export const visitKey = (day: number, which: VisitTime) => `${day}|${which}`
/** the visit due now (its key; null: none), `done` the last one he made: a little late if he was busy, never so late there's no time for it */
export function visitDue(day: number, minute: number, done: string): string | null {
  for (const which of TIMES) {
    const at = visitAt(day, which)
    if (at !== null && !done.startsWith(visitKey(day, which)) && minute >= at && minute <= VISIT_TIMES[which].until - VISIT_S.least) return visitKey(day, which)
  }
  return null
}
/** and with the player looking in on them, `watched` (s) by now, `last` when he last went up (the clock's minutes from day 0) */
export function visitSeen(day: number, minute: number, watched: number, last: number): string | null {
  if (watched < VISIT_SEEN.after || day * 1440 + minute - last < VISIT_SEEN.again) return null
  const which = TIMES.find((w) => minute >= VISIT_TIMES[w].early && minute <= VISIT_TIMES[w].until - VISIT_S.least)
  if (!which) return null
  const key = `${visitKey(day, which)}|${Math.floor((minute - VISIT_TIMES[which].early) / VISIT_SEEN.again)}`
  return roll(key, day, 74) < VISIT_SEEN.odds ? key : null
}
/** how long he means to stay, having set off at `minute` (s): not past when he's to be back down by, asked up by the player as long as he likes */
export function visitLen(day: number, minute: number, key: string): number {
  const s = VISIT_S.least + (VISIT_S.most - VISIT_S.least) * roll(key, day, 73), which = TIMES.find((w) => key.startsWith(visitKey(day, w)))
  return which ? Math.min(s, VISIT_TIMES[which].until - minute) : s
}
/** which cushion's his: the free one of the three at the table with two living in, the spare by the washing with three */
export const visitSeat = (living: number) => (living <= 2 ? 2 : 3)
