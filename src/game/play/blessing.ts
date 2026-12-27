/**
 * (Item 2027, the owner's 「供酒效果改成，除了客源、來店外帶、電話外帶、外送平台 變多外(福度是微微的)，消費意願也會上升(這較有感)，店內氣氛也會變得比較好(這也較有感)，店家評價較容易拿到好評。然後取消扣掉
 * 1000，改成會扣掉店內的清酒1瓶。」) What Ebisu's blessing does for the shop for the three minutes it stands (game/play/omiki, from the golden light on): a little more of every kind of order;
 * those in at the time spend a good deal more; a warmer room, the customers and the staff both; and kinder words written of it. It was the customers half as many again, most with a dish more,
 * at NT$1,000 out of the till: with the stools full already that only had them all waiting longer for it, fewer of them served in a night (tests/bdd/blessNight). A bottle of the shop's own
 * sake now. Pure: who's in and what they do is the grill's (shops/grill/Roasting, GuestBar3D), the bottle's taking the shop's (dining/offeringBottle, app/domains/shopDay).
 */
import { STATION_GO } from '@/game/kitchen/sakeStand'

// ── a little more of everyone ──
/** how much oftener one comes, whichever way: to sit in, for a takeaway, on the phone, through a delivery app (one crowd for all of them, the gap before the next divided by it). A fifth, for
 * about a tenth more served: the stools, the kitchen and the two takeaways it takes at once let in no more (measured, tests/bdd/blessing) */
export const BLESS_MORE = 1.2

// ── they spend more ──
/** how likely each has a dish more than they'd have had, one at the most: of those sat in, only who'll eat it up (game/guests/leftovers' eatsUp: a child's had enough, and it'd be scraped into the
 * bin); less for a takeaway */
export const BLESS_DISH = 0.4, BLESS_DISH_AWAY = 0.25
/** how much more the dearer dish draws them: its price (no more than it's worth, game/money/economy's fairPrice) to this power, times its own pull (as game/guests/tastes' `pay` has it for those
 * who don't mind the price); less for a takeaway, no fish before anything else on that one (game/kitchen/orderPick's mainPull) to hold it down */
export const BLESS_DEAR = 0.4, BLESS_DEAR_AWAY = 0.22
export const blessPull = (on: boolean, price: number, seated = true) => (on && price > 0 ? (price / 100) ** (seated ? BLESS_DEAR : BLESS_DEAR_AWAY) : 1)
/** a dish more or none, by a roll (0..1): `room`, whether they'll eat it up */
export const blessDish = (on: boolean, roll: number, seated = true, room = true) => (on && (room || !seated) && roll < (seated ? BLESS_DISH : BLESS_DISH_AWAY) ? 1 : 0)
/** how much likelier each is to ask for another bowl of rice, to have a tokkuri with it, and to be off to the fridge for a drink */
export const BLESS_AGAIN = 1.5, BLESS_SAKE = 2, BLESS_THIRST = 1.5

// ── a warmer room ──
/** of a wait under the blessing, how much isn't felt: the customers' patience goes three quarters as fast. Off what they've waited, not onto how long they'd wait: nobody's patience jumps as it
 * comes on, nor are they all up and off at once as it ends */
export const BLESS_EASE = 0.25
/** the stretches of the shop's own clock (s) a blessing's been on for, the latest last; `to` moved on while it stands */
export type BlessSpan = { from: number; to: number }
/** how many are kept: a wait is an hour or two of the shop's, a blessing three at the usual speed */
const SPANS = 6
/** the clock's come to `now`, the blessing `on` or not, `was` it a moment ago: the one it's in carried on (or ended now), a new one begun, or nothing. The clock gone back (another shop's, a new one), all let go */
export function blessTick(spans: BlessSpan[], now: number, on: boolean, was: boolean) {
  if (spans.length && now < spans[spans.length - 1].to) spans.length = 0
  if (was && spans.length) spans[spans.length - 1].to = now
  else if (on) { spans.push({ from: now, to: now }); if (spans.length > SPANS) spans.shift() }
}
/** how much of the time from `since` to `now` a blessing's been on (s) */
export function blessedFor(spans: readonly BlessSpan[], since: number, now: number) {
  let n = 0
  for (let i = 0; i < spans.length; i++) n += Math.max(0, Math.min(now, spans[i].to) - Math.max(since, spans[i].from))
  return n
}
/** how much of a wait since `since` isn't felt (s) */
export const blessEased = (spans: readonly BlessSpan[], since: number, now: number) => BLESS_EASE * blessedFor(spans, since, now)
/** the staff: how much brisker about their work, how much slower to tire, how much oftener humming at it; and how much warmer the air among them (game/staff/affinity's atmosphere, 0..100) */
export const BLESS_PACE = 1.12, BLESS_TIRE = 0.75, BLESS_HUMS = 2.5, BLESS_AIR = 15
/** all of what's so many times as much while it stands (`on`); as ever, without it */
const ON = { again: BLESS_AGAIN, sake: BLESS_SAKE, thirst: BLESS_THIRST, pace: BLESS_PACE, tire: BLESS_TIRE, hums: BLESS_HUMS }, OFF: typeof ON = { again: 1, sake: 1, thirst: 1, pace: 1, tire: 1, hums: 1 }
export const blessBuffs = (on: boolean) => (on ? ON : OFF)
/** two who came in together have more to say to each other (game/guests/pairTalk): the wait till the next of it so much of the usual, so many more in a visit */
export const BLESS_TALK = { gap: 0.5, more: 4 }
/** a pair's drinks up to each other once more while it stands (game/guests/motionCues' toast), so long after the light sprang out (ms) and so much more from one pair to the next, not all at
 * once: by the lower of their ids */
const TOAST_FROM = 5500, TOAST_APART = 2700
export const blessToast = (id: number) => TOAST_FROM + (Math.abs(id) % 7) * TOAST_APART
/** as the light springs, how many of those sat look up at the shrine, one after another (ms apart): the first with their hands together, one with a word */
export const BLESS_LOOKS = 3, BLESS_LOOK_GAP = 420
/** then every so often someone sat glad of it: a laugh, a nod, a lift of their drink (ms) */
export const BLESS_GLAD = [3500, 6500] as const

// ── kinder words ──
/** under it at least this long (the shop's s) and something eaten, the visit's a blessed one (reputation's `blessed`) */
export const BLESSED_AT = 5
/** what it's worth to how satisfied they leave, and to each side of their review (0..100) */
export const BLESS_WORTH = 6
/** how much likelier they are to write it up, having eaten well; and having something against it */
export const BLESS_PRAISE = 1.6, BLESS_GRUDGE = 0.5

// ── the bottle ──
/** where the shop's sake stands: the drinks' fridges (bottles), the back kept for them (bottles), the kitchen's own in stock (tokkuri, poured from big bottles of STATION_GO; below 0, not known) */
export type SakeLeft = { fridge: number; back: number; larder: number }
export type BottleFrom = keyof SakeLeft
/** where the bottle offered comes from: a fridge, else the back, else a whole big one of the kitchen's; null, none left */
export const bottleFor = (s: SakeLeft): BottleFrom | null => (s.fridge > 0 ? 'fridge' : s.back > 0 ? 'back' : s.larder >= STATION_GO ? 'larder' : null)
/** how many there are to offer in all */
export const bottlesLeft = (s: SakeLeft) => Math.max(0, s.fridge) + Math.max(0, s.back) + Math.max(0, Math.floor(s.larder / STATION_GO))
