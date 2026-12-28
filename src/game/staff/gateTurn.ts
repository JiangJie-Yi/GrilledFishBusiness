/**
 * (item 1459) The bar's two gates, one way through at a time. A doorway 0.86 m (and 1.12) wide with its swing door across it, room for one
 * body: two of the staff going through it at once went through each other (12-10: the cashier coming in before the shop opened and a server
 * on their way out, 18.7 cm into each other, twice; 12-11, tests/e2e/_gate1459.mjs from a 17:00 opening, a busy evening three times: a
 * server and the second cook out helping, side by side through it the same way 6 cm between their middles, or face to face just outside it
 * on the floor's side, 13 to 22 cm, where neither had room to step aside).
 *
 * As in a real shop: whoever comes to it first takes it, and anyone coming the other way waits a step outside it (GATE_TURN.wait: past the
 * straight way in and out of it, where there's room to pass) till they're through it and by them (GATE_TURN.clear); one going the same way
 * goes on behind them a body's length back (GATE_TURN.gap), unless someone's already waiting to come the other way (then they wait their
 * turn too). No one waits longer than GATE_TURN.most: one stood in it for good holds no one up for long (on past them, as before).
 *
 * Pure: each of the staff on a way through a gate says, every frame, how far short of its line they are and from which side (gateGo); where
 * their way crosses a gate's line is found from the way itself (crossingAhead; walked forwards, or from its end as the servers walk their way
 * back). Nothing made as they walk but a note for one who starts to wait. The world's measure (metres, seconds), along their own way.
 */
import { keep } from '@/game/system/hotKeep'

export const GATE_TURN = {
  /** how far short of the gate's line (along their way) one coming to it while it's taken stands and waits: a step past the straight way through
   * it (the servers' way runs square through it from 0.84 m in the kitchen to the aisle 2.46 m out; past 0.84 m in, and out on the floor's side,
   * there's room for two to pass) */
  wait: 1.5,
  /** how far past its line one going through it has to be to let it go: past where one waiting to come the other way stands (`wait`), and half
   * a body more. The ways in and out run on the one line square through it (0.84 m in to the aisle 2.46 m out): let go of at the doorway's
   * edge (0.7 at first), the one waiting would set off at them while they were still on it, the two to pass each other walking (12-11's
   * _gate1459: the second cook on his way back in, then not asked at all, met a server coming out 0.8 m outside it, 9 cm apart); held till
   * they're by, the one waiting stands aside as they go by (GuestBar3D's headOnStep) and sets off after them, no more than a second later at
   * the servers' pace (4.2 m a game second) */
  clear: 1.85,
  /** how far ahead (along the way, to the line) one going the same way has to be for the next to go on behind them: a body's length, a little
   * more than the servers keep behind one another (followHold's FOLLOW_STOP, 0.72 m) */
  gap: 0.8,
  /** how long (the game's seconds) one waits at the most: then on anyway, without taking it */
  most: 4,
  /** how long (seconds of the clock `now` runs on) one not heard of holds it, or is counted waiting: gone off another way, or out of sight */
  stale: 0.5,
  /** how long (the game's seconds) one let on after waiting takes to get up to their pace again, as from any standstill (item 183's fifth of a
   * second: not off at full speed at once) */
  ease: 0.2,
} as const

/** (item 1528) the measures a turn's taken by (gateGo's): GATE_TURN's for the bar's gates; game/staff/narrowTurn's NARROW were for the
 * narrow stretches of the first counter's aisle, till item 1531 gave those turns of their own (narrowGo: those stood at the bar along them) */
export type TurnMeasures = { readonly wait: number; readonly clear: number; readonly gap: number; readonly most: number; readonly stale: number }

/** a gate's line where it's walked through: its middle (x, z), the way to the kitchen's side across it (lx, lz) and along it (ax, az), each
 * a unit long, and its half width; all in the measure of the ways it's tried against */
export type GateLine = { x: number; z: number; lx: number; lz: number; ax: number; az: number; half: number }

/** one gate: who's going through it, which way (+1 out of the kitchen, -1 in, 0 no one), how far short of its line each was and when last heard
 * of; who's waiting for it, from which side, how long (the game's seconds), last heard of when */
export type GateTurn = {
  dir: number
  by: Map<string, { to: number; heard: number; stood?: boolean }>
  waits: Map<string, { side: number; s: number; heard: number }>
}
export const gateTurn = (): GateTurn => ({ dir: 0, by: new Map(), waits: new Map() })

/** the shop's two gates, as their ways through them are being walked (kept through a hot update: one through it as the code changed keeps it) */
export const GATE_TURNS: GateTurn[] = keep(import.meta.hot, 'gateTurns', [gateTurn(), gateTurn()])
/** the gates' lines in the world (the bar's scene puts them here each frame), for those whose ways are the world's (commuteWalk) */
export const GATE_LINES: GateLine[] = []
/** taking the gates in turn at all (off: everyone through as before; for measuring the one against the other); (item 1491) `wait`: the one
 * stood waiting at a gate stepping aside the whole of it for those coming through, and the one coming through it stepping aside the other way
 * from them (off: each as one walking, as before; measured the same way) */
export const GATE_SWITCH = { on: true, wait: true }

/**
 * Whether one of the staff (`id`) on a way through the gate goes on this frame: `to` how far short of its line they are (less than nothing:
 * past it), `side` the side they come from (+1 the kitchen's, -1 the floor's), `now` a clock that goes on (seconds), `dt` the game's seconds
 * since they last asked. No only for one within GATE_TURN.wait of it while it's someone else's (going the other way, or the same way too
 * close ahead, or with someone waiting to come the other way), and no longer than GATE_TURN.most. (Item 1528) `m` the measures (the aisle's
 * narrow stretches had their own: narrowTurn's NARROW), `past` how far short of its far side they are (a stretch's other end; a gate's its
 * line, `to`): held till they're `m.clear` past that.
 */
export function gateGo(t: GateTurn, id: string, to: number, side: number, now: number, dt: number, m: TurnMeasures = GATE_TURN, past = to): boolean {
  // (those not heard of for a while: gone off some other way, or out of sight)
  for (const [k, b] of t.by) if (k !== id && now - b.heard > m.stale) t.by.delete(k)
  for (const [k, w] of t.waits) if (k !== id && now - w.heard > m.stale) t.waits.delete(k)
  if (!t.by.size) t.dir = 0
  const at = to <= m.wait && past >= -m.clear
  const mine = t.by.get(id)
  if (mine) {
    // (through it and clear, or turned back from it: let go)
    if (!at) {
      t.by.delete(id)
      if (!t.by.size) t.dir = 0
    } else { mine.to = to; mine.heard = now; mine.stood = false }
    return true
  }
  if (!at) { t.waits.delete(id); return true }
  let w = t.waits.get(id)
  // (free, and no one's waited for it longer: theirs; or on behind those going their way)
  if (t.by.size ? t.dir === side && sameWayOn(t, to, side, m) : !waitedLonger(t, id, w ? w.s : -1)) {
    t.by.set(id, { to, heard: now })
    t.dir = side
    t.waits.delete(id)
    return true
  }
  if (!w) { w = { side, s: 0, heard: now }; t.waits.set(id, w) }
  w.side = side
  w.s += dt
  w.heard = now
  return w.s >= mostOf(t, m)
}

/** (item 2029) how long one waits at the most for somebody stood in it (gateStood): there's no walking round him, and he's off again as soon as whoever he's letting by is */
const STOOD_MOST = 12
const mostOf = (t: GateTurn, m: TurnMeasures) => { for (const b of t.by.values()) if (b.stood) return STOOD_MOST; return m.most }
/**
 * (Item 2029) `id` in the gate's mouth on the floor's side, `to` short of its line, his arms full, letting somebody by (guestbar/porter: by the counter's end, the one spot there out of the aisle's
 * way): it's his for as long as he's there, whoever was waiting for it. Not known to it, he was walked through by a server on her way out, 0.13 m between their middles
 */
export function gateStood(t: GateTurn, id: string, to: number, now: number) {
  t.waits.delete(id)
  const b = t.by.get(id)
  if (b) { b.to = to; b.heard = now; b.stood = true; return }
  if (!t.by.size) t.dir = -1
  t.by.set(id, { to, heard: now, stood: true })
}

/** whether one coming to the gate the way those in it are going may go on behind them: each of them a body's length ahead at least, and no
 * one waiting to come the other way */
function sameWayOn(t: GateTurn, to: number, side: number, m: TurnMeasures) {
  for (const b of t.by.values()) if (b.stood || b.to > to - m.gap) return false
  for (const w of t.waits.values()) if (w.side !== side && w.s < m.most) return false
  return true
}

/** whether someone other than `id` (who's waited `s`; less than nothing: not at all) has waited for the gate longer: theirs first, as it's let go */
function waitedLonger(t: GateTurn, id: string, s: number) {
  for (const [k, w] of t.waits) if (k !== id && w.s > s) return true
  return false
}

/** `id` off every gate but `keep` (their way through it walked, or none through one any more): let go of, waited for no longer */
export function gatesLeft(turns: readonly GateTurn[], id: string, keep = -1) {
  for (let g = 0; g < turns.length; g++) {
    if (g === keep) continue
    const t = turns[g]
    if (t.by.delete(id) && !t.by.size) t.dir = 0
    t.waits.delete(id)
  }
}

/** whether `id` is waiting for the gate just now (held back, not yet let on) */
export const waitingAt = (t: GateTurn, id: string, m: TurnMeasures = GATE_TURN) => {
  const w = t.waits.get(id)
  return !!w && w.s < mostOf(t, m) && !t.by.has(id)
}

/** where a way crosses a gate's line ahead of one on it (crossingAhead's): the gate's index, how far short of it they are (metres; less than
 * nothing: past it), the side they come from (+1 the kitchen's) */
export type Crossing = { gate: number; to: number; side: number }

/**
 * The first gate's line a way crosses within its doorway (`lines`, the way's measure) that one `d` along it (the way's own measure) is short
 * of, or past by no more than GATE_TURN.clear: written into `out`, true; false for none. `way` its points (x, z; y counted in its length
 * as alongPath does); `at` how far along it each point is in its own measure (null: measured from the points themselves); `perM` metres to
 * that measure's unit; `back`: walked from its end, `d` from there (the servers' way back to their place is their way out to the seat,
 * walked backwards). Nothing made: called for every walker every frame.
 */
export function crossingAhead(way: ArrayLike<{ x: number; y?: number; z: number }>, at: ArrayLike<number> | null, lines: readonly GateLine[], d: number, perM: number,
  out: Crossing, back = false): boolean {
  const n = way.length, end = back && at ? at[n - 1] : 0
  let run = 0
  for (let i = 1; i < n; i++) {
    // (each stretch from `a` to `b` as it's walked: from the end, the points taken the other way round, how far along each counted from there)
    const ia = back ? n - i : i - 1, ib = back ? n - 1 - i : i
    const a = way[ia], b = way[ib]
    const len = at ? Math.abs(at[ib] - at[ia]) : Math.hypot(b.x - a.x, (b.y ?? 0) - (a.y ?? 0), b.z - a.z)
    const from = at ? (back ? end - at[ia] : at[ia]) : run
    run = from + len
    // (a stretch wholly behind them, past any line on it by more than its clearing)
    if ((run - d) * perM < -GATE_TURN.clear) continue
    for (let g = 0; g < lines.length; g++) {
      const L = lines[g]
      const s0 = (a.x - L.x) * L.lx + (a.z - L.z) * L.lz, s1 = (b.x - L.x) * L.lx + (b.z - L.z) * L.lz
      if (s0 === 0 || s0 * s1 > 0 || s0 === s1) continue
      const f = s0 / (s0 - s1)
      const cx = a.x + (b.x - a.x) * f, cz = a.z + (b.z - a.z) * f
      if (Math.abs((cx - L.x) * L.ax + (cz - L.z) * L.az) > L.half) continue
      const to = (from + len * f - d) * perM
      if (to < -GATE_TURN.clear) continue
      out.gate = g
      out.to = to
      out.side = s0 > 0 ? 1 : -1
      return true
    }
  }
  return false
}

const CROSS: Crossing = { gate: -1, to: 0, side: 0 }
/**
 * Whether one of the staff (`id`) on a way goes on this frame for the gates (`turns`, each with its line in `lines`, the way's measure): `way`,
 * `at`, `d`, `perM` and `back` as crossingAhead has them, `now` and `dt` as gateGo. Through no gate ahead (or past it and clear), yes, and
 * any they held or waited for let go of.
 */
export function gatesGo(turns: readonly GateTurn[], id: string, way: ArrayLike<{ x: number; y?: number; z: number }>, at: ArrayLike<number> | null,
  lines: readonly GateLine[], d: number, perM: number, now: number, dt: number, back = false): boolean {
  if (!GATE_SWITCH.on || !crossingAhead(way, at, lines, d, perM, CROSS, back) || !turns[CROSS.gate]) { gatesLeft(turns, id); return true }
  gatesLeft(turns, id, CROSS.gate)
  return gateGo(turns[CROSS.gate], id, CROSS.to, CROSS.side, now, dt)
}
