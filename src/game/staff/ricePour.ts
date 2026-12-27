// A sack of rice poured into the bin (item 1952, the owner's 「米袋都倒進去保存」). (Item 2021, 「米袋要這樣放(圖1)，然後可以通過觸發來打開米袋」) It's one of those stood open at the front of the
// mat: whoever's at it lifts the bin's lid off and stands it against the bin, goes round by the mat's open side to the sack (one that stands by itself further in, draws it over the mat to them),
// plucks the measure out of its rice and hangs it at their waist, bends to it, a tug it doesn't come up for (5 kg), then up into their arms, stood up in them as it stood; back beside the bin with it,
// a step at a time; its foot swung up, its mouth over the rim, and the rice runs, steeper as it empties. All of it in: a shake or two for the last, the empty folded in half and half again and tucked
// in at their back; and with the front of the mat bare, one of those lying there is opened (kitchen/sackOpen's, as the player's own click does it), the measure stood in it, and it's shoved out before
// the pile, where it's seen. More in it than the bin has room for: drawn upright again, carried back and stood where it was. With none open at the start, one's opened first. And the lid back on.
// When each of it comes, in the seconds of whoever's at it; where it all is, in the shop's own places, is guestbar/ricePour's. Pure numbers.
import { OPEN_AT, OPEN_CREW_S } from '@/game/kitchen/sackOpen'
import { beatAt, ease, endOf, startOf, type Beat, type Beats } from './binRound'
import type { Said } from './crewActs'

export type PourBeat = 'lid' | 'to' | 'drag' | 'open' | 'cup' | 'bend' | 'heave' | 'back' | 'tip' | 'run' | 'shake' | 'fold' | 'level' | 'carry' | 'set' | 'uncup' | 'go' | 'next' | 'shove' | 'round' | 'shut'
/** the beats they're going from one place to another in */
export const POUR_WALKS: readonly PourBeat[] = ['to', 'back', 'carry', 'go', 'round']
export type PourWay = 'to' | 'back' | 'carry' | 'go' | 'round'

/** what there is to do, as it's known so far: what's to come of it can change till it's begun on */
export type PourPlan = {
  /** the sack's by itself at the far place at the front: it's drawn over to them before it's picked up */
  drag: boolean
  /** none's open: one's opened there first */
  opens: boolean
  /** how much of it goes in (portions) */
  amount: number
  /** more's left in it than there's room for: it's stood back where it was */
  left: boolean
  /** the front bare after it: another's opened (2); gone over to, and somebody's done it meanwhile (1) */
  again: 0 | 1 | 2
  /** the one that stands there after it (what's left in it, or the new one) has the far place to itself: shoved over to it */
  shove: boolean
  /** nothing there to pour, once they're at it (it's been seen to meanwhile): straight back to the lid */
  none: boolean
}

/** a sack that's to be picked up as soon as it's open: its measure's not put in it first. One that's to stand there: its neck turned down, the measure fetched from their waist meanwhile (how long that
 * takes them, s; their hand to it before), then in it */
const OPENED = OPEN_AT.cup[0], FETCH_S = 0.75, NEXT_S = OPEN_CREW_S + FETCH_S, NEXT = { hand: (OPENED * OPEN_CREW_S - 0.24) / NEXT_S, open: (OPENED * OPEN_CREW_S) / NEXT_S, over: (OPENED * OPEN_CREW_S + FETCH_S) / NEXT_S }
/** a 5 kg one's worth runs this long (s), after the first of it */
const RUNS = { first: 0.9, sack: 1.5, of: 60 }
const lengthsOf = (p: PourPlan): readonly (readonly [PourBeat, number])[] => {
  const only = (on: boolean, ...b: [PourBeat, number][]) => (on ? b : []), home: [PourBeat, number][] = [['round', 1.25], ['shut', 1.05]]
  if (p.none) return [['lid', 1.1], ['to', 1.25], ...home]
  return [
    ['lid', 1.1], ['to', 1.25], ...only(p.drag && !p.opens, ['drag', 0.65]), p.opens ? ['open', OPENED * OPEN_CREW_S] : ['cup', 1], ['bend', 0.4], ['heave', 1], ['back', 1.15], ['tip', 0.85],
    ['run', RUNS.first + RUNS.sack * Math.min(1, p.amount / RUNS.of)],
    ...(p.left ? [...only(true, ['level', 0.65], ['carry', 1.15], ['set', 0.85], ['uncup', 1]), ...only(p.shove, ['shove', 0.6]), ...home]
      : [...only(true, ['shake', 0.55], ['fold', 1.4]), ...only(p.again > 0, ['go', 1]), ...only(p.again > 1, ['next', NEXT_S], ['shove', 0.6]), ...(p.again ? home : only(true, ['round', 0.6], home[1]))]),
  ]
}
/** the beats of it, one after another */
export function pourBeats(p: PourPlan): Beats<PourBeat> {
  let t = 0
  return lengthsOf(p).map(([name, s]): Beat<PourBeat> => { const from = t; t += s; return [name, from, t] })
}
export const pourLasts = (beats: Beats<PourBeat>) => endOf(beats)

/** how it all is at a moment (each 0..1 unless said) */
export type RicePour = {
  beat: PourBeat; k: number
  /** which way they're going, or went last, and how far along it: from the lid to the sack; back with it to beside the bin; with what's left in it to where it stood; to where another's to stand;
   * round to the lid */
  way: PourWay; gone: number
  /** the lid: how far it's off the bin and stood against it; their hands on it */
  lid: number; onLid: number
  /** a sack being opened: how far on in that it is (sackOpen's) */
  open: number
  /** the measure: from in the sack's rice (0) to at their waist (1); their hand on it */
  cup: number; onCup: number
  /** the sack: their hands on it; how far it's up off the mat into their arms; how far up over the bin's rim from there, its mouth in over it; how far it's tipped (radians: stood up 0) */
  onSack: number; lift: number; up: number; tip: number
  /** the rice: how hard it's running; how much of what's to go in is out of it */
  run: number; out: number
  /** the last of it shaken out: up and down (-1..1) */
  shake: number
  /** the empty: folded up (by 0.6), and tucked in at their back */
  fold: number
  /** how far they're bent over (radians, back from it less than 0) */
  lean: number
}
export const newRicePour = (): RicePour => ({ beat: 'lid', k: 0, way: 'to', gone: 0, lid: 0, onLid: 0, open: 0, cup: 0, onCup: 0, onSack: 0, lift: 0, up: 0, tip: 0, run: 0, out: 0, shake: 0, fold: 0, lean: 0 })

/** which of the crew's motions goes over them at it (crewMotions), and how far on in it they are, into `out`; null going from one place to another */
export function pourSays(beats: Beats<PourBeat>, t: number, out: Said): Said | null {
  const { name, k } = beatAt(beats, t), say = (id: Said['id'], at: number, amp: number) => { out.id = id; out.t = at; out.amp = amp; out.free = out.freeL = 0; out.side = 1; return out }
  /** how far on in several beats together: the one motion over all of them */
  const over = (a: PourBeat, b: PourBeat) => { const from = startOf(beats, a); return Math.min(1, Math.max(0, (t - from) / ((beats.find((x) => x[0] === b)?.[2] ?? from + 1) - from))) }
  switch (name) {
    case 'lid': return say('heave', k, 0.5)
    // (off the pile with it, then its neck turned down a hand's breadth at a time)
    case 'open': case 'next': { const whole = OPENED * (name === 'open' ? k : Math.min(1, k / NEXT.open)); return whole < OPEN_AT.there ? say('heave', whole / OPEN_AT.there, 0.7) : whole < OPENED ? say('press', 3 * ((whole - OPEN_AT.there) / (OPENED - OPEN_AT.there)), 0.35) : say('take', (k - NEXT.open) / (1 - NEXT.open), 0.6) }
    case 'cup': case 'uncup': return say('take', k, 0.6)
    case 'drag': return say('take', k, 1)
    case 'shove': return say('press', k, 0.7)
    // (down to it with their knees and up with their back)
    case 'bend': case 'heave': return say('heave', over('bend', 'heave'), 0.9)
    // (over it, held as it runs, the last of it flicked out, or drawn up again)
    case 'tip': case 'run': case 'shake': case 'level': return say('pour', over('tip', beats.some((x) => x[0] === 'level') ? 'level' : 'shake'), 0.8)
    case 'set': return say('heave', 1 - k, 0.7)
    case 'fold': return say('press', 3 * k, 0.4)
    case 'shut': return say('plate', k, 0.5)
    default: return null
  }
}

const held = (t: number, a: number, b: number, c: number, d: number) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)))
const D = Math.PI / 180
/** how far it's tipped: its mouth down over the rim; on over as it empties (not so far, with some to be left in it); held across them to be folded; shaken */
export const TIP = { over: 96 * D, steep: 134 * D, part: 112 * D, fold: 90 * D, shake: 7 * D } as const
/** (of the tip) the rice comes from here; (of the run) and the last of it by here */
const COMES = 0.66, GONE = 0.94
/** how far they're bent over as each beat ends; and in the middle of some */
const LEAN: Record<PourBeat, number> = { lid: 0, to: 0, drag: 0.22, open: 0.08, cup: 0.26, bend: 0.44, heave: -0.1, back: -0.09, tip: -0.06, run: -0.03, shake: -0.03, fold: 0, level: -0.09, carry: -0.08, set: 0.4, uncup: 0, go: 0, next: 0.02, shove: 0, round: 0, shut: 0 }
const DIPS: Partial<Record<PourBeat, number>> = { lid: 0.2, shut: 0.2, drag: 0.3, open: 0.14, next: 0.14, shove: 0.34 }

/** when its rice begins to run, and when it's all out (s) */
export const riceRuns = (beats: Beats<PourBeat>): [number, number] => {
  const tip = startOf(beats, 'tip'), run = startOf(beats, 'run')
  return [tip + COMES * (run - tip), run + GONE * ((beats.find((x) => x[0] === 'run')?.[2] ?? 1) - run)]
}

/** `t` seconds into it */
export function pourAt(beats: Beats<PourBeat>, t: number, o: RicePour): RicePour {
  const b = beatAt(beats, t), k = b.k, is = (n: PourBeat) => b.name === n, i = Math.max(0, beats.findIndex((x) => x[0] === b.name && t < x[2])), last = t >= endOf(beats) ? beats.length - 1 : i
  /** whether it's come to that one, or it's over (one that's not of this sack's never) */
  const past = (n: PourBeat) => { const x = beats.find((y) => y[0] === n); return !!x && t >= x[1] }
  const steepest = beats.some((x) => x[0] === 'level') ? TIP.part : TIP.steep
  o.beat = b.name; o.k = k
  // ---- where they've got to
  o.way = 'to'; o.gone = 0
  for (let j = 0; j <= last; j++) { const n = beats[j][0]; if (POUR_WALKS.includes(n)) { o.way = n as PourWay; o.gone = j === last ? ease(k) : 1 } }
  // ---- the lid: their hands to it, up and over and down against the side, let go; and the other way round
  o.lid = is('lid') ? ease((k - 0.2) / 0.58) : is('shut') ? 1 - ease((k - 0.2) / 0.6) : 1
  o.onLid = is('lid') ? held(k, 0, 0.2, 0.78, 1) : is('shut') ? held(k, 0, 0.2, 0.8, 1) : 0
  // ---- one opened: before it's poured, or after; the measure plucked out of it and hung at their waist, and put in it (or in the one that takes its place)
  o.open = is('open') ? k * OPENED : is('next') ? (k < NEXT.over ? OPENED * Math.min(1, k / NEXT.open) : OPENED + ((1 - OPENED) * (k - NEXT.over)) / (1 - NEXT.over)) : 0
  o.cup = is('cup') ? ease((k - 0.24) / 0.7) : is('uncup') ? 1 - ease((k - 0.12) / 0.7) : is('next') ? 1 - ease((k - NEXT.open) / (NEXT.over - NEXT.open)) : past('uncup') || past('next') ? 0 : past('bend') ? 1 : 0
  o.onCup = is('cup') ? held(k, 0, 0.24, 0.86, 1) : is('uncup') ? held(k, 0, 0.18, 0.84, 1) : is('next') ? held(k, NEXT.hand, NEXT.hand + 0.07, 0.94, 1) : 0
  // ---- the sack: taken hold of, a tug that barely stirs it, then up; and down again
  const inArms = past('heave') && !past('go') && !past('round') && !past('uncup') && !past('shove')
  o.onSack = is('drag') ? held(k, 0, 0.26, 0.74, 1) : is('shove') ? held(k, 0, 0.26, 0.74, 1) : is('bend') ? ease((k - 0.4) / 0.6) : is('set') ? 1 - ease((k - 0.8) / 0.2) : inArms ? 1 : 0
  o.lift = is('heave') ? (k < 0.3 ? 0.035 * Math.sin((Math.PI * k) / 0.3) : ease((k - 0.3) / 0.7)) : is('set') ? 1 - ease((k - 0.08) / 0.62) : inArms || past('fold') ? 1 : 0
  // ---- up over the rim, its foot swung up after it; running till it's out, steeper as it goes; drawn back across them as it's folded, or upright with what's left in it
  const [runs, dry] = riceRuns(beats), p = past('tip') ? (t - runs) / (dry - runs) : 0
  o.out = p <= 0 ? 0 : p >= 1 ? 1 : 0.8 * p + 0.2 * ease(p)
  o.run = held(p, 0, 0.07, 0.86, 1)
  const steep = TIP.over + (steepest - TIP.over) * ease((o.out - 0.15) / 0.85)
  o.up = is('tip') ? ease(k / 0.6) : is('run') || is('shake') ? 1 : is('fold') ? 1 - ease((k - 0.1) / 0.36) : is('level') ? 1 - ease((k - 0.3) / 0.7) : 0
  o.shake = is('shake') ? Math.sin(k * 4 * Math.PI) * (1 - k * 0.4) : 0
  o.tip = is('tip') ? TIP.over * ease((k - 0.16) / 0.84) : is('run') ? steep : is('shake') ? TIP.steep + TIP.shake * o.shake : is('fold') ? TIP.steep + (TIP.fold - TIP.steep) * ease(k / 0.34)
    : is('level') ? steepest * (1 - ease(k / 0.72)) : past('fold') ? TIP.fold : 0
  o.fold = is('fold') ? 0.6 * ease((k - 0.24) / 0.36) + 0.4 * ease((k - 0.56) / 0.44) : past('fold') ? 1 : 0
  if (is('fold')) o.onSack = 1 - ease((o.fold - 0.84) / 0.16)
  // ---- how they stand to it
  const from = last > 0 ? LEAN[beats[last - 1][0]] : 0, dip = DIPS[b.name] ?? 0, to = LEAN[b.name]
  o.lean = is('heave') && k < 0.3 ? from - 0.05 * Math.sin((Math.PI * k) / 0.3) : from + (to - from) * ease(is('heave') ? (k - 0.3) / 0.7 : k / 0.8) + dip * held(k, 0, 0.3, 0.6, 1)
  return o
}
