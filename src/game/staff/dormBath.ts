// (item 1244, the owner's 「老闆跟員工下班時候也會利用時間去洗澡」, 2026-12-06) The bath upstairs after work (the dorm's bathroom, items 427,
// 447: a changing room with the toilet and the basin, then the bath with its deep hinoki tub): those who live in and the owner take it in
// turn, one at a time, as a house's family does, whoever's waiting at something else meanwhile (sat at their game or the television, the
// owner at his closing round downstairs). In through the sliding door, out of their clothes on the mat before the bath, a soak in the tub,
// out of it and into a yukata on the mat, out again; then to bed. Those off today have theirs of an evening, the bath to themselves.
// Pure rules on the clock's minutes (one a second at the game's ×1): the turns, and where one is in theirs; shops/grill's DormRoom draws
// them, its Boss walks the owner up to it and down again.
import type { Motion } from './acting'
import { CREW_MOTIONS } from './crewMotions'
import { leafAlone } from '@/game/world/doorHands'
import { CLIMB_S, SETTLE_S, SLEEP_TO, WALK_MPS } from './dormLife'

/** a turn in the bathroom: from setting off for it to its door shut behind them on the way out (the clock's minutes) */
export const BATH_MIN = 26
/** the next sets off only so long after one's door has shut behind them: the one out on their way to bed past the stair's head first (their
 * way to their futon and the next one's to the bathroom cross there) */
export const BATH_GAP = 6
/** come up the stair from work, so long before they're ready for it: their things put down, sat a moment (the clock's minutes) */
export const BATH_SETTLE = 3
/** ready after coming up at the game's speed: at least BATH_SETTLE, and at least the climb and the walk to their place, which run on our
 * seconds (game/dormLife's beats: some 8 of them) */
export const settleFor = (speed: number) => Math.max(BATH_SETTLE, 8 * Math.max(1, speed))
/** those off today: theirs of an evening (the clock's minute of the day), one after the other, the bath to themselves */
export const OFF_BATH_AT = 21 * 60
/** a turn as long ago as this is still tonight's (one a night) */
export const BATH_NIGHT = 12 * 60

export type BathSlot = { from: number; to: number }
/** the night's turns: each one's (by id), and when the last one booked is over */
export type BathQueue = { freeAt: number; slots: Map<string, BathSlot> }
export const newBathQueue = (): BathQueue => ({ freeAt: -Infinity, slots: new Map() })

/** one's turn tonight, if they have one (booked, under way, or over less than BATH_NIGHT ago); `now` the clock's minutes from day 0 */
export function bathOf(q: BathQueue, id: string, now: number): BathSlot | null {
  const s = q.slots.get(id)
  return s && s.to > now - BATH_NIGHT ? s : null
}
/** a turn for one ready at `ready`: the next after the last one booked is over and the gap after it, or as soon as they're ready if the
 * bath's free by then; one a night (asked again, the same turn) */
export function bookBath(q: BathQueue, id: string, ready: number, now = ready, len = BATH_MIN): BathSlot {
  const had = bathOf(q, id, now)
  if (had) return had
  const from = Math.max(ready, q.freeAt + BATH_GAP)
  const s = { from, to: from + len }
  q.slots.set(id, s)
  q.freeAt = Math.max(q.freeAt, s.to)
  return s
}
/** the owner's place in the queue (his own id; those living in are by theirs) */
export const OWNER_BATH = 'owner'
/** one who missed the start of their turn (the owner kept at something downstairs as it came round): theirs taken off the queue and booked
 * again from when they're ready now, after the others' (the queue's end as it is without theirs) */
export function rebookBath(q: BathQueue, id: string, ready: number, now = ready, len = BATH_MIN): BathSlot {
  q.slots.delete(id)
  let free = -Infinity
  for (const s of q.slots.values()) if (s.to > now - BATH_NIGHT) free = Math.max(free, s.to)
  q.freeAt = free
  return bookBath(q, id, ready, now, len)
}
/** whether one's had their turn tonight (over, not under way or to come) */
export const bathedTonight = (q: BathQueue, id: string, now: number) => { const s = bathOf(q, id, now); return !!s && s.to <= now }
/** the evening turn of the `k`th of those off today (`day`, `minute`: the clock as it stands): this evening's, or, before they're up in the
 * morning (game/dormLife's SLEEP_TO), last evening's (written into `out`: asked every frame, nothing made) */
export function offBath(day: number, minute: number, k: number, out: BathSlot = { from: 0, to: 0 }): BathSlot {
  const d = minute < SLEEP_TO ? day - 1 : day
  out.from = d * 1440 + OFF_BATH_AT + k * (BATH_MIN + BATH_GAP)
  out.to = out.from + BATH_MIN
  return out
}

/** each beat of a turn (the clock's minutes) */
export const BATH_BEAT = {
  /** up off their cushion */
  rise: 0.5,
  /** the bathroom's door slid open as they stand before it (and from inside, on the way out): item 2026, their hand out to it, on its pull, and it drawn along by that (0.5 once, and nobody's on it) */
  open: 1.3,
  /** through it, up its step onto the changing room's boards and on to the mat before the bath (and back the other way) */
  in: 1.2,
  /** slid shut behind them */
  shut: 1.3,
  /** out of their clothes on the mat, their back to the door; then into the tub */
  strip: 1.5,
  /** out of the tub onto the mat again, dried and into the yukata */
  dress: 1.5,
} as const
export type BathPhase = 'rise' | 'climb' | 'walk' | 'open' | 'in' | 'shut' | 'strip' | 'soak' | 'dress' | 'reopen' | 'out' | 'reshut' | 'back' | 'down' | 'done'
export type BathNow = { phase: BathPhase; k: number }
export const newBathNow = (): BathNow => ({ phase: 'rise', k: 0 })
/** how one comes to it: up off their cushion upstairs ('seat'), or up the stair from the shop ('stair', the owner); `walk` the way's length to
 * the bathroom's door (the room's metres); `back` the way's length back from it to the stair's head and down it after, if they go down
 * again (none: off to bed upstairs once their turn's over: DormRoom walks them) */
export type BathWay = { from: 'seat' | 'stair'; walk: number; back?: number }
const put = (o: BathNow, phase: BathPhase, k: number) => { o.phase = phase; o.k = Math.max(0, Math.min(1, k)); return o }
/** how long the beats after the soak take */
export const outLength = (way: BathWay) => BATH_BEAT.dress + BATH_BEAT.open + BATH_BEAT.in + BATH_BEAT.shut
  + (way.back !== undefined ? Math.max(0.01, way.back) / WALK_MPS + CLIMB_S : 0)
/** how long the beats before the soak take */
export const inLength = (way: BathWay) => (way.from === 'stair' ? CLIMB_S : BATH_BEAT.rise) + Math.max(0.01, way.walk) / WALK_MPS
  + BATH_BEAT.open + BATH_BEAT.in + BATH_BEAT.shut + BATH_BEAT.strip
/** how long the soak is in a turn `len` long (none, if the turn's too short for it: straight out again) */
export const soakLength = (len: number, way: BathWay) => Math.max(0, len - inLength(way) - outLength(way))
/** where one is `t` minutes into their turn (`len` long): written into `out` (called every frame: nothing made) */
export function bathBeat(t: number, len: number, way: BathWay, out: BathNow = newBathNow()): BathNow {
  const B = BATH_BEAT
  let s = Math.max(0, t)
  const lead = way.from === 'stair' ? CLIMB_S : B.rise
  if (s < lead) return put(out, way.from === 'stair' ? 'climb' : 'rise', s / lead)
  s -= lead
  const walk = Math.max(0.01, way.walk) / WALK_MPS
  if (s < walk) return put(out, 'walk', s / walk)
  s -= walk
  if (s < B.open) return put(out, 'open', s / B.open)
  s -= B.open
  if (s < B.in) return put(out, 'in', s / B.in)
  s -= B.in
  if (s < B.shut) return put(out, 'shut', s / B.shut)
  s -= B.shut
  if (s < B.strip) return put(out, 'strip', s / B.strip)
  s -= B.strip
  const soak = soakLength(len, way)
  if (s < soak) return put(out, 'soak', s / soak)
  s -= soak
  if (s < B.dress) return put(out, 'dress', s / B.dress)
  s -= B.dress
  if (s < B.open) return put(out, 'reopen', s / B.open)
  s -= B.open
  if (s < B.in) return put(out, 'out', s / B.in)
  s -= B.in
  if (s < B.shut) return put(out, 'reshut', s / B.shut)
  s -= B.shut
  if (way.back !== undefined) {
    const back = Math.max(0.01, way.back) / WALK_MPS
    if (s < back) return put(out, 'back', s / back)
    s -= back
    if (s < CLIMB_S - 1e-6) return put(out, 'down', s / CLIMB_S)
  }
  return put(out, 'done', 1)
}
/** (item 2026) at the bathroom's door at this beat: whether they're opening it or shutting it, and how far on they are in the motion of it (0..1, and on past its end, `ROLLED`, as the leaf let go of
 * rolls on home); null: they're not at it */
const ROLLED = 1.25
const AT_IT = { does: 'open' as 'open' | 'shut', t: 0 }
export function atBathDoor(b: BathNow): Readonly<typeof AT_IT> | null {
  const open = b.phase === 'open' || b.phase === 'reopen'
  if (!open && b.phase !== 'shut' && b.phase !== 'reshut') return null
  AT_IT.does = open ? 'open' : 'shut'; AT_IT.t = b.k * ROLLED
  return AT_IT
}
/** how far open the bathroom's door is (0 shut .. 1 open) as one is at this beat: as their hand has it, and let go of, rolled on to its end by the end of the beat (`open`, `shut`: the motions as they
 * are now) */
export function bathDoor(b: BathNow, open: Motion = CREW_MOTIONS.slideOpen, shut: Motion = CREW_MOTIONS.slideShut): number {
  if (b.phase === 'in' || b.phase === 'out') return 1
  const at = atBathDoor(b)
  if (!at) return 0
  const k = leafAlone(at.does === 'open' ? open : shut, at.t, at.does), home = Math.max(0, (b.k - 0.92) / 0.08)
  return k + ((at.does === 'open' ? 1 : 0) - k) * home
}
/** whether they're in the bathroom, its door shut on them (none may open it on them) */
export const behindDoor = (b: BathNow) => b.phase === 'strip' || b.phase === 'soak' || b.phase === 'dress'
/** whether they're in their yukata at this beat: from out of the tub on */
export const inYukata = (b: BathNow) => b.phase === 'dress' || b.phase === 'reopen' || b.phase === 'out' || b.phase === 'reshut' || b.phase === 'back'
  || b.phase === 'down' || b.phase === 'done'
/** the steam's puff on the mat as they go into the tub and come out of it (0 .. 1 .. 0): from the end of their stripping into the first of
 * the soak, and from the end of the soak into the first of their dressing; its height where they change (DormRoom swaps them there) */
export function changePuff(b: BathNow): number {
  if (b.phase === 'strip') return b.k > 0.55 ? (b.k - 0.55) / 0.45 : 0
  if (b.phase === 'dress') return b.k < 0.45 ? 1 - b.k / 0.45 : 0
  return 0
}
export type AfterNow = { phase: 'walk' | 'settle' | 'there'; k: number }
/** after their turn (`t` minutes since it ended), from the bathroom's door to their place, `walk` the room's metres of it: across, then down
 * onto it (their futon, or their cushion), then there */
export function afterBath(t: number, walk: number, out: AfterNow = { phase: 'walk', k: 0 }): AfterNow {
  const s = Math.max(0, t), w = Math.max(0.01, walk) / WALK_MPS
  out.phase = s < w ? 'walk' : s < w + SETTLE_S ? 'settle' : 'there'
  out.k = out.phase === 'walk' ? s / w : out.phase === 'settle' ? (s - w) / SETTLE_S : 1
  return out
}
/** how long that takes */
export const afterLength = (walk: number) => Math.max(0.01, walk) / WALK_MPS + SETTLE_S
