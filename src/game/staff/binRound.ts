// The hands at the bins (item 1381, the owner's 「記得丟垃圾或做資源回收時，要有該動作」「及垃圾袋的模型」, again after item 1349): the stock
// keeper taking a full bag out of a bin by the sink (its lid lifted by hand, bent to it, the bag pulled up out of it, the lid let down, the bag
// set down and its neck tied, taken up by its knot), carrying it out at his side, heaving it into the dumpster at the front or tipping the
// recycling's into the bins each kind goes in, and a new one torn off the roll and fitted in; a server scraping what's left on their plates
// into the rubbish bin and pushing the empties in through the recycling's hole. Before, the lids lifted by themselves and nothing moved but a
// lean: the owner saw a pale blob at the stock keeper's hand by the bins and nothing being done.
// Beat by beat (each one's start and end, s) and the shapes the hands and the bag go through, in the figure's own frame (x across it, y up
// from its feet, z out before it). Pure rules: guestbar/stocker and GuestBar3D draw them.

export type V3 = readonly [number, number, number]
/** a point worked out into one given (each frame's own, made once by whoever draws it: nothing new made a frame) */
export type Out3 = [number, number, number]
/** a beat: its name, from (s), until (s), and which of a run of the same it is (0 the first) */
export type Beat<N extends string> = readonly [N, number, number, number?]
export type Beats<N extends string> = readonly Beat<N>[]

/** which beat `t` is in (the last once past it), how far through it (0..1), and which of a run of the same */
export function beatAt<N extends string>(beats: Beats<N>, t: number): { name: N; k: number; n: number } {
  for (const [name, a, b, n] of beats) if (t < b) return { name, k: b > a ? Math.max(0, Math.min(1, (t - a) / (b - a))) : 1, n: n ?? 0 }
  const [name, , , n] = beats[beats.length - 1]
  return { name, k: 1, n: n ?? 0 }
}
/** when the last beat's done (s) */
export const endOf = <N extends string>(beats: Beats<N>) => beats[beats.length - 1][2]
/** when a beat (the first of that name) starts (s) */
export const startOf = <N extends string>(beats: Beats<N>, name: N) => beats.find((b) => b[0] === name)?.[1] ?? 0
/** eased at both ends */
export const ease = (x: number) => { const y = Math.max(0, Math.min(1, x)); return y * y * (3 - 2 * y) }
const mixTo = (out: Out3, a: V3, b: V3, k: number): Out3 => {
  out[0] = a[0] + (b[0] - a[0]) * k; out[1] = a[1] + (b[1] - a[1]) * k; out[2] = a[2] + (b[2] - a[2]) * k
  return out
}

// ---------------------------------------------------------------------------------------------------- a full bag out of a bin by the sink
/** a bin's bag taken out: his hand to its lid's lip; the lid lifted with it; both hands down into its mouth, bent to it, its top gathered
 * up off the rim; its neck tied there, his hands round each other at it; pulled up out of it by the knot, up and back toward him, a step
 * back as it comes (there's no room for it between him and the bin); the lid let down with his other hand, the bag in his right before him;
 * taken in both hands to carry */
export const TAKE_OUT = [['reach', 0, 0.35], ['lift', 0.35, 0.7], ['into', 0.7, 1.05], ['tie', 1.05, 1.85], ['pull', 1.85, 2.55], ['shut', 2.55, 3.05],
  ['up', 3.05, 3.35]] as const satisfies Beats<string>
export type TakeBeat = (typeof TAKE_OUT)[number][0]
/** whether the lid's up at `t` into the take-out: lifted with the hand, let down a third of the way into the shut (the hand pushing it) */
export const takeLidUp = (t: number) => t >= startOf(TAKE_OUT, 'lift') && t < startOf(TAKE_OUT, 'shut') + 0.3 * (startOf(TAKE_OUT, 'up') - startOf(TAKE_OUT, 'shut'))
/** whether the bag's his at `t` (gathered and tied in the bin's mouth: the bin's own drawn without it from then) */
export const takeBagOut = (t: number) => t >= startOf(TAKE_OUT, 'tie')
/** how far he steps back from the bin with the bag (his own measure; his way in to the bins comes straight in over more than that) and how
 * far through that step he is at `t` (over the pull's last 60%) */
export const TAKE_BACK = 0.18
export function takeStep(t: number): number {
  const a = startOf(TAKE_OUT, 'pull'), b = startOf(TAKE_OUT, 'shut')
  return ease((t - a - 0.4 * (b - a)) / (0.6 * (b - a)))
}
/** a full bag in a bin is held in by it, and swells out as it's freed of it: how wide it's drawn (of its own width) as so much of it's still
 * in the bin (1 all of it, 0 out) — the bag's swell (0.30 of the sink's metres) is wider than the bin's inside (0.224), and drawn its full
 * width in it, it stood out through the staves */
export const BAG_HELD_IN = 0.72
export const bagSqueeze = (inside: number) => 1 - (1 - BAG_HELD_IN) * ease(inside)
/** the hands' tie: round each other at the bag's neck twice, the right over and under, the left steadying it; each hand's offset from the
 * neck as the tie goes (k 0..1) */
export function tieHands(k: number, out: { left: Out3; right: Out3 } = { left: [0, 0, 0], right: [0, 0, 0] }) {
  const a = ease(k) * Math.PI * 4
  out.left[0] = -0.045 + 0.01 * Math.sin(a); out.left[1] = 0.01 * Math.cos(a); out.left[2] = 0.02
  out.right[0] = 0.03 + 0.04 * Math.cos(a); out.right[1] = 0.03 * Math.sin(a); out.right[2] = 0.03 + 0.02 * Math.sin(a * 0.5)
  return out
}
/** the knot through the pull (k 0..1): from just over the bin's mouth (`mouth`, its rim `rimY` high) straight up till the bag's foot
 * (`below` its knot) is over the rim; then back toward him over to his right hand's hold before him (ONE_AT), still up; then down to it */
export function pullKnot(k: number, mouth: V3, rimY: number, below: number, out: Out3 = [0, 0, 0]): Out3 {
  const top = rimY + below + 0.04
  if (k < 0.5) { const e = ease(k / 0.5); out[0] = mouth[0]; out[1] = rimY + 0.02 + (top - rimY - 0.02) * e; out[2] = mouth[2]; return out }
  const e = ease((k - 0.5) / 0.3), d = ease((k - 0.8) / 0.2)
  out[0] = mouth[0] + (ONE_AT[0] - mouth[0]) * e
  out[1] = top + (ONE_AT[1] - top) * d
  out[2] = mouth[2] + (ONE_AT[2] - mouth[2]) * e
  return out
}

// ---------------------------------------------------------------------------------------------------- carried before him
/** the bag carried by its knot in both hands before him, as high as keeps its foot clear of the floor and its swell clear of his round body
 * (its front 0.25 to 0.26 out at the bag's height; the bag's swell 0.13 round): where its knot is. At his side in one hand it was wider than
 * him by half again, and the gate in by the till is only a little wider than he is (0.55 of his own measure, he 0.5) */
export const CARRY_AT: V3 = [0, 0.42, 0.45]
/** the bag in his right hand alone, out before him to that side, while his other hand's at a lid: its knot */
export const ONE_AT: V3 = [0.19, 0.42, 0.42]
/** the knot and the bag's swing as he walks (`ph` his step's phase, `walk` 0 standing .. 1 walking): a heavy bag held in both hands bobs
 * with his step and swings a little behind it, and sways with his waddle */
export function carrySwing(ph: number, walk: number, out: { knot: Out3; turnX: number; turnZ: number } = { knot: [0, 0, 0], turnX: 0, turnZ: 0 }) {
  out.knot[0] = CARRY_AT[0]; out.knot[1] = CARRY_AT[1] + walk * Math.abs(Math.sin(ph)) * 0.01; out.knot[2] = CARRY_AT[2] + walk * Math.sin(ph) * 0.01
  out.turnX = walk * Math.cos(ph) * 0.08
  out.turnZ = walk * Math.sin(ph) * 0.05
  return out
}

// ---------------------------------------------------------------------------------------------------- into the dumpster at the front
/** before the dumpster. Its lid's as deep as he's tall and its rim three quarters of his height up (he's 1.15 of his own measure tall, his
 * hands up to about a hand over his head): lifted far, its lip's out of his reach, and he can't pull it down again from there. So as a short
 * man does with a tall bin's heavy lid: the bag shifted to his right hand at his side, a step in, his left hand to its lid's lip, the lid
 * lifted and held up over his head; the bag hoisted up at his side till its foot's over the rim, then on in under the lid and let go of,
 * dropping in; his hand out from under it, and the lid brought down a way and let go of, to fall shut by its weight (a thump) */
export const DUMP = [['reach', 0, 0.35], ['lift', 0.35, 0.8], ['hoist', 0.8, 1.25], ['in', 1.25, 1.7], ['drop', 1.7, 2.15], ['done', 2.15, 2.35]] as const satisfies Beats<string>
export type DumpBeat = (typeof DUMP)[number][0]
/** the step in to its lid from where he comes up to it (his own measure), and how far in he is at `t` (0 .. 1): once the bag's at his side
 * (it's carried before him, and the bin's front is near once he's in) */
export const DUMP_IN = 0.3
export function dumpStep(t: number): number {
  const b = beatAt(DUMP, t)
  return b.name === 'reach' ? ease((b.k - 0.3) / 0.7) : 1
}
/** where the bag's knot's held in his right hand at his side: clear of his round body (0.25 across), the bag's swell 0.133 round */
export const SIDE_AT: V3 = [0.42, 0.42, 0.06]
/** the knot through the reach (k 0..1): from carried before him in both hands (CARRY_AT) to his right hand at his side, before he steps in */
export function sideKnot(k: number, out: Out3 = [0, 0, 0]): Out3 { return mixTo(out, CARRY_AT, SIDE_AT, ease(k / 0.6)) }
/** how high the lid's lip is held (his own measure: a hand's height over his head) */
export const HOLD_Y = 1.45
/** the lid's lip (its top's front edge) at `a` radians up from shut, about its hinge, in his frame: shut at `lip`, the hinge `depth` further
 * off at its height */
export function lipAt(lip: V3, depth: number, a: number, out: Out3 = [0, 0, 0]): Out3 {
  out[0] = lip[0]; out[1] = lip[1] + depth * Math.sin(a); out[2] = lip[2] + depth * (1 - Math.cos(a))
  return out
}
/** how far up the lid's lifted for its lip to be at HOLD_Y */
export const holdAngle = (lip: V3, depth: number) => Math.asin(Math.max(0, Math.min(0.95, (HOLD_Y - lip[1]) / depth)))
/** how far into the drop the lid's let go of: the bag's in by then (it's let go of into the bin a little before the drop), the lid brought
 * down a way after it */
export const LET_DOWN = 0.6
/** the lid's angle through the round, held at `a`: shut through the reach, up as it's lifted, held through the hoist and the bag going in,
 * held a moment more while the bag drops, then brought down a way; let go of (null) from there, falling by its weight */
export function lidAngle(t: number, a: number): number | null {
  const b = beatAt(DUMP, t)
  if (b.name === 'reach') return 0
  if (b.name === 'lift') return a * ease(b.k)
  if (b.name === 'hoist' || b.name === 'in') return a
  if (b.name === 'drop' && b.k < LET_DOWN) return a * (1 - 0.6 * ease((b.k - 0.3) / (LET_DOWN - 0.3)))
  return null
}
/** how far into 'in' the bag's let go of */
export const LET_GO = 0.75
/** how far over the rim the bag's foot is hoisted before it goes on in */
export const OVER_RIM = 0.06
/** where his right hand's brought back out to once the bag's let go of, before his shoulder */
export const OUT_AT: V3 = [0.36, 1.05, 0.28]
/** the knot in his right hand (k 0..1) through the hoist: straight up at his side till the bag's foot (`below` its knot) is OVER_RIM over the
 * rim (`lip`'s height); through 'in': forward and in under the lid to 0.2 past its lip shut, a little down as it goes in, let go of there
 * (LET_GO); his hand then back out (OUT_AT) */
export function hoistKnot(beat: 'hoist' | 'in', k: number, lip: V3, below: number, out: Out3 = [0, 0, 0]): Out3 {
  const topY = lip[1] + below + OVER_RIM, x1 = SIDE_AT[0] + 0.04
  if (beat === 'hoist') {
    const e = ease(k)
    out[0] = SIDE_AT[0] + 0.04 * e; out[1] = SIDE_AT[1] + (topY - SIDE_AT[1]) * e; out[2] = SIDE_AT[2]
    return out
  }
  const u = Math.min(1, k / LET_GO), e = ease(u)
  out[0] = x1 + (0.2 - x1) * e; out[1] = topY - 0.04 * ease((u - 0.5) / 0.5); out[2] = SIDE_AT[2] + (lip[2] + 0.2 - SIDE_AT[2]) * e
  if (k <= LET_GO) return out
  const b = ease((k - LET_GO) / (1 - LET_GO))
  out[0] += (OUT_AT[0] - out[0]) * b; out[1] += (OUT_AT[1] - out[1]) * b; out[2] += (OUT_AT[2] - out[2]) * b
  return out
}
/** the bag's drop once let go of (k 0..1 of its fall): from where it left his hand down into the bin to `to`, falling (its height by k²),
 * drifting on in as it goes */
export function dropBag(from: V3, to: V3, k: number, out: Out3 = [0, 0, 0]): Out3 {
  mixTo(out, from, to, k)
  out[1] = from[1] + (to[1] - from[1]) * k * k
  return out
}
/** how long the bag's drop takes, falling `h` (his own measure, falling 8 a second a second as what's tipped out of a bag does) */
export const dropTime = (h: number) => Math.max(0.2, Math.min(0.45, Math.sqrt((2 * Math.max(0, h)) / 8)))

// ---------------------------------------------------------------------------------------------------- the recycling sorted into its bins
/** at each bin its things go in: stepped over from the last; his free hand to its lid's lip; the lid lifted with it; the bag tipped over
 * its mouth (that kind shaken out of it, each in turn, falling in); the lid let down; done */
export const SORT = [['step', 0, 0.4], ['reach', 0.4, 0.65], ['lift', 0.65, 1.0], ['tip', 1.0, 1.75], ['shut', 1.75, 2.15], ['done', 2.15, 2.3]] as const satisfies Beats<string>
export type SortBeat = (typeof SORT)[number][0]
/** how far the bag's tipped through the tip (0 hanging .. 1 its neck down over the mouth): up over the first quarter, held while what's in it
 * falls out, back down over the last */
export const tipOf = (k: number) => (k < 0.25 ? ease(k / 0.25) : k < 0.75 ? 1 : 1 - ease((k - 0.75) / 0.25))
/** when the `i`th of `n` things shaken out (of the most shown, SHAKE_MAX) leaves the bag's neck, into the tip (k) */
export const SHAKE_MAX = 3
export const shakeAt = (i: number, n: number) => 0.3 + (0.4 * (i + 0.5)) / Math.max(1, Math.min(SHAKE_MAX, n))
/** how long one takes to fall from the bag's neck into the bin (s) */
export const FALL_S = 0.32

// ---------------------------------------------------------------------------------------------------- a new bag in
/** a new bag put in: his hand to its lid's lip; the lid lifted; one torn off the roll in his other hand (pulled down off it); the roll put
 * by; the bag shaken open and fitted in, his hands round the rim; the lid let down */
export const PUT_IN = [['reach', 0, 0.3], ['lift', 0.3, 0.65], ['tear', 0.65, 1.0], ['stow', 1.0, 1.2], ['fit', 1.2, 2.1], ['shut', 2.1, 2.5]] as const satisfies Beats<string>
export type PutBeat = (typeof PUT_IN)[number][0]
/** whether the lid's up at `t` into putting it in */
export const putLidUp = (t: number) => t >= startOf(PUT_IN, 'lift') && t < startOf(PUT_IN, 'shut') + 0.12
/** whether the new bag's in the bin at `t` (as the fitting starts) */
export const putBagIn = (t: number) => t >= startOf(PUT_IN, 'fit') + 0.1
/** the hands round the rim as it's fitted (k 0..1): from its front, the two going round it each its own way to its sides and back, pressing
 * the bag's top over it; as angles round it from its front (radians, + to his right) */
export function fitRound(k: number): { left: number; right: number } {
  const a = Math.sin(ease(k) * Math.PI) * 1.2
  return { left: -0.35 - a, right: 0.35 + a }
}

// ---------------------------------------------------------------------------------------------------- a server at the bins
/** a server at the bins with a tray of cleared plates: their hand to the rubbish bin's lid's lip; the lid lifted; what's left on the plates
 * scraped off into it, a stroke for each (`scrapes`, one or two); the lid let down; each empty (`empties`, the most shown EMPTY_MAX) taken
 * off the tray and pushed in through the recycling's hole; done. Nothing for the rubbish: straight to the empties */
export const SCRAPE_S = 0.45, EMPTY_S = 0.5, EMPTY_MAX = 3
export type TossBeat = 'reach' | 'lift' | 'scrape' | 'shut' | 'empty' | 'done'
export function tossBeats(scrapes: number, empties: number): Beats<TossBeat> {
  const out: Beat<TossBeat>[] = []
  let t = 0
  const add = (name: TossBeat, s: number, n = 0) => { out.push([name, t, t + s, n]); t += s }
  const sc = Math.max(0, Math.min(2, Math.round(scrapes))), em = Math.max(0, Math.min(EMPTY_MAX, Math.round(empties)))
  if (sc > 0) {
    add('reach', 0.3)
    add('lift', 0.3)
    for (let i = 0; i < sc; i++) add('scrape', SCRAPE_S, i)
    add('shut', 0.35)
  }
  for (let i = 0; i < em; i++) add('empty', EMPTY_S, i)
  add('done', 0.15)
  return out
}
/** a scrape's stroke (k 0..1): the hand to over the plates on the tray (0 .. 0.4), then out to over the bin's mouth and tipped (0.4 .. 1);
 * what's scraped off leaves it at the end */
export const scrapeTo = (k: number): { toTray: number; toBin: number } => ({ toTray: ease(k / 0.4), toBin: ease((k - 0.4) / 0.6) })
/** an empty's stroke (k 0..1): to the tray (0 .. 0.35), to over the hole (0.35 .. 0.7), down in through it, let go (0.7 .. 1) */
export const emptyTo = (k: number): { toTray: number; toHole: number; down: number } => ({ toTray: ease(k / 0.35), toHole: ease((k - 0.35) / 0.35), down: ease((k - 0.7) / 0.3) })
/** whether the lid's up at `t` into a server's toss */
export function tossLidUp(beats: Beats<TossBeat>, t: number): boolean {
  const b = beatAt(beats, t)
  return b.name === 'lift' || b.name === 'scrape' || (b.name === 'shut' && b.k < 0.35)
}
/** how far the rubbish bin's lid is open at `t` into a server's toss (0 shut .. 1 stood open), their hand on its lip carrying it: shut as the
 * hand goes out to it; up with the hand as it's lifted; stood open through the scraping; held up a moment as the hand comes back to its lip,
 * then down with it. Null once it's down (the empties: the lid's own) */
export function tossLid(beats: Beats<TossBeat>, t: number): number | null {
  const b = beatAt(beats, t)
  if (b.name === 'reach') return 0
  if (b.name === 'lift') return ease(b.k)
  if (b.name === 'scrape') return 1
  if (b.name === 'shut') return b.k < SHUT_TAKE ? 1 : 1 - ease((b.k - SHUT_TAKE) / (1 - SHUT_TAKE))
  return null
}
/** the part of the lid's letting down its hand takes to come back to its lip, stood open */
export const SHUT_TAKE = 0.35
/** (item 1381) what a server does at the bins with the plates they've cleared: each with anything left on it (`scraps`) scraped, one stroke
 * or two between them (the plates dealt out to the strokes in turn); each with an empty on the tray (`empty`) pushed in through the hole,
 * EMPTY_MAX of them at most (the rest counted in with them). Null: nothing for the bins, straight to the sink */
export function tossPlan<K>(plates: readonly { key: K; scraps: boolean; empty: boolean }[]): { beats: Beats<TossBeat>; scrape: K[][]; empty: K[] } | null {
  const sc = plates.filter((p) => p.scraps), em = plates.filter((p) => p.empty).slice(0, EMPTY_MAX).map((p) => p.key)
  if (!sc.length && !em.length) return null
  const n = Math.min(2, sc.length)
  const scrape = Array.from({ length: n }, (_, i) => sc.filter((_, j) => j % n === i).map((p) => p.key))
  return { beats: tossBeats(n, em.length), scrape, empty: em }
}
