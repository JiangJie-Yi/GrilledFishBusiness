// (item 2025) The hearth as it stands just now: its salt, dot by dot (game/kitchen/saltField: what each tool taken to it has left), the pipe in the middle of it, the guard before the customers;
// how worn the fire's left it since he last saw to it, and, of an afternoon, how far he's got with that (game/kitchen/hearthPrep has what, and for how long; staff/hearthRound how he does it).
// Drawn by roasting/hearthBed and roasting/hearthTools, worked by whoever walks him there (guestbar/hearthTrip). A module of its own that imports little.
import type * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { keepsInSave } from '@/game/system/savePoint'
import type { HearthStep } from '@/data/hearthText'
import { KINDLING, LIGHT_AT } from '@/game/kitchen/fireTend'
import { bagsBy, bedAt, FULL_LAST, hearthBy, hearthDue, lastDue, LIT_BY, planHearth, playersFire, PREP_FROM, QUICK_LAST, STUBS, usedBed, type Bed, type HearthPlan, type Lying } from '@/game/kitchen/hearthPrep'
import { bedBy, HEARTH_KEY, hearthText, newHearth, oldHearth, readHearth, type HearthKept } from '@/game/kitchen/hearthKept'
import { workBed } from '@/game/kitchen/hearthWork'
import { layBed, newSalt, SALT_H, type SaltField } from '@/game/kitchen/saltField'
import { hearthPose, newHearthPose } from '@/game/staff/hearthRound'
import type { Q4, V3 } from '@/game/staff/keyed'
import { BED_SALT } from '@/game/stock/bedSalt'
import { DOORS_FROM } from '@/game/world/nextStop'
import { SHOP } from '@/game/world/shopState'
import { getClock } from '@/ui/kit/clockStore'
import { keptText } from '@/ui/kit/saveStore'
import { SUPPLIES } from '@/shops/grill/bar'
import { KINDLED } from './kindled'
import { handsLeft, handsNow, handsToday } from './hearthHands'

/** his going over it this afternoon: what's to be done and in what order, the bed as he found it, how far he's got (s), how far the salt's been worked, how many bags he's tipped in */
export type HearthRun = { plan: HearthPlan; from: Bed; t: number; sent: number; bags: number }
/** the real sticks still lying on the bed as he comes to it, Roasting's: `lie`, the nearest of them, where each lies (the rest crumble: burnt through); `move` one in his irons; `bin` it's in the pail */
type Sticks = { lie: (most: number) => Lying[]; move: (i: number, p: Readonly<V3>, q: Readonly<Q4>) => void; bin: (i: number) => void
  /** a whole fire of the player's, left: all of it but those comes down from the top as he sets the irons to it (`now`: it's gone at once) */
  fall: (now: boolean) => void }

export const HEARTH = keep(import.meta.hot, 'HEARTH_2025', {
  kept: null as HearthKept | null,
  /** the bed as it stands: worn by the fire, or worked by him so far */
  bed: null as Bed | null,
  /** the salt (made as it's first asked for: bedField), and how worn it's drawn (0..1); being gone over again, a few rows a frame, up to which, how worn */
  field: null as SaltField | null, worn: -1, rows: SALT_H, wears: 0,
  /** how much ash and how many black crumbs lie on it (0..1) */
  litter: 0,
  /** the air pipe: in somebody's hands (its foot at `p`, turned `q`; the fire's frame turned to the table), and how black (0..1) */
  pipe: { p: [0, 0, 0] as V3, q: [0, 0, 0, 1] as Q4, held: false, soot: 0 },
  /** the guard: how clean, and wiped so far along it (0..1, from the end by the third cook's bay) as it's being wiped */
  guard: 1, wiped: 0,
  /** (roasting/hearthBed's group) the fire's frame turned to the table's: x along it, z across it, y up from its top */
  frame: null as THREE.Object3D | null,
  run: null as HearthRun | null, pose: newHearthPose(),
  /** what draws it (roasting/hearthBed's pipe, roasting/hearthTools), each asked to put it where `pose` has it: in the very frame he's moved (showHearth) */
  shows: new Set<() => void>(),
  /** he's at the bed with it (for whoever'd want him, or it, meanwhile) */
  on: false,
  /** the evening's fire caught, a last handful of salt over it is his to throw: he's to come to his place at it (staff/Boss) */
  last: false,
  /** how many sacks lie on the tools' stand (-1: not looked yet), and how many empty ones folded there; whether last night's charcoal and the lumps are in the ash pail (0, 1) */
  deck: -1, folded: 0, pail: 0,
  /** how many bags he means to pour of a day (the app's: game/stock/bedSalt's bagsWanted, by the customers of the night before); told of each as it's cut open (its stock, the books), and once
   * it's all done, of how many of those there were (the day's log) */
  bagsOn: null as ((day: number) => number) | null, onSalt: null as ((bags: number) => void) | null, onDone: null as ((plan: HearthPlan) => void) | null,
  sticks: null as Sticks | null,
  /** whether anybody's hired (Roasting's): then the evening's fire is his to light */
  crew: false,
  /** the clock as it was last looked at (the game's minutes) */
  clock: -1,
})
const kept = (): HearthKept => {
  if (HEARTH.kept) return HEARTH.kept
  let text: string | null = null
  try { text = keptText(HEARTH_KEY) } catch { /* (storage blocked: a new one's) */ }
  const c = getClock()
  // (none kept: a new shop's of a first morning, else a game from before this)
  return (HEARTH.kept = readHearth(text) ?? (c.day <= 1 && c.minute < PREP_FROM ? newHearth() : oldHearth()))
}
keepsInSave(HEARTH_KEY, () => (HEARTH.kept ? hearthText(HEARTH.kept) : null))
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __hearth: HEARTH })
const TOLD = keep(import.meta.hot, 'HEARTH_TOLD', new Set<() => void>())
/** (for React's useSyncExternalStore) told as he takes the hearth over, and as he's done with it: nobody else's meanwhile (game/kitchen/mode's canCookByHand) */
export const onHearthHis = (f: () => void) => { TOLD.add(f); return () => { TOLD.delete(f) } }
export const hearthHis = () => HEARTH.on
function his(on: boolean) { if (HEARTH.on === on) return; HEARTH.on = on; for (const f of TOLD) f() }

/** (for React's useSyncExternalStore) which of the nine steps he's at, null at none: told as it changes */
const STEP = keep(import.meta.hot, 'HEARTH_STEP', { now: null as HearthStep | null, told: new Set<() => void>() })
export const onHearthStep = (f: () => void) => { STEP.told.add(f); return () => { STEP.told.delete(f) } }
export const hearthStepNow = () => STEP.now
/** the bed his; then the charcoal built up on it (none of it red yet), and that lit, till it's caught (Roasting's lightUp has him at those) */
function stepIs(c: { day: number; minute: number }) {
  // (built up before it's time to light it, it's left standing till then: nothing said of it meanwhile)
  const time = c.minute >= LIGHT_AT, his = !SHOP.open && kept().done === c.day && KINDLED.laid > 0 && (time || (KINDLED.red === 0 && KINDLED.laid < KINDLING))
  const now = HEARTH.on ? HEARTH.pose.step : !his ? null : KINDLED.red === 0 ? 'tower' : HEARTH.last ? 'last' : KINDLED.red < KINDLED.laid * LIT_BY ? 'light' : null
  if (now === STEP.now) return
  STEP.now = now
  for (const f of STEP.told) f()
}

/** (Roasting's lastHandful) whether the last handful's to be thrown now: the evening's fire caught, nothing cooking on it (`food`), the doors shut, once a day; thrown, there's no more of it today */
export function handfulDue(food: boolean) {
  const c = getClock()
  // (asked for once, it's still to come though a few more sticks go on it black meanwhile)
  return c.minute >= LIGHT_AT && !HEARTH.on && lastDue({ laid: KINDLED.laid, red: HEARTH.last && KINDLED.red ? KINDLED.laid : KINDLED.red, open: SHOP.open, done: kept().salted === c.day, food })
}
export function handfulThrown() { kept().salted = getClock().day }

/** the bed as it stands */
export const bedNow = (): Bed => (HEARTH.bed ??= bedBy(kept()))
/** its salt, as worn as it is */
export function bedField(): SaltField {
  if (!HEARTH.field) { HEARTH.field = newSalt(); HEARTH.worn = bedNow().crust; layBed(HEARTH.field, HEARTH.worn) }
  return HEARTH.field
}
/** so many of the bed's rows gone over in a frame, as the evening wears it; and how much more worn it is before that's worth doing */
const ROWS = 9, WORN_BY = 0.12
/** how much of the pail's in it: last night's charcoal, the lumps */
export const PAIL_FULL = { stubs: 1, lumps: 2 } as const

// ---- of an afternoon
/** whether he's to be at it now, `free` to leave his place (not while the player's cooking on it themselves: only looking on at it, they're there to see him) */
export function hearthCalls(free: boolean): 'no' | 'wait' | 'go' {
  const c = getClock(), h = kept()
  return hearthDue({ minute: c.minute, done: h.done === c.day, open: SHOP.open, free, cooking: handsNow() || playersFire({ laid: KINDLED.laid, left: handsLeft(), crew: HEARTH.crew, today: handsToday() }) })
}
/** (Roasting's lightStep) whether the charcoal may be laid on it: it's been seen to today, or won't be any more */
export const bedReady = () => HEARTH.run === null && hearthCalls(true) === 'no'
/** the latest he can begin on it today and do the whole of it (nought: he's at it); none, it's been seen to, or it's too late for any of it. (A rare fish isn't grilled by day for so long that it goes
 * without: stock/specialNow) */
export const hearthYet = () => (HEARTH.on ? 0 : kept().done === getClock().day || getClock().minute > QUICK_LAST ? undefined : FULL_LAST)
/** what he'd do, begun now */
function planNow(minute: number, lies: Lying[]): HearthPlan {
  const h = kept(), c = getClock(), had = h.pouredOn === c.day ? h.poured : 0, wanted = Math.max(0, (HEARTH.bagsOn?.(c.day) ?? 1) - had)
  const plan = planHearth(minute, Math.max(0, SUPPLIES.has(BED_SALT)), wanted, usedBed(bedNow()) || lies.length > 0, lies)
  plan.pile = Math.max(HEARTH.deck, plan.bags)
  return plan
}
/** he sets out to it (`minute` of the day) */
export function beginHearth(minute = getClock().minute): HearthRun {
  const lies = HEARTH.sticks?.lie(PICKS_MOST) ?? []
  HEARTH.folded = 0
  HEARTH.pail = 0
  const plan = planNow(minute, lies)
  HEARTH.deck = plan.pile!
  HEARTH.run = { plan, from: { ...bedNow() }, t: 0, sent: 0, bags: 0 }
  hearthPose(plan, 0, HEARTH.pose)
  his(true)
  return HEARTH.run
}
/** called away before he's touched any of it: it's to be done yet */
export function dropHearth() {
  if (HEARTH.run && HEARTH.run.t > 0) { rushHearth(); return }
  HEARTH.run = null
  his(false)
}
/** whether it's been seen to today */
export const bedSeenTo = () => kept().done === getClock().day
/** whether it comes before the rest of what there is for him to do about the shop while it's shut: its bed to be made ready, or, that done, the evening's charcoal to be built up on it and lit (with
 * nobody hired he lights none), till half an hour before the doors open */
export const hearthFirst = () => hearthCalls(true) === 'go' || (HEARTH.crew && !SHOP.open && bedSeenTo() && KINDLED.red === 0 && getClock().minute < DOORS_FROM)
/** the irons at the bed (s, into the first step) */
const IRONS_IN_S = 1.05
/** the most real sticks he takes out one by one */
export const PICKS_MOST = 3
/** `dt` s on with it, him there; whether there's more of it */
export function stepHearth(dt: number): boolean {
  const r = HEARTH.run
  if (!r) return false
  const h = kept(), o = HEARTH.pose, f = bedField(), was = o.drops, before = r.t
  r.t = Math.min(r.plan.s, r.t + dt)
  if (before < IRONS_IN_S && r.t >= IRONS_IN_S) HEARTH.sticks?.fall(false)
  // (cut open: off the stock, in the books)
  while (r.bags < bagsBy(r.plan, r.t)) {
    r.bags++
    HEARTH.deck = Math.max(0, HEARTH.deck - 1)
    h.poured = (h.pouredOn === getClock().day ? h.poured : 0) + 1
    h.pouredOn = getClock().day
    HEARTH.onSalt?.(1)
  }
  bedAt(r.plan, r.t, r.from, HEARTH.bed ?? (HEARTH.bed = bedNow()))
  hearthPose(r.plan, r.t, o)
  // (no more of the salt in a frame than it has time for: after a slow one it catches up over the next few)
  r.sent = workBed(r.plan, f, r.sent, Math.min(r.t, r.sent + 0.24))
  // (the real sticks of last night's, in his irons)
  const real = r.plan.lies?.filter((l) => l.real).length ?? 0
  for (let i = 0; i < real; i++) if (o.stubs[i].moved) HEARTH.sticks?.move(i, o.stubs[i].p, o.stubs[i].q)
  if (o.step === 'stubs') for (let i = was; i < Math.min(real, o.drops); i++) HEARTH.sticks?.bin(i)
  showBed()
  return r.t < r.plan.s
}
/** everything of it where he has it now: asked by whoever moves him, as soon as they have */
export const showHearth = () => { for (const s of HEARTH.shows) s() }
/** all of it done: as he's left it */
export function endHearth() {
  const r = HEARTH.run, h = kept()
  if (!r) return
  bedAt(r.plan, r.plan.s, r.from, HEARTH.bed ?? (HEARTH.bed = bedNow()))
  for (let i = r.bags; i < r.plan.bags; i++) HEARTH.onSalt?.(1)
  HEARTH.folded = r.plan.bags
  h.left = { ...bedNow() }
  h.lit = h.cooked = 0
  h.done = getClock().day
  HEARTH.run = null
  his(false)
  HEARTH.onDone?.(r.plan)
  HEARTH.pail = r.plan.kind === 'dust' ? HEARTH.pail : 1
  HEARTH.worn = 0
  HEARTH.pipe.held = false
  showBed()
}
/** the rest of it at once: the hours gone by in one go, or the doors opened with him in the middle of it (the bed dug up isn't left so) */
export function rushHearth() {
  const r = HEARTH.run
  if (!r) return
  for (let i = 0; i < (r.plan.lies?.length ?? 0); i++) if (r.plan.lies![i].real) HEARTH.sticks?.bin(i)
  HEARTH.sticks?.fall(true)
  endHearth()
  // (as it's left with everything done)
  layBed(bedField(), 0)
  HEARTH.rows = SALT_H
}
/** the clock's been put on: what he'd have done in the hours gone by, done */
export function hearthHours(minute: number) {
  const c = getClock(), h = kept()
  if (SHOP.open || h.done === c.day || hearthBy(minute) <= 0) return
  // (begun on time, he'd be done with it by now: not yet, he begins as he's there to be seen at it)
  if (minute < SKIPPED && hearthBy(minute) < (HEARTH.run?.plan ?? planNow(PREP_FROM, [])).s) return
  if (!HEARTH.run) beginHearth(PREP_FROM)
  rushHearth()
}
/** from here on he'd have been done with it */
const SKIPPED = 15 * 60 + 20

// ---- the evening's fire on it
/** what's drawn of it besides its salt */
function showBed() {
  const b = bedNow(), o = HEARTH.pose, r = HEARTH.run
  HEARTH.litter = Math.min(1, b.crust * 1.5) * (1 - b.rough)
  HEARTH.guard = b.guard
  HEARTH.wiped = 0
  HEARTH.pipe.soot = b.soot
  if (!r) return
  HEARTH.pipe.soot = r.from.soot * o.soot
  // (the wiper's got so far: past there it's as it was)
  if (o.wiped > 0) { HEARTH.guard = r.from.guard; HEARTH.wiped = o.wiped }
  const pipe = o.things.pipe
  HEARTH.pipe.held = pipe.out
  for (let i = 0; i < 3; i++) HEARTH.pipe.p[i] = pipe.p[i]
  for (let i = 0; i < 4; i++) HEARTH.pipe.q[i] = pipe.q[i]
}
/** a frame of it (`dt` the game's s, its minutes at its own speed), him at it or not */
export function hearthTick(dt: number) {
  const h = kept(), c = getClock(), at = c.day * 1440 + c.minute
  if (KINDLED.red > 0) h.lit += dt
  if (HEARTH.clock < 0) { HEARTH.clock = at; showBed() }
  // (a new day's sacks on the stand, the empties and the ashes gone out with the night's: nobody there to see it)
  if (Math.floor(at / 1440) !== Math.floor(HEARTH.clock / 1440) && !HEARTH.run) { HEARTH.folded = 0; HEARTH.pail = 0; HEARTH.deck = -1 }
  HEARTH.clock = at
  stepIs(c)
  if (HEARTH.run) return
  // (what there is in the store of it, the top of it on the stand: as it comes in; not among today's empties)
  if (HEARTH.deck < 0 || !HEARTH.folded) HEARTH.deck = Math.max(HEARTH.deck, 0, Math.min(DECK_MOST, SUPPLIES.has(BED_SALT)))
  HEARTH.bed = bedBy(h)
  showBed()
  // (worn a little more: its salt gone over again, a few rows a frame, sent to be drawn once they're all done)
  const f = bedField(), worn = HEARTH.bed.crust
  if (HEARTH.rows >= SALT_H) { if (Math.abs(worn - HEARTH.worn) < WORN_BY) return; HEARTH.rows = 0; HEARTH.wears = worn }
  const to = Math.min(SALT_H, HEARTH.rows + ROWS)
  layBed(f, HEARTH.wears, HEARTH.rows, to)
  HEARTH.rows = to
  if (to >= SALT_H) HEARTH.worn = HEARTH.wears
}
/** the most sacks that lie on the stand at once */
export const DECK_MOST = 2
/** something's been taken off the fire, done */
export const cookedOne = () => { kept().cooked++ }
/** how many of last night's stubs are there to be seen */
export const stubsSeen = () => Math.round(bedNow().stubs * STUBS.length)
