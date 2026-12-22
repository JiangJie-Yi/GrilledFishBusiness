// Takeaways round closing time (item 1837: one ordered at 02:15 was packed at 04:19 and never handed over, one ordered at 03:47 never made; the
// staff went home on them, their money still in the books). As a real shop does it: before an order's taken, whether it can be made and in its
// customer's hands in time, at the pace the kitchen's kept tonight; one that can't be is turned down there and then; what's been taken is made
// and handed over before the staff go; and one that's run out of time all the same is said sorry for, its money given back, its customer let go.
import { FETCH_MIN, readyIn } from './phoneOrders'
import type { TakeoutOrder } from './takeout'

/** one takeaway: in how many minutes it was reckoned to be packed, and how many it took, or has taken so far (the game's minutes) */
export type Took = { told: number; took: number }
/** how many of tonight's last ones the pace is told by, and the most it's ever taken as (one held up for some other reason isn't the kitchen's) */
export const PACE_OF = 3, PACE_MOST = 3
/** how the kitchen goes tonight against what's reckoned: 1 as reckoned, 2 twice as long. By the last few packed (`done`), and by any still
 * waiting that have taken longer than that already (`going`): a kitchen falling behind shows in those first */
export function paceOf(done: readonly Took[], going: readonly Took[] = []) {
  const last = done.slice(-PACE_OF)
  let pace = last.length ? last.reduce((n, t) => n + t.took / t.told, 0) / last.length : 1
  for (const t of going) pace = Math.max(pace, t.took / t.told)
  return Math.min(PACE_MOST, Math.max(1, pace))
}

/** from packed to in its customer's hands: carried out to the till, their turn to pay come, the bag turned for and handed over (as timed near closing, two or
 * three before them at the till: 20 to 27 of the game's minutes) */
export const HAND_MIN = 20
/** how long past closing one may still be handed over: till the last of those sat in are seen out (app/timing's CLOSE_HARD), the staff in anyway */
export const PAST_CLOSE = 30
/** and in the last minutes, nothing's taken however quick (item 329) */
export const LAST_MIN = 10
/** in how many minutes it's packed, at tonight's pace: to the next five, as one says it */
export const packedIn = (cookMin: readonly number[], ahead: number, pace: number) => Math.ceil((readyIn(cookMin, ahead) * pace) / 5) * 5
/**
 * Whether an order to take away's taken, `left` minutes before closing: each of its dishes `cookMin` minutes on the fire as it burns now, `ahead`
 * skewers waiting for the fire before it, the kitchen at `pace`. One who's come in for it waits at the till: in their hands before those sat in
 * are seen out. One on the phone or through an app comes for it, by closing (item 329: fish of half an hour on the fire was taken at 04:25, the
 * shop kept open for it, everyone paid overtime and the night's rate: near closing only what's quick, and in the last minutes nothing)
 */
export const takesOrder = (cookMin: readonly number[], left: number, ahead: number, pace: number, phone: boolean) =>
  left >= LAST_MIN && packedIn(cookMin, ahead, pace) + (phone ? FETCH_MIN : HAND_MIN) <= left + (phone ? 0 : PAST_CLOSE)

/**
 * Of what waits on the board for the fire (`board`, first come first), what's still wanted: as many of each food as those still waiting are owed
 * (`owed`) past what's on the fire for them already (`cooking`). The rest was ordered by someone who's gone since. Closing up, there's no next customer to cook
 * it for, and it isn't put on: it had the fire, skewer after skewer for the staff's supper, while what a takeaway was waiting for lay on the board
 */
export function wantedOf<T extends { id: string }>(board: readonly T[], owed: Readonly<Record<string, number>>, cooking: Readonly<Record<string, number>>): T[] {
  const left: Record<string, number> = {}
  return board.filter((p) => {
    const n = left[p.id] ?? (owed[p.id] ?? 0) - (cooking[p.id] ?? 0)
    left[p.id] = n - 1
    return n > 0
  })
}

/** how many a night are told it's too late for one: after that word's got round, no one more comes in for one */
export const TURNED_MOST = 2

/** how long past closing one not packed yet is still cooked for (as long as those sat in are let stay: app/timing's CLOSE_HARD); the longest the staff stay
 * on for any, the shop shut early by hand with one only just taken; and how much longer they stay once it's been settled, for its customer to be off */
export const OWED_HARD = 30, OWED_MOST = 60, OWED_LAST = 20
/**
 * What's done about an order still here `late` minutes after closing, at the game's minute `now`: waited for; or, not packed by OWED_HARD nor by when it was
 * to be, sorry said and its money given back; or packed and still not handed over by OWED_MOST, given to them where they stand
 */
export function lateFate(o: Pick<TakeoutOrder, 'ready' | 'taken' | 'handed' | 'due'>, late: number, now: number): 'wait' | 'sorry' | 'give' {
  if (o.handed || late < OWED_HARD) return 'wait'
  if (o.ready || o.taken) return late >= OWED_MOST ? 'give' : 'wait'
  return late >= OWED_MOST || o.due === undefined || now >= o.due ? 'sorry' : 'wait'
}
/** whether the staff stay on for the takeaways taken and not in their customer's hands yet (`owed` of them) */
export const staffStay = (owed: number, late: number) => owed > 0 && late < OWED_MOST + OWED_LAST
