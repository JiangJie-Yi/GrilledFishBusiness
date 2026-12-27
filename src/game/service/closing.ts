/**
 * The night's shutting by who's still in, not by the clock alone (item 1842, the Commander's, 12-23: a busy night at x3, the day's sheet up at 07:13 and three
 * customers still in the till's line gone with it). As a real shop does it: whoever's sat on done is asked if they'd like the bill, the staff go home once the last
 * customer's out of the door, and the day's sheet comes up once the last of the staff is out of sight. The limits by the clock (items 339, 838) are for a window
 * that's put away: its timers go on, and nobody in the shop gets anywhere with no frame of it drawn. Measured with tests/e2e/_close1842.mjs.
 */
import { SEEN_MOST } from '@/game/guests/lastOrders'
import type { TakeoutOrder } from '@/game/guests/takeout'
import type { GuestView } from '@/game/types'

/** with no frame of the shop drawn for this long (ms), it isn't on the screen: the 3D view's lost for the moment, or the browser's frozen the page (item 1872: a hidden window's shop runs on, its steps count) (a glance at another
 * window's not that: the staff were sent home over the heads of those still in) */
export const UNSEEN_MS = 20000
/** whether it's on the screen, its last frame drawn at `drawnAt` (both performance.now()'s) */
export const seenNow = (now: number, drawnAt: number) => now - drawnAt < UNSEEN_MS

/** a beat with everyone gone before the day's sheet comes up: on the screen the game's minutes, put away ms (of the wall's clock at x3 it was three times as long a wait over an empty shop); and
 * the longest it waits for those on their way out: put away, by the wall's clock (ms) or the game's minutes, whichever's first; on the screen, the game's minutes with no customer in and nobody
 * at anything any more (only someone stuck takes it) */
export const OVER_BEAT_MIN = 1.5, OVER_BEAT_MS = 1500, UNSEEN_OUT_MS = 40000, UNSEEN_OUT_MIN = 45, SEEN_OUT_MIN = 60
/** and on the screen, whatever's on, the game's minutes past closing further than any night goes: the last customer seen out at the latest (SEEN_MOST), and a worn-out
 * server on their own to close up after them, at half pace (at SEEN_MOST itself, one still at the sink with the last pairs was gone from it as the sheet came up) */
export const SHUT_MOST = SEEN_MOST + 180
/**
 * Whether the night's over and the day's sheet comes up: nobody left in sight for a beat (`bare`, ms, `bareMin` the game's minutes: no staff on their way out, and on the screen no customer
 * either); or it's been put away (`away` ms, `awayMin` the game's minutes) as long as those on their way out were ever given; or on the screen, those going have
 * been at it `since` of the game's minutes (from when the last of them was done with what they were at), or it's `late` past closing, further than any night goes
 */
export function nightOver({ bare, bareMin, seen, since, away, awayMin, late }: { bare: number; bareMin: number; seen: boolean; since: number; away: number; awayMin: number; late: number }) {
  if (seen ? bareMin >= OVER_BEAT_MIN : bare > OVER_BEAT_MS) return true
  return seen ? since >= SEEN_OUT_MIN || late >= SHUT_MOST : away > UNSEEN_OUT_MS || awayMin >= UNSEEN_OUT_MIN
}

/** who's asked next if they'd like the bill: of those done and still sat (`since`, when they were done), the one longest at it who hasn't been (`asked`); none, null */
export function askNext<T extends { id: number; since: number }>(sat: readonly T[], asked: ReadonlySet<number>): T | null {
  let first: T | null = null
  for (const s of sat) if (!asked.has(s.id) && (!first || s.since < first.since)) first = s
  return first
}

/** by one asked: how long the server stands there (seconds at their pace), and how far over they bow with it (radians, askBow's share of it) */
export const ASK_S = 2.4, ASK_LEAN = 0.24
const BOW_DOWN = 0.4, BOW_HELD = 0.9, BOW_UP = 0.6
/** how far into the bow `t` seconds into it, 0 to 1: down as the words begin, held, and up again before they go on */
export function askBow(t: number) {
  const k = t < BOW_DOWN ? t / BOW_DOWN : t < BOW_DOWN + BOW_HELD ? 1 : 1 - (t - BOW_DOWN - BOW_HELD) / BOW_UP
  const c = Math.min(1, Math.max(0, k))
  return c * c * (3 - 2 * c)
}

/** closing up, someone in sight who's got nowhere for this long (the game's minutes: held where they are, and not in a line that's moving) is let by whatever holds
 * them; and for how long (the next wait they come to's a new one). Nobody's taken off the screen for being stuck */
export const STUCK_MIN = 10, LET_BY_MIN = 4
/** one of them: how long they've got nowhere (`t`), how far they'd got as last looked at (`mark`), how much longer they're let by (`by`) */
export type Stuck = { t: number; mark: number; by: number }
export const newStuck = (): Stuck => ({ t: 0, mark: NaN, by: 0 })
/** any less than this isn't getting anywhere */
const STILL = 1e-4
/**
 * One of them `dt` on (the game's minutes): `mark` how far they've got (their own way's time, the same as long as they're held), `moving` whether what they wait
 * on's getting somewhere (the till's line; another let by). True while they're let by whatever holds them, `by` at its full LET_BY_MIN the moment that begins
 */
export function stuckStep(s: Stuck, dt: number, mark: number, moving: boolean) {
  if (s.by > 0) { s.by -= dt; s.t = 0; s.mark = mark; return s.by > 0 }
  s.t = moving || !(Math.abs(mark - s.mark) < STILL) ? 0 : s.t + dt
  s.mark = mark
  if (s.t < STUCK_MIN) return false
  s.t = 0
  s.by = LET_BY_MIN
  return true
}

// ---- the closing up shared out, and begun with the last of them still eating

/**
 * Whether the floor winds the bar up with customers in yet: from the last orders, nobody more given a seat, or the shop shut by hand at any hour, till it's left (the
 * rest of it done then); taken back by hand, no longer. It all waited for the last of them to go, and then went one job after another, by two: the last customer out
 * at 05:26, the day's sheet at 07:20
 */
export const windsUp = ({ open, leaving, last, closing }: { open: boolean; leaving: boolean; last: boolean; closing: boolean }) => open && !leaving && (last || closing)

/** whether a customer done, their mouth wiped, has a stretch sat back first (`does`: those who do, game/guests/motionCues): not from the last orders on, up and off to the till. (Three seconds by the
 * wall's clock: nine of the game's minutes at three times the speed, everyone waited on) */
export const stretchesFirst = (does: boolean, last: boolean) => does && !last

/** how much quicker they go about it than the rest of the night's work, their steps with it (their own pace yet: a worn-out one's is half); not the serving, the asking or the till */
export const CLOSE_PACE = 1.25

/** the rounds along the bar, in the order they're set off on: what was left at the places (the plates, the bowls), each place's own things and its paper with the last of it (barWipe's STRIP); at
 * those laid new and not sat at since, their own things (the pairs, the rests, the soy dishes) and the baskets' tissues, to the sink; the stools; the aisle swept behind those that are in; and
 * those places' papers */
export const ROUNDS = ['plates', 'sets', 'stools', 'sweep', 'papers'] as const
export type Round = (typeof ROUNDS)[number]
/** for each, how many places are ready for it with nobody on them; how many will be once whoever's at what goes before it there is done (`soon`); and how many are still to come: a customer
 * there yet, or what goes before it not begun on */
export type RoundNow = { ready: number; soon: number; toCome: number }
export type BarNow = Record<Round, RoundNow>
const none = (): RoundNow => ({ ready: 0, soon: 0, toCome: 0 })
export const newBarNow = (): BarNow => ({ plates: none(), sets: none(), stools: none(), sweep: none(), papers: none() })
/** one for each of the counters */
export const newBarNows = (counters: number): BarNow[] => Array.from({ length: counters }, newBarNow)
/** a place at the bar as those rounds see it: `kept`, someone's there yet (sat, at the toilet, just up from their stool), `eating`, or waiting on their food; `left`, what the last of them left
 * on it still there, `free`, to be taken up now, `clearing`, a server at it or their tray down by it; its pair, rest or soy dish on it (`things`, `dish` the dish), something in the basket by it
 * (`basket`, at the first of the two that share one), its paper down; its stool left out or turned; its stretch of the aisle swept, and mopped; the round another of the floor's on it for (`on`) */
export type PlaceNow = { kept: boolean; eating: boolean; left: boolean; free: boolean; clearing: boolean; things: boolean; dish: boolean; basket: boolean; paper: boolean; stool: boolean; swept: boolean; mopped: boolean; on: Round | null }
export const newPlaceNow = (): PlaceNow => ({ kept: false, eating: false, left: false, free: false, clearing: false, things: false, dish: false, basket: false, paper: false, stool: false, swept: false, mopped: false, on: null })
/** whether a stretch of the aisle's kept from being swept by someone there or eating near by along the same counter (its places `from` to `to`, not itself) */
export function sweepOff(at: readonly PlaceNow[], s: number, from: number, to: number) {
  for (let i = from; i < to; i++) if (at[i].kept && keepsSweepOff(Math.abs(i - s), at[i].eating)) return true
  return false
}
/** whether there's somebody at it yet, or what they left on it: its own things are taken up with that */
const full = (p: PlaceNow) => p.kept || p.left || p.clearing
/** which of its rounds a place is ready for (the counters' places `from` to `to` it's one of): the plates first (item 1608, the owner's 「居然先收墊紙，餐具還留在上面」: taken up round them, the rest
 * left them stood on the bare bar till the shop shut); its pair, rest and dish with nothing left on it, and a basket's tissues with nothing at either of its places; the stool once whoever had it is gone; its stretch swept once the crumbs are off the bar and the stool's in; its paper once the dish is off it */
export function readyFor(at: readonly PlaceNow[], s: number, from: number, to: number, r: Round): boolean {
  const p = at[s], clear = !full(p)
  if (p.on === r) return false
  switch (r) {
    case 'plates': return !p.kept && p.free
    case 'sets': return clear && (p.things || (p.basket && !(s + 1 < to && full(at[s + 1]))))
    case 'stools': return !p.kept && p.stool
    case 'sweep': return !p.swept && clear && !p.stool && !sweepOff(at, s, from, to)
    case 'papers': return p.paper && clear && !p.dish
  }
}
/** whether a round's still wanted at a place, now or later on (the settings' and the papers' not where the plates' takes them with it) */
const wantedAt = (p: PlaceNow, r: Round) => r === 'plates' ? p.kept || (p.left && !p.clearing) : r === 'sets' ? p.things && !full(p) : r === 'stools' ? p.kept || p.stool : r === 'sweep' ? !p.swept : p.paper && !full(p)
/** how each counter stands for each round, `perCounter` how many places each has (numbered on from one to the next); `out`, one for each, filled in. What another's at a place for isn't counted
 * there; the settings and the stools are gone on with from one place to the next, round the corner too, by whoever's on one of them */
export function tally(at: readonly PlaceNow[], perCounter: readonly number[], out: readonly BarNow[]): readonly BarNow[] {
  let setting = false, pushing = false
  for (const p of at) { if (p.on === 'sets') setting = true; else if (p.on === 'stools') pushing = true }
  let from = 0
  for (let c = 0; c < perCounter.length; c++) {
    const to = Math.min(at.length, from + perCounter[c]), b = out[c]
    for (const r of ROUNDS) b[r].ready = b[r].soon = b[r].toCome = 0
    for (let s = from; s < to; s++) {
      const p = at[s], laden = p.left || p.clearing, taking = laden && (p.clearing || p.on === 'plates')
      for (const r of ROUNDS) {
        if (readyFor(at, s, from, to, r)) { b[r].ready++; continue }
        if (p.on === r || !wantedAt(p, r)) continue
        const soon = !p.kept && (r === 'sweep' ? (!laden || taking) && (!p.stool || pushing) && !sweepOff(at, s, from, to) : r === 'papers' && (!p.dish || setting))
        if (soon) b[r].soon++; else b[r].toCome++
      }
    }
    from = to
  }
  return out
}
/** done at a place with no other of its counter's (`from` to `to`) ready for round `r`: whether one will be in a moment, someone at what goes before it there now (its setting, for its paper; its
 * plates being taken up or its stool pushed in, for its stretch swept: the broom taken back, and fetched again for the one, was a quarter of an hour). Any less near, they're better off at
 * something else meanwhile */
export function comesUp(at: readonly PlaceNow[], from: number, to: number, r: Round) {
  for (let s = from; s < to; s++) {
    const p = at[s], clearing = !p.kept && (p.clearing || p.on === 'plates')
    if (r === 'papers' ? p.paper && p.on === 'sets'
      : r === 'sweep' && !p.swept && !p.kept && !sweepOff(at, s, from, to) && (p.on === 'stools' ? !p.left : clearing && !p.stool)) return true
  }
  return false
}
/** a round's set off on at a counter with this many places there ready for it, or once the first of them's waited this long (the game's minutes), or with no more to come there but what's being
 * seen to now: the way out and back, and the sink or the stock room at the end of it, take as long for one place as for four, and longest for the settings, washed and put away, and the sweep,
 * its broom fetched. Not longer than that: the last of the bar's done the sooner after the last customer with the rest of it behind them (waited for half the bar, 12 minutes at the least, the
 * whole of it was still to do then: the day's sheet at 07:23) */
export const ROUND_LEAST: Readonly<Record<Round, number>> = { plates: 2, sets: 3, stools: 2, sweep: 3, papers: 2 }
export const ROUND_WAIT: Readonly<Record<Round, number>> = { plates: 4, sets: 8, stools: 4, sweep: 8, papers: 5 }
export const roundDue = (r: Round, { ready, toCome }: RoundNow, waited: number) => ready > 0 && (toCome <= 0 || ready >= ROUND_LEAST[r] || waited >= ROUND_WAIT[r])
/** since when (the game's minute) there's been a place ready for each, at a counter */
export type RoundSince = Partial<Record<Round, number>>
/** the round to set off on now and at which counter: of those due and they `can`, the first of ROUNDS, at the counter they're by (`near`) before another; `since`, a counter's each, kept up as
 * it's asked; null, none yet. Item 1996, the owner's 「有廚師打掃時會一直忙上忙下來回瞎忙」: nor once there's no `time` for more of it (closeUp's closeUpHolds): the aisle not all swept an hour and a
 * half after the last customer, the cook was sent for the broom, had to put it back, no more to be swept then, and was sent for it again, in and out of the stock room till the day was over */
export function nextRound(bars: readonly BarNow[], since: readonly RoundSince[], now: number, near: number, can: (r: Round, c: number) => boolean, time = true): { r: Round; c: number } | null {
  for (let c = 0; c < bars.length; c++) for (const r of ROUNDS) { if (bars[c][r].ready <= 0) since[c][r] = undefined; else since[c][r] ??= now }
  if (!time) return null
  for (const r of ROUNDS) for (let k = 0; k < bars.length; k++) {
    const c = k === 0 ? near : k <= near ? k - 1 : k
    if (roundDue(r, bars[c][r], now - (since[c][r] ?? now)) && can(r, c)) return { r, c }
  }
  return null
}
/** whether there's anything of it left for someone to stay for, of the rounds they `could` take on: to do now, or as soon as another's done with what goes before it. What never comes to be
 * ready keeps nobody in */
export const barLeft = (bars: readonly BarNow[], could: (r: Round, c: number) => boolean) => bars.some((b, c) => ROUNDS.some((r) => b[r].ready + b[r].soon > 0 && could(r, c)))

/**
 * The closing up goes one way round the bar: in by the gate at the far end, along the side counter from it to the corner where the aisles meet, along the first counter from there, and out by the
 * gate by the till. The first counter's aisle is one body wide by the benches: coming and going along it as each had something to do there, they stood waiting for one another a quarter of an hour
 * at a time. Each place's turn on that way (0, the first), by its counter and how far it is from its own counter's gate
 */
export function loopTurns(places: readonly { counter: number; toGate: number }[]): number[] {
  const order = places.map((_, s) => s).sort((a, b) => {
    const p = places[a], q = places[b]
    return p.counter !== q.counter ? q.counter - p.counter : p.counter === 0 ? q.toGate - p.toGate : p.toGate - q.toGate
  })
  const turns = new Array<number>(places.length).fill(0)
  order.forEach((s, k) => { turns[s] = k })
  return turns
}
/** whether one at the place of turn `from` along the first counter (-1: still to come in, round the corner; Infinity: by the gate by the till) may go to the one of turn `turn`, the `others` at
 * theirs there or on their way to them: with none of them between, nobody gone past. Whichever way they came to it, they leave it by the till's gate, on ahead of those behind them. (Only ever round
 * the corner and behind the rest: the last customers' plates by the till lay there 22 and 54 minutes, the settings and the papers of the places before them taken up meanwhile) */
export const oneWay = (turn: number, from: number, others: readonly number[]) => others.every((o) => (turn > from ? o <= from || o > turn : o < turn || o >= from))
/** whether there's a place further on along counter `c` that's `ok`, only someone at one before it (`others`) yet: on their way round too, they'll be past it in a moment, and it's waited for behind
 * them rather than come back for (`was`, their own turn there; -1, still to come to it) */
export const furtherOn = (turns: readonly number[], counterOf: readonly number[], c: number, was: number, others: readonly number[], ok: (s: number) => boolean) =>
  others.length > 0 && turns.some((t, s) => counterOf[s] === c && t > was && !oneWay(t, was, others) && ok(s))
/** the next place at counter `c` that's `ok` for someone at place `from` (-1, or one at another counter: just come to it): the first one on along the way round (`turns`), else the nearest behind
 * them; just come to it the wrong way round (`back`), the last of it first; -1 none */
export function nextPlace(turns: readonly number[], counterOf: readonly number[], c: number, from: number, ok: (s: number) => boolean, back = false): number {
  const at = from >= 0 && counterOf[from] === c ? turns[from] : back ? Infinity : -1
  let best = -1, least = Infinity
  for (let s = 0; s < turns.length; s++) {
    if (counterOf[s] !== c) continue
    const d = turns[s] > at ? turns[s] - Math.max(at, 0) : 1000 - turns[s]
    if (d < least && ok(s)) { least = d; best = s }
  }
  return best
}

/** whether one of the floor's servers may set off on a round of it (`others`, how many of the rest are on one; `hands`, how many servers there are): with anyone still to be served, a diner
 * or a takeaway, one of them's kept for that. (Item 1965: the only one in, all the same, between one thing to carry and the next: nothing ready to go and nobody at the till just now (`waits`).
 * He'd none of it done till the last of them was served and paid, at five in the morning, an hour and a half of it before him: the day's sheet at 06:33) */
export const mayWindUp = (toServe: boolean, others: number, hands: number, waits = true) => !toServe || others + 1 < hands || (hands < 2 && !waits)
/** whether the third cook lends a hand with it: from the last orders on, with nothing of their own to see to (`owed`: a dish of theirs to make or at its station, the fire calling), and to the end
 * of it with the shop left: off home with the rest of the kitchen, the floor's two had the best part of an hour of it still to do */
export const cookHelps = ({ winds, leaving, owed }: { winds: boolean; leaving: boolean; owed: boolean }) => (winds || leaving) && !owed
/** and with what: the plates and the settings, a tray's and the sink's after it, only with nothing for him to make for anyone yet (`toMake`; item 1965: what's made and only to be carried isn't
 * that); the rest he can leave for it */
export const cookTakes = (r: Round, toMake: boolean) => !toMake || (r !== 'plates' && r !== 'sets')
/** whether a server who's just served someone takes up the plates they go by on the way back (item 53): closing up, not with something else done and `waiting` to be carried out. The last customer's
 * dish waited 24 minutes at the plating place, the one server clearing on the way back and the other out with bowls */
export const clearsOnTheWay = (winds: boolean, waiting: boolean) => !winds || !waiting

type Owed = Partial<Pick<TakeoutOrder, 'ready' | 'handed' | 'gone' | 'over' | 'sorry'>>
const going = (o: Owed) => !o.handed && !o.gone && !o.over && !o.sorry
/** whether there's food to make or to carry out yet: a diner with some of theirs still to come, a takeaway not all packed; and whether the floor's wanted for anyone: for that, or a takeaway to
 * be handed over */
export function foodToCome(guests: readonly Pick<GuestView, 'seat' | 'state' | 'items' | 'ate'>[], orders: readonly Owed[]) {
  for (const g of guests) if (g.seat !== undefined && (g.state === 'waiting' || (g.state === 'eating' && g.items > g.ate.length))) return true
  for (const o of orders) if (!o.ready && going(o)) return true
  return false
}
export function toServe(guests: readonly Pick<GuestView, 'seat' | 'state' | 'items' | 'ate'>[], orders: readonly Owed[]) {
  for (const o of orders) if (going(o)) return true
  return foodToCome(guests, orders)
}

/** a stretch of the aisle's swept with customers in yet only this many places or more from anyone still eating along the same counter; beside one who's done, or waiting to pay, it may be */
export const SWEEP_OFF = 2
/** whether someone sat `gap` places from it keeps a stretch from being swept (0, their own) */
export const keepsSweepOff = (gap: number, eating: boolean) => gap === 0 || (eating && gap < SWEEP_OFF)
/** whether a stretch swept is to be mopped now, nobody there nor eating near by; how many are */
export const mopFor = (at: readonly PlaceNow[], s: number, from: number, to: number) => at[s].swept && !at[s].mopped && !at[s].kept && !sweepOff(at, s, from, to)
export function toMop(at: readonly PlaceNow[], perCounter: readonly number[]) {
  let n = 0, from = 0
  for (const k of perCounter) {
    for (let s = from; s < Math.min(at.length, from + k); s++) if (mopFor(at, s, from, Math.min(at.length, from + k))) n++
    from += k
  }
  return n
}
/** the aisle mopped behind the sweep by whoever swept it, the mop taken out as the broom's put back: with this many stretches of it or more to do, and time for it, before closing, with this
 * many still sat past it, or on a quiet night swept this soon after it (`late`, the game's minutes past closing). Not with the last of them going, nor the staff: it keeps nobody in */
export const MOP_LEAST = 4, MOP_SAT = 3, MOP_BY_MIN = 25
export const mopsAfter = (ready: number, sat: number, closing: boolean, late: number) => ready >= MOP_LEAST && (!closing || sat >= MOP_SAT || late < MOP_BY_MIN)
/** sweeping as they go along the aisle, how much of their walk they go at (one place to the next took a stop at each, two and a half of the game's minutes of it); and how long they're
 * at it where the way ends (their pace's seconds) */
export const SWEEP_WALK = 0.36, SWEEP_END_S = 0.9
/** and the mop along it, slower, its head over all of the boards (3.2 s stood at each place's stretch, before) */
export const MOP_WALK = 0.18, MOP_END_S = 1.2

/** a drink of their own before they go home (item 1300) only with the shop shut no longer than this (the game's minutes), or with another of them at something yet that will take them as long
 * (`othersYet`): it's not to keep the rest of them waiting. (By the clock alone nobody had one any more: the last customer's out of the door an hour and more past closing) */
export const SIP_BY_MIN = 35
export const sipsBeforeHome = (late: number, othersYet: boolean) => late >= 0 && (late < SIP_BY_MIN || othersYet)

/** the night's bag out to the dumpster: the stock keeper sets off for it once the shop's shut and the last of them's up from the bar (`sat`, places somebody's at yet), at the latest as the staff
 * go home; a few steps short of the bins he waits for what's still to go in: the last of the plates' scraps (`scraps`, plates not in the sink yet), not with the shop left, and the baskets' tissues
 * (`tissues`, some on their way yet). It's ten minutes' walk round to them from the stock room, and as long again out to the front with it: with everything else done first, he was an hour and a
 * quarter at it after the last customer, and with only the tissues waited for in the stock room, half an hour with nothing to do and then the last one home */
export const bagGoesOut = ({ closing, leaving, sat }: { closing: boolean; leaving: boolean; sat: number }) => leaving || (closing && sat === 0)
export const bagWaits = ({ leaving, scraps, tissues }: { leaving: boolean; scraps: number; tissues: boolean }) => tissues || (!leaving && scraps > 0)
/** how briskly he goes about it (his pace on his rounds of the evening is 1): as the kitchen's crew walk home */
export const BAG_STEP = 1.6
