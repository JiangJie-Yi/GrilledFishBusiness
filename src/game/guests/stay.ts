import type { GuestView } from '@/game/types'

/**
 * How long a customer sits (item 207, the owner's, 2026-11-16: 「是否有客人站位置太久，需制定用餐時間」): a sitting is STAY_MAX of the shop's
 * minutes, as an izakaya keeps its seats to a time; at it, they pay for what they've had and go, what never came given back.
 */
export const STAY_MAX = 100
/** whether one sat down at `since` (the shop's minutes) has had their time by `now` */
export const overstayed = (since: number, now: number) => now - since >= STAY_MAX
/**
 * (item 630, the owner's 「客人很容易等太久……很容易浪費食材」) How long one who's had a dish waits for the next with nothing before them (the
 * shop's minutes, after the last is eaten, EAT_MINUTES): it was 25, and those who'd been served got up while the rest of what they'd ordered
 * was still on the fire (different stores fetched apart, grilled 11 to 41 minutes, a server's trip each): the most refunded of all, and what
 * came off for them eaten by the staff. Food comes to a counter in waves; one who's eating and drinking waits on the next
 */
export const NEXT_WAIT = 40
export const EAT_MINUTES = 8
/** whether one who began their last dish at `lastAte` (the shop's minutes) has given up on the next by `now` */
export const gaveUpOnNext = (lastAte: number, now: number) => now - lastAte > NEXT_WAIT + EAT_MINUTES
/**
 * (items 1005 and its own, the Tester window's 874 and 877) Whether one who'd go now (given up on the next, sat their time out, hurried out
 * at closing) stays a little: for something of theirs set down and not yet taken (a dish, their bowls, a tokkuri) or a side they're eating,
 * always, to eat it; for something still on its way to them (made, at the counter or carried), HOLD_MAX at most past when they'd have gone
 * (`heldFor`, the shop's minutes): a tokkuri set down the minute its customer was sent off, then, held for it, they left the minute a soup
 * that had stood 44 minutes at the counter was set down, 35 minutes on, uneaten
 */
export const HOLD_MAX = 20
export const holdsOn = (s: { setDown: boolean; eatingSide: boolean; coming: boolean; heldFor: number }) =>
  s.setDown || s.eatingSide || (s.coming && s.heldFor < HOLD_MAX)
/**
 * (item 1454) Whether one who's been served all they ordered has eaten it: nothing off the fire half eaten before them (`biting`), and their side (a dish
 * from the stove, their rice, their soup) eaten, which lasts them till `sideUntil` (the shop's minutes)
 */
export const ateAll = (s: { biting: boolean; sideUntil?: number }, now: number) => !s.biting && (s.sideUntil ?? 0) <= now
/**
 * What the bar's told of a customer: done once they've eaten it all, eating till then. Told as the last of it was set down, they wiped their mouth and
 * were up 2 to 6 minutes after it came: an omurice left there untouched, a fish going on being bitten with no one at it
 */
export const seenState = (state: GuestView['state'], ate: boolean): GuestView['state'] => state === 'done' && !ate ? 'eating' : state
/** (item 1842) whether they're at their meal yet, waiting on it or eating: what comes for them after that isn't brought to them any more */
export const atMeal = (state: GuestView['state']) => state === 'waiting' || state === 'eating'
/**
 * (item 1530, the owner's 「這邊有Bug，剛剛客人去拿飲料，食物卻正在被吃」) A customer eats only while they're sat on their stool: off it (gone to the
 * fridge for a drink, to the toilet) what's before them waits as it is till they're back. How far into a piece they are (`eat`, 0..1) after
 * `dt` more of a whole piece's `secs`
 */
export const eatenAfter = (eat: number, dt: number, secs: number, away: boolean) => (away ? eat : Math.min(1, eat + dt / secs))
/** (item 1530) and their rice and soup, eaten down by the real time since each was set at their place (`at`, the page's ms; SideBowls'
 * leftOf, at the game's speed): that time held while they're away, the bowl's set down as much later each frame they are. A frame's step
 * (`dt`, s) is the game's (the scene's clock runs at the game's `speed`): that over the speed of the real (at x2 it was held twice as long
 * as they were away, the bowls filled up again), none while the game stands still */
export const heldSince = (at: number, dt: number, speed: number) => (speed > 0 ? at + (dt * 1000) / speed : at)
