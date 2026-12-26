// A pot's rice through someone's hands (item 1829, the owner's 「優化現有的角色動作。目前的動作太過拘束、死板」), the third cook's or the owner's own of an afternoon: the
// bowl came out of nowhere over the sack, sank through its cloth with both hands in it, was tipped into the cooker through the counter's top and the lid that was on it,
// and was gone. Now it's up from under the table at their place, in their hands to the sack: scooped forward through the rice with one while the other holds the sack's mouth
// open, up level and full; washed; at the cooker the lid's lifted off with the one and it's tipped in with the other, the lid put back on; and home again with it, empty, down
// under the table. When each of it comes; where it all is guestbar/riceBowl's. Pure numbers, in the seconds of whoever's at it.
// (Item 1952, the owner's 「烹飪時會挖米桶的米」: not cut out of an open sack with the bowl any more: measured out of the rice bin, its lid lifted off by its handle, three of the steel
// measure, each levelled off and tipped into the bowl held over the bin's edge, the measure hung back up and the lid put on.)
import { beatAt, startOf, type Beats } from './binRound'

/** on their way to the bin with the empty bowl ('toSack': where the open sack was), at it, to the sink, washing it there, to the cooker, tipping it in, on their way home, there */
export type RicePhase = 'toSack' | 'scoopRaw' | 'toSink' | 'wash' | 'toKama' | 'load' | 'home' | 'settle'

const soft = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
/** 0 till `a`, 1 from `b` till `c`, 0 again from `d` */
const held = (t: number, a: number, b: number, c: number, d: number) => soft((t - a) / (b - a)) * (1 - soft((t - c) / (d - c)))

/** at the bin (rice.ts's SCOOP_S): the lid off, the measure off its hook, so many measures of it, the measure back on its hook, the lid on */
export const MEASURES = 3
export type ScoopBeat = 'lid' | 'hook' | 'dips' | 'hang' | 'shut'
export const SCOOPS: Beats<ScoopBeat> = [['lid', 0, 0.85], ['hook', 0.85, 1.3], ['dips', 1.3, 3.34], ['hang', 3.34, 3.68], ['shut', 3.68, 4.35]]
/** the lid (0 on .. 1 stood against the bin); the right hand: off the bowl and onto the lid (0..1), over from there to the measure on its hook, and out with it over the rice (0..1);
 * the measure out of its hook's hold; which measure it's at, down in the rice, pitched down to cut in, how full, shaken level over the rim (-1..1), over the bowl, tipped out in it (0..1
 * each); how much of the pot's rice is out of the bin, and in the bowl (0..1); the bowl from their left side, out of the lid's way, out over the bin's edge to be filled (0..1) */
export type Scoop = { lid: number; handle: number; hook: number; work: number; cup: boolean; nth: number; down: number; cut: number; load: number; level: number; over: number; tip: number; taken: number; full: number; by: number }
export const newScoop = (): Scoop => ({ lid: 0, handle: 0, hook: 0, work: 0, cup: false, nth: 0, down: 0, cut: 0, load: 0, level: 0, over: 0, tip: 0, taken: 0, full: 0, by: 0 })
export function scoopAt(t: number, out: Scoop): Scoop {
  const b = beatAt(SCOOPS, t), on = startOf(SCOOPS, 'dips'), till = startOf(SCOOPS, 'hang'), shut = startOf(SCOOPS, 'shut'), each = (till - on) / MEASURES
  out.lid = soft((t - 0.2) / 0.58) * (1 - soft((t - shut - 0.08) / 0.52))
  // (it stays on the lid till they've turned from it: off it to the bowl on their way: guestbar/riceBowl)
  out.handle = soft(t / 0.22)
  out.hook = held(t, 0.78, 1, shut - 0.06, shut + 0.1)
  out.work = held(t, 1, on + 0.07, till - 0.03, till + 0.26)
  out.cup = t >= 1 && t < shut - 0.06
  out.by = held(t, 0.72, 1.12, till + 0.02, shut + 0.06)
  // ---- a measure: down into the rice, pushed on and up full, shaken level over the rim, over the bowl and tipped out
  const at = Math.min(Math.max(t - on, 0) / each, MEASURES), n = b.name === 'dips' ? Math.min(MEASURES - 1, Math.floor(at)) : at <= 0 ? 0 : MEASURES - 1, u = b.name === 'dips' ? at - n : at <= 0 ? 0 : 1
  out.nth = n
  out.down = held(u, 0.03, 0.18, 0.26, 0.42)
  out.cut = held(u, 0.03, 0.18, 0.22, 0.38)
  out.load = soft((u - 0.16) / 0.12) * (1 - soft((u - 0.72) / 0.12))
  out.level = u > 0.4 && u < 0.54 ? Math.sin(((u - 0.4) / 0.14) * 4 * Math.PI) : 0
  out.over = held(u, 0.48, 0.68, 0.81, 1)
  out.tip = held(u, 0.63, 0.75, 0.81, 0.95)
  out.taken = (n + soft((u - 0.16) / 0.12)) / MEASURES
  out.full = (n + soft((u - 0.72) / 0.12)) / MEASURES
  return out
}

/** at the cooker, from so long before they're there (s): 'load' is 0.8 s, both hands on the bowl again as they turn from it, the lid let fall to from half way */
export const POUR = { lead: 0.18, s: 0.8 } as const
/** the bowl held up beside the pot (0) or over its mouth (1); tipped (0..1); how much is left in it (1..0); the other hand on the lid's knob (0..1); how far the lid's
 * lifted off (0..1) */
export type Pour = { over: number; tip: number; full: number; knob: number; lid: number }
export const newPour = (): Pour => ({ over: 0, tip: 0, full: 0, knob: 0, lid: 0 })
/** `t` s from when they're there (less than 0 before) */
export function pourAt(t: number, out: Pour): Pour {
  out.knob = held(t, -POUR.lead, 0.1, 0.56, 0.82)
  out.lid = held(t, 0.1, 0.25, 0.53, 0.7)
  out.over = held(t, 0.15, 0.3, 0.42, 0.62)
  out.tip = held(t, 0.2, 0.34, 0.41, 0.57)
  out.full = 1 - soft((t - 0.24) / 0.18)
  return out
}

/** the bowl at their left side, the bin's lid coming off before them (0 before them .. 1): on their way to it by the time they're there, `left` s to go; and round before them again as they turn
 * from it with it full, `t` s into that */
export const sideAt = (phase: RicePhase, t: number, left: number) => (phase === 'scoopRaw' ? 1 : phase === 'toSack' ? soft(1 - left / 0.36) : phase === 'toSink' ? 1 - soft(t / 0.34) : 0)

/** where it's kept, under the table at their place: up from there so long into their way, down there again from so long before they're back till so long after (s) */
export const KEPT = { up: 0.35, before: 0.2, after: 0.12 } as const
/** how far down there it is (1 .. 0 in their hands) */
export function keptAt(phase: RicePhase, t: number, left: number): number {
  return phase === 'toSack' ? 1 - soft(t / KEPT.up) : phase === 'home' || phase === 'settle' ? soft((KEPT.before + (phase === 'home' ? -left : t)) / (KEPT.before + KEPT.after)) : 0
}

/** washing it at the sink: from over its top out over the basin, and down into it a moment later, clear of its front edge by then; up out of it first as it's done (WASH_S, 3 s) */
export const DIP = { out: 0.24, late: 0.1, down: 0.26 } as const
export type Dip = { out: number; down: number }
export function dipAt(t: number, s: number, out: Dip): Dip {
  out.out = soft(t / DIP.out) * (1 - soft((t - (s - DIP.out)) / DIP.out))
  out.down = soft((t - DIP.late) / DIP.down) * (1 - soft((t - (s - DIP.late - DIP.down)) / DIP.down))
  return out
}
