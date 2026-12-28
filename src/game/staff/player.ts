// A figure's own player of its motions (item 1829, the owner's 「目前的動作太過拘束、死板」). acting.ts has what a motion comes to at a moment; this
// keeps one figure's going from one to the next: eased over from whatever's on them, never put; every go of the same one a little bigger or
// smaller than the last and leant a little its own way, so no two are alike; one that goes round changed so from round to round; the hands
// let go to nothing by the time they touch something. Pure numbers, one of these a figure, nothing made a frame.
import { actAt, CHANNELS, ofHand, sizeOf, stillActing, type Acting, type Motion } from './acting'

/**
 * What a figure's to act just now, as its job has it (the caller keeps one and changes it): `id` the motion, null for none; `t` how far on the job is
 * with it (0..1; rounds and all for one that goes round), or NaN: it goes by its own time; `amp` how big, `crisp` how brisk, `side` -1 for
 * one done to the other side (acting's actAt); `free` how free the hand that works is (`r`), `freeL` the other: 0 where the job has them exactly
 */
export type Go = { id: string | null; t: number; amp: number; crisp: number; side: number; free: number; freeL: number }
export const newGo = (): Go => ({ id: null, t: NaN, amp: 1, crisp: 0, side: 1, free: 1, freeL: 1 })

export type Player = {
  /** whose: their own sizes, their own leanings */
  who: number
  id: string | null
  /** which go this is, of all of theirs */
  n: number
  /** how far on in it (rounds and all), and as the job last said */
  t: number
  said: number
  round: number
  /** how big this go is (this round, and the next it goes over to), and how long against the usual */
  amp: number
  next: number
  slow: number
  /** which way it's leant and its head tipped, this go of it (-1..1) */
  lean: number
  tip: number
  nextLean: number
  nextTip: number
  /** how far over from what was on them as it began (0..1); how free their hands are, and were then */
  mix: number
  free: number
  freeL: number
  wasFree: number
  wasFreeL: number
  /** what was on them as it began; what the motion comes to; what's laid on them */
  from: Acting
  raw: Acting
  out: Acting
}
export const newPlayer = (who: number): Player => ({
  who, id: null, n: Math.floor(Math.abs(Math.sin(who * 31.7)) * 1000), t: 0, said: 0, round: 0, amp: 1, next: 1, slow: 1, lean: 0, tip: 0, nextLean: 0, nextTip: 0, mix: 1, free: 1, freeL: 1, wasFree: 1, wasFreeL: 1,
  from: stillActing(), raw: stillActing(), out: stillActing(),
})

/** whether there's nothing on them at all: none of the motions, and the last one's gone */
export const atEase = (p: Player) => p.id === null && p.mix >= 1

/** (s) how long it takes to go over from one motion to the next; a hand to be free again, let go of what it touched; and to be its job's, as that calls for it (at once, one
 * swinging by their side as they walked up to a thing was 13 cm further on in a frame as it set out for it) */
export const MIX_S = 0.24, FREE_S = 0.15, CALLED_S = 0.1
/** a job's gone back this far: it's at it again, another go */
const AGAIN = 0.25
/** how far each go's leant its own way, and its head tipped and turned (radians) */
export const OWN_LEAN = 0.035, OWN_TIP = 0.09
const soft = (k: number) => k * k * (3 - 2 * k)

/** the next go of theirs drawn: how big, how long, which way they lean at it */
function draw(p: Player) {
  const z = sizeOf(p.who, ++p.n)
  p.next = z.amp; p.slow = z.slow; p.nextLean = z.lean; p.nextTip = z.tip
}
/** those whose hands go to themselves, to their own brow, or to one another: there every time, however big they go through it (a small go put the palm into their nose, a big one up into their hair) */
export const TO_SELF: ReadonlySet<string> = new Set(['sweat', 'swap'])
/** and begun */
function begin(p: Player) { p.amp = p.next; p.lean = p.nextLean; p.tip = p.nextTip }

/** a frame of it (`m` the motion of `go.id`, `dt` in s): what to lay on the figure, the player's own, good till the next frame */
export function play(p: Player, go: Go, m: Motion | null, dt: number): Acting {
  if (go.id !== p.id || (m && !m.loop && go.t < p.said - AGAIN)) {
    draw(p)
    begin(p)
    // (the round after it known already, for one that goes round to go over to)
    if (m?.loop) draw(p)
    p.id = go.id
    p.t = 0
    p.round = Number.isNaN(go.t) ? 0 : Math.floor(go.t)
    p.mix = 0
    p.wasFree = p.free
    p.wasFreeL = p.freeL
    for (const c of CHANNELS) p.from[c] = p.out[c]
  }
  p.said = go.t
  p.mix = Math.min(1, p.mix + dt / MIX_S)
  p.free = go.free < p.free ? Math.max(go.free, p.free - dt / CALLED_S) : Math.min(go.free, p.free + dt / FREE_S)
  p.freeL = go.freeL < p.freeL ? Math.max(go.freeL, p.freeL - dt / CALLED_S) : Math.min(go.freeL, p.freeL + dt / FREE_S)
  if (m) {
    if (Number.isNaN(go.t)) p.t = m.loop ? p.t + dt / (m.s * p.slow) : Math.min(1, p.t + dt / (m.s * p.slow))
    else p.t = go.t
    let amp = p.amp, lean = p.lean, tip = p.tip, own = 0
    if (m.loop) {
      const r = Math.floor(p.t)
      if (r !== p.round) { p.round = r; begin(p); draw(p) }
      // (from this round's size over to the next's by the end of it)
      const k = soft(p.t - Math.floor(p.t))
      amp = p.amp + (p.next - p.amp) * k
      lean = p.lean + (p.nextLean - p.lean) * k
      tip = p.tip + (p.nextTip - p.tip) * k
      own = 1
    } else own = Math.sin(Math.PI * Math.min(1, Math.max(0, p.t)))
    const size = amp * go.amp
    actAt(m, p.t, p.raw, size, TO_SELF.has(go.id ?? '') ? 1 / size : 1, go.crisp, go.side)
    p.raw.sway += OWN_LEAN * lean * own
    p.raw.hs += OWN_TIP * tip * own
    p.raw.ht += OWN_TIP * lean * own
  } else for (const c of CHANNELS) p.raw[c] = 0
  const e = soft(p.mix)
  for (const c of CHANNELS) {
    if (!ofHand(c)) { p.out[c] = p.from[c] + (p.raw[c] - p.from[c]) * e; continue }
    // (what was on the hand let go of with it too: at what it touches, nothing of either)
    const right = c[0] === 'r', f = right ? p.free : p.freeL, was = right ? p.wasFree : p.wasFreeL
    p.out[c] = p.from[c] * (1 - e) * (f >= was ? 1 : was > 1e-3 ? f / was : 0) + p.raw[c] * e * f
  }
  return p.out
}
