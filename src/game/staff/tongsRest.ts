/**
 * (item 1843) The owner's tongs put down on their rest by his place at the fire, and taken up off it, by his hand (shops/grill/kitchen/bossTongs draws
 * them; staff/Boss steps this each frame and puts that hand where it has it). They were on the one or in the other from one frame to the next, up to 148
 * cm away; and with him off on a job of the floor's, his own figure hidden, they hung in the air where its hand would have been (1280 frames of the 2787 he
 * was out, measured 2026-12-23).
 *
 * Down: carried over to the rest, his hand on them there a beat, let go of, and the hand back to what it's doing. Up: the hand out to them, a beat, and
 * them with it to where he holds them. As far as they go (staff/Boss turns him most of the way round to them meanwhile), the hand's about as quick at its
 * quickest as with a skewer from the fire to its plate. Not wanted any more on the way to them, the hand goes back without; wanted again on the way to the
 * rest, they come back with it: never there and back in a frame. Out of sight (his own figure hidden: out on the floor, upstairs), on their rest at once.
 * Pure: `tongsWanted` whether he's to have them, `tongsStep` a frame on, `tongsBeat` what the hand's at, `restWay` where it is.
 */
export type TongsMoveKind = 'up' | 'down'
export type TongsState = {
  /** where they are; mid-move, where they were */
  at: 'rest' | 'hand'
  move: TongsMoveKind | null
  /** how far into the move (s) */
  t: number
  /** going back the way it came this frame */
  back: boolean
}
export type TongsNow = {
  /** he's to have them in his hand: at his fire, at something with them or between two such */
  want: boolean
  /** their rest within his reach from where he is */
  near: boolean
  /** his own figure drawn */
  seen: boolean
  /** the hand that has them, or is to, with nothing else to do: his fan not in it nor on its way, them not over in the other */
  free: boolean
  /** their rest moved (edit mode) to where he can't reach it from his place at the fire: in his hand and back there at once, as it always was */
  apart?: boolean
}
/** how it stands with him, for whether he's to have them (staff/Boss's, filled in each frame) */
export type TongsFor = {
  /** what he's at, or waits to be at till they're down (staff/Boss's `act`) */
  at: string
  /** at his fire through business, or with a fish of his own on it; the shop being shut up for the night */
  duty: boolean
  closing: boolean
  /** them in his hand now; being taken up */
  has: boolean
  takes: boolean
  /** something else in his hands (the torch), or him off on a job of the floor's */
  other: boolean
  /** asked to have them down (one of those jobs, or somewhere else he's to be); and nothing at his fire for him to see to first */
  asked: boolean
  done: boolean
  /** their rest within his reach */
  near: boolean
}
/** a lap of the kitchen, and his way back to his place */
const LAP: ReadonlySet<string> = new Set(['run', 'walk'])
/** what he does with them in his other hand meanwhile, or held down on the board: salting, fanning, pushing a rod through */
const WITH: ReadonlySet<string> = new Set(['dab', 'fan', 'pierce'])
/**
 * Whether he's to have them in his hand: at something with them; through business at his fire, kept in it through the breath between two things there (item 203),
 * where he's been taken from it and on his way back; not taken up again as the shop's shut up, for nothing on his fire. Asked to have them down: not once what's
 * there is seen to; in the middle of a lap, back from it first (they went onto their rest from his hand in a frame, him 80 cm off it), the shop shut meanwhile too
 */
export function tongsWanted(f: TongsFor) {
  if (f.other || (f.asked && f.done && f.at !== 'hold' && (f.near || !LAP.has(f.at)))) return false
  if (f.at === 'tongs' || f.at === 'hold') return true
  if (f.has && (WITH.has(f.at) || f.at === 'run')) return true
  return f.duty && (f.at === 'cord' || (f.at === 'idle' && (f.has || !f.closing)) || (LAP.has(f.at) && (f.has || f.takes)))
}

/** the day begun: on their rest */
export const tongsStart = (): TongsState => ({ at: 'rest', move: null, t: 0, back: false })

/** each move: how long it takes (s), and its beats as shares of it (as staff/bossFan's) */
export const TONGS_MOVES = {
  down: { s: 0.8, carry: [0, 0.575], hold: [0.575, 0.65], back: [0.65, 1] },
  up: { s: 0.9, reach: [0, 0.465], hold: [0.465, 0.535], carry: [0.535, 1] },
} as const
/** (s) when into it they're down (let go of there), and when they're taken */
export const LAID = TONGS_MOVES.down.hold[1] * TONGS_MOVES.down.s, TAKEN = TONGS_MOVES.up.reach[1] * TONGS_MOVES.up.s

/** they're on their rest, his hand done with them: laid down, whether or not it's back yet */
export const tongsHome = (s: TongsState) => (s.move === null ? s.at === 'rest' : s.move === 'down' && s.t >= LAID)
/** they're in his hand to be used (not on their way) */
export const tongsUp = (s: TongsState) => s.at === 'hand' && s.move === null

/** a frame `dt` (s) on, `s` stepped where it is (nothing made). Gives back `s` */
export function tongsStep(s: TongsState, n: TongsNow, dt: number): TongsState {
  if (!n.seen || (s.move && !n.near)) { s.at = 'rest'; s.move = null; s.t = 0; s.back = false; return s }
  if (s.move) {
    // (past the taking of them, or the letting go: on to its end, and from there the other way if he's to)
    s.back = s.move === 'up' ? !n.want && s.t < TAKEN : n.want && s.t < LAID
    s.t += s.back ? -dt : dt
    if (s.back ? s.t <= 0 : s.t >= TONGS_MOVES[s.move].s) {
      if (!s.back) s.at = s.move === 'up' ? 'hand' : 'rest'
      s.move = null; s.t = 0; s.back = false
    }
    return s
  }
  if (s.at === 'rest') {
    if (n.want && n.near) { if (n.free) s.move = 'up' } else if (n.want && n.apart) s.at = 'hand'
  }
  // (no longer his to hold, and away from them: carried off by the pointer, walked off by the keys. There at once)
  else if (!n.want) {
    if (!n.near) s.at = 'rest'
    else if (n.free) s.move = 'down'
  }
  return s
}

export type TongsBeat = {
  /** in his hand now, from its closing on them to its letting go */
  held: boolean
  /** how far the hand is over to them there, with none in it (0 where he has it otherwise .. 1 on them) */
  reach: number
  /** how far they're over to their rest, in it (0 as he holds them .. 1 on it) */
  over: number
}
export const tongsBeatOf = (): TongsBeat => ({ held: false, reach: 0, over: 0 })
const smooth = (k: number) => k * k * (3 - 2 * k)
const share = (u: number, b: readonly [number, number]) => Math.min(1, Math.max(0, (u - b[0]) / (b[1] - b[0])))
/** what the hand's at, `t` (s) into the move, into `out` */
export function tongsBeat(kind: TongsMoveKind, t: number, out: TongsBeat = tongsBeatOf()): TongsBeat {
  if (kind === 'down') {
    const m = TONGS_MOVES.down, u = t / m.s
    out.held = t < LAID
    out.over = smooth(share(u, m.carry))
    out.reach = 1 - smooth(share(u, m.back))
  } else {
    const m = TONGS_MOVES.up, u = t / m.s
    out.held = t >= TAKEN
    out.over = 1 - smooth(share(u, m.carry))
    out.reach = smooth(share(u, m.reach))
  }
  return out
}

type P3 = { x: number; y: number; z: number }
/** the way over: `up`, so much over the straight line at its middle (off what it's over first, down onto the rest from above); `off`, no nearer his middle
 * than that but at its two ends (his body's 0.345 round) (his own model's units, about his own height) */
export const REST_WAY = { up: 0.12, off: 0.42 }
/** where the hand is `k` (0..1) of the way from `a` (as he has it otherwise) to `r` (on the rest), in his own frame, into `out`: up and round before him to
 * it, down onto it from above. By its bearing from his middle and how far out it is, so round him, never through */
export function restWay<T extends P3>(k: number, a: P3, r: P3, out: T): T {
  const mid = 4 * k * (1 - k), from = Math.atan2(a.x, a.z), by = Math.atan2(r.x, r.z) - from
  const at = from + Math.atan2(Math.sin(by), Math.cos(by)) * k
  const da = Math.hypot(a.x, a.z), dr = Math.hypot(r.x, r.z), end = Math.min(da, dr, REST_WAY.off)
  const o = Math.max(da + (dr - da) * k, end + (REST_WAY.off - end) * Math.min(1, mid * 1.5))
  out.y = a.y + (r.y - a.y) * k + REST_WAY.up * mid
  out.x = o * Math.sin(at)
  out.z = o * Math.cos(at)
  return out
}
