// The fan on the wall over the waiting benches (item 1884, the owner's, 2026-12-24: 「紅圈部份增加一台吊扇，可以切換與旋轉，它沒有鐵鏽，老闆或客人都會
// 主動觸發。」): three speeds and off on one pull cord, its swing from side to side on the other; how its blades run up and coast down, how it
// swings, how hard it blows on what's before it; and who sees to it: the room warm (the hot months, the fire, a full house, smoke in the air), one
// of the customers waiting on the bench or on their way in to their stool, or the owner while his fire's quiet, pulls it on; the room gone cool
// later on, off again; the night over, the owner switches it off. Once or twice a night, no more, and the player's own hand goes before theirs.
// Pure rules, and the fan as it is (FAN); shops/grill/decor/wallFan draws it and runs it, guestbar/guestFan and guestbar/fanRound walk them to it.
import { keep } from '@/game/system/hotKeep'
import { dateAt } from './clock'
import type { Sky } from './weather'

export type FanSpeed = 0 | 1 | 2 | 3
/** a pull at its cord: off, low, middle, high, and off again */
export const nextSpeed = (s: FanSpeed) => ((s + 1) % 4) as FanSpeed
/** how many pulls from one speed on to another (round through off) */
export const pullsTo = (from: FanSpeed, to: FanSpeed) => (to - from + 4) % 4

// ---- how it runs
/** how fast its blades go at each speed, of its fastest */
export const FAN_SPIN = [0, 0.5, 0.75, 1] as const
/** how quickly it comes up to a speed, and how slowly it runs down by itself (s: the time to get two thirds of the way); the last of it, its
 * bearing's drag (of its fastest, a second) */
const UP_S = 1.1, DOWN_S = 2.4, DRAG = 0.035
/** its blades' speed `dt` s on (0 at rest .. 1 its fastest) */
export function spinStep(spin: number, speed: FanSpeed, dt: number) {
  if (!(dt > 0)) return spin
  const to = FAN_SPIN[speed], k = 1 - Math.exp(-dt / (to > spin ? UP_S : DOWN_S))
  const v = spin + (to - spin) * k
  return to === 0 ? Math.max(0, v - DRAG * dt) : v
}
/** its blades' turns a second as they're drawn, till they're a blur (they'd stand still or run backward in the picture past it) */
export const bladeHz = (spin: number) => 8 * spin
/** how far its blades have gone into a blur (0 seen .. 1 a round of grey): all of it by its lowest speed */
export const blurOf = (spin: number) => { const k = Math.min(1, Math.max(0, (spin - 0.16) / 0.2)); return k * k * (3 - 2 * k) }

/** how far it turns to either side (radians), how long there and back takes at its fastest (s), and how much slower at its lowest */
export const SWING_TURN = (32 * Math.PI) / 180
const SWING_S = 8, SWING_LOW = 0.55
/** its swing's crank `dt` s on (radians round it), as fast as its motor runs; `rate` 0..1 its clutch, eased in and out (no jerk as it's let in) */
export const swingStep = (phase: number, spin: number, rate: number, dt: number) =>
  (phase + ((2 * Math.PI) / SWING_S) * (spin > 0 ? SWING_LOW + (1 - SWING_LOW) * spin : 0) * Math.min(1, spin * 4) * rate * dt) % (2 * Math.PI)
/** which way it's turned (radians, + toward the door) */
export const swingYaw = (phase: number) => SWING_TURN * Math.sin(phase)

/** how much of its wind is on something `off` radians aside of the way it faces, `far` from it (the wall's units, a customer about 1 tall):
 * all of it within twenty degrees, none past sixty, less the further off (the way in's noren, 75 degrees round from the wall's front, has the edge of it
 * as the fan's turned right round that way) */
export function blowAt(spin: number, off: number, far: number) {
  const k = Math.min(1, Math.max(0, (1.05 - Math.abs(off)) / 0.7))
  return spin * k * k * (3 - 2 * k) / (1 + (far / 3) ** 2)
}

// ---- what it draws (game/money/utilities: its load, by its speed; an 18-inch wall fan's plate: 60, 80, 105 W)
export const FAN_WATTS = [0, 60, 80, 105] as const

// ---- kept through a reload (localStorage, its own key: a save from before it has none, and it's off, swinging when it's switched on)
export const FAN_KEY = 'jgs-fan-1'
export function readFan(text: string | null): { speed: FanSpeed; swing: boolean } {
  const none = { speed: 0 as FanSpeed, swing: true }
  if (!text) return none
  try {
    const v = JSON.parse(text) as { speed?: unknown; swing?: unknown } | null
    return { speed: v?.speed === 1 || v?.speed === 2 || v?.speed === 3 ? v.speed : 0, swing: v?.swing !== false }
  } catch {
    return none
  }
}
export const writeFan = (f: { speed: FanSpeed; swing: boolean }) => JSON.stringify({ speed: f.speed, swing: f.swing })

// ---- how warm the room is
/** how hot it is out, by the month (January first; 0 the coldest .. 1 the height of summer) */
const MONTH_HEAT = [0.05, 0.08, 0.22, 0.42, 0.65, 0.85, 1, 1, 0.85, 0.55, 0.28, 0.1] as const
/** how hot it is out just now: the month's, a little more in the afternoon, less after midnight, less under rain (0..1) */
export function heatOut(day: number, minute: number, sky: Sky, rain: number) {
  const m = MONTH_HEAT[dateAt({ day, minute }).getMonth()]
  const hour = minute >= 12 * 60 && minute < 18 * 60 ? 0.06 : minute < 6 * 60 ? -0.12 : 0
  return Math.min(1, Math.max(0, m + hour - 0.12 * Math.min(1, rain) - (sky === 'clear' ? 0 : 0.03)))
}
/** what the room's warmth is made up of: the fire lit, how full it is (0..1 of its stools), how hot it is out, the smoke in its air (0..1) */
export type RoomNow = { fire: boolean; crowd: number; heat: number; smoke: number }
export const warmTo = (r: RoomNow) => Math.min(1, (r.fire ? 0.28 : 0) + 0.45 * Math.min(1, r.crowd) + 0.36 * r.heat + 0.5 * r.smoke)
/** the room's warmth `minutes` of the game's clock on: some way behind what makes it (WARM_LAG minutes for two thirds of it) */
export const WARM_LAG = 18
export const stepWarm = (warm: number, minutes: number, to: number) => (minutes > 0 ? to + (warm - to) * Math.exp(-minutes / WARM_LAG) : warm)
/** what they'd say it's for: the smoke, the heat out of doors, or so many in the room */
export type FanWhy = 'smoke' | 'hot' | 'crowd'
export const whyOn = (r: RoomNow): FanWhy => (r.smoke >= 0.35 ? 'smoke' : r.heat >= 0.6 ? 'hot' : 'crowd')

// ---- who sees to it
/** the room this warm, someone wants it on; this cool, someone's cold in its wind */
export const WARM_ON = 0.56, COOL_OFF = 0.4
/** after the player's own hand at it, nobody touches it for this long (minutes of the game's clock); after one of theirs, this long */
export const HAND_REST = 120, FOLK_REST = 60
/** no more than this many times a night (on, off), the owner's switching it off as he shuts up not counted */
export const FOLK_MOST = 3
/** open, nobody's at it in its first minutes; the owner sees to it himself once it's been wanted this long and no customer has */
export const OPEN_SETTLE = 10, OWNER_AFTER = 14
/** shut, how long till he goes to it, and when it stops by itself if he hasn't been able to */
export const SHUT_AFTER = 4, SHUT_LAST = 150
/** the clock on by more than this from one frame to the next: the hours skipped */
const SKIP_MIN = 20

export type FanJob = 'on' | 'cold' | 'shut' | 'late'
export type FanNow = { open: boolean; closing: boolean; speed: FanSpeed; warm: number; minute: number }
/** what's kept in mind of it: whether the shop was open at the last frame, how long since it opened or shut (min), since the player's hand was at
 * it (Infinity: not since then), since one of theirs was; how many times theirs were tonight; what's wanted of it now, and for how long */
export type FanDuty = { open: boolean; t: number; hand: number; folk: number; turns: number; job: FanJob | null; wait: number; minute: number }
export const newFanDuty = (): FanDuty => ({ open: false, t: 0, hand: Infinity, folk: Infinity, turns: 0, job: null, wait: 0, minute: NaN })
export const FAN_DUTY = keep(import.meta.hot, 'FAN_DUTY', newFanDuty())

/** the player's hand at it (either cord, or the fan itself): theirs for a good while */
export function fanByHand(d: FanDuty) { d.hand = 0; d.job = null; d.wait = 0 }
/** one of them's switched it */
export function fanByFolk(d: FanDuty) { d.folk = 0; if (d.open) d.turns++; d.job = null; d.wait = 0 }

/** asked every frame: what's wanted of it now (the same till it's done or no longer wanted) */
export function fanJob(d: FanDuty, n: FanNow): FanJob | null {
  const dt = Number.isNaN(d.minute) ? 0 : Math.max(0, n.minute - d.minute), skipped = dt > SKIP_MIN
  d.minute = n.minute
  d.hand += dt
  d.folk += dt
  if (n.open !== d.open) {
    d.open = n.open
    d.t = 0
    d.hand = Infinity
    d.job = null
    d.wait = 0
    if (n.open) { d.turns = 0; d.folk = Infinity }
  } else d.t += dt
  let job: FanJob | null = null
  if (n.closing) job = null
  else if (!n.open) {
    // (one the player's switched on since it shut is theirs)
    if (n.speed > 0 && d.hand === Infinity && d.t >= SHUT_AFTER) job = skipped || d.t >= SHUT_LAST ? 'late' : 'shut'
  } else if (d.t >= OPEN_SETTLE && d.hand >= HAND_REST && d.folk >= FOLK_REST && d.turns < FOLK_MOST) {
    if (n.speed === 0 && n.warm >= WARM_ON) job = 'on'
    else if (n.speed > 0 && n.warm <= COOL_OFF) job = 'cold'
  }
  d.wait = job && job === d.job ? d.wait + dt : 0
  d.job = job
  return job
}
/** whether his going up for the night waits for it: left on as the shop shut, his to switch off, and not gone on too long */
export const fanHolds = (d: FanDuty, speed: FanSpeed) => !d.open && speed > 0 && d.hand === Infinity && d.t < SHUT_LAST
/** whether it's the owner's to see to now: as he shuts up; open, once it's been wanted a while and no customer has */
export const ownersJob = (d: FanDuty) => d.job === 'shut' || ((d.job === 'on' || d.job === 'cold') && d.wait >= OWNER_AFTER)
/** what speed it's to go to for a job: on, the warmer the faster; else off */
export const speedFor = (job: FanJob, warm: number): FanSpeed => (job !== 'on' ? 0 : warm >= 0.82 ? 3 : warm >= 0.68 ? 2 : 1)
/** whether one of the customers going by would (each their own, once a night: `roll` 0..1), none of the little ones (it's out of their reach) */
export const GUEST_FAN_P = 0.6
export const guestWould = (roll: number, tall: number) => tall >= 0.9 && roll < GUEST_FAN_P

// ---- their pull at its cord, once for each speed on (s): the hand up to its bead, a tug down (the switch clicks at its foot) and up again, as many
// as it takes; the hand back to their side as it swings, a look up at it
export const TUG = { reach: 0.5, grip: 0.1, draw: 0.13, up: 0.17, back: 0.45, look: 0.5 } as const
export const TUG_EACH = TUG.draw + TUG.up
/** when it's let go of after so many, and the whole of it */
export const tugLet = (pulls: number) => TUG.reach + TUG.grip + pulls * TUG_EACH
export const tugLen = (pulls: number) => tugLet(pulls) + TUG.back + TUG.look
/** `up` how far their hand is up to it (0..1), `drawn` how far down it's pulled (0..1), whether it's in their hand, how many times it's clicked, and
 * whether it's over */
export type TugPose = { up: number; drawn: number; held: boolean; clicks: number; look: number; done: boolean }
export const newTug = (): TugPose => ({ up: 0, drawn: 0, held: false, clicks: 0, look: 0, done: false })
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const ease = (k: number) => { const c = clamp01(k); return c * c * (3 - 2 * c) }
export function tugPose(t: number, pulls: number, out: TugPose): TugPose {
  const from = tugLet(0), let_ = tugLet(pulls), u = t - from
  out.held = t >= TUG.reach && t < let_
  out.up = t < let_ ? ease(t / TUG.reach) : 1 - ease((t - let_) / TUG.back)
  out.clicks = Math.max(0, Math.min(pulls, Math.floor((u - TUG.draw) / TUG_EACH + 1 + 1e-9)))
  if (u > 0 && t < let_) {
    const k = u % TUG_EACH
    out.drawn = k < TUG.draw ? ease(k / TUG.draw) : 1 - ease((k - TUG.draw) / TUG.up)
  } else out.drawn = 0
  out.look = t < let_ + TUG.back ? ease(t / TUG.reach) : 1 - ease((t - let_ - TUG.back) / TUG.look)
  out.done = t >= tugLen(pulls)
  return out
}

/** the fan as it is (kept through a hot update): its switch, its swing's; how fast its blades go, how far round its swing's crank is and how far let
 * in; the room's warmth as it's felt under it; who's on their way to it or at it (a customer's id, 'owner'); and whether what was kept has been read */
export const FAN = keep(import.meta.hot, 'FAN', { speed: 0 as FanSpeed, swing: true, spin: 0, phase: 0, rate: 0, warm: 0.3,
  room: { fire: false, crowd: 0, heat: 0, smoke: 0 } as RoomNow, by: null as number | 'owner' | null, read: false })
