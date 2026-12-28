// Takeaways round closing time (item 1837: one ordered at 02:15 was packed at 04:19 and never handed over, one ordered at 03:47 never made; the
// staff went home on them, their money still in the books). As a real shop does it: before an order's taken, whether it can be made in time, at the
// pace the kitchen's kept tonight, however it's asked for; one that can't be is turned down there and then; what's been taken is made and handed
// over, the few it takes kept on for it and the rest off home; and one that's run out of time all the same is said sorry for, its money given
// back, its customer let go.
import type { Role } from '@/data/staff'
import { AHEAD_MIN, PREP_MIN, readyIn } from './phoneOrders'
import type { TakeoutOrder } from './takeout'

/** how many of the last skewers put on the fire the kitchen's pace is told by, and the longest any one's ever reckoned to take (the game's minutes) */
export const EACH_OF = 8, EACH_MOST = 15
/** how long it took to get to a skewer put on the fire at `on`: since the one before it went on (`last`), or since it could have at the soonest (ordered at `asked`,
 * then got ready), whichever's later: with nothing waiting the fire isn't slow, there was nothing to put on it */
export const gapOf = (on: number, last: number, asked: number) => Math.max(0, on - Math.max(last, asked + PREP_MIN))
/** how long each skewer waiting takes to get on the fire as the kitchen goes tonight: as the last ones took (`gaps`; the usual, till there've been that many),
 * the next in line counted with them if it's been longer about it already (`standing`: the fire full, or nobody at it) */
export function eachMin(gaps: readonly number[], standing = 0) {
  const last = [...Array<number>(EACH_OF).fill(AHEAD_MIN), ...gaps].slice(-EACH_OF), sum = last.reduce((a, b) => a + b, 0)
  const each = standing > sum / EACH_OF ? (sum + standing) / (EACH_OF + 1) : sum / EACH_OF
  return Math.min(EACH_MOST, Math.max(AHEAD_MIN, each))
}

/** how long past closing those sat in are waited for at their food (item 787), and how much longer those of them up and paying, or walking out (item 838), before
 * the staff go: the game's minutes */
export const CLOSE_HARD = 30, CLOSE_LAST = 20
/** (item 1842) and past closing, how long food set before them keeps them sat at it (it does for as long as they like till then: the last dish of a busy night was eaten up well
 * before this): up to pay for what they've had after it, the rest given back, not sat there the night through over a plate they never get to */
export const FED_LATE = 90
/** how long past closing an order to take away may be packed at the latest, to be taken at all. (Item 1965: it was CLOSE_HARD, as long as those sat in are let stay: the last of them told five
 * o'clock and handed over at half past, the two still in kept on for it, the bar cleared and swept round them) */
export const PACK_BY = 20
/**
 * Whether an order to take away's taken, `left` minutes before closing: each of its dishes `cookMin` minutes on the fire as it burns now, `ahead`
 * skewers waiting for the fire before it, `each` minutes a skewer (eachMin): packed within PACK_BY of closing, or told there and then that orders are over for
 * today. Near closing as many as ever, so long as they can be made; walked in for, rung in or through an app, all the same
 */
export const takesOrder = (cookMin: readonly number[], left: number, ahead: number, each: number) => readyIn(cookMin, ahead, each) <= left + PACK_BY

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

/**
 * (item 1842) The fire's order once last orders are in: what those sat in are owed first (`owed`, `cooking` as wantedOf's, theirs alone), then the rest, each as they
 * were ordered. A takeaway's customer comes for it when it's done, or has a while to wait yet; the one sat at the bar goes home by their last dish, and all those who
 * shut the shop after them: it was first come first served, the last dish of a busy night set down 46 minutes past closing with takeaways cooked before it
 */
export function dinersFirst<T extends { id: string }>(board: readonly T[], owed: Readonly<Record<string, number>>, cooking: Readonly<Record<string, number>>): T[] {
  const theirs = new Set(wantedOf(board, owed, cooking))
  return [...board.filter((p) => theirs.has(p)), ...board.filter((p) => !theirs.has(p))]
}

/** how many a night are told it's too late for one: after that word's got round, no one more comes in for one */
export const TURNED_MOST = 2
/** (item 2008, the owner's 「營業結束前1H會禁止內用，如果還有客人進來，櫃台會提醒」) in the last hour some still come in to sit down and eat: about one every so many of the shop's seconds, no more than
 * so many a night, told at the till it's over; how many of them have theirs to take with them, while that's still to be had */
export const SEATS_GAP = 20, SEATS_TOLD = 2, SEATS_TAKE = 0.5
/** what someone's told at the till: theirs not done in time ('late'); or, no order of theirs at all, that it's too late for one to take away ('over'), for a stool with something still to be had
 * to take with them (`away`, game/hours' takesAway: 'seats'), or for anything ('all') */
export type LateWord = 'late' | 'over' | 'seats' | 'all'
export const lateWord = (o: { over?: boolean; seat?: boolean }, away: boolean): LateWord => (!o.over ? 'late' : !away ? 'all' : o.seat ? 'seats' : 'over')

/** how long past closing one not packed yet is still cooked for (as long as those sat in are waited for at their food), and how much longer one that's all but done is given; the
 * longest any's waited for, the shop shut early by hand with one only just taken; and how much longer they stay once it's been settled, for its customer to be off */
export const OWED_HARD = CLOSE_HARD, NEARLY = 10, OWED_MOST = 60, OWED_LAST = CLOSE_LAST
/**
 * What's done about an order still here `late` minutes after closing, at the game's minute `now`, the fire wanting `left` more minutes for it (Infinity: something of
 * it not on yet): waited for; or, not packed by OWED_HARD nor by when it was to be, and not about to be, sorry said and its money given back; or packed and still
 * not handed over by OWED_MOST, given to them where they stand
 */
export function lateFate(o: Pick<TakeoutOrder, 'ready' | 'taken' | 'handed' | 'due'>, late: number, now: number, left = Infinity): 'wait' | 'sorry' | 'give' {
  if (o.handed || late < OWED_HARD) return 'wait'
  if (o.ready || o.taken) return late >= OWED_MOST ? 'give' : 'wait'
  if (late + left <= OWED_HARD + NEARLY) return 'wait'
  return late >= OWED_MOST || o.due === undefined || now >= o.due ? 'sorry' : 'wait'
}

/** who's kept on past closing: everyone, while any who've eaten in are still at it; the few the last takeaways need (lastCrew); nobody more, the last of them off home */
export type Kept = 'all' | 'few' | 'none'
/** (item 1842) with the shop on the screen, how long past closing those still in are waited for at the most: only there so that no night goes on for ever */
export const SEEN_MOST = 240
/**
 * Who stays, `late` minutes after closing: with those sat in waiting for their food or at it (`eating`), or any of them still in the room, paying or on their way out
 * (`diners`), everyone; with only takeaways left (`toGo`: those not in their customer's hands yet), the few; the last of them handed over and its customer only on
 * their way out (`callers`: the takeaways' in the room), whoever's still here till they're out of the door
 * (item 1842) With the shop on the screen (`seen`: closing's seenNow), however late it is while any of them are in: the hours below were by the clock alone, the staff
 * off home 50 minutes past closing with up to seven still in, and three to five of those were wiped away as the shop was shut (tests/e2e/_close1842.mjs). They're for
 * a window that's put away: nobody in the room gets anywhere while no frame of it's drawn, and the night has to end all the same
 */
export function staysOn({ eating, diners, callers, toGo, late, seen = false }: { eating: boolean; diners: number; callers: number; toGo: number; late: number; seen?: boolean }): Kept {
  if (seen && late < SEEN_MOST) {
    if (diners > 0) return 'all'
    if (callers > 0) return toGo > 0 ? 'few' : 'all'
  }
  if ((eating && late < CLOSE_HARD) || (diners > 0 && late < CLOSE_HARD + CLOSE_LAST)) return 'all'
  if (late >= OWED_MOST + OWED_LAST) return 'none'
  return toGo > 0 ? 'few' : callers > 0 ? 'all' : 'none'
}
/**
 * The few, of those in (`crew`, each at which of their job's places): who packs them (the third cook; none, the second) and one of the floor to hand them over (whoever's
 * by the way out, else the other). The owner's at the fire as ever; the rest go home
 */
export function lastCrew(crew: readonly { id: string; role: Role; place: number }[]): string[] {
  const packs = crew.find((m) => m.role === 'sous') ?? crew.find((m) => m.role === 'chef')
  const floor = crew.filter((m) => m.role === 'server').sort((a, b) => a.place - b.place)[0]
  return [packs, floor].flatMap((m) => (m ? [m.id] : []))
}
