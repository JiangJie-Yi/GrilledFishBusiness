// What a cook puts on with a hand: salt off the fingers, a glaze off a brush, a powder off a spoon (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是
// 正在燒烤的時候」). Asked for as the grill decides on it (what goes on what, when, and what that does to its 美味 are the grill's: shops/grill/Roasting), it's
// done as soon as the hands are free, a lot of it at each beat of that hand's motion (fireActs' DAB_BEATS, moments' dabBeats); something else wanting the hands, what's left of
// it is on at once; and what they've had no time for goes on by itself in the end. Each of them on once, and all of it, whatever comes between. Pure.
import { beatsIn, DAB_BEATS } from './fireActs'

export type DabHow = keyof typeof DAB_BEATS
/** one to be put on: on what, the kinds of it going on together, off which (his fingers, a brush, a spoon), what they do to its 美味 (told as the first of
 * it lands), how much longer it can wait for a hand (s) */
export type Dab<T, K> = { on: T; kinds: K[]; how: DabHow; taste: number; wait: number }
/** those waiting for a hand, the first asked for first; the one being put on, how far into it (s), how long it takes, when in it each lot of it falls (0..1), how
 * many of them are on */
export type Dabs<T, K> = { line: Dab<T, K>[]; now: Dab<T, K> | null; t: number; s: number; beats: readonly number[]; lots: number }
export const newDabs = <T, K>(): Dabs<T, K> => ({ line: [], now: null, t: 0, s: 0.9, beats: [], lots: 0 })

/** (s) how long he's at one: with little on the fire, with all he can do on it (`busy` 0..1, fireActs' busyOf) */
const DAB_S = [0.9, 0.62] as const
export const dabS = (busy: number) => DAB_S[0] + (DAB_S[1] - DAB_S[0]) * busy

/** asked for: together with what's still waiting to go on the same one, if anything is */
export function askDab<T, K>(d: Dabs<T, K>, on: T, kind: K, how: DabHow, taste: number, wait: number) {
  for (const one of d.line) if (one.on === on) { one.kinds.push(kind); one.taste += taste; return }
  d.line.push({ on, kinds: [kind], how, taste, wait })
}
/** whether anything's going on it, or still to */
export function dabWaits<T, K>(d: Dabs<T, K>, on: T) {
  if (d.now?.on === on) return true
  for (let i = 0; i < d.line.length; i++) if (d.line[i].on === on) return true
  return false
}

/** what one's to go on is there for a hand to come to; on its way there; there with no hand to come to it; or gone */
export type DabAt = 'here' | 'coming' | 'itself' | 'gone'
/** a lot of one lands: `share` (0..1) of all of it; whether it's the first; off a hand, or by itself */
export type DabLot<T, K> = (one: Dab<T, K>, share: number, first: boolean, byHand: boolean) => void

/** a frame of it, `dt` s of the game's on: `free`, nothing else wants the hands; `s`, how long one begun this frame takes; `at`, how it stands with what
 * one goes on; `lot`, told of each lot as it lands; `beats`, when they do, by how it's put on. True: one's begun */
export function stepDabs<T, K>(d: Dabs<T, K>, dt: number, free: boolean, s: number, at: (on: T) => DabAt, lot: DabLot<T, K>, beats: Record<DabHow, readonly number[]> = DAB_BEATS) {
  if (d.now) {
    const one = d.now, where = at(one.on), was = d.t / d.s
    d.t += dt
    if (where === 'gone') d.now = null
    // (all that's not on of it yet, at once)
    else if (!free || where !== 'here') { d.now = null; if (d.lots < d.beats.length) lot(one, 1 - d.lots / d.beats.length, d.lots === 0, true) }
    else {
      for (let n = beatsIn(d.beats, was, d.t / d.s); n > 0; n--) lot(one, 1 / d.beats.length, d.lots++ === 0, true)
      if (d.t >= d.s) d.now = null
    }
  }
  let begun = false
  for (let i = 0; i < d.line.length;) {
    const one = d.line[i], where = at(one.on)
    if (where === 'here') one.wait -= dt
    if (where === 'here' && free && !d.now) { d.now = one; d.t = 0; d.s = s; d.beats = beats[one.how]; d.lots = 0; begun = true }
    else if (where === 'itself' || (where === 'here' && one.wait <= 0)) lot(one, 1, true, false)
    else if (where !== 'gone') { i++; continue }
    d.line.splice(i, 1)
  }
  return begun
}

/** what's let go of over a piece, `flat` off to the side of where it's to land and `up` above it (the world's units, falling at `g` a second a second): how
 * long it's in the air (s); how fast it's going up as it's let go */
export const inAir = (flat: number) => 0.3 + 0.14 * flat
export const letUp = (up: number, t: number, g: number) => (g / 2) * t - up / t
