/**
 * (item 1367, the owner's 「貓咪走路太呆版有時候會跑、跳或是跳上垃圾桶上」「玩耍或是在地上打滾給老闆摸」) A stray cat's livelier moments on the
 * street before the shop (game/world/strayCats' visits), as a cat has them: now and then a stretch of its way at a run (catRomp: off at a
 * gallop and back down to its walk); up onto the dumpster's lids in a leap from the earth past the curb (catLeap, leapAt: near straight up
 * close before its front, and over onto them at the top of it), sat up there a while looking out over the street, and down again off their
 * front edge (where up there: perchSpots, PERCH; their top under its paws, beads, handles and all: lidTop); a leaf blown along the earth
 * stalked, pounced on, batted on ahead and pounced on again till the wind takes it off (playAt); a roll on its back in the dust (rollAt).
 * Fed by the owner, it rolls over for him once it's eaten and he rubs its belly (game/world/catFeed). Pure: the street's frame (x along the
 * front, z out to the street, y up), its units the floor's.
 */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (v: number) => { const c = clamp01(v); return c * c * (3 - 2 * c) }
const easeOut = (v: number) => { const c = clamp01(v); return 1 - (1 - c) * (1 - c) }
const span = (rnd: () => number, [a, b]: readonly [number, number]) => a + rnd() * (b - a)

/** a metre of a cat in the street's units (guestbar/strayCat's CAT_SCALE: the shop's people are drawn large, and the cats with them), and the
 * pull of its weight there (a cat's own leap at its own size) */
export const CAT_M = 0.62, LEAP_G = 9.8 * CAT_M

// ---- leaps

/** a leap along the street's z from (z0, y0) to (z1, y1) (y its lowest point's height: its paws on what it springs from and lands on), its
 * top `over` over the higher end: how quick it's off the ground (v0, up), how long it's in the air (T), and whether it's up or down */
export type Leap = { z0: number; y0: number; z1: number; y1: number; v0: number; T: number; up: boolean }
export function catLeap(z0: number, y0: number, z1: number, y1: number, over: number): Leap {
  const apex = Math.max(y0, y1) + over
  const tu = Math.sqrt((2 * (apex - y0)) / LEAP_G), td = Math.sqrt((2 * (apex - y1)) / LEAP_G)
  return { z0, y0, z1, y1, v0: LEAP_G * tu, T: tu + td, up: y1 > y0 }
}
/** leaping up: how its way along goes through it (u^UP_P: it rises close before the dumpster's front, near straight up, and is carried over
 * onto the lids at the top of it); its pitch (+ its front up): reared up as it gathers itself (UP_REAR), its front thrown up as it springs
 * (UP_TILT by UP_SPRING of its time), level again by UP_LEVEL as it comes over onto them. Leaping down: out from them quickest at first
 * (1 - (1 - u)^DOWN_P), its front down (DOWN_TILT by DOWN_TIP of its time), onto its forepaws first (tests/bdd/cat-play: clear of the
 * dumpster all the way, either way) */
export const UP_P = 2.5, UP_REAR = 0.45, UP_TILT = 1.2, UP_SPRING = 0.1, UP_LEVEL = 0.75
export const DOWN_P = 2, DOWN_TILT = 0.7, DOWN_TIP = 0.5
/** `t` (s) into a leap: its lowest point's height (y) and where it is along (z), its pitch (th, + its front up), how far through it (u) */
export function leapAt(l: Leap, t: number) {
  const tt = Math.min(l.T, Math.max(0, t)), u = tt / l.T
  const y = l.y0 + l.v0 * tt - (LEAP_G * tt * tt) / 2
  const k = l.up ? Math.pow(u, UP_P) : 1 - Math.pow(1 - u, DOWN_P)
  const th = l.up
    ? (u < UP_SPRING ? UP_REAR + (UP_TILT - UP_REAR) * smooth(u / UP_SPRING) : UP_TILT * (1 - smooth((u - UP_SPRING) / (UP_LEVEL - UP_SPRING))))
    : -DOWN_TILT * smooth(u / DOWN_TIP)
  return { y, z: l.z0 + (l.z1 - l.z0) * k, th, u }
}

// ---- the dumpster's lids

/** the dumpster's lids as a cat finds them (the street's frame): their stretch along the front (the two of them, `mid` the seam between),
 * their front and back edges (z), their top at the front edge and how much higher it is for each unit back (`rise`: they slope down to the
 * front), how high their hinges are (along the back edge, underneath); the beads pressed across them (each its middle, half its width, how
 * high), their grab handles (each its middle along the front, half its width, its stretch front to back, how high over the lid) */
export type CatLid = { x: [number, number]; mid: number; front: number; back: number; top: number; rise: number; hinge: number
  beads: readonly { z: number; hz: number; h: number }[]; handles: readonly { x: number; hx: number; z: [number, number]; h: number }[] }
/** the lids as the dumpster's model has them (its metres, its foot's middle at the origin, its front toward +z: blender/dumpster.py): how
 * far across either way from the seam (x1), their back and front edges (zb, zf) and their top there (yb, yf), how thick (t: their hinges
 * run under their back edge), the beads' middles (z), half their width and how high, the handles' middles (either way across), half their
 * width, their stretch front to back and how high */
export type LidModel = { x1: number; zb: number; zf: number; yb: number; yf: number; t: number; beads: readonly number[]; beadHz: number; beadH: number
  handleX: number; handleHx: number; handleZ: readonly [number, number]; handleH: number }
/** the lids in the street's frame, the dumpster's foot's middle at `at` (the street's), drawn `scale` to the metre */
export function lidAt(m: LidModel, at: readonly [number, number, number], scale: number): CatLid {
  const X = (x: number) => at[0] + x * scale, Z = (z: number) => at[2] + z * scale
  return { x: [X(-m.x1), X(m.x1)], mid: X(0), front: Z(m.zf), back: Z(m.zb), top: at[1] + m.yf * scale, rise: (m.yb - m.yf) / (m.zf - m.zb),
    hinge: at[1] + (m.yb - m.t) * scale,
    beads: m.beads.map((z) => ({ z: Z(z), hz: m.beadHz * scale, h: m.beadH * scale })),
    handles: [-1, 1].map((s) => ({ x: X(s * m.handleX), hx: m.handleHx * scale, z: [Z(m.handleZ[0]), Z(m.handleZ[1])] as [number, number],
      h: m.handleH * scale })) }
}
/** the lids' top at (x, z) as it slopes, without what's on it */
export const lidPlain = (lid: CatLid, z: number) => lid.top + lid.rise * (lid.front - z)
/** the lids' top at (x, z), over a bead or a handle where one's there; off them, -Infinity */
export function lidTop(lid: CatLid, x: number, z: number) {
  if (x < lid.x[0] || x > lid.x[1] || z < lid.back || z > lid.front) return -Infinity
  const base = lidPlain(lid, z)
  let y = base
  for (const b of lid.beads) if (Math.abs(z - b.z) <= b.hz) y = Math.max(y, base + b.h)
  for (const h of lid.handles) if (Math.abs(x - h.x) <= h.hx && z >= h.z[0] && z <= h.z[1]) y = Math.max(y, base + h.h)
  return y
}
/** where up on the lids a cat sits (along the front): either side of each one's handle, `side` off its middle (the handle's half width, a
 * cat's half width and a little), clear of the lids' ends and of the seam between them by `end`; and the places, by how far from their front
 * edge (z): `from` out past it (on the earth past the curb, its forepaws 2 cm off the curb's edge as it stands facing them: where it springs
 * from, and where it lands jumping down); `land` in from it, where
 * it lands on them; `sit` in from it, where it sits (between the beads, facing out); `edge` in from it, where it steps to jump down (its
 * forepaws at the edge); how far over the lids it rises leaping up, and over where it stands leaping down */
export const PERCH = { side: 0.15, end: 0.1, from: 0.23, land: 0.31, sit: 0.34, edge: 0.15, overUp: 0.12, overDown: 0.05 }
export function perchSpots(lid: CatLid): number[] {
  const out: number[] = []
  for (const h of lid.handles) for (const x of [h.x - PERCH.side, h.x + PERCH.side]) {
    if (x - PERCH.end >= lid.x[0] && x + PERCH.end <= lid.x[1] && Math.abs(x - lid.mid) >= PERCH.end) out.push(x)
  }
  return out.sort((a, b) => a - b)
}
/** which lid a place along the front is on (0 the one toward the front's start: the dumpster's own left as one faces it, its model's
 * DumpsterLidL; 1 the other) */
export const lidOf = (lid: CatLid, x: number): 0 | 1 => (x < lid.mid ? 0 : 1)
/** the leap up onto the lids at `x` along the front from the earth (`ground`, its height there), and the one down off them again */
export const leapUp = (lid: CatLid, x: number, ground: number) =>
  catLeap(lid.front + PERCH.from, ground, lid.front - PERCH.land, lidTop(lid, x, lid.front - PERCH.land), PERCH.overUp)
export const leapDown = (lid: CatLid, x: number, ground: number, from = lid.front - PERCH.edge) =>
  catLeap(from, lidTop(lid, x, from), lid.front + PERCH.from, ground, PERCH.overDown)

// ---- a run

/** how many visits have a run in them, how long it is (the street's units, a stretch of its way), how far it keeps from where it stops (on
 * its way to it: down to its walk before it; on from it: not off at a run straight from it) */
export const ROMP = { share: 0.35, len: [0.7, 1.4] as [number, number], clear: 0.3 }
/** a stretch of a way it runs (from, to: lengths along it), or none: `busy`, where it's stopped (each from where it begins on what it does
 * there to where it goes on from it, lengths along it); `total` the way's length; `fade`, how far in from its ends it's faded */
export function catRomp(rnd: () => number, total: number, busy: readonly (readonly [number, number])[], fade: number): [number, number] | null {
  if (rnd() >= ROMP.share) return null
  const len = span(rnd, ROMP.len)
  // (the stretches it's free to run along: between its ends' fades, clear of its stops)
  const free: [number, number][] = []
  let at = fade
  for (const [a, b] of [...busy].sort((p, q) => p[0] - q[0])) {
    if (a - ROMP.clear > at) free.push([at, a - ROMP.clear])
    at = Math.max(at, b + ROMP.clear)
  }
  if (total - fade > at) free.push([at, total - fade])
  const room = free.filter(([a, b]) => b - a >= len)
  if (!room.length) return null
  const w = room.map(([a, b]) => b - a - len), sum = w.reduce((s, v) => s + v, 0)
  let r = rnd() * sum, i = 0
  while (i < room.length - 1 && r > w[i]) { r -= w[i]; i++ }
  const a = room[i][0] + Math.min(w[i], Math.max(0, r))
  return [a, a + len]
}
/** how far into a run it's up to its gallop from its walk, and back down to its walk before its end (the street's units) */
export const ROMP_EASE = [0.15, 0.25] as const
/** how far it is from its walk to its gallop `s` along its way (0 walking .. 1 at its gallop), in its run `romp` */
export function rompPace(romp: readonly [number, number] | null, s: number) {
  if (!romp || s <= romp[0] || s >= romp[1]) return 0
  return smooth(Math.min((s - romp[0]) / ROMP_EASE[0], (romp[1] - s) / ROMP_EASE[1]))
}

// ---- playing with a leaf

export type PlayBeat = 'spot' | 'stalk' | 'wiggle' | 'pounce' | 'bat' | 'stalk2' | 'pounce2' | 'watch'
/** its play, beat by beat: how long each is (s) and how far along its way it goes in each (the street's units): it spots the leaf (blown in
 * along the earth from the street's side), stalks it low, wiggles its rump, pounces (its forepaws onto it), bats at it (its second swipe
 * flicks it on ahead), creeps on, pounces on it again, and watches the wind take it off along the earth */
export const PLAY_BEATS: readonly { beat: PlayBeat; s: number; go: number }[] = [
  { beat: 'spot', s: 0.7, go: 0 }, { beat: 'stalk', s: 1.1, go: 0.08 }, { beat: 'wiggle', s: 0.7, go: 0 }, { beat: 'pounce', s: 0.4, go: 0.15 },
  { beat: 'bat', s: 1.4, go: 0 }, { beat: 'stalk2', s: 0.5, go: 0.03 }, { beat: 'pounce2', s: 0.35, go: 0.11 }, { beat: 'watch', s: 1.3, go: 0 },
]
/** the whole of it (s), and how far along its way it goes through it: it begins that far short of its stop's place (strayCats' CatStop x:
 * where it ends) */
export const PLAY_S = PLAY_BEATS.reduce((a, b) => a + b.s, 0), PLAY_RUN = PLAY_BEATS.reduce((a, b) => a + b.go, 0)
/** how far ahead of where it stands its forepaws come down crouched (the street's units: the leaf under them as it lands on it), how high it
 * hops pouncing, the first time and the second (its paws off the ground at the top of it) */
export const PAW_AHEAD = 0.09, POUNCE_UP: Record<'pounce' | 'pounce2', number> = { pounce: 0.05, pounce2: 0.035 }
/** the leaf, by how far along from where the play begins (and out toward the street): blown in from `from`, settled at `at`, flicked on to
 * `flick` by its second swipe (through `swipe` of its batting), and off on the wind to `away` as it watches; how long it takes coming in,
 * being flicked, and how much of the watch it's going (faded out over the last of it). Out toward the street no further than the strip of
 * earth it walks along goes (0.42 wide, its way down the middle: past it, nothing under the leaf) */
export const LEAF = { from: [0.24, 0.16] as const, at: 0.32, flick: 0.46, away: [0.66, 0.19] as const, swipe: [0.55, 0.75] as const }
export type LeafAt = { d: number; c: number; up: number; spin: number; flip: number; show: number }
/** where it is `t` (s) into its play: its beat and how far through it, how far along its way it's gone (from where it began), how high it's
 * off the ground (pouncing), and the leaf (how far along and out toward the street, how high, its turn on the ground and over, how much of
 * it shows) */
export function playAt(t: number): { beat: PlayBeat; k: number; go: number; air: number; leaf: LeafAt } {
  let at = 0, went = 0
  for (let i = 0; i < PLAY_BEATS.length; i++) {
    const b = PLAY_BEATS[i]
    if (t < at + b.s || i === PLAY_BEATS.length - 1) {
      const k = clamp01((t - at) / b.s), pounce = b.beat === 'pounce' || b.beat === 'pounce2'
      // (a pounce: pushed off, in the air, down on its forepaws; stalking, creeping on, eased in and out)
      const move = pounce ? smooth((k - 0.1) / 0.8) : b.beat === 'stalk' || b.beat === 'stalk2' ? smooth(k) : 0
      const air = pounce ? POUNCE_UP[b.beat as 'pounce' | 'pounce2'] * Math.sin(Math.PI * clamp01((k - 0.15) / 0.7)) : 0
      return { beat: b.beat, k, go: went + b.go * move, air, leaf: leafAt(b.beat, k) }
    }
    at += b.s; went += b.go
  }
  return { beat: 'watch', k: 1, go: PLAY_RUN, air: 0, leaf: leafAt('watch', 1) }
}
function leafAt(beat: PlayBeat, k: number): LeafAt {
  if (beat === 'spot') {
    // (blown in tumbling along the earth from the street's side, slowing as it settles)
    const w = easeOut(k / 0.85)
    return { d: LEAF.from[0] + (LEAF.at - LEAF.from[0]) * w, c: LEAF.from[1] * (1 - w), up: 0.006 * Math.sin(Math.PI * clamp01(k / 0.85)), spin: 2.6 * (1 - w),
      flip: 3.2 * (1 - w), show: clamp01(k / 0.15) }
  }
  if (beat === 'stalk' || beat === 'wiggle' || beat === 'pounce') {
    // (lying where it settled, stirring a little in the breeze as it wiggles)
    return { d: LEAF.at, c: 0, up: 0, spin: beat === 'wiggle' ? 0.12 * Math.sin(Math.PI * k) : 0, flip: 0, show: 1 }
  }
  if (beat === 'bat') {
    // (flicked on ahead by its second swipe, turning over as it goes)
    const w = (k - LEAF.swipe[0]) / (LEAF.swipe[1] - LEAF.swipe[0])
    return { d: LEAF.at + (LEAF.flick - LEAF.at) * easeOut(w), c: -0.02 * smooth(w), up: 0.012 * Math.sin(Math.PI * clamp01(w)), spin: 0.5 * smooth(w),
      flip: Math.PI * smooth(w * 1.4), show: 1 }
  }
  if (beat === 'stalk2' || beat === 'pounce2') return { d: LEAF.flick, c: -0.02, up: 0, spin: 0.5, flip: Math.PI, show: 1 }
  // (the wind takes it off along the earth and out to the street, tumbling, gone)
  const w = clamp01((k - 0.12) / 0.88)
  return { d: LEAF.flick + (LEAF.away[0] - LEAF.flick) * smooth(w), c: -0.02 + (LEAF.away[1] + 0.02) * Math.pow(w, 1.4), up: 0.03 * Math.sin(Math.PI * w),
    spin: 0.5 + 3.5 * w, flip: Math.PI + 5 * w, show: 1 - clamp01((k - 0.62) / 0.38) }
}

// ---- a roll on its back

export type RollBeat = 'down' | 'flop' | 'over' | 'wriggle' | 'back' | 'up' | 'shake'
/** rolling on its back in the dust (or for the owner, fed): down onto its chest, over onto its side, onto its back; wriggling there (the most
 * of it: held while he rubs its belly); back over onto its side, up, and a shake (s each) */
export const ROLL_BEATS: Record<RollBeat, number> = { down: 0.75, flop: 0.7, over: 0.75, wriggle: 2.4, back: 0.7, up: 1.0, shake: 0.9 }
export const ROLL_ORDER: readonly RollBeat[] = ['down', 'flop', 'over', 'wriggle', 'back', 'up', 'shake']
/** the whole of it (s), its wriggling `wriggle` long */
export const rollLen = (wriggle = ROLL_BEATS.wriggle) => ROLL_ORDER.reduce((a, b) => a + (b === 'wriggle' ? wriggle : ROLL_BEATS[b]), 0)
/** which beat it's at `t` (s) into it, its wriggling `wriggle` long, and how far through that beat (0..1) */
export function rollAt(t: number, wriggle = ROLL_BEATS.wriggle): { beat: RollBeat; k: number } {
  let at = 0
  for (const b of ROLL_ORDER) {
    const s = b === 'wriggle' ? wriggle : ROLL_BEATS[b]
    if (t < at + s) return { beat: b, k: clamp01((t - at) / s) }
    at += s
  }
  return { beat: 'shake', k: 1 }
}
/** how far round where it stands a roll keeps clear (the street's units: lain on its side, nose to tail, its legs out) */
export const ROLL_REACH = 0.22
