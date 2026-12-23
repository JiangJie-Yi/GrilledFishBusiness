// A pot's rice through someone's hands (item 1829, the owner's 「優化現有的角色動作。目前的動作太過拘束、死板」), the third cook's or the owner's own of an afternoon: the
// bowl came out of nowhere over the sack, sank through its cloth with both hands in it, was tipped into the cooker through the counter's top and the lid that was on it,
// and was gone. Now it's up from under the table at their place, in their hands to the sack: scooped forward through the rice with one while the other holds the sack's mouth
// open, up level and full; washed; at the cooker the lid's lifted off with the one and it's tipped in with the other, the lid put back on; and home again with it, empty, down
// under the table. When each of it comes; where it all is guestbar/riceBowl's. Pure numbers, in the seconds of whoever's at it.

/** on their way to the sack with the empty bowl, at it, to the sink, washing it there, to the cooker, tipping it in, on their way home, there */
export type RicePhase = 'toSack' | 'scoopRaw' | 'toSink' | 'wash' | 'toKama' | 'load' | 'home' | 'settle'

const soft = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
/** 0 till `a`, 1 from `b` till `c`, 0 again from `d` */
const held = (t: number, a: number, b: number, c: number, d: number) => soft((t - a) / (b - a)) * (1 - soft((t - c) / (d - c)))

/** at the sack (SCOOP_S, 1.2 s): the bowl from before them (0) out over the rice (1); down in it (0..1); tipped forward to cut in, level again as it's up out of it (0..1); how
 * full (0..1); the other hand off it and on the sack's rim (0..1) */
export type Scoop = { over: number; down: number; tip: number; full: number; open: number }
export const newScoop = (): Scoop => ({ over: 0, down: 0, tip: 0, full: 0, open: 0 })
export function scoopAt(t: number, out: Scoop): Scoop {
  out.over = held(t, 0, 0.3, 0.74, 1.1)
  out.down = held(t, 0.22, 0.44, 0.58, 0.8)
  out.tip = held(t, 0.06, 0.32, 0.66, 0.92)
  out.full = soft((t - 0.4) / 0.28)
  out.open = held(t, 0.02, 0.28, 0.76, 1.06)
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
