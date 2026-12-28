// What's acted at the fire (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是正在燒烤的時候」): which of the table's motions (crewMotions) goes over
// what he's doing there, how far on it is, and how free his hands are: none of it on a hand as it's touching something. His work, where his hands
// have to be and when, stays the grill's (shops/grill/Roasting). Pure.
import type { CrewMotionId } from './crewMotions'
import type { Go } from './player'

const clamp = (k: number) => Math.min(1, Math.max(0, k))
const soft = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }

/** each step of a skewer taken on or off the fire (s): reached for, carried over (a turn and a step or two), set down, back up from it. (Carried
 * and set down in the 1.05 s it really took: 0.85, and 0.2 more on the average that he stood waiting for his hands to get there) */
export const CARRY_S = { reach: 0.3, carry: 0.6, place: 0.45, back: 0.3, idle: 0 }
export type CarryPhase = keyof typeof CARRY_S
/** where in the motions of it (crewMotions' `lay` and `lift`) each step begins: the tongs on it, over by its place, let go of */
const CARRY_FROM: Record<CarryPhase, number> = { reach: 0, carry: 0.207, place: 0.552, back: 0.793, idle: 1 }
const CARRY_TO: Record<CarryPhase, number> = { reach: CARRY_FROM.carry, carry: CARRY_FROM.place, place: CARRY_FROM.back, back: 1, idle: 1 }
/** each step of a skewer turned over where it stands (s): the tongs out to it, turned (Roasting's TURN_S), let go of and back */
export const FLIP_S = { reach: 0.32, twist: 0.5, back: 0.26, idle: 0 }
export type FlipPhase = keyof typeof FLIP_S
const FLIP_ALL = FLIP_S.reach + FLIP_S.twist + FLIP_S.back
const FLIP_FROM: Record<FlipPhase, number> = { reach: 0, twist: FLIP_S.reach, back: FLIP_S.reach + FLIP_S.twist, idle: FLIP_ALL }

/** how far through the whole of it he is (0..1), `t` s into this step: at the step's end as long as he waits there */
export const carryAt = (phase: CarryPhase, t: number) => CARRY_FROM[phase] + (CARRY_TO[phase] - CARRY_FROM[phase]) * (CARRY_S[phase] ? clamp(t / CARRY_S[phase]) : 1)
export const flipAt = (phase: FlipPhase, t: number) => (FLIP_FROM[phase] + Math.min(Math.max(0, t), FLIP_S[phase])) / FLIP_ALL
/** how free the hand with the tongs is, `k` (0..1) through the step: none from before their teeth close on it, none setting it down; between, the
 * skewer's in them and goes with them */
export function carryFree(phase: CarryPhase, k: number) {
  if (phase === 'reach') return 1 - soft(k / 0.7)
  if (phase === 'carry') return soft(k / 0.3) * (1 - soft((k - 0.6) / 0.4))
  if (phase === 'place') return 0
  return phase === 'back' ? soft(k / 0.5) : 1
}
/**
 * (Item 2025, the owner's 「整個照影片改」「老闆的烤法…感覺變得很優雅」) with the time for it he draws a skewer up out of the salt by its end, looks at it, turns it and stands it
 * back where it was; it was spun round in its hole in half a second. How long that takes him (s; `busy` 0..1: pressed, as quick as it was); how high it's up `k`
 * (0..1) of the way through (metres; `look`: one only looked at), and how far round it's come by then (0..1), most of it up there
 */
const TURN_EASY = 2.4
export const turnS = (busy: number) => FLIP_S.twist * (TURN_EASY + (1 - TURN_EASY) * clamp(busy))
export const LIFTED = { turn: 0.17, look: 0.1 } as const
export const liftAt = (k: number, look = false) => (look ? LIFTED.look : LIFTED.turn) * soft(k / 0.3) * (1 - soft((k - 0.7) / 0.3))
export const roundAt = (k: number) => soft((k - 0.14) / 0.72)
/** (item 2025, off the same cook's: 「上桌前在塔頂的火上燎一下，皮才脆」) what's off the fire and has a skin's held a moment over the flames out of the tower's top on its way to its plate: how
 * long (s; 0: straight there), with the fire burning up out of it (`top`, how high the tower's alight, metres) and the time for it. With a lot waiting for his hands, short, and only one in
 * SEAR_EVERY (`since`: how many have gone straight to their plates since the last): his hands were full four fifths of an ordinary evening, and two in thirty had it */
export const SEAR_EVERY = 3
export const searS = (busy: number, top: number, since = 0) => (top < 0.35 ? 0 : busy <= 0.6 ? 1.2 - 0.8 * clamp(busy) : since >= SEAR_EVERY - 1 ? 0.7 : 0)
export const flipFree = (phase: FlipPhase, k: number) => (phase === 'reach' ? 1 - soft(k / 0.7) : phase === 'twist' ? 0 : phase === 'back' ? soft(k / 0.5) : 1)

/**
 * Something on its way to where it's to be (a hand, him turning round) `dt` s on: off slowly, gathering, settling there without going past it, however
 * often where it's to be changes on the way (a spring, critically damped). `x` where it is, `v` how fast it's going, `w` how quick it is (a second;
 * most of the way there in 4 / w s). Where it is then, and how fast it's going: one answer, gone over by the next asked. (Eased after it by so much of
 * what's left a second, it was at its fastest in the very first frame, and stood still the frame before)
 */
const NEXT = { x: 0, v: 0 }
export function sprung(x: number, v: number, to: number, dt: number, w: number) {
  const d = x - to, c = v + w * d, e = Math.exp(-w * dt)
  NEXT.x = to + (d + c * dt) * e
  NEXT.v = (v - w * c * dt) * e
  return NEXT
}

/** a skewer's time to be turned over has come, `r` (0..1) through its grilling: it turns by itself with nobody there to do it (`byHand`), or once he's had
 * no moment for it by TURN_LATE, not left with the one side to the coals; else it's his to do, from TURN_FIRST on before he takes another up. (Left till
 * he'd nothing else for his hands to do, and no longer than 0.64: 22 of 37 turned by themselves in a rush, his tongs carrying the next one) */
export const TURN_FIRST = 0.55, TURN_LATE = 0.8
export const turnsItself = (r: number, byHand: boolean) => !byHand || r >= TURN_LATE
/** what's done on the fire, `r` of the way through its grilling (1: done, 2.2: burnt), so far on that it comes off before he takes over to its plate what's off the
 * fire already, waiting by it or on the tray, where it cooks no further. (As his hands happened to come free, his round of the fire a moment later than the
 * tray's: in a rush they were at those for nine seconds on end, and a sardine and a sweet potato burnt behind him) */
export const OFF_FIRST = 1.3
export const offFirst = (r: number) => r >= OFF_FIRST
/** how much further on than the whole of it the flank it showed the coals first is (`lead`), `dr` of its time on from `r`: gaining `by` on it while that
 * one's to them; turned, as much slower, or as much as has the two of them even by the time it's done, turned late (no more than the whole of it goes on:
 * what's browned stays so) */
export const flankLead = (lead: number, r: number, dr: number, by: number, turned: boolean) =>
  (turned ? lead - dr * (r < 1 ? Math.min(1, Math.max(by, lead / (1 - r))) : by) : lead + dr * by)

/** how busy the fire is (0..1), by what's on it and waiting on the board: two or three an easy evening, eight or more all he can do */
export const busyOf = (pieces: number) => soft((pieces - 2) / 6)
/** (item 2025, the owner's 「老闆的烤法與灑鹽、塗醬料方法。感覺變得很優雅」) how full his own two hands are (0..1): by how many are on the fire to be seen to, and by how many things wait
 * for them this moment (`waits`: raw and ready on the board, done on the fire, still to be seasoned), whichever's the more. Not by how many in the shop are waiting: with a dozen orders
 * still being skewered and three on the fire he's nothing to hurry over, and all that he does gracefully was never seen but in an empty shop */
export const handsFull = (over: number, waits: number) => soft(Math.max((over - 5) / 3, (waits - 2) / 3))
/** (item 1858, the owner's 「營運很容易虧錢超難賺」) so much of the time off each reach and each way over with a lot waiting, `busy` (0..1): as long about them as
 * ever on an easy evening. In a rush he was nine seconds of each skewer at it, one after another, all evening long: four to eight lay on the board waiting for him,
 * two of the fire's eight places in use, and every dish of the shop behind them */
export const RUSH_OFF = 0.4
export const handPace = (busy: number) => 1 - RUSH_OFF * clamp(busy)
/** `go`'s size and how brisk it is by that: easy and loose with little on, bigger and crisper with a lot (not only quicker: the work's as long). At
 * double speed (`rate`) a good deal of the crispness is in the speed already */
export function paced(go: Go, busy: number, rate = 1) {
  go.amp = 0.92 + 0.3 * busy
  go.crisp = (-0.2 + 0.8 * busy) * (rate > 1 && busy > 0.25 ? 0.5 : 1)
}

/** his salt, his brush, his spoon over it: the motion of each */
export const DAB_ACT: Record<'pinch' | 'brush' | 'spoon', CrewMotionId> = { pinch: 'season', brush: 'baste', spoon: 'dust' }
/** when in each its salt comes off his fingers, its glaze goes on, its powder's tapped off (0..1 of it: the motions' keys are timed to them; by its own, in one
 * that's been changed in the motion editor: moments' dabBeats) */
/** (item 2025, the owner's 「灑鹽…感覺變得很優雅」, by item 2012's 「手臂短短的是本遊戲的風格取向」: his hand stays by his face, and what's in it goes the rest of the way) salt thrown out of a hand `y` high
 * for what's `to` high (over the table's top): up to so far over that, no higher than under the hood's mouth, and down on it like snow (a flake's fall, not a stone's); how fast it sets off
 * upward, how long it's in the air (s) */
export const SALT_FALL = 3.4, SALT_OVER = 0.6, SALT_TOP = 1.28
export const saltUp = (y: number, to: number) => Math.sqrt(2 * SALT_FALL * Math.max(0.03, Math.min(SALT_TOP, to + SALT_OVER) - y))
export const saltFor = (y: number, to: number) => { const up = saltUp(y, to); return (up + Math.sqrt(up * up + 2 * SALT_FALL * Math.max(0, y - to))) / SALT_FALL }
export const DAB_BEATS: Record<'pinch' | 'brush' | 'spoon', readonly number[]> = { pinch: [0.36, 0.52, 0.68], brush: [0.3, 0.65], spoon: [0.42, 0.62] }
/** how many of a dab's `beats` have come by `now`, not yet by `was` (0..1) */
export function beatsIn(beats: readonly number[], was: number, now: number) {
  let n = 0
  for (const b of beats) if (b > was && b <= now) n++
  return n
}

/** (s) a bout of fanning, and his strokes in it (a second): the fan brought up, five of them swelling, a look in at the coals, the last two */
export const BOUT = { s: 2.2, hz: 3, up: 0.3, look: [1.45, 1.8] as readonly [number, number] }
/** how big the strokes are, `u` s into a bout: nothing as it comes up and as he looks */
export function strokeSize(u: number) {
  if (u <= 0 || u >= BOUT.s) return 0
  const [a, b] = BOUT.look
  const swell = 0.7 + 0.45 * clamp((u - BOUT.up) / (a - BOUT.up))
  if (u < a) return soft(u / BOUT.up) * swell * (1 - soft((u - a + 0.16) / 0.16))
  if (u < b) return 0
  return soft((u - b) / 0.14) * 1.1 * (1 - soft((u - BOUT.s + 0.14) / 0.14))
}
