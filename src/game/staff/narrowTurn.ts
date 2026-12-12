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
 * Pure: the stretches, from what stands against the wall and the stools' line (narrowStretches); where a way goes into one ahead of one on it
 * and out again (stretchAhead); whose turn it is (narrowGo: gateTurn's gateGo with these measures). The bar's frame (its units), seconds.
 */
import { gateGo, gatesLeft, gateTurn, type GateTurn } from '@/game/staff/gateTurn'
import { keep } from '@/game/system/hotKeep'

export const NARROW = {
  /** how far apart (across, between their middles) two have to be able to get to go by each other: a body (GuestBar3D's HEAD_R, headOn's r) */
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
  /** how long (the game's seconds) one waits at the most: then on anyway, without taking it (one stood in it for good holds no one up long) */
  most: 4,
  /** how long (seconds of the clock `now` runs on) one not heard of holds it, or is counted waiting: gone off another way, or out of sight */
  stale: 0.5,
  /** how long (the game's seconds) one let on after waiting takes to get up to their pace again (gateTurn's) */
  ease: 0.2,
} as const

/** taking the aisle's narrow stretches in turn at all (off: everyone on as before; for measuring the one against the other). Dev `__narrowTurn` */
export const NARROW_SWITCH = { on: true }
/** the aisle's narrow stretches' turns, one for each, as their ways through them are being walked (kept through a hot update: one in one as
 * the code changed keeps it) */
export const NARROW_TURNS: GateTurn[] = keep(import.meta.hot, 'narrowTurns', [] as GateTurn[])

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
 * `a0` toward its `a1`) */
export type InStretch = { at: number; to: number; past: number; side: number }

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
  out: InStretch, back = false): boolean {
  const n = way.length
  let run = 0, k = -1, e0 = 0, e1 = 0, s0 = 0, s1 = 0, dir0 = 0
  // (the one being followed, as far as it's been: if it's not wholly behind them, theirs)
  const ahead = () => {
    if (e1 - d < -NARROW.clear) return false
    out.at = k; out.to = e0 - d; out.past = e1 - d
    out.side = Math.abs(s1 - s0) > 0.05 ? Math.sign(s1 - s0) : dir0 || 1
    return true
  }
  for (let i = 1; i < n; i++) {
    const a = way[back ? n - i : i - 1], b = way[back ? n - 1 - i : i]
    const len = Math.hypot(b.x - a.x, (b.y ?? 0) - (a.y ?? 0), b.z - a.z), from = run
    run += len
    if (len < 1e-9) continue
    const pa = (a.x - f.x) * f.ax + (a.z - f.z) * f.az, pl = (a.x - f.x) * f.lx + (a.z - f.z) * f.lz
    const qa = (b.x - f.x) * f.ax + (b.z - f.z) * f.az, ql = (b.x - f.x) * f.lx + (b.z - f.z) * f.lz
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

const IN: InStretch = { at: -1, to: 0, past: 0, side: 0 }
/**
 * Whether one of the staff (`id`) on a way goes on this frame for the aisle's narrow stretches (`turns`, one for each of `stretches`, added
 * as there are more): `way`, `f`, `d` and `back` as stretchAhead has them; `now` a clock that goes on (seconds), `dt` the game's seconds since
 * they last asked. Through none ahead (or out of it and clear), yes, and any they held or waited for let go of. In one already, on: theirs
 * if it's free or going their way, and if not (met in it, in before either knew of the other) on all the same, as before.
 */
export function narrowGo(turns: GateTurn[], id: string, way: ArrayLike<{ x: number; y?: number; z: number }>, f: AisleFrame, stretches: readonly Stretch[],
  d: number, now: number, dt: number, back = false): boolean {
  if (!NARROW_SWITCH.on || !stretchAhead(way, f, stretches, d, IN, back)) { gatesLeft(turns, id); return true }
  while (turns.length < stretches.length) turns.push(gateTurn())
  gatesLeft(turns, id, IN.at)
  const t = turns[IN.at]
  if (IN.to <= 0 && IN.past >= -NARROW.clear && !t.by.has(id)) {
    t.waits.delete(id)
    for (const [k, b] of t.by) if (now - b.heard > NARROW.stale) t.by.delete(k)
    if (!t.by.size || t.dir === IN.side) { t.by.set(id, { to: IN.to, heard: now }); t.dir = IN.side }
    return true
  }
  return gateGo(t, id, IN.to, IN.side, now, dt, NARROW, IN.past)
}

/** whether `id` is waiting for one of the stretches just now (held back, not yet let on) */
export function narrowWaiting(turns: readonly GateTurn[], id: string) {
  for (const t of turns) { const w = t.waits.get(id); if (w && w.s < NARROW.most && !t.by.has(id)) return true }
  return false
}
