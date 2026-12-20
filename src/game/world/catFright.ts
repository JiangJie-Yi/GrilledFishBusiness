/**
 * (Item 1720, the owner's 「近雷時貓會嚇到」) A near clap of thunder (scene/effects/lightning's THUNDER_JOLT: only the near ones; a far one's
 * rumble it doesn't mind) and the cat out front jumps at it: up off the ground a moment, its fur on end at once (body and tail puffed), its
 * eyes squeezed shut on the crack and its ears laid flat back; down low on its legs, its head and tail low; then, a moment after, off at its
 * dash to the nearest cover (the eave over the door, or round a corner and away: strayCats' rainCover), and there pressed low, sitting it out;
 * a while after, its fur down, its ears up again, it sits up, and only once it's calmed (FRIGHT.calm) does it look out and come out, slowly.
 * Its beats by how long since it heard it (s): frightAt.
 */

/** its beats (s from the crack): its hop's length; its fur up (at once) and how long it's kept on end, and down by; its eyes shut on the
 * crack; its ears back (at once), kept back till, and up again by; pressed low (from, all of it by), kept so till, and up again by; off for
 * cover from; and the least it stays hidden before it looks out */
export const FRIGHT = { hop: 0.24, puffUp: 0.06, puffHold: 6, puffDown: 10, blink: 0.16, earsUp: 0.08, earsHold: 8, earsDown: 12,
  lowFrom: 0.12, lowAll: 0.35, lowHold: 8, lowDown: 12, run: 0.5, calm: 12 } as const

/** a frightened cat this moment: its hop (0..1 of its height), its fur on end, its eyes shut, its ears back, how low it's pressed (each 0..1) */
export type Fright = { hop: number; puff: number; blink: number; ears: number; low: number }

const smooth = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
/** up to 1 from `a` to `b`, kept, and down again from `c` to `d` */
const held = (t: number, a: number, b: number, c: number, d: number) => smooth(a, b, t) * (1 - smooth(c, d, t))

/** its fright `t` s after it heard the crack (before it, none): into `out` (no new object a frame) */
export function frightAt(t: number, out: Fright = { hop: 0, puff: 0, blink: 0, ears: 0, low: 0 }): Fright {
  if (t < 0) { out.hop = out.puff = out.blink = out.ears = out.low = 0; return out }
  const F = FRIGHT
  out.hop = t < F.hop ? Math.sin((Math.PI * t) / F.hop) : 0
  out.puff = held(t, 0, F.puffUp, F.puffHold, F.puffDown)
  out.blink = t < F.blink ? Math.sin((Math.PI * t) / F.blink) : 0
  out.ears = held(t, 0, F.earsUp, F.earsHold, F.earsDown)
  out.low = held(t, F.lowFrom, F.lowAll, F.lowHold, F.lowDown)
  return out
}
/** whether it's off for cover yet (`t` s after the crack) */
export const frightRuns = (t: number) => t >= FRIGHT.run
/** how long more it stays hidden, frightened (s; 0: calmed) */
export const frightCalmIn = (t: number) => Math.max(0, FRIGHT.calm - Math.max(0, t))
