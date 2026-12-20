/**
 * (item 1528) The first counter's aisle where what stands against its wall leaves room for one body only: by the waiting benches the stools'
 * backs are 0.52 from them, by the cats' stand 0.42 (guestbar/aisle's WALL_PIECES), and a body's middle is kept its half (0.19) and 2 cm off
 * either (GuestBar3D's aisleRoom): 0.10 left to step aside in. Two of the staff meeting there head on (a server on their way back, the second
 * cook out helping on his way out) each stepped aside as far as that and went by each other 0.096 to 0.102 between their middles, a body
 * 0.36 across (tests/e2e/_meet1510.mjs, three times in 150 s of a busy evening).
 *
 * As in a real shop, and as at the bar's gates (gateTurn): whoever comes to it first takes it; one coming the other way waits a step short of
 * it, where there's room to stand aside, till they're out of it and by them; one going the same way goes on a body's length behind; one in
 * it already goes on (there's nowhere in it to wait); no one waits longer than NARROW.most.
 *
 * (item 1531) And one at a time with those stood at the bar at a place along one: the staff are drawn 0.48 to 0.54 across the head and 0.50
 * to 0.57 front to back (tests/e2e/_canvas1533.mjs, the most of ten looks over a busy evening), wider than the aisle's 0.52 turned sideways
 * too, and one stood at a place there is out over the stools' backs into it (barWipe's BEHIND: to 0.95 from the bar's middle line, the backs at
 * 0.79). Only those walking through held a stretch (1528): one stood clearing a place along it let anyone on past them, and stepping out of it
 * then, they stepped into the one coming along the aisle (tests/e2e/_narrow1528.mjs: 0.049 across, 0.085 and 0.133 head on). Now one stood
 * at a place along it (narrowStand) holds it for anyone whose way through it goes past them, or comes out of it by them: they wait short of it,
 * out in the wide part, till they've gone; one stepping out of a place into it waits at the bar for any walking in it whose way's still to go
 * by their place, behind them or at them; and one goes on behind another the same way by how far along the stretch each is (not along their own
 * ways: one stepping out of a place is a step short of it on theirs, and was let out in front of one already a metre into it on his).
 *
 * Pure: the stretches, from what stands against the wall and the stools' line (narrowStretches); where a way goes into one ahead of one on it
 * and out again (stretchAhead); whose turn it is (narrowGo, with those stood at the bar along them: narrowStand). The bar's frame (its units),
 * seconds.
 */
import { keep } from '@/game/system/hotKeep'

export const NARROW = {
  /** how far apart (across, between their middles) two have to be able to get to go by each other: a body (the crowd's, two halves of 0.19;
   * GuestBar3D's HEAD_R was this till item 1531). The first counter's aisle is short of it all along its stools (one stretch from the first
   * stool to the last), and of a drawn head across (0.5) */
  pass: 0.36,
  /** how far short of a stretch (along their way) one coming to it while it's taken stands and waits: a body's width and a little, out where
   * the aisle's wide enough for the one coming out of it to go by them, the two stepping aside (headOnStep) */
  wait: 0.45,
  /** how far past its other end one going through it has to be to let it go: past where one waiting there stands (`wait`), and a body more */
  clear: 0.85,
  /** how far ahead (along the way, short of it) one going the same way has to be for the next to go on behind them: a body's length (the
   * servers keep 0.36 behind each other: followHold's FOLLOW_STOP) */
  gap: 0.4,
  /** two stretches nearer each other than this are one: between them no room to wait a step short of the next and let one by */
  join: 1,
  /** how long (the game's seconds) one waits at the most: then on anyway, without taking it (one stood in it for good holds no one up long).
   * (Item 1531) 8 (4 before), as long as one waits behind one at the bar (barWipe's BEHIND.most): with those stood at a place along it holding
   * it too, one waits for one clearing a place (barWipe's CLEAR_LEN, 6) and walking out of it */
  most: 8,
  /** how long (seconds of the clock `now` runs on) one not heard of holds it, or is counted waiting: gone off another way, or out of sight */
  stale: 0.5,
  /** how long (the game's seconds) one let on after waiting takes to get up to their pace again (gateTurn's) */
  ease: 0.2,
  /** (item 1531) how far past the stools' backs one stood at the bar may be and still be at a place along a stretch (a server stands 0.11 past
   * them, between the stools: GuestBar3D's squareAt) */
  reach: 0.4,
  /** (item 1531) how far past where one's way comes out of a stretch (along it) one stood at a place still holds it for them: at the place
   * they're going to themselves (the next is a metre off) */
  by: 0.3,
} as const

/** how a set of stretches is taken in turn: how long one waits at the most, how far behind one going the same way the next goes on, how far
 * short of it one waits, how far past its other end one has to be to let it go (NARROW's own, for the staff's narrow stretches) */
export type NarrowRule = { most: number; gap: number; wait: number; clear: number
  /** (item 1721's tail) one whose way comes out of it across its side (onto a stool) lets it go this far past there (else `clear`, as at its
   * ends): out of the way of those walking it, stepping in to their seat */
  side?: number
  /** (item 1721's tail) how much to spare (along it) between one's way still to go in it and that of one coming the other way (else `gap`) */
  meet?: number
  /** (item 1721's tail) in it, one going the same way less than `gap` ahead of them holds them (they follow on behind; `most` at the most) */
  follow?: boolean
  /** not taken in turn at all (for measuring the one against the other: the page's `?aisle=0`, dev only) */
  off?: boolean }
/**
 * (item 1721's tail, Origin 12-20: the owner walking the first counter's aisle met customers in it head on and they went through each other,
 * 62 cm at the most; it's 0.8 m from the stools' backs to the wall, and two bodies' outlines touch 0.85 to 0.9 m apart between their middles,
 * so no two go by each other in it) the whole aisle along the stools taken one way at a time, by everyone walking it (the customers, the
 * owner, the servers): as in a real shop, one waits at its end while one comes through it the other way. Those going the same way a metre
 * behind each other (gap), in it too (follow); waited for 0.6 short of it (wait), let go of 0.9 past it (clear), or 0.15 past the stools'
 * backs stepping in to a stool (side); one's way still to go in it and one's coming the other way 0.4 apart at least (meet); no one waits
 * longer than 4 s (most), and no two wait for each other (whoever's waited longer goes first; one carrying a dish or plates, come up to it
 * within AISLE_PRI of the other, first). Measured (_pass1696 ×2 rush, 2 pairs): the owner walking in customers 2.2 s (76 cm at the most) to
 * 1.5 s (61 cm); flowhealth ×2: customers waiting for their food 2.28 to 2.82 at a look, dishes waiting to be taken out 0.62 to 0.95
 */
export const AISLE: NarrowRule = { most: 4, gap: 1, wait: 0.6, clear: 0.9, side: 0.15, meet: 0.4, follow: true }
/** (item 1721's tail) how much later than another at the aisle's other end one carrying may come and still go first (seconds) */
export const AISLE_PRI = 2
/** (item 1721's tail) how far short of it (beyond `wait`) one carrying is counted coming to it: those coming to its other end meanwhile wait for them */
export const AISLE_PRI_REACH = 2
/** (item 1721's tail) the aisle's one stretch's turn (AISLE's) */
export const AISLE_TURNS: NarrowTurn[] = keep(import.meta.hot, 'aisleTurns1721', [] as NarrowTurn[])
/** (item 1721's tail) the first counter's aisle along its stools as one stretch (the counter's frame): their line, from the wall to their backs */
export const aisleStretch = (stools: StoolLine): Stretch[] => [{ a0: stools.a0, a1: stools.a1, l0: -1e3, l1: stools.back }]

/** taking the aisle's narrow stretches in turn at all (off: everyone on as before; for measuring the one against the other). Dev `__narrowTurn` */
export const NARROW_SWITCH = { on: true }
/** one of the narrow stretches' turns: those going through it (on their way to it and within `wait` of it, in it, or out of it by less than
 * `clear`): how far along it each is (the counter's frame), which way they go along it (+1 toward its `a1`), where along it their way comes
 * out of it, when last heard of; those waiting short of it: which way, how long (the game's seconds), since when (the clock `now` runs on),
 * when last heard of; (item 1531) those stood at the bar at a place along it: how far along it, whether at their work there (narrowStand's;
 * else waiting there to step out of it: narrowGo's), when last heard of */
export type NarrowTurn = {
  /** (item 1721's tail) `f`: how long (the game's seconds) they've been held behind one ahead of them in it (NarrowRule's `follow`) */
  by: Map<string, { a: number; side: number; out: number; heard: number; f?: number }>
  /** (item 1721's tail) pri: carrying, first on a tie (AISLE_PRI) */
  waits: Map<string, { side: number; s: number; since: number; heard: number; pri?: boolean }>
  stood: Map<string, { a: number; work: boolean; heard: number }>
}
export const narrowTurn = (): NarrowTurn => ({ by: new Map(), waits: new Map(), stood: new Map() })
/** the aisle's narrow stretches' turns, one for each, as their ways through them are being walked (kept through a hot update: one in one as
 * the code changed keeps it; item 1531's kept anew, its turns' shape changed) */
export const NARROW_TURNS: NarrowTurn[] = keep(import.meta.hot, 'narrowTurns1531', [] as NarrowTurn[])

/** a body's middle kept this much more than its half off the stools' backs (GuestBar3D's aisleRoom: 2 cm) */
const NEAR = 0.02

/** one of what stands against the aisle's wall, the counter's frame: along it from `a0` to `a1`, its front `front` across from the wall, and
 * how far across from the wall the middle of one walking by it is kept (`clear`: aisle's wallClear, a body's half and 2 cm past its front,
 * or past what reaches out further) */
export type WallBox = { a0: number; a1: number; front: number; clear: number }
/** the stools' backs as they stand sat at (GuestBar3D's stoolLine): how far across from the wall (`back`), and the stretch they're along */
export type StoolLine = { back: number; a0: number; a1: number }
/** one of the aisle's narrow stretches, the counter's frame: along it from `a0` to `a1`, across it from `l0` (the wall's side) to `l1` */
export type Stretch = { a0: number; a1: number; l0: number; l1: number }

/**
 * The stretches of the aisle (the counter's frame) where two can't go by each other: by what stands against the wall (`boxes`), across from
 * the stools (`stools`), a body's middle kept `half` and 2 cm off the stools' backs and `clear` off the piece, less than NARROW.pass left
 * between the two. Along it a body's half (`half`) past the piece's ends (as aisleRoom has it: past there they're clear of it), and no
 * further than the stools go (past them there's no end to the room). Those nearer each other than NARROW.join made one.
 */
export function narrowStretches(boxes: readonly WallBox[], stools: StoolLine, half: number): Stretch[] {
  const out: Stretch[] = []
  for (const b of boxes) {
    if (stools.back - half - NEAR - b.clear >= NARROW.pass) continue
    const a0 = Math.max(b.a0 - half, stools.a0), a1 = Math.min(b.a1 + half, stools.a1)
    if (a1 > a0) out.push({ a0, a1, l0: b.front, l1: stools.back })
  }
  out.sort((p, q) => p.a0 - q.a0)
  const one: Stretch[] = []
  for (const s of out) {
    const last = one.at(-1)
    if (last && s.a0 <= last.a1 + NARROW.join) { last.a1 = Math.max(last.a1, s.a1); last.l0 = Math.min(last.l0, s.l0); last.l1 = Math.max(last.l1, s.l1) }
    else one.push({ ...s })
  }
  return one
}

/** the counter's frame in the way's measure: its origin on the floor (x, z), along it (ax, az) and across it from its wall (lx, lz), each a
 * unit long */
export type AisleFrame = { x: number; z: number; ax: number; az: number; lx: number; lz: number }
/** where a way goes through a narrow stretch ahead of one on it (stretchAhead's): the stretch's index; how far short of going into it they
 * are (less than nothing: in it or past it) and of coming out of it (less than nothing: out of it); the way they go along it (+1 from its
 * `a0` toward its `a1`); (item 1531) how far along it (the counter's frame) the way goes into it and comes out of it, and where one `d`
 * along the way is just now (NaN for past its end) */
export type InStretch = { at: number; to: number; past: number; side: number; inA: number; outA: number; hereA: number }

const CLIP = { t0: 0, t1: 1 }
/** the part of a leg from (pa, pl) to (qa, ql) (the counter's frame) in stretch `s`, as parts of the leg (CLIP's t0 to t1): false for none */
function clip(s: Stretch, pa: number, pl: number, qa: number, ql: number) {
  let t0 = 0, t1 = 1
  const da = qa - pa, dl = ql - pl
  // (Liang and Barsky's: each of the four sides cuts the leg's span down)
  const side = (p: number, q: number) => {
    if (Math.abs(p) < 1e-12) return q >= 0
    const r = q / p
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r }
    else { if (r < t0) return false; if (r < t1) t1 = r }
    return true
  }
  if (!side(-da, pa - s.a0) || !side(da, s.a1 - pa) || !side(-dl, pl - s.l0) || !side(dl, s.l1 - pl) || t1 - t0 < 1e-9) return false
  CLIP.t0 = t0; CLIP.t1 = t1
  return true
}

/**
 * The first narrow stretch a way goes through that one `d` along it hasn't come out of by more than NARROW.clear: written into `out`, true;
 * false for none. `way` its points (x, z; y counted in its length as alongPath does), in the measure of the frame `f` and the stretches;
 * `back`: walked from its end, `d` from there (the servers' way back is their way out, walked backwards). Run on through one over several of
 * its legs, the whole of it. Nothing made: called for every walker every frame.
 */
export function stretchAhead(way: ArrayLike<{ x: number; y?: number; z: number }>, f: AisleFrame, stretches: readonly Stretch[], d: number,
  out: InStretch, back = false, clear: number = NARROW.clear): boolean {
  const n = way.length
  let run = 0, k = -1, e0 = 0, e1 = 0, s0 = 0, s1 = 0, dir0 = 0, here = NaN
  // (the one being followed, as far as it's been: if it's not wholly behind them, theirs)
  const ahead = () => {
    if (e1 - d < -clear) return false
    out.at = k; out.to = e0 - d; out.past = e1 - d
    out.side = Math.abs(s1 - s0) > 0.05 ? Math.sign(s1 - s0) : dir0 || 1
    out.inA = s0; out.outA = s1; out.hereA = here
    return true
  }
  for (let i = 1; i < n; i++) {
    const a = way[back ? n - i : i - 1], b = way[back ? n - 1 - i : i]
    const len = Math.hypot(b.x - a.x, (b.y ?? 0) - (a.y ?? 0), b.z - a.z), from = run
    run += len
    if (len < 1e-9) continue
    const pa = (a.x - f.x) * f.ax + (a.z - f.z) * f.az, pl = (a.x - f.x) * f.lx + (a.z - f.z) * f.lz
    const qa = (b.x - f.x) * f.ax + (b.z - f.z) * f.az, ql = (b.x - f.x) * f.lx + (b.z - f.z) * f.lz
    // (where along it they are, on this leg)
    if (d >= from && d <= run) here = pa + (qa - pa) * ((d - from) / len)
    let t = 0
    // (on through the one being followed: this leg's in it from its start)
    if (k >= 0) {
      if (clip(stretches[k], pa, pl, qa, ql) && CLIP.t0 < 1e-6 && Math.abs(e1 - from) < 1e-6) {
        e1 = from + len * CLIP.t1; s1 = pa + (qa - pa) * CLIP.t1
        if (CLIP.t1 > 1 - 1e-6) continue
        t = CLIP.t1
      }
      if (ahead()) return true
      k = -1
    }
    // (each one this leg goes into, from where it's got to on it, the nearest first)
    for (;;) {
      let best = -1, b0 = 2, b1 = 0
      for (let j = 0; j < stretches.length; j++) if (clip(stretches[j], pa, pl, qa, ql) && CLIP.t0 >= t - 1e-9 && CLIP.t1 > t + 1e-9 && CLIP.t0 < b0) { best = j; b0 = CLIP.t0; b1 = CLIP.t1 }
      if (best < 0) break
      k = best; e0 = from + len * b0; e1 = from + len * b1; s0 = pa + (qa - pa) * b0; s1 = pa + (qa - pa) * b1; dir0 = Math.sign(qa - pa)
      if (b1 > 1 - 1e-6) break
      if (ahead()) return true
      k = -1; t = b1
    }
  }
  return k >= 0 && ahead()
}

const IN: InStretch = { at: -1, to: 0, past: 0, side: 0, inA: 0, outA: 0, hereA: 0 }
/** (item 1531) how near one of a stretch's ends (along it) a way's going into it or out of it is at that end (else across its side: at a place
 * along it at the bar) */
const END = 0.05
const atEnd = (s: Stretch, a: number) => a <= s.a0 + END || a >= s.a1 - END

/** `id` off every stretch's turn but `keep`'s: not going through it, waiting for it, nor stood by it */
function narrowLeft(turns: readonly NarrowTurn[], id: string, keep = -1) {
  for (let k = 0; k < turns.length; k++) {
    if (k === keep) continue
    const t = turns[k]
    t.by.delete(id); t.waits.delete(id); t.stood.delete(id)
  }
}
/** those of a stretch's turn not heard of for a while (gone off some other way, or out of sight), but `id` */
function forget(t: NarrowTurn, id: string, now: number) {
  for (const [k, b] of t.by) if (k !== id && now - b.heard > NARROW.stale) t.by.delete(k)
  for (const [k, w] of t.waits) if (k !== id && now - w.heard > NARROW.stale) t.waits.delete(k)
  for (const [k, s] of t.stood) if (k !== id && now - s.heard > NARROW.stale) t.stood.delete(k)
}

/** (item 1531) how far along stretch `s` (the counter's frame) one is whose way goes into it and out as `n` has it: short of it, at their place
 * along it (`fromPlace`) or as far back from its end as their way has them; in it, where their way has them; out of it, past where they came
 * out at its end (at a place along it, there) */
function alongNow(s: Stretch, n: InStretch, fromPlace: boolean) {
  if (n.to > 0) return fromPlace ? n.inA : n.inA - n.side * n.to
  if (n.past < 0) return atEnd(s, n.outA) ? n.outA - n.side * n.past : n.outA
  return Number.isFinite(n.hereA) ? n.hereA : n.inA + (n.outA - n.inA) * (-n.to / Math.max(1e-9, n.past - n.to))
}

/** (item 1531) whether `k` (their wait `w`) has been waiting for the stretch since before `id` (waiting since `since`; on a tie, the one first
 * by name), and is waiting still (not gone on after NARROW.most) */
const before = (w: { s: number; since: number }, k: string, id: string, since: number, rule: NarrowRule = NARROW) =>
  w.s < rule.most && (w.since < since || (w.since === since && k < id))

/**
 * (item 1531) Whether one `a` along a stretch, going `side` along it and out of it at `out`, has to wait for those in its turn `t` (but `id`,
 * waiting since `since`): one going the other way whose way in it still to go (from where they are to where they come out) and theirs meet, a
 * body's length to spare (NARROW.gap); one going their way less than that ahead of them; one stood at a place along it on their way through
 * it, or by where they come out of it (NARROW.by). Stepping out of a place along it themselves (`fromPlace`): one going their way behind them
 * too, their way still to come past where they are (let them by first); and of those stood at a place along their way, only one at their work
 * there, or one waiting to step out of theirs since before them (two each with the other on their way out, the first first). Coming into it at
 * an end, one going their way behind them doesn't hold them up (they go on ahead; followHold keeps the one behind back)
 */
function held(t: NarrowTurn, id: string, a: number, side: number, out: number, fromPlace: boolean, since: number, rule: NarrowRule = NARROW) {
  const me = a * side, end = out * side
  for (const [k, b] of t.by) {
    if (k === id) continue
    const them = b.a * side
    if (b.side !== side) {
      // (coming at them from `them` back to where they come out; out of it already, just where they are)
      const meet = rule.meet ?? rule.gap
      if (me < them + meet && Math.min(them, b.out * side) < end + meet) return true
    } else if (them >= me ? them - me < rule.gap : fromPlace && b.out * side > me - rule.gap) return true
  }
  for (const [k, s] of t.stood) {
    if (k === id || s.a * side <= me || s.a * side >= end + NARROW.by) continue
    if (!fromPlace || s.work) return true
    const w = t.waits.get(k)
    if (w && before(w, k, id, since, rule)) return true
  }
  return false
}

/** whether someone other than `id` (waiting since `since`) has waited for the stretch since before them to come into it at its other end,
 * `side` theirs: theirs first as it's let go (not those waiting at a place along it, who wait for those walking in it) */
function waitedLonger(t: NarrowTurn, id: string, since: number, side: number, rule: NarrowRule = NARROW, pri = false) {
  for (const [k, w] of t.waits) {
    if (k === id || w.side === side || t.stood.has(k)) continue
    // (item 1721's tail: one carrying first, come up to it within AISLE_PRI of the other)
    const by = !!w.pri === pri ? 0 : w.pri ? AISLE_PRI : -AISLE_PRI
    if (w.s < rule.most && (w.since < since + by || (w.since === since + by && k < id))) return true
  }
  return false
}

/**
 * Whether one of the staff (`id`) on a way goes on this frame for the aisle's narrow stretches (`turns`, one for each of `stretches`, added
 * as there are more): `way`, `f`, `d` and `back` as stretchAhead has them; `now` a clock that goes on (seconds), `dt` the game's seconds since
 * they last asked. Through none ahead (or out of it and clear), yes, and any they held or waited for let go of. In one already, on (there's
 * nowhere in it to wait), counted in it. Within NARROW.wait of it, or (item 1531) stepping out of a place along it at the bar: theirs as no one
 * in it or stood at the bar along it holds them up (held), and (coming into it at an end) no one's waited longer at its other end; else they
 * wait, those at a place still stood there (narrowStand's, no longer at their work), NARROW.most at the most.
 */
export function narrowGo(turns: NarrowTurn[], id: string, way: ArrayLike<{ x: number; y?: number; z: number }>, f: AisleFrame, stretches: readonly Stretch[],
  d: number, now: number, dt: number, back = false, rule: NarrowRule = NARROW, pri = false): boolean {
  if (!NARROW_SWITCH.on || rule.off || !stretchAhead(way, f, stretches, d, IN, back, rule.clear)) { narrowLeft(turns, id); return true }
  while (turns.length < stretches.length) turns.push(narrowTurn())
  narrowLeft(turns, id, IN.at)
  const t = turns[IN.at], s = stretches[IN.at]
  forget(t, id, now)
  // (their way into it across its side, from a place along it at the bar: stepping out of it; else at one of its ends)
  const fromPlace = !atEnd(s, IN.inA), a = alongNow(s, IN, fromPlace), mine = t.by.get(id)
  if (mine) {
    // (through it and clear, or their way's turned off from it: let go)
    if (IN.past < -(rule.side !== undefined && !atEnd(s, IN.outA) ? rule.side : rule.clear) || IN.to > rule.wait) { t.by.delete(id); return true }
    mine.a = a; mine.side = IN.side; mine.out = IN.outA; mine.heard = now
    // (item 1721's tail: following on behind one going their way less than `gap` ahead of them in it)
    if (rule.follow) {
      let close = false
      for (const [k, b] of t.by) if (k !== id && b.side === IN.side && (b.a - a) * IN.side > 0 && (b.a - a) * IN.side < rule.gap) { close = true; break }
      mine.f = close ? (mine.f ?? 0) + dt : 0
      if (close && mine.f < rule.most) return false
    }
    return true
  }
  // (short of it by more than a step: on, nothing held yet)
  // (item 1721's tail: one carrying, a little further off still, counted as coming to it: first, as though there already)
  if (pri && IN.to > rule.wait && IN.to <= rule.wait + AISLE_PRI_REACH) {
    const w = t.waits.get(id)
    if (w) { w.side = IN.side; w.heard = now; w.pri = true } else t.waits.set(id, { side: IN.side, s: 0, since: now, heard: now, pri: true })
    return true
  }
  if (IN.to > rule.wait) { t.waits.delete(id); return true }
  const w0 = t.waits.get(id), since = w0 ? w0.since : now
  // (in it already, or theirs: no one in it or stood along it holding them up, nor (coming in at an end) anyone who's waited longer at its other end)
  if (IN.to <= 0 || (!held(t, id, a, IN.side, IN.outA, fromPlace, since, rule) && (fromPlace || !waitedLonger(t, id, since, IN.side, rule, pri)))) {
    t.waits.delete(id); t.stood.delete(id)
    t.by.set(id, { a, side: IN.side, out: IN.outA, heard: now })
    return true
  }
  // (waiting: a step short of it, or at their place along it, still stood there for those coming)
  if (fromPlace) {
    const st = t.stood.get(id)
    if (st) { st.a = a; st.work = false; st.heard = now } else t.stood.set(id, { a, work: false, heard: now })
  }
  let w = w0
  if (!w) { w = { side: IN.side, s: 0, since: now, heard: now }; t.waits.set(id, w) }
  w.side = IN.side; w.s += dt; w.heard = now; w.pri = pri
  return w.s >= rule.most
}

/**
 * (item 1531) One of the staff (`id`) stood at their work at the bar at `p` (the way's measure, in the frame `f`): at a place along one of the
 * aisle's narrow `stretches` (along it, and no further past the stools' backs than NARROW.reach), holding it while they stand there (heard of
 * each frame) for those whose ways through it go past them (narrowGo's held); stepping out of it after, they wait there for those walking in
 * it. True if by one; else anything they held let go of.
 */
export function narrowStand(turns: NarrowTurn[], id: string, p: { x: number; z: number }, f: AisleFrame, stretches: readonly Stretch[], now: number): boolean {
  const a = (p.x - f.x) * f.ax + (p.z - f.z) * f.az, l = (p.x - f.x) * f.lx + (p.z - f.z) * f.lz
  let at = -1
  if (NARROW_SWITCH.on) for (let k = 0; k < stretches.length; k++) {
    const s = stretches[k]
    if (a >= s.a0 && a <= s.a1 && l >= s.l0 && l <= s.l1 + NARROW.reach) { at = k; break }
  }
  narrowLeft(turns, id, at)
  if (at < 0) return false
  while (turns.length < stretches.length) turns.push(narrowTurn())
  const t = turns[at]
  forget(t, id, now)
  t.by.delete(id); t.waits.delete(id)
  const st = t.stood.get(id)
  if (st) { st.a = a; st.work = true; st.heard = now } else t.stood.set(id, { a, work: true, heard: now })
  return true
}

/** whether `id` is waiting for one of the stretches just now (held back, not yet let on) */
export function narrowWaiting(turns: readonly NarrowTurn[], id: string, rule: NarrowRule = NARROW) {
  for (const t of turns) { const w = t.waits.get(id); if (w && w.s < rule.most && !t.by.has(id)) return true }
  return false
}
