// A sack of rice poured into the bin (item 1952, the owner's 「米袋都倒進去保存」): whoever's at it lifts the bin's lid off and stands it against the bin before him, goes round to the next
// sack and bends to it; a tug it doesn't come up for (5 kg), then up into his arms, laid across them with its mouth to the bin; back beside the bin; the thread pulled and the seam off;
// its mouth tipped down over the rim and the rice runs, the sack going slack and steeper as it empties, a cloud of its powder off the heap; a shake or two for the last of it; the
// empty folded in half and half again and put under his arm, and round again to put the lid back. When each of it comes, in the seconds of whoever's at it; where it all is, in the
// shop's own places, is guestbar/ricePour's. Pure numbers.
import { beatAt, ease, endOf, startOf, type Beats } from './binRound'
import type { Said } from './crewActs'

export type PourBeat = 'lid' | 'to' | 'bend' | 'heave' | 'back' | 'rip' | 'tip' | 'run' | 'shake' | 'fold' | 'round' | 'shut'
/** the ways between, longer for the one lying further off */
const LENGTHS: readonly (readonly [PourBeat, number, number?])[] = [
  ['lid', 1.1], ['to', 1, 1.2], ['bend', 0.4], ['heave', 1.05], ['back', 0.7, 0.95], ['rip', 0.85], ['tip', 0.55], ['run', 2.6], ['shake', 0.6], ['fold', 1.65], ['round', 0.85], ['shut', 1.05],
]
const beatsOf = (far: boolean): Beats<PourBeat> => {
  let t = 0
  return LENGTHS.map(([name, near, long]) => { const from = t; t += far && long ? long : near; return [name, from, t] as const })
}
/** for the sack stood by the bin, and for the one lying past it */
export const POUR_NEAR = beatsOf(false), POUR_FAR = beatsOf(true)
export const pourBeats = (far: boolean) => (far ? POUR_FAR : POUR_NEAR)
export const pourLasts = (far: boolean) => endOf(pourBeats(far))

/** how it all is at a moment (each 0..1 unless said) */
export type RicePour = {
  beat: PourBeat; k: number
  /** which way he's going and how far along it: from the lid to the sack, back with it to beside the bin, round again to the lid */
  way: 'to' | 'back' | 'round'; gone: number
  /** the lid: how far it's off the bin and stood against it; his hands on it */
  lid: number; onLid: number
  /** the sack: his hands on it; how far it's up off the mat into his arms; how far its mouth's tipped down over the rim, and on over (0..1 more) as it empties */
  onSack: number; lift: number; tip: number; steep: number
  /** the thread: how far across the mouth his hand's pulled it; the mouth, open */
  pull: number; open: number
  /** the rice: how hard it's running; how much of the sack's is out, which is how slack the sack is */
  run: number; out: number
  /** the last of it shaken out: up and down (-1..1) */
  shake: number
  /** the empty: folded up (by 0.6), and tucked in at his back */
  fold: number
  /** the sack's mouth up over the bin's rim, rested on it (0 in his arms before him .. 1) */
  up: number
  /** how far he's bent over (radians, back from it less than 0) */
  lean: number
}
export const newRicePour = (): RicePour => ({ beat: 'lid', k: 0, way: 'to', gone: 0, lid: 0, onLid: 0, onSack: 0, lift: 0, tip: 0, steep: 0, pull: 0, open: 0, run: 0, out: 0, shake: 0, fold: 0, up: 0, lean: 0 })

/** which of the crew's motions goes over him at it (crewMotions), and how far on in it he is, into `out`; null going from one place to the other */
export function pourSays(beats: Beats<PourBeat>, t: number, out: Said): Said | null {
  const { name, k } = beatAt(beats, t), say = (id: Said['id'], at: number, amp: number) => { out.id = id; out.t = at; out.amp = amp; out.free = out.freeL = 0; out.side = 1; return out }
  const from = startOf(beats, 'bend'), up = (t - from) / (startOf(beats, 'back') - from)
  switch (name) {
    case 'lid': return say('heave', k, 0.5)
    // (down to it with his knees and up with his back: the one motion over both)
    case 'bend': case 'heave': return say('heave', Math.min(1, up), 0.9)
    case 'rip': return say('take', k, 0.6)
    // (over it, held as it runs, the last of it flicked out)
    case 'tip': return say('pour', 0.3 * k, 0.8)
    case 'run': return say('pour', 0.3 + 0.44 * k, 0.8)
    case 'shake': return say('pour', 0.74 + 0.26 * k, 1)
    case 'fold': return say('press', 3 * k, 0.4)
    case 'shut': return say('plate', k, 0.5)
    default: return null
  }
}

const held = (t: number, a: number, b: number, c: number, d: number) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)))
/** (of the tip) the rice comes from here; (of the run) and the last of it by here */
const COMES = 0.6, GONE = 0.94
/** bent to the lid, to the sack on the mat, back from the weight of it, a little back still as its foot's held up before his face */
const LEAN = { lid: 0.2, sack: 0.44, heave: -0.1, pour: -0.06 }

/** `t` seconds into it */
export function pourAt(beats: Beats<PourBeat>, t: number, o: RicePour): RicePour {
  const b = beatAt(beats, t), k = b.k, at = (n: PourBeat) => startOf(beats, n), is = (n: PourBeat) => b.name === n, past = (n: PourBeat) => t >= at(n)
  o.beat = b.name; o.k = k
  o.way = past('round') ? 'round' : past('back') ? 'back' : 'to'
  o.gone = is('to') || is('back') || is('round') ? ease(k) : past('round') || past('back') || past('bend') ? 1 : 0
  // ---- the lid: his hands to it, up and over and down against the side, let go; and the other way round
  o.lid = is('lid') ? ease((k - 0.2) / 0.58) : is('shut') ? 1 - ease((k - 0.2) / 0.6) : 1
  o.onLid = is('lid') ? held(k, 0, 0.2, 0.78, 1) : is('shut') ? held(k, 0, 0.2, 0.8, 1) : 0
  // ---- the sack: taken hold of, a tug that barely stirs it, then up
  o.onSack = is('bend') ? ease((k - 0.45) / 0.55) : past('heave') && !past('round') ? 1 : 0
  o.lift = is('heave') ? (k < 0.3 ? 0.035 * Math.sin((Math.PI * k) / 0.3) : ease((k - 0.3) / 0.7)) : past('back') ? 1 : 0
  // ---- the thread across its mouth, the seam off, open
  o.pull = is('rip') ? ease((k - 0.22) / 0.58) : past('tip') ? 1 : 0
  o.open = is('rip') ? ease((k - 0.45) / 0.55) : past('tip') ? 1 : 0
  // ---- over the rim, running till it's out, slacker and steeper as it goes; drawn back as it's folded
  const runs = at('tip') + COMES * (at('run') - at('tip')), dry = at('run') + GONE * (at('shake') - at('run')), p = (t - runs) / (dry - runs)
  o.out = p <= 0 ? 0 : p >= 1 ? 1 : 0.8 * p + 0.2 * ease(p)
  o.run = held(p, 0, 0.07, 0.86, 1)
  o.tip = is('tip') ? ease(k) : past('run') ? (is('fold') ? 1 - ease(k / 0.35) : past('round') ? 0 : 1) : 0
  o.steep = ease((o.out - 0.15) / 0.85) * (past('fold') ? o.tip : 1)
  o.shake = is('shake') ? Math.sin(k * 4 * Math.PI) * (1 - k * 0.4) : 0
  o.fold = is('fold') ? 0.6 * ease((k - 0.16) / 0.42) + 0.4 * ease((k - 0.55) / 0.45) : past('round') ? 1 : 0
  o.up = is('back') ? ease(k / 0.8) : is('fold') ? 1 - ease(k / 0.35) : past('rip') && !past('round') ? 1 : 0
  // ---- how he stands to it
  o.lean = is('lid') || is('shut') ? LEAN.lid * held(k, 0, 0.3, 0.7, 1) : is('bend') ? LEAN.sack * ease(k)
    : is('heave') ? (k < 0.3 ? LEAN.sack - 0.05 * Math.sin((Math.PI * k) / 0.3) : LEAN.sack + (LEAN.heave - LEAN.sack) * ease((k - 0.3) / 0.7))
      : is('back') || is('rip') ? LEAN.heave : is('tip') ? LEAN.heave + (LEAN.pour - LEAN.heave) * ease(k) : is('run') || is('shake') ? LEAN.pour : is('fold') ? LEAN.pour * (1 - ease(k)) : 0
  return o
}
