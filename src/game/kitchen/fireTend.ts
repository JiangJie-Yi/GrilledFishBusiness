/**
 * The fire kept by the third cook (三廚, the owner's: a robata's kitchen split three ways). Each moment the grill looks at its fire and does
 * one of these: asks the third cook for charcoal (the fire's low) or water (it's run too hot a while), waits for what it asked for, drops a
 * handful of charcoal in itself (no one to send, or the one sent away too long with the fire nearly out), or nothing.
 */
import { OPEN_AT } from '@/game/world/hours'
export type FireAsk = null | 'coal' | 'water'
export type FireCall = 'ask-coal' | 'ask-water' | 'drop-coal' | 'wait' | 'none'

/** below this (0..1) the fire wants charcoal */
export const FIRE_LOW = 0.35
/** with this many skewers on the fire or waiting for it the kitchen's busy, and keeps its fire up: charcoal on once it's under BUSY_LOW (item
 * 207: let fall to 0.35 all evening, it ran at half its strength, and everything took twice as long) */
export const BUSY_AT = 4
export const BUSY_LOW = 0.62
/** how low the fire's let go before charcoal goes on, as busy as the kitchen is (`load`: the skewers on it or waiting for it) */
export const fireLow = (load: number) => (load >= BUSY_AT ? BUSY_LOW : FIRE_LOW)
/**
 * (item 1858) the evening's fire lit before the doors open, as a grill shop's is: from LIGHT_AT the owner lays it himself, a stick at a time, up to LIT (over what a busy
 * kitchen keeps it at, so nobody's called to it as the first orders come). Lit only as the doors opened, its first charcoal took the only cook four parts in ten of the
 * first hour, and those sat down by seven waited two of the game's hours for a bite. `minute`: of the day; `crew`: people coming in tonight (a new shop's fire is the
 * player's own to light); `done`: it's been up to LIT today already. How high to lay it now, 0 for nothing to do. (Item 2025) `made`: he's got its bed ready for tonight already: built up on
 * it there and then, the one job on from the other; lit from LIGHT_AT all the same
 */
// (item 1943: from twenty past three on, ten of the game's minutes sooner than it was: charcoal has to be set alight now, and what's laid on it after takes a while to catch)
export const LIGHT_AT = OPEN_AT - 70, LIT = BUSY_LOW + 0.04
export const lightTo = (s: { minute: number; crew: boolean; fire: number; done: boolean; made?: boolean }) => (s.crew && !s.done && (s.made || s.minute >= LIGHT_AT) && s.fire < LIT ? LIT : 0)
/**
 * (item 1943, the owner's 「木炭放下去，連噴燈都沒用就燃了?」) charcoal doesn't light itself: what the owner does about the evening's fire next (`to`, lightTo's). He lays KINDLING
 * sticks first, the way they're to lie, black as they are (enough of them on one another that the flame on the middle sets off the rest); then takes the torch to them; and once
 * any of it's red the rest go on over it, and catch of themselves. `laid`: the sticks on the bed; `red`: how many of them burn; `more`: any charcoal left to lay. What's been laid
 * is lit though it's enough already (the player laid it), or there's no more to be had; not again once the doors have opened (the kitchen's own then, open: kitchen/torch)
 */
export const KINDLING = 18
/** ... and this many are enough: he doesn't go for another portion of it (six at the least: coalPile's COAL_PER_ADD) for the few that are short */
export const KINDLED_BY = KINDLING - 4
export type LightStep = 'none' | 'lay' | 'torch'
// (item 2025: `bed` false: the hearth's bed is being made for the day (./hearthPrep), dug up or not combed yet: none goes on it till it is; `made`: he's just done that: it's built up at once,
// and stands there black till LIGHT_AT. A fire burning on it before that's the player's: none put on it)
export const lightStep = (s: { minute: number; crew: boolean; to: number; laid: number; red: number; more: boolean; bed?: boolean; made?: boolean }): LightStep => {
  if (s.bed === false) return 'none'
  const time = s.minute >= LIGHT_AT
  if (s.red > 0) return time && s.to && s.more ? 'lay' : 'none'
  if (!s.crew || !(time || s.made)) return 'none'
  if (s.laid >= KINDLED_BY || (s.laid > 0 && !(s.to && s.more))) return time && (s.to || s.minute < OPEN_AT) ? 'torch' : 'none'
  return s.to && s.more ? 'lay' : 'none'
}
/** ... and how long (s: the game's minutes) one of them takes him, the walk there and back in it; so with the hours before it gone by in one go (on to the next day: the clock
 * set on to 16:00), how many he'd have laid by then: they lie there black, the lighting of them still to come */
export const STICK_EACH_S = 1.9
export const laidBy = (minute: number) => Math.min(KINDLING, Math.max(0, Math.floor((minute - LIGHT_AT) / STICK_EACH_S)))
/** busy, how long the grill waits for the third cook's charcoal before it tosses a handful in itself (he's away on the rice, the bowls, the
 * plates: in a rush the fire sat at half strength waiting for him) */
export const BUSY_WAIT_S = 8
/** how fast what's on the fire cooks, by the fire's strength: barely on dying embers, and much faster as it's built up (a strong
 * binchotan fire grills fast: the owner's, item 207); about 1.3 at the half, 3.5 full. (Item 1943: over charcoal that isn't lit, not at all: it did, a quarter as fast) */
export const roastRate = (fire: number) => (0.25 + 1.25 * fire + 2.0 * fire * fire) * Math.min(1, Math.max(0, fire) / 0.1)
/** (item 1943) under this there's no cooking on it: nothing new's put on till it's caught */
export const FIRE_COLD = 0.06
/** below this it's nearly out */
export const FIRE_OUT = 0.12
/** (item 1837) the pace the kitchen's good for, to reckon by when what's not on yet will be done: the fire's as it burns now; let down a moment, whoever brings the
 * charcoal at something else, as it's kept (FIRE_LOW: charcoal's on its way); nearly out, by its embers, a while coming back as it is */
export const keptRate = (fire: number) => (fire < FIRE_OUT ? Math.max(0.1, roastRate(fire)) : roastRate(Math.max(fire, FIRE_LOW)))
/** past this for HOT_S seconds it's too hot: a splash of water */
export const HOT_AT = 0.9
export const HOT_S = 6
/** how long (seconds) the grill waits for charcoal asked for with the fire nearly out before it drops some in itself */
export const COAL_WAIT_S = 20
/** (item 1832) whether whoever's hired to keep the fire is waited for with the charcoal asked of them `askedFor` seconds ago, whatever they're at first:
 * it hardly burns down in that; all but out, no longer than COAL_COMES_S (they're not coming) */
export const COAL_COMES_S = 60
export const coalAwaited = (fire: number, askedFor: number) => fire >= FIRE_OUT || askedFor < COAL_COMES_S
/** and how pressed they are about it: the shop shut (the owner's own fish), at their ease; open with too little fire to cook on (as the doors open, it
 * hardly lit), the quickest they can; with it only under the mark a busy kitchen keeps it at (`low`: fireLow's), quicker than at their ease */
export type CoalPace = 'easy' | 'busy' | 'low'
export const coalPace = (open: boolean, fire: number, low: number): CoalPace => (!open ? 'easy' : fire < FIRE_LOW ? 'low' : low > FIRE_LOW ? 'busy' : 'easy')

/**
 * What the grill does about its fire now. `tender`: someone to send (the third cook walking, the shop open); `want`: what it's already
 * asked for; `hotFor`: how long (seconds) the fire's been past HOT_AT; `askedFor`: how long since it asked for charcoal; `coming`: someone's at the
 * charcoal now, or will be (item 1832: a stick at a time with the irons takes a while, and the fire hardly burns down in it): none's tossed in
 * over them.
 */
export function fireCall(s: { fire: number; tender: boolean; want: FireAsk; hotFor: number; askedFor: number; low?: number; coming?: boolean }): FireCall {
  // (`low`: how low it's let go before charcoal goes on (fireLow: higher when the kitchen's busy))
  const low = s.low ?? FIRE_LOW
  if (s.coming && s.fire < low && (s.want === 'coal' || !s.tender)) return 'wait'
  if (!s.tender) return s.fire < low ? 'drop-coal' : 'none'
  if (!s.want && s.hotFor > HOT_S) return 'ask-water'
  if (s.fire >= low) return 'none'
  // (asked and not come: the grill tosses it in itself, near out after COAL_WAIT_S; busy, under its mark after BUSY_WAIT_S)
  if (s.want === 'coal') return (s.fire < FIRE_OUT && s.askedFor > COAL_WAIT_S) || (low > FIRE_LOW && s.askedFor > BUSY_WAIT_S) ? 'drop-coal' : 'wait'
  return s.want ? 'wait' : 'ask-coal'
}

/**
 * (item 1858, the owner's 「把每位員工的效益最大化」) whether the charcoal's the owner's own to lay though there's someone to keep his fire: with no third cook in, the
 * second on his own (`lone`) has the orders to fetch and skewer as well, and the owner nothing to do till they come: with nothing on his fire nor waiting by it (`food`) and
 * free to go (`able`), nobody at it already (`taken`); once he's off for it (`out`) it stays his, but not with food waiting on a fire it can cook on (`low` not). Measured, whole nights: four parts in ten of the lone cook's first hour went
 * on the first charcoal, and the first orders lay 36 to 78 of the game's minutes in their stores
 */
export const ownersCoal = (s: { lone: boolean; out: boolean; able: boolean; food: number; taken: boolean; low: boolean }) =>
  s.lone && (s.food > 0 ? s.out && s.low : s.out || (s.able && !s.taken))
/**
 * (item 1858) how high the charcoal's wanted just now: being lit for the evening (`lighting`), LIT; the second cook on his own (`lone`) and it not the owner's to lay (`own`), only
 * a fire too low to cook on: kept up to a busy kitchen's, it had him at the irons half the first hour, with orders waiting on him in their stores (a fire of 0.45 takes a
 * skewer five of the game's minutes longer than one of 0.62; the orders waited fifty). Else fireLow's, by the skewers there are (`load`)
 */
export const coalMarkOf = (s: { lighting: boolean; lone: boolean; own: boolean; load: number }) => (s.lighting ? LIT : s.lone && !s.own ? FIRE_LOW : fireLow(s.load))

/** (item 1832) how long (seconds) the owner, wanted for the charcoal himself, lets his fire clear to go for it: what's on it's done in that; still not clear
 * (the fire all but out, cooking a quarter as fast; a potato in the ash), he throws a handful in from where he stands */
export const clearWait = (fire: number) => (fire < FIRE_OUT ? COAL_WAIT_S : COAL_COMES_S)
/**
 * (item 1832) what the fire wanting charcoal comes to in one round of the grill's (`call`, fireCall's): `full`, no room in the bed for any; `out`, none
 * left; `cook`, asked of whoever keeps it; `owner`, with nobody to keep it, asked of the owner himself (`able`: he could leave his fire for it), `waited`
 * seconds ago by now; `toss`, a handful thrown in from where he stands; `away`, he's not by it (`there`) to
 */
export type CoalStep = 'full' | 'out' | 'cook' | 'owner' | 'toss' | 'away'
export const coalStep = (call: 'ask-coal' | 'drop-coal', s: { room: boolean; left: number; able: boolean; there: boolean; fire: number; waited: number }): CoalStep =>
  (!s.room ? 'full' : s.left < 1 ? 'out' : call === 'ask-coal' ? 'cook' : s.able && s.waited < clearWait(s.fire) ? 'owner' : s.there ? 'toss' : 'away')
/** whether that's all the grill does in the round: only the handful thrown in is. For the rest it goes on, and what's on the fire is taken off, turned and
 * seasoned as ever. (It stopped at each of them: nobody left to keep the fire, what was on it stayed on, the owner waiting for it to be clear before he went) */
export const coalTakesRound = (step: CoalStep) => step === 'toss'

/**
 * (item 1832) how it stands with the owner asked for the charcoal himself (`asked`): `no`, nothing of it (not `able` to, or somebody else is at it or on their
 * way, `other`): the kitchen goes on as ever, and whoever else may go for it goes; `clear`, his fire let clear first: nothing new put on it, what's on it
 * (`over`) seen to as ever (shut (`open` not), it's his own fish: he goes with it on); `go`, off he goes. `hands`: something in them, or wanted of them first
 */
export type OwnerCoal = 'no' | 'clear' | 'go'
export const ownerCoal = (s: { asked: boolean; able: boolean; other: boolean; open: boolean; over: number; hands: boolean }): OwnerCoal =>
  (!s.asked || !s.able || s.other ? 'no' : s.hands || (s.open && s.over > 0) ? 'clear' : 'go')
