/**
 * (item 1705, the owner's 「貓咪打架的樣子很怪，可以有一團一團的煙霧，像是卡通打鬥的那種感覺。」, a shot of the two up on their hind legs
 * clasped together, as if dancing) The scuffle of a fight (game/world/catFight) as a cartoon's brawl: as the one pouncing meets the other in
 * the air a cloud bursts out round them (swelled past its size and back, with a bang), the two lost in it; it churns and rolls about where
 * they were, now and then bounding up off the ground; out of it every moment something of them sticks out and is gone again (a paw lashing,
 * a bottle-brush tail, a head yowling), a star where a blow lands, the odd tuft of fur flying off; at the end it breaks up and drifts away and
 * the two are out of it, each bolting its own way. Pure: its plan (planBrawl: what sticks out when and where, its marks, its bounds), the
 * cloud `u` s into the scuffle (brawlCloud: how big, where, how far broken up), each of its puffs (puffAt), what's sticking out (pokeAt),
 * each mark (markAt). Lengths are the street's units (strayCats' CatStreet: the cat 0.31 nose to rump); places in the cloud's own plane, the
 * one the street's seen in (x along the front, y up), from its middle.
 */
import { POUNCE_S } from './catFightMotion'

/** its beats (s into the scuffle): when it bursts (the two meeting in the air, at the top of the pounce), how long its burst's swell takes
 * (out past its size, `over`, and back), how long before the scuffle's end it starts to break up, and how long that takes (the two out of it
 * and bolting as it goes) */
export const BRAWL = { burst: POUNCE_S - 0.06, pop: 0.24, over: 1.3, early: 0, fade: 0.6 }
/** its size: how far its middle's puffs reach out from its middle, at full size (the street's units: the two, curled small in it, 0.16 across;
 * with its lumps about 0.25 out) */
export const CLOUD_R = 0.19
/** how far it rolls either way along the front from where they met (the street's units), and how high its bounds are (and how long) */
export const ROLL = 0.1
export const BOUND = { high: 0.07, len: 0.34 } as const
/** how many puffs it's made of (its lumps): the middle's (round it, churning), and the small ones at its edge (its silhouette's bumps) */
export const PUFFS = { core: 9, edge: 7 } as const
/** what sticks out of it: how long each is out (s: out quick, held, back in), the least between two, how far its tip comes out past the
 * cloud's edge (the street's units), and how far from straight up it may point (radians: never down into the ground) */
export const POKE = { len: [0.3, 0.5] as const, gap: [0.06, 0.26] as const, out: 0.1, tilt: 1.3, ease: 0.07 }
export type PokeKind = 'paw' | 'tail' | 'head'
/** one thing out of the cloud: from when (s into the scuffle), for how long, whose, which, which way (radians from straight up, + toward the
 * front's +x), turned about itself how (radians: a paw's leg seen from the side) */
export type Poke = { at: number; len: number; who: 0 | 1; kind: PokeKind; ang: number; twist: number }
export type MarkKind = 'star' | 'bang' | 'tuft'
/** one mark: from when, which, which way out of the cloud it goes (as a poke's), which way it spins (+1, -1) */
export type Mark = { at: number; kind: MarkKind; ang: number; spin: 1 | -1 }
/** how long each mark lasts (s) */
export const MARK_LIFE: Record<MarkKind, number> = { star: 0.5, bang: 0.6, tuft: 0.7 }
/**
 * A brawl: how long its scuffle is, when its cloud is at its full (from, to: what sticks out of it only then), what sticks out of it, its
 * marks, when it bounds up, its roll (how far either way, two waves' rates and where they start: never the same twice)
 */
export type BrawlPlan = { len: number; full: [number, number]; pokes: Poke[]; marks: Mark[]; bounds: number[]; roll: { amp: number; f: [number, number]; ph: [number, number] } }

const span = (rnd: () => number, [a, b]: readonly [number, number]) => a + rnd() * (b - a)
const smooth = (v: number) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x) }

/** when the cloud starts to break up (s into the scuffle) */
export const fadeFrom = (len: number) => len - BRAWL.early

/** its plan, for a scuffle `len` s long */
export function planBrawl(rnd: () => number, len: number): BrawlPlan {
  const full: [number, number] = [BRAWL.burst + BRAWL.pop, fadeFrom(len)]
  const pokes: Poke[] = [], marks: Mark[] = []
  // (the bang as it bursts: straight up over it, a little to one side)
  marks.push({ at: BRAWL.burst + 0.04, kind: 'bang', ang: (rnd() - 0.5) * 0.6, spin: rnd() < 0.5 ? 1 : -1 })
  // (what sticks out, one at a time: the two turn about mostly; not the same thing twice running from the same one; side to side, now and
  // then straight up)
  let t = full[0] + 0.08, who: 0 | 1 = rnd() < 0.5 ? 0 : 1, side = rnd() < 0.5 ? 1 : -1
  const last: [PokeKind | null, PokeKind | null] = [null, null]
  const kinds: PokeKind[] = ['paw', 'tail', 'head']
  while (true) {
    const l = span(rnd, POKE.len)
    if (t + l > full[1] - 0.08) break
    let kind = kinds[Math.min(2, Math.floor(rnd() * 3))]
    if (kind === last[who]) kind = kinds[(kinds.indexOf(kind) + 1 + Math.floor(rnd() * 2)) % 3]
    // (paws the most: it's a fight)
    if (kind !== 'paw' && rnd() < 0.3) kind = 'paw'
    last[who] = kind
    const up = rnd() < 0.2
    const ang = up ? (rnd() - 0.5) * 0.5 : side * (0.55 + rnd() * (POKE.tilt - 0.55))
    const twist = kind === 'paw' ? (rnd() < 0.5 ? 1 : -1) * Math.PI / 2 : 0
    pokes.push({ at: t, len: l, who, kind, ang, twist })
    // (a blow landing: a star where the paw was, as it goes back in)
    if (kind === 'paw') marks.push({ at: t + l * 0.55, kind: 'star', ang: ang + (rnd() - 0.5) * 0.4, spin: rnd() < 0.5 ? 1 : -1 })
    t += l + span(rnd, POKE.gap)
    if (rnd() < 0.75) who = (1 - who) as 0 | 1
    side = rnd() < 0.7 ? -side : side
  }
  // (its bounds: one or two, well apart, a star or a bang as it comes down)
  const bounds: number[] = []
  const room = full[1] - full[0] - BOUND.len
  if (room > 0.2) {
    const n = room > 1.6 && rnd() < 0.6 ? 2 : 1
    for (let i = 0; i < n; i++) bounds.push(full[0] + room * ((i + 0.25 + 0.5 * rnd()) / n))
    for (const b of bounds) marks.push({ at: b + BOUND.len * 0.9, kind: rnd() < 0.5 ? 'star' : 'bang', ang: (rnd() - 0.5) * 1.6, spin: rnd() < 0.5 ? 1 : -1 })
  }
  // (fur flying off: two or three tufts while it's at its full)
  const tufts = 2 + (rnd() < 0.5 ? 1 : 0)
  for (let i = 0; i < tufts; i++) {
    marks.push({ at: full[0] + (full[1] - full[0] - 0.2) * ((i + rnd()) / tufts), kind: 'tuft', ang: (rnd() < 0.5 ? -1 : 1) * (0.4 + rnd() * 0.8), spin: rnd() < 0.5 ? 1 : -1 })
  }
  marks.sort((a, b) => a.at - b.at)
  const roll = { amp: ROLL * (0.6 + 0.4 * rnd()), f: [0.55 + rnd() * 0.25, 1.3 + rnd() * 0.4] as [number, number], ph: [rnd() * 6.3, rnd() * 6.3] as [number, number] }
  return { len, full, pokes, marks, bounds, roll }
}

/** the cloud `u` s into the scuffle: how big (0 none, 1 its full size; past 1 as it bursts), how far it's broken up (0..1: its puffs drifting
 * apart and shrinking away), how far it's rolled along the front, how high it's bounded (both the street's units), how squashed it is (its
 * height over its width: flattened as it lands, stretched as it goes up), how far round it's churned (radians), whether there's any */
export type Cloud = { size: number; broken: number; dx: number; up: number; squash: number; spin: number; on: boolean }
export const newCloud = (): Cloud => ({ size: 0, broken: 0, dx: 0, up: 0, squash: 1, spin: 0, on: false })
export function brawlCloud(p: BrawlPlan, u: number, out: Cloud = newCloud()): Cloud {
  const end = fadeFrom(p.len) + BRAWL.fade
  out.on = u >= BRAWL.burst && u < end
  if (!out.on) { out.size = 0; out.broken = 0; out.dx = 0; out.up = 0; out.squash = 1; out.spin = 0; return out }
  const b = u - BRAWL.burst
  // (its burst: out quick past its size, settled back)
  if (b < BRAWL.pop) {
    const k = b / BRAWL.pop
    out.size = k < 0.55 ? BRAWL.over * smooth(k / 0.55) : BRAWL.over + (1 - BRAWL.over) * smooth((k - 0.55) / 0.45)
  } else out.size = 1
  // (a breath to it all the while)
  out.size *= 1 + 0.04 * Math.sin(u * 9.5)
  out.broken = smooth((u - fadeFrom(p.len)) / BRAWL.fade)
  // (rolling back and forth along the front, two waves at once: never quite the same way twice; easing in from where they met)
  const r = p.roll, inK = smooth(b / 0.6)
  out.dx = inK * r.amp * (0.7 * Math.sin(r.ph[0] + u * r.f[0] * 2 * Math.PI) + 0.3 * Math.sin(r.ph[1] + u * r.f[1] * 2 * Math.PI))
  // (its churn: round the way it's rolling, quicker as it's at it)
  out.spin = u * 3.2 + out.dx / CLOUD_R
  // (its bounds: up and down again, stretched going up, squashed landing)
  out.up = 0; out.squash = 1
  for (const at of p.bounds) {
    const k = (u - at) / BOUND.len
    if (k < -0.25 || k > 1.3) continue
    // (squatting down for it (its anticipation), up out of that and stretched as it goes, squashed as it lands and back)
    if (k < 0) out.squash = 1 - 0.18 * smooth(1 + k / 0.25)
    else if (k <= 1) { out.up = BOUND.high * 4 * k * (1 - k); out.squash = 0.82 + 0.18 * smooth(k / 0.15) + 0.14 * Math.sin(Math.PI * k) * (1 - k) }
    else out.squash = 1 - 0.2 * Math.sin(Math.PI * (k - 1) / 0.3)
  }
  return out
}

/** one of its puffs (`i`, of PUFFS's core then edge) in the cloud as it is (`c`): where (its plane: x along the front, y up; z toward the street,
 * each the street's units, from the cloud's middle) and how big (its radius) */
export type Puff = { x: number; y: number; z: number; r: number }
export const PUFF_COUNT = PUFFS.core + PUFFS.edge
const GOLD = Math.PI * (3 - Math.sqrt(5))
export function puffAt(i: number, u: number, c: Cloud, out: Puff = { x: 0, y: 0, z: 0, r: 0 }): Puff {
  const core = i < PUFFS.core
  const n = core ? PUFFS.core : PUFFS.edge, j = core ? i : i - PUFFS.core
  // (about a ball: the core's on a sphere's even spread, turned round as it churns; the edge's round its rim in the street's plane)
  let x: number, y: number, z: number
  if (core) {
    const yy = 1 - (2 * (j + 0.5)) / n, rr = Math.sqrt(1 - yy * yy), th = GOLD * j
    x = Math.cos(th) * rr; y = yy; z = Math.sin(th) * rr
  } else {
    const th = (2 * Math.PI * (j + 0.5)) / n
    x = Math.cos(th); y = Math.sin(th); z = 0.25 * Math.sin(th * 3)
  }
  // (churned about the axis it rolls on (along the street: the front's z), each a little its own way)
  const a = c.spin * (core ? 1 : 0.6) + 0.4 * Math.sin(u * 4 + i * 1.7)
  const ca = Math.cos(a), sa = Math.sin(a)
  const rx = x * ca - y * sa, ry = x * sa + y * ca
  const dist = (core ? 0.55 : 1.0) * CLOUD_R
  // (each swelling and shrinking to its own beat)
  const beat = 1 + 0.16 * Math.sin(u * (7 + (i % 5)) + i * 2.1)
  const r = (core ? 0.5 : 0.3) * CLOUD_R * beat
  // (breaking up: out away from the middle and up a little, shrinking to nothing)
  const go = 1 + 1.8 * c.broken
  out.x = rx * dist * go * c.size
  out.y = (ry * dist * c.squash + 0.25 * CLOUD_R * c.broken * (1 + (i % 3))) * go * c.size
  out.z = z * dist * c.size
  out.r = r * c.size * (1 - c.broken)
  return out
}

/** what's sticking out `u` s into the scuffle: its index in the plan's pokes (-1 nothing), how far out it is (0..1: out quick, held, back
 * in) */
export type PokeNow = { i: number; k: number }
export function pokeAt(p: BrawlPlan, u: number, out: PokeNow = { i: -1, k: 0 }): PokeNow {
  out.i = -1; out.k = 0
  for (let i = 0; i < p.pokes.length; i++) {
    const q = p.pokes[i], x = u - q.at
    if (x < 0 || x >= q.len) continue
    out.i = i
    out.k = x < POKE.ease ? smooth(x / POKE.ease) : x > q.len - POKE.ease ? smooth((q.len - x) / POKE.ease) : 1
    return out
  }
  return out
}

/** a mark `age` s after it's come (its cloud's radius `R` as it is): where (the cloud's plane, from its middle), how big (0..1+: popped out
 * past its size and back), turned how far (radians, in the plane), whether it's there */
export type MarkNow = { x: number; y: number; s: number; turn: number; on: boolean }
export function markAt(m: Mark, age: number, R: number, out: MarkNow = { x: 0, y: 0, s: 0, turn: 0, on: false }): MarkNow {
  const life = MARK_LIFE[m.kind]
  out.on = age >= 0 && age < life
  if (!out.on) { out.s = 0; return out }
  const k = age / life, dx = Math.sin(m.ang), dy = Math.cos(m.ang)
  // (popped out past its size, then held, shrinking away at the end)
  const pop = k < 0.2 ? 1.25 * smooth(k / 0.2) : k < 0.35 ? 1.25 - 0.25 * smooth((k - 0.2) / 0.15) : k > 0.8 ? 1 - smooth((k - 0.8) / 0.2) : 1
  if (m.kind === 'tuft') {
    // (flung off and falling: out, up and over, tumbling)
    const v = 0.55, g = 1.6
    out.x = dx * (R + v * age)
    out.y = dy * R + 0.45 * age - 0.5 * g * age * age
    out.s = Math.min(1, k / 0.1) * (k > 0.85 ? 1 - (k - 0.85) / 0.15 : 1)
    out.turn = m.spin * age * 9
  } else if (m.kind === 'star') {
    // (out from where the blow landed, spinning)
    const go = R + 0.03 + 0.1 * smooth(k / 0.6)
    out.x = dx * go; out.y = dy * go
    out.s = pop
    out.turn = m.spin * age * 7
  } else {
    // (a bang: up over the cloud, a wobble to it)
    const go = R + 0.07 + 0.04 * smooth(k / 0.3)
    out.x = dx * go; out.y = dy * go
    out.s = pop
    out.turn = 0.25 * Math.sin(age * 22) * (1 - k)
  }
  return out
}

/** how far out from where they met anything of it goes along the front, at most (the street's units): its roll, its edge's puffs at the
 * burst's size, a poke's tip, a tuft's flight */
export function brawlReach(): number {
  const tuftAge = MARK_LIFE.tuft
  return Math.max(ROLL + CLOUD_R * BRAWL.over * (1 + 0.3), ROLL + CLOUD_R + POKE.out + 0.02, ROLL + CLOUD_R + 0.55 * tuftAge)
}
