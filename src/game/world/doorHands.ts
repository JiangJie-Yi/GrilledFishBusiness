// A door's opened by somebody (item 2026, the owner's 「老闆下來前門就開了，很不合邏輯，請製作開門的動作」): whoever wants through it walks up to it, stops half a step before it, has the
// hand on its pull's side out to the pull, gives a little at the knees as their fingers hook in it, draws it open, the leaf wherever their hand has it, slow to begin with and quicker, lets it
// go to roll the last of its way and stop with a soft knock, goes through, turns back round to it and draws it shut the same way. The last one through shuts it: with someone close behind,
// or coming the other way, it's left open for them. Both hands full, it's shoved along with a shoulder. Never moved by nobody.
// The beat's told by the motion itself (the staff's table, game/staff/crewMotions: slideOpen, slideShut, shoveDoor; the customers', data/motions): when the hand's on it (`grip`), how far
// it's been drawn by then (`door`), its length. Changed in the developer mode's motion editor, the door opens as it has it. Pure: whoever goes through keeps a `Pass` of their own, stepped
// once a frame; where the pull is in the room, and the leaf drawn, are shops/grill/staff/doorRun's.
import { trackAt, type Motion } from '@/game/staff/acting'

/** the doors there are, each one's own few numbers: another door's another line here */
export type DoorId = 'stair' | 'wcM' | 'wcF' | 'front' | 'dormBath' | 'balcony'
/** In a door's own frame: `along` the wall from the middle of the way through it, `out` of the wall on the side its pull's on (its outside), up from its foot; the figures' measure (a grown-up
 * 1.07 tall), the frame's own scale too. */
export type DoorSpec = {
  zh: string; ja: string; en: string
  /** how wide the way through is, and its leaf; which way it runs open (1: on up along), and how far */
  way: number; leaf: number; opens: 1 | -1; run: number
  /** its pull: how high up it, how far in from the edge it shuts with (past its leaf's middle: it's by the edge it opens with), and how far out of the wall its face is; its other face (no pull on
   * it: the leaf's own edge is taken hold of) */
  pull: { up: number; in: number; out: number }; back: number
  /** where one stops before it (how far out of the wall, or in behind it), and to turn back round to it once through; how far to either side they've room there; how far to the side of it one stands
   * out before it for whoever's coming through */
  stop: { out: number; in: number }; past: { out: number; in: number }; room: { out: number; in: number }; aside: number
  /** how heavy it is to draw (1: a light one's) */
  weight: number
  /** (item 2045) open this far, whoever opened it goes on through (none: GO): a narrow way through, its leaf's edge by their ear at that */
  goes?: number
  /** who goes through it */
  by: readonly ('owner' | 'crew' | 'guest')[]
}
/** the figures' measure in the shop's own (its walls', its doors' models'): how big its staff are there (guestbar/fixedSizes' STAFF_SCALE; the owner's a hair over it, a customer's by who they are) */
export const SHOP_ME = 0.8227
/** one of the shop's: itself as it's made, in the shop's measure; the rest of it (where one stands) in the figures' */
const inShop = (d: DoorSpec): DoorSpec => ({ ...d, way: d.way / SHOP_ME, leaf: d.leaf / SHOP_ME, run: d.run / SHOP_ME, back: d.back / SHOP_ME,
  pull: { up: d.pull.up / SHOP_ME, in: d.pull.in / SHOP_ME, out: d.pull.out / SHOP_ME } })
export const DOORS: Record<DoorId, DoorSpec> = {
  // (the staff's, to the stair: item 2026's own picture. The floor behind it's 0.55 deep before the first tread)
  stair: inShop({ zh: '樓梯門', ja: '階段の戸', en: 'Stair door', way: 0.82, leaf: 0.9, opens: 1, run: 0.82, pull: { up: 0.61, in: 0.08, out: 0.093 }, back: 0.067,
    stop: { out: 0.48, in: 0.29 }, past: { out: 0.49, in: 0.29 }, room: { out: 0.29, in: 0.195 }, aside: 0.67, weight: 1.15, by: ['owner', 'crew'] }),
  wcM: inShop({ zh: '男廁的門', ja: '男子トイレの戸', en: "Men's toilet", way: 0.82, leaf: 0.86, opens: -1, run: 0.75, pull: { up: 0.61, in: 0.08, out: 0.093 }, back: 0.067,
    stop: { out: 0.48, in: 0.29 }, past: { out: 0.48, in: 0.29 }, room: { out: 0.27, in: 0.195 }, aside: 0.67, weight: 1, by: ['guest', 'crew', 'owner'] }),
  wcF: inShop({ zh: '女廁的門', ja: '女子トイレの戸', en: "Women's toilet", way: 0.82, leaf: 0.86, opens: 1, run: 0.75, pull: { up: 0.61, in: 0.08, out: 0.093 }, back: 0.067,
    stop: { out: 0.48, in: 0.29 }, past: { out: 0.48, in: 0.29 }, room: { out: 0.27, in: 0.195 }, aside: 0.67, weight: 1, by: ['guest', 'crew'] }),
  // (the shop's own, from the leaves' line (bar's DOOR_LANE) in the middle of the way through it: its moving leaf's the outer one, its pull by the fixed leaf (blender/genkandoor.py). Come to from
  // the step under the eave, and shut from it, before an umbrella's put up there)
  front: inShop({ zh: '玄關拉門', ja: '玄関の引き戸', en: 'Front door', way: 0.56, leaf: 0.56, opens: -1, run: 0.56, pull: { up: 0.62, in: 0.565, out: 0.021 }, back: 0.002,
    stop: { out: 0.395, in: 0.37 }, past: { out: 0.41, in: 0.37 }, room: { out: 0.27, in: 0.17 }, aside: 0.67, weight: 1, goes: 0.8, by: ['guest', 'crew', 'owner'] }),
  dormBath: { zh: '二樓浴室的門', ja: '二階の浴室の戸', en: 'Bathroom door', way: 0.72, leaf: 0.72, opens: 1, run: 0.7, pull: { up: 0.61, in: 0.08, out: 0.05 }, back: 0.05,
    stop: { out: 0.42, in: 0.36 }, past: { out: 0.42, in: 0.36 }, room: { out: 0.15, in: 0.12 }, aside: 0.55, weight: 0.9, by: ['owner', 'crew'] },
  // (item 2015's glass one: its outside's the landing here, its leaf the one on that side of the two, its iron by the post it shuts to; the stair's well close by on their right as they stop before it)
  balcony: { zh: '陽台的玻璃門', ja: 'ベランダのガラス戸', en: 'Balcony door', way: 0.732, leaf: 0.783, opens: -1, run: 0.732, pull: { up: 0.61, in: 0.052, out: 0.022 }, back: -0.016,
    stop: { out: 0.38, in: 0.385 }, past: { out: 0.4, in: 0.385 }, room: { out: 0.12, in: 0.18 }, aside: 0.55, weight: 0.95, by: ['crew', 'owner'] },
}
/** (a child, their figure so much of a grown-up's: its pull's over their head) */
const LITTLE = 0.85, HALF_WIDE = 0.2, SIZED = new Map<DoorId, { size: number; d: DoorSpec }>()
/** a door as one `size` of a grown-up has it: a child's up nearer to it than that, a palm to the leaf under its pull, their arm no longer than anyone's */
export function doorFor(door: DoorId, size = 1): DoorSpec {
  const d = DOORS[door]
  if (size >= LITTLE) return d
  const was = SIZED.get(door)
  if (was?.size === size) return was.d
  const near = (far: number) => d.pull.out + (far - d.pull.out) * size
  const mine: DoorSpec = { ...d, pull: { ...d.pull, up: d.pull.up * size }, stop: { out: near(d.stop.out), in: near(d.stop.in) }, past: { out: near(d.past.out), in: near(d.past.in) },
    // (and narrower: that much more room to the side of it)
    room: { out: d.room.out + (1 - size) * HALF_WIDE, in: d.room.in + (1 - size) * HALF_WIDE } }
  SIZED.set(door, { size, d: mine })
  return mine
}
/** where along the wall its pull is with it shut, and the edge it shuts with */
export const pullAlong = (d: DoorSpec) => -d.opens * (d.leaf / 2 - d.pull.in)
export const edgeAlong = (d: DoorSpec) => (-d.opens * d.leaf) / 2

// ---- the beat, as the motion has it

/** a hand's on it from this much of its `grip` on */
const GRIPS = 0.995
export type Grips = { on: number; off: number; v: number; from: number; far: number }
const GRIPPED = new WeakMap<Motion, Grips>()
/** when in the motion (0..1) the hand's on the door and when it's let go of, how fast it's going then (its way a second), and how much of its way it's been drawn by then */
export function gripsOf(m: Motion): Grips {
  const was = GRIPPED.get(m)
  if (was) return was
  const g = m.tracks.grip ?? [], d = m.tracks.door ?? [], N = 400
  let on = -1, off = 1
  for (let i = 0; i <= N; i++) {
    const held = trackAt(g, i / N) >= GRIPS
    if (on < 0) { if (held) on = i / N } else if (!held) { off = i / N; break }
  }
  // (never on it: it isn't opened by this at all)
  if (on < 0) on = off = 1
  const from = trackAt(d, on), far = Math.min(1, Math.max(0, trackAt(d, off) - from))
  // (as quick as it was at its quickest just before they let go: their fingers slip off it on the go)
  let v = 0
  for (let u = off, e = 0.01; u - e >= Math.max(on, off - 0.08); u -= e) v = Math.max(v, (trackAt(d, u) - trackAt(d, u - e)) / (e * m.s))
  const out = { on, off, from, far, v }
  GRIPPED.set(m, out)
  return out
}
/** the hand out to the door at `u` (0..1) of the motion: how far it's on it, and how much of its way it's drawn it by then: none of it before it's on it, whatever its keys say */
export function gripAt(m: Motion, u: number, out: { grip: number; drawn: number }) {
  const g = gripsOf(m)
  out.grip = u <= 0 || u >= 1 ? 0 : Math.min(1, Math.max(0, trackAt(m.tracks.grip ?? [], u)))
  out.drawn = u <= g.on ? 0 : Math.min(g.far, Math.max(0, trackAt(m.tracks.door ?? [], Math.min(u, g.off)) - g.from))
  return out
}

// ---- the leaf

/** a door's leaf: how far open (0..1), how fast it's going (its way a second), which way it's on its way by itself (null: stood where it is), and its knock at the end of it (s left of it) */
export type Leaf = { k: number; v: number; to: 0 | 1 | null; knock: number; end: 0 | 1 }
export const newLeaf = (k = 0): Leaf => ({ k, v: 0, to: null, knock: 0, end: 0 })
/** the slowest it rolls on let go of (its way a second), how much of its speed it still has as it comes to its end; its knock there: how long (s), how far back off it (of its way) */
const ROLLS = 0.55, ENDS = 0.3
export const KNOCK_S = 0.16, KNOCK = 0.014
/** in a hand (or against a shoulder): exactly where that has it */
export function leafHeld(l: Leaf, k: number, dt: number) {
  const at = Math.min(1, Math.max(0, k))
  l.v = dt > 1e-6 ? (at - l.k) / dt : l.v
  l.k = at; l.to = null; l.knock = 0
}
/** let go of on its way to `to`, at `v` (its way a second) at the least */
export function leafLet(l: Leaf, to: 0 | 1, v = 0) {
  l.to = to
  l.v = (to ? 1 : -1) * Math.max(ROLLS, Math.abs(v), l.to === to ? Math.abs(l.v) * (Math.sign(l.v) === (to ? 1 : -1) ? 1 : 0) : 0)
}
/** a frame of it by itself: rolling on, slower and slower, to its end, and its soft knock there. Whether it's come to its end this frame */
export function leafRolls(l: Leaf, dt: number): boolean {
  if (l.knock > 0) l.knock = Math.max(0, l.knock - dt)
  if (l.to === null) { l.v = 0; return false }
  const rest = Math.abs(l.to - l.k), way = l.to ? 1 : -1, v0 = Math.max(ROLLS * 0.5, Math.abs(l.v)), v1 = Math.max(ROLLS * 0.5, v0 * ENDS), all = (2 * rest) / (v0 + v1)
  if (rest < 1e-4 || dt >= all) {
    const came = rest >= 1e-4 || l.knock === 0
    l.k = l.to; l.end = l.to; l.to = null; l.v = 0
    if (came) l.knock = KNOCK_S
    return came
  }
  const slow = (v0 - v1) / all
  l.k += way * (v0 * dt - 0.5 * slow * dt * dt)
  l.v = way * (v0 - slow * dt)
  return false
}
/** how far open it's drawn: with its knock, a little back off its end and home */
export const leafShown = (l: Leaf) => (l.knock > 0 ? Math.min(1, Math.max(0, l.k + (l.end ? -1 : 1) * KNOCK * Math.sin(Math.PI * (l.knock / KNOCK_S)))) : l.k)
const ALONE = newLeaf()
/** how far open the leaf is `t` on in a motion done by itself (0..1, and on past its end), opening it from shut or shutting it from right open: where the hand has it, and let go of, rolled on home by then
 * (the motion editor's stage, stopped or drawn along at any moment of it) */
export function leafAlone(m: Motion, t: number, does: 'open' | 'shut'): number {
  const g = gripsOf(m), open = does === 'open', at = (k: number) => (open ? k : 1 - k)
  if (g.off <= g.on || t <= g.on) return at(0)
  if (t < g.off) return at(gripAt(m, t, HAND).drawn)
  ALONE.k = at(g.far); ALONE.knock = 0; ALONE.v = 0
  leafLet(ALONE, open ? 1 : 0, g.v)
  for (let s = Math.min(6, (t - g.off) * m.s); s > 1e-6; s -= 1 / 60) leafRolls(ALONE, Math.min(s, 1 / 60))
  return leafShown(ALONE)
}

// ---- one going through it

/** open this far, they go: by the time they're between its posts it's out of their way; and stood open for them (someone else opened it) */
export const GO = 0.72, OPEN = 0.8, WIDE = 0.985
/** with someone coming out, they're to the side of their way from this far off where they stop, not once they're face to face */
const PASSES = 1.3
/** as near as this to where they stand for it, their hand goes out to it: they're there by the time it's on it */
const BESIDE = 0.3
/** (s) turning back round to it, and away again; the longest they wait for someone else at it, before they've a go of it themselves; (item 2039) and the longest they stand in line for it with nobody
 * at it, whoever's before them not going, before they go on past them */
export const TURN_S = 0.6, AWAY_S = 0.4, WAIT_S = 4.5, STILL_S = 8
/** the hand goes out to it again before they're quite round (of the turn) */
const ROUND = 0.6
/** what's in their hands: nothing, something in the one, both full */
export type Hands = 'free' | 'one' | 'full'
export type PassStep = 'come' | 'wait' | 'open' | 'through' | 'turn' | 'shut' | 'away' | 'done'
export type Pass = {
  step: PassStep
  /** how long in the step; how long they've waited in all (s); stood aside in line for it, someone coming out past them; how long they've stood in that line with nobody at it (s) */
  t: number; waited: number; lined: boolean; still: number
  /** the motion under way (s into it, under 0: none), and which: opening or shutting it */
  beat: number; does: 'open' | 'shut'
  /** the leaf's in their hand; how far open it was as they took it */
  has: boolean; from: number
  /** how far they're turned back round to it (0..1) */
  turned: number
}
export const newPass = (): Pass => ({ step: 'come', t: 0, waited: 0, lined: false, still: 0, beat: -1, does: 'open', has: false, from: 0, turned: 0 })
/** what they see of it this frame */
export type PassSees = {
  /** how far on along their way it still is to where they stop before it, and to where they're through (the figures' measure); how far to the side of where they stand to open it they are (they've
   * stood aside for someone) */
  toStop: number; toPast: number; toSide: number
  /** the leaf, how far open; on its way shut by itself; stood open by the player's own hand (it's left as it is) */
  open: number; shutting: boolean; kept: boolean
  /** they need it right open: what's in their arms is all but as wide as the way through */
  wide: boolean
  /** open this far, they go (the door's own `goes`) */
  goesAt?: number
  /** (othersAt's) someone else's hand on it or on its way to it; someone else in the way through it, or let through first; someone right behind them, or coming to it from the other side; how many
   * there are before them in line for it; (item 2039) someone else is at it, opening it, on through it or shutting it */
  taken: boolean; busy: boolean; behind: boolean; ahead: number; goes: boolean
}
export const newSees = (): PassSees => ({ toStop: 0, toPast: 0, toSide: 0, open: 0, shutting: false, kept: false, wide: false, taken: false, busy: false, behind: false, ahead: 0, goes: false })

/** one at a door, as the others there see them: on their way in at it (from its outside), or coming out; walking up to it (not stood at something else of theirs near it) */
export type AtDoor = { inward: boolean; pass: Pass; toStop: number; toPast: number; walks?: boolean }
/** this near where they stop, one's coming to it: it's left open for them, and one coming out's let out first; how far one stands behind another in line for it; through it with less than this to go,
 * the next may follow (the figures' measure) */
const COMING = 0.85, LINE = 0.6, CLEAR = 0.36
/** and one walking out to it's let out first from this far off: there's no room behind it to meet in (their steps are heard, their shadow's on its paper) */
const HEARD = 1.6
/** gone on this far from where they're through past whoever stood aside for them, those come on; (s) or this long after, their way going no further on from it */
const GONE_ON = 0.45, GONE_S = 1.2
/** how it is with the others at it, for `me`, into `out`. One through it at a time; those coming out go first (behind it there's no room to stand aside, before it there is) */
export function othersAt(me: AtDoor, all: readonly AtDoor[], out: PassSees) {
  out.taken = out.busy = out.behind = out.goes = false; out.ahead = 0
  let after = false
  for (const o of all) {
    if (o === me) { after = true; continue }
    const s = o.pass.step, waits = s === 'come' || s === 'wait', near = waits && o.toStop < (o.walks && !o.inward ? HEARD : COMING)
    if (o.pass.has || s === 'open') out.taken = true
    if (o.pass.has || s === 'open' || s === 'through' || s === 'turn' || s === 'shut') out.goes = true
    if (o.inward === me.inward) {
      // (whoever's nearer it first; of two as near, whoever came to it first)
      if ((waits || s === 'open') && (o.toStop < me.toStop - 1e-6 || (o.toStop <= me.toStop + 1e-6 && !after))) out.ahead++
      else if (near) out.behind = true
      if (s === 'through' && o.toPast > CLEAR) out.busy = true
    } else {
      if (s === 'through' || (s === 'away' && o.toPast > -GONE_ON - Math.min(LINE, me.toStop)) || (me.inward && (near || s === 'open'))) out.busy = true
      if (near || s === 'open') out.behind = true
    }
  }
}

/** what they do */
export type PassDoes = {
  /** no further along their way than where they stop before it (`short` of that, in line for it), or than where they're through */
  hold: 'stop' | 'past' | null; short: number
  /** stood aside, out of the way of whoever's coming out */
  aside: boolean
  /** how far their hand's out to the door (1: on it), and how far open the leaf is by it (null: it isn't in it); let go of this frame, on its way to there, how fast (its way a second) */
  grip: number; at: number | null; lets: 0 | 1 | null; v: number
  /** the motion they're in, how far on (0..1; -1: none) */
  does: 'open' | 'shut'; u: number
  /** how far turned back round to it (0..1, eased) */
  turned: number
}
export const newDoes = (): PassDoes => ({ hold: null, short: 0, aside: false, grip: 0, at: null, lets: null, v: 0, does: 'open', u: -1, turned: 0 })
const soft = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
const AT = 0.012
const HAND = { grip: 0, drawn: 0 }

const to = (p: Pass, step: PassStep) => { p.step = step; p.t = 0 }
const begin = (p: Pass, does: 'open' | 'shut') => { to(p, does); p.beat = 0; p.does = does; p.has = false }
/** the motion's next `dt` s: their hand, and the leaf in it */
function beats(p: Pass, m: Motion, open: number, dt: number, out: PassDoes) {
  const g = gripsOf(m), was = p.beat / m.s
  p.beat += dt
  const u = Math.min(1, p.beat / m.s)
  gripAt(m, u, HAND)
  out.u = u; out.does = p.does; out.grip = HAND.grip
  if (u >= g.on && was < g.off && g.off > g.on) {
    // (their hand just on it: drawn from where it is)
    if (!p.has) { p.has = true; p.from = open }
    const share = u >= g.off ? g.far : HAND.drawn
    out.at = p.does === 'open' ? p.from + (1 - p.from) * share : p.from * (1 - share)
    if (u >= g.off) { out.lets = p.does === 'open' ? 1 : 0; out.v = g.v * (p.does === 'open' ? 1 - p.from : p.from); p.has = false }
  }
  if (p.beat >= m.s) p.beat = -1
}
/** (item 2045) it's open to them and they're on their way in through it, or through (none: not at one): the shop sees them, and calls out to them; done with it and turned back to their way on: what
 * they do with the whole of them then (a bow back) has no leaf before it, their hat was through it */
export const inAtIt = (p: Pass | null | undefined) => !!p && p.step !== 'come' && p.step !== 'wait' && p.step !== 'open'
export const clearOfIt = (p: Pass | null | undefined) => !p || p.step === 'done' || (p.step === 'away' && p.turned < 0.2)
/** a frame of one going through a door: what they do, into `out`. `open` and `shut`: the motions they'd do it with (their hands full, both a shove) */
export function passStep(p: Pass, sees: PassSees, open: Motion, shut: Motion, dt: number, out: PassDoes): PassDoes {
  out.hold = null; out.short = 0; out.aside = false; out.grip = 0; out.at = null; out.lets = null; out.v = 0; out.u = -1
  p.t += dt
  const enough = sees.wide ? WIDE : sees.goesAt ?? GO, stood = sees.wide ? WIDE : OPEN
  if (p.step === 'come') {
    out.short = sees.ahead * LINE
    // (open already as they come up to it: on through it without a stop)
    if (sees.toStop < 0.3 && !sees.ahead && sees.open >= stood && !sees.shutting && !sees.taken && !sees.busy) to(p, 'through')
    else {
      out.hold = 'stop'
      // (stood in line, and someone coming out past them: aside, as the first of the line is, till they're by)
      p.lined = sees.busy && (p.lined || (out.short > 0 && sees.toStop <= out.short + AT))
      if (p.lined || (sees.busy && sees.toStop < PASSES)) out.aside = true
      if (p.lined) out.short = Math.max(out.short, sees.toStop)
      // (item 2039: whoever's before them stood there and not going, nobody at it either: on past them after so long, nobody stood there till the shop shuts)
      p.still = out.short > 0 && sees.toStop <= out.short + AT && !sees.goes ? p.still + dt : p.still > STILL_S && sees.ahead > 0 ? p.still : 0
      if (p.still > STILL_S) { out.short = 0; out.aside = p.lined = false }
      if (!p.lined && sees.toStop <= AT) to(p, 'wait')
    }
  }
  if (p.step === 'wait') {
    p.waited += dt
    const late = p.waited > WAIT_S, free = !sees.busy || late
    if (free && sees.open >= stood && !sees.shutting && (!sees.taken || late)) to(p, 'through')
    else {
      out.hold = 'stop'; out.aside = sees.busy && !late
      // (theirs to open: no one else's hand on it or in the way through it, and it isn't on its way open; back beside it, if they'd stood aside. Late, there's no one there after all)
      if ((free && !sees.taken && sees.toSide < BESIDE && (sees.open < 0.02 || sees.shutting || p.t > 0.5)) || p.waited > WAIT_S * 2) begin(p, 'open')
    }
  }
  if (p.step === 'open') {
    if (p.beat >= 0) beats(p, open, sees.open, dt, out)
    // (open enough; or, the motion made to open it no further, or someone's shut it on them, a moment after it's done, however far it is. Opened, and someone's coming out: they go first)
    const goes = !p.has && out.at === null && (sees.open >= enough || (p.beat < 0 && p.t > open.s + 0.8)), lets = sees.busy && p.waited < WAIT_S
    if (goes) to(p, lets ? 'wait' : 'through')
    if (!goes || lets) out.hold = 'stop'
  } else if (p.step === 'through') {
    if (p.beat >= 0) beats(p, open, sees.open, dt, out)
    out.hold = 'past'
    // (through: left open for whoever's coming, or as the player has it; else back round to it)
    if (sees.toPast <= AT) {
      const leaves = sees.kept || sees.behind || sees.taken || sees.busy || sees.open < 0.05
      to(p, leaves ? 'away' : 'turn')
      if (leaves) out.hold = null
    }
  } else if (p.step === 'turn') {
    out.hold = 'past'
    p.turned = Math.min(1, p.turned + dt / TURN_S)
    if (sees.behind || sees.kept || sees.taken) to(p, 'away')
    else if (p.turned >= ROUND) begin(p, 'shut')
  } else if (p.step === 'shut') {
    out.hold = 'past'
    p.turned = Math.min(1, p.turned + dt / TURN_S)
    // (someone come up to it before it's in their hand: left open for them)
    if (!p.has && p.beat / shut.s < gripsOf(shut).on && (sees.behind || sees.kept || sees.taken)) { p.beat = -1; to(p, 'away') }
    else beats(p, shut, sees.open, dt, out)
    if (p.beat < 0 || (!p.has && out.at === null && p.beat / shut.s > gripsOf(shut).off + 0.12)) to(p, 'away')
  } else if (p.step === 'away') {
    if (p.beat >= 0) beats(p, p.does === 'open' ? open : shut, sees.open, dt, out)
    p.turned = Math.max(0, p.turned - dt / AWAY_S)
    if (p.turned > 0.45) out.hold = 'past'
    if (p.turned <= 0 && p.beat < 0 && (sees.toPast < -GONE_ON - LINE || p.t > GONE_S)) to(p, 'done')
  }
  out.turned = soft(p.turned)
  return out
}
/** let go of, whatever they were at with it (called off, gone): where it's to go by itself, null: it wasn't in their hand */
export function letGo(p: Pass): 0 | 1 | null {
  const lets = p.has ? (p.does === 'open' ? 1 : 0) : null
  p.has = false; p.beat = -1; p.step = 'done'
  return lets
}

// ---- where their hand and their feet are

/** where the hand is on the leaf, `k` of its way open: along the wall and out of it (its mitt's middle, `PALM` off the face it's on). From the outside the pull, or, that by the edge it opens with (it's
 * away behind the wall as it's stood open), to shut it the edge it shuts with; from inside, no pull there: flat on it by its edge, and round its edge as there's room between that and its post
 * (`EDGE_IN` in from the edge; by the post, in the way through) */
const EDGE_IN = 0.025, POST_IN = 0.075, PALM = 0.05
export function handOn(d: DoorSpec, within: boolean, k: number, out: { along: number; out: number }, does: 'open' | 'shut' = 'open') {
  const moved = d.opens * d.run * k
  if (!within && (does === 'open' || d.pull.in < d.leaf / 2)) { out.along = pullAlong(d) + moved; out.out = d.pull.out + PALM; return out }
  const edge = edgeAlong(d) + moved, post = (-d.opens * d.way) / 2 + d.opens * POST_IN
  // (never in the post: the way through it only)
  out.along = d.opens > 0 ? Math.max(post, edge + EDGE_IN) : Math.min(post, edge - EDGE_IN)
  out.out = within ? d.back - PALM : d.pull.out + PALM
  return out
}
/** which hand (1: their right): the one on the side of them it's to be on as they take hold of it, shut to open it, open to shut it. `within`: they're on the inside of it */
export const handFor = (d: DoorSpec, within: boolean, does: 'open' | 'shut'): 1 | -1 => (handOn(d, within, does === 'open' ? 0 : 1, SIDED, does).along > 0 === within ? -1 : 1)
const SIDED = { along: 0, out: 0 }
/** how far to the side of their middle their shoulder is (the figures' measure); how far past the middle of the way through it they go along with it */
export const SHOULDER = 0.2
const WITH_IT = 0.05
/** how far round to it one turns with the hand on the far side of them, something in the near one (radians) */
export const ACROSS = 0.9
/** and with the near one: that shoulder after it as it's drawn on across them, and before that turned to it out at their side (radians to one of the figures' measure; and at the most): their arms are short */
export const AFTER = { by: 2.8, most: 0.75 } as const
/** how far round that has one stood `slide` along the wall, their hand `side` (1: their right) at `along` of it (radians, + toward the way `along` counts) */
export function roundTo(within: boolean, side: 1 | -1, near: boolean, along: number, slide: number) {
  if (!near) return Math.sign(along - slide) * ACROSS
  const off = along - slide - side * (within ? -1 : 1) * SHOULDER
  return Math.max(-AFTER.most, Math.min(AFTER.most, AFTER.by * off))
}
/** where along the wall they'd stand for the hand `side` to be there (their shoulder before it): going along with the leaf as far as the middle of the way through it, their arm the rest; no further either
 * side than they've room to. `hand`: the one it's done with (1: their right), the other having something in it (none said: the nearer one) */
export function standFor(d: DoorSpec, within: boolean, does: 'open' | 'shut', along: number, hand = handFor(d, within, does)) {
  // (their right: on up along it from the outside, facing the wall)
  const right = within ? -1 : 1, room = within ? d.room.in : d.room.out, way = does === 'open' ? d.opens : -d.opens
  // (its pull by the edge it opens with: it runs on away from the way through it, and they step along after it, and back; with the far hand, no nearer than they've room to)
  const far = hand !== handFor(d, within, does), most = far || (!within && does === 'open' && d.pull.in > d.leaf / 2) ? room : WITH_IT
  const at = (along - hand * right * SHOULDER * (far ? Math.cos(ACROSS) : 1)) * way
  return way * Math.max(-room, Math.min(most, at))
}
/** one with both hands full, a shoulder to it: how far side on to it (radians), and how far from its face the middle of them is (their weight on their feet, their head leant off it) */
export const SHOULDERED = { round: 1.15, from: 0.25 }
/** the shadow on the paper of a shut door of someone behind it, the lamp behind them: how far behind it (the shop's measure) it first shows, and is at its darkest; how much bigger it is as it first
 * shows than right at it */
export const SHADE = { from: 1.8, full: 0.45, big: 0.4 }
/** how dark it is (0..1) and how big (1: as they are), them `behind` it (not behind it: nothing of it) */
export function shadeOf(behind: number, out: { dark: number; big: number }) {
  const k = behind <= 0.02 ? 0 : soft((SHADE.from - behind) / (SHADE.from - SHADE.full))
  out.dark = k; out.big = 1 + SHADE.big * (1 - k)
  return out
}
/** how quick one steps along the wall at it (the figures' measure a second: as quick as they walk, about), how soon they're up to that and stopped again (a second a second), how far behind a door
 * they're drawing along they are (s) */
export const SIDE_V = 1.2
const SIDE_UP = 8, SIDE_DOWN = 24, SIDE_S = 0.07
/** their feet, `dt` s on, along the wall to `want`: off gently, no quicker than one steps, and gently stopped (item 2026: a share of what's left of it each frame, they'd shot half of it aside in
 * the first tenth of a second, let past by someone or stood aside for one) */
export function sidle(at: { slide: number; sv: number }, want: number, dt: number) {
  for (let left = dt; left > 1e-6; left -= 1 / 60) {
    const h = Math.min(left, 1 / 60), to = want - at.slide, far = Math.abs(to)
    const v = Math.sign(to) * Math.min(SIDE_V, far / SIDE_S, Math.sqrt(2 * SIDE_UP * far)), more = v - at.sv, up = v * at.sv >= 0 && Math.abs(v) > Math.abs(at.sv)
    at.sv += Math.sign(more) * Math.min(Math.abs(more), (up ? SIDE_UP : SIDE_DOWN) * h)
    at.slide += at.sv * h
  }
}
