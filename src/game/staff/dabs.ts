// What a cook puts on with a hand: salt off the fingers, a glaze off a brush, a powder off a spoon (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是
// 正在燒烤的時候」). Asked for as the grill decides on it (what goes on what, when, and what that does to its 美味 are the grill's: shops/grill/Roasting), it's
// done as soon as the hands are free, a lot of it at each beat of that hand's motion (fireActs' DAB_BEATS, moments' dabBeats); something else wanting the hands, what's left of
// it is on at once; and what they've had no time for goes on by itself in the end. Each of them on once, and all of it, whatever comes between. Pure.
import { beatsIn, DAB_BEATS } from './fireActs'

export type DabHow = keyof typeof DAB_BEATS
/** one to be put on: on what, the kinds of it going on together, off which (his fingers, a brush, a spoon), what they do to its 美味 (told as the first of
 * it lands), how much longer it can wait for a hand (s) */
/** (item 2025) `also`: the others the same handful goes over with it (THROW) */
export type Dab<T, K> = { on: T; kinds: K[]; how: DabHow; taste: number; wait: number; also?: Dab<T, K>[] }
/** those waiting for a hand, the first asked for first; the one being put on, how far into it (s), how long it takes, when in it each lot of it falls (0..1), how
 * many of them are on */
/** (item 1866, the owner's 「我沒看到老闆有刷醬或是調味動作」: he waved an empty hand over it for 0.6 to 0.9 s) `pre`, `post` (s): what he goes through before any of it
 * lands and after all of it has: out to its pot, a dip, over to the food; the brush back in its pot (roundOf). `row`: how many he's done with the one dip */
export type Dabs<T, K> = { line: Dab<T, K>[]; now: Dab<T, K> | null; t: number; s: number; beats: readonly number[]; lots: number; pre: number; post: number; row: number }
export const newDabs = <T, K>(): Dabs<T, K> => ({ line: [], now: null, t: 0, s: 0.9, beats: [], lots: 0, pre: 0, post: 0, row: 0 })

/** (s) how long he's at one, by how it's put on: with little on the fire, with all he can do on it (`busy` 0..1, fireActs' busyOf). (Item 2025, the owner's 「老闆的
 * 烤法與灑鹽、塗醬料方法。感覺變得很優雅」, after a robata's cook: with the time for it the salt's rubbed off slowly from high over it, falling like snow, and the
 * brush goes its whole length in one stroke, twice. It was 0.9 s of either: three flicks at it, four strokes to and fro. With a lot on he's quicker about it, never so quick
 * that it's a twitch again. Item 1965: and nearly as quick as he used to be with others waiting for his hand (paceBy): an ordinary night's orders had gone cold behind it, some 3,000 of the takings) */
const DAB_S: Record<DabHow, readonly [number, number]> = { pinch: [2.3, 0.85], brush: [1.9, 0.8], spoon: [1.1, 0.6] }
/** (item 1965) how pressed he goes at one: by what's on his fire (`busy`), or by how many more wait for his hand as he begins it (`waiting`): none, and he takes all the time he likes over it; two of them, as quick as he can */
export const paceBy = (busy: number, waiting: number) => Math.max(busy, Math.min(1, Math.max(0, waiting) / 2))
export const dabS = (busy: number, how: DabHow) => DAB_S[how][0] + (DAB_S[how][1] - DAB_S[how][0]) * busy

/** (item 2025, the owner's 「老闆的烤法與灑鹽…感覺變得很優雅」, off the robata's cook in his video: one handful, thrown from high over a whole row of fish) what's waiting for salt as he takes a
 * handful has it with the one throw: no more of them than `most`, each more taking him `each` longer (s). With a lot on he lets the first of them wait up to `waits` (s) for the ones he's
 * about to put up: three salted in one long throw took him less time than three pinches, one after another, and it can be seen for what it is */
export const THROW = { most: 4, each: 0.32, waits: 7 } as const
export const saltHolds = (s: { pressed: number; here: number; coming: boolean; waited: number }) => s.pressed >= 0.5 && s.here < 2 && s.coming && s.waited < THROW.waits

/** (item 1866; s) a seasoning's round: his hand out to its pot, a dip in it, over to the food with it (then what he does there: dabS), back to its pot. With a lot
 * on the fire each is as much quicker as BRISK has it. One after another wanting the same thing, no more than ROW of them, he does with the one dip, as a cook
 * brushes along a row */
/** (item 2025: at his ease he takes his time about it, the brush drained on its pot's mouth too; pressed, half as long) */
export const ROUND = { reach: 0.4, dip: 0.55, over: 0.46, back: 0.38 } as const
export type DabLeg = keyof typeof ROUND | 'on'
export type DabRound = Record<keyof typeof ROUND, number>
export const BRISK = 0.65, ROW = 3
export function roundOf(busy: number, out: DabRound = { ...ROUND }): DabRound {
  for (const k in ROUND) out[k as keyof typeof ROUND] = ROUND[k as keyof typeof ROUND] * (1 - BRISK * busy)
  return out
}
/** where he is in it: which part of it, how far through that part (0..1), and how far through what he does over the food (0 before it, 1 after). One answer,
 * written over by the next asked */
const LEG: { leg: DabLeg; k: number; u: number } = { leg: 'on', k: 0, u: 0 }
export function legOf<T, K>(d: Dabs<T, K>, r: DabRound) {
  const u = LEG.u = d.s > 0 ? Math.min(1, Math.max(0, (d.t - d.pre) / d.s)) : 1
  if (d.t >= d.pre + d.s) { LEG.leg = 'back'; LEG.k = d.post > 0 ? Math.min(1, (d.t - d.pre - d.s) / d.post) : 1; return LEG }
  if (d.t >= d.pre) { LEG.leg = 'on'; LEG.k = u; return LEG }
  // (counted back from as it begins to land: one done with the last one's dip has no more than the way over)
  const over = Math.min(d.pre, r.over), left = d.pre - d.t
  if (left <= over) { LEG.leg = 'over'; LEG.k = 1 - left / over; return LEG }
  const dip = Math.min(d.pre - over, r.dip)
  if (left <= over + dip) { LEG.leg = 'dip'; LEG.k = 1 - (left - over) / dip; return LEG }
  LEG.leg = 'reach'; LEG.k = d.t / (d.pre - over - dip)
  return LEG
}

/** (item 1965) along a row with the one dip of a brush or a spoon, each but the first so much of the time the first takes: the brush once along it, not twice */
export const NEXT_S = 0.7

/** asked for: together with what's still waiting to go on the same one, if anything is */
export function askDab<T, K>(d: Dabs<T, K>, on: T, kind: K, how: DabHow, taste: number, wait: number) {
  for (const one of d.line) if (one.on === on) { one.kinds.push(kind); one.taste += taste; return }
  d.line.push({ on, kinds: [kind], how, taste, wait })
}
/** (item 1866) the one that can wait the least first (`far`: how far on it is), the rest as they were asked for: a piece done waits on the fire for what's to go
 * on it, one just put on doesn't mind */
export const mostFirst = <T, K>(d: Dabs<T, K>, far: (on: T) => number) => { if (d.line.length > 1) d.line.sort((a, b) => far(b.on) - far(a.on)) }
/** whether anything's going on it, or still to */
export function dabWaits<T, K>(d: Dabs<T, K>, on: T) {
  if (d.now?.on === on || d.now?.also?.some((x) => x.on === on)) return true
  for (let i = 0; i < d.line.length; i++) if (d.line[i].on === on) return true
  return false
}

/** (item 1866) whether he's in the middle of one: on his way to it or at it, not only putting its brush back */
export const dabOn = <T, K>(d: Dabs<T, K>) => d.now !== null && d.t < d.pre + d.s

/** what one's to go on is there for a hand to come to; on its way there; there with no hand to come to it; or gone */
export type DabAt = 'here' | 'coming' | 'itself' | 'gone'
/** a lot of one lands: `share` (0..1) of all of it; whether it's the first; off a hand, or by itself */
export type DabLot<T, K> = (one: Dab<T, K>, share: number, first: boolean, byHand: boolean) => void

/** a frame of it, `dt` s of the game's on: `free`, nothing else wants the hands; `s`, how long one begun this frame takes; `at`, how it stands with what
 * one goes on; (`s` by how it's put on: item 2025); `lot`, told of each lot as it lands; `beats`, when they do, by how it's put on; `round`, how long the ways to its pot, to the food and back take
 * (none: it's all in the hand already); (item 2025) `row`: what's to be salted goes with the same handful (THROW), one of them kept waiting for others while it `holds`; (item 1965) only
 * those `near` one of them (none: any). True: one's begun */
export function stepDabs<T, K>(d: Dabs<T, K>, dt: number, free: boolean, s: number | ((how: DabHow, one: Dab<T, K>) => number), at: (on: T) => DabAt, lot: DabLot<T, K>, beats: Record<DabHow, readonly number[]> = DAB_BEATS,
  round?: DabRound, row?: { holds: (one: Dab<T, K>) => boolean; near?: (a: T, b: T) => boolean }) {
  let begun = false
  /** a lot of it lands: on it, and on all with it */
  const land = (one: Dab<T, K>, share: number, first: boolean, byHand: boolean) => {
    lot(one, share, first, byHand)
    if (one.also) for (const x of one.also) if (at(x.on) !== 'gone') lot(x, share, first, byHand)
  }
  /** the others waiting for the same handful, off the line and with it */
  const gather = (one: Dab<T, K>) => {
    one.also = undefined
    if (!row || one.how !== 'pinch' || one.kinds.length > 1) return
    for (let j = 0; j < d.line.length && (one.also?.length ?? 0) < THROW.most - 1;) {
      const x = d.line[j]
      if (x !== one && x.how === 'pinch' && x.kinds.length === 1 && x.kinds[0] === one.kinds[0] && at(x.on) === 'here' && (!row.near || row.near(one.on, x.on) || one.also?.some((y) => row.near!(y.on, x.on)))) { (one.also ??= []).push(x); d.line.splice(j, 1); j = 0 } else j++
    }
  }
  const begin = (one: Dab<T, K>, nth: number) => {
    gather(one)
    d.now = one; d.t = 0; d.s = (typeof s === 'number' ? s : s(one.how, one)) + THROW.each * (one.also?.length ?? 0); d.beats = beats[one.how]; d.lots = 0; d.row = nth
    d.pre = round ? (nth > 1 ? 0 : round.reach + round.dip) + round.over : 0
    d.post = round ? round.back : 0
    if (nth > 1) d.s *= NEXT_S
    begun = true
  }
  if (d.now) {
    // (the one he began with gone from under it: on with the rest)
    while (d.now.also?.length && at(d.now.on) === 'gone') { const next: Dab<T, K> = d.now.also[0]; next.also = d.now.also.slice(1); d.now = next }
    const one = d.now, where = at(one.on), was = (d.t - d.pre) / d.s
    d.t += dt
    if (where === 'gone') d.now = null
    else if (!free || where !== 'here') {
      d.now = null
      // (still on his way to it with it: his hands wanted for something else, he does it after)
      if (was < 0 && d.pre > 0 && where === 'here') { d.line.unshift(one, ...(one.also ?? [])); one.also = undefined }
      // (all that's not on of it yet, at once)
      else if (d.lots < d.beats.length) land(one, 1 - d.lots / d.beats.length, d.lots === 0, true)
    } else {
      const now = (d.t - d.pre) / d.s
      for (let n = beatsIn(d.beats, was, now); n > 0; n--) land(one, 1 / d.beats.length, d.lots++ === 0, true)
      if (now >= 1 && round && d.row < ROW) {
        // (another wanting the same: on to it with what's on the brush)
        const i = d.line.findIndex((x) => x.kinds[0] === one.kinds[0] && x.how === one.how && at(x.on) === 'here')
        if (i >= 0) begin(d.line.splice(i, 1)[0], d.row + 1)
      }
      if (d.now === one && d.t >= d.pre + d.s + d.post) d.now = null
    }
  }
  for (let i = 0; i < d.line.length;) {
    const one = d.line[i], where = at(one.on)
    if (where === 'here') one.wait -= dt
    if (where === 'here' && free && !d.now && !(row && one.how === 'pinch' && one.wait > 0 && row.holds(one))) { d.line.splice(i, 1); begin(one, 1); continue }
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
