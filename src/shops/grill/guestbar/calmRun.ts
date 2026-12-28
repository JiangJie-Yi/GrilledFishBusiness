// One kept waiting seen to, as it happens (item 2023, the owner's, 2026-12-27: 「這邊給個回饋感不夠，如果送小菜會真的有人料理有人端去送。」): from the press of one of the ways (guestbar/labels'
// CalmButton) to its end, a step at a time (game/guests/calmServe), told the strip over their head (guestbar/calmStrip) as it really stands:
//
// - a word (招呼): whoever of the shop's nearest with their hands free looks round at them, a hand up, and says it there and then; the patience back as it's been said;
// - an apology (道歉): one of the floor's free goes over to beside them, their tray put by (GuestBar3D's sorryGo, sorryAt), and bows (game/staff/bow); nobody free to, the owner bows to them
//   from where he stands across the fire (staff/Boss, OWNER_CALM);
// - a small dish on the house (送小菜): in the kitchen's queue ahead of what's ordered (bar's KITCHEN.want, its `treat`), a ticket of its own on the rail. From there on it's a dish as any
//   other: made at its station by whoever makes them, set on the serving counter, carried out on a tray and set before them, by the very code that does the rest; here it's only followed where
//   it is (calmRound), its food out of stock as the cook takes it up (treatTake), and the rest of the patience theirs as it's set down (treatServed); the miso soup, with nothing else on the menu to
//   give, a bowl among those to be filled (BOWLS.want), ladled and carried out as theirs are;
// - a child's drink (給飲料): theirs to fetch from the fridge, as it was (item 1293).
//
// Roasting gives the patience back (CALM_ASK.give), App the dish and the line on the bill (takeSide, onSide), GuestBar3D says who and what is where (CALM_FLOOR).
import { useSyncExternalStore } from 'react'
import { CALM_GUEST, CALM_OWNER, CALM_SOLD_OUT, CALM_STAFF, calmPromise, calmSideLines } from '@/data/calmLines'
import { KITCHEN_IDS } from '@/data/kitchenDishes'
import type { CalmKind } from '@/game/guests/calm'
import type { CalmSide } from '@/game/guests/calmSide'
import {
  backInQueue, CALM_STEPS, carryOut, GIVEN, handOver, letGo, newTreat, queueTreat, setOut, sorryBy, takeUp, treatOn, treatStep, whoGreets, type Free, type Treat,
} from '@/game/guests/calmServe'
import { BOW_LEN, BOW_TAKEN } from '@/game/staff/bow'
import { hasteOf } from '@/game/staff/rushPace'
import { keep } from '@/game/system/hotKeep'
import { CREW_NOD } from '@/game/world/dormNow'
import { CREW_ROLES, CREW_SPOTS, GAZE, HASTE, OWNER_AT, STAFF_GAZE, STAFF_SAY } from '@/game/world/shopState'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import { ticketCross, ticketDown, ticketDraft, ticketSend } from '@/ui/kit/ticketStore'
import { calmDoneSound, calmTapSound } from '@/ui/kit/uiSound'
import { BOWLS, CALM_ASK, FUMING, KITCHEN, OWNER_GRILL, OWNER_OUT, SAY_SEATED, seatLabel, type DrinkId } from '@/shops/grill/bar'
import { TONGS_HAND } from '@/shops/grill/staff/bossTongs'

type Pool = Parameters<typeof STAFF_SAY.say>[1]

/** one being seen to: which way, how far on (`step` of calmServe's CALM_STEPS), who's at it (one of the staff, 'owner'; null: nobody yet), since when (performance.now()'s: `at` the press,
 * `stepAt` this step), when it was done (0: not yet; it's told of a moment longer) or let go of (`off`); the last of their patience given back, when, and how far gone it was till then (FUMING's); the dish's names;
 * an apology's to one off their seat just now (`away`: at the fridge, the toilet), gone over to once they're back on it. Never changed in place: another each time, so the strip's drawn again only as it changes */
export type CalmRun = { id: number; kind: CalmKind; seat: number; step: number; by: string | null; at: number; stepAt: number; doneAt: number; off: boolean; gave: number; gaveAt: number; was: number
  names: CalmSide['names'] | null; away: boolean }

const S = keep(import.meta.hot, 'CALM_RUNS', {
  runs: new Map<number, CalmRun>(), treats: new Map<number, Treat>(), subs: new Set<() => void>(),
  /** their answers still to be said, each when (performance.now()'s) */
  answers: [] as { id: number; kind: CalmKind; at: number; pool: Pool }[],
  /** an apology's bow under way: the words said, the patience given */
  bows: new Map<number, { said: boolean; given: boolean }>(),
  /** when a dish on its way was last seen nowhere at all */
  lost: new Map<number, number>(),
  /** when one to be said sorry to was last off their seat */
  awayAt: new Map<number, number>(),
  /** those who've had what the promise of a dish gives back: once a visit, whatever comes of it */
  told: new Set<number>(),
  /** how many lines have been said (`says`) */
  said: 0,
})
const tell = () => { for (const f of S.subs) f() }
const sub = (f: () => void) => { S.subs.add(f); return () => { S.subs.delete(f) } }
const put = (r: CalmRun, to: Partial<CalmRun>) => { const n = { ...r, ...to }; S.runs.set(r.id, n); tell(); return n }

/** how one customer's being seen to just now; null, they're not */
export const useCalmRun = (id: number): CalmRun | null => useSyncExternalStore(sub, () => S.runs.get(id) ?? null)
/** which way, while it's still under way (they stay for it past the end of their patience: calmServe's staysFor) */
export function calmKind(id: number): CalmKind | null {
  const r = S.runs.get(id)
  return r && !r.doneAt && !r.off ? r.kind : null
}

/** what GuestBar3D knows of the floor and the kitchen: a customer's place (-1: none), where they are (the world's), whether they're still at their visit (at their place, or off it at the toilet, the
 * fridge); whether they've any of what they ordered before them yet, and whether a miso soup's among it; whether one of the floor's or the one at the till has their hands free now, and whether any of
 * the floor's could go over; whether somebody's on their way to `guest` to say sorry; where the dish for them is, once it's out of the queue (being made, on the serving counter, in somebody's hands:
 * whose; null, nowhere). `spot` is the one place, another customer's the next time it's asked: read, not kept */
export const CALM_FLOOR = keep(import.meta.hot, 'CALM_FLOOR', {
  seat: (_id: number): number => -1,
  spot: (_id: number): { x: number; z: number } | null => null,
  here: (_id: number): boolean => false,
  fed: (_id: number): boolean => false,
  soup: (_id: number): boolean => false,
  free: (_id: string): boolean => false,
  anyFree: (): boolean => false,
  going: (_guest: number): boolean => false,
  dish: (_guest: number): { at: 'made' | 'set' | 'out'; by?: string | null } | null => null,
})

/** whether one of the floor's is a server: whose it is to go over to a customer to say sorry, and to stand ready for a dish on the house, before anybody else there may be on it */
export const isServer = (id: string | undefined) => !!id && CREW_ROLES.get(id) === 'server'

/** what the cook (GuestBar3D's platerRun) turns from for a dish on the house, nothing in his hands yet and nobody waiting on it: the way home, or off to an odd job (the low rack, the skewers, the
 * grater, the rice balls, a stir of the soup) */
export const LEAVES_OFF: ReadonlySet<string> = new Set(['home', 'settle', 'toRackLow', 'toSkTray', 'toGrate', 'toShape', 'toSoup'])
/** how far on he is with one being made (calmServe's treatDue), by what he's at */
export const TREAT_AT: Readonly<Partial<Record<string, 'to' | 'made' | 'over' | 'down'>>> = { toStation: 'to', cookStation: 'made', toDishPass: 'over', dishPut: 'down' }

/** whether there's one on its way to anybody, or somebody still hurrying from one (no need to look who's at it else) */
export const treatsOn = () => S.treats.size > 0 || HASTE.size > 0
/** those with a dish on the house on their hands (`at`) so much brisker about it (shopState's paceOfStaff, by HASTE), the rest back to the shop's pace: `dt` on */
export function hastens(at: ReadonlySet<string>, dt: number) {
  for (const id of at) if (!HASTE.has(id)) HASTE.set(id, 0)
  for (const [id, was] of HASTE) {
    const k = hasteOf(was, at.has(id), dt)
    if (k > 0 || at.has(id)) HASTE.set(id, k); else HASTE.delete(id)
  }
}

/** the owner, from where he stands at his fire: a hand up and a nod to them (`greet`), or a bow (`sorry`), from when (performance.now()'s) and where they are (the world's). staff/Boss moves him by it */
export const OWNER_CALM = keep(import.meta.hot, 'OWNER_CALM', { kind: null as 'greet' | 'sorry' | null, guest: -1, at: -1e9, x: 0, z: 0 })
/** (s) round to them before he bows; in to his fire again after; how long a hand's up to them */
export const OWNER_TURN_S = 0.35, OWNER_IN_S = 0.35, OWNER_GREET_S = 1.5
/** how far into it he is (s), -1 not at one */
export const ownerCalmT = (kind: 'greet' | 'sorry', now = performance.now()) => {
  if (OWNER_CALM.kind !== kind) return -1
  const t = (now - OWNER_CALM.at) / 1000
  return t >= 0 && t < (kind === 'greet' ? OWNER_GREET_S : OWNER_TURN_S + BOW_LEN + OWNER_IN_S) ? t : -1
}

/** (ms) seen somewhere this lately, one of the shop's is there; a word said, heard, and the patience back; one done stays told of this long; a customer's answer after what's said to them */
const STALE = 1500, GREET_MS = 1500, DONE_MS = 1700, ANSWER_MS = 1500, TICKET_MS = 500
/** (ms) a dish on its way found nowhere for this long is put in the queue again; a child not back from the fridge with a drink in this long, nothing more's shown of it */
const LOST_MS = 1500, DRINK_MOST = 90000
/** what the owner has in his hands that he doesn't look up from to call over to a customer; and that he can't bow with (his tongs put a hand by his side, no more) */
const HANDS_FULL: ReadonlySet<string> = new Set(['hold', 'pierce', 'dab', 'taste', 'drink', 'cord', 'lids'])

const ownerIn = (now: number) => now - OWNER_AT.hereAt < STALE && !OWNER_OUT.on
/** (nor with his hand on its way to his tongs' rest or from it) */
const ownerIdle = (now: number) => ownerIn(now) && !HANDS_FULL.has(OWNER_AT.act) && !OWNER_GRILL.on && !OWNER_GRILL.fanning && TONGS_HAND.move === null
/** `by` says it: each of the lines in its turn (App picks one a night (commute's lineOf), the same for everybody seen to that evening) */
function says(by: string, pool: Pool) {
  const n = S.said++, on = <T,>(a: readonly T[]) => (a.length > 1 ? [...a.slice(n % a.length), ...a.slice(0, n % a.length)] : a)
  STAFF_SAY.say(by, { zh: on(pool.zh), ja: on(pool.ja), en: on(pool.en) })
}
/** those of the shop's who could say a word to one at `p`: him, the floor's (a part-timer too: item 2029), the one at the till */
function near(p: { x: number; z: number }, now: number): Free[] {
  const list: Free[] = []
  if (ownerIn(now)) list.push({ id: 'owner', far: Math.hypot(OWNER_AT.x - p.x, OWNER_AT.z - p.z), free: ownerIdle(now) })
  for (const [id, s] of CREW_SPOTS) {
    const role = CREW_ROLES.get(id)
    if ((role === 'server' || role === 'part' || role === 'cashier') && now - s.seen < STALE) list.push({ id, far: Math.hypot(s.x - p.x, s.z - p.z), free: CALM_FLOOR.free(id) })
  }
  return list
}
/** `by` says it to customer `id`, looking round at them with a hand up (one with their hands full, a nod or the one hand they've free); they look up at whoever it is */
function calls(id: number, by: string, pool: Pool, now: number) {
  says(by, pool)
  const p = CALM_FLOOR.spot(id)
  if (!p) return
  const at = by === 'owner' ? OWNER_AT : CREW_SPOTS.get(by)
  if (by === 'owner') { if (ownerIn(now)) Object.assign(OWNER_CALM, { kind: 'greet', guest: id, at: now, x: p.x, z: p.z }) }
  else {
    const free = CALM_FLOOR.free(by)
    // (sat at the till, a hand lifted: a wave's for one on their feet)
    CREW_NOD.set(by, free && CREW_ROLES.get(by) !== 'cashier' ? { at: now, wave: true, over: true } : { at: now, wave: true, hand: true })
    STAFF_GAZE.set(by, { x: p.x, z: p.z, from: now, until: now + 2200, works: !free })
  }
  if (at) GAZE.set(id, { x: at.x, z: at.z, from: now + 200, until: now + 2400, nod: true })
}
const answers = (id: number, kind: CalmKind, pool: Pool, after: number, now: number) => { S.answers.push({ id, kind, at: now + after, pool }) }
/** so much of their patience back, now (Roasting's); told of over their head if there was any to give back */
function gives(r: CalmRun, share: number, now: number, dish = false): Partial<CalmRun> {
  const was = FUMING.get(r.id) ?? 0, got = CALM_ASK.give?.(r.id, share, r.kind, undefined, dish) ?? 0
  return got > 0 ? { gave: got, gaveAt: now, was } : {}
}
const ends = (r: CalmRun, to: Partial<CalmRun>, now: number) => { calmDoneSound(); return put(r, { ...to, step: CALM_STEPS[r.kind].length - 1, stepAt: now, doneAt: now }) }

/** the ticket of a dish on the house: its customer's own order has theirs under their id. Printed a moment after `by`'s said so to them (the one who echoes it in the kitchen another) */
const ticketOf = (guest: number) => -(guest + 2)
function ticketFor(guest: number, seat: number, dish: string, names: CalmSide['names'], by?: string) {
  ticketDraft(ticketOf(guest), 'treat', seatLabel(seat), [{ ...names, ids: [dish] }], getClock().minute)
  ticketSend(ticketOf(guest), TICKET_MS, by)
}
/** the dishes promised and not begun on yet */
const owed = () => [...S.treats.values()].filter((t) => treatOn(t) && !t.taken).map((t) => t.dish)
/** what customer `id`'s ordered themselves of what could be given them */
const theirOwn = (id: number) => (CALM_FLOOR.soup(id) ? [...(KITCHEN.asked.get(id) ?? []), 'MisoSoup'] : KITCHEN.asked.get(id))
/** the small dish customer `id` would be given now (App's): none of what they've ordered themselves if there's another, what's promised others counted out; and with none, why */
export const sideFor = (id: number) => CALM_ASK.sideNow?.(theirOwn(id), owed()) ?? null
export const noSideFor = (id: number) => CALM_ASK.sideWhy?.(theirOwn(id)) ?? 'stock'
/** a dish on the house in the queue it's had from, ahead of what's ordered: the kitchen's, or (the miso soup) the bowls to be filled; and whether `guest`'s is in either */
function queues(guest: number, dish: string, at: number) {
  if (KITCHEN_IDS.has(dish)) queueTreat(KITCHEN.want, { guest, id: dish, at, treat: true })
  else queueTreat(BOWLS.want, { guest, rice: false, soup: true, at, min: minutesNow(), treat: true })
}
const queued = (guest: number) => KITCHEN.want.some((x) => x.treat && x.guest === guest) || BOWLS.want.some((x) => x.treat && x.guest === guest)

/** one of the ways pressed for customer `id`: begun there and then. Whether it was */
export function pressCalm(id: number, kind: CalmKind): boolean {
  const used = CALM_ASK.used.get(id) ?? [], was = S.runs.get(id), seat = CALM_FLOOR.seat(id)
  if (used.includes(kind) || (was && !was.doneAt && !was.off) || seat < 0) return false
  const side = kind === 'side' ? sideFor(id) : null
  if (kind === 'side' && !side) return false
  const now = performance.now(), p = CALM_FLOOR.spot(id) ?? { x: 0, z: 0 }
  CALM_ASK.used.set(id, [...used, kind])
  calmTapSound()
  let r = put({ id, kind, seat, step: 0, by: null, at: now, stepAt: now, doneAt: 0, off: false, gave: 0, gaveAt: 0, was: 0, names: side?.names ?? null, away: false }, {})
  if (kind === 'sorry') { S.bows.delete(id); return true }
  // (the word of it, whichever way: the owner's own promise of a dish or a drink, if he's in to give it)
  const by = (kind !== 'greet' && ownerIn(now) ? 'owner' : whoGreets(near(p, now))?.id) ?? 'owner', own = by === 'owner'
  if (kind === 'greet') { calls(id, by, (own ? CALM_OWNER : CALM_STAFF).greet, now); put(r, { by }); return true }
  if (kind === 'drink') {
    // (item 1293: a child told to take a drink from the fridge: GuestBar3D sends them for it)
    CALM_ASK.treats.add(id)
    calls(id, by, (own ? CALM_OWNER : CALM_STAFF).drink, now)
    put(r, gives(r, GIVEN.drink.told, now))
    answers(id, kind, CALM_GUEST.drink, ANSWER_MS, now)
    return true
  }
  const dish = side!.entry.parts[0].id
  S.treats.set(id, newTreat(id, seat, dish))
  S.lost.delete(id)
  queues(id, dish, now)
  ticketFor(id, seat, dish, side!.names, by)
  calls(id, by, calmPromise(side!.names), now)
  // (promised one before, and sold out of it before it was begun on: the promise gives nothing twice)
  if (!S.told.has(id)) { S.told.add(id); r = put(r, gives(r, GIVEN.side.told, now)) }
  answers(id, kind, CALM_GUEST.told, ANSWER_MS + 700, now)
  return true
}

/** the cook (`by`) takes up what's next in the queue, `w`: a dish on the house, its food out of stock and booked now, once (another's in its place with none of it left). False: nothing to make of it,
 * its customer's gone, there's none to be had, or what's in its place is had from the other queue (in that one now) */
export function treatTake(w: { guest: number; id: string }, by: string, only = false): boolean {
  const t = S.treats.get(w.guest), r = S.runs.get(w.guest)
  if (!treatOn(t) || !r) return false
  if (!t.taken) {
    const s = CALM_ASK.takeSide?.(t.dish, theirOwn(w.guest), only) ?? null
    if (!s) { if (!only) soldOut(r, by); return false }
    const dish = s.entry.parts[0].id, was = t.dish
    if (dish !== was) {
      t.dish = w.id = dish
      put(r, { names: s.names })
      ticketDown(ticketOf(w.guest))
      ticketFor(w.guest, t.seat, dish, s.names)
      if (KITCHEN_IDS.has(dish) !== KITCHEN_IDS.has(was)) { takeUp(t, by); queues(w.guest, dish, performance.now()); return false }
    }
  }
  takeUp(t, by)
  return true
}
function soldOut(r: CalmRun, by: string) {
  says(by, CALM_SOLD_OUT)
  // (nothing given: the way's still there for them, greyed while there's none)
  CALM_ASK.used.set(r.id, (CALM_ASK.used.get(r.id) ?? []).filter((k) => k !== 'side'))
  letOff(r)
}
/** `by`, come up beside `guest` with a dish on the house for them, says what it is and that it's theirs (to their empty seat, nothing); `order`, what they ordered on the same tray, the one line for both.
 * Whether there was anything to say */
export function treatSaid(guest: number, by: string, order = false): boolean {
  const n = S.runs.get(guest)?.names
  if (!n || SAY_SEATED.away(guest)) return false
  says(by, calmSideLines(n, order ? 'with' : CALM_FLOOR.fed(guest) ? 'after' : 'first'))
  return true
}
/** a dish on the house set before `guest` by `by` */
export function treatServed(guest: number, by: string | null) {
  const t = S.treats.get(guest), r = S.runs.get(guest), now = performance.now()
  if (!t || !r || !treatOn(t)) return
  const share = handOver(t)
  CALM_ASK.onSide?.(guest, t.dish)
  ticketCross(ticketOf(guest), [t.dish])
  ends(r, { ...gives(r, share, now, true), by }, now)
  answers(guest, 'side', CALM_GUEST.side, ANSWER_MS - 300, now)
}

/** the next to be gone over to and bowed to, the longest asked for first; null, none */
export function sorryNext(): CalmRun | null {
  let best: CalmRun | null = null
  for (const r of S.runs.values()) if (r.kind === 'sorry' && !r.doneAt && !r.off && r.by === null && !SAY_SEATED.away(r.id) && (!best || r.at < best.at)) best = r
  return best
}
/** `by` is off to them */
export function sorryTake(r: CalmRun, by: string) { put(r, { by }) }
/** `by`, before them (or the owner turned to them), `t` seconds into the bow */
export function sorryBow(id: number, by: string, t: number) {
  const r = S.runs.get(id)
  if (!r || r.kind !== 'sorry') return
  const b = S.bows.get(id) ?? { said: false, given: false }, now = performance.now()
  if (!b.said) {
    b.said = true
    S.bows.set(id, b)
    says(by, (by === 'owner' ? CALM_OWNER : CALM_STAFF).sorry)
    put(r, { by, step: 1, stepAt: now })
  } else if (!b.given && t >= BOW_TAKEN) {
    b.given = true
    ends(r, gives(r, GIVEN.sorry.done, now), now)
    answers(id, 'sorry', CALM_GUEST.sorry, 350, now)
  }
}

/** let go of: nothing more of it, its ticket down and its dish out of the queue */
function letOff(r: CalmRun) {
  const t = S.treats.get(r.id)
  if (t) {
    letGo(t)
    KITCHEN.want = KITCHEN.want.filter((x) => !(x.treat && x.guest === r.id))
    BOWLS.want = BOWLS.want.filter((x) => !(x.treat && x.guest === r.id))
    ticketDown(ticketOf(r.id))
  }
  CALM_ASK.treats.delete(r.id)
  drop(r.id)
}
function drop(id: number) { S.runs.delete(id); S.treats.delete(id); S.bows.delete(id); S.lost.delete(id); S.awayAt.delete(id); tell() }

/** a frame on: each of them where they've got to (nothing to see to, nothing done) */
export function calmRound(now = performance.now()) {
  for (let i = S.answers.length - 1; i >= 0; i--) {
    const a = S.answers[i]
    // (off their seat as the dish was set down: their thanks for it once they're back and see it)
    if (now < a.at || (a.kind === 'side' && a.pool === CALM_GUEST.side && SAY_SEATED.away(a.id))) continue
    S.answers.splice(i, 1)
    if (CALM_FLOOR.here(a.id)) CALM_ASK.give?.(a.id, 0, a.kind, a.pool)
  }
  // (their visit over: Roasting has let go of what they'd been given)
  for (const id of S.told) if (!CALM_ASK.used.has(id)) S.told.delete(id)
  for (const r of S.runs.values()) {
    if (r.doneAt) { if (now - r.doneAt > DONE_MS) drop(r.id) }
    else if (!CALM_FLOOR.here(r.id)) letOff(r)
    else if (r.kind === 'greet') {
      if (now - r.at >= GREET_MS) { ends(r, gives(r, GIVEN.greet.done, now), now); answers(r.id, 'greet', CALM_GUEST.greet, 150, now) }
    } else if (r.kind === 'sorry') sorryRound(r, now)
    else if (r.kind === 'side') sideRound(r, now)
    else if (now - r.at > DRINK_MOST) drop(r.id)
  }
}
function sorryRound(r: CalmRun, now: number) {
  // (somebody off to them, or before them bowing: GuestBar3D's sorryGo, sorryAt)
  if (CALM_FLOOR.going(r.id)) return
  const t = r.by === 'owner' && OWNER_CALM.guest === r.id ? ownerCalmT('sorry', now) : -1
  if (t >= 0 && ownerIn(now)) { if (t >= OWNER_TURN_S) sorryBow(r.id, 'owner', t - OWNER_TURN_S); return }
  // (nobody bows to an empty stool: gone over to once they're back on it, the time anyone's waited for counted from then)
  const away = SAY_SEATED.away(r.id)
  if (away) S.awayAt.set(r.id, now)
  // (whoever was off to them isn't any more)
  if (r.by !== null || away !== r.away) { S.bows.delete(r.id); put(r, { by: null, step: 0, away }) }
  else if (!away) {
    const p = CALM_FLOOR.spot(r.id)
    const who = sorryBy({ away, waited: now - Math.max(r.at, S.awayAt.get(r.id) ?? 0), ownerIdle: !!p && ownerIdle(now) && ownerCalmT('sorry', now) < 0, anyFree: CALM_FLOOR.anyFree() })
    if (who === 'owner' && p) {
      Object.assign(OWNER_CALM, { kind: 'sorry', guest: r.id, at: now, x: p.x, z: p.z })
      GAZE.set(r.id, { x: OWNER_AT.x, z: OWNER_AT.z, from: now + 200, until: now + (OWNER_TURN_S + BOW_LEN) * 1000 })
      put(r, { by: 'owner' })
    } else if (who === 'call') {
      const by = (p && whoGreets(near(p, now))?.id) ?? 'owner'
      calls(r.id, by, (by === 'owner' ? CALM_OWNER : CALM_STAFF).sorry, now)
      ends(r, { ...gives(r, GIVEN.sorry.done, now), by }, now)
      answers(r.id, 'sorry', CALM_GUEST.sorry, ANSWER_MS, now)
    }
  }
}
function sideRound(r: CalmRun, now: number) {
  const t = S.treats.get(r.id)
  if (!treatOn(t)) { drop(r.id); return }
  if (queued(r.id)) { if (t.stage !== 'asked') { t.stage = 'asked'; t.by = null } S.lost.delete(r.id) }
  else {
    const d = CALM_FLOOR.dish(r.id)
    if (d) { S.lost.delete(r.id); if (d.at !== 'made') setOut(t); if (d.at === 'out') carryOut(t, d.by ?? null) }
    else if (!S.lost.has(r.id)) S.lost.set(r.id, now)
    else if (now - S.lost.get(r.id)! > LOST_MS) {
      S.lost.delete(r.id)
      backInQueue(t, false)
      queues(r.id, t.dish, now)
    }
  }
  const step = treatStep(t.stage)
  if (step !== r.step || t.by !== r.by) put(r, { step, by: t.by, stepAt: step !== r.step ? now : r.stepAt })
}
/** a child told to take a drink has it out of the fridge, `id`: on the house, not on their bill, its cost the shop's (App's onTreat). Or (null) there's none for them: none left of the children's as they'd be
 * off for it, or the last of them in somebody else's hand as they got there: that's the end of it (it went on saying they were off to the fridge) */
export function kidDrink(guest: number, id: DrinkId | null) {
  const r = S.runs.get(guest)
  if (id) CALM_ASK.onTreat?.(guest, id)
  if (r?.kind === 'drink' && !r.doneAt) { if (id) ends(r, {}, performance.now()); else drop(guest) }
}

/** the shop shut for the day: nothing more of any of it */
export function calmShut() { for (const r of [...S.runs.values()]) letOff(r); S.answers.length = 0; HASTE.clear() }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __calm: S, __calmFloor: CALM_FLOOR, __ownerCalm: OWNER_CALM, __calmPress: pressCalm })
