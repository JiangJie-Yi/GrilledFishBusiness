// (item 1972) The rice-ball counter as it is just now: set out for the evening or put away, how it's meant to be (game/service/counterCare has the rules) and whose job that is, who's at it
// and how far through (game/staff/counterRound's plan), and last night's rice balls on somebody's back. Drawn by kitchen/PrepCounter, which leaves its frame here for whoever's at it; gone
// about by a cook from their own place (roasting/careTrip) or the owner with none in (guestbar/ownerCare). Not kept with the game: by the hour, it's plain how it is.
import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { CARE_OWNER, careByItself, careFirst, CARE_WAITS, careWho, counterWants, endsFor, LIFTED_S, potShut, SETTLE_S, tapWanted, type CareCook, type CounterState } from '@/game/service/counterCare'
import { careMan, carePlan, endBy, endPlan, tapPlan, type CarePlan } from '@/game/staff/counterRound'
import { heatNow } from '@/game/kitchen/soup'
import { SHOP } from '@/game/world/shopState'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import { bossAway, BOWLS, ONIGIRI_TRAY, PREP_TRAY, SOUP, SOUP_HAND, SOUP_LID } from '@/shops/grill/bar'
import { counterSound } from '@/shops/grill/sounds/counterSound'
import { GAS, soupWants, turnsTap } from './gasState'
import { soupLeft, soupStale, soupTick, tipsSoup } from './soupStore'

export const CARE = keep(import.meta.hot, 'CARE', {
  /** set out (true) or put away; null before the first look at it */
  out: null as boolean | null,
  /** how it's meant to be and isn't yet (null: it's as it should be), whose job that is, and since when nobody's been at it */
  to: null as CounterState | null, whose: '', since: 0,
  /** who's at it or on their way to it, and when they last said so: gone without a word, they've let go of it. By its own clock (s of the game): the frames there've been */
  by: '', at: -1e9, clock: 0,
  /** the round under way (null: none), how far into it, how many of its sounds have been heard */
  plan: null as CarePlan | null, t: 0, heard: 0,
  /** the cooks in at their places, when each last said so; whether there were any tonight */
  cooks: new Map<string, CareCook & { at: number }>(), hadCooks: false, wasOpen: false,
  /** when the kitchen last said nothing more's to come out of it tonight; when the shop was last not being left; the game's minutes at the last look, when hours were
   * last skipped over (the page opened) */
  doneAt: -1e9, leftAt: 0, minute: -1, skippedAt: 0,
  /** the rice balls left over, tied up at the back of whoever's taking them home */
  tied: null as { who: string; n: number } | null,
  /** what they were made of off the stock, and into the books (the app's): so many, who (null: the owner; none said, nobody seen to) */
  onTake: null as ((n: number, who: string | null | undefined) => void) | null,
  /** the case's lid lifted by somebody's hand with no round on (0..1), said each frame of it */
  lid: 0, lidAt: -1e9,
  /** the rice balls out of the case and in somebody's hands yet (x, y, z, its turn: the counter's frame), how many, said each frame of it; whoever's making things at it just now */
  held: [] as number[][], heldN: 0, heldAt: -1e9, plates: '',
  /** the owner's figure out for his round to it (guestbar/ownerCare) */
  walker: null as THREE.Object3D | null,
  /** the counter as it's drawn (its own frame), and all of it put where the plan has it now (`o`: the figure at it, stood where it is) */
  group: null as THREE.Object3D | null, pose: null as ((o: THREE.Object3D) => void) | null,
  /** how far the cold cupboard's door is in the hand that has hold of it (rad); -1: nobody's taken hold of it */
  door: -1,
  /** (item 2003) the same of the left door of the soup's cupboard, the gas cock in it; and since when that's been shut with the soup to be on the fire */
  gasDoor: -1, tapSince: 0,
  /** (item 1989) the fryer's oil covered just now, its cover on it or on its way (kitchen/Stove's Fryer says, each frame); since when that's been off it by a click of the player's in the shut shop
   * (its clock's; long ago: it isn't) */
  covered: false, liftedAt: -1e9,
  /** the fryer and the soup's pot, each drawn by its own, put where the round has them (counterWork, by `pose`) */
  poses: new Set<() => void>(),
  /** how many rounds there've been since the page opened (a dev's, a probe's) */
  rounds: 0,
})
/** the two cupboards under it, the warming counter's (Decor's Warmer, which says all of it): how far each one's door is open (0..1), the cold one's door itself, for the hand on it in the
 * same moment, and their lamp's light on what's kept in them (none: it's off) */
export const CUPBOARDS = keep(import.meta.hot, 'CUPBOARDS', { dry: 0, cold: 0, /** (item 2003) the soup's, either door of it; its left one, the gas cock behind it */ soup: 0, gas: 0, gasDoor: null as THREE.Object3D | null, door: null as THREE.Object3D | null, glow: new THREE.Color(0, 0, 0) })
/** how far its door's swung as the Warmer keeps it (0..1, eased at both ends as it's drawn), for so far open (its whole way 1) in the hand */
export const swungFor = (open: number) => 0.5 - Math.sin(Math.asin(1 - 2 * Math.max(0, Math.min(1, open))) / 3)
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __care: CARE })

const LET_GO_S = 0.7, DONE_S = 3
/** the clock on by more than this in a frame: the hours were skipped over (the game's minutes) */
const SKIPPED_MIN = 20
/** the cook it's waiting for kept in at the shop's leaving so long at the most, not yet at it (s) */
const KEEP_S = 25
const lately = (at: number, within = LET_GO_S) => CARE.clock - at < within
const AT = new THREE.Vector3(), STOOD = [0, 0, 0, 0, 0]

export const careAt = () => (CARE.by && lately(CARE.at) ? CARE.by : '')
/** `who`'s at it, or on their way (said each frame they are): false if somebody else is */
export function takesCounter(who: string) {
  const by = careAt()
  if (by && by !== who) return false
  CARE.by = who
  CARE.at = CARE.clock
  return true
}
export const leavesCounter = (who: string) => { if (CARE.by === who && !CARE.plan) CARE.by = '' }
/** set out, and nobody putting it away or setting it out, nor anybody but `who` at it: what's made at it can be */
export const counterReady = (who = '') => CARE.out === true && !CARE.plan && (careAt() || who) === who
/** what whoever plates does at it (GuestBar3D's phases of theirs), and on their way to it */
export const AT_PREP: ReadonlySet<string> = new Set(['toShape', 'caseUp', 'shape', 'caseShut', 'toGrate', 'grate', 'toPrep', 'prepCut'])
/** whoever plates and cooks for the open shop, said each frame: at it or on their way there (`at`), so that nobody else comes to it, or not */
export function platesAt(who: string, at: boolean) {
  if (at) { if (takesCounter(who)) CARE.plates = who } else if (CARE.plates) { leavesCounter(CARE.plates); CARE.plates = '' }
}

/** a cook in, said each frame they are: at their place with nothing else to do (`free`), or off at something */
export function cookIn(id: string, third: boolean, free: boolean) {
  const c = CARE.cooks.get(id)
  if (c) { c.third = third; c.free = free; c.at = CARE.clock } else CARE.cooks.set(id, { id, third, free, at: CARE.clock })
}
/** (item 1965) the owner there to put it away as the shop closes, the only cook in out on the floor: not if he hasn't come to it in all this time (s) */
const OWNER_COMES = 30
const ownerCares = () => SHOP.open && !bossAway() && CARE.clock - CARE.since < OWNER_COMES
const IN: CareCook[] = []
const cooksIn = () => { IN.length = 0; for (const c of CARE.cooks.values()) if (lately(c.at)) IN.push(c); return IN }
/** nothing more to come out of the kitchen tonight (GuestBar3D: whoever plates found nothing left to) */
export const kitchenDone = () => { CARE.doneAt = CARE.clock }
/** (item 1989) somebody's still to have a bowl of the soup */
const soupAsked = () => BOWLS.want.some((x) => x.soup)

/** whether it's `who`'s to see to just now, and nobody else at it */
export const careFor = (who: string) => CARE.to !== null && !CARE.plan && CARE.whose === who && (careAt() || who) === who
/** the shop being left with it not put away yet: whoever's at it, or whose job it is, stays for it; and (item 1989) the only cook just back from lending the floor a hand, whom nobody had down as
 * in meanwhile */
export function careKeeps(id: string) {
  if (!SHOP.leaving || CARE.out === false) return false
  if (careAt()) return careAt() === id
  const whose = careWho('away', cooksIn(), ownerCares())
  return (whose === id || whose === CARE_OWNER) && lately(CARE.leftAt, KEEP_S)
}
/** (item 1989) it's for the only cook in (`who`) to put away first, the kitchen done, the floor's closing up after (GuestBar3D's closeBar, theirs only with nothing more to come); (item 1965) not with
 * the owner to see to it, his fire done with: the floor's where they're wanted */
export const counterFirst = (who: string) =>
  careFirst({ out: CARE.out === true, taken: !!CARE.plan || (careAt() || who) !== who || (CARE.to === 'away' && CARE.whose === CARE_OWNER), soupAsked: soupAsked(), leaving: SHOP.leaving, kept: lately(CARE.leftAt, KEEP_S) })

/** shut, his going up for the night waits for it, his to put away (no longer than it takes to be seen to by itself) */
export const careHolds = () => CARE.to === 'away' && CARE.whose === CARE_OWNER && !SHOP.open

// ---- (item 1989) the fryer and the soup's pot, shut and opened with it
/** the fryer's cover taken off by the player's own hand, the shop shut */
export const coverLifted = () => lately(CARE.liftedAt, LIFTED_S)
/** set out, or somebody at that */
export const counterOut = () => CARE.out !== false || (!!CARE.plan && !CARE.plan.away)
/** the pot shut for the night: its lid right over it, its ladle on that */
export const potIsShut = () => potShut({ out: counterOut(), soup: soupLeft(), lidOff: SOUP_LID.open })
/** nothing in the way of something being fried: no cover on the oil (nor on its way off it: Stove's says), nor anybody at putting it away for the night. Set out, the cover's off first, the rest of the
 * counter after: with that still under way as the doors opened, the first thing to be fried waited 24 minutes for it */
export const fryerOpen = () => !CARE.covered && !(CARE.plan?.away && CARE.plan.ends.fryer)
/** somebody's at the pot, putting it away or getting it ready: nobody else touches it, nor its ladle */
export const potInHand = () => !!CARE.plan && CARE.plan.ends.pot && endBy(CARE.plan, CARE.t, 'pot') === 0.5
/** it's there to make soup in: not still shut from last night, the round to set the counter out not come to it yet, nor in anybody's hands */
export const potOpen = () => !CARE.plan?.ends.pot || endBy(CARE.plan, CARE.t, 'pot') === 0
/** the sounds of a plan from the `heard`th on that have come by `t` of it, where whoever's at it stands; how many by then */
function sounds(p: CarePlan, heard: number, t: number): number {
  while (heard < p.heard.length && t >= p.heard[heard][0]) {
    const s = p.heard[heard++][1]
    if (CARE.group) counterSound(CARE.group.localToWorld(AT.set(careMan(p, t, STOOD)[1], 1, 0.4)), s)
  }
  return heard
}
/** one of the two (the fryer, the pot) from its day's look to its night's and back: with somebody at it as the round has it (`plan`, so far into it `t`), else by itself, once as quick again: a
 * click of the player's with nobody in; simply so with the counter seen to by nobody, or the hours skipped over */
export type EndState = { shut: boolean | null; out: boolean | null; plan: CarePlan | null; t: number; self: boolean; at: number; heard: number }
export const newEnd = (): EndState => ({ shut: null, out: null, plan: null, t: 0, self: false, at: 0, heard: 0 })
const BY_ITSELF = 2
/** a frame of it, meant to be shut or not (`want`): how it is, as endBy has it */
export function endNow(E: EndState, which: 'pot' | 'fryer', want: boolean): 0 | 0.5 | 1 {
  const p = CARE.plan
  if (p?.ends[which]) { E.plan = p; E.t = CARE.t; E.self = false; E.shut = p.away } else {
    if (!E.self) E.plan = null
    if (E.shut !== want) {
      E.self = E.shut !== null && CARE.out === E.out && !lately(CARE.skippedAt, SETTLE_S)
      E.plan = E.self ? endPlan(which === 'fryer', want) : null
      E.at = CARE.clock; E.heard = 0; E.shut = want
    }
    if (E.self) {
      E.t = (CARE.clock - E.at) * BY_ITSELF
      E.heard = sounds(E.plan!, E.heard, E.t)
      if (E.t >= E.plan!.lasts) { E.self = false; E.plan = null }
    }
  }
  E.out = CARE.out
  return E.plan ? endBy(E.plan, E.t, which) as 0 | 0.5 | 1 : E.shut ? 1 : 0
}
/** all there is to do at it just now, for whoever's to: the same for where they're to stand as they start on it (counterWork's careStart) */
export const careNext = (): CarePlan => {
  const away = CARE.to !== 'out', over = soupStale()
  // (item 2003: set out already, there's only the soup's gas to open again)
  if (!away && CARE.out) return tapPlan(CUPBOARDS.gas > 0.5)
  return carePlan(away, ONIGIRI_TRAY.n, PREP_TRAY, endsFor(away, { soup: Math.ceil(soupLeft()), over, oil: GAS.oil.at, covered: CARE.covered, shut: potIsShut(), tap: GAS.tap, fire: !over && soupWants() }))
}

/** the rice balls left over taken by `who` (none said: nobody seen to) */
function takesHome(who: string | undefined, n: number) {
  if (who) CARE.tied = { who, n }
  ONIGIRI_TRAY.n = 0
  CARE.onTake?.(n, who === CARE_OWNER ? null : who)
}
/** it's as it was meant to be */
function settled(to: CounterState) {
  if (to === 'away' && ONIGIRI_TRAY.n > 0) takesHome(undefined, ONIGIRI_TRAY.n)
  if (to === 'away' && soupStale()) tipsSoup()
  CARE.liftedAt = -1e9
  // (nor its ring left burning under an empty pot, turned on by hand)
  if (to === 'away' && soupLeft() <= 0) SOUP.heat = 'auto'
  // (item 2003: the soup's gas with it: open for the evening, shut off for the night, but for a pot that's to be on the fire yet)
  if (to === 'out' || !soupWants()) turnsTap(to === 'out')
  CARE.out = to === 'out'
  CARE.to = null
  CARE.plan = null
  CARE.by = ''
  CARE.door = CARE.gasDoor = -1
}

/** they're stood at it: all they're to do there; null with nothing to, or somebody else at it */
export function careBegins(who: string): CarePlan | null {
  if (!CARE.to || CARE.plan || !takesCounter(who)) return null
  // (last night's cloth long put by)
  CARE.tied = null
  CARE.plan = careNext()
  CARE.t = CARE.heard = 0
  CARE.door = CARE.gasDoor = -1
  CARE.rounds++
  return CARE.plan
}
/** `dt` s on with it (their own pace's); false once it's done, or they've been taken off it */
export function careGoes(who: string, dt: number): boolean {
  const p = CARE.plan
  if (!p || !takesCounter(who)) return false
  const had = potInHand()
  CARE.t += dt
  CARE.heard = sounds(p, CARE.heard, CARE.t)
  if (p.n > 0 && !CARE.tied && CARE.t >= p.back[0]) takesHome(who, p.n)
  // (item 1989: at the pot: the player's ladle and bowl put by, its lid let down; its gas off; what was left in it gone)
  if (!had && potInHand()) { SOUP_HAND.clear++; SOUP_LID.open = false }
  if (CARE.t >= p.gas && SOUP.heat !== 0 && soupLeft() > 0) SOUP.heat = 0
  if (CARE.t >= p.soup[1] && soupLeft() > 0) { tipsSoup(); SOUP.heat = 'auto' }
  if (CARE.t >= p.cock) turnsTap(!p.away)
  if (CARE.t < p.lasts) return true
  settled(p.away ? 'away' : 'out')
  return false
}

/** a frame of it: what's to be done with it, and whose that is; with nobody to, or no time to have, simply done */
export function careTick(dt: number) {
  CARE.clock += dt
  const now = minutesNow(), skipped = CARE.minute >= 0 && Math.abs(now - CARE.minute) > SKIPPED_MIN, open = SHOP.open
  CARE.minute = now
  // (hours on, whoever had last night's rice balls has them home, or eaten)
  if (skipped) { CARE.skippedAt = CARE.clock; CARE.tied = null }
  if (!SHOP.leaving) CARE.leftAt = CARE.clock
  const cooks = cooksIn()
  if (open) { if (!CARE.wasOpen) CARE.hadCooks = false; if (cooks.length) CARE.hadCooks = true }
  CARE.wasOpen = open
  if (CARE.out === null) CARE.out = open
  soupTick()
  // (whoever was at it gone without a word: finished for them)
  if (CARE.plan && (skipped || !careAt())) settled(CARE.plan.away ? 'away' : 'out')
  // (item 1989: nothing more to come while somebody's still to have a bowl of the soup)
  const done = lately(CARE.doneAt, DONE_S) && !soupAsked()
  const want = counterWants({ open, closing: SHOP.closing, leaving: SHOP.leaving, done, cooks: cooks.length, minute: getClock().minute })
  CARE.to = want === null || (want === 'out') === CARE.out ? null : want
  // (item 2003: nothing to do with it, but the gas shut off under a soup that's to be on the fire: that's for whoever's free, and with nobody free opened all the same, the soup not kept waiting)
  const tap = CARE.to === null && tapWanted({ open, leaving: SHOP.leaving, out: CARE.out, tap: GAS.tap, fire: heatNow(SOUP.heat, SOUP.pot) > 0 })
  if (tap) CARE.to = 'out'
  if (!tap || CARE.plan) CARE.tapSince = CARE.clock
  else if (CARE.clock - CARE.tapSince > CARE_WAITS.tap) turnsTap(true)
  CARE.whose = CARE.to ? careAt() || careWho(CARE.to, cooks, ownerCares()) : ''
  if (!CARE.to || careAt()) CARE.since = CARE.clock
  // (the night's shutting waits for whoever's at it, as for one at a drink of their own)
  if (CARE.plan && SHOP.leaving) SHOP.sipAt = performance.now()
  if (CARE.to && !tap && !CARE.plan && careByItself({ to: CARE.to, open, skipped: lately(CARE.skippedAt, SETTLE_S), hadCooks: CARE.hadCooks, waited: CARE.clock - CARE.since })) settled(CARE.to)
  // (a pot the owner put on for an evening the shop never opened for)
  if (!open && CARE.out === false && !CARE.plan && soupStale()) { tipsSoup(); SOUP.heat = 'auto' }
}

/** the case's lid held up so far by somebody's hand this frame (heard as it comes to lie on the roof, and down on its frame) */
export function holdsLid(k: number) {
  if (CARE.group && lidHeld() && ((k > 0.99 && CARE.lid <= 0.99) || (k < 0.01 && CARE.lid >= 0.01))) counterSound(CARE.group.localToWorld(AT.set(0.8, 1.2, 0.16)), 'glass')
  CARE.lid = k; CARE.lidAt = CARE.clock
}
export const lidHeld = () => lately(CARE.lidAt, 0.1)
/** so many of them out of it, in somebody's hands this frame */
export function holdsBalls(at: number[][], n: number) { CARE.held = at; CARE.heldN = n; CARE.heldAt = CARE.clock }
export const ballsHeld = () => (lately(CARE.heldAt, 0.1) ? CARE.heldN : 0)
