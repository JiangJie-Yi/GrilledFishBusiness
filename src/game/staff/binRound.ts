// The hands at the bins (item 1381, the owner's 「記得丟垃圾或做資源回收時，要有該動作」「及垃圾袋的模型」, again after item 1349): the stock
// keeper taking a full bag out of a bin by the sink (its lid lifted by hand, bent to it, the bag pulled up out of it, the lid let down, the bag
// set down and its neck tied, taken up by its knot), carrying it out at his side, heaving it into the dumpster at the front or tipping the
// recycling's into the bins each kind goes in, and a new one torn off the roll and fitted in; a server treading a bin's pedal and scraping what's left
// on their plates into it (item 1956) and pushing the empties in through the recycling's hole. Before, the lids lifted by themselves and nothing moved but a
// lean: the owner saw a pale blob at the stock keeper's hand by the bins and nothing being done.
// Beat by beat (each one's start and end, s) and the shapes the hands and the bag go through, in the figure's own frame (x across it, y up
// from its feet, z out before it). Pure rules: guestbar/stocker and GuestBar3D draw them.

import type { Recyclable } from '@/game/service/bins'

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
/** a full bag in a bin is held in by it, and swells out as it's freed of it: how much of its own width it's drawn as so much of it's still in the bin (1
 * all of it, 0 out). The bag's swell (0.31 of the sink's metres) is wider than the bin's inside, and drawn its full width in it, it stood out through
 * its sides. (Item 1956) the bins slim ones now: 0.155 across inside and 0.26 deep, held in by them more across than from front to back */
export const BAG_HELD_IN = { across: 0.48, deep: 0.82 } as const
export const bagSqueeze = (inside: number, held: number = BAG_HELD_IN.across) => 1 - (1 - held) * ease(inside)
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
/**
 * (Item 1542, the owner's 「倒垃圾的細節分類動畫要做到」, again after items 1178 and 1381: the whole bag was tipped over each bin and that
 * kind fell out of its neck, three at the most, 2.3 s a bin, so from above he only stood at the bins.) Sorted by hand, as it's done: at each
 * bin the bag set down before him (its neck opened at the first), the bin's lid lifted, then one thing after another of what goes in it
 * taken out of the bag and looked at, made ready (a PET bottle's cap twisted off and pocketed, the bottle squeezed flat; a can crushed; a
 * glass bottle taken in both hands) and put in (the bottle and the can let go of over the mouth, the glass lowered in, never dropped); the
 * lid let down; the bag taken up to the next bin, or after the last, the empty bag folded up and pocketed. A beat: its name, when it starts
 * and ends (s, from the bin's own start), and which of the things it's for (0 on).
 */
export type SortBeat = 'step' | 'down' | 'open' | 'reach' | 'lift' | 'dip' | 'draw' | 'cap' | 'crush' | 'hold' | 'in' | 'lower' | 'shut' | 'up' | 'fold' | 'done'
/** how long each beat takes at an easy pace (s): `can` a can's crush, `lower` a glass bottle's lowering in (longer than a let go `in`) */
export const SORT_S = { step: 0.4, down: 0.45, open: 0.55, reach: 0.25, lift: 0.35, dip: 0.35, draw: 0.4, cap: 0.6, crush: 0.35, can: 0.4, hold: 0.25,
  in: 0.35, lower: 0.55, shut: 0.4, up: 0.4, fold: 0.75, done: 0.15 } as const
/** a thing's beats from drawn out of the bag to put in, by what it is */
export const READY: Record<Recyclable, readonly (readonly [SortBeat, number])[]> = {
  pet: [['cap', SORT_S.cap], ['crush', SORT_S.crush], ['in', SORT_S.in]],
  can: [['crush', SORT_S.can], ['in', SORT_S.in]],
  glass: [['hold', SORT_S.hold], ['lower', SORT_S.lower]],
}
/** a whole bag sorted takes about this at the most (s): more in it, its things handled quicker, but never quicker than SORT_QUICK of their easy
 * pace (a full bag, 0.85 of it, a mix of the three: about 38 s at an easy pace; all cans, 31 of them heaped: 40 s, 0.79 of it) */
export const SORT_LONG = 40, SORT_QUICK = 0.65
/** one thing from its dip into the bag to in its bin at an easy pace (s) */
export const oneOf = (k: Recyclable) => SORT_S.dip + SORT_S.draw + READY[k].reduce((a, [, d]) => a + d, 0)
/** a bin's own beats round its things (s): stepped to, the bag set down (its neck opened at the first), the lid up and down, the bag up again
 * (or folded, at the last) */
const roundOf = (first: boolean, last: boolean) =>
  SORT_S.step + SORT_S.down + (first ? SORT_S.open : 0) + SORT_S.reach + SORT_S.lift + SORT_S.shut + (last ? SORT_S.fold : SORT_S.up) + SORT_S.done
/** how quick a bag's things are handled (of their easy pace): 1 if it's all sorted within SORT_LONG, else as quick as that takes, SORT_QUICK
 * at the most; `things` by bin in the order he goes to them (bins' sortOut) */
export function sortPace(things: readonly { into: Recyclable; n: number }[]): number {
  let round = 0, items = 0
  things.forEach((x, i) => { round += roundOf(i === 0, i === things.length - 1); items += x.n * oneOf(x.into) })
  if (round + items <= SORT_LONG || items <= 0) return 1
  return Math.max(SORT_QUICK, (SORT_LONG - round) / items)
}
/** one bin's beats: what goes in it, how many, whether it's the bag's first bin and its last, the things' pace (sortPace) */
export function sortBeats(into: Recyclable, n: number, first: boolean, last: boolean, pace = 1): Beats<SortBeat> {
  const out: Beat<SortBeat>[] = []
  let t = 0
  const add = (name: SortBeat, d: number, item?: number) => { out.push(item === undefined ? [name, t, t + d] : [name, t, t + d, item]); t += d }
  add('step', SORT_S.step)
  add('down', SORT_S.down)
  if (first) add('open', SORT_S.open)
  add('reach', SORT_S.reach)
  add('lift', SORT_S.lift)
  for (let i = 0; i < n; i++) {
    add('dip', SORT_S.dip * pace, i)
    add('draw', SORT_S.draw * pace, i)
    for (const [name, d] of READY[into]) add(name, d * pace, i)
  }
  add('shut', SORT_S.shut)
  if (last) add('fold', SORT_S.fold)
  else add('up', SORT_S.up)
  add('done', SORT_S.done)
  return out
}
/** where a bin's sorting is at: the beat, how far through it, which thing it's for (-1 none), when it starts and ends */
export type SortNow = { name: SortBeat; k: number; item: number; from: number; to: number }
/** the beat under way at `t` (the last once it's past), into `out` (a frame's own, not a new one each frame) */
export function sortAt(beats: Beats<SortBeat>, t: number, out: SortNow = { name: 'done', k: 1, item: -1, from: 0, to: 0 }): SortNow {
  let b = beats[beats.length - 1]
  for (const x of beats) if (t < x[2]) { b = x; break }
  if (!b) { out.name = 'done'; out.k = 1; out.item = -1; out.from = 0; out.to = 0; return out }
  out.name = b[0]; out.item = b[3] ?? -1; out.from = b[1]; out.to = b[2]
  out.k = b[2] > b[1] ? Math.max(0, Math.min(1, (t - b[1]) / (b[2] - b[1]))) : 1
  return out
}
/** how squashed a thing is through its crush (k): its height and its width (of its own), flattened as it's pressed and staying so: a PET
 * bottle to about half its height, bulging a little; a can to under half, its sides pushed out; a glass bottle never */
export function crushOf(k: Recyclable, at: number): { tall: number; wide: number } {
  const e = ease(at)
  if (k === 'pet') return { tall: 1 - 0.48 * e, wide: 1 + 0.14 * e }
  if (k === 'can') return { tall: 1 - 0.6 * e, wide: 1 + 0.2 * e }
  return { tall: 1, wide: 1 }
}
/** a PET bottle's cap through its beat (k): his other hand coming to it over the first fifth; turned off two and a half turns (radians, as a
 * cap unscrews); lifted off its neck over the next tenth; then taken away to his pocket (`away` 0..1) */
export function capOf(k: number): { turn: number; off: number; away: number } {
  return { turn: 5 * Math.PI * ease((k - 0.2) / 0.5), off: ease((k - 0.7) / 0.1), away: ease((k - 0.8) / 0.2) }
}
/** how long something let go of above a bin's mouth takes to fall in (s), `h` its height over where it lands (his measure) */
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
/** (item 1956) where a hand is on a bin's rim at an angle round it from its front (+ to his +x side): [across, out from its middle toward its front], the
 * rim an oblong `half` across and deep from its middle (the bins were round) */
export function onRim(a: number, half: readonly [number, number], out: [number, number]): [number, number] {
  const s = Math.sin(a), c = Math.cos(a), k = 1 / Math.max(Math.abs(s) / half[0], Math.abs(c) / half[1])
  out[0] = s * k
  out[1] = c * k
  return out
}

// ---------------------------------------------------------------------------------------------------- a server at the bins
/** a server at the bins with a tray of cleared plates: their foot out to the rubbish bin's pedal, their hand to the plates; the pedal trodden down, the lid up
 * with it; what's left on the plates scraped off into it, a stroke for each (`scrapes`, one or two); the pedal let go, the lid down; each empty (`empties`,
 * the most shown EMPTY_MAX) taken off the tray and pushed in through the recycling's hole; done. Nothing for the rubbish: straight to the empties. (Item
 * 1553) and before the rubbish, the food left on the plates and their garnish into the food bin the same way (`food`, one stroke or two: freach, flift,
 * fscrape, fshut), as a kitchen does it: the food off first, what can't be eaten after. (Item 1956, bins with pedals: no hand on a lid, one's on the plates
 * and one's under the tray; till then the lid was lifted and let down by its lip) */
export const SCRAPE_S = 0.45, EMPTY_S = 0.5, EMPTY_MAX = 3
/** (item 1553) a stroke into the food bin: what's left slides off the plate (it's the nearest the tray) */
export const FOOD_SCRAPE_S = 0.4
export type TossBeat = 'reach' | 'lift' | 'scrape' | 'shut' | 'freach' | 'flift' | 'fscrape' | 'fshut' | 'empty' | 'done'
export function tossBeats(scrapes: number, empties: number, food = 0): Beats<TossBeat> {
  const out: Beat<TossBeat>[] = []
  let t = 0
  const add = (name: TossBeat, s: number, n = 0) => { out.push([name, t, t + s, n]); t += s }
  const sc = Math.max(0, Math.min(2, Math.round(scrapes))), em = Math.max(0, Math.min(EMPTY_MAX, Math.round(empties)))
  const fd = Math.max(0, Math.min(2, Math.round(food)))
  if (fd > 0) {
    add('freach', 0.25)
    add('flift', 0.25)
    for (let i = 0; i < fd; i++) add('fscrape', FOOD_SCRAPE_S, i)
    add('fshut', 0.3)
  }
  if (sc > 0) {
    add('reach', 0.3)
    add('lift', 0.3)
    for (let i = 0; i < sc; i++) add('scrape', SCRAPE_S, i)
    add('shut', 0.35)
  }
  for (let i = 0; i < em; i++) add('empty', EMPTY_S, i)
  // (item 1956: their hand back on the tray's edge, the tray up again to go: tossTrayUp)
  add('done', 0.25)
  return out
}
/** a scrape's stroke (k 0..1): the hand to over the plates on the tray (0 .. 0.4), then out to over the bin's mouth and tipped (0.4 .. 1);
 * what's scraped off leaves it at the end */
export const scrapeTo = (k: number): { toTray: number; toBin: number } => ({ toTray: ease(k / 0.4), toBin: ease((k - 0.4) / 0.6) })
/** an empty's stroke (k 0..1): to the tray (0 .. 0.35), to over the hole (0.35 .. 0.7), down in through it, let go (0.7 .. 1) */
export const emptyTo = (k: number): { toTray: number; toHole: number; down: number } => ({ toTray: ease(k / 0.35), toHole: ease((k - 0.35) / 0.35), down: ease((k - 0.7) / 0.3) })
/** (item 1553) each bin's beats at the bins: the rubbish bin's, and the food bin's */
const LID_BEATS = { rubbish: ['reach', 'lift', 'scrape', 'shut'], food: ['freach', 'flift', 'fscrape', 'fshut'] } as const satisfies Record<string, readonly TossBeat[]>
/** whether the lid's up at `t` into a server's toss (the rubbish bin's, or (item 1553) the food bin's) */
export function tossLidUp(beats: Beats<TossBeat>, t: number, bin: 'rubbish' | 'food' = 'rubbish'): boolean {
  const b = beatAt(beats, t), [, lift, scrape, shut] = LID_BEATS[bin]
  return b.name === lift || b.name === scrape || (b.name === shut && b.k < 0.35)
}
/** how far the rubbish bin's lid is open at `t` into a server's toss (0 shut .. 1 stood open), its pedal under their foot (item 1956): shut as the foot goes out
 * to it; up as it's trodden down; stood open through the scraping; held a moment till the hand's out from over it, then down as the pedal's let up. Null once
 * it's down (the empties: the lid's own), or not yet begun. (Item 1553) the food bin's the same by its beats */
export function tossLid(beats: Beats<TossBeat>, t: number, bin: 'rubbish' | 'food' = 'rubbish'): number | null {
  const b = beatAt(beats, t), [reach, lift, scrape, shut] = LID_BEATS[bin]
  if (b.name === reach) return 0
  if (b.name === lift) return ease(b.k)
  if (b.name === scrape) return 1
  if (b.name === shut) return b.k < SHUT_TAKE ? 1 : 1 - ease((b.k - SHUT_TAKE) / (1 - SHUT_TAKE))
  return null
}
/** the part of the lid's letting down it's still held open for, the hand coming away from over it */
export const SHUT_TAKE = 0.35
/** (item 1956) their foot at `t` into a toss: which bin's pedal it's for, and how far out from under them it is (0 under them .. 1 on it): out to it (`reach`), on it
 * while the lid's up, and back under them as the lid comes down */
export function tossFoot(beats: Beats<TossBeat>, t: number, out: { bin: 'rubbish' | 'food' | null; k: number } = { bin: null, k: 0 }) {
  const b = beatAt(beats, t)
  out.bin = null; out.k = 0
  for (const bin of ['rubbish', 'food'] as const) {
    const [reach, lift, scrape, shut] = LID_BEATS[bin]
    if (b.name === reach) { out.bin = bin; out.k = ease(b.k) }
    else if (b.name === lift || b.name === scrape) { out.bin = bin; out.k = 1 }
    else if (b.name === shut) { out.bin = bin; out.k = b.k < SHUT_TAKE ? 1 : 1 - ease((b.k - SHUT_TAKE) / (1 - SHUT_TAKE)) }
  }
  return out
}
/** (item 1956) where a server's tray is while they're at the bins, held out to the side in the one hand: `side` from their middle and `ahead` of it (their own size;
 * how it's got to: guestbar/binToss's ASIDE_S). Held before them it was over the lids, which can't come up under it */
export const TRAY_ASIDE = { side: 0.52, ahead: 0.33 } as const
/** (item 1956) how far up over the lids their tray is, a part of what that takes: before them it's over the row, so as far as it isn't out to the side yet (`aside`
 * 0..1); out there, past the row's end, it's at their waist as it's carried (kept up at the lids' height it was at their chin, their mouth on the plates); and up
 * again over the last of it (TRAY_UP_S), to be swung back before them over the lids as they turn away and on up to the sink's top. `t` into the toss, null
 * before it */
export const TRAY_UP_S = 0.35
export const tossTrayUp = (aside: number, beats: Beats<TossBeat> | null, t: number) => Math.max(1 - ease(aside), beats ? ease((t - endOf(beats)) / TRAY_UP_S + 1) : 0)
/** (item 1381) what a server does at the bins with the plates they've cleared: each with anything left on it (`scraps`) scraped, one stroke
 * or two between them (the plates dealt out to the strokes in turn); each with an empty on the tray (`empty`) pushed in through the hole,
 * EMPTY_MAX of them at most (the rest counted in with them). Null: nothing for the bins, straight to the sink. (Item 1553) each with food on
 * it (`food`: what the customer left, the garnish) scraped into the food bin first, one stroke or two between them the same way */
export function tossPlan<K>(plates: readonly { key: K; scraps: boolean; empty: boolean; food?: boolean }[]): { beats: Beats<TossBeat>; scrape: K[][]; empty: K[]; food: K[][] } | null {
  const sc = plates.filter((p) => p.scraps), em = plates.filter((p) => p.empty).slice(0, EMPTY_MAX).map((p) => p.key), fd = plates.filter((p) => p.food)
  if (!sc.length && !em.length && !fd.length) return null
  const deal = (list: typeof plates) => { const n = Math.min(2, list.length); return Array.from({ length: n }, (_, i) => list.filter((_, j) => j % n === i).map((p) => p.key)) }
  const scrape = deal(sc), food = deal(fd)
  return { beats: tossBeats(scrape.length, em.length, food.length), scrape, empty: em, food }
}

// ---------------------------------------------------------------------------------------------------- (item 1553) the food waste poured out
/**
 * (Item 1553, the owner's 「增加一個廚餘桶，如果有客人沒吃完」) the food bin's bag at the food waste drum out in the yard (guestbar/foodDrum; out front till item 1976), as
 * Taiwan's collectors take it (the food in, never its plastic bag): the bag to his side and his hand to the drum's lid's lip, the lid lifted
 * (on over onto its stop by itself); the bag up over its mouth in both hands, its knot undone, turned over and the food let slide out of it,
 * the last shaken out; turned back up and drawn back to his side, clear of the mouth (`back`); the lid let down; the empty bag folded up and
 * pocketed, for the rubbish. Item 1542's sorting's own measures where the moves are its (the lid lifted and let down, the bag's neck opened,
 * the empty bag folded, the end). The side pour shots had the lid let down as the bag was being drawn back, turned over still: shut
 * through it (`back` came in then)
 */
export type PourBeat = 'reach' | 'lift' | 'over' | 'open' | 'tip' | 'shake' | 'back' | 'shut' | 'fold' | 'done'
export const POUR: Beats<PourBeat> = (() => {
  const out: Beat<PourBeat>[] = []
  let t = 0
  for (const [name, d] of [['reach', 0.3], ['lift', SORT_S.lift], ['over', 0.4], ['open', SORT_S.open], ['tip', 0.6], ['shake', 0.5], ['back', 0.45], ['shut', SORT_S.shut],
    ['fold', SORT_S.fold], ['done', SORT_S.done]] as const) { out.push([name, t, t + d]); t += d }
  return out
})()
/** whether the drum's lid's to be up at `t` into the pour: from its lifting till it's let down. (Item 1704, the owner's 「廚餘桶要有腳踏板，
 * 人在互動的時候需要有。」) its pedal trodden down and held: his foot on it by then (pourFoot), the pedal let up as the shut begins */
export const pourLidUp = (t: number) => t >= startOf(POUR, 'lift') && t < startOf(POUR, 'shut') + 0.1 * SORT_S.shut
/** (item 1704) how far his foot's out from under him onto the drum's pedal at `t` (0 under him .. 1 on it): put out onto it as he reaches it
 * (`reach`), on it as it's trodden down and held (the lid up) till the shut, taken back once it's let up (the lid falling) */
export function pourFoot(t: number): number {
  const b = beatAt(POUR, t)
  if (b.name === 'reach') return ease(b.k)
  if (b.name === 'shut') return 1 - ease((b.k - 0.15) / 0.6)
  return t > startOf(POUR, 'reach') && t < startOf(POUR, 'shut') ? 1 : 0
}
/** how far over the bag's turned at `t` (radians about his left and right: 0 hanging from its knot, POUR_OVER its foot up over its neck) */
export const POUR_OVER = 2.6
export function pourTurn(t: number): number {
  const b = beatAt(POUR, t)
  if (b.name === 'tip') return POUR_OVER * ease(b.k)
  if (b.name === 'shake') return POUR_OVER
  if (b.name === 'back') return POUR_OVER * (1 - ease(b.k / 0.6))
  return 0
}
/** how far the bag's come back at `t` from over the drum's mouth to his side (0 .. 1): all of it before the lid's let down */
export function pourBack(t: number): number {
  if (t < startOf(POUR, 'back')) return 0
  const b = beatAt(POUR, t)
  return b.name === 'back' ? b.k : 1
}
/** how much of the food's still in the bag at `t` (1 .. 0): none out till it's turned half over, then sliding out, the last of it shaken out */
export function pourLeft(t: number): number {
  const b = beatAt(POUR, t)
  if (t < startOf(POUR, 'tip')) return 1
  if (b.name === 'tip') return 1 - 0.8 * ease((b.k - 0.4) / 0.6)
  if (b.name === 'shake') return 0.2 * (1 - ease(b.k))
  return 0
}
/** the shake's bob at `t` (his units, up +): two quick jerks down and up through the shake, none else */
export function pourShake(t: number): number {
  const b = beatAt(POUR, t)
  return b.name === 'shake' ? -0.035 * Math.abs(Math.sin(b.k * 2 * Math.PI)) : 0
}
