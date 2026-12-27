// (item 1972) The rice-ball counter as it is just now: set out for the evening or put away, how it's meant to be (game/service/counterCare has the rules) and whose job that is, who's at it
// and how far through (game/staff/counterRound's plan), and last night's rice balls on somebody's back. Drawn by kitchen/PrepCounter, which leaves its frame here for whoever's at it; gone
// about by a cook from their own place (roasting/careTrip) or the owner with none in (guestbar/ownerCare). Not kept with the game: by the hour, it's plain how it is.
import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { CARE_OWNER, careByItself, careWho, counterWants, SETTLE_S, type CareCook, type CounterState } from '@/game/service/counterCare'
import { carePlan, type CarePlan } from '@/game/staff/counterRound'
import { SHOP } from '@/game/world/shopState'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import { bossAway, ONIGIRI_TRAY, PREP_TRAY } from '@/shops/grill/bar'
import { counterSound } from '@/shops/grill/sounds/counterSound'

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
  /** how many rounds there've been since the page opened (a dev's, a probe's) */
  rounds: 0,
})
/** the two cupboards under it, the warming counter's (Decor's Warmer, which says all of it): how far each one's door is open (0..1), the cold one's door itself, for the hand on it in the
 * same moment, and their lamp's light on what's kept in them (none: it's off) */
export const CUPBOARDS = keep(import.meta.hot, 'CUPBOARDS', { dry: 0, cold: 0, door: null as THREE.Object3D | null, glow: new THREE.Color(0, 0, 0) })
/** how far its door's swung as the Warmer keeps it (0..1, eased at both ends as it's drawn), for so far open (its whole way 1) in the hand */
export const swungFor = (open: number) => 0.5 - Math.sin(Math.asin(1 - 2 * Math.max(0, Math.min(1, open))) / 3)
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __care: CARE })

const LET_GO_S = 0.7, DONE_S = 3
/** the clock on by more than this in a frame: the hours were skipped over (the game's minutes) */
const SKIPPED_MIN = 20
/** the cook it's waiting for kept in at the shop's leaving so long at the most, not yet at it (s) */
const KEEP_S = 25
const lately = (at: number, within = LET_GO_S) => CARE.clock - at < within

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

/** whether it's `who`'s to see to just now, and nobody else at it */
export const careFor = (who: string) => CARE.to !== null && !CARE.plan && CARE.whose === who && (careAt() || who) === who
/** the shop being left with it not put away yet: whoever's at it, or whose job it is, stays for it */
export const careKeeps = (id: string) => SHOP.leaving && CARE.out !== false && (careAt() === id || (!careAt() && careWho('away', cooksIn(), ownerCares()) === id && lately(CARE.leftAt, KEEP_S)))

/** shut, his going up for the night waits for it, his to put away (no longer than it takes to be seen to by itself) */
export const careHolds = () => CARE.to === 'away' && CARE.whose === CARE_OWNER && !SHOP.open

/** the rice balls left over taken by `who` (none said: nobody seen to) */
function takesHome(who: string | undefined, n: number) {
  if (who) CARE.tied = { who, n }
  ONIGIRI_TRAY.n = 0
  CARE.onTake?.(n, who === CARE_OWNER ? null : who)
}
/** it's as it was meant to be */
function settled(to: CounterState) {
  if (to === 'away' && ONIGIRI_TRAY.n > 0) takesHome(undefined, ONIGIRI_TRAY.n)
  CARE.out = to === 'out'
  CARE.to = null
  CARE.plan = null
  CARE.by = ''
  CARE.door = -1
}

/** they're stood at it: all they're to do there; null with nothing to, or somebody else at it */
export function careBegins(who: string): CarePlan | null {
  if (!CARE.to || CARE.plan || !takesCounter(who)) return null
  const away = CARE.to === 'away'
  // (last night's cloth long put by)
  CARE.tied = null
  CARE.plan = carePlan(away, ONIGIRI_TRAY.n, PREP_TRAY)
  CARE.t = CARE.heard = 0
  CARE.door = -1
  CARE.rounds++
  return CARE.plan
}
const AT = new THREE.Vector3()
/** `dt` s on with it (their own pace's); false once it's done, or they've been taken off it */
export function careGoes(who: string, dt: number): boolean {
  const p = CARE.plan
  if (!p || !takesCounter(who)) return false
  CARE.t += dt
  while (CARE.heard < p.heard.length && CARE.t >= p.heard[CARE.heard][0]) {
    const s = p.heard[CARE.heard++][1]
    if (CARE.group) counterSound(CARE.group.localToWorld(AT.set(0.6, 1, 0.2)), s)
  }
  if (p.n > 0 && !CARE.tied && CARE.t >= p.back[0]) takesHome(who, p.n)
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
  // (whoever was at it gone without a word: finished for them)
  if (CARE.plan && (skipped || !careAt())) settled(CARE.plan.away ? 'away' : 'out')
  const want = counterWants({ open, closing: SHOP.closing, leaving: SHOP.leaving, done: lately(CARE.doneAt, DONE_S), cooks: cooks.length, minute: getClock().minute })
  CARE.to = want === null || (want === 'out') === CARE.out ? null : want
  CARE.whose = CARE.to ? careAt() || careWho(CARE.to, cooks, ownerCares()) : ''
  if (!CARE.to || careAt()) CARE.since = CARE.clock
  // (the night's shutting waits for whoever's at it, as for one at a drink of their own)
  if (CARE.plan && SHOP.leaving) SHOP.sipAt = performance.now()
  if (CARE.to && !CARE.plan && careByItself({ to: CARE.to, open, skipped: lately(CARE.skippedAt, SETTLE_S), hadCooks: CARE.hadCooks, waited: CARE.clock - CARE.since })) settled(CARE.to)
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
