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
 * (item 2037) What's to be done with what's been made for a customer, by where they are in the shop (GuestBar3D's phases): brought to them, at their place or off it at the toilet or the
 * fridge; kept at the counter, they're on their way in yet; put by, they've gone or are going. (Put by as well for one still in the doorway with their shoes half off: a hand roll or an
 * omelette made sooner than they'd sat was never asked for again, and they sat four hours over nothing and went off in a huff)
 */
export const madeFor = (phase: string | undefined): 'bring' | 'keep' | 'putBy' =>
  phase === 'sit' || phase?.startsWith('wc') ? 'bring' : phase === 'enter' ? 'keep' : 'putBy'
/**
 * (item 2037) Whether one sat at the bar has had their meal, as the kitchen tells it (`guest`, its own list): done; or not on it any more, having been (`listed`):
 * it keeps those done only till a dozen more have come (Roasting), and one kept on their stool longer than that (a grandfather waiting on his grandchild's
 * homework, the menu in their hands) was never told to get up: there till the shop broke up at half past six, their place gone all night
 */
export const mealOver = (guest: Pick<GuestView, 'state'> | undefined, listed: boolean) => (guest ? guest.state === 'done' : listed)
/** (item 2037) and how long, their meal over, whatever's in their hands keeps them (the shop's minutes: chopsticks not laid down, the menu not put back) before they're up all the same */
export const KEPT_MOST = 20
/**
 * (item 2037) What's begun on before one sat at their place, `sum` of it eaten so far (0..1 of each portion, added up), and since when it's been just that much: whether it's to be taken
 * as had, not a bite of it gone in STALL_MOST of the shop's minutes with them there. (Something kept their hands from it for good: they sat before it, and the shop with them, all night)
 */
export const STALL_MOST = 30
export type Stall = { sum: number; at: number }
export function stalls(seen: Map<number, Stall>, id: number, sum: number, now: number, away: boolean): boolean {
  const s = seen.get(id)
  if (!s) { seen.set(id, { sum, at: now }); return false }
  if (away || Math.abs(s.sum - sum) > 1e-6) { s.sum = sum; s.at = now; return false }
  if (now - s.at < STALL_MOST) return false
  seen.delete(id)
  return true
}
/**
 * (item 1530, the owner's 「這邊有Bug，剛剛客人去拿飲料，食物卻正在被吃」) A customer eats only while they're sat on their stool: off it (gone to the
 * fridge for a drink, to the toilet) what's before them waits as it is till they're back. How far into a piece they are (`eat`, 0..1) after
 * `dt` more of a whole piece's `secs`
 */
export const eatenAfter = (eat: number, dt: number, secs: number, away: boolean) => (away ? eat : Math.min(1, eat + dt / secs))
/**
 * (item 1947) Whether a portion set before a customer's theirs to eat: one they've begun on, till it's gone; or one still owed them (`ordered` of it, `had` so far).
 * It counts as had from its first mouthful, so all the while they ate it they were told of as having nothing before them: their hands stayed in their lap
 */
export const theirsToEat = (begun: boolean, ordered: number, had: number) => begun || ordered > had
/**
 * (item 1947) Till when what was last set at their place besides (their rice, their soup, a dish from the stove, at `setAt`) lasts them, reckoned at `now` (the
 * shop's seconds): till they've eaten it (`left`: some of it still to have, game/guests/meal's sidesLeft), SIDE_MOST at most; with nothing known of their meal
 * (undefined), `secs`. It was twelve seconds by the clock, whatever they'd had of it
 */
export const SIDE_MOST = 60
export const sideTill = (left: boolean | undefined, setAt: number, now: number, secs: number) =>
  left === undefined ? setAt + secs : now - setAt < 1 || (left && now - setAt < SIDE_MOST) ? now + 1 : now
