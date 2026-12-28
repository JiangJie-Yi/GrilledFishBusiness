// (item 1960) Those upstairs going about their time there: each at something (game/staff/dormActs), a stretch at a time, fetching what it takes, going round one
// another (game/staff/dormPlaces) to where it's done, down onto the cushion or the mat, at it, and up and away again; two of them at something together
// begin it once both are there and leave off together. Run a frame at a time by shops/grill/rooms/DormRoom while the room's looked at (gone down from
// and up to again, they're found in the middle of something). Pure numbers: the room draws them, dormPoses says how they hold themselves.
import { across, offWall, BODY_R, CLOTHES, CUSHIONS, DOORWAY, STAIR_TOP, TOWELS, VACUUM_WAY, WASH_ALL, alongWay, clearAt, clearOfAll, facing, lengthOfWay, spotAt, stepAlong, wayBetween, TV_AT, type Pt, type SpotId } from './dormPlaces'
import { OPENING, RESULT, gameOf } from './dormGame'
import type { GameId } from '@/data/dormGames'
import { AIR, AIRS, BRING, CHORES, DROP, DROP_AT, FOLD_S, HANG_S, LEAVES, ON_TABLE, PAIR_ACTS, PUT, SEATED, SOLO_ACTS, TOO_LOUD, TOSS, airBeats, beatsOf, inBeats, isScene, needsOf, pairBeats, pairLong, pick, together, weightOf, type Beat, type HoldId, type HomeAct, type HomeNow, type HomeWho,
  type PairAct, type SoloAct, type Stance } from './dormActs'
import { THREE_SCENES, UNSEEN, placesOf, wayOf, type SceneAct, type SweetId } from './heartScenes'
import { ERRANDS, ERRAND_ACTS, ROOM_ACTS, stairAt } from './dormChores'
import type { Deed, Due } from './dormThings'
import { LEFT_TO_HIM, WET, lastOut, sinceTen, washAt, type WashNow, type WashPlan } from './dormWash'

type Side = 0 | 1 | 2
/** the two at something together (three, in some of game/staff/heartScenes'): who, whether they're all there yet, how long they've been at it and are to be */
export type HomePair = { act: PairAct; ids: readonly string[]; here: boolean[]; on: boolean; t: number; len: number; waited: number; over: boolean; seed: number
  /** the cushion each has for the game; which game it is, once they're at it */
  seats: readonly number[]; game?: GameId
  /** where each of them stands for one of heartScenes', which way of it it is; the owner's talking them round (`mediate`): how it's going (1 well, -1 not; 0 not to be told yet) */
  places: readonly (Pt & { yaw: number })[] | null; way: SweetId | null; end: -1 | 0 | 1 }
/** whom the one on that side of it's with: the other of two; of three, the one in the middle, and his the first of them */
export const otherOf = (pair: HomePair, side: number): string => (pair.ids.length > 2 ? pair.ids[side === 2 ? 0 : 2] : pair.ids[1 - side])
export type HomePerson = {
  id: string
  /** their own cushion */
  k: number
  x: number; z: number; yaw: number
  stance: Stance
  /** how far down in it they are: 0 stood .. 1 sat or lying */
  low: number
  act: HomeAct | null
  beats: Beat[]
  /** which stretch they're in, how long they've been in it, once there */
  n: number; t: number
  way: Pt[] | null; len: number; s: number
  /** the place they're at or on their way to (nobody else goes to it meanwhile) */
  goal: SpotId | 'scene' | null
  moving: boolean
  hold: HoldId | null
  /** the cushion they're using (-1 none) */
  seat: number
  pair: HomePair | null; side: Side
  /** asked to something by someone: next, once they've put down what they have */
  next: { pair: HomePair; side: Side } | null
  /** what they've done, the latest first */
  last: HomeAct[]
  seed: number
  /** this time's own number (0..1) */
  r: number
  /** seconds stood waiting for the way to clear; and how long yet till they look again whether there's a way through to the next place */
  held: number; look: number
  /** getting up to go: the place they're going to is theirs from now */
  off: boolean
  /** stepped aside from their way for someone they meet on it (m, in the room's frame) */
  ox: number; oz: number
  /** somebody's on the line: not asked away from it */
  call: boolean
  /** wanted elsewhere shortly (work, the bath, bed): what they have put away, nothing new begun; sat waiting for it */
  due: boolean
  /** the game they've on by themselves (the act `practice`); what the player's asked them to next, or the room has (item 2031) */
  game: GameId; wish: SoloAct | null
  /** (item 2015) in a hurry: their steps, and what they're at, so many times as quick (the owner, up from the shop for the washing) */
  pace?: number
}
/** the washing today: how many clothes and towels are in the basket yet, how many clothes are folded and piled by it, towels hung out; (item 2031) how many pieces of it are in the machine */
export type Wash = { clothes: number; towels: number; piled: number; hung: number; drum: number }
/** (item 2015) it out on the balcony (game/staff/dormWash): how many pieces of it are on the pole; whether that's done with for today (in again, or never to go out); the hours for it (null: it dries indoors) */
export type Line = { out: number; done: boolean; plan: WashPlan | null }
export type Home = { who: Map<string, HomePerson>; rnd: () => number; t: number
  /** the day it is up there, what's been done of it, its washing */
  day: number; done: Partial<Record<HomeAct, number>>; wash: Wash; line: Line
  /** others about the room not run from here (the owner come up to the safe): gone round; the places kept clear for them */
  guests: Pt[]; kept: Set<SpotId>
  /** the game the player's picked on the console for their next (null: whatever they fancy) */
  picked: GameId | null
  /** what's been done together to its end, and by whom (the room takes them as it steps: it counts between them, game/staff/courtship) */
  shared: { act: PairAct; ids: readonly string[] }[]
  /** which of heartScenes' has been seen today, and between whom */
  seen: Set<string>
  /** (item 2031) what the player's asked for that nobody's been free to do yet: what, by whom if it's to be a certain one of them, since when (`t`'s) ; how long something about the room's been waiting to be
   * seen to with nobody at it (s), and since that was last looked into */
  wants: { act: SoloAct; who?: string; at: number }[]; wait: number; tend: number
  /** (item 2015) what of the washing the owner's come up the stair for, not at it yet */
  forHim: 'air' | 'bringIn' | null
  /** the clock's minute of the day, as last told */
  minute: number }
/** the owner's id in the room */
export const OWNER_AT_HOME = 'owner'

export type HomeCtx = {
  /** the clock's minute of the day */
  minute: number
  of: (id: string) => HomeWho
  /** how two of them get on, 0..100 */
  bond: (a: string, b: string) => number
  /** the player's switched the television off on them */
  tvOff: boolean
  /** the table's out (no futon down in its place); someone's asleep in the room */
  table: boolean; asleep: boolean
  /** (item 2015) how hard it's raining (game/world/weather's rainAt); somebody's off today, up here till the evening */
  rain?: number; stays?: boolean
  /** (game/staff/heartScenes) what two of them would be seen at by how it stands between them, and whether they'd not sit down together to anything else; and three of them, the one in the middle last */
  scene?: (a: string, b: string) => { act: SceneAct | null; apart: boolean }
  trio?: () => { act: SceneAct; ids: readonly string[] } | null
  /** (item 2031) the room's own things (game/staff/dormThings): what there is to be seen to, how much any of them takes to a thing as the room is just now, told as they've done something to one of them;
   * whether there's hot water to be had, the washing machine's done, the stove's out */
  room?: { due: (busy: ReadonlySet<string>) => Due | null; lean: (act: HomeAct, id: string) => number; did: (id: string, d: Deed) => void; hot: () => boolean; washed: () => boolean; stove?: () => boolean }
}

export function mulberry(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
/** a basketful: five to fold, four towels */
const BASKET_FULL: Readonly<Wash> = { clothes: CLOTHES, towels: TOWELS, piled: 0, hung: 0, drum: 0 }
/** (item 2031) all of it in the machine yet, of a morning */
const DRUM_FULL: Readonly<Wash> = { clothes: 0, towels: 0, piled: 0, hung: 0, drum: WASH_ALL }
export const newHome = (seed = 1): Home => ({ who: new Map(), rnd: mulberry(seed), t: 0, day: -1, done: {}, wash: { ...BASKET_FULL }, line: { out: 0, done: true, plan: null }, guests: [], kept: new Set(), picked: null, shared: [], seen: new Set(), wants: [], wait: 0, tend: 0, forHim: null, minute: 0 })
/** another day up there: a new basket of washing, the housework to be done again (for when nobody's there to see it change). `minute`: the room first looked at
 * part of the way through one, what's likely done of it by then. (Item 2015) `plan`: the hours for the washing out on the balcony (dormWash's washDay; null: it dries indoors), `stays`: somebody's up here
 * for the day; `now`: how it stands, as they (or the owner) have seen to it with nobody looking (dormWash's washGoes), rather than by the hours alone */
export function newDay(h: Home, day: number, minute = 0, plan: WashPlan | null = null, stays = false, now: WashNow | null = null) {
  if (h.day === day) return
  h.day = day
  h.done = {}
  h.seen.clear()
  h.wants.length = 0; h.wait = 0
  const late = minute >= 14 * 60 || minute < 10 * 60, seen = now?.day === day ? now : null, at = !plan ? 'in' : seen ? (seen.done ? 'in' : seen.out ? 'line' : 'basket') : washAt(plan, minute, stays)
  // (item 2031: in the machine of a morning, till it's hung out or, of a wet day, taken out to its basket)
  h.wash = { ...(at === 'basket' || (!plan && !late && sinceTen(minute) < OUT_OF_IT) ? DRUM_FULL : BASKET_FULL) }
  h.line = { out: at === 'line' ? seen?.out ?? WASH_ALL : 0, done: at === 'in', plan }
  // (out there, or to go out yet: none of it folded, no towel over the rack)
  if (at === 'line') intoBasket(h)
  if (late && at === 'in' && h.rnd() < 0.8) { h.done.towels = 1; h.wash.towels = 0; h.wash.hung = 4 }
  if (late && at === 'in' && h.rnd() < (plan ? 0.9 : 0.5)) { h.done.fold = 1; h.wash.piled = h.wash.clothes; h.wash.clothes = 0 }
  if (late && h.rnd() < 0.6) h.done.vacuum = 1
}

// ---------------------------------------------------------------- (item 2015) the washing out on the balcony, in again
/** long past when it was to come in (minutes): whoever's about sees to it, whatever they're at */
const OVERDUE = 3
/** when it's theirs to take in: with one of them off, at dusk; with them all off to work it's the owner's (dormWash's ownersWash), up here with it out there still long after that whoever's first; at once,
 * the player's asked for it to be */
const inAt = (p: WashPlan, ctx: HomeCtx) => (p.asked ? p.in : ctx.stays ? p.dusk : p.in + LEFT_TO_HIM)
/** what's to be done about it just now: hung out, taken in; (item 2031) of a wet day out of the machine, to dry indoors; null: nothing, or not yet */
export function washDue(h: Home, ctx: HomeCtx): 'air' | 'bringIn' | 'unload' | null {
  const l = h.line, p = l.plan
  if (h.wash.drum && (l.done || !p)) return !ctx.room || ctx.room.washed() ? 'unload' : null
  if (l.done || !p) return null
  const m = sinceTen(ctx.minute), wet = (ctx.rain ?? 0) >= WET, still = !wet && !p.own && m >= p.out && m < lastOut(p, !!ctx.stays)
  if (l.out && (wet || m >= inAt(p, ctx))) return 'bringIn'
  // (item 2031: once the machine's done with it)
  if (h.wash.drum && ctx.room && !ctx.room.washed()) return null
  return still && l.out < WASH_ALL ? 'air' : null
}
/** how much of it's in somebody's arms */
export const armful = (h: Home) => Math.max(0, WASH_ALL - h.wash.clothes - h.wash.towels - h.wash.piled - h.wash.hung - h.wash.drum - h.line.out)
/** all of it that isn't on the pole (item 2031: or in the machine) into its basket */
function intoBasket(h: Home) { if (h.wash.drum) return; h.wash.clothes = CLOTHES - Math.min(CLOTHES, h.line.out); h.wash.towels = TOWELS - Math.max(0, h.line.out - CLOTHES); h.wash.piled = h.wash.hung = 0 }
/** (item 2031) a wet day's washing is out of the machine and in its basket by this long after ten, the room only now looked at (minutes) */
const OUT_OF_IT = 95
/** (item 2031) what's done with an armful of the washing: broken off, it goes back in its basket */
const ARMFULS: ReadonlySet<HomeAct> = new Set<HomeAct>([...AIRS, 'unload', 'load'])
/** whoever's at it, or about to be */
const atWash = (h: Home, but?: HomePerson) => { for (const q of h.who.values()) if (q !== but && ((q.act && AT_WASH.has(q.act)) || (q.wish && AT_WASH.has(q.wish)))) return q; return null }
const AT_WASH: ReadonlySet<HomeAct> = new Set<HomeAct>([...AIRS, 'unload'])
/** (item 2015) how it stands put right as the room's looked at again, or with hours of the day skipped: seen to meanwhile (`now`, dormWash's washGoes) by them, or by the owner, up the stair and down again; in
 * again, the towels are over their rack and the clothes folded. Not with somebody at it just now */
export function washSeen(h: Home, now: WashNow) {
  const l = h.line
  if (!l.plan || now.day !== h.day || (now.out === l.out && now.done === l.done) || atWash(h)) return
  l.out = now.out; l.done = now.done
  if (l.done) { h.wash = { clothes: 0, towels: 0, piled: CLOTHES, hung: TOWELS, drum: 0 }; h.done.towels = h.done.fold = 1 } else if (l.out) { h.wash.drum = 0; intoBasket(h) }
}
/** (item 2015) the owner up for the washing with the shop to be got ready: so many times everybody's pace at it */
const IN_HASTE = 1.6
/** whether there's anybody up here who'd see to a thing (not the owner, not on their way out) */
const someoneUp = (h: Home) => { for (const q of h.who.values()) if (q.id !== OWNER_AT_HOME && !q.due) return true; return false }
/** somebody sees to it as it falls due: whoever's out there already, or with nothing on, or at a thing one can leave; with the rain on it, or late, whoever there is. Never the owner */
function tendWash(h: Home, ctx: HomeCtx) {
  const l = h.line, p = l.plan
  // (nobody stays out for the air in the rain)
  if ((ctx.rain ?? 0) >= WET) for (const q of h.who.values()) if (q.act === 'breeze' && q.beats[q.n]?.s) closeUp(q)
  if ((l.done || !p) && !h.wash.drum) return
  const due = washDue(h, ctx), at = atWash(h)
  // (never got out in time: it dries indoors)
  if (!due) { if (p && !l.done && !l.out && !at && !h.forHim && sinceTen(ctx.minute) >= lastOut(p, !!ctx.stays)) l.done = true; return }
  if (at) {
    // (rain on it with some of it still in their arms: what's hung taken down on top of that, there and then)
    if (due === 'bringIn' && at.act === 'air' && !at.wish && !at.due) {
      if (at.hold) { at.act = 'bringIn'; at.beats = inBeats(l.out); at.n = 0; at.t = 0; at.way = null; at.moving = false; at.ox = at.oz = 0 } else { at.wish = 'bringIn'; closeUp(at) }
    }
    return
  }
  const rush = due === 'bringIn' && !!p && ((ctx.rain ?? 0) >= WET || sinceTen(ctx.minute) > inAt(p, ctx) + OVERDUE)
  let who: HomePerson | null = null, best = 9
  for (const q of h.who.values()) {
    if (q.id === OWNER_AT_HOME || q.due || q.wish || (!rush && (q.next || q.call))) continue
    const k = q.act === 'breeze' ? 0 : !q.act ? 1 : askable(q) ? 2 : !rush ? 9 : q.act === 'nap' || q.call ? 5 : q.pair || q.next ? 4 : 3
    if (k < best) { best = k; who = q }
  }
  // (nobody up here to: it hangs there till the owner's up for it, or the first of them back from work)
  if (!who) return
  endPair(who)
  who.wish = due
  closeUp(who)
}
// ---------------------------------------------------------------- (item 2031) the room's own things
/** whether it can be done as the room is: what's sat to only with the table out */
const able = (act: SoloAct, ctx: HomeCtx) => ctx.table || (!SEATED.has(act) && act !== 'mop')
/** the next thing of the room's to be seen to: not one somebody's at already, or about to be; no more than two of them at the housework of it at once, one with fewer than three of them there, unless
 * there's no waiting (`rush`) */
function dueNow(h: Home, ctx: HomeCtx, but?: HomePerson): Due | null {
  if (!ctx.room) return null
  BUSY.clear()
  let n = 0, all = 0
  for (const q of h.who.values()) { if (q.id !== OWNER_AT_HOME) all++; if (q !== but) for (const act of [q.act, q.wish]) if (act) { BUSY.add(act); if (ERRANDS.has(act)) n++ } }
  // (nor one with somebody where it's done: the floor round somebody lying on it)
  const taken = placesTaken(h, but ?? null, [])
  for (const act of SEEN_TO) if (inUse(act, taken)) BUSY.add(act)
  const d = ctx.room.due(BUSY)
  return d && (d.rush || n < (all > 2 ? 2 : 1)) ? d : null
}
const BUSY = new Set<string>(), SEEN_TO: readonly HomeAct[] = [...ERRAND_ACTS, 'vacuum']
const inUse = (act: HomeAct, taken: ReadonlySet<string>) => needsOf(act).some((x) => taken.has(x))
/** who's to be asked away to something first: one out for the air, one with nothing on, one at a thing that can be left; with no waiting, whoever there is (`k` 9: nobody) */
const freeness = (q: HomePerson, rush = false) => (q.act === 'breeze' ? 0 : !q.act && !q.way ? 1 : askable(q) ? 2 : !rush ? 9 : q.act === 'nap' || q.call ? 5 : q.pair || q.next ? 4 : 3)
/** the freest of them, the nearest to where it's done among those; null: nobody */
function freest(h: Home, act: SoloAct, who?: string, rush = false): HomePerson | null {
  const first = beatsOf(act, 0.5)[0], at = first.at && first.at !== 'seat' && first.at !== 'scene' ? spotAt(first.at) : null
  let best = 9, one: HomePerson | null = null
  for (const q of h.who.values()) {
    if (q.id === OWNER_AT_HOME || q.due || q.wish || (who && q.id !== who) || (!rush && (q.next || q.call))) continue
    const k = freeness(q, rush) + (at ? Math.min(0.9, Math.hypot(q.x - at.x, q.z - at.z) / 8) : 0)
    if (k < best) { best = k; one = q }
  }
  return best < 9 ? one : null
}
/** how long a thing to be seen to waits for the next of them who's done with what they're at (goOn), before whoever can leave theirs is asked away from it (s); what the player's asked for with all of them
 * busy (told they'd be along): after so long whoever there is leaves theirs for it, one at something for the room once that's done, one lying down let lie three times as long; past the last, nobody could */
const WAITS = 14, WANTED = 36, GIVEN_UP = 400
function tendRoom(h: Home, step: number, ctx: HomeCtx) {
  // (looked over a few times a second)
  if ((h.tend += step) < 0.2) return
  const dt = h.tend
  h.tend = 0
  if (h.wants.length) {
    h.wants = h.wants.filter((x) => h.t - x.at < GIVEN_UP)
    for (const x of h.wants) {
      const long = h.t - x.at, q = long > WANTED && able(x.act, ctx) && !inUse(x.act, placesTaken(h, null, [])) ? freest(h, x.act, x.who, true) : null
      if (!q || (q.act && (ERRANDS.has(q.act) || AT_WASH.has(q.act) || q.act === 'vacuum')) || ((q.act === 'nap' || q.call) && long < WANTED * 3)) continue
      h.wants = h.wants.filter((w) => w !== x)
      endPair(q)
      q.wish = x.act
      closeUp(q)
      break
    }
  }
  const d = dueNow(h, ctx)
  if (!d || !able(d.act as SoloAct, ctx)) { h.wait = 0; return }
  h.wait += dt
  if (!d.rush && h.wait < (d.soon ? WAITS / 4 : WAITS)) return
  const who = freest(h, d.act as SoloAct, d.who, d.rush)
  if (!who) return
  h.wait = 0
  if (d.rush) endPair(who)
  who.wish = d.act as SoloAct
  closeUp(who)
}
/** (the player's click on one of the room's things) one of them asked to it: whoever's free first, the nearest of those, or a certain one (`who`); at the next thing they do if nobody is just now. Who
 * they are ('' : by and by); null: nobody up here to */
export function askFor(h: Home, act: SoloAct, ctx: HomeCtx, who?: string): string | null {
  if (!someoneUp(h) || (who && !h.who.has(who))) return null
  for (const q of h.who.values()) if ((!who || q.id === who) && (q.act === act || q.wish === act)) return q.id
  const one = able(act, ctx) && !inUse(act, placesTaken(h, null, [])) ? freest(h, act, who) : null
  if (one) { one.wish = act; closeUp(one); return one.id }
  h.wants = [...h.wants.filter((x) => x.act !== act), { act, who, at: h.t }]
  return ''
}
/** what's done with the washing machine, by whoever's hand: the washing with it */
export function washBy(h: Home, d: Deed) {
  if (d === 'unload') { h.wash.drum = 0; intoBasket(h) }
  else if (d === 'gathered') { h.wash.hung = 0; h.wash.piled = 0 }
  else if (d === 'loaded') h.wash = { ...DRUM_FULL }
}
/** what somebody's just done to one of the room's things: what there is of it to the washing, to the others there; told on */
function did(h: Home, p: HomePerson, d: Deed, ctx: HomeCtx) {
  if (d === 'unload') h.wash.drum = 0
  else if (d === 'gathered' || d === 'loaded') washBy(h, d)
  // (their mugs filled: a warm drink for everyone sat at the table who can leave what they're at)
  else if (d === 'poured') for (const q of h.who.values()) if (q !== p && !q.due && !q.wish && !q.next && q.seat >= 0 && q.seat < 3 && (!q.act || askable(q)) && q.act !== 'tea') { q.wish = 'tea'; closeUp(q) }
  ctx.room?.did(p.id, d)
}

/** (the player's click on it out there) taken in now, by whoever's free first; whether there's anybody up here to (else it's for the owner to come up for: dormWash's ownersWash) */
export function askIn(h: Home): boolean {
  const p = h.line.plan
  if (!p || !h.line.out) return false
  p.in = Math.min(p.in, sinceTen(h.minute)); p.asked = true
  return someoneUp(h)
}
/** (the player's click on the machine, what's in it clean and nobody living in) the owner's own to hang out, now: he's up for it as soon as he's free (dormWash's ownersWash); whether there's any for him to */
export function airNow(h: Home): boolean {
  const p = h.line.plan, m = sinceTen(h.minute)
  if (!p?.own || h.line.done || h.line.out || m >= lastOut(p, false) || someoneUp(h)) return false
  p.out = Math.min(p.out, m)
  return true
}
/** (the player's click on the balcony's rail) one of them asked out there for some air: who; null: nobody free to, it's raining, or there's somebody out there */
export function askOut(h: Home, ctx: HomeCtx): string | null {
  if ((ctx.rain ?? 0) >= WET || placesTaken(h, null, []).has('balcony')) return null
  for (const q of h.who.values()) if (q.id !== OWNER_AT_HOME && !q.due && !q.wish && !q.next && (!q.act || askable(q))) { q.wish = 'breeze'; closeUp(q); return q.id }
  return null
}
/** whether the balcony's door's to be open for them: somebody in its doorway or nearly at it on their way through (`through`; `others`, those the room moves itself: down to work, to the bath), or out there with
 * it shut or open as it is (`out`) */
export function doorway(h: Home, others: Iterable<Pt> = []): 'through' | 'out' | null {
  let out = false
  const mid = (DOORWAY.x0 + DOORWAY.x1) / 2
  for (const q of h.who.values()) {
    if (Math.abs(q.x - mid) < IN_DOOR) return 'through'
    if (q.x > mid) out = true
    if (q.way && crosses(q.way, mid)) for (let s = 0; s <= DOOR_AHEAD * (q.pace ?? 1); s += 0.15) { alongWay(q.way, Math.min(q.len, q.s + s), A); if (Math.abs(A.x - mid) < DOOR_NEAR) return 'through' }
  }
  for (const o of others) { if (o.x > mid - 0.1 && o.x < mid + 0.6) return 'through'; if (o.x > mid) out = true }
  return out ? 'out' : null
}
/** in the doorway: this near its middle; at it on a way through, and how far ahead along it that's looked for (m) */
const IN_DOOR = 0.15, DOOR_NEAR = 0.24, DOOR_AHEAD = 0.9
/** whether a way goes from one side of the doorway to the other */
function crosses(way: readonly Pt[], mid: number) {
  let by = 0
  for (const p of way) by |= p.x > mid ? 1 : 2
  return by === 3
}

/** their pace across the room (metres a second), slower with the vacuum; at its rounds */
const WALK = 0.8, WITH_VACUUM = 0.55, ROUNDS = 0.26
/** a side step's quickest (m a second) */
const SIDE_STEP = 0.6
/** getting down onto a cushion, onto the mat to lie, and up off them (s) */
export const DOWN_S: Readonly<Record<Stance, number>> = { stand: 0.01, sit: 0.5, belly: 1.15, back: 1.15 }
export const UP_S: Readonly<Record<Stance, number>> = { stand: 0.01, sit: 0.42, belly: 0.95, back: 0.95 }
/** when in fetching something it's in their hand, and in putting it back it's out of it (s) */
export const TAKEN_AT = 0.75, PUT_AT = 0.62
/** the longest one waits for the other, and for someone to be out of the way (s) */
const WAIT_MOST = 24, HELD_MOST = 7, LOOK_MOST = 25, BIN_LOOK = 60
/** a place somebody's at waited for this long at most: longer than whoever's there waits for a way through (LOOK_MOST); the wastebasket, the last of four done with a bite at once, for the other three */
const QUEUE_MOST = 32, BIN_MOST = 45

const nameOf = (p: HomePerson, b: Beat): SpotId | 'scene' | null => (b.at === undefined ? null : b.at === 'seat' ? (`seat${Math.max(0, p.seat)}` as SpotId) : b.at === 'shelf' && p.goal === 'shelfL' ? 'shelfL' : b.at)
const spotOf = (p: HomePerson, b: Beat): (Pt & { yaw: number }) | null => { const n = nameOf(p, b); return n === 'scene' ? p.pair?.places?.[p.side] ?? null : n ? spotAt(n) : null }
/** what's only at the shelf's right end: the pads on their dock; only at its left: the fish, lying on the stool there */
const RIGHT_END: ReadonlySet<HoldId> = new Set<HoldId>(['pad']), LEFT_END: ReadonlySet<HoldId> = new Set<HoldId>(['fish'])
/** the place they'd go to for this: the shelf's nearer end that's free, for what's to be had at either; null, someone's at it (or going to it) */
function goalFor(h: Home, p: HomePerson, b: Beat): SpotId | 'scene' | null {
  if (b.at === 'scene') {
    // (nobody else on it: the open mat's theirs for it)
    const at = spotOf(p, b)
    return at && ![...h.guests, ...[...h.who.values()].filter((q) => q !== p && !q.moving && q.pair !== p.pair)].some((g) => Math.hypot(g.x - at.x, g.z - at.z) < 0.34) ? 'scene' : null
  }
  // (nor still stood there about to go)
  const free = (s: SpotId) => { const at = spotAt(s); if (h.kept.has(s) || h.guests.some((g) => Math.hypot(g.x - at.x, g.z - at.z) < 0.42)) return false; for (const q of h.who.values()) if (q !== p && (q.goal === s || (!q.moving && Math.hypot(q.x - at.x, q.z - at.z) < 0.3))) return false; return true }
  if (b.at !== 'shelf') { const n = nameOf(p, b) as SpotId; return free(n) ? n : null }
  const thing = b.hold ?? p.hold, right = spotAt('shelf'), left = spotAt('shelfL')
  const ends: SpotId[] = thing && RIGHT_END.has(thing) ? ['shelf'] : thing && LEFT_END.has(thing) ? ['shelfL'] : Math.hypot(right.x - p.x, right.z - p.z) <= Math.hypot(left.x - p.x, left.z - p.z) ? ['shelf', 'shelfL'] : ['shelfL', 'shelf']
  return ends.find(free) ?? null
}
/** the cushions in use by the others: to be sat on as they get to it, kept for a game they've said yes to, or still sat on though they're about to be off (`soon`: but not that last, those
 * who're to come to a game from another one, or are up and off to something else) */
function seatsTaken(h: Home, but: HomePerson, soon = false) {
  const out = new Set<number>()
  for (const q of h.who.values()) if (q !== but) {
    const kept = q.next && !q.next.pair.over && q.next.pair.act === 'game' ? q.next.pair.seats[q.next.side] : -1
    if (kept >= 0) { out.add(kept); if (soon) continue }
    if (q.seat >= 0) out.add(q.seat); if (q.goal === 'fold') out.add(3)
    if (q.goal?.startsWith('seat') && !(soon && q.seat >= 0 && !q.way)) out.add(+q.goal.slice(4))
  }
  return out
}
/** the cushion for them: their own, or if someone's on it another; the spare last */
function seatFor(h: Home, p: HomePerson): number {
  for (const soon of [false, true]) {
    const taken = seatsTaken(h, p, soon)
    if (!taken.has(p.k)) return p.k
    for (let k = 0; k < CUSHIONS.length; k++) if (!taken.has(k)) return k
  }
  return p.k
}
const placesTaken = (h: Home, but: HomePerson | null, and: readonly HomePerson[]) => {
  const out = new Set<string>()
  for (const q of h.who.values()) {
    if (q === but || and.includes(q)) continue
    if (q.act) for (const n of needsOf(q.act)) out.add(n)
    if (q.beats.some((b) => b.at === 'lie' || b.at === 'lieBack')) out.add('mat')
    if (q.seat === 3) out.add('corner')
  }
  return out
}
/** the room as `p` finds it (`but`: whoever'd be at it with them, not counted) */
function nowOf(h: Home, p: HomePerson, ctx: HomeCtx, but: readonly HomePerson[] = []): HomeNow {
  let watching = 0, chores = 0
  for (const q of h.who.values()) if (q !== p && !but.includes(q)) { if (q.act === 'tv') watching++; if (q.act && CHORES.has(q.act)) chores++ }
  return { minute: ctx.minute, watching, chores, tvOff: ctx.tvOff, taken: placesTaken(h, p, but), last: p.last, table: ctx.table, done: h.done, asleep: ctx.asleep, not: NOT[(h.line.done && !h.wash.drum ? 0 : 1) + ((ctx.rain ?? 0) >= WET ? 2 : 0)] }
}
/** (item 2015) what there's no doing with the washing out or still to go out (item 2031: or in the machine); in the rain; both */
const NOT: readonly (ReadonlySet<HomeAct> | undefined)[] = [undefined, new Set<HomeAct>(['fold', 'towels']), new Set<HomeAct>(['breeze']), new Set<HomeAct>(['fold', 'towels', 'breeze'])]

function begin(h: Home, p: HomePerson, act: HomeAct, beats: Beat[]) {
  p.act = act
  p.last = [act, ...p.last].slice(0, 6)
  p.beats = beats
  p.n = 0; p.t = 0; p.held = 0; p.look = 0; p.off = false
  p.r = h.rnd()
  if (CHORES.has(act)) h.done[act] = (h.done[act] ?? 0) + 1
  // (a cushion for it: the one they're on, or their own; for the game the two before the television)
  const own = beats.find((b) => b.at === 'seat'), named = beats.map((b) => b.at).find((a) => a === 'seat0' || a === 'seat1' || a === 'seat2' || a === 'seat3')
  if (named) p.seat = +named.slice(4)
  else if (own) p.seat = p.seat >= 0 && !seatsTaken(h, p).has(p.seat) ? p.seat : seatFor(h, p)
  else p.seat = beats.some((b) => b.at === 'fold') && !ARMFULS.has(act) ? 3 : -1
}
function beginSolo(h: Home, p: HomePerson, act: SoloAct, ctx: HomeCtx) {
  p.pair = null
  const r = h.rnd()
  begin(h, p, act, act === 'air' ? airBeats(h.line.out, h.wash.drum > 0) : act === 'bringIn' ? inBeats(h.line.out) : beatsOf(act, r, !placesTaken(h, p, []).has('mat') && !sceneDue(h, ctx), p.k, ctx.room?.hot() ?? true, ctx.room?.stove?.())); p.r = r
  if (act === 'practice') { p.game = gameOf(r, h.picked); h.picked = null }
}
function beginPair(h: Home, p: HomePerson, pair: HomePair, side: Side) { p.pair = pair; p.side = side; begin(h, p, pair.act, pairBeats(pair.act, side, pair.seats[side], pair.way)) }
/** left off what they're at: on to putting it away, if there's any of it to put away */
function closeUp(p: HomePerson) {
  if (p.act && ARMFULS.has(p.act)) { breakOff(p); return }
  // (item 2031: down the stair with the rubbish: up again first)
  if (p.beats[p.n]?.pose === 'descend' && !p.way) return
  const main = p.beats.findIndex((b) => b.main)
  if (main < 0 || p.n > main) return
  // (not in their hands yet: nothing to put away; not begun on: back where it was, not into the bin)
  const rest = p.n < main ? p.beats.slice(main + 1).map((b) => (b === TOSS ? PUT : b)) : p.beats.slice(main + 1)
  p.beats = p.hold ? [p.beats[p.n], ...rest] : [p.beats[p.n]]
  p.beats[0] = { ...p.beats[0], s: 0, gate: false, round: false }
  p.n = 0
}
/** (item 2015) at the washing: the piece in their hands seen to, what else they have of it back in its basket; nothing in their arms yet, left there and then */
function breakOff(p: HomePerson) {
  const b = p.beats[p.n]
  if (b?.pose === 'drop') return
  if (!p.hold) { p.beats = []; p.n = 0; p.way = null; p.moving = false; p.ox = p.oz = 0; return }
  p.beats = !b || b.pose === 'scoop' || b.pose === 'unload' || b.pose === 'gather' || b.pose === 'stuff' ? [DROP] : [p.way || p.t < 0.3 ? { ...b, s: 0 } : b, DROP]
  p.n = 0
}
/** whether they can be asked away to something with another: at a thing one can leave, a while at it already, not on their way (nor asked to something by the player already) */
const askable = (q: HomePerson) => !q.due && !q.call && !q.next && !q.wish && !q.pair && !q.way && !!q.act && LEAVES.has(q.act) && !!q.beats[q.n]?.main && q.t > 5

type Choice = { act: SoloAct } | { act: PairAct; ids: readonly string[] }
/** what they'd do next */
function choose(h: Home, p: HomePerson, ctx: HomeCtx, any = false, no?: ReadonlySet<HomeAct>): Choice | null {
  const now = nowOf(h, p, ctx), me = { ...ctx.of(p.id) }, owner = p.id === OWNER_AT_HOME, can = (q: HomePerson) => !q.pace && (any ? !q.pair && !q.next && !q.due : askable(q))
  const list: [Choice, number][] = [], seat = p.seat >= 0 ? p.seat : seatFor(h, p)
  // (something between two of them still to be seen today: the open mat's left for it, mostly)
  const kept = sceneDue(h, ctx) ? MAT_KEPT : 1
  for (const act of SOLO_ACTS) if ((!owner || act === 'tea' || act === 'tv') && !(seat === 3 && ON_TABLE.has(act))) {
    const w = weightOf(act, me, now)
    if (w) list.push([{ act }, w * (owner ? 0.6 : 1) * (needsOf(act).includes('mat') ? kept : 1) * (ctx.room ? ctx.room.lean(act, p.id) : OF_THE_ROOM.has(act) ? 0 : 1)])
  }
  for (const q of h.who.values()) {
    if (q === p || !can(q)) continue
    const their = nowOf(h, q, ctx, [p]), ours = nowOf(h, p, ctx, [q]), k = together(ctx.bond(p.id, q.id)) * (owner || q.id === OWNER_AT_HOME ? 1.6 : 1), you = { ...ctx.of(q.id) }, ids = [p.id, q.id]
    const both = (act: PairAct) => Math.sqrt(weightOf(act, me, ours) * weightOf(act, you, their)), stands = ctx.scene?.(p.id, q.id)
    if (!stands?.apart) for (const act of PAIR_ACTS) list.push([{ act, ids }, both(act) * k])
    // (what there is to see of how it stands between them: not seen yet today, soon; two who've made it up, the once)
    if (stands?.act) { const seen = h.seen.has(sceneKey(stands.act, ids)); list.push([{ act: stands.act, ids }, both(stands.act) * (seen ? (stands.act === 'amends' ? 0 : 1) : UNSEEN)]) }
  }
  const three = ctx.trio?.(), others = three?.ids.includes(p.id) ? three.ids.filter((id) => id !== p.id).map((id) => h.who.get(id)) : []
  if (three && others.length === 2 && others.every((q) => q && can(q))) list.push([{ act: three.act, ids: three.ids }, weightOf(three.act, me, nowOf(h, p, ctx, others as HomePerson[])) * (h.seen.has(sceneKey(three.act, three.ids)) ? 1 : UNSEEN * 2)])
  // (their two cushions before the television for the game: nobody else on them)
  const held = (c: Choice) => (c.act === 'game' && 'ids' in c ? gameSeatsHeld(h, c.ids) : c.act === 'practice' && seatsTaken(h, p).has(1))
  return pick(list.map(([c, w]) => [c, no?.has(c.act) || held(c) ? 0 : w] as [Choice, number]), h.rnd())
}
/** (item 2031) what takes the room's own things: not without them */
const OF_THE_ROOM: ReadonlySet<HomeAct> = new Set<HomeAct>(ROOM_ACTS)
/** how much less any of them take to what's done on the open mat while a scene of two of theirs is still to come */
const MAT_KEPT = 0.15
/** whether how it stands between any of those up here has something to show for it that's not been seen yet today */
function sceneDue(h: Home, ctx: HomeCtx): boolean {
  const l = [...h.who.keys()], three = ctx.trio?.()
  if (three && three.ids.every((id) => h.who.has(id)) && !h.seen.has(sceneKey(three.act, three.ids))) return true
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const s = ctx.scene?.(l[i], l[j]); if (s?.act && !h.seen.has(sceneKey(s.act, [l[i], l[j]]))) return true }
  return false
}
const gameSeatsHeld = (h: Home, but: readonly string[]) => [...h.who.values()].some((q) => !but.includes(q.id) && (q.seat === 1 || q.seat === 2))
const sceneKey = (act: PairAct, ids: readonly string[]) => `${act}|${[...ids].sort().join('|')}`

/** late: somebody's just had their bath */
const lateNow = (m: number) => m >= 21 * 60 + 30 || m < 6 * 60
function newPair(h: Home, act: PairAct, who: readonly string[]): HomePair {
  if (isScene(act)) {
    const seed = h.rnd(), way = wayOf(act, h.rnd(), lateNow(h.minute))
    return scenePair(h, act, who, seed, way)
  }
  const [a, b] = who
  // (for the game whoever's on one of its two cushions already stays on it)
  const sa = h.who.get(a)?.seat, sb = h.who.get(b)?.seat, first = sa === 1 || sa === 2 ? sa : sb === 1 ? 2 : sb === 2 ? 1 : 2
  const pair: HomePair = { act, ids: [a, b], here: [false, false], on: false, t: 0, len: pairLong(act, h.rnd()), waited: 0, over: false, seed: h.rnd(), seats: [first, 3 - first], places: null, way: null, end: 0 }
  // (which game it's to be: the one the player picked, else as it falls)
  if (act === 'game') { pair.game = gameOf(pair.seed, h.picked); h.picked = null }
  return pair
}
/** the two (or three: the one in the middle last) of one of heartScenes': each to the place nearer them, so nobody crosses in front of anybody */
function scenePair(h: Home, act: SceneAct, who: readonly string[], seed: number, way: SweetId | null): HomePair {
  const places = placesOf(act, way), at = (id: string) => h.who.get(id) ?? { x: 0, z: 0 }, mid = THREE_SCENES.has(act) ? who.slice(2) : []
  let two = who.slice(0, 2)
  const far = (l: readonly string[]) => l.reduce((s, id, i) => s + Math.hypot(at(id).x - places[i].x, at(id).z - places[i].z), 0)
  if (far([two[1], two[0]]) < far(two)) two = [two[1], two[0]]
  const ids = [...two, ...mid]
  h.seen.add(sceneKey(act, ids))
  return { act, ids, here: ids.map(() => false), on: false, t: 0, len: pairLong(act, 0, way), waited: 0, over: false, seed, seats: ids.map(() => -1), places, way, end: 0 }
}
/** whether there's a way through to where that's done, past those sat and lying about (nobody climbs over anyone) */
function wayTo(h: Home, p: HomePerson, b: Beat): boolean {
  const to = b.round ? VACUUM_WAY[0] : spotOf(p, b)
  if (!to || Math.hypot(to.x - p.x, to.z - p.z) < 0.05) return true
  const others = inTheWay(h, p)
  return clearOfAll(wayBetween(p, to, others), others)
}
/** sat (or, with no table out, stood) with nothing to do a moment */
function idle(h: Home, p: HomePerson, ctx: HomeCtx, s: number) {
  p.act = null; p.pair = null; p.n = 0; p.t = 0
  if (ctx.table) { p.seat = p.seat >= 0 ? p.seat : seatFor(h, p); p.beats = [{ at: 'seat', stance: 'sit', pose: 'idle', s }] } else { p.seat = -1; p.beats = [{ stance: 'stand', pose: 'idle', s }] }
}
/** at the next thing */
function goOn(h: Home, p: HomePerson, ctx: HomeCtx) {
  if (p.due) { if (p.next) { p.next.pair.over = true; p.next = null } idle(h, p, ctx, 3); return }
  if (p.next) { const n = p.next; p.next = null; if (!n.pair.over) { beginPair(h, p, n.pair, n.side); return } }
  const wish = p.wish
  if (wish) { p.wish = null; if (!AIRS.has(wish) && able(wish, ctx)) { beginSolo(h, p, wish, ctx); return } }
  // (item 2015: the washing to go out, or to come in, and nobody at it yet)
  // (the owner only as he's come up the stair for it, and there's something of it to do yet)
  const his = p.id === OWNER_AT_HOME ? h.forHim : null
  if (his) h.forHim = null
  const wash = p.id !== OWNER_AT_HOME ? washDue(h, ctx) : his && !h.line.done && (his === 'air' ? h.line.out < WASH_ALL : h.line.out > 0) ? his : null
  if (wash && !atWash(h, p)) { beginSolo(h, p, wash, ctx); return }
  // (that done, he's off down again: nothing else begun)
  if (p.pace) { p.act = null; p.pair = null; p.n = 0; p.t = 0; p.beats = [{ stance: 'stand', pose: 'idle', s: 1 }]; return }
  // (item 2031: what the player's asked for with nobody free to; what there is about the room to be seen to)
  const w = p.id === OWNER_AT_HOME || !h.wants.length ? -1 : h.wants.findIndex((x) => (!x.who || x.who === p.id) && able(x.act, ctx) && !inUse(x.act, placesTaken(h, p, [])))
  if (w >= 0) { beginSolo(h, p, h.wants.splice(w, 1)[0].act, ctx); return }
  const due = p.id === OWNER_AT_HOME ? null : dueNow(h, ctx, p)
  if (due && (!due.who || due.who === p.id) && able(due.act as SoloAct, ctx)) { beginSolo(h, p, due.act as SoloAct, ctx); return }
  // (what they come up with first that there's a way through to)
  let c: Choice | null = null
  const no = new Set<HomeAct>()
  for (let k = 0; k < 6; k++) {
    c = choose(h, p, ctx, false, no)
    if (!c || c.act === 'chat' || c.act === 'tea' || c.act === 'handheld' || p.seat < 0) break
    if ('ids' in c && isScene(c.act)) { if (roomFor(h, c.act, c.ids)) break; no.add(c.act); c = null; continue }
    const first = 'ids' in c ? pairBeats(c.act, 0)[0] : beatsOf(c.act, 0.5)[0]
    if ((first.round || goalFor(h, p, first)) && wayTo(h, p, first)) break
    no.add(c.act); c = null
  }
  if (!c) { idle(h, p, ctx, ctx.table ? 6 : 1.5); return }
  if ('ids' in c) {
    const pair = newPair(h, c.act, c.ids)
    for (const [i, id] of pair.ids.entries()) {
      const q = h.who.get(id)!
      if (q === p) beginPair(h, p, pair, i as Side)
      else { q.next = { pair, side: i as Side }; closeUp(q) }
    }
  } else beginSolo(h, p, c.act, ctx)
}
/** whether everyone of it can get to one of its places, past whoever else is about */
function roomFor(h: Home, act: SceneAct, ids: readonly string[]) {
  const places = placesOf(act, null), others = [...h.who.values()].filter((q) => !ids.includes(q.id)).flatMap((q) => along(q)).concat(h.guests)
  return ids.every((id, i) => { const q = h.who.get(id); return q && clearOfAll(wayBetween(q, places[i], others), others) && !others.some((o) => Math.hypot(o.x - places[i].x, o.z - places[i].z) < BODY_R * 2 - 0.02) })
}
/** (asked for by the player: the owner's to sit the two down) the two, or three, of them to it at once, whatever they're at put away first; whether there's anybody to */
export function askScene(h: Home, act: SceneAct, who: readonly string[], way: SweetId | null = null): HomePair | null {
  if (who.some((id) => !h.who.has(id) || h.who.get(id)!.due)) return null
  for (const id of who) endPair(h.who.get(id)!)
  const pair = scenePair(h, act, who, h.rnd(), way)
  for (const [i, id] of pair.ids.entries()) { const q = h.who.get(id)!; q.next = { pair, side: i as Side }; closeUp(q) }
  return pair
}

/** someone in the room from now on: up the stair, stood at its head (`from`), or, the room only now looked at, in the middle of something (null) */
export function enterHome(h: Home, id: string, k: number, from: Pt | null, ctx: HomeCtx): HomePerson {
  const at = from ?? spotAt(`seat${k}` as SpotId)
  const p: HomePerson = { id, k, x: at.x, z: at.z, yaw: from ? -Math.PI / 2 : spotAt(`seat${k}` as SpotId).yaw, stance: 'stand', low: 0, act: null, beats: [], n: 0, t: 0, way: null, len: 0, s: 0, goal: null, moving: false,
    hold: null, seat: -1, pair: null, side: 0, next: null, last: [], seed: h.rnd(), r: h.rnd(), held: 0, look: 0, off: false, ox: 0, oz: 0, call: false, due: false, game: 'race', wish: null }
  // (item 2015: the owner up for the washing: straight to it, no dawdling; the room only now looked at, out at the pole with it)
  const his = id === OWNER_AT_HOME && !!h.forHim
  if (his) p.pace = IN_HASTE
  h.who.set(id, p)
  if (from || his) {
    goOn(h, p, ctx)
    if (!from && p.act && AIRS.has(p.act)) { if (p.act === 'air') h.wash.drum = h.wash.clothes = h.wash.towels = 0; midway(h, p, 0.05) }
    return p
  }
  if (!ctx.table) { idle(h, p, ctx, 1); return p }
  const c = choose(h, p, ctx, true)
  if (!c) { goOn(h, p, ctx); return p }
  if ('ids' in c) atOnce(h, newPair(h, c.act, c.ids))
  else { beginSolo(h, p, c.act, ctx); midway(h, p) }
  return p
}
/** all of them there already, at it a little while (one of heartScenes': from its start, to be seen whole) */
function atOnce(h: Home, pair: HomePair) {
  for (const id of pair.ids) endPair(h.who.get(id)!)
  pair.over = false
  for (const [i, id] of pair.ids.entries()) { const q = h.who.get(id)!; beginPair(h, q, pair, i as Side); midway(h, q); pair.here[i] = true }
  pair.on = true; pair.t = pair.places ? 0 : pair.len * 0.4 * h.rnd()
}
/** already there, in the middle of it */
export function midway(h: Home, p: HomePerson, k = 0.1 + 0.5 * h.rnd()) {
  p.n = Math.max(0, p.beats.findIndex((b) => b.main))
  const b = p.beats[p.n], at = b.round ? { ...VACUUM_WAY[1], yaw: Math.PI / 2 } : spotOf(p, b)
  if (at) { p.x = at.x; p.z = at.z; p.yaw = b.turn === 'tv' ? facing(p, TV_AT) : at.yaw }
  p.goal = nameOf(p, b)
  p.stance = b.stance; p.low = 1; p.way = null; p.moving = false
  p.hold = b.hold ?? null
  p.t = Number.isFinite(b.s) ? b.s * k : 0
  if (b.round) { p.way = [...VACUUM_WAY]; p.len = lengthOfWay(p.way); p.s = p.len * k }
  washing(h, p, b)
}
/** when in folding a piece it's out of the basket, and on the pile; when in hanging a towel it's over the bar (s into each) */
export const FOLD_OUT = 0.85, FOLD_DOWN = 4.5, HUNG_AT = 2.5
/** the washing as far as whoever's at it has got with it */
function washing(h: Home, p: HomePerson, b: Beat) {
  if (b.pose === 'fold') {
    const n = Math.floor(p.t / FOLD_S), u = p.t - n * FOLD_S, all = BASKET_FULL.clothes
    h.wash.clothes = Math.max(0, all - n - (u > FOLD_OUT ? 1 : 0)); h.wash.piled = Math.min(all, n + (u > FOLD_DOWN ? 1 : 0))
  } else if ((b.pose === 'scoop' || b.pose === 'unload') && p.act === 'air') { if (p.hold) h.wash.clothes = h.wash.towels = h.wash.drum = 0 }
  // (item 2015: out on the balcony: over the pole, or off it, at the top of their hop)
  else if (b.pose === 'air') h.line.out = Math.max(h.line.out, b.piece! + (p.t >= AIR.at ? 1 : 0))
  else if (b.pose === 'bringIn') h.line.out = Math.min(h.line.out, b.piece! + (p.t >= BRING.at ? 0 : 1))
  else if (b.pose === 'scoop') h.wash.towels = p.hold === 'bundle' ? 0 : BASKET_FULL.towels
  else if (b.pose === 'towels') { const n = Math.floor(p.t / HANG_S); h.wash.towels = 0; h.wash.hung = Math.min(BASKET_FULL.towels, n + (p.t - n * HANG_S > HUNG_AT ? 1 : 0)) }
}
const endPair = (p: HomePerson) => { if (p.pair) p.pair.over = true; if (p.next) { p.next.pair.over = true; p.next = null } }
/** just up in the morning, stood by where their futon was: a good stretch there and then */
export function wakeHome(h: Home, id: string, k: number, at: Pt & { yaw: number }, ctx: HomeCtx): HomePerson {
  const p = enterHome(h, id, k, at, ctx)
  p.yaw = at.yaw
  if (p.next) p.next = null
  if (p.pair) { p.pair.over = true; p.pair = null }
  p.act = 'stretch'; p.beats = [{ stance: 'stand', pose: 'stretch', s: 15, main: true, turn: 'front' }]; p.n = 0; p.t = 0; p.seat = -1; p.last = ['stretch']
  return p
}
/** wanted elsewhere in a moment (`on`), or not after all: what they're at left off and put away, whoever they're at it with left to something else */
export function callAway(h: Home, id: string, on = true) {
  const p = h.who.get(id)
  if (!p || p.due === on) return
  p.due = on
  if (!on) return
  endPair(p)
  closeUp(p)
}
/** out of the room (off down the stair, into the bath, to bed): whoever they were with left to something else */
export function leaveHome(h: Home, id: string) {
  const p = h.who.get(id)
  if (!p) return
  endPair(p)
  // (item 2015: with the washing in their arms: back in its basket)
  if (p.hold === 'bundle' && p.act && ARMFULS.has(p.act)) intoBasket(h)
  h.who.delete(id)
}
/** whoever's there who isn't one of `ids` (they've moved out of the room, or been let go) gone from it: anyone they were at something with free for something else, nobody left waiting for them.
 * Those gone from it */
export function onlyThose(h: Home, ids: ReadonlySet<string>): string[] {
  const gone = [...h.who.keys()].filter((id) => !ids.has(id))
  for (const id of gone) leaveHome(h, id)
  return gone
}
/** at once at `act` (to be looked at, in development; asked for by the player), with someone if it takes two; already in the middle of it (`there`) */
export function setAct(h: Home, id: string, act: HomeAct, other: string | readonly string[] | null, ctx: HomeCtx, there = true, way: SweetId | null = null): boolean {
  const p = h.who.get(id), others = other === null ? [] : typeof other === 'string' ? [other] : other
  if (!p || others.some((o) => !h.who.has(o))) return false
  const pairs = (PAIR_ACTS as readonly string[]).includes(act)
  if (pairs || isScene(act)) {
    if (!others.length) return false
    const ids = [id, ...others]
    for (const o of ids) endPair(h.who.get(o)!)
    const pair = isScene(act) ? scenePair(h, act, ids, h.rnd(), way ?? wayOf(act, h.rnd(), lateNow(h.minute))) : newPair(h, act as PairAct, ids)
    if (there) { atOnce(h, pair); if (!pair.places) pair.t = 0 } else for (const [i, o] of pair.ids.entries()) beginPair(h, h.who.get(o)!, pair, i as Side)
    return true
  }
  endPair(p)
  // (item 2015: the washing where it'd be for it)
  if (AIRS.has(act)) {
    h.line.out = act === 'air' ? 0 : WASH_ALL; h.line.done = false; h.line.plan ??= { out: 0, in: 280, dusk: 430, wet: Infinity }
    h.wash.drum = 0
    intoBasket(h)
    if (there) h.wash.clothes = h.wash.towels = 0
  }
  beginSolo(h, p, act as SoloAct, ctx)
  if (there) midway(h, p, 0.05)
  return true
}

/** the two at the game just now, or on their way to it (null: nobody) */
export function gamePair(h: Home): HomePair | null {
  for (const p of h.who.values()) for (const q of [p.pair, p.next?.pair]) if (q?.act === 'game' && !q.over) return q
  return null
}
/** whoever's at it by themselves just now, pad in hand */
export function gameAlone(h: Home): HomePerson | null {
  for (const p of h.who.values()) if (p.act === 'practice' && !p.way && p.low >= 1 && p.beats[p.n]?.main) return p
  return null
}
/** two of those up here asked to a game (the player's click on the console): whoever's on its two cushions already, whoever's free, a nap the last broken into; they put away what
 * they have and come. Who they are; null with fewer than two about */
export function askToGame(h: Home): readonly string[] | null {
  const on = gamePair(h)
  if (on) return on.ids
  const rank = (p: HomePerson) => (p.seat === 1 || p.seat === 2 ? 0 : p.id === OWNER_AT_HOME ? 1 : p.act === 'nap' ? 9 : p.pair ? 4 : 3)
  const [a, b] = [...h.who.values()].filter((p) => !p.due).sort((x, y) => rank(x) - rank(y))
  if (!a || !b) return null
  endPair(a); endPair(b)
  const pair = newPair(h, 'game', [a.id, b.id])
  a.next = { pair, side: 0 }; b.next = { pair, side: 1 }
  closeUp(a); closeUp(b)
  return pair.ids
}
/** one of them set to it by themselves (the player's click, with nobody to play against) */
export function askToPractise(h: Home): string | null {
  const p = [...h.who.values()].find((q) => !q.due && q.id !== OWNER_AT_HOME)
  if (!p) return null
  if (p.act === 'practice') return p.id
  endPair(p)
  p.wish = 'practice'
  closeUp(p)
  return p.id
}
/** another game from the start (the player's pick on the console), whoever's at it */
export function anotherGame(h: Home, game: GameId) {
  const p = gamePair(h), one = gameAlone(h)
  if (p) { p.game = game; if (p.on) { p.t = 0; p.len = pairLong('game', h.rnd()); p.seed = h.rnd() } } else if (one) { one.game = game; one.t = 0; one.r = h.rnd() } else h.picked = game
}
/** enough of it: this match's end, then the pads put back; or there and then (`now`: the set switched off on them) */
export function endGame(h: Home, now = false) {
  const p = gamePair(h), one = gameAlone(h)
  if (p) {
    if (!p.on || now || p.t < OPENING) p.over = true
    else p.t = Math.max(p.t, p.len - RESULT)
  } else if (one) { const s = one.beats[one.n].s; one.t = now || one.t < OPENING ? s : Math.max(one.t, s - RESULT) }
}

/** along someone lying, from their feet (m) */
const LYING = [0.12, 0.4, 0.68]
/** where the ones not walking are, for the way to go round them: lying, all along them */
function inTheWay(h: Home, but: HomePerson): Pt[] {
  const out: Pt[] = [...h.guests]
  for (const q of h.who.values()) {
    if (q === but) continue
    // (one on their way somewhere: where they're going, they'll be there by then)
    if (q.way && q.moving) { const e = q.way.at(-1)!; out.push({ x: e.x, z: e.z }); continue }
    out.push(...along(q))
  }
  return out
}
/** where one is, lying all along them */
function along(q: HomePerson): Pt[] {
  if (q.stance !== 'belly' && q.stance !== 'back') return [{ x: q.x, z: q.z }]
  const s = q.stance === 'belly' ? 1 : -1
  return LYING.map((d) => ({ x: q.x + Math.sin(q.yaw) * d * s, z: q.z + Math.cos(q.yaw) * d * s }))
}
const A: Pt = { x: 0, z: 0 }, B: Pt = { x: 0, z: 0 }
/** whether, setting off now, they'd walk into someone who's already on their way (a little sooner or later than they'd be: nobody walks to the second) */
function crossed(h: Home, p: HomePerson, way: Pt[], len: number) {
  for (const q of h.who.values()) {
    if (q === p || !q.way || !q.moving) continue
    const end = Math.max(len, q.len - q.s) / WALK + 0.6
    for (let t = 0; t <= end; t += 0.12) {
      alongWay(way, Math.min(len, t * WALK), A)
      for (const off of [-0.7, 0, 0.5]) {
        alongWay(q.way, Math.max(q.s, Math.min(q.len, q.s + (t + off) * WALK)), B)
        if (Math.hypot(A.x - B.x, A.z - B.z) < BODY_R * 2 + 0.03) return true
      }
    }
  }
  return false
}
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const STEP_TO: Pt & { yaw: number } = { x: 0, z: 0, yaw: 0 }
/** (item 2015) along under the pole from one piece's place to the next: a step or two sideways, still turned to it */
export const sidling = (p: HomePerson) => !!p.way && p.len < 0.45 && !!p.act && AIRS.has(p.act) && p.beats[p.n]?.piece !== undefined

function walk(h: Home, p: HomePerson, dt: number) {
  const b = p.beats[p.n], round = !!b?.round
  // (gathering way as they set off, slowing as they come to it; held back behind someone right before them; one in haste into their stride a little on: the balcony's door is open for them by then)
  const top = (round ? ROUNDS : p.hold === 'vacuum' ? WITH_VACUUM : WALK) * (p.pace ? 1 + (p.pace - 1) * Math.min(1, p.s / 0.7) : 1)
  let v = top * Math.min(1, 0.35 + p.s / 0.25, 0.3 + (p.len - p.s) / 0.22)
  for (const q of h.who.values()) {
    if (q === p) continue
    const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz)
    if (q.moving && d < 0.62 && (dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / Math.max(1e-6, d) > 0.35 && p.id > q.id) v *= Math.max(0.05, (d - 0.42) / 0.2)
  }
  for (const g of h.guests) { const dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz); if (d < 0.75 && (dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / Math.max(1e-6, d) > 0.2) v *= Math.max(0, (d - 0.5) / 0.25) }
  p.s += v * dt
  p.moving = v > 0.02
  STEP_TO.yaw = p.yaw
  stepAlong(p.way!, p.len, p.s, STEP_TO)
  // (someone met on the way: each a step to their own left, where there's room for it; `l` how far to their left they'd step for whoever's on their right, `r` to their right)
  let l = 0, r = 0
  const fx = Math.sin(STEP_TO.yaw), fz = Math.cos(STEP_TO.yaw)
  for (const q of h.who.values()) {
    if (q === p) continue
    const dx = q.x - STEP_TO.x, dz = q.z - STEP_TO.z, on = dx * fx + dz * fz, left = dx * fz - dz * fx
    if (on < -0.25 || on > 0.75) continue
    const room = BODY_R * 2 + 0.04 - Math.abs(left)
    // (both of them walking share it, each to their own left; one stood or sat there's gone round whichever side's the nearer)
    if (room <= 0) continue
    if (q.moving) l = Math.max(l, room * 0.6); else if (left > 0) r = Math.max(r, room); else l = Math.max(l, room)
  }
  // (between two of them: the middle)
  let aside = l && r ? (l - r) / 2 : l - r
  aside = Math.max(-0.26, Math.min(0.26, aside)) * Math.min(1, p.s / 0.3, (p.len - p.s) / 0.35)
  while (Math.abs(aside) > 0.02 && clearAt(STEP_TO.x + fz * aside, STEP_TO.z - fx * aside) < 0.15) aside *= 0.7
  // (eased out to it and back in, no quicker than a side step; the whole of it in the room's own frame, so a turn in the way doesn't swing them about)
  const tx = fz * aside - p.ox, tz = -fx * aside - p.oz, off = Math.hypot(tx, tz), k = off > 1e-6 ? Math.min(1, dt * 5, (SIDE_STEP * dt) / off) : 0, end = Math.min(1, (p.len - p.s) / 0.25)
  p.ox += tx * k; p.oz += tz * k
  p.x = STEP_TO.x + p.ox * end; p.z = STEP_TO.z + p.oz * end
  p.yaw += wrap((sidling(p) ? spotOf(p, b)!.yaw : STEP_TO.yaw) - p.yaw) * Math.min(1, dt * (round ? 4 : 9))
  if (round) p.t += dt
  if (p.s >= p.len - 1e-3) {
    const e = p.way!.at(-1)!
    p.x = e.x; p.z = e.z
    p.way = null; p.moving = false; p.ox = p.oz = 0
    if (round) { p.n++; p.t = 0 }
  }
}

/** on by `dt` seconds of the game's */
export function stepHome(h: Home, dt: number, ctx: HomeCtx) {
  h.t += dt; h.minute = ctx.minute
  tendWash(h, ctx)
  tendRoom(h, dt, ctx)
  for (const p of [...h.who.values()]) stepOne(h, p, Math.min(dt, 0.12), ctx)
}
function stepOne(h: Home, p: HomePerson, dt: number, ctx: HomeCtx) {
  if (p.way) { const n = p.n; walk(h, p, dt); if (p.n > n && p.act === 'vacuum') ctx.room?.did(p.id, 'swept'); return }
  p.moving = false
  if (p.n >= p.beats.length) { p.hold = null; goOn(h, p, ctx); return }
  const b = p.beats[p.n]
  if (b.round) {
    p.goal = null
    // (round the mat with it: from the dock out to where the rounds begin, then along them)
    const out = wayBetween(p, VACUUM_WAY[0], inTheWay(h, p))
    p.way = [...out, ...VACUUM_WAY.slice(1)]
    p.len = lengthOfWay(p.way); p.s = 0
    return
  }
  const at = spotOf(p, b), far = !!at && Math.hypot(at.x - p.x, at.z - p.z) > 0.03
  if (far || p.stance !== b.stance) {
    // (someone else at the shelf: they stay as they are till it's free, still sat)
    if (far && !p.off) {
      const goal = goalFor(h, p, b)
      if (!goal && p.held < (b.at === 'bin' ? BIN_MOST : QUEUE_MOST)) { p.held += dt; return }
      p.goal = goal ?? nameOf(p, b); p.off = true; p.held = 0
    }
    // (up off where they are first)
    if (p.low > 0 && p.stance !== 'stand') { p.low = Math.max(0, p.low - dt / UP_S[p.stance]); return }
    p.stance = 'stand'; p.low = 0
    if (!far) { p.stance = b.stance; p.low = b.stance === 'stand' ? 1 : 0; p.t = 0; return }
    const to = spotOf(p, b)!, way = wayBetween(p, to, inTheWay(h, p)), len = lengthOfWay(way)
    if (len < 0.03) { p.x = to.x; p.z = to.z; p.off = false; return }
    // (someone on their way across: a moment, till they're by)
    if (crossed(h, p, way, len) && p.held < HELD_MOST) { p.held += dt; p.yaw += wrap(Math.atan2(way[1].x - p.x, way[1].z - p.z) - p.yaw) * Math.min(1, dt * 5); return }
    p.held = 0; p.off = false
    p.way = way; p.len = len; p.s = 0; p.t = 0; p.moving = true
    return
  }
  // (there: round to the way it's done, down onto it)
  const q = p.pair ? h.who.get(otherOf(p.pair, p.side)) : undefined
  const aim = b.turn === 'front' ? across(p) : b.turn === 'tv' ? facing(p, TV_AT) : b.turn === 'them' && q ? facing(p, q) : at ? at.yaw : offWall(p, p.yaw)
  p.yaw += wrap(aim - p.yaw) * Math.min(1, dt * (p.stance === 'belly' || p.stance === 'back' ? 9 : 5))
  if (p.low < 1) {
    // (lying down, turned to it first)
    if ((p.stance === 'belly' || p.stance === 'back') && p.low === 0 && Math.abs(wrap(aim - p.yaw)) > 0.25) return
    p.low = Math.min(1, p.low + dt / DOWN_S[p.stance])
    if (p.low < 1) return
  }
  const was = p.t
  p.t += dt * (p.pace ?? 1)
  if (b.pose === 'take' && was < TAKEN_AT && p.t >= TAKEN_AT) p.hold = b.hold ?? null
  else if ((b.pose === 'put' || b.pose === 'toss') && was < PUT_AT && p.t >= PUT_AT) p.hold = null
  else if (b.pose === 'grab' && was < 0.6 && p.t >= 0.6) p.hold = 'vacuum'
  else if (b.pose === 'dock' && was < 0.7 && p.t >= 0.7) p.hold = null
  else if (b.pose !== 'take' && b.pose !== 'grab' && b.pose !== 'scoop' && b.takes === undefined && b.hold && p.hold !== b.hold && b.pose !== 'dock') p.hold = b.hold
  else if (b.pose === 'scoop' && was < 0.9 && p.t >= 0.9) p.hold = 'bundle'
  // (item 2015: the washing back in its basket; all of it in from the balcony, folded there and then, or, wet, its towels hung indoors)
  else if (b.pose === 'drop' && was < DROP_AT && p.t >= DROP_AT) {
    p.hold = null
    intoBasket(h)
    // (the owner leaves it in its basket: he's wanted at his fire)
    if (!h.line.out && p.act === 'bringIn') { h.line.done = true; if (!p.wish && p.id !== OWNER_AT_HOME) p.wish = (ctx.rain ?? 0) >= WET ? 'towels' : 'fold' }
  }
  // (item 2031: a thing of the room's done to: what's in their hands from then on, what's come of it)
  if (b.does || b.takes !== undefined) {
    const at = b.doesAt ?? 0.6
    if (was < at && p.t >= at) { if (b.takes !== undefined) p.hold = b.takes; if (b.does) did(h, p, b.does, ctx) }
  }
  if (b.pose === 'toss' && was < PUT_AT && p.t >= PUT_AT) ctx.room?.did(p.id, 'tossed')
  washing(h, p, b)
  if (b.gate && p.pair) {
    const pair = p.pair
    pair.here[p.side] = true
    // (the first of those there keeps the time of it; anybody gone, it's over)
    if (pair.ids.findIndex((id, i) => pair.here[i] && h.who.get(id)?.pair === pair) === p.side) {
      if (pair.ids.some((id) => { const o = h.who.get(id); return !o || (o.pair !== pair && o.next?.pair !== pair) })) pair.over = true
      else if (!pair.on) {
        if (pair.here.every(Boolean)) { pair.on = true; pair.t = 0 }
        else { pair.waited += dt; if (pair.waited > WAIT_MOST) pair.over = true }
      } else {
        pair.t += dt
        if (pair.t >= pair.len) { h.shared.push({ act: pair.act, ids: pair.ids }); pair.over = true }
      }
    }
    if (pair.over) { p.pair = null; p.n++; p.t = 0 }
    return
  }
  if (p.t >= b.s) {
    // (off to where the next of it's done once there's a way through; at it still till then)
    const next = p.beats[p.n + 1]
    const most = next?.at === 'bin' ? BIN_LOOK : LOOK_MOST
    if (next && p.look < most && Math.floor(p.t * 2) !== Math.floor(was * 2)) { p.look += 0.5; if ((next.round || goalFor(h, p, next)) && wayTo(h, p, next)) p.look = most }
    if (next && p.look < most) return
    // (item 2031: the floor's been gone over, the table: whoever's turn it was)
    if (b.main && (p.act === 'vacuum' || p.act === 'wipe')) ctx.room?.did(p.id, 'swept')
    p.look = 0; p.n++; p.t = 0
  }
}

/** (item 2031) off down the stair with the rubbish, or up it again: how far up it they are (1 at its head .. 0 out of sight at its foot); null: not on it */
export const onErrand = (p: HomePerson): number | null => (p.beats[p.n]?.pose === 'descend' && !p.way ? stairAt(p.t) : null)
const gone = (p: HomePerson) => (onErrand(p) ?? 1) < 1
/** whether they're settled and near enough to have a word with someone (game/world/dormNow's DORM_SAT) */
export const canTalk = (p: HomePerson) => !p.moving && !gone(p) && !p.way && !(p.act && TOO_LOUD.has(p.act)) && (p.low >= 1 || p.stance === 'stand')
/** whether one of them wants the television on: watching it, at the game on it, or with it going in the background of a chat or a bite */
export const wantsTv = (p: HomePerson) => !p.way && p.low >= 1 && !!p.act && TV_ON.has(p.act) && !!p.beats[p.n]?.main
const TV_ON: ReadonlySet<HomeAct> = new Set<HomeAct>(['tv', 'game', 'practice', 'chat', 'supper'])
/** the way from where they are to somewhere (the stair's head, the bathroom's door, their futon), round whoever's about */
export const wayOut = (h: Home, id: string, to: Pt = STAIR_TOP): Pt[] | null => { const p = h.who.get(id); return p ? wayBetween(p, to, inTheWay(h, p)) : null }
